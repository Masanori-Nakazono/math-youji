#!/usr/bin/env node
'use strict';
/* きょうの れんしゅう, against the built page: a question that was missed comes back a few
   questions later and again on the next day, the day starts and ends on something the child
   can do, and no game follows itself. No child's records are used.
   Usage: node tools/test-comes-back.cjs     (BACK_DIST=file tries another build, BACK_ONLY=name one test) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.BACK_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const recorded = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../src/voices/phrases.json'), 'utf8')).phrases.map(p => p.text));

(async () => {
  const server = http.createServer((req, res) => {
    if (!/^\/(index\.html)?$/.test(req.url)){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/^https:\/\//, r => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const K = window.K = KazuApp, S = window.S = K.Store, T = window.T = K.Session._test;
    K.Sound.hush(); K.Sound.voiceOn = K.Sound.sfxOn = false; window.said = []; K.Sound.say = t => { said.push(t); };
    window.pre = []; K.Games.list.forEach(g => { if (K.Progress.stageOf(g) === 'pre') g.levels.forEach((l, i) => pre.push([g.id, i])); });
    /* a child who has played `levels`; `weak(n)` says which of them are hard */
    window.child = (levels, weak = () => false) => {
      S.reset(); S.recordDiagnostic([], null);
      levels.forEach(([g, i], n) => {
        S.recordLevel(g, i, 2, 6, 8); S.markIntroduced(g, i);
        for (let k = 0; k < 10; k++) S.noteOutcome(g, i, weak(n) ? k % 3 === 0 : k !== 4);
      });
    };
    window.pips = () => [...document.querySelectorAll('#play .pips .pip')];
    /* this question with help (so it is not done alone), or right away; then the next one */
    window.step = missed => {
      // a story plays before there is anything to help with
      for (let i = 0; missed && !T.helped && i < 30; i++){ document.querySelector('#play .showbtn').click(); if (!T.helped) T.flushTimers(1); }
      if (missed && !T.helped) throw new Error('no help on ' + T.item);
      T.forceCorrect();
    };
    window.next = () => T.flushTimers(1);
    window.yesterday = () => { const f = S.data.facts; for (const k in f) f[k][2]--; };
    window.start = () => { K.Session.startDaily(10); said.length = 0; };
  });

  const tests = {
    /* the same game never follows itself, and both ends are something the child does well */
    async order(){
      const r = await page.evaluate(() => {
        const out = [];
        for (const [name, top, every] of [['early', 1, 6], ['middle', 2, 6], ['late', 3, 5]]){
          child(pre.filter(x => x[1] < top), n => n % every === 0);
          let same = 0, ends = 0, bad = 0, hard = 0; const N = 150;
          for (let n = 0; n < N; n++){
            start(); const p = T.planGames.map(x => x.split(':')), weak = x => S.recentAccuracy(x[0], +x[1]) < .6;
            if (p.length !== 10) bad++;
            if (p.some((x, i) => i && p[i - 1][0] === x[0])) same++;
            if (weak(p[0]) || weak(p[9])) ends++;
            hard += p.filter(weak).length;
          }
          out.push({ name, same: same / N, ends: ends / N, bad, hard: hard / N });
        }
        return out;
      });
      for (const x of r){ assert.ok(x.same <= .02 && x.ends <= .04 && !x.bad, JSON.stringify(x)); assert.ok(x.hard > 1.2, 'still aimed at the hard ones ' + JSON.stringify(x)); }
    },
    /* missed: the very same fact, three or more later, not last, still ten questions, two at most */
    async returns(){
      const r = await page.evaluate(() => {
        const bad = []; let came = 0;
        for (let n = 0; n < 40; n++){
          child(pre.filter(x => x[1] < 2)); start();
          const missed = [];
          for (let i = 0; i < 10; i++){
            const again = T.planAgain[i], miss = !again && i < 5;
            if (again){ if (!missed.some(m => m.item === T.item && i - m.at >= 3) || i === 9) bad.push('came back wrong ' + T.item + ' at ' + i); came++; }
            if (miss) missed.push({ item: T.item, at: i });
            step(miss); next();
          }
          if (T.planLength !== 10) bad.push('length ' + T.planLength);
          if (T.planAgain.filter(Boolean).length !== 2) bad.push('returns ' + T.planAgain);
          if (K.UI.currentName() !== 'result') bad.push('not finished');
        }
        return { bad: bad.slice(0, 4), came };
      });
      assert.deepEqual(r.bad, []); assert.equal(r.came, 80);
    },
    /* done alone this time: a flower, the words for it, and no longer on the list to practise */
    async grown(){
      const r = await page.evaluate(() => {
        child(pre.filter(x => x[1] < 2)); do start(); while (!/^numeral:q2n/.test(T.item));
        const out = { first: T.item }; step(true);
        out.sprout = T.planAgain.indexOf('now'); out.marked = pips()[out.sprout].classList.contains('again'); out.red = pips()[0].classList.contains('miss');
        next();
        while (T.idx < out.sprout){ step(false); next(); }
        out.title = document.querySelector('#play .topbar').textContent; said.length = 0; T.flushTimers(1); out.hello = said.slice();
        said.length = 0; [...document.querySelectorAll('#play .choice')].find(b => b.textContent === String(T.answer)).click(); out.praise = said.slice(); out.words = document.querySelector('#play .feedback').textContent;
        out.flower = pips()[out.sprout].className; out.mended = pips()[0].className; out.shaky = T.shaky.length; out.grown = T.grown.map(x => x.key);
        next(); while (K.UI.currentName() === 'play'){ step(false); next(); }
        const q = s => document.querySelector('#result ' + s);
        out.result = q('.grown-back') && q('.grown-back').textContent; out.list = !!q('.shaky'); out.offer = q('.explain-offer') && q('.explain-offer').dataset.fact;
        return out;
      });
      assert.ok(r.sprout >= 3 && r.marked && r.red, JSON.stringify(r)); assert.match(r.title, /🌱 さっきの もんだい/);
      assert.ok(r.hello.some(t => t.startsWith('さっきの問題に、戻ってきたよ。')), 'said on coming back ' + r.hello);
      assert.deepEqual(r.praise, ['もう一度、できたね！']); assert.match(r.words, /🌷もういちど できたね/);
      assert.match(r.flower, /grown/); assert.match(r.mended, /mended/); assert.doesNotMatch(r.mended, /miss/);
      assert.equal(r.shaky, 0); assert.deepEqual(r.grown, [r.first]); assert.match(r.result, /じぶんで できたよ/); assert.equal(r.list, false); assert.equal(r.offer, r.first);
      for (const t of ['さっきの問題に、戻ってきたよ。', 'もう一度、できたね！']) assert.ok(recorded.has(t), 'no recording: ' + t);
    },
    /* missed again: not a third time today, but tomorrow, and on the day after one right answer too */
    async nextDay(){
      const r = await page.evaluate(() => {
        child(pre.filter(x => x[1] < 2)); start();
        const item = T.item, out = { days: [] }; step(true); next();
        while (T.idx < T.planAgain.indexOf('now')){ step(false); next(); }
        step(true); out.third = T.planAgain.filter(x => x === 'now').length; out.pip = pips()[T.idx].className; out.kept = T.shaky.map(x => x.key).includes(item);
        next(); while (K.UI.currentName() === 'play'){ step(false); next(); }
        start(); out.sameDay = T.planAgain.some(Boolean);
        for (let d = 0; d < 3; d++){
          yesterday(); start(); const at = T.planItems.indexOf(item); out.days.push(at);
          if (d === 0){ out.edge = at === 0 || at === 9; }
          while (K.UI.currentName() === 'play'){ if (T.idx === at){ out.item = T.item === item; out.title = document.querySelector('#play .topbar').textContent; } step(false); next(); }
        }
        return out;
      });
      assert.equal(r.third, 1); assert.match(r.pip, /miss/); assert.equal(r.kept, true); assert.equal(r.sameDay, false);
      assert.ok(r.days[0] > 0 && r.days[1] > 0 && r.days[2] === -1, 'days ' + r.days); assert.equal(r.edge, false); assert.equal(r.item, true); assert.match(r.title, /🌱 まえの もんだい/);
    },
    /* near the end there is no room today: nothing is pushed in, and it is there tomorrow */
    async late(){
      const r = await page.evaluate(() => {
        child(pre.filter(x => x[1] < 2)); start(); while (T.idx < 8){ step(false); next(); }
        const item = T.item; step(true); const out = { again: T.planAgain.some(Boolean), n: T.planLength };
        next(); step(false); next(); yesterday(); start(); out.tomorrow = T.planItems.includes(item); return out;
      });
      assert.deepEqual(r, { again: false, n: 10, tomorrow: true });
    },
    /* a level, とっくん and the three check questions are as they were; a check's place is not taken */
    async others(){
      const r = await page.evaluate(() => {
        const out = {}; child(pre.filter(x => x[1] < 2));
        K.Session.startLevel(K.Games.byId.numeral, 0); const n = T.planLength; step(true); out.level = [T.planAgain.some(Boolean), T.planLength === n];
        S.addPending('count:0'); S.data.pending['count:0'][0]--; start(); out.checks = T.planChecks.filter(Boolean).length;
        for (let i = 0; i < 6; i++){ step(!T.planChecks[i]); next(); }
        out.kept = T.planChecks.filter(Boolean).length; out.n = T.planLength;
        K.Session.startFocus(Object.keys(S.data.facts).slice(0, 2), { n: 6 }); step(true); out.focus = [T.planAgain.some(Boolean), T.planLength];
        return out;
      });
      assert.deepEqual(r.level, [false, true]); assert.equal(r.checks, 3); assert.ok(r.kept >= 2, 'checks left ' + r.kept); assert.ok(r.n >= 9); assert.deepEqual(r.focus, [false, 6]);
    },
    /* whatever was asked can be asked again, in every level of the map and the classroom */
    async found(){
      const r = await page.evaluate(() => {
        S.reset(); S.recordDiagnostic([], null); const bad = []; let worst = 0;
        K.Games.list.forEach(g => g.levels.forEach((level, levelIndex) => { for (let n = 0; n < 12; n++){
          K.Session.startOne({ game: g, level, levelIndex }, {}); const want = T.item, t = performance.now();
          K.Session.startOne({ game: g, level, levelIndex, want }, {}); worst = Math.max(worst, performance.now() - t);
          if (!want || T.item !== want) bad.push(g.id + ':' + levelIndex + ' ' + want);
        } }));
        return { bad, worst };
      });
      assert.ok(r.bad.length <= 3, r.bad.length + ' not found: ' + r.bad.slice(0, 5)); assert.ok(r.worst < 600, 'slowest ' + r.worst);
    },
    /* the sprout, the flower and the words stay inside the screen */
    async fits(){
      for (const [width, height] of [[1180, 820], [820, 1180], [1024, 768], [507, 768], [390, 844], [320, 700]]){
        await page.setViewportSize({ width, height });
        const r = await page.evaluate(async () => {
          const bad = [], frame = () => new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
          const inside = (s, where) => document.querySelectorAll(s).forEach(n => { const b = n.getBoundingClientRect(); if (b.width && (b.left < -1 || b.right > innerWidth + 1 || b.top < -1)) bad.push(where + ' ' + s + ' ' + Math.round(b.left) + '-' + Math.round(b.right)); });
          child(pre.filter(x => x[1] < 2)); start(); step(true); next();
          const at = T.planAgain.indexOf('now'); while (T.idx < at){ step(false); next(); }
          const apart = where => { const b = pips().filter(p => !p.classList.contains('now')).map(p => p.getBoundingClientRect()); b.forEach((x, i) => { if (i && b[i - 1].right > x.left + 1 && Math.abs(b[i - 1].top - x.top) < 9) bad.push(where + ' pips meet'); }); };
          await frame(); apart('back'); inside('#play .pip', 'back'); inside('#play .topbar > *', 'back'); inside('#play .choice', 'back');
          step(false); await frame(); inside('#play .pip', 'grown'); inside('#play .feedback', 'grown'); next();
          while (K.UI.currentName() === 'play'){ step(false); next(); }
          await frame(); inside('#result .grown-back', 'result'); inside('#result .grown-back .shakyitem', 'result');
          return bad;
        });
        assert.deepEqual(r, [], width + 'x' + height);
      }
      await page.setViewportSize({ width: 1024, height: 768 });
    }
  };

  let failed = 0;
  for (const [name, run] of Object.entries(tests)){
    if (process.env.BACK_ONLY && process.env.BACK_ONLY !== name) continue;
    try{ await run(); assert.deepEqual(errors, []); console.log('ok   ' + name); }
    catch(e){ failed++; errors.length = 0; console.log('FAIL ' + name + ': ' + String(e.message || e).slice(0, 700)); }
  }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})();
