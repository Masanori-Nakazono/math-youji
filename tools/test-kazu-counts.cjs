#!/usr/bin/env node
'use strict';
/* もんだいを だそう, against the built page: かずぴょん counts on the picture where the child can
   see it, his slips are ones that can be found there, he is neither right nor wrong too many
   times running, and what went wrong is ringed afterwards. No child's records are used.
   Usage: node tools/test-kazu-counts.cjs     (KAZU_DIST=file tries another build, KAZU_ONLY=name one test) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.KAZU_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));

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
    const K = window.K = KazuApp, S = K.Store, T = window.T = K.Teacher._test;
    K.Sound.hush(); K.Sound.voiceOn = K.Sound.sfxOn = false; window.said = []; K.Sound.say = t => { said.push(t); };
    S.reset(); S.recordDiagnostic([], null); S.markIntroduced('add', 0); ['count:0', 'seq:0', 'add:0'].forEach(k => S.addSticker(k));
    window.at = s => document.querySelector('#teacher ' + s); window.all = s => [...document.querySelectorAll('#teacher ' + s)];
    window.st = () => K.Teacher.state;
    window.sleep = ms => new Promise(r => setTimeout(r, ms));
    /* the story a ± b set for him, counted in the way `slip` (none: as he likes) */
    window.set = (a, b, kind, slip, slow) => {
      T.instant(!slow); K.Teacher.open(); T.pick({ who: 'kazu', kind }); T.begin();
      for (let i = 0; i < a; i++) T.more('a'); T.next(); for (let i = 0; i < b; i++) T.more('b');
      if (slip !== undefined) T.kazuSays(slip);
      said.length = 0; T.next();
    };
    /* his numbers as they stand: [animal, number] */
    window.numbers = () => all('.tc-ktags').flatMap(t => [...t.children].map(n => [Number(t.parentNode.dataset.i), Number(n.textContent)])).sort((x, y) => x[1] - y[1]);
    window.judge = says => at('.spot-judge.' + (says ? 'yes' : 'no')).click();
  });

  const SLIPS = { '+': ['skip', 'twice', 'first', 'came'], '-': ['skip', 'twice', 'gone', 'all'] };
  const WHY = { skip: /とばして/, twice: /2かい/, first: /あとから きた/, came: /はじめから いた/, gone: /かえった こを/, all: /かえった こまで/ };

  const tests = {
    /* every story that can be made: each way of counting comes to what its name says, and
       none of the wrong ones comes out right */
    async paths(){
      const bad = await page.evaluate(SLIPS => {
        const out = [];
        for (const kind of ['+', '-']) for (let a = 1; a <= 10; a++) for (let b = 1; b <= 9; b++){
          if (kind === '+' ? a + b > 10 : b >= a) continue;
          const ans = kind === '+' ? a + b : a - b;
          for (const s of SLIPS[kind].concat('right')) for (let g = 0; g < 6; g++){
            const p = T.plan(a, b, kind, s), is = p.kind, n = p.path.length, where = a + kind + b + ' ' + s;
            if (p.value !== n || n > 10) out.push(where + ' value');
            if (is === 'right' ? n !== ans || new Set(p.path).size !== n || Math.max(...p.path) !== ans - 1 : n === ans) out.push(where + ' count');
            if (is === 'skip' && (n !== ans - 1 || new Set(p.path).size !== n)) out.push(where + ' skip');
            if (is === 'skip' && ans > 2 && !p.path.includes(ans - 1)) out.push(where + ' stopped short');
            if (is === 'twice' && (n !== ans + 1 || new Set(p.path).size !== ans)) out.push(where + ' twice');
            if (is !== s && is !== 'right') out.push(where + ' became ' + is);
            if (is !== s && s === 'skip' && ans >= 2) out.push(where + ' never');
          }
        }
        return out;
      }, SLIPS);
      assert.deepEqual(bad, []);
    },
    /* left to himself: right about half the time, never four alike, and the same slip is not made twice running */
    async turns(){
      const r = await page.evaluate(() => {
        const seq = [], kinds = { '+': new Set(), '-': new Set() };
        for (let i = 0; i < 400; i++){ const k = i % 2 ? '+' : '-', p = T.plan(5, 2, k); seq.push(p.kind); kinds[k].add(p.kind); }
        let run = 1, most = 1; for (let i = 1; i < seq.length; i++){ run = (seq[i] === 'right') === (seq[i - 1] === 'right') ? run + 1 : 1; most = Math.max(most, run); }
        const slips = seq.filter(k => k !== 'right');
        return { right: seq.filter(k => k === 'right').length, most, again: slips.filter((k, i) => i && k === slips[i - 1]).length, plus: [...kinds['+']].sort(), minus: [...kinds['-']].sort() };
      });
      assert.equal(r.right, 200); assert.ok(r.most <= 3, 'alike ' + r.most); assert.equal(r.again, 0);
      assert.deepEqual(r.plus, ['came', 'first', 'right', 'skip', 'twice']); assert.deepEqual(r.minus, ['all', 'gone', 'right', 'skip', 'twice']);
    },
    /* the numbers stand on the animals he counted, and his answer is the last of them */
    async shown(){
      for (const [kind, slips] of Object.entries(SLIPS)) for (const s of slips.concat('right')){
        const r = await page.evaluate(([kind, s]) => { set(6, 2, kind, s); return { st: st(), numbers: numbers(), says: at('.spot-value').textContent, gone: all('.actor.tc-gone').length, drawn: all('.actor').length }; }, [kind, s]);
        assert.equal(r.st.slip, s); assert.equal(r.st.phase, 'judge');
        assert.deepEqual(r.numbers, r.st.path.map((i, k) => [i, k + 1]), s);
        assert.equal(Number(r.says), r.st.path.length);
        assert.equal(r.gone, kind === '-' ? 2 : 0); assert.equal(r.drawn, kind === '-' ? 6 : 8);
      }
    },
    /* afterwards the slip is ringed, named, and the child's own count is the one left standing */
    async found(){
      for (const [kind, slips] of Object.entries(SLIPS)) for (const s of slips) for (const caught of [true, false]){
        const r = await page.evaluate(([kind, s, caught]) => {
          set(6, 2, kind, s); const path = st().path; judge(!caught);
          const mid = { phase: st().phase, his: numbers().length, countable: all('.tc-countable').length, told: !!at('.tc-why') };
          T.countAll();
          return { mid, path, phase: st().phase, why: (at('.tc-why') || {}).textContent, here: all('.tc-here').map(n => Number(n.dataset.i)), mine: all('.ctag').length, his: numbers(), eq: at('.tc-eq .box').textContent };
        }, [kind, s, caught]);
        const ans = kind === '+' ? 8 : 4;
        assert.deepEqual(r.mid, { phase: 'count', his: 0, countable: ans, told: false });
        assert.equal(r.phase, 'done'); assert.match(r.why, WHY[s]); assert.equal(r.mine, ans); assert.equal(Number(r.eq), ans);
        const twice = r.path.find((v, i) => r.path.indexOf(v) !== i);
        const where = { skip: [...Array(ans).keys()].filter(i => !r.path.includes(i)), twice: [twice], first: [6, 7], came: [0, 1, 2, 3, 4, 5], gone: [4, 5], all: [4, 5] }[s];
        assert.deepEqual(r.here, where, s);
        assert.ok(r.his.every(([i]) => where.includes(i)));
        if (s === 'twice') assert.equal(r.his.length, 2);
      }
    },
    /* when he was right nothing is ringed and no slip is named, whichever the child said */
    async right(){
      const r = await page.evaluate(() => {
        set(5, 3, '+', 'right'); judge(true); const a = { phase: st().phase, why: !!at('.tc-why'), here: all('.tc-here').length, his: numbers().length };
        set(5, 3, '+', 'right'); judge(false); const b = { phase: st().phase }; T.countAll(); return { a, b, c: { phase: st().phase, why: !!at('.tc-why'), here: all('.tc-here').length, guide: at('.tc-guide').textContent } };
      });
      assert.deepEqual(r.a, { phase: 'done', why: false, here: 0, his: 8 }); assert.equal(r.b.phase, 'count');
      assert.equal(r.c.why, false); assert.equal(r.c.here, 0); assert.match(r.c.guide, /かずぴょんの こたえで あってたね/);
    },
    /* at its real pace: one number at a time, said as it is put on; it can be watched again, and
       judging, leaving or beginning another in the middle stops it */
    async pace(){
      const r = await page.evaluate(async () => {
        const out = {};
        set(3, 1, '-', 'all', true);
        for (let i = 0; i < 200 && !numbers().length; i++) await sleep(50);
        out.first = numbers().length; out.early = !!at('.spot-judge'); out.gone = all('.actor.tc-gone').length;
        for (let i = 0; i < 200 && st().phase !== 'judge'; i++) await sleep(50);
        out.all = numbers().length; out.said = said.filter(t => t.length < 5).length;
        at('.tc-again').click(); await sleep(100); out.again = numbers().length;
        at('.tc-again').click(); await sleep(1000); out.twice = numbers().map(n => n[1]);      // pressed twice, it is counted once
        judge(false); await sleep(1700); out.stopped = numbers().length; out.phase = st().phase;
        set(4, 1, '+', 'skip', true);
        for (let i = 0; i < 200 && !numbers().length; i++) await sleep(50);
        said.length = 0; at('.topbar .btn').click(); await sleep(1700);
        out.left = { screen: K.UI.currentName(), said: said.length, phase: st().phase };
        return out;
      });
      assert.equal(r.first, 1); assert.equal(r.early, false); assert.equal(r.gone, 1); assert.equal(r.all, 3); assert.ok(r.said >= 3);
      assert.equal(r.again, 1); assert.deepEqual(r.twice, [1, 2]); assert.equal(r.stopped, 0); assert.equal(r.phase, 'count');
      assert.equal(r.left.screen, 'home'); assert.equal(r.left.phase, 'setup'); assert.ok(r.left.said <= 1, 'still counting after leaving');
    },
    /* an adult's answer is as it was: no numbers, no slip */
    async family(){
      const r = await page.evaluate(() => {
        T.instant(true); K.Teacher.open(); T.pick({ who: 'family', kind: '-' }); T.begin(); for (let i = 0; i < 5; i++) T.more('a'); T.next(); T.more('b'); T.next();
        T.answer(5); const again = !!at('.tc-again'); judge(false); const n = all('.tc-countable').length; T.countAll(); return { again, n, his: numbers().length, why: !!at('.tc-why'), phase: st().phase };
      });
      assert.deepEqual(r, { again: false, n: 4, his: 0, why: false, phase: 'done' });
    },
    /* on every size of screen: all inside, and no number covered by another */
    async fits(){
      for (const [width, height] of [[1180, 820], [1024, 768], [820, 1180], [507, 768], [320, 700]]){
        await page.setViewportSize({ width, height });
        const bad = await page.evaluate(async () => {
          const out = [], box = n => n.getBoundingClientRect();
          const look = name => {
            const scene = box(at('.tc-scene')), tags = all('.tc-ktags b, .actor > .ctag').map(n => ({ n, b: box(n) }));
            for (const { n, b } of tags) if (b.left < scene.left - 1 || b.right > scene.right + 1 || b.top < scene.top - 1 || b.bottom > scene.bottom + 1) out.push(name + ' outside ' + n.textContent);
            for (let i = 0; i < tags.length; i++) for (let j = 0; j < i; j++){
              const a = tags[i].b, c = tags[j].b, w = Math.min(a.right, c.right) - Math.max(a.left, c.left), h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
              if (w > 0 && h > 0 && w * h > .25 * Math.min(a.width * a.height, c.width * c.height)) out.push(name + ' covered ' + tags[i].n.textContent + '/' + tags[j].n.textContent);
            }
            all('.tc-controls button, .tc-why').forEach(n => { const b = box(n); if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.left < -1) out.push(name + ' off ' + n.textContent); });
          };
          for (const [a, b, k, s] of [[9, 1, '+', 'skip'], [1, 8, '+', 'twice'], [4, 5, '+', 'twice'], [5, 5, '+', 'first'], [3, 7, '+', 'came'], [10, 1, '-', 'twice'], [10, 4, '-', 'all'], [10, 9, '-', 'gone'], [7, 2, '-', 'skip']]){
            set(a, b, k, s); await sleep(750); look(a + k + b + ' ' + s);       // (the ones arriving take .7s)
            judge(false); T.countAll(); await sleep(30); look(a + k + b + ' ' + s + ' after');
          }
          return out;
        });
        assert.deepEqual(bad, [], width + '×' + height);
      }
      await page.setViewportSize({ width: 1024, height: 768 });
    }
  };
  let failed = 0;
  for (const [name, run] of Object.entries(tests)){
    if (process.env.KAZU_ONLY && process.env.KAZU_ONLY !== name) continue;
    try { await run(); console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + String(e.message).slice(0, 700)); }
  }
  if (errors.length){ failed++; console.log('FAIL page errors: ' + errors.slice(0, 3).join(' | ')); }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})();
