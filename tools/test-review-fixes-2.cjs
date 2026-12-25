#!/usr/bin/env node
'use strict';
/* The 2026-12-18 review (a designer and an engineer): each bug that was reproduced
   is reproduced here again, against the built page, in an isolated browser profile.
   Never use a child's records. Usage: node tools/test-review-fixes-2.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json' };
let htmlBytes = 0;
const server = http.createServer((req, res) => {
  let p = new URL(req.url, 'http://local').pathname;
  // /site/ is the deploy: index.html and kazu-no-bouken.html are the same file
  if (p.startsWith('/site/')){
    p = p.slice(5);
    if (p === '/' || p === '/index.html') p = '/kazu-no-bouken.html';
    p = '/dist' + p;
  }
  const file = path.resolve(root, '.' + p);
  if (!file.startsWith(root + path.sep)){ res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, body) => {
    if (!err && file.endsWith('.html') && req.url.startsWith('/site/')) htmlBytes += body.length;
    res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(err ? 'not found' : body);
  });
});
const passed = name => console.log('PASS ' + name);

(async () => {
  let browser;
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const base = `http://127.0.0.1:${server.address().port}`;
    const url = base + '/dist/kazu-no-bouken.html';
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
    const errors = [];
    const newPage = async (ctxOpts, init) => {
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce',
        serviceWorkers: 'block' }, ctxOpts || {}));
      await ctx.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
      const page = await ctx.newPage();
      page.on('pageerror', e => errors.push(e.message));
      if (init) await page.addInitScript(init);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => {
        const K = KazuApp;
        K.Sound.hush(); K.Sound.voiceOn = false; K.Sound.sfxOn = false;
        K.Store.reset(); K.Session._test.intro(false);
      });
      return { ctx, page };
    };

    /* 1. the second half of a double tap on「つぎの レベルへ」is not an answer */
    {
      const { ctx, page } = await newPage({ hasTouch: true });
      const hits = [];
      await page.evaluate(() => { window.taps = []; addEventListener('click', () => taps.push(performance.now()), true); });
      for (const [gid, i] of [['numeral', 1], ['seq', 2], ['bond', 2], ['add', 2], ['clock', 1], ['compare', 1], ['ten', 1]]){
        let after;
        /* on a busy machine the two taps can come too far apart to be a double tap at all:
           then nothing was tried, and it is tried again */
        for (let go = 0; ; go++){
        const pt = await page.evaluate(([gid, i]) => {
          const K = KazuApp, S = K.Store, g = K.Games.byId[gid];
          if (!K.stageOpen(g)) S.setPref('g1Open', true);
          for (let k = 0; k <= i; k++) S.markIntroduced(gid, k);
          S.recordLevel(gid, i - 1, 3, 8, 8);
          K.Result.show({ stars: 2, right: 6, total: 8, mode: 'level', game: g, levelIndex: i - 1,
            stickers: [], confirmed: [], shaky: [], focusKeys: [] });
          const b = [...document.querySelectorAll('#result .btn')].find(x => /つぎの レベルへ/.test(x.textContent));
          const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }, [gid, i]);
        await page.waitForTimeout(450);                  // the screen has settled: a real tap
        await page.evaluate(() => { taps.length = 0; });
        await page.touchscreen.tap(pt.x, pt.y);
        await page.waitForTimeout(180);
        await page.touchscreen.tap(pt.x, pt.y);
        await page.waitForTimeout(60);
        after = await page.evaluate(() => ({ screen: KazuApp.UI.currentName(),
          m: KazuApp.Session._test.mistakes, locked: KazuApp.Session._test.locked }));
        const gap = await page.evaluate(() => taps.length > 1 ? taps[1] - taps[0] : 0);
        if (gap < 380) break;
        assert.ok(go < 8, 'the machine is too busy for a double tap');
        await page.evaluate(() => { KazuApp.Session._test.flushTimers(); KazuApp.UI.show('home'); });
        }
        assert.equal(after.screen, 'play', gid + ':' + i + ' opened the level');
        if (after.m || after.locked) hits.push(gid + ':' + i + ' ' + JSON.stringify(after));
        await page.evaluate(() => { KazuApp.Session._test.flushTimers(); KazuApp.UI.show('home'); });
      }
      assert.deepEqual(hits, [], 'the second tap answered: ' + hits.join(' | '));
      // a tap a moment later is an answer as usual
      const later = await page.evaluate(async () => {
        const K = KazuApp, T = K.Session._test;
        K.Session.startLevel(K.Games.byId.compare, 0);
        await new Promise(r => setTimeout(r, 450));
        const plates = [...document.querySelectorAll('#play .plate')], counts = plates.map(p => Number(p.dataset.count));
        const most = !/すくない/.test(document.querySelector('#play .prompt').textContent);
        const right = most ? Math.max(...counts) : Math.min(...counts);
        const wrong = plates.find(p => Number(p.dataset.count) !== right);
        const r = wrong.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.touchscreen.tap(later.x, later.y);
      assert.equal(await page.evaluate(() => KazuApp.Session._test.mistakes), 1, 'a deliberate tap still counts');
      // ← tapped twice in a row is one press: it asks first
      const back = await page.evaluate(() => {
        const r = document.querySelector('#play .backbtn').getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.touchscreen.tap(back.x, back.y);
      await page.waitForTimeout(120);
      await page.touchscreen.tap(back.x, back.y);
      assert.equal(await page.evaluate(() => KazuApp.UI.currentName()), 'play', 'a double tap on ← does not leave at once');
      await page.waitForTimeout(450);
      await page.touchscreen.tap(back.x, back.y);
      assert.notEqual(await page.evaluate(() => KazuApp.UI.currentName()), 'play', 'two separate presses of ← leave');
      await ctx.close();
      passed('a double tap opens the next level without answering its first question; ← still needs two presses');
    }

    const { ctx, page } = await newPage();

    /* 2. a level whose「いっしょに」was finished by being shown is still met afterwards */
    {
      const out = await page.evaluate(() => {
        const K = KazuApp, S = K.Store, T = K.Session._test; S.reset();
        K.Session._test.intro(true);
        S.recordDiagnostic([], { gameId: 'count', levelIndex: 0 });
        const g = K.Games.byId.add;
        K.Session.startLevel(g, 0);
        let guard = 0, graded = 0;
        while (K.UI.currentName() === 'play' && guard++ < 300){
          const step = T.introStep;
          if (step === 'show'){ T.flushTimers(20); continue; }
          if (!T.locked){
            const wrongs = [...document.querySelectorAll('#play .choice:not(.teachbtn)')]
              .filter(b => !b.disabled && b.textContent.trim() !== String(T.answer));
            if (step === 'together' && wrongs.length){ wrongs[0].click(); T.flushTimers(20); continue; }
            if (!step && graded < 3 && T.wrongThisQ === 0 && wrongs.length){ wrongs[0].click(); graded++; }
            T.forceCorrect();
          }
          T.flushTimers(20);
        }
        K.Session._test.intro(false);
        const introduced = S.introduced('add', 0), pending = S.isPending('add:0');
        S.data.pending['add:0'][0] -= 1;               // that clear was yesterday
        const balls = K.Session.dueChecks();
        K.Levels.render(g); K.UI.show('levels');
        document.querySelector('#levels .levelcard').click();
        return { introduced, pending, balls, cardGoesTo: K.UI.currentName() };
      });
      assert.equal(out.introduced, true, JSON.stringify(out));
      assert.equal(out.pending, true, JSON.stringify(out));
      assert.deepEqual(out.balls, ['add:0'], 'its ball can be opened on a later day');
      assert.equal(out.cardGoesTo, 'play', 'the level card starts the level, not the first steps again');
      await page.evaluate(() => { KazuApp.Session._test.flushTimers(); KazuApp.UI.show('home'); });
      passed('a level finished after「こたえを みる」on its together question is met: its ball and card work');
    }

    /* 3. leaving during the praise after the last answer keeps the run */
    {
      const out = await page.evaluate(async () => {
        const K = KazuApp, S = K.Store, T = K.Session._test; S.reset();
        S.markIntroduced('count', 0);
        K.Session.startLevel(K.Games.byId.count, 0);
        const n = T.planLength;
        for (let i = 0; i < n - 1; i++){ T.forceCorrect(); T.flushTimers(); }
        T.forceCorrect();
        const back = document.querySelector('#play .backbtn'); back.click(); back.click();
        return { screen: K.UI.currentName(), stars: S.stars('count', 0), plays: S.plays('count', 0),
          sticker: S.hasSticker('count:0') };
      });
      assert.deepEqual(out, { screen: 'result', stars: 3, plays: 1, sticker: true });
      await page.evaluate(() => KazuApp.UI.show('home'));
      passed('← pressed during the last praise records the run and shows the result');
    }

    /* 4. leaving「おしえて」while it is read out says nothing more on the home screen */
    {
      // a voice that is still talking when ← is pressed: the app's own timeout ends each line
      const { ctx: c4, page: p4 } = await newPage({}, () => {
        if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
      });
      const said = await p4.evaluate(async () => {
        const K = KazuApp, S = K.Store; S.reset();
        S.markIntroduced('add', 0);
        K.Sound.voiceOn = true;
        const out = [], say = K.Sound.say;
        K.Sound.say = function(t, o){ out.push({ screen: K.UI.currentName(), t: String(t) }); return say.call(this, t, o); };
        const g = K.Games.byId.add;
        K.Session.startOne({ game: g, level: g.levels[0], levelIndex: 0 }, {
          title: 'おしえて', tool: true, line: 'どうやって分かったか、おうちの人に教えてね。',
          onQuit(){ K.Home.render(); K.UI.show('home', { replace: true }); } });
        await new Promise(r => setTimeout(r, 400));          // the question is being read out
        const back = document.querySelector('#play .backbtn'); back.click(); back.click();
        out.length = 0;
        await new Promise(r => setTimeout(r, 6000));
        K.Sound.say = say; K.Sound.voiceOn = false;
        return out.filter(x => /教えて/.test(x.t)).map(x => x.screen + ': ' + x.t);
      });
      await c4.close();
      assert.deepEqual(said, []);
      passed('leaving おしえて early leaves nothing to be said on the home screen');
    }

    /* 5. おすすめ starts its level once */
    {
      const calls = await page.evaluate(() => {
        const K = KazuApp, S = K.Store; S.reset();
        const n = [];
        const orig = K.Session.startLevel;
        K.Session.startLevel = function(...a){ n.push(a[0].id); return orig.apply(this, a); };
        S.recordDiagnostic([], { gameId: 'count', levelIndex: 0 }); S.markIntroduced('count', 0);
        K.Home.render(); K.UI.show('home');
        document.querySelector('button.daily.recommended').click();
        K.Session.startLevel = orig;
        K.Session._test.flushTimers(); K.UI.show('home');
        return n;
      });
      assert.equal(calls.length, 1, 'startLevel ran ' + calls.length + ' times');
      passed('いまの おすすめ starts its level once');
    }

    /* 6. a second lap written by another version keeps its stars, and its backup loads */
    {
      const out = await page.evaluate(() => {
        const S = KazuApp.Store; S.reset();
        S.unlockRoundTwo(); S.selectRound(2);
        S.recordLevel('count', 0, 3, 8, 8); S.addSticker('count:0');
        const rec = JSON.parse(S.exportText());
        Object.assign(rec.data.roundTwo, { savedSession: null, transferSession: null, reviewChaptersOpen: {}, shortCourses: {} });
        S.reset();
        const res = S.importText(JSON.stringify(rec), 'replace');
        const kept = S.roundData(2) && S.roundData(2).stars['count:0'];
        const nested = JSON.parse(JSON.stringify(rec)); nested.data.roundTwo.roundTwo = {};
        const refused = S.importText(JSON.stringify(nested), 'replace').ok === false;
        S.reset();
        return { ok: res.ok, kept, leftOut: !('savedSession' in (S.roundData(2) || {})), refused };
      });
      assert.deepEqual(out, { ok: true, kept: 3, leftOut: true, refused: true });
      passed('unknown fields in lap 2 are left out instead of losing the lap; a lap inside a lap is still refused');
    }

    /* 7. the greeting's days in a row count both laps */
    {
      const n = await page.evaluate(() => {
        const S = KazuApp.Store; S.reset();
        const d = new Date(), key = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
        const y = new Date(d); y.setDate(d.getDate() - 1);
        S.data.daily[key(y)] = 8;                       // yesterday, in lap 1
        S.unlockRoundTwo(); S.selectRound(2);
        S.data.daily[key(d)] = 8;                       // today, in lap 2
        const days = S.dayCount(key(y)) > 0 && S.dayCount(key(d)) > 0;
        S.reset();
        return days;
      });
      assert.equal(n, true);
      passed('a day played in either lap counts for the days in a row');
    }

    /* 8. the parents' gate does not always put the answer second */
    {
      const places = await page.evaluate(() => {
        const K = KazuApp, seen = new Set();
        for (let t = 0; t < 40; t++){
          K.Parent.open();
          const q = document.querySelector('#gate .q');
          const opts = [...document.querySelectorAll('#gate .choice')].map(b => Number(b.textContent));
          const m = q && /(\d+) × (\d+)/.exec(q.textContent);
          if (!m || opts.length !== 4) continue;
          const want = m[1] * m[2];
          seen.add(opts.slice().sort((a, b) => a - b).indexOf(want));
        }
        K.UI.show('home');
        return Array.from(seen).sort();
      });
      assert.ok(places.length >= 3, 'the answer sat only at ' + JSON.stringify(places));
      passed('the parents\' gate answer moves between places among the four');
    }
    await ctx.close();

    /* 9. an old tab that is hidden does not write its stale record over a newer one */
    {
      const two = await browser.newContext({ serviceWorkers: 'block' });
      await two.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
      const A = await two.newPage(); await A.goto(url);
      await A.evaluate(() => { KazuApp.Store.reset(); KazuApp.Store.flush(); });
      const B = await two.newPage(); await B.goto(url);
      await A.evaluate(() => { const S = KazuApp.Store; S.recordLevel('count', 0, 3, 8, 8); S.addSticker('count:0'); S.flush(); });
      const disk = () => A.evaluate(() => JSON.parse(localStorage.getItem('kazu-no-bouken.v1')).stickers);
      assert.deepEqual(await disk(), ['count:0']);
      await B.evaluate(() => { window.__tabB = 1; Object.defineProperty(document, 'hidden', { value: true, configurable: true });
        document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); dispatchEvent(new Event('pagehide')); KazuApp.Store.flush(); });
      assert.deepEqual(await disk(), ['count:0'], 'the hidden old tab wrote its stale copy');
      // back in front, it starts over from what is saved
      await Promise.all([
        B.waitForEvent('load'),
        B.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true });
          document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); })
      ]);
      assert.equal(await B.evaluate(() => window.__tabB === undefined && KazuApp.Store.hasSticker('count:0')), true);
      await two.close();
      passed('a hidden old tab writes nothing, and reloads with the new record when it comes back');
    }

    /* 10. the deploy's worker downloads the 10 MB page once, not once per name */
    {
      const sw = await browser.newContext();
      await sw.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
      const page2 = await sw.newPage();
      htmlBytes = 0;
      await page2.goto(base + '/site/kazu-no-bouken.html');
      await page2.evaluate(() => navigator.serviceWorker.ready);
      await page2.waitForFunction(async () => (await caches.keys()).some(k => k.startsWith('kazu-no-bouken-'))
        && (await (await caches.open((await caches.keys()).find(k => k.startsWith('kazu-no-bouken-')))).keys()).length >= 3, null, { timeout: 60000 });
      const size = fs.statSync(path.join(root, 'dist/kazu-no-bouken.html')).size;
      const names = await page2.evaluate(async () => {
        const c = await caches.open((await caches.keys()).find(k => k.startsWith('kazu-no-bouken-')));
        return (await c.keys()).map(r => new URL(r.url).pathname).filter(p => /\.html$|\/$/.test(p)).sort();
      });
      assert.deepEqual(names, ['/site/', '/site/index.html', '/site/kazu-no-bouken.html']);
      // the page load itself, and one more for the worker: not four
      assert.ok(htmlBytes <= size * 2 + 1, 'html downloaded: ' + (htmlBytes / size).toFixed(1) + ' times the page');
      await sw.close();
      passed('the offline worker fetches the page once and keeps it under all three names');
    }

    assert.deepEqual(errors, []);
    console.log('All review fixes of 2026-12-18 verified; no browser errors');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
