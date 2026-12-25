#!/usr/bin/env node
'use strict';
/* The second review of 2026-12-23 (a designer and an engineer): each finding again,
   against the built page, in an isolated browser profile. Never use a child's records.
   What a fix touches is looked at in every level that shares it, not only the one it was
   found in: the pairs were put right in their second level and broken in their third.
   Usage: node tools/test-review-fixes-8.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures) */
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
      window.play = async (id, l) => { K.Session.startLevel(K.Games.byId[id], l); await sleep(60); };
      window.eye = () => all('#play button').find(b => /👀/.test(b.textContent)).click();
      window.words = () => q('#play .prompt').textContent;
      window.find = async (id, l, ok) => { for (let i = 0; i < 250; i++){ K.Session.startLevel(K.Games.byId[id], l); if (ok()){ await sleep(70); return; } } throw new Error('never: ' + id + l); };
    }, reset);
    return page;
  };
  const open = async o => load(await context(o));

  /* 1. what is asked can be told apart, and is counted in its own words */
  const questions = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, out = { least: 99, wrong: [], odd: 0 };
      for (let l = 0; l < 3; l++) for (let i = 0; i < 500; i++){
        K.Session.startLevel(K.Games.byId.measure, l);
        const w = all('#play .stickbar').map(b => parseFloat(b.style.width)).sort((a, b) => a - b);
        w.forEach((x, k) => { if (k) out.least = Math.min(out.least, x - w[k - 1]); });
        if (w.length === 4) out.odd++;
      }
      const own = { いぬ: 'ひき', ねこ: 'ひき', さかな: 'ひき', ひよこ: 'わ', くるま: 'だい', バナナ: 'ほん' };
      const ends = { ひき: /^(ひき|びき|ぴき)/, わ: /^わ/, だい: /^だい/, ほん: /^(ほん|ぼん|ぽん)/ };
      const seen = new Set();
      for (const [id, l] of [['count', 2], ['numeral', 0], ['numeral', 1]]) for (let i = 0; i < 160; i++){
        heard.length = 0; K.Session.startLevel(K.Games.byId[id], l);
        const said = heard.join(''), text = words();
        const thing = Object.keys(own).find(n => said.includes(n + 'を') || said.includes(n + 'が'));
        const m = /(\d+)(\S+)/.exec(text);
        if (!thing || !m) continue;
        seen.add(thing);
        if (!ends[own[thing]].test(m[2])) out.wrong.push(text);
        if (/[^、]こ、/.test(said)) out.wrong.push(said);
        if (/(いぬ|ねこ|さかな|ひよこ)が.*ある/.test(said)) out.wrong.push(said);
      }
      out.seen = seen.size;
      return out;
    });
    assert.ok(r.odd > 50); assert.ok(r.least >= 12, 'two bars ' + r.least + ' apart');
    assert.deepEqual(r.wrong.slice(0, 5), []); assert.ok(r.seen >= 4, 'only ' + r.seen + ' kinds seen');
    await page.context().close();
    passed('bars differ by a length to be seen, and いぬ are counted ひき');
  };

  /* 2. hints that lead to the answer from wherever the child is */
  const hints = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, out = {};
      K.Store.setPref('transferReached', true);
      for (const [name, card] of [['add', 'あつまる'], ['sub', 'とんでいく']]){
        K.TransferAdventure.open(); await sleep(20); all('.transfer-card').find(b => b.textContent.includes(card)).click(); await sleep(20);
        const [a, b] = q('.transfer-prompt').textContent.match(/\d+/g).map(Number);
        const press = (i, n) => { for (let k = 0; k < n; k++) all('.transfer-controls .btn')[i].click(); };
        press(1, a); q('.transfer-check').click(); await sleep(20);
        press(1, 1); all('.transfer-actions .btn').find(x => /ヒント/.test(x.textContent)).click();
        const say = q('.transfer-feedback').textContent, label = /「(.+?)」が (\d+)/.exec(say);
        // do as it says: until the words on the screen read that number
        for (let k = 0; k < 12 && !q('.transfer-scene').textContent.includes(label[1] + '：' + label[2]); k++) press(1, 1);
        out[name] = { b, told: +label[2], kept: q('.transfer-feedback').textContent === say };
        q('.transfer-check').click();
        out[name].ok = !/みて、うごかして/.test(q('.transfer-feedback').textContent);
      }
      // 5 and 5: the walk ends on the other five
      for (let i = 0; i < 600 && !out.fives; i++){
        K.Session.startLevel(K.Games.byId.ten, 2);
        const five = all('#play .choice').filter(c => c.textContent === '5');
        if (five.length !== 2 || !/2まい/.test(words())) continue;
        await sleep(60); eye(); await sleep(60);
        const glow = five.findIndex(c => c.classList.contains('glow'));
        // where the hand is as the words are said: right afterwards it is put away
        let x = null; const say = K.Sound.say;
        K.Sound.say = t => { if (/ごとごで/.test(t)) x = parseFloat(q('.coachhand').style.left); };
        eye();
        for (let k = 0; k < 200 && x === null; k++){ K.Session._test.flushTimers(); await sleep(10); }
        K.Sound.say = say;
        const far = five.map(c => { const b = c.getBoundingClientRect(); return Math.abs(b.left + b.width / 2 - x); });
        out.fives = { glow, said: x !== null, hand: far[0] < far[1] ? 0 : 1 };
      }
      // birds are わ
      out.birds = [];
      for (const e of ['ohanami', 'dontaku']) for (let i = 0; i < 12; i++){
        const T = K.Seasons._test; T.instant(true); K.Seasons.start(e);
        for (let k = 0; k < 5; k++){ const t = q('.ss-prompt') && q('.ss-prompt').textContent; if (t && /(とり|はと)が/.test(t)) out.birds.push(t); T.answer(); await sleep(5); }
      }
      return out;
    });
    for (const k of ['add', 'sub']) assert.deepEqual([r[k].told, r[k].kept, r[k].ok], [r[k].b, true, true], k + ' ' + JSON.stringify(r[k]));
    assert.ok(r.birds.length >= 4, 'no birds came');
    r.birds.forEach(t => assert.match(t, /(とり|はと)が \d+わ/));
    assert.ok(r.fives && r.fives.said && r.fives.glow >= 0, 'no pair of fives'); assert.notEqual(r.fives.hand, r.fives.glow, 'the hand points at the five already lit');
    await page.context().close();
    passed('the story hint can be followed from the middle, the other five is pointed at, birds are わ');
  };

  /* 3. two windows, and a save that fails on the way: games of すごろく counted once */
  const store = async () => {
    const ctx = await context(), A = await load(ctx);
    await A.evaluate(() => { const S = KazuApp.Store; S.recordLevel('count', 0, 3, 8, 8); S.flush(); });
    const B = await load(ctx, false);
    await B.evaluate(() => { const S = KazuApp.Store; S.useSugoroku(); S.useSugoroku(); S.flush(); });
    const saved = await B.evaluate(k => localStorage.getItem(k), KEY);
    await A.waitForFunction(([k, v]) => localStorage.getItem(k) === v, [KEY, saved]);
    const left = await A.evaluate(() => {
      const S = KazuApp.Store, set = Storage.prototype.setItem;
      S.earnSugoroku();
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
      S.flush(); S.flush();
      Storage.prototype.setItem = set;
      S.setPref('name', 'か'); S.flush();
      return S.sugorokuLeft();
    });
    assert.equal(left, 2, 'three, two played over there, one earned here');
    await ctx.close();
    passed('a save that failed does not count the other window\'s games again');
  };

  /* 4. nothing over another, cut, or too small to touch, at every size */
  const sizes = async (w, h) => {
    const page = await open({ w, h });
    const bad = await page.evaluate(async ([W, H]) => {
      const K = KazuApp, bad = [], n = Math.round, box = e => e.getBoundingClientRect();
      const seen = e => { const b = box(e); return b.width > 0 && b.height > 0; };
      const inside = (what, list) => list.filter(seen).forEach(e => { const b = box(e); if (b.left < -1 || b.right > W + 1) bad.push(what + ' ' + n(b.left) + '-' + n(b.right)); });
      const touch = (what, list, min) => list.filter(seen).forEach(e => { const b = box(e); if (Math.min(b.width, b.height) < min - 1)   // a screen coming in is drawn 1.5% small
         bad.push(what + ' ' + n(b.width) + 'x' + n(b.height) + ' ' + e.textContent.slice(0, 8)); });
      const whole = (what, e) => { if (e && e.scrollWidth > e.clientWidth + 1) bad.push(what + ' cut: ' + e.textContent); };
      // 1たい1: every level, before the pairing and after it, with the empty places
      const rows = what => { const rs = all('#play .pairrow').map(r => [...r.children]);
        rs.forEach(list => { inside(what, list); list.forEach((e, i) => { const b = box(e);
          if (i && b.left < box(list[i - 1]).right - 1) bad.push(what + ' overlap ' + n(box(list[i - 1]).right - b.left));
          if (Math.abs(b.width - b.height) > 2) bad.push(what + ' out of shape');
          if (parseFloat(getComputedStyle(e).fontSize) > b.width * .8) bad.push(what + ' bigger than its place'); }); });
        const [a, b] = rs; for (let i = 0; i < Math.min(a.length, b.length); i++) if (Math.abs(box(a[i]).left - box(b[i]).left) > 1.5) bad.push(what + ' not over its partner');
        if (box(a[0]).bottom > box(b[0]).top + 1) bad.push(what + ' rows overlap'); };
      let slots = 0;
      // the empty places come in half of the questions: nine without one is rare, not wrong, so go on
      for (let l = 0; l < 3; l++) for (let i = 0; i < 9 || (l === 2 && !slots && i < 60); i++){
        await play('g1pair', l); await sleep(30); rows('pair L' + (l + 1));
        const [a, b] = all('#play .pairrow').map(r => [...r.children]);
        for (let k = 0; k < Math.min(a.length, b.length); k++){ a[k].click(); b[k].click(); }
        if (l === 2){ await sleep(750); if (q('#play .pairslot')){ slots++; await sleep(60); } rows('pair L3 after'); }
      }
      if (!slots) bad.push('no places to fill were seen');
      // なかまづくり: nothing stands on another
      for (const l of [0, 2]) for (let i = 0; i < 12; i++){
        await play('g1set', l); const o = all('#play .objfield .obj'); if (!o.length) continue;
        const size = parseFloat(getComputedStyle(o[0]).fontSize), c = o.map(e => { const b = box(e); return [b.left + b.width / 2, b.top + b.height / 2]; });
        c.forEach((p, k) => { for (let j = 0; j < k; j++){ const d = Math.hypot(p[0] - c[j][0], p[1] - c[j][1]); if (d < size * .95) bad.push('g1set L' + (l + 1) + ' ' + n(d) + ' apart, ' + n(size) + ' across'); } });
      }
      // かずの じゅんばん: one line, with +2 between
      for (const re of [/2ずつ ふえて/, /10ずつ ふえて/, /へって/]){
        await find('seq', 2, () => re.test(words())); eye(); await sleep(150);
        const line = all('#play .numline > *'); inside('number', line);
        line.forEach((e, i) => { if (i && box(e).left < box(line[i - 1]).left) bad.push('the line is broken at ' + e.textContent); });
        all('#play .nn').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) bad.push('number wider than its card ' + e.textContent); });
      }
      // なかまわけ, three boxes
      await play('sort', 2); all('#play .bin .lbl').forEach(e => { const b = box(e.parentNode), r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(); if (t.left < b.left + 1 || t.right > b.right - 1) bad.push('box name out of its box: ' + e.textContent); });
      // the name of the level; the buttons of the lessons
      if (W > 600) for (const [id, l] of [['compare', 0], ['g1shiki', 0], ['seq', 2]]){ await play(id, l); whole('title', q('#play .topbar h2')); }
      for (const [id, l] of [['count', 2], ['clock', 2], ['compare', 2]]){ await play(id, l); eye(); await sleep(60); touch('button', all('#play .choices .btn, #play .prompt .btn-round'), 47); }
      // かずぴょん says it whole
      K.Home.render(); K.UI.show('home'); await sleep(60);
      const line = q('.home-kazu-line'), was = line.textContent;
      for (const t of [was, 'きょうは かぞえようは どうかな？', 'きょうは たくさん できたね。 また あした！']){ line.textContent = t; if (line.scrollHeight > line.clientHeight + 2) bad.push('かずぴょん is cut: ' + t); }
      line.textContent = was;
      if (W < 600) all('.gamecard .nm').forEach(e => { if (parseFloat(getComputedStyle(e).fontSize) < 12) bad.push('small name ' + e.textContent); });
      // つかってみよう
      K.Store.setPref('transferReached', true); K.TransferAdventure.open(); all('.transfer-card')[2].click(); await sleep(40);
      const pieces = all('.transfer-piece'); if (new Set(pieces.slice(0, 4).map(e => n(box(e).left))).size < 2) bad.push('pieces one to a row');
      touch('piece', pieces, 48); all('.transfer-amount').forEach(e => { if (e.getClientRects().length > 1) bad.push('number and counter apart'); });
      // the new games, every stage
      for (const g of K.Labs.list()) for (let s = 0; s < 3; s++){
        K.Labs._test.start(g.id, s); await sleep(40);
        for (let i = 0; i < 5; i++){
          const at = g.id + (s + 1);
          inside(at, all('#lab button, #lab .tn-tray, #lab .tn-b, #lab .wk-slot'));
          touch(at, all('#lab .lab-key, #lab .lab-choice, #lab .lab-controls .btn, #lab .mc-del'), 48);
          if (W >= 375 && i === 0) whole(at, q('#lab .topbar h2'));
          if (!K.Labs._test.q) break; K.Labs._test.solve(); await sleep(15);
        } }
      // すごろく: every board
      for (const [name, a] of [['20', [20, 'kazu', 'one', '', { play: 'goal' }]], ['50', [50, 'kazu', 'sum', '', { play: 'goal' }]], ['100', [100, 'kazu', 'sum', '', { play: 'goal' }]], ['くり', [20, 'kazu', 'two', '', { play: 'collect' }]], ['しらべ', [20, 'family', 'one', '', { play: 'goal', tally: 1 }]]]){
        K.Sugoroku.open(); K.Sugoroku._test.start(...a); await sleep(90);
        const sq = all('#sugoroku .sg-play .sg-sq').filter(seen); inside('board ' + name, sq);
        const pad = box(q('#sugoroku .sg-startpad')); if (pad.left < -1) bad.push('start off the screen in ' + name);
        const bottom = Math.max(...sq.map(e => box(e).bottom)), roll = box(all('#sugoroku .sg-roll').find(seen));
        if (bottom > roll.top + 1) bad.push('board ' + name + ' over its button'); if (roll.bottom > H + 1) bad.push('roll below the screen in ' + name);
        if (roll.width < roll.height) bad.push('roll is one letter wide in ' + name);
        if (H > 900 && W < 680) touch('square ' + name, sq.slice(0, 3), 44);
      }
      return [...new Set(bad)];
    }, [w, h]);
    if (shots) await page.screenshot({ path: path.join(shots, 'fixes8-' + w + '.png') });
    assert.deepEqual(bad, [], w + 'x' + h);
    await page.context().close();
    passed(w + 'x' + h + ': pairs in every level, sets, numbers, boxes, titles, the new games and すごろく');
  };

  /* 5. small words that can be read */
  const colours = async dark => {
    const page = await open({ dark });
    const low = await page.evaluate(async () => {
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const lum = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(d[0]) + .7152 * f(d[1]) + .0722 * f(d[2]); };
      const low = [];
      for (const g of KazuApp.Games.list) g.levels.forEach((l, i) => KazuApp.Store.recordLevel(g.id, i, 3, 8, 8));
      KazuApp.Sugoroku.open(); await sleep(60);
      all('#sugoroku .sg-size').forEach(e => { const x = lum(getComputedStyle(e).color), y = lum(getComputedStyle(e.closest('.btn')).backgroundColor), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (r < 4.5) low.push(e.textContent + ' ' + r.toFixed(1)); });
      return low;
    });
    assert.deepEqual(low, []); await page.context().close();
    passed('すごろく: the sizes of the boards can be read' + (dark ? ' in the dark' : ''));
  };

  try{
    const jobs = [questions, hints, store, () => colours(false), () => colours(true),
      ...[[1180, 820], [1024, 768], [768, 1024], [744, 1133], [507, 1024], [375, 1024]].map(([w, h]) => () => sizes(w, h))];
    const failed = [];
    for (let i = 0; i < jobs.length; i += 4)
      (await Promise.allSettled(jobs.slice(i, i + 4).map(f => f()))).forEach(x => { if (x.status === 'rejected') failed.push(x.reason); });
    failed.forEach(e => { const m = String(e.message || e); console.error(m);
      if (process.env.GITHUB_ACTIONS) console.log('::error::' + m.slice(0, 900).replace(/\r?\n/g, ' ')); });
    assert.equal(failed.length, 0, failed.length + ' checks failed');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
