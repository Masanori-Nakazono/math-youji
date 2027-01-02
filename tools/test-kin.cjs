#!/usr/bin/env node
'use strict';
/* さっきの しき (src/js/08-kin.js), against the built page: at the levels asked in numbers
   alone, two or three of the eight questions follow from the one just answered, which stays
   above them. No child's records are used.
   Usage: node tools/test-kin.cjs     (KIN_DIST=file tries another build, KIN_ONLY=name one
   test, KIN_TIMES=n more rounds) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.KIN_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const key = t => t.replace(/\s+/g, '').replace(/[。！？!?]+$/g, '');
const recorded = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../src/voices/phrases.json'), 'utf8')).phrases.map(p => key(p.text)));
const TIMES = Number(process.env.KIN_TIMES || 1);
const LEVELS = [['add', 2, 3], ['sub', 2, 2], ['bond', 2, 3], ['ten', 1, 3]];

/** the numbers of an item, as [first or whole, second or known part, answer] */
function read(item){
  const m = /^\w+:(sum|rest|diff|dec|ten):(\d+)(?:[+-](\d+))?$/.exec(item);
  if (!m) return null;
  const a = m[1] === 'ten' ? 10 : +m[2], b = m[1] === 'ten' ? +m[2] : +m[3];
  return { a, b, c: m[1] === 'sum' ? a + b : a - b, sum: m[1] === 'sum' };
}
/** how the second follows from the first, or null */
function step(p, q){
  if (!p || !q) return null;
  if (p.a === q.a && q.b - p.b === 1) return 'b+';
  if (p.a === q.a && q.b - p.b === -1) return 'b-';
  if (p.b === q.b && q.a - p.a === 1) return 'a+';
  if (p.b === q.b && q.a - p.a === -1) return 'a-';
  if (p.sum ? p.a === q.b && p.b === q.a : p.a === q.a && p.c === q.b) return 'swap';
  return null;
}

(async () => {
  const server = http.createServer((req, res) => {
    if (!/^\/(index\.html)?$/.test(req.url)){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  async function open(width, height){
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.route(/^https:\/\//, r => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && /failed|left behind/.test(m.text()) && !/Failed to load/.test(m.text())) errors.push(m.text()); });
    await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const K = window.K = KazuApp, S = K.Store, T = window.T = K.Session._test;
      K.Sound.hush(); K.Sound.voiceOn = K.Sound.sfxOn = false; window.said = []; K.Sound.say = t => { said.push(t); };
      window.fresh = () => { S.reset(); S.recordDiagnostic([], null); S.setPref('g1Open', true); T.intro(false); };
      fresh();
      window.q = s => [...document.querySelectorAll('#play ' + s)];
      window.wait = ms => new Promise(r => setTimeout(r, ms));
      window.until = async f => { for (let i = 0; i < 400; i++){ if (f()) return true; await wait(5); } throw new Error('never came: ' + f); };
      window.start = (g, l) => K.Session.startLevel(K.Games.byId[g], l);
      window.press = v => q('.padkey').find(b => b.textContent === String(v)).click();
      /** answer, and go to the next question */
      window.on = async () => { const i = T.idx; press(T.answer); T.flushTimers(6); if (i + 1 < T.planLength) await until(() => T.idx === i + 1 && !T.locked); };
      /** a question that follows from the one before, and answers `want(how)` */
      window.follow = async (g, l, about) => {
        for (let n = 0; n < 200; n++){
          start(g, l);
          const was = T.item; await on();
          if (!q('.kin').length) continue;
          const nums = s => s.match(/\d+/g).map(Number), a = nums(was), b = nums(T.item);
          const swap = g === 'add' ? a[0] === b[1] && a[1] === b[0] : g === 'ten' ? a[0] + b[0] === 10 : a[0] === b[0] && a[0] - a[1] === b[1];
          if (swap === about) return { was, item: T.item };
        }
        return null;
      };
      window.boxOf = n => { const r = n.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
    });
    return page;
  }
  const page = await open(1180, 820);

  const tests = {
    /* the one above is the one just answered; the new one is a single step from it; not two in a
       row, no step twice, and the questions of the level are still as many and all different */
    async follows(){
      for (const [g, l, most] of LEVELS){
        const runs = await page.evaluate(async ([g, l, n]) => {
          const out = [];
          for (let r = 0; r < n; r++){
            start(g, l); const run = [];
            for (let i = 0; i < T.planLength; i++){ run.push([T.item, (q('.kin')[0] || { getAttribute(){ return null; } }).getAttribute('aria-label')]); await on(); }
            out.push(run);
          }
          return out;
        }, [g, l, 30 * TIMES]);
        let all = 0; const kinds = new Set(), other = { n: 0, of: 0 };
        for (const run of runs){
          const at = JSON.stringify(run), hows = [];
          assert.equal(run.length, 8, at);
          run.forEach(([item, above], i) => {
            other.of++; if (/diff:|com:/.test(item)) other.n++;
            if (!above) return;
            assert.ok(i > 0 && !run[i - 1][1], 'two in a row ' + at);
            const p = read(run[i - 1][0]), q = read(item), how = step(p, q);
            assert.ok(how, 'not a step from the last one ' + at);
            assert.deepEqual(above.match(/\d+/g).map(Number), g === 'ten' ? [p.b, p.c, 10] : [p.a, p.b, p.c], at);
            hows.push(how); kinds.add(how);
          });
          assert.equal(new Set(hows).size, hows.length, 'a step twice ' + at);
          assert.ok(hows.length <= most, at);
          all += hows.length;
          if (g !== 'bond' && g !== 'ten') assert.equal(new Set(run.map(x => x[0])).size, 8, 'asked twice ' + at);
        }
        const mean = all / runs.length;
        assert.ok(mean >= most - 1.1, g + ': only ' + mean + ' a sitting');
        assert.ok(kinds.has('swap') && kinds.has('b+') && kinds.has('b-') && (/bond|ten/.test(g) || kinds.has('a+') && kinds.has('a-')), g + ' ' + [...kinds]);
        if (g === 'sub') assert.ok(other.n / other.of > .28, 'ちがい is what the level is for: ' + other.n / other.of);
        if (g === 'bond') assert.ok(other.n / other.of > .1, 'putting together as well: ' + other.n / other.of);
      }
    },
    /* nowhere but in a level's own questions */
    async elsewhere(){
      const r = await page.evaluate(async levels => {
        const out = {}, S = K.Store;
        const play = async name => { let n = 0, k = 0; while (K.UI.currentName() === 'play' && n < 40){ const i = T.idx; if (q('.kin').length) k++; n++; T.forceCorrect(); T.flushTimers(6); await until(() => K.UI.currentName() !== 'play' || T.idx !== i); } out[name] = [n, k]; };
        for (const [g] of levels) for (const l of [0, 1, 2]) S.recordLevel(g, l, 2, 6, 8);
        levels.forEach(([g, l]) => { for (let i = 1; i < 10; i++) S.noteFact(g + ':' + (g === 'add' ? 'sum:' + i + '+1' : g === 'sub' ? 'rest:10-' + i : g === 'bond' ? 'dec:10-' + i : 'ten:' + i), false, 'x', g + ':' + l, null, null); });
        K.Session.startFocus(['add:sum:5+1', 'add:sum:6+1', 'ten:ten:3', 'ten:ten:4', 'bond:dec:10-3', 'bond:dec:10-4'], { n: 10 }); await play('focus');
        for (let i = 0; i < 4; i++){ K.Session.startDaily(10); await play('daily' + i); }
        fresh();
        for (const [g, l] of levels){ const k = g + ':' + l; for (let i = 0; i <= l; i++) S.recordLevel(g, i, 2, 6, 8); S.markIntroduced(g, l); S.addPending(k); S.data.pending[k][0] -= 3; K.Session.startCheck(k); await play('check ' + g); }
        fresh();
        for (const [g, l] of [['add', 0], ['add', 1], ['sub', 0], ['sub', 1], ['bond', 0], ['bond', 1], ['ten', 0]]){ start(g, l); await play(g + l); }
        // the first-time demonstration, and the first question after it
                const intro = [];
        for (let n = 0; n < 6; n++){ fresh(); T.intro(true); start('add', 2); const row = []; for (let i = 0; i < 3; i++){ row.push([T.introStep, q('.kin').length]); T.forceCorrect(); T.flushTimers(6); await until(() => T.idx === i + 1); } intro.push(row); }
        T.intro(false); fresh();
        return { out, intro };
      }, LEVELS);
      for (const [name, [n, k]] of Object.entries(r.out)) assert.ok(n > 0 && k === 0, name + ' ' + [n, k]);
      for (const row of r.intro) assert.deepEqual(row, [['show', 0], ['together', 0], [null, 0]]);
    },
    /* numbers only, until there is a mistake or 👀 is pressed; then dots for the earlier one, over this one's own */
    async help(){
      for (const [g, l] of LEVELS) for (const about of [false, true]) for (const way of ['miss', 'eyes']){
        const r = await page.evaluate(async ([g, l, about, way]) => {
          const f = await follow(g, l, about); if (!f) return null;
          const look = () => ({ dots: q('.kin-dots').length, p: q('.kin-dots .p').length, q: q('.kin-dots .q').length, colour: q('.kin.same, .kin.about').length });
          const out = Object.assign(f, { answer: T.answer, before: look() }); said.length = 0;
          if (way === 'miss'){ press(T.answer === 10 ? 9 : T.answer + 1); out.first = look(); await wait(420); press(T.answer >= 9 ? 7 : T.answer + 2); }
          else document.querySelector('#play .showbtn').click();
          out.after = look(); out.text = q('.feedback')[0].textContent; out.said = said.slice();
          const nodes = q('.kin, .tenframe'); out.order = nodes.map(n => n.className.split(' ')[0]);
          out.top = nodes.map(n => n.getBoundingClientRect().top);
          out.boxes = q('.kin-dots').length && getComputedStyle(q('.kin .kb')[0]).color !== getComputedStyle(q('.kin .kop')[0]).color;
          return out;
        }, [g, l, about, way]);
        const at = JSON.stringify([g, about, way, r]);
        assert.ok(r, at);
        assert.deepEqual(r.before, { dots: 0, p: 0, q: 0, colour: 0 }, at);
        if (way === 'miss') assert.equal(r.first.dots, 1, at);
        const w = read(r.was), parts = w.sum ? [w.a, w.b] : g === 'sub' ? [w.c, w.b] : [w.b, w.c];
        if (about && g !== 'sub') parts.reverse();
        assert.deepEqual([r.after.dots, r.after.p, r.after.q], [1, ...parts], at);
        assert.ok(r.boxes, at);
        assert.deepEqual(r.order, ['kin', 'tenframe'], at);
        assert.ok(r.top[0] < r.top[1], at);
        assert.match(r.text, /さっきと ちがう ところは？/, at);
        assert.ok(r.said.some(t => t.includes('違うところは、どこかな。')), at);
      }
    },
    /* what moved is named on both sides, and only once the answer is in */
    async settles(){
      for (const [g, l] of LEVELS) for (const about of [false, true]) for (let n = 0; n < 6 * TIMES; n++){
        const r = await page.evaluate(async ([g, l, about]) => {
          const f = await follow(g, l, about); if (!f) return null;
          f.early = q('.kin-moved').length; press(T.answer);
          f.marks = q('.kin-moved').map(x => [x.textContent, x.dataset.kin]); f.done = q('.kin.settled').length;
          return f;
        }, [g, l, about]);
        const at = JSON.stringify([g, about, r]);
        assert.ok(r && r.early === 0 && r.done === 1, at);
        const p = read(r.was), c = read(r.item), word = d => d > 0 ? '1 ふえた' : '1 へった';
        const want = about ? (g === 'add' ? [[String(c.c), 'おなじ']] : [])
          : [p.a !== c.a ? [String(c.a), word(c.a - p.a)] : [String(c.b), word(c.b - p.b)], [String(c.c), word(c.c - p.c)]];
        assert.deepEqual(r.marks, want, at);
      }
    },
    /* changed about, the answer is there to be read: right, it is no evidence of a fact known by
       heart; wrong, it is a mistake like any other. One step on, it is the child's own. */
    async record(){
      for (const [g, l] of LEVELS) for (const [about, right] of [[true, true], [true, false], [false, true]]){
        const r = await page.evaluate(async ([g, l, about, right]) => {
          fresh(); const notes = [], was = K.Store.noteFact;
          K.Store.noteFact = function(k, clean, a, b, timed){ notes.push([k, clean, timed != null]); return was.apply(this, arguments); };
          try{
            const f = await follow(g, l, about); if (!f) return null;
            notes.length = 0; if (!right) press(T.answer === 10 ? 9 : T.answer + 1);
            press(T.answer);
            return Object.assign(f, { notes: notes.slice() });
          } finally { K.Store.noteFact = was; }
        }, [g, l, about, right]);
        const at = JSON.stringify([g, about, right, r]);
        assert.ok(r, at);
        assert.deepEqual(r.notes, about && right ? [] : [[r.item, right, right]], at);
      }
      // a sitting with every answer right first time is still ★★★, and can still be ⚡️
      const s = await page.evaluate(async () => {
        fresh(); start('ten', 1); let kin = 0;
        for (let i = 0; i < 8; i++){ kin += q('.kin').length; await on(); }
        await until(() => K.UI.currentName() === 'result');
        return { kin, stars: K.Store.stars('ten', 1), swift: K.Store.isSwift('ten', 1), gold: K.Store.hasSticker('ten:1:g') };
      });
      assert.ok(s.kin > 0 && s.stars === 3 && s.swift && s.gold, JSON.stringify(s));
    },
    /* every sentence has its recording;「くらべてみよう」 comes once a sitting */
    async voice(){
      const r = await page.evaluate(async ([levels, n]) => {
        fresh(); const lines = new Set(), runs = [];
        for (const [g, l] of levels) for (let t = 0; t < n; t++){
          start(g, l); said.length = 0; let c = 0, kin = 0;
          for (let i = 0; i < 8; i++){
            if (q('.kin').length){ kin++; c += Number(said.some(x => x.startsWith('比べてみよう。')));
              if (kin === 2) document.querySelector('#play .showbtn').click();
              said.forEach(x => lines.add(x)); }
            said.length = 0; await on();
          }
          runs.push([kin, c]);
        }
        return { lines: [...lines], runs };
      }, [LEVELS, 12 * TIMES]);
      for (const [kin, c] of r.runs) assert.equal(c, kin ? 1 : 0);
      const none = new Set();
      r.lines.forEach(t => (t.match(/[^。！？!?]+[。！？!?]*/g) || []).forEach(x => { if (!recorded.has(key(x))) none.add(x); }));
      assert.deepEqual([...none], []);
    },
    /* nothing cut off, under the keys or over the words, at any of its four moments */
    async fits(){
      for (const [w, h] of [[1180, 820], [820, 1180], [1024, 768], [768, 1024], [507, 768], [844, 390], [375, 667], [320, 700]]){
        const p = await open(w, h);
        for (const [g, l] of LEVELS) for (const about of [false, true]) for (let n = 0; n < 2 * TIMES; n++){
          const bad = await p.evaluate(async ([g, l, about]) => {
            const f = await follow(g, l, about), out = []; if (!f) return ['no question'];
            const settle = async () => { let was = ''; for (let i = 0; i < 40; i++){ await wait(30); const now = JSON.stringify(q('.playfield *').slice(0, 60).map(boxOf)); if (now === was) return; was = now; } };
            const look = async when => {
              await settle();
              const keys = boxOf(q('.choices')[0]), words = boxOf(q('.prompt')[0]);
              const see = q('.kin, .kin-eq > *, .kin-tab, .eq > *, .bond .whole, .bond .part, .tenframe, .mineline').map(x => [x.className, ...boxOf(x)]);
              q('.kin-moved').forEach(x => { const a = getComputedStyle(x, '::after'), b = x.getBoundingClientRect(), m = new DOMMatrix(a.transform), left = b.left + x.clientLeft + parseFloat(a.left) + m.e, top = b.top + x.clientTop + parseFloat(a.top) + m.f;
                see.push(['said ' + x.dataset.kin, left, top, left + parseFloat(a.width) + (a.boxSizing === 'border-box' ? 0 : parseFloat(a.paddingLeft) * 2), top + parseFloat(a.height)].map((v, i) => i ? Math.round(v) : v)); });
              (innerHeight < 480 ? see.filter(b => !/whole|part/.test(b[0])) : see).forEach(b => { if (b[1] < -1 || b[3] > innerWidth + 1 || b[4] > keys[1] + 3 || b[2] < words[3] - 7) out.push([when, f.item, b, 'keys ' + keys[1], 'words ' + words[3]]); });
              const pills = see.filter(b => /^said/.test(b[0]));
              if (pills.length === 2 && pills[0][3] > pills[1][1] + 1 && pills[0][4] > pills[1][2] + 1 && pills[1][4] > pills[0][2] + 1) out.push([when, f.item, 'one over the other', pills]);
            };
            await look('asked');
            // a phone on its side has never had the height over the keys for a ten-frame, or for the split
            if (innerHeight < 480) return out;
            press(T.answer === 10 ? 9 : T.answer + 1); await look('missed');
            await wait(420); press(T.answer >= 9 ? 7 : T.answer + 2); await look('hint'); press(T.answer); await look('right');
            return out;
          }, [g, l, about]);
          assert.deepEqual(bad, [], w + 'x' + h);
        }
        await p.context().close();
      }
    }
  };
  let bad = 0;
  for (const [name, fn] of Object.entries(tests)){
    if (process.env.KIN_ONLY && process.env.KIN_ONLY !== name) continue;
    try{ await fn(); assert.deepEqual(errors, []); console.log('ok   ' + name); }
    catch(e){ bad++; errors.length = 0; console.log('FAIL ' + name + ': ' + String(e.message).slice(0, 1500)); }
  }
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
