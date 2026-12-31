#!/usr/bin/env node
'use strict';
/* The review of 2026-12-25 (a designer and an engineer): the findings again, against the
   built page, in an isolated browser profile. Never use a child's records.
   Usage: node tools/test-review-fixes-13.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures;
   REVIEW_DIST=file tries another build, to see that these checks fail on the old one;
   REVIEW_ONLY=name runs one of them) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.REVIEW_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const swFile = process.env.REVIEW_DIST ? path.join(path.dirname(process.env.REVIEW_DIST), 'sw.js') : path.resolve(__dirname, '../dist/sw.js');
const shots = process.env.REVIEW_SCREENSHOTS;
const passed = name => console.log('PASS ' + name);

/* a voice with a length (145ms a kana), `speed` times as fast; `spoken` has what reached it */
const VOICE = speed => {
  const st = window.setTimeout.bind(window), now = performance.now.bind(performance);
  window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / speed, ...a);
  performance.now = () => now() * speed;
  window.spoken = []; let cur = null;
  window.SpeechSynthesisUtterance = class { constructor(t){ this.text = t; this.rate = 1; } };
  const ms = u => (u.text.replace(/[、。！？「」\s]/g, '').length * 145 + (u.text.match(/[、。！？]/g) || []).length * 180 + 150) / (u.rate || 1);
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => [{ name: 'Kyoko', lang: 'ja-JP', voiceURI: 'k', localService: true }],
    speak(u){ if (!u.text.trim()) return; const rec = { text: u.text, end: '' }, me = { u, rec }; spoken.push(rec); cur = me;
      me.id = st(() => { if (cur === me) cur = null; rec.end = 'done'; if (u.onend) u.onend(); }, ms(u) / speed); },
    cancel(){ if (!cur) return; const me = cur; cur = null; clearTimeout(me.id); me.rec.end = 'cut'; if (me.u.onerror) me.u.onerror(); },
    addEventListener(){}, removeEventListener(){}, pause(){}, resume(){} } });
};
const DAY = at => { const D = Date, o = new D(at).getTime() - D.now();
  window.Date = class extends D { constructor(...x){ if (x.length) super(...x); else super(D.now() + o + (window.later || 0)); } static now(){ return D.now() + o + (window.later || 0); } }; };

(async () => {
  const server = http.createServer((req, res) => {
    if (!/^\/(index\.html)?$/.test(req.url)){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const open = async (o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: o.w || 1180, height: o.h || 820 }, hasTouch: true,
      reducedMotion: 'reduce', colorScheme: o.dark ? 'dark' : 'light', serviceWorkers: 'block' });
    await ctx.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
    if (o.voice) await ctx.addInitScript(VOICE, 6);
    if (o.date) await ctx.addInitScript(DAY, o.date);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(({ voice, first }) => {
      const K = window.K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = !!voice; K.Sound.sfxOn = false;
      if (!first){ K.Session._test.intro(false); K.Store.reset(); K.Store.recordDiagnostic([], null); }
      window.heard = [];
      if (voice){ K.Sound.voiceId = 'device:auto'; K.Store.setPref('voiceId', 'device:auto'); }
      else { K.Sound.say = t => heard.push(t); K.Sound.afterSpeech = f => { f(); return () => {}; }; }
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)];
      window.sleep = ms => new Promise(r => setTimeout(r, ms));
      window.until = async (f, n = 600) => { for (let i = 0; i < n; i++){ if (f()) return true; await sleep(120); } return false; };
      window.find = async (id, l, ok) => { for (let i = 0; i < 800; i++){ K.Session.startLevel(K.Games.byId[id], l); if (!ok || ok()){ await sleep(80); return; } } throw new Error('never: ' + id + l); };
      window.strip = () => { const x = q('#lab .fbtx'); return x && x.offsetParent ? x.textContent : ''; };
      window.lab = (id, s) => { const T = K.Labs._test; T.instant(false); T.start(id, s); return T; };
      window.press = re => all('button').find(b => b.offsetParent && re.test(b.textContent)).click();
      window.lines = x => { const g = document.createRange(); g.selectNodeContents(x); return new Set([...g.getClientRects()].map(b => Math.round(b.top))).size; };
      window.unlock = () => { K.Games.list.forEach(g => [0, 1, 2].forEach(i => { const k = g.id + ':' + i; K.Store.data.stars[k] = 3; K.Store.data.plays[k] = 1; K.Store.addSticker(k); }));
        K.Store.data.sugorokuPlays = [K.Store.dayNumber(), 50]; };
    }, { voice: o.voice, first: o.first });
    return page;
  };
  const snap = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, 'r13-' + name + '.png') }); };
  const centre = (page, sel) => page.evaluate(s => { const r = q(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);

  /* まちがい さがし: the two numbers to compare are on the screen and said */
  const spot = async (w, h, dark) => {
    const page = await open({ w, h, dark });
    const r = await page.evaluate(async () => {
      unlock(); const T = K.Session._test;
      for (let i = 0; i < 900; i++){ K.Session.startSpot(); if (/numcmp/.test(T.item) && T.spot) break; }
      await sleep(150);
      const n = T.item.match(/numcmp:(\d+)_(\d+)/).slice(1), at = all('#play .spot-nums .spot-value').map(x => { const b = x.getBoundingClientRect(); return { t: x.textContent, ok: b.top >= 0 && b.bottom <= innerHeight && b.width > 10 }; });
      return { n, at, said: heard.join(' ') };
    });
    await snap(page, 'spot-' + w);
    assert.deepEqual(r.at.map(x => x.t).sort(), r.n.slice().sort(), 'the numbers are not on the board'); assert.ok(r.at.every(x => x.ok));
    assert.match(r.said, /と、.*。数が(大きい|小さい)のは/);
    await page.context().close(); passed('まちがい さがし: both numbers are seen and heard, ' + w);
  };

  /* しまの おしごと: every quick press puts one in; apples are ある */
  const job = async () => {
    const page = await open();
    await page.evaluate(() => { unlock(); for (let i = 0; i < 200; i++){ const j = K.Store.startIslandJob('snack', true); if (j.size - j.start >= 5 && !j.placed) break; } K.IslandJobs.open('snack'); });
    await page.waitForTimeout(500); // the tap that opened a screen is let go for a moment
    const at = await centre(page, '.job-actions .btn');
    for (let i = 0; i < 4; i++){ await page.touchscreen.tap(...at); await page.waitForTimeout(150); }
    const r = await page.evaluate(() => ({ placed: K.Store.islandJob('snack').placed, said: heard[0] }));
    assert.equal(r.placed, 4); assert.match(r.said, /あるよ/); assert.doesNotMatch(r.said, /こ、?いるよ/);
    await page.context().close(); passed('しまの おしごと: four quick presses put in four, and apples are ある');
  };

  /* turning the iPad does not push the things onto each other, and turning back undoes it */
  const turn = async () => {
    const page = await open({ w: 1133, h: 744 }); let close = 0, back = 0;
    const gap = () => page.evaluate(() => { const b = all('#play .objfield .obj').map(x => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; });
      let m = 9; b.forEach((p, i) => { for (let j = 0; j < i; j++) m = Math.min(m, Math.hypot(p[0] - b[j][0], p[1] - b[j][1]) / p[2]); }); return m; });
    for (let i = 0; i < 24; i++){
      await page.setViewportSize({ width: 1133, height: 744 });
      await page.evaluate(() => find('count', 2, () => all('#play .objfield .obj').length > 9)); await page.waitForTimeout(80);
      await page.setViewportSize({ width: 744, height: 1133 }); await page.waitForTimeout(200); if (await gap() < .5) close++;
      if (i === 0) await snap(page, 'turn');
      await page.setViewportSize({ width: 1133, height: 744 }); await page.waitForTimeout(200); if (await gap() < .5) back++;
    }
    assert.deepEqual([close, back], [0, 0], 'things on top of each other after a turn');
    // the new width first and the height a moment later: they are placed for the board as it ends up
    let least = 9;
    for (let i = 0; i < 16; i++){
      await page.setViewportSize({ width: 1133, height: 744 });
      await page.evaluate(() => find('count', 2, () => all('#play .objfield .obj').length > 9)); await page.waitForTimeout(80);
      await page.setViewportSize({ width: 744, height: 1133 }); await page.waitForTimeout(40);
      await page.setViewportSize({ width: 744, height: 560 }); await page.waitForTimeout(300); least = Math.min(least, await gap());
    }
    assert.ok(least > .58, 'pressed together after a turn in two steps: ' + least.toFixed(2));
    await page.setViewportSize({ width: 1133, height: 744 });
    // their size is settled at once: drawn smaller, they are not measured again and made larger
    const loops = await page.evaluate(async () => { let n = 0; addEventListener('error', e => { if (/ResizeObserver/.test(e.message)) n++; });
      const frame = () => new Promise(r => requestAnimationFrame(r));
      for (let i = 0; i < 150; i++){ K.Session.startLevel(K.Games.byId.count, i % 3); await frame(); await frame(); await frame(); } return n; });
    assert.equal(loops, 0, 'the board was measured over and over ' + loops);
    await page.context().close(); passed('かぞえよう: turned and turned back, nothing lies on another');
  };

  /* つかってみよう: the scroll stays, and the second mistake says what was wrong and the hint */
  const transfer = async () => {
    const page = await open({ w: 1133, h: 600 });
    const r = await page.evaluate(async () => {
      unlock(); K.TransferAdventure.open(); q('[data-mission="2"]').click(); press(/ヒント/); await sleep(60);
      const b = q('.transfer-body'); b.scrollTop = 9999; const before = b.scrollTop; q('.transfer-piece').click(); const after = b.scrollTop, most = b.scrollHeight - b.clientHeight;
      K.TransferAdventure.open(); q('[data-mission="0"]').click(); await sleep(60);
      const less = getComputedStyle(q('.transfer-controls .btn')).opacity, more = getComputedStyle(all('.transfer-controls .btn')[1]).opacity;
      q('.transfer-check').click(); heard.length = 0; q('.transfer-check').click();
      return { before, after, most, less, more, fb: q('.transfer-feedback').textContent, said: heard };
    });
    assert.ok(r.before > 20); assert.ok(Math.abs(Math.min(r.before, r.most) - r.after) < 12, r.before + ' → ' + r.after);
    assert.match(r.fb, /いまは .*はじめの/); assert.equal(r.said.length, 1); assert.match(r.said[0], /いまは.*はじめの/);
    assert.ok(Number(r.less) < .6 && Number(r.more) === 1);
    await page.context().close(); passed('つかってみよう: a tap keeps the place, two mistakes keep the reason, and −１ at 0 looks it');
  };

  /* the labs: poured together, a full plate, fourteen cards, a piece lifted */
  const labs = async () => {
    const page = await open({ voice: true });
    const r = await page.evaluate(async () => {
      const out = {}; let T = lab('hakaru', 2);
      for (let g = 0; g < 40 && !(T.q.kind === 'pour' && all('.hk-pourbtn').length); g++){ const i = K.Labs.state.i; T.solve(); await until(() => K.Labs.state.i > i); }
      out.kind = T.q.kind; await sleep(9000);
      let n = spoken.length; all('.hk-pourbtn').forEach(b => b.click()); out.pale = getComputedStyle(q('.hk-pourbtn')).opacity;
      await until(() => spoken.slice(n).some(x => x.end)); await sleep(6000); out.pour = spoken.slice(n).map(x => x.text + '[' + x.end + ']');
      for (let g = 0; g < 40 && !/いっぱい/.test(out.full || ''); g++){ lab('wakeru', g % 3); await sleep(60); for (let i = 0; i < 12 && !strip(); i++) q('.wk-plate').click(); out.full = strip(); } out.room = all('.wk-plate')[1] && (all('.wk-plate')[1].click(), strip());
      T = lab('michi', 1); await sleep(300); for (let i = 0; i < 15; i++) q('.mc-dir').click(); out.cards = strip(); q('.mc-del').click(); out.del = strip();
      T = lab('iroita', 2); await sleep(300); out.put = T.q.kind;
      return out;
    });
    assert.equal(r.kind, 'pour'); assert.equal(r.pour.length, 1, r.pour.join(' ')); assert.match(r.pour[0], /青は.*緑は.*\[done\]/); assert.ok(Number(r.pale) < .6);
    passed('はかる: both poured at once, both numbers are heard to the end');
    assert.match(r.full, /いっぱい/); assert.equal(r.room, ''); assert.match(r.cards, /14まいまで/); assert.equal(r.del, '');
    passed('わける・すすめ: why nothing more goes in is written, and goes when it is put right');
    const spotAt = sel => page.evaluate(sel => { const e = q(sel), r = e.getBoundingClientRect(); for (let y = r.top + 5; y < r.bottom; y += 7) for (let x = r.left + 5; x < r.right; x += 7) if (document.elementFromPoint(x, y) === e) return [x, y]; }, sel);
    await page.touchscreen.tap(...await spotAt('.ir-bg')); const told = await page.evaluate(() => strip()); await page.waitForTimeout(500);
    await page.touchscreen.tap(...await spotAt('.ir-piece')); const then = await page.evaluate(() => strip());
    assert.match(told, /とれるよ/); assert.equal(then, '');
    await page.context().close(); passed('いろいた: the note goes once it has been followed');
  };

  /* lessons: hints that hold however the iPad is held, and after the red mark is gone */
  const lessons = async () => {
    const page = await open({ w: 820, h: 1180 });
    const r = await page.evaluate(async () => {
      const out = { teen: [], sign: [] }, T = K.Session._test;
      const eyes = () => all('#play .prompt button').find(x => /👀/.test(x.textContent)).click();
      for (const l of [0, 1]){ await find('g1teen', l, () => q('#play .objfield, #play .frameset') && all('#play .frameset .tenframe').length === 2); heard.length = 0; eyes(); await sleep(300); out.teen.push(q('#play .fbtx').textContent + heard.join('')); }
      for (const op of ['＋', '−']){
        await find('g1shiki', 0, () => T.item.includes(op === '＋' ? 'shiki+:' : 'shiki-:')); await until(() => all('#play .choices .choice').length === 3);
        const a = T.item.match(/(\d+)_/)[1], bad = all('#play .choices .choice').find(x => x.textContent.trim() !== T.answer && x.textContent.trim().startsWith(a + op));
        bad.click(); await sleep(900); eyes(); await sleep(200); out.sign.push(q('#play .fbtx').textContent);
      }
      // the book: what was taken stays faint when it is right
      const B = K.TextbookReview; K.Store.setPref('secondRoundReached', true); B.lessons.forEach(l => K.Store.addSticker(l.key));
      B.open(B.lessons.find(l => l.type === 'take').id); await sleep(60); const x = B.inspect().q; press(/ヒント/);
      all('#review .review-number').find(b => b.textContent.trim() === String(x.a - x.b)).click(); press(/たしかめる/); await sleep(100);
      out.gone = [B.inspect().q.done, q('.review-tray').querySelectorAll('.gone').length, x.b];
      // もんだいを だそう: nine are out
      K.Teacher.open(); await sleep(60); press(/ふえる/); press(/はじめ|つくる/); await sleep(60); for (let i = 0; i < 12; i++) q('.tc-more').click(); out.nine = q('.tc-guide').textContent;
      return out;
    });
    r.teen.forEach(t => assert.doesNotMatch(t, /ひだり|みぎ|左|右/)); passed('20までの かず: the hint does not say left and right');
    r.sign.forEach(t => assert.match(t, /はじめは いくつ/)); passed('しきに かこう: with the sign right, 👀 talks about the numbers');
    assert.ok(r.gone[0]); assert.equal(r.gone[1], r.gone[2]); passed('the book: the bears taken away stay faint when it is right');
    assert.match(r.nine, /のこして/); passed('もんだいを だそう: at nine, why is the real reason');
    await page.context().close();
  };

  /* the very first screen speaks */
  const first = async () => {
    const page = await open({ voice: true, first: true });
    const said = await page.evaluate(async () => { K.Orientation.open(); await sleep(3000); return spoken.map(x => x.text).join(''); });
    const dots = await page.evaluate(() => all('#orientation .stepdots span').map(x => getComputedStyle(x).backgroundColor));
    assert.ok(dots.length > 1 && dots.every(c => c !== 'rgba(0, 0, 0, 0)'), 'the pages to come have no dot');
    assert.ok(said.length > 5, 'nothing was said'); await page.context().close(); passed('あそびかた: the first page is read out');
  };

  /* screens open at the top, and on today's count */
  const again = async () => {
    const page = await open({ w: 1024, h: 768, date: '2026-12-28T10:00:00' });
    const r = await page.evaluate(async () => {
      unlock(); const out = {};
      const twice = async (name, go, sel) => { await go(); await sleep(80); q(sel).scrollTop = 9999; const a = q(sel).scrollTop; K.UI.show('home'); await go(); await sleep(80); out[name] = [a, q(sel).scrollTop]; };
      await twice('transfer', () => K.TransferAdventure.open(), '.transfer-body'); await twice('seasons', () => K.Seasons.openList('home'), '.ss-list');
      await twice('result', async () => { K.UI.show('result'); const i = q('#result .inner'); if (!q('#tall')){ const d = document.createElement('div'); d.id = 'tall'; d.style.cssText = 'flex:0 0 2000px'; i.prepend(d); } }, '#result .inner');
      K.Store.data.sugorokuPlays = [K.Store.dayNumber(), 0]; K.Sugoroku.open(); const left = () => q('#sugoroku .topbar').textContent; out.night = left();
      window.later = 864e5; document.dispatchEvent(new Event('visibilitychange')); out.morning = left();
      return out;
    });
    for (const k of ['transfer', 'seasons', 'result']){ assert.ok(r[k][0] > 20, k); assert.equal(r[k][1], 0, k + ' opened in the middle'); }
    passed('a screen read to the end opens at its top the next time');
    assert.match(r.night, /あと\s*0/); assert.match(r.morning, /あと\s*3/); await page.context().close(); passed('すごろく: the count is today\'s when the iPad wakes');
  };

  /* words that were broken or cut, in the sizes where they were */
  const words = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async () => {
      unlock(); K.Home.render(); K.UI.show('home'); await sleep(150);
      const out = { names: all('#home .strip .pokemon-name').filter(x => x.offsetParent && lines(x) > 1).map(x => x.textContent), n: all('#home .strip .pokemon-name').length };
      const a = all('#home .strip .pokemon-sticker').filter(x => x.offsetParent).map(x => x.getBoundingClientRect());
      out.over = all('#home .strip .pokemon-name').filter(x => x.offsetParent && x.getBoundingClientRect().width > x.parentElement.getBoundingClientRect().width + 1).length; out.cards = a.length;
      out.font = getComputedStyle(q('.daily')).fontFamily === getComputedStyle(document.body).fontFamily;
      const T = K.Sugoroku._test; K.Sugoroku.open(); T.start(20, 'kazu', 'twin', '', { play: 'goal', way: '', ask: false, watch: false }); await sleep(200); T.rollPair(3, 4);
      await until(() => all('.sg-go').some(b => b.offsetParent), 60); const go = all('.sg-go').find(b => b.offsetParent); out.go = lines(go); out.goIn = go.getBoundingClientRect().right <= innerWidth + 1;
      return out;
    });
    await snap(page, 'twin-' + w);
    assert.ok(r.n > 5); assert.deepEqual(r.names, []); assert.equal(r.over, 0); assert.ok(r.font); assert.equal(r.go, 1); assert.ok(r.goIn);
    await page.context().close(); passed('names, buttons and letters are whole, ' + w);
  };
  const title = async () => {
    const page = await open({ w: 1024, h: 1366 });
    const cut = await page.evaluate(async () => { const out = []; for (const id of ['g1pair', 'bond', 'g1teen']) for (const l of [0, 1, 2]){ await find(id, l); const t = all('#play .topbar *').filter(x => getComputedStyle(x).textOverflow === 'ellipsis' && x.scrollWidth > x.clientWidth + 1); if (t.length) out.push(id + l); }
      await find('g1teen', 2, () => all('.choices.pad .padkey').length === 11); const top = all('.choices.pad .padkey').map(x => Math.round(x.getBoundingClientRect().top)); if (top.filter(y => y === top[10]).length === 1) out.push('one key alone'); return out; });
    await snap(page, 'title'); assert.deepEqual(cut, []); await page.context().close(); passed('the title of a level is whole on a 13-inch iPad held upright');
  };

  /* the New Year's end screen with the graph has its buttons on the screen */
  const newYear = async (w, h) => {
    const page = await open({ w, h, date: '2027-01-02T10:00:00' });
    const over = await page.evaluate(async () => {
      unlock(); K.Sugoroku.open(); const T = K.Sugoroku._test; T.instant(true); T.start(20, 'kazu', 'one', '', { way: '', tally: true });
            for (let g = 0; g < 400 && q('#sugoroku .sg-end').hidden; g++){ const s = K.Sugoroku.state;
        if (s && !s.players[s.turn].auto){ if (s.phase === 'roll') T.roll(5); else if (s.phase === 'move') T.tap(s.players[0].pos + 1); } await sleep(25); }
      const face = [...q('#sugoroku .sg-end').querySelectorAll('.sg-tstack')].map(x => x.querySelectorAll('.sg-tblock').length); T.tallyFace(face.indexOf(Math.max(...face)) + 1); await sleep(200);
      const e = q('#sugoroku .sg-end'); return { ny: !!q('.sg-end-ny'), graph: face.length, over: e.scrollHeight - e.clientHeight };
    });
    await snap(page, 'newyear-' + w);
    assert.ok(over.ny); assert.equal(over.graph, 6); assert.ok(over.over <= 2, w + ': ' + over.over + 'px below the screen');
    await page.context().close(); passed('お正月: the buttons are on the screen with the graph, ' + w);
  };

  /* dark mode, and the printed board */
  const looks = async () => {
    const page = await open({ dark: true });
    const r = await page.evaluate(async () => {
      const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const b = document.createElement('button'); b.className = 'btn btn-accent wrong'; b.textContent = 'できた！'; q('#title').append(b); await sleep(300);
      const c = getComputedStyle(b), x = [lum(c.color), lum(c.backgroundColor)].sort((p, n) => n - p); const contrast = (x[0] + .05) / (x[1] + .05); b.remove();
      const s = document.createElement('div'); s.className = 'sticker adventure'; q('#title').append(s); const ring = getComputedStyle(s).boxShadow; s.remove();
      return { contrast, ring };
    });
    assert.ok(r.contrast > 4.5, 'contrast ' + r.contrast); assert.notEqual(r.ring, 'none'); passed('dark: the letters of a wrong「できた！」can be read');
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.evaluate(() => { document.body.classList.add('sg-printing'); return getComputedStyle(document.body, '::before').display; }), 'none');
    await page.context().close(); passed('the printed board has no paper tooth over its letters');
  };

  /* seasons, by their words */
  const seasons = async () => {
    const page = await open({ date: '2027-08-01T10:00:00' });
    const r = await page.evaluate(async () => { const S = K.Seasons; S._test.instant(true); let fish = ''; for (let g = 0; g < 60 && !fish; g++){ S.start('natsu', 'home'); for (let i = 0; i < 6 && !S.state.done; i++){ if (/きんぎょを/.test(q('#season').textContent) && q('.ss-done')){ q('.ss-bean').click(); q('.ss-done').click(); fish = heard.join(' '); break; } S._test.answer(); await sleep(15); } } return fish; });
    assert.match(r, /今、いっぴき/); assert.doesNotMatch(html.toString(), /'🍡', '🍑', '🎵'/);
    assert.match(html.toString(), /'こ。あと ' \+ b \+ 'こ やいたよ/); assert.match(html.toString(), /'こ。あと ' \+ b \+ 'こ のせたよ/);
    await page.context().close(); passed('なつまつり: goldfish are counted in ひき');
  };

  /* records that were tampered with, and a year of stickers */
  const records = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      unlock(); const text = K.Store.exportText(), out = {};
      const read = f => { const o = JSON.parse(text), d = o.data || o; f(d); return K.Store.importText(JSON.stringify(o), 'replace').ok; };
      read(d => { d.pending = Object.assign({}, d.pending, { 'constructor:0': [1, 0, 0] }); }); try { K.Home.render(); out.home = 'ok'; } catch (e) { out.home = e.message; }
      out.far = read(d => { d.createdAt = 1e300; }); read(() => {});
      K.StickerWorld.open(); await sleep(60); const one = all('.world-palette-sticker')[0], two = all('.world-palette-sticker')[1]; one.click(); two.click();
      out.kept = one.isConnected && two.isConnected; out.on = all('.world-palette-sticker.selected').map(x => x === two && x.getAttribute('aria-pressed'));
      const n = all('.world-palette-sticker').length; K.Store.addSticker('adventure:' + K.Store.dayNumber()); K.StickerWorld.open(); out.more = all('.world-palette-sticker').length - n;
      return out;
    });
    assert.equal(r.home, 'ok'); assert.equal(r.far, false); passed('a tampered record does not shut the home screen');
    assert.ok(r.kept); assert.deepEqual(r.on, ['true']); assert.equal(r.more, 1); await page.context().close(); passed('the island: touching one sticker does not draw them all again');
  };

  /* an update keeps the letters for the next launch with no network */
  const worker = async () => {
    const stores = new Map(), on = {};
    const cache = name => { if (!stores.has(name)) stores.set(name, new Map()); const m = stores.get(name), k = r => typeof r === 'string' ? r : r.url;
      return { keys: async () => [...m.keys()].map(url => ({ url })), match: async r => m.get(k(r)), put: async (r, v) => { m.set(k(r), v); } }; };
    const ctx = { self: { addEventListener: (t, f) => { on[t] = f; }, clients: { claim: async () => {} }, skipWaiting(){} }, URL, Promise,
      caches: { open: async n => cache(n), keys: async () => [...stores.keys()], delete: async n => stores.delete(n) } };
    const old = cache('kazu-no-bouken-old'); await old.put('https://fonts.gstatic.com/s/a.woff2', 'font'); await old.put('https://fonts.googleapis.com/css2?x', 'css'); await old.put('http://x/index.html', 'old page');
    vm.runInNewContext(fs.readFileSync(swFile, 'utf8'), ctx);
    let done; on.activate({ waitUntil: p => { done = p; } }); await done;
    assert.ok(!stores.has('kazu-no-bouken-old')); const left = [...stores.values()].flatMap(m => [...m.keys()]);
    assert.deepEqual(left.sort(), ['https://fonts.googleapis.com/css2?x', 'https://fonts.gstatic.com/s/a.woff2']);
    passed('an update keeps the letters and nothing else of the old cache');
  };

  try {
    const jobs = [turn, labs, lessons, again, transfer, records, job, first, title, looks, seasons, worker,
      ...[[1180, 820], [820, 1180, true], [507, 1024]].map(a => function spotAt(){ return spot(...a); }),
      ...[[1180, 820], [820, 1180], [768, 1024]].map(a => function wordsAt(){ return words(...a); }),
      ...[[1180, 820], [1024, 768], [1133, 744]].map(a => function newYearAt(){ return newYear(...a); })];
    const only = process.env.REVIEW_ONLY, failed = [];
    const run = only ? jobs.filter(f => f.name.includes(only)) : jobs;
    for (let i = 0; i < run.length; i += 4)
      (await Promise.allSettled(run.slice(i, i + 4).map(f => f()))).forEach((x, j) => { if (x.status === 'rejected') failed.push([run[i + j].name, x.reason]); });
    failed.forEach(([n, e]) => { const m = n + ': ' + String(e.message || e); console.error('FAIL ' + m.slice(0, 600));
      if (process.env.GITHUB_ACTIONS) console.log('::error::' + m.slice(0, 900).replace(/\r?\n/g, ' ')); });
    assert.equal(failed.length, 0, failed.length + ' checks failed');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
