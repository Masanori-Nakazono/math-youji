#!/usr/bin/env node
'use strict';
/* The 2026-12-22 night review (a designer and an engineer) of the whole app: each finding
   is reproduced again against the built page, in an isolated browser profile, and has to
   come out the way it should now. Never use a child's records.
   Usage: node tools/test-review-fixes-6.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const shots = process.env.REVIEW_SCREENSHOTS;
const passed = name => console.log('PASS ' + name);
const KEY = 'kazu-no-bouken.v1';

(async () => {
  // served, not a file: two tabs have to share one localStorage
  const server = http.createServer((req, res) => {
    if (!/^\/(index\.html)?$/.test(req.url)){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const context = async (o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: o.w || 1180, height: o.h || 820 }, hasTouch: true,
      reducedMotion: 'reduce', colorScheme: o.dark ? 'dark' : 'light', serviceWorkers: 'block' });
    await ctx.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
    return ctx;
  };
  const load = async (ctx, reset = true) => {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.evaluate(reset => {
      const K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = false; K.Sound.sfxOn = false; K.Session._test.intro(false);
      if (reset){ K.Store.reset(); K.Store.recordDiagnostic([], null); }
      K.Labs._test.instant(true);
      window.heard = []; K.Sound.say = t => heard.push(t); K.Sound.afterSpeech = f => f();
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)];
      window.sleep = ms => new Promise(r => setTimeout(r, ms));
      window.until = async (f, what) => { for (let i = 0; i < 200; i++){ const v = f(); if (v) return v; await sleep(25); } throw new Error('never: ' + what); };
      window.play = async (id, l) => { K.Session.startLevel(K.Games.byId[id], l); await sleep(60); };
      window.eye = () => all('#play button').find(b => /👀/.test(b.textContent)).click();
      window.bubble = () => all('#play .fbtx').filter(x => x.offsetParent).map(x => x.textContent).join(' ');
      window.press = (label, root) => { const b = all((root || '') + ' button').find(b => b.textContent.includes(label) && b.offsetParent); if (!b) throw new Error('no button ' + label); b.click(); };
    }, reset);
    return page;
  };
  const open = async o => load(await context(o));
  const shot = (page, name) => shots ? page.screenshot({ path: path.join(shots, name + '.png') }) : null;

  /* 1. a hint of the first half does not stay for the second, and the second has its own */
  const secondHalves = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, out = {};
      const level = (t, d) => { for (const g of K.Games.list) for (let i = 0; i < g.levels.length; i++) if (g.levels[i].t === t && (!d || g.levels[i].d === d)) return [g.id, i]; throw new Error(t); };
      // 10まで うめる: the frame, then「いくつ たした？」
      await play(...level('10まで うめる'));
      eye(); await sleep(80); const was = bubble();
      all('#play .cell.tappable').forEach(c => c.click());
      await until(() => all('#play .choice').length > 2, 'the second question');
      out.fill = { was, now: bubble() };
      const add = all('#play .dot.b').length, bad = all('#play .choice').filter(b => b.textContent !== String(add));
      bad[0].click(); await sleep(250);
      out.fill.own = bubble();
      // かずの じゅんばん 1〜10: two holes
      await play(...level('1〜10', 'あいた ところを うめる'));
      eye(); await sleep(80); out.line = { near: all('#play .nn.near').length };
      const holes = () => all('#play .nn'), first = holes().indexOf(q('#play .nn.now'));
      const lo = Number(holes()[0].textContent);
      all('#play .choice').find(b => b.textContent === String(lo + first)).click();
      await until(() => q('#play .nn.now') && holes().indexOf(q('#play .nn.now')) !== first, 'the next hole');
      out.line.after = all('#play .nn.near').length; out.line.bubble = bubble();
      return out;
    });
    assert.ok(r.fill.was, 'the first half gave no hint');
    assert.equal(r.fill.now, '', 'the first half\'s hint stayed: ' + r.fill.now);
    assert.match(r.fill.own, /あかい まる/, 'the second half has its own hint');
    assert.ok(r.line.near > 0);
    assert.equal(r.line.after, 0, 'the neighbours of the first hole stayed lit');
    assert.equal(r.line.bubble, '');
    await page.context().close();
    passed('the second half of a question starts without the first half\'s hint, and has one of its own');
  };

  /* 2. tracing goes on from the red dot, and a palm does not draw */
  const tracing = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, g = K.Games.list.find(g => g.levels[0].t === '1・2・3');
      await play(g.id, 0);
      const box = q('#play .tracebox'), path = q('#play .trace-guide'), m = path.getScreenCTM(), len = path.getTotalLength();
      const fire = (type, id, x, y) => box.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 1 }));
      const at = k => { const p = path.getPointAtLength(len * k).matrixTransform(m); return [p.x, p.y]; };
      const along = (from, to) => { for (let k = from; k <= to + .001; k += .02) fire('pointermove', 1, ...at(Math.min(1, k))); };
      fire('pointerdown', 1, ...at(0)); along(0, .3);
      fire('pointerdown', 2, ...at(0)); fire('pointerup', 2, ...at(0));       // a palm comes and goes
      along(.3, .5); fire('pointerup', 1, ...at(.5));
      const half = K.Session._test.locked;
      fire('pointerdown', 1, ...at(0)); along(0, 1); fire('pointerup', 1, ...at(1));   // again, from the red dot
      await sleep(500);
      return { half, done: K.Session._test.locked, wrong: K.Session._test.wrongThisQ };
    });
    assert.deepEqual(r, { half: false, done: true, wrong: 0 }, 'going back to the red dot: ' + JSON.stringify(r));
    await page.context().close();
    passed('すうじを なぞろう: a lifted finger may start again from the red dot, and a palm does not stop the line');
  };

  /* 3. the book of review: the hint repeats, comes by itself, and either side goes first */
  const review = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, R = K.TextbookReview, out = {};
      K.Store.setPref('secondRoundReached', true);
      R.open(0); await sleep(60);
      const step = () => R.inspect().run.step, qn = () => R.inspect().q;
      // 1もんめ: なかまを えらぶ — two wrong checks bring the hint
      const wrong = () => { const x = qn(), i = x.things.findIndex((v, k) => !x.answer.includes(k)); if (!x.selected.includes(i)) all('.review-object-choice')[i].click(); q('.review-check').click(); };
      wrong(); out.one = !!qn().showHint; wrong(); out.two = !!qn().showHint;
      out.auto = q('#review').textContent.includes(qn().hintText);
      heard.length = 0; q('#review .speakbtn').click();
      out.again = heard.join('');
      out.hint = qn().hintText; out.prompt = qn().prompt;
      // on to くまに かさ
      qn().selected = qn().answer.slice(); q('.review-check').click(); await sleep(30);
      press('つぎ', '#review'); await sleep(30);
      out.type = qn().type;
      all('.review-pair-object')[1].click(); out.held = all('.review-pair-object')[1].getAttribute('aria-pressed');
      all('.review-pair-target')[0].click(); out.pairs = JSON.stringify(qn().pairs);
      all('.review-pair-target')[1].click(); all('.review-pair-object')[0].click(); out.both = JSON.stringify(qn().pairs);
      return out;
    });
    assert.equal(r.one, false); assert.equal(r.two, true, 'no help after two mistakes'); assert.equal(r.auto, true);
    assert.ok(r.again.includes(r.hint) && r.again.includes(r.prompt), '🔊 said: ' + r.again);
    assert.equal(r.type, 'match'); assert.equal(r.held, 'true', 'an umbrella pressed first did nothing');
    assert.equal(r.pairs, '[[0,1]]'); assert.equal(r.both, '[[0,1],[1,0]]');
    await page.context().close();
    passed('ほんの ふくしゅう: help after two mistakes, 🔊 says the question and the hint, either side goes first');
  };

  /* 4. つかってみよう: the hint stays while it is being followed */
  const transfer = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp; K.Store.setPref('transferReached', true); K.TransferAdventure.open(); await sleep(30);
      q('[data-mission="1"]').click(); await sleep(30);
      const bad = /(^|[^0-9])(1|3|6|8|10)ひき/.test(q('.transfer-scene').textContent + q('.transfer-prompt').textContent);
      press('ヒント', '#transfer'); const hint = q('.transfer-feedback').textContent;
      q('[aria-label="１つ うごかす"]').click();
      return { bad, hint, after: q('.transfer-feedback').textContent, example: !!q('.transfer-example') };
    });
    assert.equal(r.bad, false, '「3ひき」 again');
    assert.ok(r.hint); assert.equal(r.after, r.hint); assert.equal(r.example, true);
    await page.context().close();
    passed('つかってみよう: the hint stays while it is being followed');
  };

  /* 5. あたらしい あそび: each part starts its hints again; what is left over is shown once */
  const labs = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, T = K.Labs._test, out = {};
      T.start('wakeru', 1); await sleep(30);
      let Q = T.q; const press = v => T.key(v);
      Q.give(0); Q.check(); Q.check();                        // two uneven checks
      while (Q.plates.some(n => n < Q.each)) Q.give(Q.plates.indexOf(Math.min(...Q.plates)));
      while (Q.plates.some(n => n > Q.each)) Q.takeBack(Q.plates.findIndex(n => n > Q.each));
      Q.check(); await sleep(30);
      out.asked = q('.lab-prompt').textContent;
      out.shown = all('.lab-stage .wk-berry').length; out.left = Q.pile; out.label = all('.wk-pilelabel').length;
      press(Q.each === 9 ? 8 : Q.each + 1); await sleep(30);
      out.first = q('.lab-hint').textContent; out.lit = all('.lab-key.ss-point').length;
      press(Q.each); await until(() => /あまりは/.test(q('.lab-prompt').textContent), 'the rest');
      out.rest = all('.lab-stage .wk-berry').length;
      press(5); await sleep(30); out.restHint = q('.lab-hint').textContent;
      // ふくろ: the words on the screen are the words that are said
      T.start('wakeru', 2); await sleep(30); Q = T.q;
      Q.newBag(); const early = q('.lab-hint').textContent;
      for (let i = 0; i < Q.per; i++) Q.put();
      out.bag = { early, full: q('.lab-hint').textContent }; heard.length = 0; Q.put();
      out.bag.said = heard.join(''); out.bag.text = q('.lab-hint').textContent;
      out.text = q('.lab-prompt').textContent;
      // すすめ: the pin lets the square under it be tapped
      for (let i = 0; i < 12 && !(T.q && T.q.kind === 'predict'); i++){ T.start('michi', 2); await sleep(10); for (let k = 0; k < 5 && T.q.kind !== 'predict'; k++){ T.solve(); await sleep(20); } }
      if (T.q && T.q.kind === 'predict'){ const p = document.createElementNS('http://www.w3.org/2000/svg', 'text'); p.setAttribute('class', 'mc-pin'); q('.lab-stage svg').append(p); out.pin = getComputedStyle(p).pointerEvents; }
      else { const p = document.createElement('i'); p.className = 'mc-pin'; q('.lab-stage').append(p); out.pin = getComputedStyle(p).pointerEvents; }
      return out;
    });
    assert.match(r.asked, /1ぴき なんこ/);
    assert.equal(r.shown, r.left, 'the berries left over are drawn twice'); assert.equal(r.label, 0);
    assert.match(r.first, /かぞえよう/, 'the counting began past its own hint: ' + r.first); assert.equal(r.lit, 0);
    assert.equal(r.rest, r.left); assert.match(r.restHint, /のらなかった/);
    assert.match(r.bag.early, /まだ/); assert.match(r.bag.full, /いっぱい/); assert.match(r.bag.text, /いっぱい/); assert.match(r.bag.said, /いっぱい/);
    assert.equal(r.pin, 'none');
    await page.context().close();
    passed('わけよう: a part\'s hints start again, the rest is drawn once, the bag says one thing; the pin lets taps through');
  };

  /* 6. pictures: three plates level, the pattern in groups, a sample to see, stars in the clear */
  const pictures = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async W => {
      const K = KazuApp, out = { bad: [], plates: 0, queues: 0 };
      const rects = s => all(s).map(x => x.getBoundingClientRect());
      for (let i = 0; i < 40 && out.plates < 5; i++){
        await play('compare', 2);
        if (all('#play .plate').length !== 3) continue;
        out.plates++; eye(); await sleep(90);
        const p = rects('#play .plate');
        // side by side with level tops; on an upright screen one under another from one start line
        const line = p.map(x => innerHeight > innerWidth ? x.left : x.top);
        if (Math.max(...line) - Math.min(...line) > 1 || p.some(x => x.left < 0 || x.right > W)) out.bad.push('plates ' + JSON.stringify(p.map(x => [x.top | 0, x.left | 0, x.right | 0])));
      }
      for (let i = 0; i < 12; i++){
        await play('ordinal', i % 2); await sleep(40);
        const p = rects('#play .queue .qi'); if (!p.length) continue;
        out.queues++;
        if (p.some(x => x.left < 0 || x.right > W + 1 || x.width < 30)) out.bad.push('queue of ' + p.length + ' ' + (p[0].width | 0));
      }
      await play('pattern', 0); eye(); await sleep(60);
      out.groups = [all('.car.unitmark.once').length, all('.car.unitmark.again').length, all('.car.unitstart').length];
      const a = q('.car.unitmark.once:not(.blank)'), b = q('.car.unitmark.again:not(.blank)');
      out.differ = getComputedStyle(a).borderColor !== getComputedStyle(b).borderColor && getComputedStyle(a).borderStyle !== getComputedStyle(b).borderStyle;
      await play('shape', 0); eye(); await sleep(90);
      out.swatch = q('.swatch').getBoundingClientRect().width | 0;
      K.Store.addSticker('count:0'); K.Store.addSticker('count:0:g'); K.Store.recordLevel('count', 0, 3, 8, 8);
      K.Levels.render(K.Games.byId.count); K.UI.show('levels'); await sleep(60);
      const m = q('.levelcard.gold .goldmark').getBoundingClientRect();
      out.covered = rects('.levelcard.gold .st svg').filter(s => s.right > m.left + 1 && s.left < m.right && s.bottom > m.top && s.top < m.bottom).length;
      return out;
    }, w);
    assert.deepEqual(r.bad, []); assert.ok(r.plates >= 3 && r.queues >= 6, JSON.stringify(r));
    assert.ok(r.groups.every(n => n >= 2) && r.differ, 'the pattern: ' + JSON.stringify(r));
    assert.ok(r.swatch >= 48, 'the sample is ' + r.swatch + 'px'); assert.equal(r.covered, 0, 'a star under the Pokémon');
    await shot(page, 'r6-levels-' + w);
    await page.context().close();
    passed(w + 'x' + h + ': three plates lined up, the whole queue on the screen, the pattern in groups, the sample and the stars to be seen');
  };

  /* 7. two windows side by side: neither loses what the other won, and 消す stays */
  const windows = async () => {
    const ctx = await context(), A = await load(ctx);
    await A.evaluate(() => KazuApp.Store.flush());
    const B = await load(ctx, false);
    const disk = () => A.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    // a window in a process of its own sees the other's save a few milliseconds later: no child is that quick
    const reach = async (from, to) => { const now = () => [localStorage.getItem('kazu-no-bouken.v1'), localStorage.getItem('kazu-no-bouken.v1.era')].join('|');
      const v = await from.evaluate(now);
      await to.waitForFunction(v => [localStorage.getItem('kazu-no-bouken.v1'), localStorage.getItem('kazu-no-bouken.v1.era')].join('|') === v, v); };
    await A.evaluate(() => { const S = KazuApp.Store; S.recordLevel('count', 0, 3, 8, 8); S.addSticker('count:0'); S.flush(); });
    await reach(A, B);
    await B.evaluate(() => { const S = KazuApp.Store; S.recordLevel('flash', 0, 2, 6, 8); S.addSticker('flash:0'); S.flush(); });
    await reach(B, A);
    let d = await disk();
    assert.deepEqual(d.stickers.slice().sort(), ['count:0', 'flash:0'], 'the other window\'s sticker was written over');
    assert.equal(d.stars['count:0'], 3); assert.equal(d.stars['flash:0'], 2);
    await A.evaluate(() => { const S = KazuApp.Store; S.addSticker('order:0'); S.flush(); });
    assert.equal((await disk()).stickers.length, 3);
    // cleared in one: the other must not bring it back
    await A.evaluate(() => { KazuApp.Store.reset(); KazuApp.Store.flush(); });
    await reach(A, B);
    await Promise.all([B.waitForEvent('load'), B.evaluate(() => { const S = KazuApp.Store; S.addSticker('flash:1'); S.flush(); }).catch(() => {})]);
    await reach(B, A);
    d = await disk();
    assert.deepEqual([d.stickers, d.stars], [[], {}], 'the cleared record came back');
    assert.equal(await B.evaluate(() => KazuApp.Store.data.stickers.length), 0);
    // and the two go on together from the new one
    await B.evaluate(() => { KazuApp.Store.addSticker('flash:0'); KazuApp.Store.flush(); });
    await reach(B, A);
    await A.evaluate(() => { KazuApp.Store.addSticker('count:0'); KazuApp.Store.flush(); });
    assert.equal((await disk()).stickers.length, 2);
    assert.ok(!(await A.evaluate(() => KazuApp.Store.exportText())).includes('"era"'), 'the backup changed shape');
    await ctx.close();
    passed('two windows: what each won is kept, and a cleared record does not come back from the other');
  };

  /* 8. screens that said two things, or nothing */
  const screens = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, S = K.Store, out = {};
      // Book ← : Home is drawn again
      K.Home.render(); K.UI.show('home'); K.Book.open();
      S.recordLevel('count', 0, 3, 8, 8); S.addSticker('count:0');
      q('#book .topbar button').click();
      out.stars = q('#home .starcount').textContent;
      // ★0 after enough for today
      S.countToday(20);
      K.Result.show({ game: K.Games.byId.count, mode: 'level', stars: 0, levelIndex: 0, total: 8, right: 1, stickers: [], confirmed: [], shaky: [], focusKeys: [], lastGameId: 'count' });
      out.msg = q('#result .result-msg').textContent; out.said = heard[heard.length - 1];
      out.bright = all('#result .btn-accent').map(b => b.textContent).join('|');
      // 2しゅうめ, still shut: what it needs is on the screen
      K.UI.show('home'); K.Rounds.go(2); await sleep(120);
      const c = q('#book .round-collection').getBoundingClientRect();
      out.need = c.top >= 0 && c.top < innerHeight - 60;
      // おしごと: ← is where it is everywhere
      K.IslandJobs.open(); out.back = q('#island-jobs .topbar button').getBoundingClientRect().left | 0;
      // サイコロしらべ: its question is said, after everything else
      const G = K.Sugoroku, T = G._test; G.open(); T.instant(true); T.start(20, 'kazu', 'one', '', { tally: true });
      T.clearPokes(); T.at(0, 18); T.at(1, 18); T.roll(2);
      for (let i = 0; i < 40 && !G.state.done; i++){ const lit = q('#sugoroku .sg-sq.next'); if (lit) T.tap(Number(lit.dataset.n)); await sleep(20); }
      await sleep(60); out.ended = !!q('#sugoroku .sg-tally-ask'); out.tally = heard[heard.length - 1];
      return out;
    });
    assert.match(r.stars, /3/, 'Home still shows ' + r.stars);
    assert.ok(!/やりかた|もう いちど|とっくん/.test(r.msg), r.msg); assert.ok(!/一緒に一つ|もう一度/.test(r.said), r.said);
    assert.match(r.said, /おしまい/); assert.match(r.bright, /おしまい/);
    assert.equal(r.ended, true); assert.match(r.tally, /たくさん出た目は、どれ/, 'the last question is not said: ' + r.tally);
    assert.equal(r.need, true, 'the explanation is off the screen'); assert.ok(r.back < 60, '← at ' + r.back);
    // the parents' page: what came of reading a backup is in view
    const text = await page.evaluate(() => KazuApp.Store.exportText());
    await page.evaluate(() => KazuApp.Parent.open());
    const told = await page.evaluate(async text => {
      for (let i = 0; i < 60 && KazuApp.UI.currentName() === 'gate'; i++){
        const t = q('#gate').textContent, m = /(\d+)\s*[×xX＋+]\s*(\d+)/.exec(t); if (!m) break;
        const v = /[×xX]/.test(m[0]) ? m[1] * m[2] : Number(m[1]) + Number(m[2]);
        const b = all('#gate button').find(b => b.textContent.trim() === String(v)); if (b) b.click(); await sleep(40);
      }
      if (KazuApp.UI.currentName() !== 'parent') return { at: KazuApp.UI.currentName(), t: q('#gate').textContent };
      const box = q('#parent .backupbox'); box.value = text; all('#parent button').find(b => /貼り付けから/.test(b.textContent)).click();
      await sleep(150);
      const s = q('#parent .backup-status'), r = s.getBoundingClientRect();
      return { text: s.textContent, top: r.top, inView: r.top >= 0 && r.bottom <= innerHeight, focus: document.activeElement === s };
    }, text);
    assert.match(told.text || JSON.stringify(told), /読み込みました/); assert.equal(told.inView, true, JSON.stringify(told)); assert.equal(told.focus, true);
    await page.context().close();
    passed('Home, the result, 2しゅうめ, おしごと and the backup each say one thing, where it can be seen');
  };

  /* 9. fingers and palms; how things are counted out loud and in writing */
  const hands = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, out = {};
      const g = K.Games.list.find(g => g.levels.some(l => /はり|まわ|とけい/.test(l.t + l.d)) && /clock|tokei/i.test(g.id)) || K.Games.byId.clock;
      let clock = null;
      for (let l = 0; l < g.levels.length && !clock; l++) for (let i = 0; i < 12 && !clock; i++){ await play(g.id, l); clock = q('#play .clock.pickable, #play svg.pickable'); }
      const fire = (el, type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 1 }));
      const b = clock.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, R = b.width * .3;
      const read = () => q('#play .clock-readout').textContent;
      fire(clock, 'pointerdown', 1, cx + R, cy); const at3 = read();
      fire(clock, 'pointerdown', 2, cx, cy + R); fire(clock, 'pointermove', 2, cx - R, cy); const palm = read();
      fire(clock, 'pointerup', 2, cx - R, cy); fire(clock, 'pointermove', 1, cx, cy + R); const on = read();
      out.clock = [at3, palm, on];
      const T = K.Labs._test; let pile;
      for (let i = 0; i < 10 && !pile; i++){ for (let s = 0; s < 3 && !pile; s++){ T.start('hakaru', s); for (let k = 0; k < 5 && !pile; k++){ pile = q('.lab-stage .hk-pile'); if (!pile){ T.solve(); await sleep(15); } } } }
      if (pile){
        const p = pile.getBoundingClientRect(), x = p.left + 10, y = p.top + 10;
        fire(pile, 'pointerdown', 1, x, y); fire(window, 'pointermove', 1, x + 60, y - 40);
        fire(pile, 'pointerdown', 2, x, y); fire(window, 'pointerup', 2, x, y);
        out.held = all('.hk-ghost').length; fire(window, 'pointerup', 1, x + 60, y - 40); out.let = all('.hk-ghost').length;
      }
      return out;
    });
    assert.equal(r.clock[1], r.clock[0], 'a palm moved the hand of the clock'); assert.notEqual(r.clock[2], r.clock[0]);
    assert.deepEqual([r.held, r.let], [1, 0], 'a palm let go of the block');
    const bad = await page.evaluate(() => {
      const K = KazuApp, bad = [];
      const wrong = /(^|[^0-9])(1|3|6|8|10|20)(ひき|ほん)/;
      for (const s of K.EventCalendar.LIST) for (let i = 0; i < 6; i++){ K.Seasons.start(s.id); for (let n = 0; n < 5; n++){ const t = q('.ss-prompt').textContent; if (wrong.test(t)) bad.push(t); K.Seasons._test.instant(true); K.Seasons._test.answer(); } }
      return bad;
    });
    assert.deepEqual(bad, []);
    await page.context().close();
    passed('a palm neither moves the clock nor drops the block; 3びき, 6ぽん, 10ぴき');
  };

  try{
    const jobs = [secondHalves, tracing, review, transfer, labs, () => pictures(1180, 820), () => pictures(820, 1180), () => pictures(507, 1180), () => pictures(375, 1180), windows, screens, hands];
    // a few at a time: each has a profile of its own
    const failed = [];
    for (let i = 0; i < jobs.length; i += 4)
      (await Promise.allSettled(jobs.slice(i, i + 4).map(f => f()))).forEach(x => { if (x.status === 'rejected') failed.push(x.reason); });
    failed.forEach(e => console.error(e));
    assert.equal(failed.length, 0, failed.length + ' checks failed');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
