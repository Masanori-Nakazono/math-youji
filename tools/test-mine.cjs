#!/usr/bin/env node
'use strict';
/* The lessons of the first two laps, against the built page: at the first mistake the child's
   own answer is drawn on the board (src/js/08-mine.js) — as many rings or dots as they said,
   what is over beside them — and it is gone before the hint, 👀 or the right answer uses the
   same board. No child's records are used.
   Usage: node tools/test-mine.cjs     (MINE_DIST=file tries another build, MINE_ONLY=name one
   test, MINE_TIMES=n more rounds) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.MINE_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const recorded = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../src/voices/phrases.json'), 'utf8')).phrases.map(p => p.text));
const TIMES = Number(process.env.MINE_TIMES || 3);

/* [game, level, item, what shows the answer]. cover: rings on the things; fill: dots in the
   empty places; write: the number in its place only */
const KINDS = [
  ['count', 0, 'countL:', 'cover'], ['count', 1, 'countS:', 'cover'], ['numeral', 0, 'q2n:', 'cover'],
  ['numeral', 1, 'q2n:', 'cover'], ['numeral', 2, 'teen:', 'cover10'],
  ['seq', 0, 'fill:', 'write'], ['seq', 1, 'fill:', 'write'], ['seq', 2, 'nb:', 'write'], ['seq', 2, 'skip', 'write'], ['seq', 2, 'back:', 'write'],
  ['bond', 0, 'dec:', 'fill'], ['bond', 0, 'com:', 'cover'], ['bond', 1, 'dec:', 'fill'], ['bond', 1, 'com:', 'cover'],
  ['bond', 2, 'dec:', 'fill'], ['bond', 2, 'com:', 'cover'], ['ten', 0, 'fill10:', 'cover'], ['ten', 1, 'ten:', 'fill'],
  ['add', 0, 'sum:', 'cover'], ['add', 1, 'sum:', 'cover'], ['add', 2, 'sum:', 'cover'],
  ['sub', 0, 'rest:', 'cover'], ['sub', 1, 'rest:', 'cover'], ['sub', 2, 'diff:', 'cover'], ['sub', 2, 'rest:', 'cover'],
  ['g1set', 0, 'same:', 'cover'], ['g1set', 1, 'chart:', 'cover'], ['g1pair', 1, 'diff1to1:', 'cover'], ['g1pair', 2, 'same1to1:', 'cover'],
  ['g1teen', 0, 'teen:', 'cover10'], ['g1teen', 1, 'teensplit:', 'cover'], ['g1teen', 2, 'teensum:', 'sum'], ['g1teen', 2, 'teenrest:', 'take'],
  ['g1shiki', 1, 'word', 'cover']
];

(async () => {
  const server = http.createServer((req, res) => {
    if (!/^\/(index\.html)?$/.test(req.url)){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/^https:\/\//, r => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && /failed|left behind/.test(m.text()) && !/Failed to load/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const K = window.K = KazuApp, S = K.Store, T = window.T = K.Session._test;
    K.Sound.hush(); K.Sound.voiceOn = K.Sound.sfxOn = false; window.said = []; K.Sound.say = t => { said.push(t); };
    S.reset(); S.recordDiagnostic([], null); S.setPref('g1Open', true); T.intro(false);
    window.q = s => [...document.querySelectorAll('#play ' + s)];
    window.wait = ms => new Promise(r => setTimeout(r, ms));
    const ready = async item => {
      for (let i = 0; i < 20 && !q('.choices .choice').length; i++){
        if (q('.pair-done').length) return false;                       // the version made by tapping
        q('.obj').forEach(o => { if (o.dataset.hit !== '0' && !o.classList.contains('counted')) o.click(); });
        q('.cell.tappable:not(.pairslot)').forEach(c => c.click());
        if (q('.pairrow').length === 2){
          const [a, b] = q('.pairrow').map(r => [...r.querySelectorAll('.pairitem:not(.paired)')]);
          for (let j = 0; j < Math.min(a.length, b.length); j++){ a[j].click(); b[j].click(); }
        }
        await wait(20); T.flushTimers(2);
      }
      if (/:word/.test(item)){ q('.choice').find(b => b.textContent === (/word\+/.test(item) ? '＋' : '−')).click(); T.flushTimers(1); }
      return q('.choices .choice').length > 1;
    };
    /* a question of the kind, up to where its number is asked, with a wrong button on that side */
    window.ask = async (g, l, kind, dir) => {
      for (let n = 0; n < 900; n++){
        K.Session.startLevel(K.Games.byId[g], l);
        if (!T.item.startsWith(g + ':' + kind) || !(await ready(T.item))) continue;
        const bs = q('.choices .choice').filter(b => Math.sign(b.textContent - T.answer) === dir);
        if (bs.length){ window.wrongs = bs.sort((a, b) => Math.abs(a.textContent - T.answer) - Math.abs(b.textContent - T.answer)); return true; }
      }
      return false;
    };
    window.left = () => q('.minemark,.dot.mine,.mineline,.mine,.minegone,.mineclocks,.minetotal').length;
    window.right = () => q('.choices .choice').find(b => b.textContent === String(T.answer) && !b.disabled);
  });

  const tests = {
    /* as many as they said, no more; what is over is beside it; the answer is not given away in writing */
    async drawn(){
      for (const [g, l, kind, how] of KINDS) for (const dir of [1, -1]) for (let t = 0; t < TIMES; t++){
        const r = await page.evaluate(async ([g, l, kind, dir, t]) => {
          if (!(await ask(g, l, kind, dir))) return null;
          const b = wrongs[Math.min(t, wrongs.length - 1)], given = Number(b.textContent), answer = T.answer, item = T.item;
          said.length = 0; b.click();
          const out = { item, given, answer, rings: q('.minemark:not(.over)').length, over: q('.minemark.over').length, dots: q('.cell > .dot.mine').length,
            overDots: q('.mineover .dot.mine').length, gone: q('.minegone').length, line: (q('.mineline')[0] || {}).textContent || '', box: q('.mine:not(.dot)').map(x => x.textContent),
            words: q('.feedback')[0].textContent, said: said.slice(), hint: T.helped };
          // the next thing: another answer is the hint, and its tools find the board as it was
          const other = wrongs.find(x => x !== b) || b; await wait(other === b ? 420 : 0);
          other.click(); out.after = left(); out.helped = T.helped;
          right().click(); out.end = left(); out.filled = q('.field .mine, .playfield .mine').length;
          return out;
        }, [g, l, kind, dir, t]);
        // nothing below the answer to press where the answer is the smallest there is
        assert.ok(r, 'no such question ' + [g, l, kind, dir]);
        const at = JSON.stringify(r), a = r.answer, v = r.given;
        if (how === 'cover') assert.ok(r.rings === Math.min(a, v) && r.over === Math.max(0, v - a), at);
        if (how === 'cover10') assert.ok(r.rings === Math.min(a, v) - 10 && r.over === Math.max(0, v - a), at);
        if (how === 'fill') assert.ok(r.dots === Math.min(a, v) && r.overDots === Math.max(0, v - a), at);
        if (how === 'sum'){ const first = Number(/:(\d+)\+/.exec(r.item)[1]);
          if (v >= first) assert.ok(r.dots === v - first && r.line.includes(first + 'と ' + (v - first) + 'で ' + v), at);
          else assert.ok(r.rings === v - 10 && !r.over, at); }
        if (how === 'take'){ const first = Number(/:(\d+)-/.exec(r.item)[1]);
          if (v <= first) assert.ok(r.gone === first - v && r.line.includes(first + 'から ' + (first - v) + ' とると ' + v), at);
          else assert.ok(r.rings === first - 10 && r.over === v - first, at); }
        if (how === 'write') assert.ok(!r.line && r.box.length === 1, at);
        else assert.ok(r.line.includes(String(v)) && /✏️/.test(r.line), at);
        assert.ok(r.box.every(x => x === String(v)), 'their own number in its place ' + at);
        assert.ok(!r.hint && r.helped, 'the picture is not the hint; the next mistake is ' + at);
        assert.equal(r.after, 0, 'gone for the hint ' + at); assert.equal(r.end, 0, at);
        // what is said goes with what is seen
        if (/おおいみたい/.test(r.words)) assert.ok(v > a, at);
        if (/たりないみたい/.test(r.words)) assert.ok(v < a, at);
        assert.equal(r.said.length, 1, at);
        if (/みたい/.test(r.words)) assert.ok(recorded.has(r.said[0]), 'no recording: ' + r.said[0]);
      }
    },
    /* two or three numbers chosen for ten; the time that was read, on a clock of its own */
    async chosen(){
      const r = await page.evaluate(async () => {
        const out = [];
        for (let n = 0; n < 20; n++){
          do K.Session.startLevel(K.Games.byId.ten, 2); while (!/pair:/.test(T.item));
          const bs = q('.choice'), two = bs.flatMap((a, i) => bs.slice(i + 1).map(b => [a, b])).filter(([a, b]) => +a.textContent + +b.textContent !== 10);
          const p = two[n % two.length]; p.forEach(b => b.click());
          const sum = +p[0].textContent + +p[1].textContent, first = [q('.minetotal .cell .dot').length, q('.minetotal .three-over .dot').length];
          out.push({ sum, first, line: q('.mineline')[0].textContent });
          document.querySelector('#play .showbtn').click(); if (left()) out.push('left for 👀');
        }
        do K.Session.startLevel(K.Games.byId.ten, 2); while (!/three10/.test(T.item));
        [7, 7, 7].forEach(v => q('.padkey').find(b => b.textContent === String(v)).click());
        out.push({ sum: 21, first: [q('.minetotal .cell .dot').length, q('.minetotal .three-over .dot').length], line: q('.mineline')[0].textContent });
        T.flushTimers(2); [5, 2, 3].forEach(v => q('.padkey').find(b => b.textContent === String(v)).click()); if (left()) out.push('left at the end');
        return out;
      });
      r.forEach(x => assert.ok(x.first && x.first[0] === Math.min(10, x.sum) && x.first[1] === Math.max(0, x.sum - 10) && x.line.endsWith('で ' + x.sum), JSON.stringify(x)));
      const c = await page.evaluate(() => {
        const bad = [];
        for (let n = 0; n < 40; n++){
          do K.Session.startLevel(K.Games.byId.clock, n % 2); while (!/read:/.test(T.item));
          const [h, m] = T.answer.split(':'), name = h + 'じ' + (m === '30' ? 'はん' : ''), b = q('.choice').find(x => x.textContent !== name);
          b.click();
          const own = q('.mineclock')[0], hand = s => [...document.querySelectorAll('#play .mineclocks ' + s)].map(x => x.getAttribute('x2') + ',' + x.getAttribute('y2'));
          if (!own || !own.textContent.endsWith(b.textContent)) bad.push('label ' + name + ' ' + b.textContent);
          const hh = hand('.hand-h'), mm = hand('.hand-m');
          if (hh.length !== 2 || (hh[0] === hh[1] && mm[0] === mm[1])) bad.push('same hands ' + name);
          q('.choice').find(x => x.textContent === name).click();
          if (left() || q('.playfield .clock').length !== 1) bad.push('left ' + name);
        }
        return bad;
      });
      assert.deepEqual(c, []);
    },
    /* 👀 and「こたえを みる」 work on a clean board; the demonstration and a double tap draw nothing extra */
    async clean(){
      const r = await page.evaluate(async () => {
        const bad = [];
        for (const [g, l, k] of [['bond', 2, 'dec:'], ['ten', 1, 'ten:'], ['add', 2, 'sum:'], ['g1teen', 2, 'teensum:'], ['g1teen', 2, 'teenrest:'], ['count', 1, 'countS:']]){
          await ask(g, l, k, 1); const b = wrongs[0]; b.click();
          const once = left();
          document.querySelector('#play .showbtn').click(); if (left()) bad.push('👀 ' + T.item);
          T.forceCorrect(); T.flushTimers(1); if (left()) bad.push('next ' + T.item);
          if (!once) bad.push('nothing ' + T.item);
          // after 👀 the tools are on the board, and the answer is not drawn over them
          await ask(g, l, k, 1); document.querySelector('#play .showbtn').click(); wrongs[0].click(); if (left()) bad.push('over the tools ' + T.item);
        }
        return bad;
      });
      assert.deepEqual(r, []);
      await page.evaluate(() => ask('add', 2, 'sum:', 1).then(() => wrongs[0].setAttribute('data-me', '1')));
      await page.waitForTimeout(700); await page.dblclick('#play [data-me]');
      const d = await page.evaluate(() => ({ n: T.wrongThisQ, lines: q('.mineline').length }));
      assert.deepEqual(d, { n: 1, lines: 1 });
    },
    /* on the screen whole, at the sizes the app is used in */
    async fits(){
      for (const [w, h] of [[1180, 820], [820, 1180], [507, 768], [390, 844], [320, 700]]){
        await page.setViewportSize({ width: w, height: h });
        for (const [g, l, kind] of KINDS) for (const dir of [1, -1]){
          const bad = await page.evaluate(async ([g, l, kind, dir]) => {
            await ask(g, l, kind, dir); wrongs[wrongs.length - 1].click();
            await wait(180);
            const f = document.querySelector('#play .playfield').getBoundingClientRect(), out = [], say = (n, x) => out.push(n + ' ' + T.item + ' ' + JSON.stringify(x));
            const box = x => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
            q('.mineline,.mineline *,.minemark,.dot.mine,.mine').forEach(x => { const r = x.getBoundingClientRect();
              if (r.left < f.left - 2 || r.right > f.right + 2 || r.top < f.top - 3 || r.bottom > f.bottom + 3) say('out ' + x.className, [box(x), box(document.querySelector('#play .playfield'))]); });
            const line = q('.mineline')[0];
            if (line){ const r = line.getBoundingClientRect();
              [...document.querySelector('#play .playfield').children].forEach(x => { if (x === line) return; const o = x.getBoundingClientRect();
                if (o.width && o.bottom > r.top + 1 && o.top < r.bottom - 1 && o.right > r.left + 1 && o.left < r.right - 1) say('over ' + x.className, [box(x), box(line)]); });
              if (parseFloat(getComputedStyle(q('.minesaid')[0]).fontSize) < (innerWidth < 361 ? 13 : 14)) say('small', 0); }
            return out.slice(0, 2);
          }, [g, l, kind, dir]);
          assert.deepEqual(bad, [], w + 'x' + h);
        }
        for (const k of ['pair:', 'three10']){
          const bad = await page.evaluate(async k => {
            do K.Session.startLevel(K.Games.byId.ten, 2); while (!T.item.includes(k));
            if (k === 'pair:'){ const bs = q('.choice'); const a = bs[0]; a.click(); bs.slice(1).find(b => +b.textContent + +a.textContent !== 10).click(); }
            else ['9', '9', '9'].forEach(v => q('.padkey').find(b => b.textContent === v).click());
            await wait(250);
            const f = document.querySelector('#play .playfield').getBoundingClientRect();
            return q('.minetotal,.minetotal .dot,.mineline').filter(x => { const r = x.getBoundingClientRect(); return r.left < f.left - 2 || r.right > f.right + 2 || r.top < f.top - 3 || r.bottom > f.bottom + 3; }).map(x => x.className);
          }, k);
          assert.deepEqual(bad, [], k + ' ' + w + 'x' + h);
        }
      }
      await page.setViewportSize({ width: 1180, height: 820 });
    }
  };
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)){
    if (process.env.MINE_ONLY && process.env.MINE_ONLY !== name) continue;
    try{ await fn(); console.log('ok', name); }
    catch(e){ failed++; console.log('FAIL', name, String(e.message).slice(0, 900)); }
  }
  if (errors.length){ failed++; console.log('FAIL errors', errors.slice(0, 5)); }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})();
