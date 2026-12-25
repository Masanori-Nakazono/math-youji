#!/usr/bin/env node
'use strict';
/* きせつの イベント: the dates of every event, the limited stickers (one a day, three an
   event, only while it is on, again next year), what the screens say about until when and
   what is next, and that all of it fits. Works on an isolated browser profile.
   Usage: node tools/test-events.cjs     (EVENT_SCREENSHOTS=dir also saves pictures) */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const url = pathToFileURL(path.resolve(__dirname, '../dist/kazu-no-bouken.html')).href;
const shots = process.env.EVENT_SCREENSHOTS;
const passed = name => console.log('PASS ' + name);

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const open = async (w = 1180, h = 820, dark = false) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, reducedMotion: 'reduce', colorScheme: dark ? 'dark' : 'light' });
    await ctx.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = false; K.Sound.sfxOn = false; K.Session._test.intro(false);
      K.Store.reset(); K.Store.recordDiagnostic([], null); K.Seasons._test.instant(true);
      window.heard = []; K.Sound.say = t => heard.push(t);
      window.five = () => { for (let i = 0; i < 5; i++) if (!K.Seasons._test.answer()) throw new Error('no answer'); };
      window.at = d => K.Seasons._test.at(d + 'T10:00:00');
    });
    return page;
  };
  const shot = (page, name) => shots ? page.screenshot({ path: path.join(shots, name + '.png') }) : null;

  const dates = async () => {
    const page = await open();
    const r = await page.evaluate(() => {
      const C = KazuApp.EventCalendar, p = n => { const d = C.partsOf(n); return d.y + '-' + d.m + '-' + d.d; };
      const of = (id, y) => { const o = C.occurrence(C.byId[id], y); return [p(o.first), p(o.last), p(o.start), p(o.end)]; };
      const out = { of2027: Object.fromEntries(C.LIST.map(s => [s.id, of(s.id, 2027)])), xmas2026: of('xmas', 2026),
        moon: [2028, 2030, 2040].map(y => of('tsukimi', y)[0]), setsubun: [2028, 2029].map(y => of('setsubun', y)[0]), bad: [], idle: 0 };
      // every day of twelve years: next is always ahead, and an event is on exactly inside its dates
      for (let t = C.dayOf(2026, 12, 1); t < C.dayOf(2039, 1, 1); t++){
        const up = C.upcoming(t), on = C.allLive(t);
        if (!up || up.start <= t || on.some(o => t < o.start || t > o.end) || new Set(on.map(o => o.id)).size !== on.length) out.bad.push(p(t));
        if (!on.length) out.idle++;
        out.most = Math.max(out.most || 0, on.length);
      }
      return out;
    });
    assert.deepEqual(r.of2027, {
      newyear: ['2027-1-1', '2027-1-7', '2026-12-26', '2027-1-15'], setsubun: ['2027-2-3', '2027-2-3', '2027-1-27', '2027-2-10'],
      valentine: ['2027-2-14', '2027-2-14', '2027-2-7', '2027-2-21'], hina: ['2027-3-3', '2027-3-3', '2027-2-24', '2027-3-10'],
      school: ['2027-4-1', '2027-4-10', '2027-3-10', '2027-4-10'], ohanami: ['2027-3-25', '2027-4-5', '2027-3-18', '2027-4-12'],
      dontaku: ['2027-5-3', '2027-5-4', '2027-4-26', '2027-5-11'], kodomo: ['2027-5-5', '2027-5-5', '2027-4-28', '2027-5-12'],
      haha: ['2027-5-9', '2027-5-9', '2027-5-2', '2027-5-16'], toki: ['2027-6-10', '2027-6-10', '2027-6-3', '2027-6-17'],
      chichi: ['2027-6-20', '2027-6-20', '2027-6-13', '2027-6-27'], yamakasa: ['2027-7-1', '2027-7-15', '2027-6-24', '2027-7-22'],
      tanabata: ['2027-7-7', '2027-7-7', '2027-6-30', '2027-7-14'], natsu: ['2027-8-1', '2027-8-1', '2027-7-25', '2027-8-8'],
      obon: ['2027-8-13', '2027-8-16', '2027-8-6', '2027-8-23'], houjouya: ['2027-9-12', '2027-9-18', '2027-9-5', '2027-9-25'],
      tsukimi: ['2027-9-15', '2027-9-15', '2027-9-8', '2027-9-22'], keirou: ['2027-9-20', '2027-9-20', '2027-9-13', '2027-9-27'],
      undokai: ['2027-10-11', '2027-10-11', '2027-10-4', '2027-10-18'], halloween: ['2027-10-31', '2027-10-31', '2027-10-24', '2027-11-7'],
      shichigosan: ['2027-11-15', '2027-11-15', '2027-11-8', '2027-11-22'], xmas: ['2027-12-24', '2027-12-25', '2027-12-17', '2027-12-31'] });
    assert.equal(r.xmas2026[2], '2026-12-17');
    assert.deepEqual(r.moon, ['2028-10-3', '2030-9-12', '2040-9-21']); assert.deepEqual(r.setsubun, ['2028-2-3', '2029-2-2']);
    assert.deepEqual(r.bad, []); assert.ok(r.idle > 0 && r.most <= 4, 'at most four at once: ' + r.most);
    await page.context().close();
    passed('22 events fall on the right days, moving ones included, and there is always a next one');
  };

  const stickers = async () => {
    const page = await open();
    const r = await page.evaluate(() => {
      const K = KazuApp, Z = K.Seasons, S = K.Store, d = {}, q = s => document.querySelector(s);
      const play = id => { Z.start(id); five(); return q('#season .ss-end').textContent; };
      const mine = () => S.data.stickers.filter(k => /^event:/.test(k));
      at('2026-12-22');
      K.Home.render(); K.UI.show('home');
      const home = q('.event-panel-home').textContent;
      d.until = /12がつ31にちまで/.test(home) && /あと 9にち/.test(home);
      d.next = /つぎは/.test(home) && /おしょうがつ/.test(home) && /12がつ26にちから/.test(home) && /あと 4にち/.test(home);
      d.greeting = K.Home.greeting && true;
      Z.start('xmas'); Z._test.wrong(); Z._test.wrong(); five();       // mistakes do not cost the sticker
      d.first = mine().join() === 'event:xmas:2026:0' && !!q('#season .ev-reward .event-sticker[data-event="xmas"]') && /2026/.test(q('#season .event-ribbon').textContent);
      const again = play('xmas');
      d.oneADay = mine().length === 1 && !q('#season .ev-reward') && /もう もらった/.test(again);
      K.Home.render(); d.homeAfter = /また あした/.test(q('.season-card').textContent) && document.querySelectorAll('.season-card .ev-dot.on').length === 1;
      at('2026-12-26'); play('xmas');
      d.twoEvents = Z.isLive('newyear') && Z.isLive('xmas');
      play('newyear'); d.otherSameDay = mine().includes('event:newyear:2027:0') && mine().length === 3;
      at('2026-12-31');
      K.Home.render(); d.lastDay = /きょうまで/.test(q('.season-card[data-season="xmas"]').textContent);
      const third = play('xmas');
      d.three = mine().filter(k => /xmas/.test(k)).length === 3 && /3まい そろった/.test(third) && !!q('#season .event-gold');
      at('2027-01-02'); K.Home.render();
      d.over = !q('.season-card[data-season="xmas"]') && !!q('.season-card[data-season="newyear"]');
      const late = play('xmas');
      d.lateNone = mine().filter(k => /xmas/.test(k)).length === 3 && /12がつ17にちから もらえる/.test(late);
      // what has been on since the app was first used stays playable, a new school year later too; what has not waits
      S.data.createdAt = new Date('2026-12-01T09:00:00').getTime();
      at('2027-09-15'); d.staysOpen = Z.open(K.EventCalendar.byId.newyear) && Z.open(K.EventCalendar.byId.hina) && !Z.open(K.EventCalendar.byId.undokai);
      at('2027-01-02'); d.notYet = !Z.open(K.EventCalendar.byId.setsubun);
      // missed 節分: the questions are still there afterwards, the sticker is not — until next year
      at('2027-02-20'); play('setsubun'); d.missed = !mine().some(k => /setsubun/.test(k));
      at('2028-02-01'); play('setsubun'); d.nextYear = mine().includes('event:setsubun:2028:0');
      at('2027-12-20'); play('xmas'); d.newYearsEdition = mine().includes('event:xmas:2027:0') && mine().includes('event:xmas:2026:0');
      // begun on the last evening, finished after midnight
      Z._test.at('2027-02-10T23:58:00'); Z.start('setsubun'); Z._test.at('2027-02-11T00:03:00'); five();
      d.pastMidnight = mine().includes('event:setsubun:2027:0');
      // it is a Pokémon like the others: companion, island, book
      const key = 'event:xmas:2026:2';
      d.companion = S.setBuddy(key) && K.Buddy.info().name === 'ユキノオー';
      d.island = S.ownedStickerKeys().includes(key) && S.putWorldSticker(key, 30, 60);
      K.StickerWorld.open(); d.onIsland = !!q('#sticker-world .world-sticker .event-sticker');
      K.Book.open();
      d.book = document.querySelectorAll('#book .ev-row').length === 22 && document.querySelectorAll('#book .ev-collectible.out').length >= 5;
      q('#book .ev-collectible[data-sticker-key^="event:yamakasa"]').click();
      d.detail = /やまかさ/.test(q('#book .book-detail').textContent) && /6がつ24にちから/.test(q('#book .book-detail').textContent);
      // nothing graded; a backup keeps it all, and merging it twice adds nothing
      const learned = K.Store.totalStars() + K.Store.todayCount() + Object.keys(S.data.facts).length;
      const n = mine().length, text = S.exportText();
      S.reset(); d.reset = !mine().length;
      S.importText(text, 'replace'); d.backup = mine().length === n && S.eventGivenOn('xmas', 2026, K.EventCalendar.dayOf(2026, 12, 22));
      S.importText(text); d.merge = mine().length === n && learned === 0;
      d.refused = S.giveEventSticker('../x', 2026, 1) === '' && S.season('xmas') > 0;
      // the first-lap shelf keeps them while the second lap is showing
      S.unlockRoundTwo(); S.selectRound(2); at('2027-02-14'); play('valentine'); S.selectRound(1);
      d.lapTwo = mine().includes('event:valentine:2027:0');
      return d;
    });
    assert.ok(Object.values(r).every(Boolean), JSON.stringify(r));
    await page.context().close();
    passed('one limited sticker a day, three an event, only while it is on, and again the next year');
  };

  /* every event, every question: it can be answered, it fits, and nothing is undefined */
  const questions = async () => {
    const page = await open(1024, 768);
    const ids = await page.evaluate(() => KazuApp.EventCalendar.LIST.map(s => s.id));
    const bad = [];
    for (const id of ids) for (let i = 0; i < 5; i++){
      if (i === 0) await page.evaluate(id => KazuApp.Seasons.start(id), id);
      for (const wrong of [false, true]){
        if (wrong) await page.evaluate(() => KazuApp.Seasons._test.wrong());
        const p = await page.evaluate(() => new Promise(done => setTimeout(() => {
          const s = document.querySelector('#season'), b = s.querySelector('.ss-board'), c = s.querySelector('.ss-choices'), W = innerWidth, H = innerHeight;
          const box = b.getBoundingClientRect(), low = c.getBoundingClientRect(), out = [];
          b.querySelectorAll('.ss-item, .ss-cell, .fdot').forEach(x => { const r = x.getBoundingClientRect();
            if (r.left < -1 || r.right > W + 1 || r.top < box.top - 3 || r.bottom > low.top + 3) out.push(Math.round(r.left) + ',' + Math.round(r.top) + '-' + Math.round(r.bottom)); });
          const keys = [...c.querySelectorAll('button')], say = heard[heard.length - 1];
          if (low.bottom > H + 1) out.push('choices below the screen');
          if (new Set(keys.map(k => k.dataset.v)).size !== keys.length || (keys.length !== 3 && !s.querySelector('.ss-done'))) out.push('choices ' + keys.length);
          if (/undefined|NaN|null|\[object/.test(s.textContent + say)) out.push('text: ' + say);
          done(out.slice(0, 3)); }, 120)));
        if (p.length) bad.push(id + ' ' + (i + 1) + (wrong ? ' (hint)' : '') + ': ' + p.join(' '));
      }
      if (shots && ['yamakasa', 'dontaku', 'houjouya'].includes(id)) await shot(page, 'q-' + id + '-' + (i + 1));
      await page.evaluate(() => { if (!KazuApp.Seasons._test.answer()) throw new Error('unanswerable'); });
    }
    assert.deepEqual(bad, []);
    await page.context().close();
    passed('all 110 questions can be answered and stay on the screen, with a hint showing too');
  };

  const layout = async () => {
    const sizes = [[1180, 820], [1024, 768], [820, 1180], [390, 844]];
    await Promise.all(sizes.map(async ([w, h]) => {
      const page = await open(w, h);
      for (const day of ['2026-12-28', '2027-04-20', '2027-05-04', '2027-07-08', '2027-09-15']){
        const wide = await page.evaluate(day => { at(day); const K = KazuApp; K.Home.render(); K.UI.show('home'); const out = [];
          const check = (root, sel) => document.querySelectorAll(root + ' ' + sel).forEach(x => { const r = x.getBoundingClientRect(), p = x.parentElement.getBoundingClientRect();
            if (r.width && (r.left < -1 || r.right > innerWidth + 1 || r.right > p.right + 2 || x.scrollWidth > x.clientWidth + 2)) out.push(root + sel + ' ' + x.textContent); });
          check('#home', '.season-card'); check('#home', '.event-next'); check('#home', '.season-card .ev-until'); check('#home', '.season-card .copy');
          K.Seasons.openList('home'); check('#season', '.ss-season'); check('#season', '.ss-season b');
          const list = document.querySelector('#season .ss-list'), first = list.firstElementChild.getBoundingClientRect();
          if (first.top < list.getBoundingClientRect().top - 1) out.push('the list starts above its box');
          return out; }, day);
        assert.deepEqual(wide, [], w + 'x' + h + ' ' + day);
        if (shots){ await page.evaluate(() => KazuApp.UI.show('home')); await page.waitForTimeout(80); await shot(page, 'home-' + w + '-' + day);
          await page.evaluate(() => KazuApp.UI.show('season')); await page.waitForTimeout(80); await shot(page, 'list-' + w + '-' + day); }
      }
      await page.context().close();
    }));
    passed('until when and what is next fit at iPad and phone sizes, with several events on');
    if (!shots) return;
    for (const dark of [false, true]){
      const page = await open(1180, 820, dark);
      await page.evaluate(() => { const K = KazuApp, S = K.Store;
        K.EventCalendar.LIST.forEach((s, i) => { S.finishSeason(s.id); for (let n = 0; n < 3; n++) if (i % 4 || n < 1) S.giveEventSticker(s.id, 2027, 100 + n); });
        at('2027-07-08'); K.Book.open(); document.querySelector('.event-collection').scrollIntoView(); });
      await page.waitForTimeout(300); await shot(page, 'book' + (dark ? '-dark' : ''));
      if (dark) continue;
      await page.evaluate(() => { document.querySelector('.ev-row[data-event="yamakasa"]').scrollIntoView(); }); await page.waitForTimeout(150); await shot(page, 'book2');
      await page.evaluate(() => { document.querySelector('.ev-collectible.out[data-sticker-key^="event:houjouya"]').click(); }); await page.waitForTimeout(150); await shot(page, 'detail');
      await page.evaluate(() => { const K = KazuApp; ['yamakasa', 'xmas', 'houjouya'].forEach((e, i) => K.Store.putWorldSticker('event:' + e + ':2027:0', 30 + i * 20, 55)); K.StickerWorld.open(); });
      await page.waitForTimeout(150); await shot(page, 'island');
      await page.evaluate(() => { KazuApp.Store.reset(); at('2027-07-08'); KazuApp.Seasons.start('yamakasa'); five(); }); await page.waitForTimeout(150); await shot(page, 'end');
    }
  };

  try {
    const done = await Promise.allSettled([dates(), stickers(), questions(), layout()]);
    const failed = done.filter(x => x.status === 'rejected');
    failed.forEach(x => console.error('FAIL ' + (x.reason && x.reason.stack || x.reason)));
    assert.deepEqual(errors, []);
    if (failed.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
