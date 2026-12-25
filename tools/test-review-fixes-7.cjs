#!/usr/bin/env node
'use strict';
/* The 2026-12-23 review (a designer and an engineer) of the whole app: each finding
   is reproduced again against the built page, in an isolated browser profile, and has to
   come out the way it should now. Never use a child's records.
   Usage: node tools/test-review-fixes-7.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const shots = process.env.REVIEW_SCREENSHOTS;
const passed = name => console.log('PASS ' + name);
const KEY = 'kazu-no-bouken.v1';

(async () => {
  // served, not a file: two tabs have to share one localStorage
  const server = http.createServer((req, res) => {
    if (!/^\/(index\.html)?$/.test(req.url)){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const context = async (o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: o.w || 1180, height: o.h || 820 }, hasTouch: true,
      reducedMotion: 'reduce', colorScheme: o.dark ? 'dark' : 'light', serviceWorkers: 'block' });
    await ctx.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
    return ctx;
  };
  const load = async (ctx, reset = true) => {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.evaluate(reset => {
      const K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = false; K.Sound.sfxOn = false; K.Session._test.intro(false);
      if (reset){ K.Store.reset(); K.Store.recordDiagnostic([], null); }
      K.Labs._test.instant(true);
      window.heard = []; K.Sound.say = t => heard.push(t); K.Sound.afterSpeech = f => f();
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)];
      window.sleep = ms => new Promise(r => setTimeout(r, ms));
      window.until = async (f, what) => { for (let i = 0; i < 200; i++){ const v = f(); if (v) return v; await sleep(25); } throw new Error('never: ' + what); };
      window.play = async (id, l) => { K.Session.startLevel(K.Games.byId[id], l); await sleep(60); };
      window.eye = () => all('#play button').find(b => /👀/.test(b.textContent)).click();
      window.bubble = () => all('#play .fbtx').filter(x => x.offsetParent).map(x => x.textContent).join(' ');
      window.press = (label, root) => { const b = all((root || '') + ' button').find(b => b.textContent.includes(label) && b.offsetParent); if (!b) throw new Error('no button ' + label); b.click(); };
    }, reset);
    return page;
  };
  const open = async o => load(await context(o));
  const shot = (page, name) => shots ? page.screenshot({ path: path.join(shots, name + '.png') }) : null;

  /* 1. two windows: a record put in twice, games counted from both, no needless reload */
  const windows = async () => {
    const disk = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    // a window in a process of its own sees the other's save a few milliseconds later: no child is that quick
    const reach = async (from, to) => { const now = () => [localStorage.getItem('kazu-no-bouken.v1'), localStorage.getItem('kazu-no-bouken.v1.era')].join('|');
      const v = await from.evaluate(now);
      await to.waitForFunction(v => [localStorage.getItem('kazu-no-bouken.v1'), localStorage.getItem('kazu-no-bouken.v1.era')].join('|') === v, v); };
    const pair = async () => {
      const ctx = await context(), A = await load(ctx);
      await A.evaluate(() => { const S = KazuApp.Store; S.recordLevel('count', 0, 3, 8, 8); S.flush(); });
      return [ctx, A, await load(ctx, false)];
    };
    { // the same file read in twice with おきかえる
      const [ctx, A, B] = await pair();
      const put = () => A.evaluate(() => { const S = KazuApp.Store; window.file = window.file || S.exportText(); return S.importText(window.file, 'replace').saved; });
      assert.equal(await put(), true); assert.equal(await put(), true);
      const C = await load(ctx, false);
      await C.evaluate(() => { const S = KazuApp.Store; S.recordLevel('flash', 0, 3, 8, 8); S.flush(); });
      await reach(C, A);
      await A.evaluate(() => { const S = KazuApp.Store; S.recordLevel('trace', 0, 3, 8, 8); S.flush(); });
      assert.deepEqual(Object.keys((await disk(A)).stars).sort(), ['count:0', 'flash:0', 'trace:0'], 'the other window\'s stars were written over');
      // and while another has gone ahead, the same file really is put back
      await C.evaluate(() => { const S = KazuApp.Store; S.flush(); });
      const D = await load(ctx, false);
      const same = await D.evaluate(() => { const S = KazuApp.Store; window.file = S.exportText(); S.importText(window.file, 'replace'); return Object.keys(S.data.stars).length; });
      const E = await load(ctx, false);
      await E.evaluate(() => { const S = KazuApp.Store; S.recordLevel('order', 0, 3, 8, 8); S.flush(); });
      await reach(E, D);
      await D.evaluate(() => KazuApp.Store.importText(window.file, 'replace'));
      assert.equal(Object.keys((await disk(D)).stars).length, same, '「おきかえる」 said it was done and was not');
      await B.close(); await ctx.close();
    }
    { // cleared in one window, a file joined in the other
      const [ctx, A, B] = await pair();
      const file = await A.evaluate(() => { const S = KazuApp.Store; const t = S.exportText(); S.reset(); S.recordLevel('order', 0, 2, 7, 8); S.flush(); return t; });
      await reach(A, B);
      const r = await B.evaluate(t => { const S = KazuApp.Store; S.recordLevel('flash', 0, 3, 8, 8); const r = S.importText(t, 'merge'); return { saved: r.saved }; }, file);
      assert.equal(r.saved, true); await reach(B, A);
      assert.deepEqual(Object.keys((await disk(A)).stars).sort(), ['count:0', 'order:0'], 'the file that was joined is not in the record');
      await ctx.close();
    }
    { // すごろく: played in one, earned in the other
      const [ctx, A, B] = await pair();
      const left = p => p.evaluate(() => KazuApp.Store.sugorokuLeft());
      const start = await left(A);
      await A.evaluate(() => { const S = KazuApp.Store; S.useSugoroku(); S.useSugoroku(); S.useSugoroku(); S.flush(); });
      await reach(A, B);
      await B.evaluate(() => { const S = KazuApp.Store; S.setPref('name', 'か'); S.flush(); });
      assert.equal(await left(B), start - 3, 'games already played came back');
      await B.evaluate(() => { const S = KazuApp.Store; S.earnSugoroku(); S.flush(); });
      assert.equal(await left(B), start - 2);
      await reach(B, A);
      await A.evaluate(() => { const S = KazuApp.Store; S.earnSugoroku(); S.flush(); });
      assert.equal(await left(A), start - 1, 'a game earned in one of the windows was lost');
      await ctx.close();
    }
    { // what the other saved is already in: coming back does not start the app over
      const [ctx, A, B] = await pair();
      await B.evaluate(() => { const S = KazuApp.Store; S.recordLevel('flash', 0, 3, 8, 8); S.flush(); });
      await reach(B, A); await A.waitForTimeout(80);
      const back = page => page.evaluate(() => {
        window.here = 1;
        const set = v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); };
        set(true); set(false);
      });
      await A.evaluate(() => { const S = KazuApp.Store; S.recordLevel('trace', 0, 3, 8, 8); S.flush(); });
      await back(A); await A.waitForTimeout(300);
      assert.equal(await A.evaluate(() => window.here), 1, 'a needless reload');
      assert.equal(Object.keys((await disk(A)).stars).length, 3);
      // B has not seen A's: that one still has to
      await reach(A, B);
      await Promise.all([B.waitForEvent('load'), back(B)]);
      await ctx.close();
    }
    passed('two windows: おきかえる twice, 合体する after 消す, the games of すごろく, and no needless reload');
  };

  /* 2. hints: about what was asked, at the second mistake of a half; ← asks again; 🔊 reads both */
  const hints = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, out = {};
      for (const [k, word] of [['least', 'ちいさい'], ['most', 'おおきい']]){
        for (let i = 0; i < 80; i++){ await play('compare', 2); if (!q('#play .plate') && q('#play .prompt').textContent.includes(word)) break; }
        out['at' + k] = q('#play .prompt').textContent; heard.length = 0; eye(); await sleep(90); out[k] = bubble(); out[k + 'Said'] = heard.join('');
      }
      K.Store.setPref('transferReached', true); K.TransferAdventure.open(); await sleep(30);
      const mission = t => all('.transfer-card').find(b => b.textContent.includes(t)).click();
      const say = () => q('.transfer-feedback').textContent, go = () => q('.transfer-check').click();
      const add = n => { for (let i = 0; i < n; i++) all('.transfer-controls .btn')[1].click(); };
      mission('あつまる'); await sleep(30);
      const [a, b] = q('.transfer-prompt').textContent.match(/\d+/g).map(Number);
      go(); out.first = !!q('.transfer-example');                 // 0: the first mistake
      add(a); go(); await sleep(30);
      go(); out.second = !!q('.transfer-example'); out.words = say();
      go(); out.third = !!q('.transfer-example');
      // ← asks again after the animal is changed
      K.TransferAdventure.open(); await sleep(30); mission('あつまる'); await sleep(30);
      const back = q('#transfer .topbar button');
      back.click(); out.asked = !!q('.transfer-exit');
      all('.transfer-subjects .btn')[1].click(); await sleep(700);
      back.click(); out.again = !!q('.transfer-exit') && !q('.transfer-map');
      // きせつの イベント
      K.Seasons.start('christmas'); await sleep(30);
      if (!q('.ss-prompt') || !q('.ss-choice')) K.Seasons.start(K.EventCalendar.LIST[0].id);
      for (let i = 0; i < 5 && !out.season; i++){
        const bs = all('.ss-choice'); if (!bs.length) break;
        heard.length = 0; q('#season .speakbtn').click(); const plain = heard.join('');
        for (const b of bs){ b.click(); if (!q('.ss-hint').hidden) break; if (b.classList.contains('correct')) break; }
        if (q('.ss-hint').hidden){ await sleep(1500); continue; }
        const hinted = heard[heard.length - 1];
        heard.length = 0; q('#season .speakbtn').click();
        out.season = { both: heard.join('') === plain + hinted };
      }
      return out;
    });
    assert.match(r.atleast, /ちいさい/); assert.match(r.least, /さきに でて くる ほうが ちいさい/); assert.match(r.leastSaid, /小さい/); assert.ok(!/大きい/.test(r.leastSaid), r.leastSaid);
    assert.match(r.most, /あとに でて くる ほうが おおきい/);
    assert.deepEqual([r.first, r.second, r.third], [false, false, true], 'when the help came: ' + JSON.stringify(r));
    assert.deepEqual([r.asked, r.again], [true, true], '← left without asking');
    assert.deepEqual(r.season, { both: true });
    await page.context().close();
    passed('hints: ちいさい is about ちいさい, each half has two tries, ← asks again, the event\'s 🔊 reads the hint');
  };

  /* 3. every picture whole, at every size of window */
  const sizes = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async W => {
      const K = KazuApp, bad = [], seen = {};
      const box = e => e.getBoundingClientRect(), n = x => Math.round(x);
      const inside = (what, list) => list.forEach(e => { const b = box(e); if (b.left < -1 || b.right > W + 1) bad.push(what + ' ' + n(b.left) + '-' + n(b.right)); });
      const apart = (what, list) => list.forEach((e, i) => { if (i && box(e).left < box(list[i - 1]).right - 1) bad.push(what + ' overlap by ' + n(box(list[i - 1]).right - box(e).left)); });
      const find = async (id, l, ok) => { for (let i = 0; i < 60; i++){ await play(id, l); if (ok()) return true; } bad.push('never: ' + id); };
      // どっちが おおい, three plates
      await find('compare', 2, () => all('#play .plate').length === 3); eye(); await sleep(150);
      const plates = all('#play .plate'); inside('plate', plates);
      // an emoji here is as wide as its type size; on other machines it can be narrower
      const wide1 = e => Math.max(box(e).width, parseFloat(getComputedStyle(e).fontSize));
      seen.item = wide1(q('#play .plate .item'));
      if (Math.min(...plates.map(p => box(p).height)) < 44) bad.push('a thin plate');
      if (Math.max(...plates.map(p => box(p).bottom)) > innerHeight) bad.push('plates below the screen');
      // the picture graph
      await find('g1set', 1, () => all('#play .mrow').some(m => m.querySelectorAll('.item').length === 7)); await sleep(60);
      const rows = all('#play .mrow');
      rows.forEach(m => { const it = [...m.querySelectorAll('.item')], f = box(m); apart('graph', it); if (box(it[it.length - 1]).right > f.right - 2) bad.push('graph out of its frame'); });
      const second = rows.map(m => n(box(m.querySelectorAll('.item')[1]).left));
      if (Math.max(...second) - Math.min(...second) > 1) bad.push('graph rows on different scales ' + second);
      seen.graph = wide1(q('#play .mrow .item'));
      // つぎ・まえ
      await find('seq', 2, () => all('#play .numline.oneline .nn').length >= 6); await sleep(60);
      const nn = all('#play .nn'); inside('number', nn);
      if (new Set(nn.filter(x => !x.classList.contains('now')).map(x => n(box(x).top))).size > 1) bad.push('the line of numbers is broken');
      // なかまわけ
      // (also in a wider font than this machine's: the note takes another line)
      const wide = document.createElement('style'); wide.textContent = '#play .hintline{ letter-spacing: .08em; }';
      for (const l of [0, 1, 0, 1]){ if (l === 0 && seen.sort) document.head.append(wide); seen.sort = 1; await play('sort', l); await sleep(60);
        const note = box(q('#play .hintline')).top; all('#play .tile').forEach(t => { if (box(t).bottom > note + 1) bad.push('a piece under the note'); });
        inside('box', all('#play .bin')); all('#play .bin .lbl').forEach(b => { if (b.scrollWidth > b.parentNode.clientWidth) bad.push('label ' + b.textContent); }); }
      wide.remove();
      // 1たい1
      await find('g1pair', 1, () => all('#play .pairrow').some(p => p.children.length >= 8)); await sleep(60);
      all('#play .pairrow').forEach(p => { apart('pair', [...p.children]); inside('pair', [...p.children]); });
      // ふしぎな トンネル
      for (const s of [0, 1, 2]){ K.Labs._test.start('tonneru', s); await sleep(60); if (!q('.tn-tray') || !box(q('.tn-tray')).width) bad.push('no tunnel on the screen');
        for (let i = 0; i < 5; i++){ inside('berry', all('.tn-b')); inside('tray', all('.tn-tray')); if (!K.Labs._test.q) break; K.Labs._test.solve(); await sleep(20); } }
      // the book: the ends of the line, and a hint that can be read
      K.Store.setPref('secondRoundReached', true);
      const had = K.Store.hasSticker; K.Store.hasConfirmed = () => true; K.Store.hasSticker = k => /^r2/.test(k) || had(k);   // every lesson open
      for (const id of [5, 6, 7, 12]){ K.TextbookReview.open(id); await sleep(30);
        for (let s = 0; s < 4; s++){
          press('ヒント', '#review'); await sleep(20);
          const line = all('.review-order.horizontal .review-object-choice, .review-start'); inside('row ' + id, line);
          const p = q('.review-hint p'), b = box(p), body = box(q('.review-body')), btn = box(q('.review-hint .btn'));
          if (b.height && b.width < 150) bad.push('hint ' + n(b.width) + ' wide in ' + id);
          if (b.height && btn.left < b.right - 1 && btn.top < b.bottom - 1) bad.push('hint under its button');
          const foot = box(q('.review-foot')); if (foot.height > body.height * .5) bad.push('the foot is ' + n(foot.height) + ' of ' + n(body.height));
          if (all('.review-order.vertical').length){ const top = box(all('.review-object-choice')[0]).top; if (top > foot.top) bad.push('no animals to be seen'); }
          press('いっしょに やってみる', '#review'); q('.review-check').click(); q('.review-next').click(); await sleep(20);
        } }
      // つかってみよう
      K.Store.setPref('transferReached', true); K.TransferAdventure.open(); all('.transfer-card').find(b => b.textContent.includes('あつまる')).click(); await sleep(30);
      for (const b of all('.transfer-controls .btn, .transfer-subjects .btn')){ const c = getComputedStyle(b); if (c.borderTopStyle !== 'solid' || /rgba\(0, 0, 0, 0\)|transparent/.test(c.borderTopColor + c.backgroundColor)) bad.push('does not look like a button: ' + b.textContent); }
      return { bad: [...new Set(bad)], seen };
    }, w);
    assert.deepEqual(r.bad, [], w + 'x' + h);
    const least = { 1180: 50, 1024: 44, 820: 60, 744: 55, 507: 40, 375: 36 }[w];
    assert.ok(r.seen.item >= least, w + ': a thing on the plate is ' + r.seen.item + 'px');
    assert.ok(r.seen.graph >= 20, w + ': a thing in the graph is ' + r.seen.graph + 'px');
    await page.context().close();
    passed(w + 'x' + h + ': plates, graph, numbers, boxes, pairs, tunnel and the book\'s hints are whole');
  };

  /* 4. きいろ can be read on its own pale box */
  const colours = async dark => {
    const page = await open({ dark });
    const low = await page.evaluate(async () => {
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const lum = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(d[0]) + .7152 * f(d[1]) + .0722 * f(d[2]); };
      const low = {};
      for (let i = 0; i < 12; i++){ await play('sort', i % 2); all('#play .bin').forEach(b => { const x = lum(getComputedStyle(b.querySelector('.lbl')).color), y = lum(getComputedStyle(b).backgroundColor), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (r < 4.5) low[b.getAttribute('aria-label')] = r.toFixed(1); }); }
      return low;
    });
    assert.deepEqual(low, {}); await page.context().close();
    passed('なかまわけ: the boxes\' names can be read' + (dark ? ' in the dark' : ''));
  };

  try{
    const jobs = [windows, hints, () => colours(false), () => colours(true),
      ...[[1180, 820], [1024, 768], [820, 1180], [744, 1133], [507, 820], [375, 820]].map(([w, h]) => () => sizes(w, h))];
    // a few at a time: each has a profile of its own
    const failed = [];
    for (let i = 0; i < jobs.length; i += 4)
      (await Promise.allSettled(jobs.slice(i, i + 4).map(f => f()))).forEach(x => { if (x.status === 'rejected') failed.push(x.reason); });
    failed.forEach(e => { const m = String(e.message || e); console.error(m);
      // the log of a run needs a sign-in; an annotation can be read without one
      if (process.env.GITHUB_ACTIONS) console.log('::error::' + m.slice(0, 900).replace(/\r?\n/g, ' ')); });
    assert.equal(failed.length, 0, failed.length + ' checks failed');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
