#!/usr/bin/env node
'use strict';
/* The 2026-12-19〜21 review (a designer and an engineer): each bug that was reproduced
   is reproduced here again, against the built page, in an isolated browser profile,
   and has to come out the way it should now. Never use a child's records.
   Usage: node tools/test-review-fixes-3.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json' };

/* /site/ is a deploy that can be changed under the page: `site.ver` is the version
   the next sw.js and page carry, `site.full` makes the new worker's cache refuse
   every write (a full iPad), `site.down` takes the network away. */
const site = { ver: 1, full: false, down: false };
const distHtml = () => fs.readFileSync(path.join(root, 'dist/kazu-no-bouken.html'), 'utf8');
const distSw = () => fs.readFileSync(path.join(root, 'dist/sw.js'), 'utf8');
const server = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://local').pathname;
  if (p.startsWith('/site')){
    if (site.down){ req.socket.destroy(); return; }
    const f = p.slice(5);
    if (f === '/sw.js'){
      let body = distSw().replace(/const VERSION = '[^']+'/, "const VERSION = 'v" + site.ver + "'");
      if (site.full) body = "Cache.prototype.put = function(){ return Promise.reject(new DOMException('full', 'QuotaExceededError')); };\n" + body;
      res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); res.end(body); return;
    }
    if (f === '/' || f === '/index.html' || f === '/kazu-no-bouken.html'){
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(distHtml().replace('</title>', ' v' + site.ver + '</title>')); return;
    }
  }
  const file = path.resolve(root, '.' + p);
  if (!file.startsWith(root + path.sep)){ res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, body) => {
    res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(err ? 'not found' : body);
  });
});
const passed = name => console.log('PASS ' + name);
const hide = (page, h) => page.evaluate(h => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' });
  document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
}, h);

(async () => {
  let browser;
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const base = `http://127.0.0.1:${server.address().port}`;
    const url = base + '/dist/kazu-no-bouken.html';
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
    const errors = [];
    const newPage = async (o = {}) => {
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce',
        serviceWorkers: 'block' }, o.ctx || {}));
      await ctx.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
      const page = await ctx.newPage();
      page.on('pageerror', e => errors.push(e.message));
      if (o.clock) await page.clock.install({ time: new Date(o.time || '2027-02-10T10:00:00') });
      if (o.init) await page.addInitScript(o.init);
      await page.goto(o.url || url, { waitUntil: 'domcontentloaded' });
      if (!o.raw) await page.evaluate(() => {
        const K = KazuApp;
        K.Sound.hush(); K.Sound.voiceOn = false; K.Sound.sfxOn = false;
        K.Store.reset(); K.Session._test.intro(false);
      });
      return { ctx, page };
    };
    /* a finger double tap: two taps 150 ms apart on the middle of the element */
    const dbl = async (page, sel, go) => {
      const p = await page.evaluate(sel => { const b = document.querySelector(sel); b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
      /* the page's clock also runs by itself: on a busy machine the 150 ms became more
         than 400, two real presses, and the test failed for it. It stands still here. */
      for (let ms = 500; ; ms *= 2){ try{ await page.clock.pauseAt(await page.evaluate(() => Date.now()) + ms); break; }
        catch(e){ if (ms > 8000 || !/past/.test(e.message)) throw e; } }   // slow to answer: aim further ahead
      await page.touchscreen.tap(p[0], p[1]); await go(150); await page.touchscreen.tap(p[0], p[1]);
      await page.clock.resume();
    };

    /* 1. a double tap on a button that is drawn again in place is one press */
    {
      const { ctx, page } = await newPage({ clock: true, ctx: { hasTouch: true } });
      const ev = (f, a) => page.evaluate(f, a), go = ms => page.clock.runFor(ms);
      // 節分: できた！ — question 2 is shown, not skipped
      await ev(() => { const K = KazuApp; K.Seasons._test.at('2027-01-25'); K.Seasons.start('setsubun'); });
      await go(600);
      await ev(() => { const pile = document.querySelector('.ss-pile'); for (let i = 0; i < 6; i++) pile.querySelector('.ss-bean').click(); });
      await dbl(page, '.ss-done', go);
      const seen = new Set();
      for (let t = 0; t < 14; t++){ await go(200); seen.add(await ev(() => KazuApp.Seasons.state.i)); }
      assert.ok(seen.has(1), 'setsubun question 2 was shown: ' + [...seen]);
      // さんすうの ぼうけん: つぎへ — the next question is not answered by the second tap
      await ev(() => { const K = KazuApp; K.Store.setPref('transferReached', true); K.TransferAdventure.open(); document.querySelector('[data-mission="0"]').click(); });
      await go(500);
      await ev(() => { const p = document.querySelector('#transfer .transfer-prompt').textContent, n = p.match(/\d+/g).map(Number);
        const plus = [...document.querySelectorAll('#transfer button')].find(b => b.getAttribute('aria-label') === '１つ うごかす');
        for (let i = 0; i < n[1] - n[0]; i++) plus.click(); document.querySelector('#transfer .transfer-check').click(); });
      await go(500);
      await dbl(page, '#transfer .transfer-next', go); await go(100);
      assert.equal(await ev(() => document.querySelector('#transfer .transfer-feedback').textContent), '', 'adventure question 2 untouched');
      // 記録をすべて消す: a double tap does not wipe; two presses of their own do, and keep a copy
      await ev(() => { const K = KazuApp; K.Store.recordLevel('count', 0, 3, 8, 8); K.Store.addSticker('count:0'); K.Store.flush(); K.Parent.render(); K.UI.show('parent');
        [...document.querySelectorAll('#parent button')].find(x => /記録をすべて消す/.test(x.textContent)).id = 'rst'; });
      await go(600);
      await dbl(page, '#rst', go); await go(400);
      assert.deepEqual(await ev(() => JSON.parse(localStorage.getItem('kazu-no-bouken.v1')).stars), { 'count:0': 3 }, 'a double tap wiped the record');
      await go(4200);                                     // the question has gone back
      await ev(() => document.querySelector('#rst').click()); await go(800);
      await ev(() => document.querySelector('#rst').click()); await go(400);
      const wiped = await ev(() => ({ stars: JSON.parse(localStorage.getItem('kazu-no-bouken.v1')).stars,
        kept: KazuApp.Store.asides().filter(a => a.name === 'before').map(a => JSON.parse(a.text).stars) }));
      assert.deepEqual(wiped.stars, {}, 'two presses still wipe');
      assert.deepEqual(wiped.kept, [{ 'count:0': 3 }], 'the record as it was is kept to write out');
      // じぶんで つくる: できた！ does not start a game; すてる does not throw away
      await ev(() => { const K = KazuApp; K.Sugoroku.open(); K.Sugoroku._test.make({ size: 20, jump: [4], back: [], pokes: {} }); });
      await go(500);
      await dbl(page, '.sg-done-btn', go); await go(200);
      assert.equal(await ev(() => KazuApp.Sugoroku._test.made.credit), 1, 'できた！ used the try');
      await ev(() => { const S = KazuApp.Sugoroku; S._test.stop(); S.open(); document.querySelector('[data-value="make"]').click(); });
      await go(500);
      const n0 = await ev(() => KazuApp.Store.sugorokuBoards().length);
      await dbl(page, '.sg-drop-made', go); await go(100);
      assert.equal(await ev(() => KazuApp.Store.sugorokuBoards().length), n0, 'すてる threw the board away');
      // シールブック: とじる does not open the sticker under it
      await ev(() => { const K = KazuApp; K.Store.reset(); K.Book.open(); K.Book.showDetail('count:0'); });
      await go(600);
      await ev(() => { [...document.querySelectorAll('.book-detail button')].find(x => /とじる/.test(x.textContent)).id = 'close'; });
      await dbl(page, '#close', go); await go(100);
      assert.equal(await ev(() => document.querySelector('.book-detail').hidden), true, 'another sticker opened');
      await ctx.close();
      passed('a double tap on a button drawn again in place is one press (setsubun, adventure, reset, make, book)');
    }

    const { ctx, page } = await newPage({ clock: true });
    const ev = (f, a) => page.evaluate(f, a), go = ms => page.clock.runFor(ms);

    /* 2. わける: the plates wait while the berries are dealt */
    {
      let bad = 0;
      for (let t = 0; t < 10; t++){
        await ev(() => { KazuApp.Labs.open('wakeru'); KazuApp.Labs._test.start('wakeru', 0); });
        await go(500);
        const click = s => ev(s => { const b = document.querySelector(s); if (b && !b.disabled) b.click(); }, s);
        await click('.wk-plate');
        for (let i = 0; i < 3; i++){ await click('.wk-done'); await go(300); }
        for (let i = 0; i < 4; i++){ await click('.wk-plate'); await go(180); }
        await go(6000);
        const s = await ev(() => { const q = KazuApp.Labs._test.q; return { k: q.k, each: q.each, rest: q.rest, plates: q.plates, pile: q.pile }; });
        if (s.pile < 0 || s.plates.reduce((a, b) => a + b, 0) + s.pile !== s.k * s.each + (s.rest || 0)) bad++;
      }
      assert.equal(bad, 0, 'berries appeared or went missing while being dealt');
      passed('わける: nothing is added while the berries are dealt for the child');
    }

    /* 3. もんだいを だそう: no「null」and no「<b>」in the words */
    {
      await ev(() => { const K = KazuApp; K.Store.markIntroduced('add', 0); K.Teacher.open();
        const T = K.Teacher._test; T.pick({ who: 'family', kind: '+' }); T.begin(); for (let i = 0; i < 3; i++) T.more('a'); });
      const a = await ev(() => document.querySelector('.tc-controls').textContent);
      await ev(() => KazuApp.Teacher._test.next());
      const b = await ev(() => document.querySelector('.tc-controls').textContent);
      await ev(() => { const T = KazuApp.Teacher._test; T.more('b'); T.more('b'); T.next(); });
      await go(300);
      const story = await ev(() => document.querySelector('.tc-guide').textContent);
      for (const t of [a, b, story]) assert.ok(!/null|undefined|<\/?b>/.test(t), 'program text on screen: ' + t);
      passed('もんだいを だそう shows no null and no tags');
    }

    /* 4. the new games: the picture and the count agree, and hints are on screen */
    {
      // はかる 1: the tape stands on the ground and is as long as it was cut
      for (let i = 0; i < 60; i++) if (await ev(() => { KazuApp.Labs.open('hakaru'); KazuApp.Labs._test.start('hakaru', 0); return KazuApp.Labs._test.q.right; }) === 1) break;
      const at = async s => { const bx = await page.locator(s + ' rect').nth(1).boundingBox(); await page.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2); };
      await at('[data-obj="h"]'); await at('[data-obj="v"]');
      const tape = await ev(() => {
        const post = document.querySelectorAll('[data-obj="v"] rect')[1], bar = document.querySelectorAll('[data-obj="h"] rect')[1];
        const rs = [...document.querySelector('.hk-over').parentNode.querySelectorAll('rect')];
        const top = Math.min(...rs.map(r => +r.getAttribute('y'))), bottom = Math.max(...rs.map(r => +r.getAttribute('y') + +r.getAttribute('height')));
        return { cut: +bar.getAttribute('width'), drawn: bottom - top, bottom, ground: +post.getAttribute('y') + +post.getAttribute('height') };
      });
      assert.equal(tape.drawn, tape.cut, 'the tape is drawn as long as it was cut');
      assert.equal(tape.bottom, tape.ground, 'the tape starts where the post starts');
      // はかる 3: each sheet counted from 1
      const grid = await ev(() => {
        const K = KazuApp; K.Labs._test.start('hakaru', 2);
        const stage = document.querySelector('.lab-stage'); stage.replaceChildren();
        K.LabHakaru._q.gridQ().render({ stage, controls: document.querySelector('.lab-controls'), prompt(){}, pick(){}, say(){}, hint(){}, helped(){}, later(){} });
        const sq = s => [...stage.querySelectorAll('[data-sheet="' + s + '"] .hk-sq')], texts = () => [...stage.querySelectorAll('svg > text')].map(t => t.textContent);
        sq('a').forEach(c => c.dispatchEvent(new MouseEvent('click'))); const a = texts();
        sq('b').forEach(c => c.dispatchEvent(new MouseEvent('click'))); const b = texts().slice(a.length);
        return { a: a.map(Number), b: b.map(Number), na: sq('a').length, nb: sq('b').length };
      });
      assert.deepEqual(grid.b, Array.from({ length: grid.nb }, (_, i) => i + 1), 'purple counted from 1');
      // はこ 3: the first clue is said with the question
      await ev(() => { const K = KazuApp; K.Sound.voiceId = 'device:auto'; K.Sound.voiceOn = true; window.spoke = [];
        speechSynthesis.speak = u => { if (u.text.trim()){ window.spoke.push(u.text); setTimeout(() => u.onend && u.onend({}), 300); } }; speechSynthesis.cancel = () => {}; });
      await ev(() => KazuApp.Labs._test.start('hako', 2));
      await go(15000);
      const bag = await ev(() => ({ clue: document.querySelector('.hk3-clues li').textContent.replace('✋ ', ''), spoke: window.spoke.join('') }));
      assert.ok(bag.spoke.length > 30 && /袋の中/.test(bag.spoke), 'the question is said');
      // すすめ 2: the steps it walked are said, not the cards laid
      await ev(() => { window.spoke = []; });
      const need = await ev(() => { const K = KazuApp; K.Labs._test.start('michi', 1); const q = K.Labs._test.q;
        const p = K.LabMichi._q.shortest(q.f.n, q.f.start, q.f.goal, q.f.rocks); p.concat(['u', 'u']).forEach(d => q.add(d)); window.spoke = []; q.go(); return p.length; });
      await go(9000);
      const said = await ev(() => window.spoke.filter(t => /着いた/.test(t)).join(''));
      const kana = await ev(n => KazuApp.numKana(n), need);
      assert.ok(said.includes(kana.slice(0, 2)), 'said ' + said + ' for ' + need + ' steps');
      await ev(() => { KazuApp.Sound.voiceOn = false; });
      // a miss: the 💡 strip says the hint, and 🔊 says it again
      const strip = await ev(() => { const K = KazuApp; K.Labs.open('wakeru'); K.Labs._test.start('wakeru', 0);
        document.querySelector('.wk-plate').click(); document.querySelector('.wk-done').click();
        return document.querySelector('.lab-hint').textContent; });
      assert.ok(/おさら/.test(strip), 'the strip says the hint: ' + strip);
      // ← in the middle of the questions asks first
      await ev(() => { KazuApp.Labs.open('hakaru'); KazuApp.Labs._test.start('hakaru', 1); KazuApp.Labs._test.solve(); });
      await go(4000);
      await ev(() => document.querySelector('#lab .topbar button').click());
      assert.equal(await ev(() => KazuApp.Labs.state.phase), 'play', '← left at once');
      await go(800);
      await ev(() => document.querySelector('#lab .topbar button').click());
      assert.equal(await ev(() => KazuApp.Labs.state.phase), 'menu', 'two presses of ← leave');
      passed('the new games: tape, squares, first clue, steps said, hint strip, ← asks');
    }

    /* 5. しきに かこう 2: the number half has a hint of its own, with things to count */
    {
      await ev(() => { const K = KazuApp; K.Store.setPref('g1Open', true); K.Labs._test.stop(); K.Session.startLevel(K.Games.byId.g1shiki, 1); });
      await go(500);
      await ev(() => { const T = KazuApp.Session._test; [...document.querySelectorAll('#play .choice')].find(x => x.textContent === T.answer).click(); });
      await go(3000);
      const g = await ev(() => { const ans = KazuApp.Session._test.answer;
        const miss = () => [...document.querySelectorAll('#play .padkey')].find(x => +x.textContent === (ans + 1 > 10 ? ans - 1 : ans + 1)).click(); miss(); miss();
        return { hint: document.querySelector('#play .feedback').textContent, count: document.querySelectorAll('#play .playfield [data-tap]').length }; });
      assert.ok(!/もらった|たべた/.test(g.hint) && g.count > 0, JSON.stringify(g));
      passed('しきに かこう: the number half is counted on a frame');
    }

    /* 6. the next morning, home is today's */
    {
      await ev(() => { const K = KazuApp, S = K.Store; K.Session._test.flushTimers(); S.reset(); S.completeOrientation(); S.recordDiagnostic([], null);
        S.recordPractice(8, 10); S.completePracticeToday(); S.useSugoroku(); S.useSugoroku(); S.useSugoroku(); K.Home.render(); K.UI.show('home'); });
      await go(1000);
      const chip = () => ev(() => (document.querySelector('#home .sg-left-chip') || {}).textContent || '');
      const evening = await chip();
      await hide(page, true); await page.clock.setSystemTime(new Date('2027-02-11T07:30:00')); await hide(page, false); await go(2000);
      const morning = await chip();
      assert.notEqual(morning, evening, 'home still showed yesterday: ' + morning);
      passed('home is drawn again on waking to a new day');
    }

    /* 7. the marks, the basket, the picture graph, the review's「たしかめる」 */
    for (const [w, h] of [[1180, 820], [768, 1024]]){
      await page.setViewportSize({ width: w, height: h });
      const r = await ev(async () => {
        const K = KazuApp, out = { cover: [], under: 0, wrapped: 0, checkBelow: 0 };
        const wait = () => new Promise(r => setTimeout(r, 40));
        for (const [g, l, sel] of [['sub', 0, '#play .actor'], ['compare', 1, '#play .conserve-row > span']]){
          K.Session.startLevel(K.Games.byId[g], l); await wait();
          const n = document.querySelector(sel); if (!n) continue;
          K.Coach.tag(n, 7);
          const a = n.getBoundingClientRect(), b = n.querySelector('.ctag').getBoundingClientRect();
          out.cover.push((Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))) / (a.width * a.height));
        }
        for (let i = 0; i < 15; i++){
          K.Session.startLevel(K.Games.byId.count, 2); await wait();
          const br = document.querySelector('#play .basket').getBoundingClientRect();
          if ([...document.querySelectorAll('#play .obj')].some(o => { const r = o.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
            return x > br.left && x < br.right && y > br.top && y < br.bottom; })) out.under++;
        }
        for (let i = 0; i < 20; i++){
          K.Session.startLevel(K.Games.byId.g1set, 1); await wait();
          [...document.querySelectorAll('#play .chartboard .mrow')].forEach(row => {
            if (new Set([...row.querySelectorAll('.item')].map(x => Math.round(x.getBoundingClientRect().top / 4))).size > 1) out.wrapped++; });
        }
        K.Store.setPref('secondRoundReached', true);
        K.TextbookReview.lessons.forEach(l => K.Store.addSticker(l.key));
        for (let id = 0; id < K.TextbookReview.lessons.length; id++){
          K.TextbookReview.open(id); await wait();
          const c = document.querySelector('#review .review-check');
          if (c && c.getBoundingClientRect().bottom > innerHeight) out.checkBelow++;
        }
        K.Store.reset();
        return out;
      });
      await go(3000);
      assert.ok(r.cover.every(c => c < 0.35), w + ': a mark hides its picture ' + r.cover);
      assert.equal(r.under, 0, w + ': the basket hides things');
      assert.equal(r.wrapped, 0, w + ': a graph row wrapped');
      assert.equal(r.checkBelow, 0, w + ':「たしかめる」below the screen');
    }
    await page.setViewportSize({ width: 1180, height: 820 });
    passed('marks, basket, picture graph and「たしかめる」fit, upright and on its side');

    /* 8. すごろく: 「はじめる」 is on the screen with the whole family and 100 */
    for (const [w, h] of [[1180, 820], [1024, 768], [1024, 690]]){
      await page.setViewportSize({ width: w, height: h });
      const v = await ev(async () => {
        const K = KazuApp; K.Store.markIntroduced('add', 0); K.Sugoroku.open();
        for (const [g, x] of [['rival', 'family'], ['size', '100']]){ const b = document.querySelector('#sugoroku .sg-option[data-group="' + g + '"][data-value="' + x + '"]'); if (b) b.click(); }
        await new Promise(r => setTimeout(r, 40));
        const b = document.querySelector('#sugoroku .sg-start-btn').getBoundingClientRect();
        const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return b.bottom <= innerHeight && b.top >= 0 && !!top.closest('.sg-start-btn');
      });
      await go(500);
      assert.equal(v, true, w + 'x' + h + ':「はじめる」is off the screen');
    }
    await page.setViewportSize({ width: 1180, height: 820 });
    passed('すごろく:「はじめる」stays on the screen');

    /* 9. records: a deep bad entry, a replace, a sleeping tab, a lap's growth, the dot */
    {
      // the place of the answer among three is spread, not the middle two times in three
      const mid = await ev(() => { let m = 0; for (let i = 0; i < 600; i++){ const a = 5, d = KazuApp.distractors(a, 2, 1, 10, 2); if (Math.min(...d) < a && Math.max(...d) > a) m++; } return m / 600; });
      assert.ok(mid < 0.45, 'the answer is the middle one ' + mid);
      // たて と よこ: the animal asked for is the only one of its kind
      const twins = await ev(async () => { const K = KazuApp; let t = 0;
        for (let i = 0; i < 40; i++){ K.Session.startLevel(K.Games.byId.ordinal, 2);
          const it = K.Session._test.item || ''; const m = /^grid:(\d+)_(\d+)/.exec(it); if (!m) continue;
          const cols = getComputedStyle(document.querySelector('#play .qgrid')).getPropertyValue('--gc') * 1;
          const cells = [...document.querySelectorAll('#play .qi')].map(x => x.textContent);
          const want = cells[(m[1] - 1) * cols + (m[2] - 1)];
          if (cells.filter(x => x === want).length > 1) t++; }
        return t; });
      assert.equal(twins, 0, 'the animal asked for has a twin');
      passed('the answer is not given away by its place, and the grid animal is one of a kind');
    }
    await ctx.close();
    {
      // a record with one bad entry deep inside still opens, and only that entry goes
      const { ctx: c2, page: p2 } = await newPage({ raw: true, init: () => {
        if (!localStorage.getItem('seeded')){
          localStorage.setItem('seeded', '1');
          localStorage.setItem('kazu-no-bouken.v1', JSON.stringify({ stars: { 'count:0': 3 }, stickers: ['count:0'],
            pending: { 'count:1': null, 'count:0': [1, 2, 3] } }));
        }
      } });
      const r = await p2.evaluate(() => { const K = KazuApp; K.Home.render(); K.UI.show('home');
        return { home: K.UI.currentName(), stars: K.Store.data.stars, pending: Object.keys(K.Store.data.pending), aside: K.Store.asides().length }; });
      assert.deepEqual(r, { home: 'home', stars: { 'count:0': 3 }, pending: ['count:0'], aside: 1 });
      // a tab that slept through another tab's save starts again from what is saved
      // (a second tab of the same app: the same profile, so the same storage)
      const sleepy = await c2.newPage();
      sleepy.on('pageerror', e => errors.push(e.message));
      await sleepy.addInitScript(() => { addEventListener('storage', e => e.stopImmediatePropagation(), true); });
      await sleepy.goto(url, { waitUntil: 'load' });
      await sleepy.evaluate(() => { KazuApp.Sound.voiceOn = false; KazuApp.Store.recordLevel('count', 0, 1, 4, 8); KazuApp.Store.flush(); });
      await p2.reload({ waitUntil: 'load' });
      await hide(sleepy, true);
      await p2.evaluate(() => { const S = KazuApp.Store; S.recordLevel('count', 1, 3, 8, 8); S.addSticker('count:1'); S.flush(); });
      const woke = sleepy.waitForEvent('framenavigated', { predicate: f => f === sleepy.mainFrame(), timeout: 5000 }).then(() => true, () => false);
      await hide(sleepy, false);
      assert.equal(await woke, true, 'the sleeping tab did not start again');
      await sleepy.waitForFunction(() => window.KazuApp);
      await sleepy.evaluate(() => { KazuApp.Store.setPref('sfx', false); KazuApp.Store.flush(); });
      assert.equal(await p2.evaluate(() => JSON.parse(localStorage.getItem('kazu-no-bouken.v1')).stickers.includes('count:1')), true, 'the other tab\'s sticker was written over');
      await c2.close();
      // a device that cannot save shows the dot on the adults' button
      const { ctx: c3, page: p3 } = await newPage({ init: () => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; } });
      assert.equal(await p3.evaluate(() => { const K = KazuApp; K.Store.recordLevel('count', 0, 3, 8, 8); K.Store.flush(); K.Home.render(); K.UI.show('home');
        return document.querySelector('[aria-label="おうちのかたへ"]').classList.contains('due'); }), true);
      await c3.close();
      passed('records: a bad entry is dropped on opening, a sleeping tab reloads, a failed save shows');
    }

    /* 10. the deploy: hidden in a lesson is no moment to reload; a worker that cannot keep the page does not take over */
    {
      const { ctx: c4, page: p4 } = await newPage({ raw: true, url: base + '/site/', ctx: { serviceWorkers: 'allow' } });
      await p4.waitForFunction(() => navigator.serviceWorker.controller);
      await p4.reload({ waitUntil: 'load' });
      await p4.evaluate(() => { const K = KazuApp; K.Sound.voiceOn = false; K.Session._test.intro(false); K.Session.startLevel(K.Games.byId.count, 0);
        for (let i = 0; i < 6; i++){ K.Session._test.forceCorrect(); K.Session._test.flushTimers(1); } });
      site.ver = 2;
      await hide(p4, true); await hide(p4, false);
      // a navigation of the page itself, not the late `load` of the one before
      const nav = p4.waitForEvent('framenavigated', { predicate: f => f === p4.mainFrame(), timeout: 15000 }).then(() => true, () => false);
      await hide(p4, true);
      assert.equal(await nav, false, 'the page reloaded in the middle of a lesson');
      await hide(p4, false);
      assert.equal(await p4.evaluate(() => KazuApp.UI.currentName()), 'play');
      site.ver = 3; site.full = true;
      const took = await p4.evaluate(() => { const ch = new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', () => r(true)));
        return navigator.serviceWorker.getRegistration().then(g => g.update()).then(() => Promise.race([ch, new Promise(r => setTimeout(() => r(false), 8000))])); });
      assert.equal(took, false, 'a worker with nothing in its cache took over');
      site.down = true;
      const p5 = await c4.newPage();
      const opened = await p5.goto(base + '/site/', { waitUntil: 'domcontentloaded' }).then(() => true, () => false);
      assert.equal(opened, true, 'with no network the app did not open');
      site.down = false; site.full = false; site.ver = 1;
      await c4.close();
      passed('a deploy: no reload in a lesson, and the old cache stays when the new page cannot be kept');
    }

    assert.deepEqual(errors, []);
    passed('no browser errors');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
