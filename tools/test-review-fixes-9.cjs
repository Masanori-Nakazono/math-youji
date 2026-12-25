#!/usr/bin/env node
'use strict';
/* The third review of 2026-12-23 (a designer and an engineer): each finding again, against
   the built page, in an isolated browser profile. Never use a child's records.
   Two of the checks are for a kind of mistake rather than one place: that a finger reaches
   every button of every game, and that 👀 pressed twice always shows something.
   Usage: node tools/test-review-fixes-9.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures) */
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
      window.find = async (id, l, ok) => { for (let i = 0; i < 600; i++){ K.Session.startLevel(K.Games.byId[id], l); if (ok()){ await sleep(70); return; } } throw new Error('never: ' + id + l); };
    }, reset);
    return page;
  };
  const open = async o => load(await context(o));

  /* 1. a finger reaches what it is meant to press. Buttons pressed by script are pressed
     wherever they are: the middle of a plate lay under the clear part of a number for weeks.
     The number's own font is not here (no network), so its tall box is put on by hand. */
  const reach = async (w, h, part) => {
    const page = await open({ w, h });
    await page.addStyleTag({ content: '#play .playfield > div[style*="font-size"]{ padding-bottom: 4em; margin-bottom: -4em; }' });
    const r = await page.evaluate(async part => {
      const K = KazuApp, out = { bad: [], n: 0, plates: 0 };
      for (const [gi, g] of K.Games.list.entries()) if (gi % 2 === part) for (let l = 0; l < g.levels.length; l++) for (let i = 0; i < 5; i++){
        K.Session.startLevel(g, l); await sleep(25);
        for (const b of all('#play .choices button, #play .choices [role=button], #play .topbar button, #play .prompt button')){
          if (b.disabled || !b.offsetParent || getComputedStyle(b).pointerEvents === 'none') continue;
          const c = b.getBoundingClientRect(); let dead = 0;
          for (let x = 2; x < 9; x++) for (let y = 2; y < 9; y++){
            const t = document.elementFromPoint(c.x + c.width * x / 10, c.y + c.height * y / 10);
            if (!t || !b.contains(t)) dead++;
          }
          out.n++; if (b.matches('.pickset')) out.plates++;
          if (dead > 4) out.bad.push(g.id + ' L' + (l + 1) + ' ' + b.className + ' ' + b.textContent.slice(0, 12) + ' ' + dead + '/49');
        }
      }
      return out;
    }, part);
    assert.deepEqual([...new Set(r.bad)].slice(0, 6), [], w + ' wide'); assert.ok(r.n > 300);
    if (part === 0) assert.ok(r.plates > 0, 'no plates were looked at');
    await page.context().close();
    passed(w + 'x' + h + ': a finger reaches every button, half ' + (part + 1) + ' of the games (' + r.n + ' buttons)');
  };

  /* 2. 👀 pressed twice always shows something */
  const eyes = async part => {
    const page = await open();
    const r = await page.evaluate(async part => {
      const K = KazuApp, T = K.Session._test, out = { bad: [], n: 0 };
      // (a story that has gone on to its question by itself has taken its hint with it)
      const twice = async name => {
        const b = q('#play .showbtn'); if (!b) return;
        const asked = () => q('#play .prompt .txt').textContent, at = asked(); out.n++; b.click(); await sleep(4);
        if (!/みせるね/.test(q('#play .feedback').textContent)){ b.click(); await sleep(4); }
        for (let t = 0; t < 4 && !q('#play').classList.contains('walking'); t++){ T.flushTimers(1); await sleep(2); }
        if (!q('#play').classList.contains('walking') && /みせるね|^$/.test(q('#play .feedback').textContent)
          && asked() === at) out.bad.push(name + ' ' + words());
      };
      for (const [gi, g] of K.Games.list.entries()) if (gi % 3 === part) for (let l = 0; l < g.levels.length; l++) for (let i = 0; i < 14; i++){
        K.Session.startLevel(g, l); await sleep(8); await twice(g.id + ' L' + (l + 1));
      }
      if (part === 0){
        await find('sub', 2, () => /しきを/.test(words()) && String(T.answer) === '0'); await twice('ひきざん 0');
        await find('g1set', 2, () => /じぶんで/.test(words())); await twice('じぶんで あつめる');
      }
      return out;
    }, part);
    assert.deepEqual([...new Set(r.bad)], []); assert.ok(r.n > 150, 'only ' + r.n + ' questions');
    await page.context().close(); passed('👀 twice always shows something (' + r.n + ' questions, part ' + (part + 1) + ')');
  };

  /* 3. taking all away, and three numbers that make ten */
  const methods = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, T = K.Session._test, out = {};
      const walk = async () => { for (let i = 0; i < 60; i++){ T.flushTimers(1); await sleep(3); if (!q('#play').classList.contains('walking')) break; } };
      await find('sub', 2, () => /しきを/.test(words()) && String(T.answer) === '0');
      eye(); await sleep(30);
      const dots = all('#play .dot'), faint = () => all('#play .dot.coachgone').length;
      out.dots = dots.length; out.before = faint(); dots[0].click(); out.one = faint(); dots[0].click(); out.again = faint();
      eye(); await walk(); out.after = faint(); out.zero = q('#play .feedback').textContent; out.locked = T.locked;

      await find('ten', 2, () => !!q('#play .three-sum'));
      const key = v => all('#play .padkey').find(b => b.textContent === String(v)).click(), sum = () => q('#play .three-sum').textContent.replace(/\s/g, '');
      const slots = () => all('#play button.three-slot');
      key(7); key(8); out.sum = sum(); eye(); await sleep(60);
      out.over = all('#play .three-over .dot').length;
      out.tall = Math.round(Math.min(...slots().map(b => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height))));
      slots()[1].click(); out.back = sum(); out.filled = all('#play .cell .dot').length;
      key(1); slots()[0].click(); out.first = sum();      // the first of two: the other moves up
      eye(); await walk(); out.shown = sum(); out.mistakes = T.mistakes;
      key(3); out.done = T.locked; out.mistakes2 = T.mistakes;
      // a miss is cleared, and the numbers can be chosen again
      await find('ten', 2, () => !!q('#play .three-sum')); key(9); key(9); key(9);
      await sleep(800); out.cleared = sum(); key(4); out.on = sum();
      return out;
    });
    assert.equal(r.before, 0); assert.equal(r.one, 1); assert.equal(r.again, 1); assert.equal(r.after, r.dots); assert.equal(r.locked, false);
    assert.match(r.zero, /とって みよう/); assert.doesNotMatch(r.zero, /(^|[^0-9])0/);
    assert.equal(r.sum, '7＋8＋?＝10'); assert.equal(r.over, 5); assert.ok(r.tall >= 48, 'a number to take back is ' + r.tall);
    assert.equal(r.back, '7＋?＋?＝10'); assert.equal(r.filled, 7); assert.equal(r.first, '1＋?＋?＝10');
    assert.equal(r.shown, '5＋2＋?＝10'); assert.equal(r.mistakes, 0); assert.equal(r.done, true); assert.equal(r.mistakes2, 0);
    assert.equal(r.cleared, '?＋?＋?＝10'); assert.equal(r.on, '4＋?＋?＝10');
    await page.context().close(); passed('taking all away can be done; three numbers can be taken back, and the ten shows them');
  };

  /* 4. words that fit what is there, and questions that move on */
  const wording = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, S = K.Store, L = K.Labs._test, out = {};
      L.start('hakaru', 1); await sleep(30);
      L.key(L.q.len === 1 ? 2 : 1); await sleep(30); out.none = q('#lab').textContent;
      out.rest = 0;
      for (let i = 0; i < 40; i++){
        const seen = []; L.start('wakeru', 1);
        for (let k = 0; k < 5; k++){ const p = L.q; await sleep(2); seen.push(q('.lab-prompt').textContent.replace(/\s/g, '')); L.solve(); for (let z = 0; z < 60 && L.q === p; z++) await sleep(3); }
        if (new Set(seen).size < 5){ out.rest++; out.seen = seen; }
      }
      S.setPref('transferReached', true); K.TransferAdventure.open(); q('[data-mission="1"]').click(); await sleep(20);
      out.bus = q('.transfer-scene').textContent;
      const c = getComputedStyle(q('.transfer-actions .btn-ghost')); out.edge = [parseFloat(c.borderTopWidth), c.backgroundColor, c.borderTopColor];
      K.TransferAdventure.open(); q('[data-mission="0"]').click(); await sleep(20); out.snack = q('.transfer-scene').textContent;

      S.setPref('secondRoundReached', true); const R = K.TextbookReview; out.twice = 0; out.asked = 0;
      K.Games.list.forEach(g => g.levels.forEach((l, i) => S.addSticker(g.id + ':' + i))); S.addSticker('r2:0');
      const sig = x => [x.type, x.a, x.b, x.n, x.reverse].join();
      for (let i = 0; i < 25; i++){
        R.open(1); let last = '';
        for (let k = 0; k < 8 && R.inspect(); k++){ const x = R.inspect().q; out.asked++; if (sig(x) === last) out.twice++; last = sig(x); q('#review [data-number="' + x.answer + '"]').click(); q('.review-check').click(); q('.review-next').click(); }
      }
      K.Sugoroku.build(); K.Sugoroku.open(); const T = K.Sugoroku._test, at = n => q('#sugoroku .sg-make .sg-sq[data-n="' + n + '"]').textContent;
      T.make({ size: 20, jump: [3, 19], back: [], pokes: {} }, -1); out.goal = [at(3), at(19)];
      return out;
    });
    assert.match(r.none, /まず (つみき|ボール)を リボンの うえに/); assert.doesNotMatch(r.none, /あかく/);
    assert.equal(r.rest, 0, 'the same question again: ' + r.seen);
    assert.match(r.bus, /のせた/); assert.doesNotMatch(r.bus, /もってきた/); assert.match(r.snack, /もってきた/);
    assert.ok(r.edge[0] >= 1 && !/, 0\)|transparent/.test(r.edge[1] + r.edge[2]), 'ヒント looks like words: ' + r.edge);
    assert.equal(r.asked, 200); assert.equal(r.twice, 0); assert.match(r.goal[0], /5$/); assert.match(r.goal[1], /20$/);
    await page.context().close(); passed('はかる, わける, バス, the book and つくる say what is there, and do not ask the same again');
  };

  /* 5. everything inside its place, at every size */
  const sizes = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async () => {
      const K = KazuApp, S = K.Store, T = K.Session._test, out = { bad: [], home: [] };
      const box = e => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return b.width ? b : e.getBoundingClientRect(); };
      const cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const broken = e => {
        const t = e.textContent, n = e.firstChild; if (!n || n.nodeType !== 3) return false;
        const r = document.createRange(); let top = null;
        for (let i = 0; i < t.length; i++){
          r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getClientRects()[0]; if (!b || !b.width) continue;
          if (top !== null && b.top > top + b.height * .6 && !/[\s　、。！？）]/.test(t[i - 1]) && !/[（\s　]/.test(t[i])) return true;
          top = b.top;
        }
        return false;
      };
      const walk = async () => { for (let i = 0; i < 60; i++){ T.flushTimers(1); await sleep(3); if (!q('#play').classList.contains('walking')) break; } };
      // かぞえよう 1〜5: the last number, whole, and no picture on another
      for (const n of [2, 5]){
        await find('count', 0, () => all('#play .obj').length === n); await sleep(60);
        all('#play .obj').forEach(o => o.click()); await sleep(260);
        const f = q('#play .objfield').getBoundingClientRect(), t = all('#play .obj .tag').map(x => x.getBoundingClientRect());
        if (t.length !== n || t.some(b => b.right > f.right - 1 || b.left < f.left + 1)) out.bad.push('かぞえよう ' + n);
        const mid = all('#play .obj').map(x => { const b = x.getBoundingClientRect(); return b.x + b.width / 2; }), size = parseFloat(getComputedStyle(q('#play .obj')).fontSize);
        if (mid.some((x, i) => i && x - mid[i - 1] < size * .95)) out.bad.push('かぞえよう ' + n + ': on top of each other');
      }
      // なかまづくり L2: the number stands over its picture, not on it
      await find('g1set', 1, () => /いくつ/.test(words())); eye(); await sleep(60); eye(); await walk(); await sleep(350);
      const tags = all('#play .item > .ctag'); if (!tags.length) out.bad.push('no numbers on the graph');
      tags.forEach(t => { const a = t.getBoundingClientRect(), b = t.parentNode.getBoundingClientRect(), hid = Math.max(0, a.bottom - b.top) / b.height; if (hid > .25) out.bad.push('a number hides its picture ' + hid.toFixed(2)); });
      tags.slice(1).forEach((t, i) => { if (cross(t.getBoundingClientRect(), tags[i].getBoundingClientRect())) out.bad.push('numbers on each other'); });
      for (const l of [1, 2]){
        await play('g1pair', l); await sleep(60);
        // the marks are for the ones left over: join the pairs first, or there is nothing to mark
        for (let g = 0; g < 12; g++){ const two = all('#play .pairrow').map(x => [...x.querySelectorAll('.pairitem:not(.paired):not(.leftover)')][0]); if (two.length < 2 || !two[0] || !two[1]) break; two[0].click(); two[1].click(); }
        for (let g = 0; g < 40 && !q('#play .leftover'); g++) await sleep(50);
        eye(); await sleep(40); eye(); await walk(); await sleep(350);
        if (l === 1 && !q('#play .pairitem > .ctag')) out.bad.push('1たい1: no marks to look at');
        all('#play .pairitem > .ctag').forEach(t => { const a = t.getBoundingClientRect(), b = t.parentNode.getBoundingClientRect(); if (a.width > b.width * .5) out.bad.push('1たい1 L' + (l + 1) + ': the number is ' + (a.width / b.width).toFixed(2) + ' of its thing'); });
      }
      // how it ends, with a companion beside a long heading
      ['count', 'flash', 'numeral', 'seq'].forEach(g => [0, 1, 2].forEach(i => { S.recordLevel(g, i, 3, 8, 8); S.addSticker(g + ':' + i); })); S.setBuddy('flash:0');
      for (let k = 0; k < 2; k++){
        K.Session.startAdventure(K.Adventures.target());
        for (let i = 0; i < 6 && K.UI.currentName() === 'play'; i++){ const at = T.idx; T.forceCorrect(); for (let z = 0; z < 20 && T.idx === at && K.UI.currentName() === 'play'; z++){ T.flushTimers(3); await sleep(6); } }
        for (let z = 0; z < 40 && K.UI.currentName() !== 'result'; z++){ T.flushTimers(4); await sleep(10); }
        await sleep(400);
        const news = q('#result .bond-news'); if (!news){ out.bad.push('no companion at the end'); continue; }
        [...news.children].map(box).forEach(b => all('#result .result-msg, #result .diagnostic-badge, #result .stars svg').forEach(e => { if (cross(box(e), b)) out.bad.push('the companion on ' + (e.textContent || 'a star')); }));
        if (broken(q('#result .bond-text'))) out.bad.push('broken: ' + q('#result .bond-text').textContent);
      }
      // home: what かずぴょん says
      if (innerWidth >= 960) for (const buddy of [0, 1]){
        S.setPref('buddy', null); if (buddy) S.setBuddy('flash:0');
        K.Home.render(); K.UI.show('home'); await sleep(60);
        if (!!q('.home-buddy') !== !!buddy) out.bad.push('the companion at home');
        const e = q('.home-kazu-line');
        for (const t of ['きょうの れんしゅうが まってるよ', 'かずぴょんの こたえ、あってるか みて くれる？', 'ヒノアラシの ボールが まってるよ。あけに いこう！', 'きょうは たくさん がんばったね。しまで あそぼう',
          'せいくらべに しるしが ついたよ。アルバムで みてね', 'きのみが あるよ。しまで ポケモンに あげよう', 'シールブックで あいぼうを えらぼう！', 'こんどは きみが せんせい！ もんだいを だして みて',
          'すごろくで あそぼう！ サイコロを ふって すすむよ', 'きのう おうちのひとに おしえて あげたね。はなまる！']){
          e.textContent = t; if (e.scrollHeight > e.clientHeight + 3) out.home.push((buddy ? 'with a companion: ' : '') + t);
        }
        if (all('.home-head .btn-round').pop().getBoundingClientRect().right > innerWidth + 1) out.bad.push('home buttons off the side');
      }
      // すごろく: the cards inside the window
      K.Sugoroku.build(); K.Sugoroku.open(); K.Sugoroku._test.instant(true);
      for (const o of [{}, { way: 'home' }]){
        K.Sugoroku._test.start(20, 'kazu', 'card', '', o); await sleep(60);
        const c = all('#sugoroku .sg-card').map(e => e.getBoundingClientRect()); if (c.length < 3) out.bad.push('no cards');
        c.forEach((b, i) => { if (b.left < 1 || b.right > innerWidth - 1 || (i && b.left < c[i - 1].right)) out.bad.push('card ' + Math.round(b.left) + '-' + Math.round(b.right)); });
        all('#sugoroku .sg-card-frame').forEach(f => { const b = f.getBoundingClientRect(); [...f.children].forEach(x => { if (x.getBoundingClientRect().right > b.right + 1) out.bad.push('a place outside its card'); }); });
      }
      // the book: names and「なかま」in one piece
      K.Book.open(); await sleep(80);
      const cut = all('#book .pokemon-rarity, #book .pokemon-name').filter(e => e.offsetParent && broken(e)).map(e => e.textContent);
      if (cut.length) out.bad.push('book: ' + cut.length + ' ' + [...new Set(cut)].slice(0, 6));
      return out;
    });
    if (shots) await page.screenshot({ path: path.join(shots, 'r9-book-' + w + '.png') });
    assert.deepEqual([...new Set(r.bad)], [], w + ' wide'); assert.deepEqual(r.home, [], w + ' wide: cut');
    await page.context().close(); passed(w + 'x' + h + ': numbers, cards, names, the companion and what かずぴょん says are whole');
  };

  /* 6. the shadow hint, seen on a dark board */
  const shadow = async dark => {
    const page = await open({ dark });
    const f = await page.evaluate(async () => { await play('shape', 1); eye(); await sleep(400); return getComputedStyle(q('#play .silhouette')).filter; });
    assert.equal(/invert\(1\)/.test(f), dark, f);
    await page.context().close(); passed('the shadow of a shape stands out ' + (dark ? 'in the dark' : 'in the light'));
  };

  try{
    const jobs = [methods, wording, () => shadow(true), () => shadow(false), () => eyes(0), () => eyes(1), () => eyes(2),
      ...[[1180, 820], [768, 1024], [375, 1024]].flatMap(([w, h]) => [0, 1].map(p => () => reach(w, h, p))),
      ...[[1366, 1024], [1180, 820], [1024, 768], [820, 1180], [768, 1024], [744, 1133], [507, 1024], [375, 1024]].map(([w, h]) => () => sizes(w, h))];
    const failed = [];
    for (let i = 0; i < jobs.length; i += 4)
      (await Promise.allSettled(jobs.slice(i, i + 4).map(f => f()))).forEach(x => { if (x.status === 'rejected') failed.push(x.reason); });
    failed.forEach(e => { const m = String(e.message || e); console.error(m);
      if (process.env.GITHUB_ACTIONS) console.log('::error::' + m.slice(0, 900).replace(/\r?\n/g, ' ')); });
    assert.equal(failed.length, 0, failed.length + ' checks failed');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
