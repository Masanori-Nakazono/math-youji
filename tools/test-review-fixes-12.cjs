#!/usr/bin/env node
'use strict';
/* The second review of the night of 2026-12-24 (a designer and an engineer): the findings
   again, against the built page, in an isolated browser profile. Never use a child's records.
   Usage: node tools/test-review-fixes-12.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures;
   REVIEW_DIST=file tries another build, to see that these checks fail on the old one) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.REVIEW_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const shots = process.env.REVIEW_SCREENSHOTS;
const passed = name => console.log('PASS ' + name);

/* A voice with a length (145ms a kana, as measured on a Mac), run `speed` times as fast.
   Only what really reaches the voice is in `spoken`: a line silenced before its first word
   is not there, and one cut off has end 'cut'. */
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
      window.find = async (id, l, ok) => { for (let i = 0; i < 800; i++){ K.Session.startLevel(K.Games.byId[id], l); if (ok()){ await sleep(80); return; } } throw new Error('never: ' + id + l); };
      window.prompt = () => q('#play .prompt .txt').textContent;
      window.strip = () => { const x = q('#lab .fbtx'); return x && x.offsetParent ? x.textContent : ''; };
      window.lab = (id, s, i) => { const T = K.Labs._test; T.instant(false); T.start(id, s); return T; };
    }, o.voice);
    return page;
  };
  const snap = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, 'r12-' + name + '.png') }); };

  /* 1. every dot of「ちがう 2つの やりかた」is still on the screen once the hint has widened the row */
  const ways = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async () => {
      await find('bond', 1, () => /^bond:ways:[89]/.test(KazuApp.Session._test.item));
      const tap = v => all('#play .choices .choice').find(b => b.textContent === v).click();
      const over = () => { const f = q('#play .playfield').getBoundingClientRect();
        const d = all('.ways-dots .wdot').map(x => x.getBoundingClientRect());
        return Math.max(f.left - d[0].left, d[d.length - 1].right - f.right); };
      tap('1'); await sleep(700); tap('1'); await sleep(700); tap('1'); await sleep(900);
      return { cut: !!q('.ways-dots.cut'), over: over() };
    });
    await snap(page, 'ways-' + w);
    assert.ok(r.cut, 'the hint did not open the gaps'); assert.ok(r.over <= 4, w + ': ' + r.over + 'px of a dot is off the board');
    await page.context().close(); passed('the dots to share out stay on the screen with the hint, ' + w);
  };

  /* 2. 3. 6. the lessons */
  const lessons = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const out = {}, S = KazuApp.Session, T = S._test;
      // both rows alike: the question does not say that something is left over
      await find('g1pair', 0, () => { const n = s => all('.pairrow')[s].children.length; return n(0) === n(1); });
      const [a, b] = all('.pairrow').map(x => [...x.children]);
      for (let i = 0; i < a.length; i++){ a[i].click(); b[i].click(); }
      await until(() => /おおい/.test(prompt())); out.pair = prompt();
      const wrong = () => all('#play .choices .choice').find(x => x.textContent.trim() !== String(T.answer));
      wrong().click(); await sleep(500); wrong().click(); await sleep(500);
      out.pairHint = q('#play .fbtx').textContent;
      // the story stays with the question, 🔊 tells it again, and the hint knows sign from number
      out.shiki = [];
      for (const op of ['−', '＋']) for (const number of [true, false]){
        await find('g1shiki', 0, () => String(KazuApp.Session._test.item).includes(op === '＋' ? 'shiki+:' : 'shiki-:'));
        await until(() => all('#play .choices .choice').length === 3);
        const n = String(T.item).match(/(\d+)_(\d+)/), one = { story: prompt(), n: [n[1], n[2]] };
        const bad = all('#play .choices .choice').find(x => { const t = x.textContent.trim(); return t !== T.answer && (t.startsWith(n[1] + op) === number); });
        heard.length = 0; all('#play .prompt button').find(x => /🔊/.test(x.textContent)).click(); one.again = heard.join('');
        bad.click(); await sleep(500); bad.click(); await sleep(200);
        one.hint = q('#play .fbtx').textContent; one.number = number; out.shiki.push(one);
      }
      // one pair of ten, and no other
      out.pairs = []; out.pairsSeen = 0;
      for (let i = 0; i < 1500; i++){
        S.startLevel(KazuApp.Games.byId.ten, 2);
        if (!/ten:pair:/.test(T.item)) continue;
        out.pairsSeen++;
        const v = all('#play .choices .choice').map(x => Number(x.textContent)); let n = 0;
        v.forEach((x, k) => v.slice(k + 1).forEach(y => { if (x + y === 10) n++; }));
        if (n !== 1) out.pairs.push(v.join());
      }
      return out;
    });
    assert.doesNotMatch(r.pair, /ならなかった/); assert.match(r.pair, /あまりは あるかな/); assert.match(r.pairHint, /なければ おなじ/);
    passed('two rows alike: nothing says that one was left over');
    for (const s of r.shiki){
      assert.match(s.story, new RegExp(s.n[0] + '.*いるよ。' + s.n[1] + '.*しき')); assert.match(s.again, /いるよ。.*式は、どれ/);
      assert.equal(/はじめは いくつ/.test(s.hint), s.number, s.hint);
    }
    passed('the story of a sentence stays beside the question, and a wrong number gets a hint about numbers');
    assert.ok(r.pairsSeen > 0, 'ペアを さがす never came up'); assert.deepEqual(r.pairs, []); passed('ペアを さがす has one pair of ten');
    await page.context().close();
  };

  /* 4. 12. the book: bears are ひき, and what is taken away is faint */
  const book = async (w, h, dark) => {
    const page = await open({ w, h, dark });
    const r = await page.evaluate(async () => {
      const S = KazuApp.Store, B = KazuApp.TextbookReview, out = { bears: [], take: [] };
      S.setPref('secondRoundReached', true); B.lessons.forEach(l => S.addSticker(l.key));
      const ask = async (id, ok) => { for (let i = 0; i < 80; i++){ B.open(id); if (ok(B.inspect().q)) break; } await sleep(60); return B.inspect().q; };
      for (const l of B.lessons.filter(l => ['cardinal', 'splitSmall', 'take', 'subEquation', 'combine', 'increase'].includes(l.type))){
        const x = await ask(l.id, x => (x.thing === 'animal' || l.type === 'cardinal') && x.b !== x.a);
        out.bears.push(l.type + ': ' + q('.review-prompt').textContent + ' ' + q('.review-scene').innerText.replace(/\s+/g, ' '));
        if (l.type !== 'take' && l.type !== 'subEquation') continue;
        const gone = i => all('.review-tray')[i].querySelectorAll('.gone').length;
        const before = [gone(0), gone(1)];
        all('#review button').find(b => /ヒント/.test(b.textContent)).click();
        out.take.push({ b: x.b, before, hint: [gone(0), gone(1)] });
      }
      return out;
    });
    await snap(page, 'book-' + w);
    r.bears.forEach(t => assert.doesNotMatch(t, /[0-9]こ/, t));
    for (const t of r.take){ assert.deepEqual(t.before, [0, t.b]); assert.deepEqual(t.hint, [t.b, t.b]); }
    assert.equal(r.take.length, 2);
    await page.context().close(); passed('the book counts bears in ひき and draws the ones taken away faint, ' + w);
  };

  /* 5. the parent page does not say「50%」and「取りこぼしはありません」together */
  const parent = async () => {
    const page = await open();
    const t = await page.evaluate(async () => {
      const K = KazuApp, T = K.Session._test; K.Session.startLevel(K.Games.byId.add, 0);
      const seen = new Set();
      for (let g = 0; K.UI.currentName() !== 'result' && g < 40; g++){
        await until(() => T.answer != null, 80);
        if (seen.size < 4 && !seen.has(T.item)){ const b = all('#play .choices .choice').find(x => Number(x.textContent) !== T.answer); if (b) b.click(); seen.add(T.item); }
        T.forceCorrect(); T.flushTimers(); await sleep(60);
      }
      K.Parent.render(); K.UI.show('parent'); await sleep(100); return q('#parent').innerText;
    });
    assert.match(t, /直近8問の初回正答率 (\d|[1-6]\d|7[0-4])%/); assert.doesNotMatch(t, /取りこぼしている項目はいまのところありません/); assert.match(t, /まだ特定できていません/);
    await page.context().close(); passed('the parent page agrees with itself about a weak level');
  };

  /* 7–10. lines that say why are heard to the end */
  const heardOut = async () => {
    const page = await open({ voice: true });
    const r = await page.evaluate(async () => {
      const out = {}, K = KazuApp, said = (n, re) => spoken.slice(n).filter(x => re.test(x.text)).map(x => x.text + ' [' + x.end + ']');
      // からだで: 「そう！…で、十！」
      const M = K.Move, MT = M._test; M.open(); await sleep(400); MT.start(); await sleep(100);
      MT.plan(['ten', 'ten', 'ten', 'ten', 'ten'].map(kind => ({ kind })));
      await until(() => M.state.phase === 'ready'); await sleep(800); MT.play();
      await until(() => M.state.phase === 'answer'); await sleep(3000);
      let n = spoken.length; const i = M.state.i; MT.answer(M.state.ans);
      await until(() => spoken.length > n + 1); out.ten = said(n, /^そう/);
      M.open(); await sleep(300);

      // labs, a second mistake
      const second = async (T, miss, settle) => { miss(); await sleep(settle); const n = spoken.length; miss(); await sleep(settle); return said(n, /./); };
      let T = lab('tonneru', 1); await until(() => T.q.kind === 'back'); await sleep(5000);
      const v = T.q.input === 3 ? 4 : 3; out.tunnel = await second(T, () => T.key(v), 14000);
      T = lab('michi', 1); await sleep(6000); q('.mc-dir').click(); out.michi = await second(T, () => q('.mc-go').click(), 9000);
      T = lab('wakeru', 0); await sleep(6000); q('.wk-plate').click(); await sleep(100);
      out.wakeru = await second(T, () => all('#lab button').find(b => b.offsetParent && /できた|これで/.test(b.textContent)).click(), 9000);

      // はかる: answered while the water is still being poured
      T = lab('hakaru', 2);
      for (let g = 0; g < 5 && T.q.kind !== 'pour'; g++){ const i = K.Labs.state.i; T.solve(); await until(() => K.Labs.state.i > i); }
      out.pourKind = T.q && T.q.kind;
      if (out.pourKind === 'pour'){ await sleep(5000); all('.hk-pourbtn').forEach(b => b.click()); n = spoken.length; T.choose(T.q.right);
        await until(() => said(n, /ほうが、多い/).some(x => /\[(done|cut)\]/.test(x))); out.pour = said(n, /ほうが、多い/); }
      return out;
    });
    assert.ok(r.ten.length && r.ten.every(x => /\[done\]/.test(x)), 'からだで: ' + r.ten);
    passed('からだで: the ten of「…で、十！」is heard');
    const all1 = k => r[k].join(' ');
    assert.match(all1('tunnel'), /入れると/); assert.match(all1('tunnel'), /トンネルで/);
    assert.match(all1('michi'), /止まったよ|ぶつかっちゃった/); assert.match(all1('michi'), /赤いカード|足りない/);
    assert.match(all1('wakeru'), /同じに、なってない/); assert.match(all1('wakeru'), /順番に/);
    for (const k of ['tunnel', 'michi', 'wakeru']) assert.doesNotMatch(all1(k), /\[cut\]/, k);
    passed('labs: at the second mistake what happened is heard, and then where to look');
    assert.equal(r.pourKind, 'pour'); assert.ok(r.pour.length && /\[done\]/.test(r.pour[0]), 'はかる: ' + r.pour);
    passed('はかる: the answer is not cut off by water still pouring');
    await page.context().close();
  };

  /* 7. 10. the sugoroku: the fruit's name, and「一緒に、数えてみよう」 */
  const sugoroku = async () => {
    const page = await open({ voice: true });
    const r = await page.evaluate(async () => {
      const K = KazuApp, G = K.Sugoroku, T = G._test, S = K.Store, out = { fruit: [], watch: [] };
      for (const g of ['add', 'sub', 'seq', 'ten', 'bond', 'count']) for (const i of [0, 1, 2]) S.data.stars[g + ':' + i] = 3;
      S.data.sugorokuPlays = [S.dayNumber(), 50]; G.open(); await sleep(300);
      const ends = (n, re) => spoken.slice(n).filter(x => re.test(x.text)).map(x => x.end);
      // きまりの みち
      T.start(20, 'kazu', 'pick', '', { play: 'goal', way: '', ask: false, watch: false, pattern: true, patLv: 0 });
      T.patternIs('AB', 'B'); await sleep(2500); T.rollPair(5, 6);
      await until(() => G.state.phase === 'fruit'); await sleep(6000);
      let n = spoken.length; T.fruit(6);
      await until(() => G.state.phase === 'choose'); await sleep(1500); out.fruit = ends(n, /^あたり/);
      // みはりばん: stopped though it was counted right, it is counted again together
      T.start(20, 'kazu', 'one', '', { play: 'goal', way: '', ask: false, watch: true });
      await sleep(2500);
      for (let g = 0; g < 6 && G.state.phase !== 'watch'; g++){ T.slip('none'); T.force(3); T.roll(1);
        await until(() => { if (G.state.turn === 0 && G.state.phase === 'move') T.tap(G.state.players[0].pos + 1);
          return G.state.phase === 'watch' || (G.state.turn === 0 && G.state.phase === 'roll'); }, 150); }
      out.phase = G.state.phase; await sleep(4000); n = spoken.length; T.judge(false);
      await until(() => ends(n, /^一緒に、数えて/)[0]); out.watch = ends(n, /^一緒に、数えて/);
      return out;
    });
    assert.deepEqual(r.fruit, ['done']); passed('きまりの みち: the name of the fruit is heard');
    assert.equal(r.phase, 'watch'); assert.deepEqual(r.watch, ['done']); passed('みはりばん:「一緒に、数えてみよう」is heard');
    await page.context().close();
  };

  /* 11. 13. with the sound off, why nothing happened is written */
  const written = async () => {
    const page = await open();
    const r = await page.evaluate(async () => {
      const K = KazuApp, out = {};
      let T;
      for (let g = 0; g < 80; g++){ T = lab('hako', 2); if (T.q.kind === 'build') break;
        T.instant(true); const i = K.Labs.state.i; T.solve(); await sleep(40); T.instant(false); if (T.q && T.q.kind === 'build') break; }
      out.kind = T.q.kind;
      if (T.q.kind === 'build'){
        T.q.drop(1); out.none = strip(); q('.hk3-pick').click(); out.picked = strip();
      }
      T = lab('michi', 1); q('.mc-go').click(); out.empty = strip(); q('.mc-dir').click(); out.laid = strip();
      // どれを おして うつした: one try beside the print at a time
      for (let g = 0; g < 80 && !out.prints; g++){
        T = lab('hako', 1); T.instant(true);
        for (let j = 0; j < 5 && T.q && T.q.kind !== 'which'; j++){ const i = K.Labs.state.i; T.solve(); for (let z = 0; z < 30 && K.Labs.state.i === i; z++) await sleep(20); }
        if (!T.q || T.q.kind !== 'which') continue;
        const right = T.q.choices.indexOf(T.q.ans), bad = [0, 1, 2].filter(i => i !== right);
        T.choose(bad[0]); await sleep(200); T.choose(bad[1]); await sleep(200);
        out.prints = q('.hk3-scene > g').childElementCount;
      }
      // もんだいを だそう
      const Te = K.Teacher; Te.open(); await sleep(100);
      all('#teacher button').find(b => /ふえる/.test(b.textContent)).click();
      all('#teacher button').find(b => /はじめ|つくる/.test(b.textContent)).click(); await sleep(100);
      for (let i = 0; i < 12; i++) q('.tc-more').click();
      out.full = q('.tc-guide').textContent;
      // すごろく: a pale choice
      const S = K.Store; for (const g of ['add', 'sub', 'seq', 'ten', 'bond', 'count']) for (const i of [0, 1, 2]) S.data.stars[g + ':' + i] = 3;
      K.Sugoroku.open(); await sleep(100); q('[data-group=play][data-value=chase]').click();
      const pale = q('.sg-option.unavailable'); out.pale = !!pale; pale.click(); out.off = (q('.sg-offnote') || {}).textContent;
      return out;
    });
    assert.equal(r.kind, 'build'); assert.match(r.none, /つみきを えらんで/); assert.doesNotMatch(r.picked, /えらんで/);
    assert.match(r.empty, /やじるしを ならべて/); assert.equal(r.laid, ''); assert.match(r.full, /のこして/);   // nine are out, one is left to come
    assert.ok(r.pale); assert.match(r.off, /ゴールまで/);
    passed('with the sound off, why nothing happened is written, and goes when it is put right');
    assert.equal(r.prints, 2); passed('はこ・つつ・ボール: one try at a time beside the print');
    await page.context().close();
  };

  /* 14. 16. pictures */
  const pictures = async (w, h) => {
    const page = await open({ w, h });
    const r = await page.evaluate(async () => {
      const out = { fish: 0, above: 0, cut: 0 }, box = x => x.getBoundingClientRect(), T = KazuApp.Session._test;
      for (let g = 0; g < 400 && out.fish < 5; g++){
        KazuApp.Session.startLevel(KazuApp.Games.byId.sub, 0);
        if (!q('.scene .pond') || all('.scene .actor').length < 4) continue;
        out.fish++; const top = box(q('.scene .pond')).top;
        all('.scene .actor').forEach(a => { const b = box(a); if (b.top + b.height * .25 < top) out.above++; });
      }
      for (let g = 0; g < 12; g++){
        await find('count', 1, () => all('.objfield .obj').length > 5 && !/かごに/.test(prompt())); await sleep(60);
        const objs = all('.objfield .obj'); objs.forEach(o => o.click()); const f = box(q('.objfield'));
        all('.objfield .obj .tag').forEach(t => { const b = box(t); if (b.top < f.top - 1 || b.right > f.right + 1) out.cut = Math.max(out.cut, f.top - b.top, b.right - f.right); });
      }
      return out;
    });
    assert.equal(r.fish, 5); assert.equal(r.above, 0, 'fish out of the water'); assert.equal(r.cut, 0, 'a number cut by ' + r.cut + 'px');
    await page.context().close(); passed('the fish are in the water and every number is whole, ' + w);
  };
  /* the names under the pictures are not broken for one letter, in a narrow window */
  const names = async w => {
    const page = await open({ w, h: 1024 });
    const r = await page.evaluate(async () => {
      const K = KazuApp, S = K.Store; ['count', 'flash', 'numeral', 'seq'].forEach(g => [0, 1, 2].forEach(i => { S.data.stars[g + ':' + i] = 3; S.data.plays[g + ':' + i] = 1; S.addSticker(g + ':' + i); }));
      const broken = root => all(root + ' .pokemon-name').filter(x => x.offsetParent).filter(x => { const g = document.createRange(); g.selectNodeContents(x); return new Set([...g.getClientRects()].map(b => Math.round(b.top))).size > 1; }).map(x => x.textContent);
      K.Home.render(); K.UI.show('home'); await sleep(150); const home = broken('.sticker-mission-picks');
      K.StickerWorld.open(); await sleep(150); return { home, island: broken('.world-palette-sticker'), n: all('.world-palette-sticker .pokemon-name').length };
    });
    await snap(page, 'names-' + w);
    assert.ok(r.n > 5); assert.deepEqual([r.home, r.island], [[], []]);
    await page.context().close(); passed('no name is broken for one letter, ' + w);
  };
  const words = async () => {
    assert.doesNotMatch(html.toString(), /にん こうたいで きたよ/); passed('やまかさ: the others come to help, not to take over');
  };

  try {
    const jobs = [heardOut, sugoroku, written, lessons, parent, words,
      ...[[1180, 820], [768, 1024], [820, 1180], [507, 1024], [375, 820]].map(a => () => ways(...a)),
      ...[[1180, 820, true], [768, 1024], [375, 820]].map(a => () => book(...a)),
      ...[[1180, 820], [768, 1024], [375, 820]].map(a => () => pictures(...a)),
      ...[507, 375].map(a => () => names(a))];
    const only = process.env.REVIEW_ONLY;
    const failed = [];
    const run = only ? jobs.filter(f => (f.name || String(f)).includes(only)) : jobs;
    for (let i = 0; i < run.length; i += 4)
      (await Promise.allSettled(run.slice(i, i + 4).map(f => f()))).forEach(x => { if (x.status === 'rejected') failed.push(x.reason); });
    failed.forEach(e => { const m = String(e.message || e); console.error('FAIL ' + m);
      if (process.env.GITHUB_ACTIONS) console.log('::error::' + m.slice(0, 900).replace(/\r?\n/g, ' ')); });
    assert.equal(failed.length, 0, failed.length + ' checks failed');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
