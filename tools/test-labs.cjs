#!/usr/bin/env node
'use strict';
/* The questions of the six games (はかる・いろいた・わける・はこ・すすめ・トンネル), against the
   built page: five that differ, no answer to be had by habit, and no right answer refused.
   Questions are drawn many times over; no child's records are used.
   Usage: node tools/test-labs.cjs     (REVIEW_DIST=file tries another build) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.REVIEW_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));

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
  await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const K = window.K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = K.Sound.sfxOn = false; K.Sound.say = () => {};
    K.Store.reset(); K.Store.recordDiagnostic([], null); K.Labs._test.instant(true);
    window.all = s => [...document.querySelectorAll(s)];
    window.steps = id => K.Labs.list().find(l => l.id === id).steps;
    /* one question of a game, on the screen */
    window.show = (id, q) => { const st = steps(id)[0], make = st.make; st.make = () => [q, q, q, q, q]; K.Labs._test.start(id, 0); st.make = make; return q; };
    /* how many of n runs of a だんかい have a fault */
    window.runs = (id, s, n, bad) => { let k = 0; for (let i = 0; i < n; i++) if (bad(steps(id)[s].make())) k++; return k; };
    window.again = xs => new Set(xs.map(x => JSON.stringify(x))).size < xs.length;
    window.of = (qs, kind) => qs.filter(q => q.kind === kind);
  });

  const tests = {
    /* five questions, and none of them the same one again */
    async noneTwice(){
      const r = await page.evaluate(() => ({
        find: runs('tonneru', 0, 200, qs => again(qs.map(q => q.rule))),
        back: runs('tonneru', 1, 200, qs => again(qs.map(q => q.input))),
        rule: runs('tonneru', 2, 200, qs => again(of(qs, 'rule').map(q => q.rule))),
        stairs: runs('tonneru', 2, 200, qs => again(of(qs, 'stairs').map(q => q.next))),
        friends: runs('wakeru', 2, 200, qs => again(of(qs, 'inverse').map(q => q.total))),
        ways: runs('michi', 2, 200, qs => again(of(qs, 'short').map(q => q.routes.map(w => w.join('').replace(/l/g, 'r')).sort()))),
        prints: runs('hako', 1, 200, qs => { const w = of(qs, 'which'); return again(w.map(q => K.LabHako._q.THINGS[q.ans].kind)); }),
        tapes: runs('hakaru', 0, 400, qs => new Set(qs.map(q => q.right)).size < 2)
      }));
      assert.deepEqual(r, { find: 0, back: 0, rule: 0, stairs: 0, friends: 0, ways: 0, prints: 0, tapes: 0 });
    },
    /* 「せの ひくい ほう」「ながい ほう」「1こ ふえる」: right often, never always */
    async notByHabit(){
      const r = await page.evaluate(() => {
        const Q = K.LabHakaru._q, N = 400, n = { short: 0, long: 0, one: 0, order: 0, up: 0, held: 0, water: 0 };
        const span = (g, a) => new Set([...g.children].map(c => c.getAttribute(a))).size;
        for (let i = 0; i < N; i++){
          let q = show('hakaru', Q.pourQ());
          const b = all('#lab .hk-pour > rect'), h = [0, 2].map(j => +b[j].getAttribute('height')), w = [1, 3].map(j => +b[j].getAttribute('width') * +b[j].getAttribute('height'));
          if ((h[0] < h[1] ? 0 : 1) === q.right) n.short++;
          if ((w[0] > w[1] ? 0 : 1) !== q.right) n.water++;                 // the one with more is drawn with more
          q = show('hakaru', Q.gridQ());
          const [x, y] = all('#lab .hk-grid g').map(g => [span(g, 'x'), span(g, 'y')].sort((s, t) => s - t));
          if ((x[1] > y[1] ? 0 : 1) === q.right) n.long++;
          if ((x[0] <= y[0] && x[1] <= y[1]) || (x[0] >= y[0] && x[1] >= y[1])) n.held++;    // one inside the other
          const st = of(steps('tonneru')[2].make(), 'stairs');
          if (st.filter(s => s.d === 1).length === 1) n.one++;
          if (steps('hako')[1].make()[0].shape === 'shikaku') n.order++;
          if (of(steps('wakeru')[2].make(), 'inverse')[0].right === 1) n.up++;
        }
        return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v / N]));
      });
      for (const k of ['short', 'long', 'order', 'up']) assert(r[k] > .35 && r[k] < .8, k + ' ' + JSON.stringify(r));
      assert.equal(r.one, 1); assert.equal(r.held, 0); assert.equal(r.water, 0);
    },
    /* the ways really go from the Pokémon to the berry, on the board, and one is shorter */
    async waysArrive(){
      const r = await page.evaluate(() => {
        const D = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }, bad = new Set(), seen = new Set();
        for (let i = 0; i < 400; i++){
          const q = show('michi', K.LabMichi._q.shortQ()), key = q.routes.map(w => w.join('')).join('/');
          seen.add(key.replace(/l/g, 'r').split('/').sort().join('/'));
          const goal = document.querySelector('#lab .mc-goal'), gx = (+goal.getAttribute('x') - 30) / 60, gy = Math.round((+goal.getAttribute('y') - 43.2) / 60);
          const hero = /translate\(([\d.]+)px, ?([\d.]+)px\)/.exec(document.querySelector('#lab .mc-walker').style.transform);
          for (const w of q.routes){ let x = (hero[1] - 30) / 60, y = (hero[2] - 56) / 60; const been = new Set([x + ',' + y]);
            for (const d of w){ x += D[d][0]; y += D[d][1]; if (x < 0 || y < 0 || x > 4 || y > 4 || been.has(x + ',' + y)) bad.add(key); been.add(x + ',' + y); }
            if (x !== gx || y !== gy) bad.add('ends ' + key); }
          if (q.routes[0].length === q.routes[1].length || (q.routes[0].length < q.routes[1].length ? 0 : 1) !== q.right) bad.add('right ' + key);
        }
        return { bad: [...bad], kinds: seen.size };
      });
      assert.deepEqual(r.bad, []); assert(r.kinds >= 8, String(r.kinds));
    },
    /* 「くまの みぎ」: anywhere to its みぎ is right, anywhere to its ひだり is not */
    async everyRightPlace(){
      const r = await page.evaluate(() => {
        const out = [], X = { left: j => i => i <= j, right: j => i => i > j, between: j => i => i === j + 1 };
        for (let a = 0; a < 6; a++) for (let i = 0; i < 4; i++){
          const q = show('michi', K.LabMichi._q.putQ('row', a)), [w, j] = q.ask.tag.split('-');
          q.tap(i);
          if ((K.Labs.state.misses === 0) !== X[w](+j)(i)) out.push(q.ask.tag + '@' + i);
        }
        /* the third miss lights the things the words name, and only them */
        for (let a = 0; a < 6; a++){
          const q = show('michi', K.LabMichi._q.putQ('row', a)), names = q.ask.t; q.tap(q.wrongIndex()); q.tap(q.wrongIndex());
          const lit = all('#lab .mc-ref.mc-pulse').map(g => g.querySelectorAll('text')[1].textContent);
          if (!lit.length || !lit.every(x => names.includes(x)) || lit.length !== (names.includes('あいだ') ? 2 : 1)) out.push(names + ' lit ' + lit);
        }
        return out;
      });
      assert.deepEqual(r, []);
    },
    /* where is it?: one of the three is true of the place, not two */
    async oneTrueWord(){
      const r = await page.evaluate(() => {
        let two = 0, desk = 0;
        for (let i = 0; i < 500; i++){
          const q = show('michi', K.LabMichi._q.whereQ('room')), words = all('#lab .lab-choice').map(b => b.textContent.trim());
          if (/つくえ/.test(words[q.right()])){ desk++; if (words.includes('はこの みぎ')) two++; }
        }
        return { two, desk: desk > 100 };
      });
      assert.deepEqual(r, { two: 0, desk: true });
    },
    /* every だんかい still goes through to its end, solved the right way */
    async allSolve(){
      const r = await page.evaluate(() => {
        const out = [], T = K.Labs._test;
        for (const l of K.Labs.list()) for (let s = 0; s < 3; s++) for (let n = 0; n < 12; n++){
          T.start(l.id, s);
          for (let i = 0; i < 5 && K.Labs.state.phase !== 'end'; i++){ const was = K.Labs.state.i; T.solve(); if (K.Labs.state.phase !== 'end' && K.Labs.state.i === was){ out.push(l.id + s + ' ' + T.q.kind); break; } }
          if (K.Labs.state.phase === 'end' && K.Labs.state.clean !== 5) out.push(l.id + s + ' clean ' + K.Labs.state.clean);
        }
        return [...new Set(out)];
      });
      assert.deepEqual(r, []);
    }
  };
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)){
    if (process.env.REVIEW_ONLY && process.env.REVIEW_ONLY !== name) continue;
    try { await fn(); console.log('PASS ' + name); } catch (e){ failed++; console.log('FAIL ' + name + ': ' + String(e.message).slice(0, 600)); }
  }
  if (errors.length){ failed++; console.log('FAIL page errors: ' + errors.slice(0, 3).join(' | ')); }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})();
