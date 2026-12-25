#!/usr/bin/env node
'use strict';
/* The review of the evening of 2026-12-24 (a designer and an engineer): the findings again,
   against the built page, in an isolated browser profile. Never use a child's records.
   Usage: node tools/test-review-fixes-11.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures;
   REVIEW_DIST=file tries another build, to see that these checks fail on the old one) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.REVIEW_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const shots = process.env.REVIEW_SCREENSHOTS;
const passed = name => console.log('PASS ' + name);

/* A voice with a length (145ms a kana, as measured on a Mac), run `speed` times as fast:
   what is cut off, and what is said while the app is hidden, can be seen. */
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
  let hid = false;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hid });
  window.away = v => { hid = v; document.dispatchEvent(new Event('visibilitychange')); };
};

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
    if (o.voice) await ctx.addInitScript(VOICE, 8);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(voice => {
      const K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = !!voice; K.Sound.sfxOn = false; K.Session._test.intro(false);
      K.Store.reset(); K.Store.recordDiagnostic([], null);
      window.heard = [];
      if (voice){ K.Sound.voiceId = 'device:auto'; K.Store.setPref('voiceId', 'device:auto'); }
      else { K.Sound.say = t => heard.push(t); K.Sound.afterSpeech = f => { f(); return () => {}; }; }
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)];
      window.sleep = ms => new Promise(r => setTimeout(r, ms));
      window.until = async (f, n = 600) => { for (let i = 0; i < n; i++){ if (f()) return true; await sleep(120); } return false; };
      window.eye = () => all('#play button').find(b => /👀/.test(b.textContent)).click();
      window.find = async (id, l, ok) => { for (let i = 0; i < 800; i++){ K.Session.startLevel(K.Games.byId[id], l); if (ok()){ await sleep(80); return; } } throw new Error('never: ' + id + l); };
      window.prompt = () => q('#play .prompt .txt').textContent;
    }, o.voice);
    return page;
  };
  const snap = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, 'r11-' + name + '.png') }); };

  /* 1. the iPad put down during the praise: the next question waits, and is read */
  const lessonAway = async () => {
    const page = await open({ voice: true });
    const r = await page.evaluate(async () => {
      const T = KazuApp.Session._test, speaking = () => spoken.length && !spoken[spoken.length - 1].end;
      KazuApp.Session.startLevel(KazuApp.Games.byId.bond, 0);
      await sleep(1500); await until(() => !speaking());
      const i = T.idx, n0 = spoken.length;
      all('#play .choices button').find(b => b.textContent.trim() === String(T.answer)).click();
      await until(() => spoken.length > n0 && speaking());
      away(true); await sleep(6000);
      const hidden = T.idx, n = spoken.length;
      away(false); await sleep(4000);
      // the last question of a run is another matter: the record is kept at once
      T.forceCorrect(); let g = 0; while (T.idx < T.planLength - 1 && g++ < 60){ T.flushTimers(); T.forceCorrect(); await sleep(30); }
      return { moved: hidden - i, after: T.idx > i, said: spoken.length > n };
    });
    assert.deepEqual(r, { moved: 0, after: true, said: true });
    const last = await page.evaluate(async () => {
      const K = KazuApp, T = K.Session._test;
      K.Session.startLevel(K.Games.byId.bond, 0); await sleep(400);
      let g = 0; while (T.idx < T.planLength - 1 && g++ < 60){ const i = T.idx; T.forceCorrect(); await until(() => T.idx > i, 60); }
      T.forceCorrect(); away(true); await sleep(6000);
      const kept = K.Store.data.plays['bond:0'] || 0, n = spoken.length; away(false); await sleep(4000);
      return { kept, screen: K.UI.currentName(), said: spoken.length > n };
    });
    assert.deepEqual(last, { kept: 1, screen: 'result', said: true });
    await page.context().close(); passed('put down during the praise: the next question waits; the end of a run is kept');
  };

  /* 2. すごろく: the reasons are heard to the end, and nothing goes on while hidden */
  const sugoroku = async () => {
    const page = await open({ voice: true });
    const r = await page.evaluate(async () => {
      const G = KazuApp.Sugoroku, T = G._test, out = {};
      const end = async re => { let x; await until(() => { x = spoken.slice().reverse().find(s => re.test(s.text)); return x && x.end; }); return x ? x.end : 'never said'; };
      for (const g of ['add', 'sub', 'seq']) for (const l of [0, 1, 2]){ KazuApp.Store.data.stars[g + ':' + l] = 3; KazuApp.Store.data.plays[g + ':' + l] = 1; }
      G.open();
      T.start(50, 'kazu', 'pick', '', {}); await until(() => G.state && G.state.phase === 'roll' && G.state.turn === 0);
      spoken.length = 0; T.rollPair(6, 3); await until(() => G.state.phase === 'guess'); T.stepwise();
      out.bigger = await end(/^大きいサイコロの/);
      // かずぴょん's answer to advice is heard to the end; the iPad put down in the middle of it, nothing goes on
      for (const hide of [false, true]){
        T.instant(true); T.start(20, 'kazu', 'pick', '', { ask: true });
        T.clearPokes(); T.putPoke(6, ''); T.at(0, 0); T.at(1, 0); T.pair(6, 5); T.rollPair(1, 2); T.choose(0); T.go();
        for (let i = 0; i < 9 && G.state.phase === 'move' && G.state.turn === 0; i++) T.tap(G.state.players[0].pos + 1);
        if (G.state.phase !== 'advise') return { advice: 'not asked: ' + G.state.phase };
        T.instant(false); T.choose(1); await sleep(300); spoken.length = 0; T.advise();
        if (!hide){ out.advice = await end(/^えっ、.*まあ、いいか/); continue; }
        await until(() => spoken.length && /^えっ、/.test(spoken[spoken.length - 1].text)); await sleep(1500);
        const phase = G.state.phase, n = spoken.length; away(true); await sleep(6000);
        out.still = G.state.phase === phase && spoken.length === n; away(false); await sleep(4000); out.on = spoken.length > n;
      }
      return out;
    });
    assert.deepEqual(r, { bigger: 'done', advice: 'done', still: true, on: true });
    await page.context().close(); passed('すごろく: the bigger die is explained to the end');
  };

  /* 3. labs: an answer's line, cut by hiding, does not bring the next question */
  const labsAway = async () => {
    const page = await open({ voice: true });
    const r = await page.evaluate(async () => {
      const L = KazuApp.Labs;
      L._test.start('tonneru', 2); await sleep(600);
      const i = L.state.i; L._test.solve();
      const long = () => spoken.length && !spoken[spoken.length - 1].end && L.state.phase !== 'play';
      await until(long); await sleep(900);     // the shortest line is over in 2.4 s
      const speaking = long(); away(true); await sleep(5000);
      const hidden = L.state.i, n = spoken.length; away(false); await sleep(3500);
      return { speaking, moved: hidden - i, said: spoken.length > n };
    });
    assert.equal(r.moved, 0, JSON.stringify(r)); assert.equal(r.said, true);
    await page.context().close(); passed('labs: the next question waits for the child to be back');
  };

  /* 4. a game's own reason for a ✕ is on the screen, not only in the voice */
  const reasons = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const out = {}, fb = () => q('#play .feedback').textContent, key = n => all('#play .choices button').find(b => b.textContent.trim() === String(n));
      await find('bond', 1, () => /ちがう 2つの/.test(prompt()));
      const whole = Number(prompt().match(/\d+/)[0]); key(1).click(); await sleep(1500); key(whole - 1).click(); await sleep(50); out.same = fb(); out.sameSaid = heard[heard.length - 1];
      await find('ten', 2, () => /3つの/.test(prompt())); for (const n of [1, 2, 3]){ key(n).click(); await sleep(200); } out.three = fb();
      await find('ten', 2, () => /2まい/.test(prompt()));
      const c = all('#play .choices button'), v = c.map(b => Number(b.textContent)); let two = null;
      v.forEach((a, i) => v.forEach((b, j) => { if (i < j && a + b !== 10 && !two) two = [i, j]; }));
      c[two[0]].click(); await sleep(200); c[two[1]].click(); await sleep(50); out.pair = fb();
      await find('g1set', 0, () => all('#play .obj').some(o => o.dataset.hit !== '1')); all('#play .obj').find(o => o.dataset.hit !== '1').click(); await sleep(50); out.set = fb();
      await find('count', 2, () => /とって/.test(prompt())); all('#play .obj')[0].click(); await sleep(80);
      all('#play button').find(b => /できた/.test(b.textContent)).click(); await sleep(50); out.few = fb();
      return out;
    });
    assert.match(r.same, /おなじ わけかた/); assert.match(r.sameSaid, /同じ分け方/); assert.match(r.three, /あわせると 6だね/);
    assert.match(r.pair, /あわせて \d+に なったよ/); assert.match(r.set, /なかまじゃ ないね/); assert.match(r.few, /たりない/);
    await page.context().close(); passed('the reason for a ✕ is written as well as said');
  };

  /* 5. labs: the second mistake has words of its own */
  const secondHints = async () => {
    /* with a voice, and counting what reaches it: a line silenced by the next one before its
       first word used to pass as said */
    const page = await open({ voice: true });
    await page.evaluate(() => { const say = KazuApp.Sound.say; window.asked = []; KazuApp.Sound.say = (t, o) => { asked.push(t); say(t, o); }; });
    const want = { hakaru: [[0, 'tape'], [2, 'overlap'], [2, 'grid'], [2, 'pour'], [2, 'trap']], michi: [[0, 'where'], [2, 'short']], tonneru: [[1, 'back'], [2, 'chain']], wakeru: [[2, 'inverse']] };
    for (const id of Object.keys(want)) for (const [s, kind] of want[id]){
      let got = '';
      for (let t = 0; t < 40 && got !== kind; t++){
        await page.evaluate(([id, s]) => { KazuApp.Labs._test.instant(true); KazuApp.Labs._test.start(id, s); }, [id, s]);
        for (let j = 0; j < 5; j++){
          got = await page.evaluate(() => KazuApp.Labs._test.q ? KazuApp.Labs._test.q.kind : '');
          if (got === kind || !got) break;
          const i = await page.evaluate(() => { const i = KazuApp.Labs.state.i; KazuApp.Labs._test.solve(); return i; });
          for (let z = 0; z < 20 && await page.evaluate(() => KazuApp.Labs.state.i) === i; z++) await page.waitForTimeout(25);
        }
      }
      assert.equal(got, kind, 'never asked: ' + kind);
      const r = await page.evaluate(async () => {
        const T = KazuApp.Labs._test, out = []; T.instant(false); await sleep(1500);
        for (let n = 0; n < 2; n++){
          asked.length = spoken.length = 0; const m = KazuApp.Labs.state.misses, right = typeof T.q.right === 'function' ? T.q.right() : T.q.right;
          for (const b of all('#lab .lab-choice, #lab .lab-key').filter(b => !b.disabled && b.offsetWidth).reverse()){
            if (b.dataset.i != null && Number(b.dataset.i) === right) continue;
            b.click(); if (KazuApp.Labs.state.misses > m) break;
          }
          await sleep(6000); out.push([q('#lab .fbtx').textContent, spoken.length, asked.slice()]);
        }
        return out;
      });
      assert.doesNotMatch(r[1][0], /もういちど やって/, kind); assert.notEqual(r[1][0], r[0][0], kind); assert.ok(r[1][1] > 0, kind + ' is silent');
      for (const x of r) assert.equal(x[1], x[2].length, kind + ': a line was silenced before it began: ' + x[2].join(' / '));
    }
    await page.context().close(); passed('labs: the second hint says what to look at, in ten kinds of question');
  };

  /* 6. records and what is asked */
  const rest = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, S = K.Store, T = K.Session._test, out = {};
      // a ball opened, and nothing else, is a day played
      S.data.stars['numeral:0'] = 2; S.data.plays['numeral:0'] = 1; S.addPending('numeral:0'); S.data.pending['numeral:0'][0]--;
      const n = S.todayCount(); K.Session.startCheck('numeral:0');
      for (let g = 0; K.UI.currentName() !== 'result' && g < 40; g++){ if (!T.locked) T.forceCorrect(); T.flushTimers(); await sleep(20); }
      out.counted = S.todayCount() - n; out.asked = T.planLength;
      // no double of a piece on the board: れんしゅう brings the same Pokémon round again
      const keys = Array.from({ length: 60 }, (_, i) => { const d = new Date(2026, 11, 20 + i); return 'daily:' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })
        .concat(K.Games.list.slice(0, 10).flatMap(g => [0, 1, 2].map(l => g.id + ':' + l)));
      S.data.stickers = keys.slice(); S.setBuddy(keys[59]);
      const mine = K.PokemonStickers.owned(keys[59]).image, G = K.Sugoroku; G._test.instant(true); G.open();
      out.doubles = 0; out.twice = 0;
      for (const a of [[30, 'kazu', 'pick', '', {}], [20, 'kazu', 'card', '', {}], [50, 'kazu', 'pick', '', {}], [20, 'kazu', 'one', '', { play: 'river' }], [20, 'kazu', 'one', '', { play: 'chase' }]])
        for (let i = 0; i < 60; i++){
          G._test.start(...a);
          const src = all('.sg-board img').filter(x => !x.closest('.sg-piece')).map(x => x.getAttribute('src'));
          if (src.includes(mine)) out.doubles++;
          if (new Set(src).size !== src.length) out.twice++;
        }
      return out;
    });
    assert.ok(r.asked > 0); assert.equal(r.counted, r.asked, 'the ball questions are counted once');
    assert.equal(r.doubles, 0, 'a double of the piece'); assert.equal(r.twice, 0, 'two alike');
    // つかってみよう: not the same question twice running
    const same = await page.evaluate(async () => {
      const K = KazuApp, T = K.TransferAdventure; let n = 0, asked = 0;
      K.Games.list.forEach(g => g.levels.forEach((l, i) => K.Store.addSticker(g.id + ':' + i)));
      const press = t => { const b = all('#transfer button').find(b => b.textContent.includes(t)); if (b) b.click(); };
      for (let id = 0; id < 6; id++) for (let i = 0; i < 8; i++){
        T.open(); q('[data-mission="' + id + '"]').click();
        for (let s = 0, last = ''; s < 5; s++){
          const now = q('#transfer .transfer-prompt').textContent + (id > 3 ? '' : q('#transfer .transfer-items') ? q('#transfer .transfer-items').getAttribute('aria-label') : '');
          asked++; if (now === last) n++; last = now;
          for (let k = 0; k < 5 && !q('.transfer-next'); k++){ press('👀 ヒント'); press('いっしょに つくる'); press('たしかめる'); }
          q('.transfer-next').click();
        }
      }
      return { n, asked };
    });
    assert.deepEqual(same, { n: 0, asked: 240 });
    await page.context().close(); passed('the ball questions count, and no Pokémon on the board is a double');
  };

  /* 7. what is drawn */
  const boards = async (w, h, dark) => {
    const page = await open({ w, h, dark });
    const r = await page.evaluate(async () => {
      const K = KazuApp, out = { squashed: 0, columns: 0, odd: '', trail: '', prompt: 0, tent: 0 };
      for (let i = 0; i < 40; i++){
        K.Session.startLevel(K.Games.byId.shape, 0); eye(); await sleep(60);
        const b = q('#play .swatch').getBoundingClientRect(); if (b.height < b.width * .9) out.squashed++;
        out.small = Math.min(out.small || 99, parseFloat(getComputedStyle(q('#play .hintline')).fontSize));
        if (all('#play .shapebtn').some(x => x.getBoundingClientRect().height < 40)) out.squashed++;
      }
      for (const [g, l] of [['seq', 0], ['seq', 1], ['g1teen', 1]]){
        await find(g, l, () => all('#play .numline:not(.oneline) .nn').length === 10); await sleep(120);
        const c = all('#play .numline:not(.oneline) .nn').map(n => n.getBoundingClientRect());
        for (let i = 0; i < 5; i++) if (Math.abs(c[i].left + c[i].width / 2 - c[i + 5].left - c[i + 5].width / 2) > 2 || c[i + 5].top <= c[i].bottom - 1) out.columns++;
        if (c.some(b => b.left < 0 || b.right > innerWidth)) out.columns += 100;
      }
      out.prompt = parseFloat(getComputedStyle(q('#play .prompt .txt')).fontSize);
      await find('g1set', 2, () => all('#play .choice .glyph').length === 5); out.odd = getComputedStyle(q('#play .choice .glyph')).filter;
      const t = q('.trail-mon.shadow'); out.trail = t ? getComputedStyle(t).filter : '';
      await find('sort', 1, () => all('#play .tile .glyph').length > 3); out.tile = getComputedStyle(q('#play .tile .glyph')).filter;
      for (let i = 0; i < 150; i++){ K.Session.startLevel(K.Games.byId.shape, 1); if (/⛺/.test(prompt())) out.tent++; }
      return out;
    });
    await snap(page, 'sort-' + w + (dark ? 'd' : ''));
    const where = w + 'x' + h;
    assert.equal(r.squashed, 0, where + ' the example of the shape'); assert.equal(r.columns, 0, where + ' five to a row');
    assert.equal(r.tent, 0); if (w <= 600) assert.ok(r.prompt >= 18, where + ' ' + r.prompt);
    assert.ok(r.small >= 12, where + ' the words under the shapes ' + r.small);
    if (dark){ assert.match(r.odd, /drop-shadow/); assert.match(r.tile, /drop-shadow/); assert.match(r.trail, /invert\(1\)/); }
    await page.context().close(); passed(where + (dark ? ' dark' : '') + ': shapes, number rows, prompts and pictures');
  };

  /* 8. a 13-inch iPad upright: かずぴょん's words are whole; and the book's hint stays */
  const home = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async () => {
      const K = KazuApp, S = K.Store, out = {};
      K.Games.list.forEach(g => g.levels.forEach((lv, l) => { S.recordLevel(g.id, l, 3, 8, 8); S.addSticker(g.id + ':' + l); }));
      S.setBuddy(S.ownedStickerKeys().filter(k => S.canBeBuddy(k))[0]);
      K.Home.render(); K.UI.show('home'); await sleep(200);
      const line = q('#home .home-kazu-line'); line.textContent = 'きょうは たくさん がんばったね。しまで あそぼう';
      out.cut = line.scrollHeight - line.clientHeight;
      out.wide = Math.max(...all('#home .home-head > *').map(x => x.getBoundingClientRect().right)) - innerWidth;
      K.Sugoroku.open(); await sleep(100); const t = q('#sugoroku .topbar h2'); out.title = t.scrollWidth - t.clientWidth;
      const box = q('.sg-left').getBoundingClientRect(), note = q('.sg-left-note').getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(q('.sg-left-note'));
      out.note = Math.max(note.right, range.getBoundingClientRect().right) - box.right;
      return out;
    });
    await snap(page, 'sugoroku-' + w + 'x' + h);
    assert.ok(r.cut <= 1, 'cut by ' + r.cut); assert.ok(r.wide <= 0); assert.ok(r.title <= 1, 'title cut by ' + r.title); assert.ok(r.note <= 0, 'the note is out of its box by ' + r.note);
    await page.context().close(); passed(w + 'x' + h + ': the words at the top of home, and the title of すごろく, are whole');
  };
  const book = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async () => {
      const K = KazuApp, S = K.Store, R = K.TextbookReview;
      S.setPref('transferReached', true); S.setPref('secondRoundReached', true); R.rewardKeys().forEach(k => S.addSticker(k)); R.open(5); await sleep(200);
      const press = t => all('#review button').find(b => b.offsetWidth && b.textContent.includes(t)).click();
      for (let i = 0; i < 3; i++){
        const c = all('.review-object-choice');
        c[(R.inspect().q.answer + 2) % c.length].click(); await sleep(60); press('たしかめる'); await sleep(120);
      }
      const p = q('.review-hint p'), a = q('.review-foot .review-actions').getBoundingClientRect(), b = q('.review-order-items').getBoundingClientRect(), f = q('.review-foot').getBoundingClientRect();
      return { shown: !!p && p.offsetHeight > 0 && /たしかめて/.test(p.textContent), inside: a.bottom <= innerHeight + 1 && b.bottom <= f.top + 1 };
    });
    await snap(page, 'book-' + w + 'x' + h);
    assert.deepEqual(r, { shown: true, inside: true });
    await page.context().close(); passed(w + 'x' + h + ': the hint of「うえから なんばんめ」stays after another mistake');
  };

  try{
    const jobs = [lessonAway, sugoroku, labsAway, reasons, secondHints, rest,
      ...[[1180, 820, true], [820, 1180], [1024, 1366], [744, 1133, true], [507, 1180], [375, 820]].map(a => () => boards(...a)),
      ...[[1024, 1366], [1032, 1376], [1024, 768], [1180, 820]].map(a => () => home(...a)),
      ...[[1180, 820], [1024, 768], [820, 1180]].map(a => () => book(...a))];
    const failed = [];
    for (let i = 0; i < jobs.length; i += 4)
      (await Promise.allSettled(jobs.slice(i, i + 4).map(f => f()))).forEach(x => { if (x.status === 'rejected') failed.push(x.reason); });
    failed.forEach(e => { const m = String(e.message || e); console.error(m);
      if (process.env.GITHUB_ACTIONS) console.log('::error::' + m.slice(0, 900).replace(/\r?\n/g, ' ')); });
    assert.equal(failed.length, 0, failed.length + ' checks failed');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
