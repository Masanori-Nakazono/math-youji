#!/usr/bin/env node
'use strict';
/* The 2026-12-22 evening review (a designer and an engineer), mostly of the seasonal
   events: each finding is reproduced again against the built page, in an isolated browser
   profile, and has to come out the way it should now. Never use a child's records.
   Usage: node tools/test-review-fixes-5.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures) */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const url = pathToFileURL(path.resolve(__dirname, '../dist/kazu-no-bouken.html')).href;
const shots = process.env.REVIEW_SCREENSHOTS;
const passed = name => console.log('PASS ' + name);

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const open = async (o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: o.w || 1180, height: o.h || 820 }, hasTouch: true,
      reducedMotion: 'reduce', colorScheme: o.dark ? 'dark' : 'light', serviceWorkers: 'block' });
    await ctx.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    if (o.clock) await page.clock.install({ time: new Date(o.clock) });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = false; K.Sound.sfxOn = false; K.Session._test.intro(false);
      K.Store.reset(); K.Store.recordDiagnostic([], null); K.Seasons._test.instant(true);
      window.heard = []; K.Sound.say = t => heard.push(t);
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)];
      window.five = () => { for (let i = 0; i < 5; i++) if (!K.Seasons._test.answer()) throw new Error('no answer'); };
      window.at = d => K.Seasons._test.at(d.length > 10 ? d : d + 'T10:00:00');
      window.mine = () => K.Store.data.stickers.filter(k => /^event:/.test(k));
      window.hide = on => { Object.defineProperty(document, 'hidden', { value: on, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
      /* step to an event's nth question */
      window.goTo = (id, n) => { K.Seasons.start(id); for (let i = 0; i < n; i++) K.Seasons._test.answer(); };
    });
    return page;
  };
  const shot = (page, name) => shots ? page.screenshot({ path: path.join(shots, name + '.png') }) : null;

  const pictures = async () => {
    const page = await open();
    const r = await page.evaluate(() => {
      const K = KazuApp, bad = [];
      const many = /[🫘🎏🍡🥒]/u, letters = /[⚫⚪🕐🕒🕕🕘🕛]/u;
      let lit = 0, pairs = 0, rings = 0;
      for (const s of K.EventCalendar.LIST) for (let i = 0; i < 5; i++){
        goTo(s.id, i);
        const board = q('.ss-board'), here = s.id + ' ' + (i + 1);
        if (letters.test(q('.ss-play').textContent)) bad.push(here + ': a glyph drawn in the text colour');
        if (!q('.ss-line') && many.test(board.textContent)) bad.push(here + ': one picture is several things');
        const art = all('.ss-play .fest-art');
        if (art.some(x => !x.querySelector('svg') || !x.getBoundingClientRect().width)) bad.push(here + ': no picture');
        const p = board.querySelector('.ss-pairs');
        if (p){
          pairs++;
          const glow = () => [...p.querySelectorAll('.over')].filter(x => getComputedStyle(x).filter !== 'none').length;
          if (glow()) bad.push(here + ': the answer is lit from the start');
          K.Seasons._test.wrong();
          if (glow() === K.Seasons.state.ans) lit++;
        }
        if (board.querySelector('.ss-train')){
          K.Seasons._test.wrong();
          if (all('.ss-unit.once').length >= 2 && all('.ss-unit.once').every(x => getComputedStyle(x).outlineStyle === 'solid')) rings++;
          else bad.push(here + ': nothing stays to show the pattern');
        }
      }
      // the beans in the ます are as many as the pictures
      K.Seasons.start('setsubun');
      for (let i = 0; i < 6; i++) q('.ss-pile .ss-bean').click();
      const beans = all('.ss-box [data-art="mame"]').length;
      goTo('yamakasa', 0);
      return { bad, pairs, lit, rings, beans, word: q('.ss-prompt').textContent };
    });
    assert.deepEqual(r.bad, []);
    assert.ok(r.pairs >= 12 && r.lit === r.pairs && r.rings >= 15, JSON.stringify(r));
    assert.equal(r.beans, 6);
    assert.ok(!/ながれ/.test(r.word));
    await page.context().close();
    passed('one picture is one thing, the left-over ones are lit only after a try, and the repeating part stays ringed');
  };

  const sticker = async () => {
    const page = await open();
    const r = await page.evaluate(() => {
      const K = KazuApp, Z = K.Seasons, S = K.Store, d = {};
      // もういちど begun last night, finished this morning
      at('2026-12-22T19:00:00'); Z.start('xmas'); five();
      at('2026-12-22T23:55:00'); Z.start('xmas'); at('2026-12-23T00:04:00'); five();
      d.overnight = mine().length === 2 && S.eventGivenOn('xmas', 2026, K.EventCalendar.dayOf(2026, 12, 23));
      Z.start('xmas'); five(); d.stillOneADay = mine().length === 2;
      // the last evening's own sticker is still that evening's; an ended event gives no second one
      at('2027-02-10T20:00:00'); Z.start('setsubun'); five(); Z.start('setsubun'); at('2027-02-11T00:03:00'); five();
      d.ended = mine().filter(k => /setsubun/.test(k)).length === 1;
      // begun the evening before it opens
      at('2027-02-06T23:58:00'); Z.start('valentine'); at('2027-02-07T00:02:00'); five();
      d.opening = mine().includes('event:valentine:2027:0');
      // 🔊 on the last screen reads that screen
      heard.length = 0; q('#season .speakbtn').click(); d.speech = /限定シール/.test(heard[0]) && !/選んでね/.test(heard[0]);
      // the book, with today's won: it does not promise another
      at('2026-12-23'); K.Book.showDetail('event:xmas:2026:2');
      const text = q('.book-detail-text').textContent;
      d.book = /きょうの シールは もう もらったよ/.test(text) && /また あした/.test(text) && !/あそびに いく/.test(q('.book-detail').textContent);
      at('2026-12-24'); K.Book.showDetail('event:xmas:2026:2'); d.bookNext = /あそびに いく/.test(q('.book-detail').textContent);
      // the same number on both screens, on either lap; the event Pokémon is picked up on the second
      const same = () => { K.Home.render(); K.Book.render(); return q('#home .shelf').textContent.match(/シール (\d+)まい/)[1] === q('#book .aim b').textContent.replace('まい', ''); };
      S.addLabSticker('lab:hakaru:0');
      d.countOne = same() && /^5まい/.test(q('#book .aim b').textContent);
      S.unlockRoundTwo(); S.selectRound(2); d.countTwo = same() && /^5まい/.test(q('#book .aim b').textContent);
      d.island = ['event:xmas:2026:0', 'lab:hakaru:0'].every(k => { K.StickerWorld.open(k); return !!q('#sticker-world .world-palette-sticker.selected'); });
      S.selectRound(1);
      // the way to them is at the top of the book
      K.Book.open(); q('.ev-book-link').click();
      const box = q('#book .book').getBoundingClientRect(), row = q('.event-collection').getBoundingClientRect();
      d.link = row.top >= box.top - 2 && row.top < box.top + 60;
      return d;
    });
    assert.ok(Object.values(r).every(Boolean), JSON.stringify(r));
    await page.context().close();
    passed('a second go finished after midnight gives the new day\'s sticker, and the book, the count, 🔊 and the island agree');
  };

  const days = async () => {
    const page = await open({ clock: '2026-12-31T22:00:00' });
    const go = ms => page.clock.fastForward(ms), H = 3600e3;
    const r = {};
    // the list left open over the last night of an event
    await page.evaluate(() => { KazuApp.Seasons.openList('home'); });
    r.listed = await page.evaluate(() => !!q('.ss-season.now[data-season="xmas"]'));
    await page.evaluate(() => hide(true)); await go(9 * H); await page.evaluate(() => hide(false));
    r.gone = await page.evaluate(() => !q('.ss-season.now[data-season="xmas"]') && !!q('.ss-season.now[data-season="newyear"]'));
    // and pressed without having been put down
    await go(14.5 * 24 * H);                                   // 1/15, the last evening of おしょうがつ
    await page.evaluate(() => KazuApp.Seasons.openList('home'));
    await go(12 * H);
    r.redrawn = await page.evaluate(() => { const c = q('.ss-season.now[data-season="newyear"]'); if (!c) return 'not listed'; c.click();
      return !q('.ss-season.now[data-season="newyear"]') && !q('#season .ss-list').hidden; });
    // home, up past midnight, put down, and opened in the morning
    await page.evaluate(() => { KazuApp.Home.render(); KazuApp.UI.show('home'); });
    await go(24 * H);
    await page.evaluate(() => { hide(true); }); await go(7 * H);
    r.home = await page.evaluate(() => { const before = KazuApp.Home.drawnDay; hide(false); return before < KazuApp.Store.dayNumber() && KazuApp.Home.drawnDay === KazuApp.Store.dayNumber(); });
    // もんだいを だそう waits while it is put down
    await page.evaluate(() => { KazuApp.Teacher.open(); q('.tc-go').click(); });
    await page.evaluate(() => { q('.tc-more').click(); q('.tc-next').click(); q('.tc-more').click(); q('.tc-next').click(); hide(true); });
    const scene = () => page.evaluate(() => q('#teacher .tc-work').textContent + q('#teacher .tc-controls').childElementCount);
    const put = await scene(); await page.clock.runFor(8000); r.waits = await scene() === put;
    await page.evaluate(() => hide(false)); await page.clock.runFor(8000); r.goesOn = await scene() !== put;
    assert.ok(Object.values(r).every(x => x === true), JSON.stringify(r));
    await page.context().close();
    passed('the list and the home screen are today\'s after a night, and a story waits while the iPad is put down');
  };

  const theDay = async () => {
    const page = await open();
    const r = await page.evaluate(() => {
      const K = KazuApp, home = d => { at(d); K.Home.render(); return { chip: all('.ev-today').map(x => x.textContent).join('|'), hi: K.Home.greeting.text }; };
      const own = { xmas: home('2026-12-25'), eve: home('2026-12-24'), kodomo: home('2027-05-05'), oiyama: home('2027-07-15'), plain: home('2026-12-20'), hanami: home('2027-04-03'), last: home('2026-12-31') };
      at('2027-05-05'); K.Seasons.start('kodomo'); five(); own.after = home('2027-05-05');
      return own;
    });
    assert.match(r.xmas.chip, /きょうは クリスマス！/); assert.match(r.xmas.hi, /きょうは クリスマス！/); assert.match(r.eve.chip, /クリスマスイブ/);
    assert.match(r.kodomo.hi, /きょうは こどもの ひ！/); assert.match(r.oiyama.chip, /おいやまの ひ/);
    assert.equal(r.plain.chip, ''); assert.equal(r.hanami.chip, ''); assert.match(r.last.hi, /きょうまで！ クリスマスの イベント/);
    assert.ok(!/きょうは こどもの ひ/.test(r.after.hi), 'said again after its sticker was won');
    await page.context().close();
    passed('the day itself and the last day are said, on the card and by かずぴょん');
  };

  const layout = async () => {
    const top = async (w, h) => {
      const page = await open({ w, h });
      // the width beside かずぴょん settles once the screen is up and the font is in
      await page.evaluate(() => { KazuApp.UI.show('home'); return document.fonts.ready; }); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        const cut = [], y = d => { at(d); KazuApp.Home.render(); KazuApp.UI.show('home'); return q('#home .worlds').getBoundingClientRect().top; };
        for (const d of ['2026-12-24', '2027-05-04', '2027-06-10', '2027-07-15']){
          y(d); const k = q('#home .home-kazu-line'); if (k.scrollHeight > k.clientHeight + 2 || k.scrollWidth > k.clientWidth + 2) cut.push(k.textContent); }
        return { cut, two: y('2027-05-01'), three: y('2027-05-04'), spill: all('.season-card, .season-card b, .season-card small').filter(x => x.scrollWidth > x.clientWidth + 2).map(x => x.textContent) };
      });
      await shot(page, 'home3-' + w);
      await page.context().close();
      return r;
    };
    const split = async () => {
      const page = await open({ w: 390, h: 844 });
      const r = await page.evaluate(() => { const out = [];
        for (const s of KazuApp.EventCalendar.LIST) for (let i = 0; i < 5; i++){ goTo(s.id, i);
          const p = q('.ss-prompt'), c = q('.ss-choices').getBoundingClientRect(), f = parseFloat(getComputedStyle(p).fontSize);
          if (f < 20 || c.bottom > innerHeight + 1 || p.scrollWidth > p.clientWidth + 1) out.push(s.id + i + ' ' + f + ' ' + Math.round(c.bottom)); }
        at('2026-12-20'); KazuApp.Book.open(); KazuApp.Book.showDetail('event:xmas:2026:0');
        return { out, breaks: getComputedStyle(q('.book-detail-text')).wordBreak }; });
      await page.context().close();
      return r;
    };
    const [a, b, s] = await Promise.all([top(1180, 820), top(1024, 768), split()]);
    for (const r of [a, b]) assert.ok(r.three - r.two < 70 && !r.spill.length && !r.cut.length, JSON.stringify(r));
    assert.deepEqual(s, { out: [], breaks: 'keep-all' });
    passed('three events at once take one row, and the questions can be read in a split screen');
  };

  /* pictures to look at: every drawing, and some questions by day and by night */
  const look = async () => {
    if (!shots) return;
    await Promise.all([false, true].map(async dark => {
      const page = await open({ dark }), n = dark ? '-dark' : '';
      for (const [id, i, wrong] of [['setsubun', 0], ['kodomo', 0], ['kodomo', 2], ['kodomo', 3, 1], ['kodomo', 4], ['toki', 0], ['toki', 1], ['undokai', 1], ['undokai', 2, 1], ['houjouya', 2], ['natsu', 0], ['obon', 2], ['tsukimi', 0], ['xmas', 4]]){
        await page.evaluate(([id, i, w]) => { goTo(id, i); if (w) KazuApp.Seasons._test.wrong(); }, [id, i, wrong]); await page.waitForTimeout(150);
        await shot(page, id + '-' + i + n);
      }
      await page.evaluate(() => { at('2026-12-25'); KazuApp.Home.render(); KazuApp.UI.show('home'); }); await page.waitForTimeout(150); await shot(page, 'home-xmas' + n);
      await page.evaluate(() => { KazuApp.Book.open(); }); await page.waitForTimeout(150); await shot(page, 'book' + n);
      await page.evaluate(() => { KazuApp.Book.showDetail('event:xmas:2026:0'); }); await page.waitForTimeout(150); await shot(page, 'detail' + n);
      await page.context().close();
    }));
  };

  try {
    const done = await Promise.allSettled([pictures(), sticker(), days(), theDay(), layout(), look()]);
    const failed = done.filter(x => x.status === 'rejected');
    failed.forEach(x => { const m = String(x.reason && x.reason.stack || x.reason); console.error('FAIL ' + m);
      // the log of a run needs a sign-in; an annotation can be read without one
      if (process.env.GITHUB_ACTIONS) console.log('::error::' + m.slice(0, 900).replace(/\r?\n/g, ' ')); });
    assert.deepEqual(errors, []);
    if (failed.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
