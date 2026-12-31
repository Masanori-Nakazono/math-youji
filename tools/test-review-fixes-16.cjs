#!/usr/bin/env node
'use strict';
/* The look through laps 1 and 2 of 2026-12-31: its six findings again, against the built
   page, in an isolated browser profile. Never use a child's records.
   Usage: node tools/test-review-fixes-16.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures;
   REVIEW_DIST=file tries another build, to see that these checks fail on the old one) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.REVIEW_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const shots = process.env.REVIEW_SCREENSHOTS;

(async () => {
  const server = http.createServer((req, res) => {
    if (!/^\/(index\.html)?$/.test(req.url)){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const open = async (w = 1180, h = 820) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.route(/^https:\/\//, r => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const K = window.K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = K.Sound.sfxOn = false;
      K.Sound.say = () => {}; K.Sound.afterSpeech = f => { f(); return () => {}; };
      window.T = K.Session._test; T.intro(false); K.Store.reset(); K.Store.recordDiagnostic([], null);
      K.Store.setPref('g1Open', true); K.Store.setPref('secondRoundReached', true);
      K.TextbookReview.lessons.forEach(l => K.Store.data.reviewRecords[l.key] = { independent: 0, revised: 0, supported: 0, kind: 'lesson', runs: 3 });
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)];
      window.sleep = ms => new Promise(r => setTimeout(r, ms));
      window.start = (id, l) => K.Session.startLevel(K.Games.byId[id], l);
      window.find = async (id, l, re) => { for (let i = 0; i < 400; i++){ start(id, l); if (re.test(T.item)){ await sleep(120); return; } } throw new Error('never: ' + re); };
    });
    return page;
  };
  const shot = async (page, name) => { if (shots){ fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, name + '.png') }); } };
  const tests = {
    /* 1. the book does not ask the same thing three times in a lesson */
    async again(){
      const page = await open();
      const r = await page.evaluate(() => {
        const B = K.TextbookReview, out = {};
        for (const id of [1, 2, 8, 9, 10, 11]) for (let run = 0; run < 15; run++){
          B.open(id); const met = {}, pic = {}; let last = '';
          for (let s = 0; s < 8; s++){
            const x = B.inspect().q, k = [x.type, x.a, x.b].join();
            met[k] = (met[k] || 0) + 1; pic[k + x.thing] = (pic[k + x.thing] || 0) + 1;
            const o = out[id] = out[id] || { most: 0, picture: 0, twice: 0 };
            o.most = Math.max(o.most, met[k]); o.picture = Math.max(o.picture, pic[k + x.thing]); if (k === last) o.twice++; last = k;
            [...q('#review').querySelectorAll('button')].find(b => /ヒント/.test(b.textContent)).click();
            q('.review-hint button').click(); q('.review-check').click(); q('.review-next').click();
          }
        }
        return out;
      });
      for (const id in r) assert.deepEqual([r[id].most <= 2, r[id].picture, r[id].twice], [true, 1, 0], 'lesson ' + (Number(id) + 1) + ' of the book repeats itself: ' + JSON.stringify(r[id]));
    },
    /* 2. which row is longer has to be looked at, and the hint rings what is left over in it */
    async longer(){
      const page = await open();
      const r = await page.evaluate(async () => {
        const o = { up: 0, down: 0, left: [], book: { up: 0, down: 0 } };
        for (let i = 0; i < 160 && o.up + o.down < 40; i++){ start('sub', 2); if (!/diff:/.test(T.item)) continue;
          const n = all('#play .mrow').map(x => x.querySelectorAll('.item').length); o[n[0] > n[1] ? 'up' : 'down']++; }
        for (const down of [false, true]){
          for (let i = 0; i < 300; i++){ start('sub', 2); const n = all('#play .mrow').map(x => x.querySelectorAll('.item').length); if (/diff:/.test(T.item) && n[0] < n[1] === down) break; }
          await sleep(80); q('.showbtn').click(); await sleep(80);
          const rows = all('#play .mrow'), n = rows.map(x => x.querySelectorAll('.item').length);
          o.left.push([rows.map(x => x.querySelectorAll('.coachleft').length).join(), down ? '0,' + (n[1] - n[0]) : (n[0] - n[1]) + ',0', T.answer === Math.abs(n[0] - n[1])]);
        }
        for (let i = 0; i < 200; i++){ const x = K.TextbookReview.generate(18, i); if (x.answer !== Math.abs(x.a - x.b)) throw new Error('difference ' + JSON.stringify(x)); if (x.a > x.b) o.book.up++; if (x.a < x.b) o.book.down++; }
        // the ones left over hang on their own row, below as above
        for (let i = 0; i < 60; i++){ K.TextbookReview.open(18); const x = K.TextbookReview.inspect().q; if (x.a < x.b) break; }
        [...q('#review').querySelectorAll('button')].find(b => /ヒント/.test(b.textContent)).click(); await sleep(80);
        const bottoms = all('.review-pair').map(p => Math.round([...p.querySelectorAll('.review-art')].pop().getBoundingClientRect().bottom));
        const top = all('.review-pair').map(p => p.getBoundingClientRect().top); o.level = Math.max(...bottoms.filter((_, i) => top[i] === top[0])) - Math.min(...bottoms.filter((_, i) => top[i] === top[0]));
        return o;
      });
      await shot(page, 'difference');
      assert.ok(r.up > 5 && r.down > 5, 'the longer row is always on one side: ' + JSON.stringify(r));
      assert.ok(r.book.up > 40 && r.book.down > 40, 'the book\'s longer row is always on one side: ' + JSON.stringify(r.book));
      for (const [got, want, right] of r.left){ assert.equal(got, want, 'the hint rings the wrong row'); assert.ok(right, 'the answer is not the difference'); }
      assert.ok(r.level <= 1, 'the ones left over are not on the lower row');
    },
    /* 3. the cards: only the sum tells */
    async cards(){
      const page = await open();
      const r = await page.evaluate(() => {
        const o = { zeroRight: 0, zeroWrong: 0, nRight: 0, nWrong: 0, bad: [] };
        for (let i = 0; i < 1500; i++){
          const x = K.TextbookReview.generate(15, i), right = c => c.a + c.b === x.a, keys = x.cards.map(c => c.a + '+' + c.b);
          if (x.cards.filter(right).length !== 2 || new Set(keys).size !== 4 || x.cards.some(c => c.a < 0 || c.b < 0 || c.a + c.b > 10)
            || x.answer.length !== 2 || !x.answer.every(k => right(x.cards[k]))) o.bad.push(x.a + ': ' + keys);
          x.cards.forEach(c => { const w = right(c) ? 'Right' : 'Wrong'; if (!c.a || !c.b) o['zero' + w]++; if (c.a === x.a || c.b === x.a) o['n' + w]++; });
        }
        return o;
      });
      assert.deepEqual(r.bad, [], 'cards that cannot be');
      assert.ok(r.zeroRight > 200 && r.zeroWrong > 200, 'a 0 gives the card away: ' + JSON.stringify(r));
      assert.ok(r.nRight > 100 && r.nWrong > 100, 'the number itself gives the card away: ' + JSON.stringify(r));
    },
    /* 4. the clock is read, not the words under it */
    async clock(){
      const page = await open();
      for (const kind of ['set', 'sethalf']){
        const r = await page.evaluate(async kind => {
          const seen = () => Number(getComputedStyle(q('#play .clock-readout')).opacity), o = {};
          await find('clock', 2, new RegExp('^clock:' + kind + ':')); o.first = seen(); o.text = q('#play .clock-readout').textContent;
          q('.clock-adjust').click(); o.moved = seen(); q('.showbtn').click(); await sleep(120); o.hint = seen();
          await find('clock', 2, new RegExp('^clock:' + kind + ':'));
          const btn = re => all('#play .choices button').find(b => re.test(b.textContent)), hour = Number(T.item.split(':').pop());
          if (kind === 'sethalf') btn(/6に/).click(); else for (let i = 0; i < 12 && parseInt(q('#play .clock-readout').textContent.replace(/\D+/, '')) !== hour; i++) btn(/すすめる/).click();
          o.there = seen(); btn(/これで/).click(); await sleep(60); o.right = seen(); o.locked = T.locked;
          return o;
        }, kind);
        assert.deepEqual([r.first, r.moved, r.there, r.hint, r.right, r.locked], [0, 0, 0, 1, 1, true], kind + ': when the time is written out: ' + JSON.stringify(r));
        assert.ok(r.text, 'a screen reader has nothing to read');
      }
      await shot(page, 'clock');
    },
    /* 5. the same number comes back as another picture */
    async flash(){
      const page = await open();
      for (const [level, want] of [[0, 5], [1, 5]]){
        const r = await page.evaluate(async level => {
          const ways = {}, bad = [];
          for (let i = 0; i < 60; i++){
            start('flash', level); const n = Number(T.item.split(':')[2]), on = all('#play .fdot').map(d => d.classList.contains('on') ? d.classList.contains('b') ? 'b' : 'a' : '.').join('');
            if (on.replace(/\./g, '').length !== n) bad.push(n + ' ' + on);
            if (level && !/^[ab]{5}/.test(on)) bad.push('not five on top ' + on);
            const w = ways[n] = ways[n] || []; if (w[w.length - 1] === on) bad.push('the same again ' + n + ' ' + on); w.push(on);
            q('.flashgo').click(); T.flushTimers();
          }
          return { bad, first: Object.keys(ways).length, usual: ways[5] && ways[5][0] };
        }, level);
        assert.deepEqual(r.bad, [], 'level ' + (level + 1)); assert.equal(r.first, want);
        if (!level) assert.equal(r.usual, 'a.a.a.a.a', 'the first five is not the usual one');
      }
      await shot(page, 'flash');
    },
    /* 6. nothing to read under 13px on half a screen */
    async small(){
      const page = await open(590, 820);
      const r = await page.evaluate(async () => {
        const out = [], look = name => all('#play .choices *, #play .playfield *').forEach(e => {
          if (e.children.length || e.closest('svg') || !/[ぁ-んァ-ン0-9]/.test(e.textContent) || !e.offsetWidth) return;
          const f = parseFloat(getComputedStyle(e).fontSize), b = e.getBoundingClientRect();
          if (f < 13) out.push(name + ' ' + e.className + ' ' + e.textContent + ' ' + f.toFixed(1));
          if (e.matches('.tag,.ctag') && b.right > innerWidth + 1) out.push(name + ' off the screen');
        });
        await find('shape', 1, /./); look('shape');
        for (const [id, l] of [['g1pair', 0], ['g1pair', 2]]){ await find(id, l, /./);
          const R = all('#play .pairrow').map(x => [...x.querySelectorAll('.pairitem')]); for (let i = 0; i < Math.min(R[0].length, R[1].length); i++){ R[0][i].click(); R[1][i].click(); } await sleep(60); look(id + l); }
        for (const [id, l] of [['numeral', 0], ['numeral', 1], ['g1teen', 0], ['g1teen', 1], ['add', 1], ['sub', 1]]){ await find(id, l, /./);
          q('.showbtn').click(); await sleep(80); q('.showbtn').click(); for (let i = 0; i < 160 && q('#play').classList.contains('walking'); i++) { T.flushTimers(); await sleep(5); } look(id + l); }
        return [...new Set(out)];
      });
      await shot(page, 'small');
      assert.deepEqual(r, []);
    }
  };
  let failed = 0;
  await Promise.all(Object.entries(tests).map(async ([name, fn]) => {
    try{ await fn(); console.log('ok ' + name); }catch(e){ failed++; console.log('FAIL ' + name + ': ' + e.message.split('\n').slice(0, 12).join(' ')); }
  }));
  if (errors.length){ failed++; console.log('FAIL page errors: ' + errors.join(' | ')); }
  await browser.close(); server.close();
  process.exitCode = failed ? 1 : 0;
})();
