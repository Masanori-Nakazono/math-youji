#!/usr/bin/env node
'use strict';
/* The games that are played again and again — きせつの ぼうけん, さんすうの ぼうけん,
   からだで かぞえよう — against the built page: not the same question twice in a sitting, not
   the same answer every day of an event, and a hint that shows what it says.
   No child's records are used.
   Usage: node tools/test-replay.cjs     (REVIEW_DIST=file tries another build, REVIEW_ONLY=name one test) */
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
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/^https:\/\//, r => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const K = window.K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = K.Sound.sfxOn = false; K.Sound.say = () => {};
    K.Store.reset(); K.Store.recordDiagnostic([], null); K.Store.setPref('transferReached', true);
    K.Seasons._test.instant(true); K.Move._test.instant(true);
    window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)];
    /* the i-th question of an event, on the screen */
    window.event = (id, i) => { K.Seasons.start(id, 'home'); for (let j = 0; j < i; j++) K.Seasons._test.answer(); };
    window.places = sel => { const at = []; for (const s of K.Seasons.LIST) for (let i = 0; i < 5; i++){ event(s.id, i); if (q('#season ' + sel)) at.push([s.id, i]); } return at; };
    window.press = (t, n = 1) => { for (let i = 0; i < n; i++) all('#transfer button').find(b => b.textContent.includes(t)).click(); };
    window.asked = () => q('.transfer-prompt').textContent.match(/\d+/g).map(Number);
    window.go = (id, ok = () => true) => { for (let i = 0; i < 400; i++){ K.TransferAdventure.open(); q('[data-mission="' + id + '"]').click(); const n = asked(); if (ok(n)) return n; } throw new Error('no such question'); };
    window.count = s => all('#transfer ' + s).length;
  });

  const tests = {
    /* 「つぎは どれ？」 stops in a different place, and the answer is what comes next there */
    async patternsMove(){
      const r = await page.evaluate(() => {
        const bad = [], at = places('.ss-train');
        for (const [id, i] of at){
          const answers = new Set(); let last = null;
          for (let n = 0; n < 10; n++){
            event(id, i);
            const row = all('#season .ss-train .ss-item').map(x => x.innerHTML), ans = K.Seasons.state.ans;
            const face = q('#season .ss-choice[data-v="' + ans + '"]').innerHTML;
            // the group is as long as it takes for the row to come round
            const unit = [2, 3].find(u => row.every((x, k) => k < u || x === row[k - u]));
            if (!unit || row.length < unit + 2 || !face.includes(row[row.length % unit]) && row[row.length % unit] !== face) bad.push(id + ' wrong ' + row.length);
            if (ans === last) bad.push(id + ' the same twice running');
            answers.add(ans); last = ans;
          }
          if (answers.size < 2) bad.push(id + ' always ' + [...answers]);
        }
        return { bad: [...new Set(bad)], n: at.length };
      });
      assert.deepEqual(r.bad, []); assert.ok(r.n >= 15, 'only ' + r.n + ' patterns');
    },
    /* said aloud as しゃもじ・て・しゃもじ・て, the row is those four and しゃもじ is next */
    async saidAsShown(){
      const r = await page.evaluate(() => {
        const seen = { said: 0, plain: 0 }, bad = [], [, i] = places('.ss-train').find(x => x[0] === 'dontaku');
        for (let n = 0; n < 40; n++){
          event('dontaku', i);
          const text = q('#season .ss-prompt').textContent.includes('しゃもじ、て、しゃもじ、て'), len = all('#season .ss-train .ss-item').length;
          seen[text ? 'said' : 'plain']++;
          if (text !== (len === 4) || text && K.Seasons.state.ans !== 'art:shamoji') bad.push(len);
        }
        return { bad, seen };
      });
      assert.deepEqual(r.bad, []); assert.ok(r.seen.said && r.seen.plain, JSON.stringify(r.seen));
    },
    /* the numbers of an event are not the last time's either, but for the event's own */
    async notLastTimes(){
      const r = await page.evaluate(() => {
        const same = [];
        for (const s of K.Seasons.LIST) for (let i = 0; i < 5; i++){
          let last = null, k = 0; const seen = new Set();
          for (let n = 0; n < 6; n++){ event(s.id, i); const a = K.Seasons.state.ans; if (a === last) k++; last = a; seen.add(a); }
          if (k) same.push(s.id + i + ':' + [...seen]);
        }
        return same;
      });
      assert.deepEqual(r.sort(), ['natsu0:7', 'setsubun0:6', 'shichigosan0:12', 'tsukimi0:15', 'yamakasa0:7']);
    },
    /* 「ひだりから 2ばんめ」: the second from the other end is there to be chosen */
    async otherEnd(){
      const r = await page.evaluate(() => {
        let missing = 0, asked = 0;
        for (const [id, i] of places('.ss-line')) for (let n = 0; n < 6; n++){
          event(id, i);
          const row = all('#season .ss-line .ss-item').map(x => x.innerHTML), faces = all('#season .ss-choice').map(b => b.innerHTML);
          const at = +/(\d)ばんめ/.exec(q('#season .ss-prompt').textContent)[1];
          asked++;
          if (!faces.some(f => f.includes(row[row.length - at]))) missing++;
        }
        return { missing, asked };
      });
      assert.equal(r.missing, 0); assert.ok(r.asked > 30);
    },
    /* five questions of an adventure are five numbers */
    async fiveDiffer(){
      const r = await page.evaluate(() => {
        const bad = [];
        for (let id = 0; id < 6; id++) for (let n = 0; n < 12; n++){
          go(id); const totals = [], moved = [];
          for (let i = 0; i < 5; i++){
            const [a, b] = asked(), kind = id < 2 ? 'fill' : id < 4 ? 'split' : id === 4 ? 'add' : 'sub';
            totals.push(kind === 'fill' ? b : kind === 'add' ? a + b : a);
            if (kind !== 'split') moved.push(kind === 'fill' ? b - a : b);
            for (let k = 0; k < 4 && !q('.transfer-next'); k++){ press('ヒント'); press('いっしょに'); press('たしかめる'); }
            q('.transfer-next').click();
          }
          if (totals.sort((x, y) => x - y).join() !== '6,7,8,9,10') bad.push(id + ' ' + totals);
          if (moved.some(m => m < 2 || moved.filter(x => x === m).length > 2)) bad.push(id + ' moves ' + moved);
        }
        return bad;
      });
      assert.deepEqual(r, []);
    },
    /* the hint is in the picture: nothing before 👀; then the places left, filled one by one */
    async hintShows(){
      const r = await page.evaluate(() => {
        const o = {}, state = () => [count('.place'), count('.over'), count('.going')].join();
        let [a, b] = go(0, n => n[1] - n[0] >= 3);
        o.fillBefore = state(); press('ヒント'); o.fill = [count('.place'), b - a];
        press('＋１', b - a); o.filled = state(); press('＋１'); o.fillOver = state(); press('−１'); press('たしかめる'); o.fillRight = !!q('.transfer-next');
        [a, b] = go(4, n => n[1] >= 3); press('ヒント'); o.first = [count('.place'), a]; press('＋１', a); press('たしかめる');
        o.secondBefore = state(); press('ヒント'); o.second = [count('.place'), b]; press('＋１', b); o.secondFull = state(); press('たしかめる'); o.addRight = !!q('.transfer-next');
        [a, b] = go(5, n => n[1] >= 3 && n[0] - n[1] >= 2); press('＋１', a); press('たしかめる'); press('ヒント'); o.going = [count('.going'), b];
        press('＋１'); o.goingLess = [count('.going'), b - 1]; press('＋１', b); o.subOver = state(); press('−１'); press('たしかめる'); o.subRight = !!q('.transfer-next');
        const [t] = go(2); q('.transfer-piece').click(); press('たしかめる'); o.wasBefore = count('.transfer-was'); press('ヒント');
        o.was = [all('.transfer-was-plate').map(p => p.children.length), [t - 1, 1]];
        return o;
      });
      assert.equal(r.fillBefore, '0,0,0'); assert.equal(...r.fill); assert.equal(r.filled, '0,0,0'); assert.equal(r.fillOver, '0,1,0'); assert.ok(r.fillRight);
      assert.equal(...r.first); assert.equal(r.secondBefore, '0,0,0'); assert.equal(...r.second); assert.equal(r.secondFull, '0,0,0'); assert.ok(r.addRight);
      assert.equal(...r.going); assert.equal(...r.goingLess); assert.equal(r.subOver, '0,1,0'); assert.ok(r.subRight);
      assert.equal(r.wasBefore, 0); assert.deepEqual(...r.was);
    },
    /* with the hint out,「たしかめる」is still on an iPad's screen */
    async checkInReach(){
      const r = await page.evaluate(() => {
        const at = {}, low = n => { at[n] = Math.round(q('.transfer-check').getBoundingClientRect().bottom); };
        go(0, n => n[1] === 10); press('ヒント'); low('fill');
        go(4, n => n[0] >= 6); press('ヒント'); low('add');
        go(5, n => n[0] === 10); press('＋１', 10); press('たしかめる'); press('ヒント'); press('＋１', 2); low('sub');
        go(2, n => n[0] === 10); q('.transfer-piece').click(); press('たしかめる'); press('ヒント'); low('split');
        return at;
      });
      for (const [k, v] of Object.entries(r)) assert.ok(v <= 768, k + ' ' + v);
    },
    /* a sitting of からだで does not drum the same number again */
    async beatsDiffer(){
      const r = await page.evaluate(() => {
        const S = K.Store, was = [S.introduced, S.stars], out = {};
        for (const ids of [[], ['add'], ['seq'], ['ten'], ['add', 'seq', 'ten']]){
          S.introduced = id => ids.includes(id); S.stars = () => 0; let again = 0;
          for (let n = 0; n < 60; n++){
            K.Move.open(); K.Move._test.start(); const s = [];
            for (let i = 0; i < 5; i++){ s.push(K.Move.state.kind + K.Move.state.ans); K.Move._test.play(); K.Move._test.answer(K.Move.state.ans); }
            if (new Set(s).size < 5) again++;
          }
          out[ids.join() || 'count'] = again;
        }
        [S.introduced, S.stars] = was;
        return out;
      });
      assert.deepEqual(r, { count: 0, add: 0, seq: 0, ten: 0, 'add,seq,ten': 0 });
    }
  };

  let failed = 0;
  for (const [name, fn] of Object.entries(tests)){
    if (process.env.REVIEW_ONLY && process.env.REVIEW_ONLY !== name) continue;
    try { await fn(); console.log('ok   ' + name); }
    catch (e){ failed++; console.log('FAIL ' + name + '\n' + e.message); }
  }
  if (errors.length){ failed++; console.log('page errors:', errors); }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})();
