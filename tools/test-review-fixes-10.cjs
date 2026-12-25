#!/usr/bin/env node
'use strict';
/* The review of 2026-12-24 (three designers and three engineers): the findings again,
   against the built page, in an isolated browser profile. Never use a child's records.
   Usage: node tools/test-review-fixes-10.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures) */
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
  const load = async (ctx, reset = true, clock = false) => {
    const page = await ctx.newPage();
    if (clock) await page.clock.install();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.evaluate(reset => {
      const K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = false; K.Sound.sfxOn = false; K.Session._test.intro(false);
      if (reset){ K.Store.reset(); K.Store.recordDiagnostic([], null); }
      window.heard = []; K.Sound.say = t => heard.push(t); K.Sound.afterSpeech = f => { f(); return () => {}; };
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)];
      window.sleep = ms => new Promise(r => setTimeout(r, ms));
      window.play = async (id, l) => { K.Session.startLevel(K.Games.byId[id], l); await sleep(60); };
      window.eye = () => all('#play button').find(b => /👀/.test(b.textContent)).click();
      window.words = () => q('#play .prompt').textContent;
      window.find = async (id, l, ok) => { for (let i = 0; i < 600; i++){ K.Session.startLevel(K.Games.byId[id], l); if (ok()){ await sleep(70); return; } } throw new Error('never: ' + id + l); };
    }, reset);
    return page;
  };
  const open = async o => load(await context(o));
  const snap = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, 'r10-' + name + '.png') }); };

  /* 1. one wrong answer tapped twice in a moment is one mistake */
  const doubleTap = async () => {
    const page = await load(await context(), true, true);
    const at = await page.evaluate(async () => {
      await find('numeral', 0, () => all('#play .choices button').length >= 3 && KazuApp.Session._test.answer != null);
      const a = String(KazuApp.Session._test.answer), b = all('#play .choices button').find(x => x.textContent.trim() !== a), r = b.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    });
    /* the page's clock stands still here, and moves only when told: on a busy machine the
       two taps came more than 400 ms apart, and were two presses */
    for (let ms = 500; ; ms *= 2){ try{ await page.clock.pauseAt(await page.evaluate(() => Date.now()) + ms); break; }
      catch(e){ if (ms > 8000 || !/past/.test(e.message)) throw e; } }
    await page.touchscreen.tap(...at); await page.clock.runFor(150); await page.touchscreen.tap(...at); await page.clock.runFor(100);
    assert.equal(await page.evaluate(() => KazuApp.Session._test.mistakes), 1);
    await page.clock.runFor(500); await page.touchscreen.tap(...at); await page.clock.runFor(100);
    assert.equal(await page.evaluate(() => KazuApp.Session._test.mistakes), 2, 'the same answer again, later, still counts');
    await page.context().close(); passed('a double tap on one wrong answer is one mistake');
  };

  /* 2. the boards of the questions, at every size */
  const boards = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async () => {
      const out = { bad: [], tag: 0, gap: 0 };
      await find('sub', 2, () => all('#play .countrows .mrow').some(m => m.querySelectorAll('.item').length === 10));
      const inside = where => all('#play .countrows .mrow').forEach(m => { const f = m.getBoundingClientRect();
        m.querySelectorAll('.item').forEach(i => { const b = i.getBoundingClientRect(); if (b.right > f.right + 1 || b.left < f.left - 1) out.bad.push(where + ' ' + Math.round(b.right - f.right)); }); });
      inside('row'); eye(); await sleep(400); inside('hint');
      const xs = all('#play .countrows .mrow').map(m => m.querySelectorAll('.item')[2]).filter(Boolean).map(i => i.getBoundingClientRect().x);
      out.gap = Math.max(...xs) - Math.min(...xs);
      const last = all('#play .countrows .coachleft').pop();
      if (last){ last.click(); const t = last.querySelector('.ctag'); if (t) out.tag = t.getBoundingClientRect().width / last.getBoundingClientRect().width; }
      await find('numeral', 0, () => true).catch(() => {});
      for (const g of KazuApp.Games.list) for (let l = 0; l < g.levels.length && !out.fives; l++) for (let i = 0; i < 12; i++){
        await play(g.id, l); const row = q('#play .row.fives'); if (!row) { if (i > 3) break; continue; }
        const it = [...row.children]; if (it.length < 7) continue;
        const tops = it.map(x => Math.round(x.getBoundingClientRect().y)), lefts = it.map(x => Math.round(x.getBoundingClientRect().x));
        out.fives = { first: tops.filter(y => y === tops[0]).length, edge: Math.abs(lefts[5] - lefts[0]) };
        break;
      }
      return out;
    });
    await snap(page, 'boards-' + w);
    assert.deepEqual(r.bad, [], w + ' wide'); assert.ok(r.gap <= 1, 'the pairs are not under each other: ' + r.gap);
    assert.ok(r.tag > 0 && r.tag < .75, 'the number on a picture is ' + r.tag + ' of it');
    assert.ok(r.fives, 'no loose row of seven or more'); assert.equal(r.fives.first, 5); assert.ok(r.fives.edge <= 2);
    await page.context().close(); passed(w + 'x' + h + ': ten in a row stay in their frame, five to a line');
  };

  const hints = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      await play('trace', 0); eye(); await sleep(200);
      return { text: q('#play .feedback').textContent, order: [...q('#play .trace-ghost').parentNode.children].findIndex(x => x.matches('.trace-ghost')) };
    });
    assert.match(r.text, /あかい まるから/); assert.equal(r.order, 0);
    await page.context().close(); passed('the tracing hint says where to begin, and lies under the dot');
  };

  /* 3. the labs */
  const labs = async dark => {
    const page = await open({ dark });
    const r = await page.evaluate(async () => {
      const L = KazuApp.Labs, T = L._test, out = {}; T.instant(true);
      const until = async (id, step, kind) => { for (let i = 0; i < 40; i++){ T.start(id, step); await sleep(20); for (let k = 0; k < 5; k++){ if (T.q && T.q.kind === kind) return; if (!T.q) break; T.solve(); await sleep(30); } } throw new Error('never ' + id + ' ' + kind); };
      T.start('iroita', 2); await sleep(60);
      out.resetBefore = !!q('.ir-reset'); T.q.solve({}); await sleep(60);
      T.start('wakeru', 0); await sleep(60);
      out.done = !!q('.wk-done');
      while (T.q.pile > 0) for (let i = 0; i < T.q.k; i++) T.q.give(i);
      T.q.check(); await sleep(30); out.doneAsked = !!q('.wk-done'); out.keys = all('.lab-key').length;
      await until('wakeru', 2, 'bags');
      while (T.q.pile > 0){ T.q.put(); T.q.newBag(); }
      await sleep(30); out.bag = !!q('.wk-newbag'); out.pile = q('.wk-pilelabel').textContent;
      await until('hakaru', 1, 'blocks');
      T.q.lay([10]); T.key(T.q.len + 1); await sleep(30); out.short = q('#lab').textContent;
      q('.hk-pile').focus(); q('.hk-pile').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); out.blocks = T.q.blocks.length;
      await until('michi', 0, 'put');
      const spots = all('.mc-spot'); spots.forEach(s => { if (!out.michi){ s.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); if (/いまは/.test(q('#lab').textContent)) out.michi = true; } });
      await until('hakaru', 0, 'tape');
      T.instant(false); T.solve(); await sleep(60);
      const c = q('.lab-choice.correct'); out.ink = c && getComputedStyle(c).color; out.usual = getComputedStyle(all('.lab-choice:not(.correct)')[0]).color;
      return out;
    });
    await snap(page, 'labs-' + (dark ? 'dark' : 'light'));
    assert.equal(r.done, true); assert.equal(r.doneAsked, false); assert.ok(r.keys > 3);
    assert.equal(r.bag, false); assert.doesNotMatch(r.pile, /タップ/);
    assert.match(r.short, /リボンの おわりまで/); assert.doesNotMatch(r.short, /あかく/); assert.equal(r.blocks, 2, 'Enter puts a block');
    assert.equal(r.michi, true, 'where it is now is written too'); assert.ok(r.ink); assert.equal(r.ink, r.usual);
    await page.context().close(); passed('the labs put away what is over, say what is there, and work with keys' + (dark ? ' (dark)' : ''));
  };

  /* 4. すごろく */
  const sugoroku = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, S = K.Sugoroku, T = S._test, out = {};
      const key = 'count:0'; K.Store.addSticker(key); K.Store.setBuddy(key);
      S.open(); T.instant(true); await sleep(50);
      const walk = async () => { for (let i = 0; i < 20 && q('.sg-sq.next'); i++){ q('.sg-sq.next').click(); await sleep(15); } };
      // the die itself rolls, and no friend on the board wears the child's own picture
      T.start(20, 'family', 'pick', '', {}); await sleep(30);      // the board with friends on it
      const me = q('.sg-piece.on-board.p0 img'), src = me && me.getAttribute('src');
      out.pokes = all('.sg-poke').length;
      out.piece = !!src; out.same = all('.sg-poke').filter(x => x.getAttribute('src') === src).length;
      T.start(20, 'family', 'one', '', {}); await sleep(30);
      T.force(3); q('.sg-die').click(); await sleep(30); out.rolled = S.state.phase;
      // つくる: a ⏩ to a Pokémon, with one die
      T.make({ size: 20, jump: [4], back: [], pokes: { 6: 'star' } }); await sleep(20);
      K.Sound.say = t => heard.push(t); heard.length = 0;
      T.start(20, 'family', 'one', '', { play: 'make' }); await sleep(40);
      T.roll(4); await sleep(40); await walk(); await sleep(200);
      out.heard = heard.join('|'); out.phase = S.state.phase; out.pos = S.state.players && S.state.players[0].pos;
      return out;
    });
    assert.equal(r.piece, true); assert.ok(r.pokes > 0, 'no friends on the board to compare'); assert.equal(r.same, 0); assert.notEqual(r.rolled, 'roll');
    assert.match(r.heard, /会えたね/, JSON.stringify(r));
    await page.context().close(); passed('すごろく: the die is a die, nobody is a double, and a jump reaches the Pokémon it was set for');
  };
  /* the next turn waits for the line being said, and is not played on another screen */
  const waits = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, S = K.Sugoroku, T = S._test, out = {}, q2 = [];
      S.open(); T.instant(false); T.start(20, 'family', 'one', '', {}); await sleep(100);
      K.Sound.afterSpeech = f => { q2.push(f); return () => {}; };
      T.roll(1); await sleep(1500); if (q('.sg-sq.next')) q('.sg-sq.next').click();
      for (let i = 0; i < 40 && !q2.length; i++) await sleep(100);
      const free = async () => { const fs = q2.splice(0); fs.forEach(f => f()); await sleep(50); };
      out.held = q2.length > 0; const turn = S.state.turn; await sleep(2600); out.still = S.state.turn === turn;
      for (let i = 0; i < 12 && S.state.turn === turn; i++){ await free(); await sleep(500); }
      out.moved = S.state.turn !== turn; return out;
    });
    assert.deepEqual(r, { held: true, still: true, moved: true });
    await page.context().close(); passed('すごろく waits for its own voice before the next turn');
  };

  /* 5. the records */
  const records = async () => {
    const page = await open();
    const r = await page.evaluate(async KEY => {
      const K = KazuApp, S = K.Store, out = {};
      for (let i = 0; i < 300; i++) S.addGrowthMark('fact:t' + i, 'fact', 't' + i);
      out.marks = S.growthMarks().length; out.first = S.hasGrowthMark('fact:t0');
      // the same sticker is the same Pokémon whichever lap is on show
      const one = K.PokemonStickers.reward('count:0', 1).name, two = K.PokemonStickers.reward('count:0', 2).name;
      out.lap = [K.PokemonStickers.owned('count:0').name === one, K.PokemonStickers.owned('lap2:count:0').name === two, one !== two];
      return out;
    }, KEY);
    assert.equal(r.marks, 300); assert.equal(r.first, true); assert.deepEqual(r.lap, [true, true, true]);
    // yesterday's practice, before today's first question
    const streak = await page.evaluate(() => {
      const S = KazuApp.Store, RealDate = Date; S.countToday(3);
      const later = RealDate.now() + 86400000;
      window.Date = class extends RealDate { constructor(...a){ if (a.length) super(...a); else super(later); } static now(){ return later; } };
      const n = S.streak(); window.Date = RealDate; return [S.streak(), n];
    });
    assert.deepEqual(streak, [1, 1]);
    // two windows: a name corrected in one is not put back by the other
    const ctx = page.context();
    await page.evaluate(() => { KazuApp.Store.setName('あ'); }); await page.waitForTimeout(300);
    const second = await load(ctx, false);
    await second.evaluate(() => { KazuApp.Store.setName('い'); }); await second.waitForTimeout(300);
    await page.evaluate(() => { KazuApp.Store.countToday(1); }); await page.waitForTimeout(400);
    const name = await page.evaluate(KEY => JSON.parse(localStorage.getItem(KEY)).name, KEY);
    assert.equal(name, 'い');
    const text = await page.evaluate(() => { KazuApp.Store.setVoice && 0; KazuApp.Store.addSticker('count:0'); return KazuApp.Store.exportText(); });
    assert.equal(JSON.parse(text).data ? JSON.parse(text).data.name : JSON.parse(text).name, 'い');
    // a new device joins a copy whose sounds were off
    const quiet = JSON.parse(text); (quiet.data || quiet).sfx = false;
    const fresh = await open();
    const sfx = await fresh.evaluate(([t, KEY]) => { const x = KazuApp.Store.importText(t, 'merge'); return [x.ok, KazuApp.Store.data.sfx]; }, [JSON.stringify(quiet), KEY]);
    assert.deepEqual(sfx, [true, false]);
    await fresh.context().close(); await ctx.close(); passed('records: old marks stay, the run of days, two windows, and a new device');
  };

  /* 6. the screens around the games */
  const screens = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async () => {
      const K = KazuApp, out = {};
      K.UI.show('home'); await sleep(80);
      const ring = () => getComputedStyle(document.activeElement).outlineStyle;
      out.ring = ring(); out.mascot = getComputedStyle(q('.mascot')).overflow;
      // the longest label of the book is whole
      const host = document.createElement('div'); host.className = 'book'; const s = document.createElement('div'); s.className = 'sticker';
      const p = document.createElement('div'); p.className = 'pokemon-sticker rarity-5'; const t = document.createElement('span'); t.className = 'pokemon-rarity'; t.textContent = 'とくべつな でんせつ';
      p.append(t); s.append(p); host.append(s); q('#home').append(host); out.label = t.scrollWidth - t.clientWidth; host.remove();
      return out;
    });
    await page.keyboard.press('Tab');
    const keys = await page.evaluate(() => document.documentElement.classList.contains('keys'));
    assert.equal(r.ring, 'none'); assert.equal(r.mascot, 'visible'); assert.ok(r.label <= 1, 'cut by ' + r.label); assert.equal(keys, true);
    await page.context().close(); passed(w + 'x' + h + ': no ring before a key is pressed, ears and labels whole');
  };

  try{
    const jobs = [doubleTap, hints, () => labs(false), () => labs(true), sugoroku, waits, records, () => screens(1180, 820), () => screens(768, 1024),
      ...[[1366, 1024], [1180, 820], [820, 1180], [768, 1024], [375, 812]].map(([w, h]) => () => boards(w, h))];
    const failed = [];
    for (let i = 0; i < jobs.length; i += 4)
      (await Promise.allSettled(jobs.slice(i, i + 4).map(f => f()))).forEach(x => { if (x.status === 'rejected') failed.push(x.reason); });
    failed.forEach(e => { const m = String(e.message || e); console.error(m);
      if (process.env.GITHUB_ACTIONS) console.log('::error::' + m.slice(0, 900).replace(/\r?\n/g, ' ')); });
    assert.equal(failed.length, 0, failed.length + ' checks failed');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
