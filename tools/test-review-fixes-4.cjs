#!/usr/bin/env node
'use strict';
/* The 2026-12-22 review (a designer and an engineer): each finding is reproduced again
   against the built page, in an isolated browser profile, and has to come out the way
   it should now. Never use a child's records.
   Usage: node tools/test-review-fixes-4.cjs */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const url = pathToFileURL(path.resolve(__dirname, '../dist/kazu-no-bouken.html')).href;
const KEY = 'kazu-no-bouken.v1';
const passed = name => console.log('PASS ' + name);

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const open = async (o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: o.w || 1180, height: o.h || 820 }, hasTouch: true,
      reducedMotion: o.motion ? 'no-preference' : 'reduce', colorScheme: o.dark ? 'dark' : 'light', serviceWorkers: 'block' });
    await ctx.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    if (o.clock) await page.clock.install({ time: new Date('2027-02-10T10:00:00') });
    if (o.init) await page.addInitScript(o.init, o.arg);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { const K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = false; K.Sound.sfxOn = false; K.Session._test.intro(false); });
    return page;
  };
  try {
    /* 1・2. quick presses of a button that adds one all count; ← asks before it leaves */
    {
      const page = await open({ clock: true });
      const ev = (f, a) => page.evaluate(f, a), go = ms => page.clock.runFor(ms);
      const tap = async sel => { const p = await ev(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
        await page.touchscreen.tap(p[0], p[1]); };
      const many = async (sel, n) => { for (let i = 0; i < n; i++){ await tap(sel); await go(200); } };
      await ev(() => KazuApp.Teacher.open()); await go(600);
      await ev(() => document.querySelector('.tc-go').click()); await go(600);
      const animals = () => ev(() => document.querySelectorAll('.tc-scene .actor').length);
      const had = await animals();
      await many('.tc-more', 3);
      assert.equal(await animals(), had + 3, 'もんだいを だそう: a quick ＋ was dropped');
      await ev(() => { KazuApp.Labs.build(); KazuApp.Labs._test.start('wakeru', 0); }); await go(800);
      const left = () => ev(() => Number(document.querySelector('.wk-pilelabel').textContent.match(/\d+/)[0]));
      const pile = await left();
      await many('.wk-plate', 2);
      assert.equal(await left(), pile - 2, 'わける: a quick berry was dropped');
      await ev(() => { KazuApp.Store.setPref('transferReached', true); KazuApp.TransferAdventure.open(); document.querySelector('[data-mission="4"]').click(); }); await go(600);
      await many('[aria-label="１つ うごかす"]', 4);
      assert.match(await ev(() => document.querySelector('.transfer-scene').textContent), /はじめに：4/, 'ぼうけん: a quick ＋１ was dropped');
      passed('three, two and four quick presses are three, two and four');

      // the page's clock stands still between the two, however busy the machine is
      const back = async sel => { for (let ms = 500; ; ms *= 2){ try{ await page.clock.pauseAt(await ev(() => Date.now()) + ms); break; }
        catch(e){ if (ms > 8000 || !/past/.test(e.message)) throw e; } }   // slow to answer: aim further ahead
        await tap(sel); await go(150); await tap(sel); await page.clock.resume(); await go(200); };
      await back('#transfer .topbar button');
      assert.equal(await ev(() => !!document.querySelector('.transfer-map')), false, 'a double tap on ← left the adventure');
      await go(500); await tap('#transfer .topbar button'); await go(100);
      assert.equal(await ev(() => !!document.querySelector('.transfer-map')), true, 'a press of its own did not leave');
      await ev(() => { KazuApp.Store.setPref('secondRoundReached', true); KazuApp.TextbookReview.open(0); }); await go(600);
      await back('#review .topbar button');
      assert.equal(await ev(() => !!KazuApp.TextbookReview.inspect()), true, 'a double tap on ← left the book');
      await ev(() => KazuApp.Sugoroku.open()); await go(600);
      await ev(() => document.querySelector('.sg-start-btn').click()); await go(1500);
      await back('#sugoroku .topbar button');
      assert.equal(await ev(() => KazuApp.UI.currentName()), 'sugoroku', 'a double tap on ← left the game');
      await go(500); await tap('#sugoroku .topbar button'); await go(300);
      assert.equal(await ev(() => KazuApp.UI.currentName()), 'home');
      passed('← asks first in the adventure, the book and すごろく, and a double tap is one press');
      await page.context().close();
    }

    /* 3・10. the book: nothing to press is under the foot, and what is said is on the screen */
    await Promise.all([[1180, 740], [1180, 820], [1024, 768], [1024, 690], [820, 1180], [744, 1133]].map(async ([w, h]) => {
      const page = await open({ w, h });
      const bad = await page.evaluate(async () => {
        const K = KazuApp, R = K.TextbookReview, out = [], random = Math.random;
        const $ = s => document.querySelector('#review ' + s);
        K.Store.setPref('secondRoundReached', true); R.lessons.forEach(l => K.Store.addSticker(l.key));
        const covered = () => { const top = $('.review-foot').getBoundingClientRect().top + 9, b = $('.review-body').getBoundingClientRect().top - 1;
          return [...document.querySelectorAll('#review :is(.review-field, .review-operator, .review-number, .review-object-choice, .review-piece, .review-pair-target, .review-expression, .review-story)')]
            .filter(e => { const r = e.getBoundingClientRect(); return r.bottom > top || r.top < b; }).length; };
        const seen = s => { const e = $(s), r = e && e.getBoundingClientRect(); return !!e && !!e.textContent && r.bottom <= innerHeight && r.top >= 0; };
        for (let id = 0; id < R.lessons.length; id++) for (const most of [false, true]){
          Math.random = most ? () => .99999 : random; R.open(id); Math.random = random;
          await new Promise(r => setTimeout(r, 10));
          if (covered()) out.push(id + ' opens covered');
          $('.review-check').click();
          if (covered()) out.push(id + ' covered by the message');
          if (!seen('.review-feedback')) out.push(id + ' message off the screen');
          [...document.querySelectorAll('#review button')].find(b => b.textContent === '👀 ヒント').click();
          if (covered()) out.push(id + ' covered by the hint');
          if (!seen('.review-hint p')) out.push(id + ' hint off the screen');
        }
        return out;
      });
      assert.deepEqual(bad, [], w + 'x' + h);
      await page.context().close();
    }));
    passed('the book: □, keys, message and hint are all on the screen, in 20 lessons and 6 sizes');

    /* 4. spreading them out hides none; 5. the glass; 7. the plates; 8. nothing on top of another */
    await Promise.all([[1180, 740], [820, 1180], [744, 1133]].map(async ([w, h]) => {
      const page = await open({ w, h, motion: true });
      const start = (g, l) => page.evaluate(([g, l]) => { const K = KazuApp; K.Session.startLevel(K.Games.byId[g], l); }, [g, l]);
      let rows = 0;
      for (let i = 0; i < 200 && rows < 2; i++){
        await start('compare', 1);
        if (!await page.evaluate(() => !!document.querySelector('#play .conserve-row'))) continue;
        rows++;
        const least = await page.evaluate(async () => {
          let least = 1; const t0 = performance.now();
          while (performance.now() - t0 < 2300){
            await new Promise(r => requestAnimationFrame(r));
            const row = document.querySelector('#play .conserve-row').getBoundingClientRect();
            for (const s of document.querySelectorAll('#play .conserve-row > span')){
              const b = s.getBoundingClientRect();
              const x = Math.min(b.right, row.right, innerWidth) - Math.max(b.left, row.left, 0);
              least = Math.min(least, x / b.width);
            }
          }
          return least;
        });
        assert.ok(least > .97, w + ': one of the row was cut while it spread, ' + least);
      }
      assert.ok(rows, 'no conserve question came up');
      const r = await page.evaluate(async () => {
        const K = KazuApp, out = { near: 9, small: 99, rim: 0 }, frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        for (let i = 0; i < 30; i++){
          K.Session.startLevel(K.Games.byId.count, 2); await frame();
          const os = [...document.querySelectorAll('#play .obj')].map(o => { const b = o.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, parseFloat(getComputedStyle(o).fontSize) * 1.15]; });
          os.forEach((a, i) => os.slice(0, i).forEach(b => { out.near = Math.min(out.near, Math.hypot(a[0] - b[0], a[1] - b[1]) / a[2]); }));
        }
        for (let i = 0; i < 20; i++){
          K.Session.startLevel(K.Games.byId.numeral, 0); await frame();
          const s = document.querySelector('#play .pickset .slot'), c = document.querySelector('#play .choices');
          if (s) out.small = Math.min(out.small, parseFloat(getComputedStyle(s).fontSize));
          if (s && [...c.querySelectorAll('.pickset')].some(p => p.getBoundingClientRect().right > innerWidth || p.getBoundingClientRect().bottom > innerHeight)) out.off = true;
          K.Session.startLevel(K.Games.byId.measure, 1); await frame();
          document.querySelectorAll('.vessel svg').forEach(v => { const [g, j] = v.querySelectorAll('rect'); if (+j.getAttribute('y') < +g.getAttribute('y') + 3 || +g.getAttribute('y') < 1.5) out.rim++; });
        }
        return out;
      });
      assert.ok(r.near > .75, w + ': two things to take lie on each other, ' + r.near);
      assert.ok(r.small >= 40 && !r.off, w + ': the plates to count, ' + JSON.stringify(r));
      assert.equal(r.rim, 0, w + ': juice over the rim');
      await page.context().close();
    }));
    passed('spreading hides none, things to take stand apart, plates are big, juice stays in the glass');

    /* 6. the words for a tall glass; 9. わける; 11〜13. small things */
    {
      const page = await open({ w: 1180, h: 740 });
      const r = await page.evaluate(async () => {
        const K = KazuApp, out = {}, wait = ms => new Promise(r => setTimeout(r, ms));
        for (let i = 0; i < 80 && !out.tall; i++){
          K.Session.startLevel(K.Games.byId.measure, 1);
          const v = [...document.querySelectorAll('#play .vessel')], most = Math.max(...v.map(x => +x.dataset.cells));
          if (![...document.querySelectorAll('#play b')].some(b => b.textContent === 'おおい')) continue;
          const tall = v.sort((a, b) => b.querySelector('rect').getAttribute('height') - a.querySelector('rect').getAttribute('height'))[0];
          if (!tall || +tall.dataset.cells === most) continue;
          tall.click(); await wait(30);
          out.tall = document.querySelector('#play .feedback').textContent;
        }
        K.Labs.build(); K.Labs._test.start('wakeru', 0); await wait(30);
        const tip = document.querySelector('.wk-tip');
        out.tip = !!tip && tip.getBoundingClientRect().height > 0;
        document.querySelector('.wk-pile').click();
        out.lit = document.querySelectorAll('.wk-plate.wk-next').length;
        out.said = document.querySelector('#lab .fbtx').textContent;
        out.berry = parseFloat(getComputedStyle(document.querySelector('.wk-berry')).fontSize);
        // だんかい3: the plates the hint deals out again are on the screen
        out.cut = 0; out.asked = 0;
        for (let i = 0; i < 12; i++){
          K.Labs._test.start('wakeru', 2); await wait(0);
          const box = document.querySelector('.lab-stage');
          box.replaceChildren();
          const Q = K.LabWakeru._q.inverseQ();
          let hint = null;
          Q.render({ stage: box, prompt(){}, pick(c, right, o){ hint = o.hint; }, helped(){}, hint(){}, done(){} });
          hint(1); out.asked++;
          const b = box.getBoundingClientRect();
          if ([...box.querySelectorAll('.wk-row, .wk-caption')].some(n => { const r = n.getBoundingClientRect(); return r.bottom > b.bottom + 1 || r.right > b.right + 1; })) out.cut++;
        }
        K.Sugoroku.open();
        return out;
      });
      assert.match(r.tall || '', /ふとさ/, 'the tall glass: ' + r.tall);
      assert.ok(r.tip && r.lit >= 2 && /おさら/.test(r.said), 'わける does not say what to press ' + JSON.stringify(r));
      assert.ok(r.berry >= 34, 'berries ' + r.berry);
      assert.ok(r.asked && r.cut === 0, 'だんかい3: the plates dealt again are cut, ' + r.cut);
      await page.context().close();
      passed('かさ has its own words, わける shows what to press, and its hint is on the screen');

      const p = await open({ w: 1024, h: 768 });
      const s = await p.evaluate(async () => {
        const K = KazuApp;
        K.Games.list.forEach(g => g.levels.forEach((l, i) => K.Store.recordLevel(g.id, i, 3, 8, 8)));
        K.Home.render(); K.UI.show('home'); await new Promise(r => setTimeout(r, 60));
        const b = [...document.querySelectorAll('.home-head .btn-round')].map(x => x.getBoundingClientRect());
        const out = { round: Math.min(...b.map(x => x.width)), right: Math.max(...b.map(x => x.right)) };
        K.Store.addSticker('count:0'); K.StickerWorld.open();
        out.island = document.querySelector('#island, #world, .screen:not([hidden])').textContent;
        return out;
      });
      assert.ok(s.round >= 63 && s.right <= 1024, 'the round buttons at home ' + JSON.stringify([s.round, s.right]));
      assert.ok(!/下の/.test(s.island), '下の is still on the island');
      await p.context().close();
      passed('home buttons stay round with three figures of stars; the island is in かな');
    }

    /* 14〜16. in the dark */
    {
      const page = await open({ dark: true });
      const r = await page.evaluate(async () => {
        const K = KazuApp, bright = c => { const m = c.match(/[\d.]+/g).map(Number); return (m[0] + m[1] + m[2]) / 3; };
        const out = { labels: [] };
        K.Labs.build(); K.Labs._test.start('hakaru', 2);
        const box = document.querySelector('.lab-stage');
        for (const make of ['gridQ', 'trapQ']){
          box.replaceChildren();
          let hint = null;
          K.LabHakaru._q[make]().render({ stage: box, controls: document.createElement('div'), prompt(){}, say(){}, later(f){ f(); }, pick(c, right, o){ hint = o.hint; }, helped(){}, hint(){}, done(){} });
          hint(1); hint(2);
          box.querySelectorAll('svg text').forEach(t => { if (/ます|ちいさい/.test(t.textContent)) out.labels.push(bright(getComputedStyle(t).fill)); });
        }
        K.Book.open(); await new Promise(r => setTimeout(r, 60));
        const img = document.querySelector('.pokemon-sticker.unearned .pokemon-image');
        out.shade = getComputedStyle(img).filter;
        K.Home.render(); K.UI.show('home');
        out.signs = [...document.querySelectorAll('.gamecard .ico.inky')].map(e => e.textContent + getComputedStyle(e).filter);
        return out;
      });
      assert.ok(r.labels.length >= 3 && r.labels.every(v => v > 180), 'the hints of はかる in the dark: ' + r.labels);
      assert.match(r.shade, /invert\(1\)/);
      assert.ok(r.signs.some(s => /➕.*invert/.test(s)) && r.signs.some(s => /➖.*invert/.test(s)), 'signs ' + r.signs);
      await page.context().close();
      passed('in the dark: the Pokémon still to meet, ➕➖ and the hints of はかる can be seen');
    }

    /* 17. one broken value costs that value; 18. nothing is wiped when no copy can be kept */
    {
      const lap = { stars: { 'count:0': 3, 'count:1': 3 }, stickers: ['count:0', 'count:1'] };
      const base = { stars: { 'count:0': 3 }, stickers: ['count:0', 'count:1'], roundSchema: 1, transferStickerRule: 2 };
      const load = async data => {
        const page = await open({ init: ([k, v]) => { if (!sessionStorage.done){ sessionStorage.done = 1; localStorage.setItem(k, v); } }, arg: [KEY, JSON.stringify(data)] });
        const out = await page.evaluate(() => { const K = KazuApp; K.Store.flush(); K.Parent.open();
          const again = K.Store.importText(K.Store.exportText(), 'merge').ok;
          const d = JSON.parse(localStorage.getItem('kazu-no-bouken.v1'));
          return { stickers: d.stickers, items: d.stickerWorld && d.stickerWorld.items, two: d.roundTwo, sel: d.selectedRound, mended: K.Store.mended, aside: K.Store.asides().length, again }; });
        await page.context().close();
        return out;
      };
      const [a, b, c, ok] = await Promise.all([
        load({ ...base, stickers: ['count:0', null, 'count:1'] }),
        load({ ...base, stickerWorld: { background: 'meadow', items: { 'count:0': { x: 10, y: 10 }, 'count:1': { x: 500, y: 10 } } } }),
        load({ ...base, roundTwoReached: true, selectedRound: 2, roundTwo: { ...lap, stickers: ['count:0', 7, 'count:1'], stars: { ...lap.stars, 'count:2': 99 } } }),
        load(base)]);
      assert.deepEqual(a.stickers, ['count:0', 'count:1']);
      assert.deepEqual(Object.keys(b.items), ['count:0']);
      assert.deepEqual([c.two.stars, c.two.stickers, c.sel], [lap.stars, lap.stickers, 2]);
      [a, b, c].forEach(x => assert.deepEqual([x.mended, x.aside, x.again], [true, 1, true]));
      assert.deepEqual([ok.mended, ok.aside], [false, 0]);
      passed('a broken value is left out alone, in a list, on the island and in the second lap');

      const full = await open();
      const f = await full.evaluate(KEY => {
        const K = KazuApp, set = Storage.prototype.setItem, out = {};
        K.Store.recordLevel('count', 0, 3, 8, 8); K.Store.flush();
        const backup = K.Store.exportText();
        // room for the record itself and nothing else
        const cap = localStorage.getItem(KEY).length + 40;
        Storage.prototype.setItem = function(k, v){
          let used = 0; for (let i = 0; i < this.length; i++){ const n = this.key(i); if (n !== k) used += this.getItem(n).length; }
          if (used + v.length > cap) throw new DOMException('full', 'QuotaExceededError');
          set.call(this, k, v);
        };
        const r = K.Store.importText(backup, 'replace');
        out.replace = [r.ok, K.Store.data.stars['count:0']];
        out.reset = K.Store.reset();
        out.before = K.Store.asides().some(x => x.name === 'before' && /count:0/.test(x.text));
        // and when not even that can be written
        K.Store.importText(backup, 'merge');
        Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
        out.stuck = [K.Store.reset(), K.Store.data.stars['count:0']];
        Storage.prototype.setItem = set;
        return out;
      }, KEY);
      assert.deepEqual(f, { replace: [false, 3], reset: true, before: true, stuck: [false, 3] });
      await full.context().close();
      passed('a full device: a copy is kept, or nothing is wiped or replaced');
    }

    assert.deepEqual(errors, []);
    passed('no browser errors');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
