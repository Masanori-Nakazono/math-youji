#!/usr/bin/env node
/* Add what the app says outside the third lap to the speech corpus: すごろく, the year's
 * events, the games of labs, からだで かぞえよう, こどもが せんせい, the book's review, the
 * post-clear adventures, and the screens around the lessons.
 *
 * Usage: bash build.sh && node tools/collect-play-speech.cjs [--write] [--seconds=45] [--seed=] [--output=path] [--heard=dir]
 * Without --write nothing in src/ is changed.
 *
 * The built page is really played, with its clocks hurried on: a question is begun, answered
 * rightly or by pressing whatever is there, and everything handed to Sound.say is kept,
 * sentence by sentence, as Sound looks it up. The words that lie about in the source are not
 * collected: most of them are only for the screen. --heard adds lines heard elsewhere (a
 * folder of JSON lists).
 *
 * A sentence with a number or a Pokémon in it was met with some of them; everyNumber() and
 * names() below give it the rest, or the parts the app puts such a line together from. Lines already in the corpus are left as they are.
 * For the third lap there is collect-school-speech.cjs. Never a child's records.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map(x => { const [k, v] = x.replace(/^--/, '').split('='); return [k, v == null ? true : v]; }));
const SECONDS = Number(args.seconds || 45), PAGES = 5;
const CORPUS = path.join(ROOT, 'src/voices/phrases.json');
const POKEMON = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/pokemon/manifest.json'), 'utf8'));
const EXPORTS = 'SchoolPour, Progress,';
let html = fs.readFileSync(path.join(ROOT, 'dist/kazu-no-bouken.html'), 'utf8');
assert.equal(html.split(EXPORTS).length, 2, 'the exports of 99-main.js have changed');
const mathYomi = require('node:vm').runInNewContext(['00-util.js', '00-yomi.js'].map(f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8')).join('\n') + '\nmathYomi');
html = html.replace(EXPORTS, 'SchoolPour, mathYomi, Progress,');

/* what a question practises（「5じを よむ」）is said on the result screen, one of them each time:
   every name is kept as it is given instead */
const LABEL = 'curLabel = label || null;';
assert.equal(html.split(LABEL).length, 2, 'item() of 05-engine.js has changed');
html = html.replace(LABEL, LABEL + " if (label && window.record) record(label + '。');");

/* before the page's own script: a seeded Math.random, and timers forty times as fast */
const early = seed => {
  let a = seed >>> 0;
  Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.realTimeout = st;
  window.setTimeout = (f, ms, ...x) => st(f, (ms || 0) / 40, ...x);
  window.setInterval = (f, ms, ...x) => si(f, Math.max(4, (ms || 0) / 40), ...x);
  window.print = () => {}; window.open = () => null;
};

const setup = () => {
  const K = window.K = KazuApp, S = K.Store;
  window.lines = new Map(); window.failed = new Map();
  window.record = text => {
    if (text == null || text === '' || /NaN|undefined|null/.test(text)) return;
    for (const part of K.mathYomi(text).match(/[^。！？!?]+[。！？!?]*/g) || []){
      const line = part.replace(/\s+/g, ''), key = line.replace(/[。！？!?]+$/, '');
      if (!/[\p{L}\p{N}]/u.test(key)) continue;
      const old = lines.get(key);
      if (!old || (!/[。！？!?]$/.test(old) && line !== key)) lines.set(key, line);
    }
  };
  window.safe = (at, fn) => { try{ return fn(); }catch(e){ const k = at + ': ' + e.message; failed.set(k, (failed.get(k) || 0) + 1); } };
  window.sleep = ms => new Promise(r => realTimeout(r, ms));
  window.ri = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  window.pick = list => list[Math.floor(Math.random() * list.length)];
  window.all = (s, at) => [...(at || document).querySelectorAll(s)];
  K.Sound.hush(); K.Sound.voiceOn = true; K.Sound.sfxOn = false;
  K.Sound.say = (text, o) => { record(text); if (o && o.onend) setTimeout(o.onend, 0); };
  K.Sound.afterSpeech = fn => { const t = setTimeout(fn, 0); return () => clearTimeout(t); };
  for (const x of [K.Sugoroku, K.Seasons, K.Labs, K.Teacher, K.Move]) if (x._test && x._test.instant) x._test.instant(true);
  K.Session._test.intro(false); S.reset(); S.recordDiagnostic([], null);
  /* everything open: each level done, `stars` each, with the stickers that brings */
  window.grown = stars => {
    for (const g of K.Games.list) for (let l = 0; l < 3; l++){
      const k = g.id + ':' + l; S.data.stars[k] = stars == null ? ri(1, 3) : stars; S.data.plays[k] = 1; S.addSticker(k);
    }
    S.data.sugorokuPlays = [S.dayNumber(), 50];
    S.setPref('transferReached', true); S.setPref('secondRoundReached', true);
    K.TextbookReview.lessons.forEach(l => { S.data.reviewRecords[l.key] = { ...S.data.reviewRecords[l.key], runs: 3 }; });
  };
  /* press things on the screen that is showing, but not the way out of it */
  window.monkey = (root, n = 1) => {
    for (let i = 0; i < n; i++){
      const at = document.querySelector(root); if (!at || at.hidden) return;
      const on = all('button, [data-tap], [role="button"], .sg-sq, .obj', at).filter(b => !b.disabled && b.offsetParent
        && !b.closest('.topbar .btn-round:first-child') && !/🏠|ホーム|もどる|←|いんさつ|印刷|けす/.test(b.textContent + (b.getAttribute('aria-label') || '')));
      const talk = all('.speakbtn', at);
      const b = Math.random() < .06 && talk.length ? pick(talk) : pick(on);
      if (b) safe('press ' + root, () => b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })));
    }
  };
  window.result = () => ({ lines: [...lines], failed: [...failed] });
};

/* one of these a page at a time, for as long as is given; `end` is when to stop */
const PLAYS = {
  sugoroku: async end => {
    const G = K.Sugoroku, T = G._test; grown();
    const ways = [];
    for (const rival of ['kazu', 'family', 'crowd']) for (const dice of ['one', 'pick', 'card', 'twin', 'diff', 'two'])
      for (const o of [{ play: 'goal' }, { play: 'goal', way: 'home' }, { play: 'goal', pattern: true, patLv: 0 }, { play: 'goal', pattern: true, patLv: 1 }, { play: 'goal', pattern: true, patLv: 2 },
        { play: 'goal', station: true }, { play: 'chase' }, { play: 'collect' }, { play: 'hide' }, { play: 'river', river: 20 }, { play: 'river', river: 30 }, { play: 'river', boxes: true },
        { play: 'treasure', cup: 10 }, { play: 'treasure', cup: 12 }, { play: 'treasure', cup: 15 }, { play: 'treasure', cup: 20 }, { play: 'make' }]) ways.push([rival, dice, o]);
    while (performance.now() < end){
      const [rival, dice, o] = pick(ways), bit = () => Math.random() < .35;
      safe('sugoroku', () => {
        K.Store.data.sugorokuPlays = [K.Store.dayNumber(), 50];
        G.open(); T.look(pick(['', 'plain', 'newyear']));
        if (Math.random() < .25){ monkey('#sugoroku', 25); return; }
        if (o.play === 'make') T.make(null);
        else T.start(pick([20, 20, 30, 50, 100]), rival, dice, '', { slow: Math.random() < .6, watch: bit(), ask: bit(), tally: bit(), ...o });
      });
      for (let i = 0; i < 140 && performance.now() < end; i++){
        monkey('#sugoroku', 2); await sleep(i % 4 ? 0 : 6);
        const s = G.state;
        if (!s) continue;
        if (s.done){ monkey('#sugoroku', 4); if (i > 40) break; }
        // the right answer now and then: most of what follows one is not said after a wrong one
        safe('sugoroku answer', () => {
          if (s.phase === 'watch' && s.watch){ const right = s.watch.path[s.watch.path.length - 1]; T.judge(!s.watch.kind); if (s.watch.kind){ T.tap(right); T.why(s.watch.kind); } }
        });
      }
    }
  },
  seasons: async end => {
    const Z = K.Seasons, T = Z._test, C = K.EventCalendar; K.Store.data.createdAt = new Date('2026-01-01T09:00:00').getTime();
    let day = C.dayOf(2027, 1, 1);
    while (performance.now() < end){
      safe('seasons', () => {
        const d = C.partsOf(day); day += ri(1, 3);
        T.at([d.y, String(d.m).padStart(2, '0'), String(d.d).padStart(2, '0')].join('-') + 'T10:00:00');
        K.Home.render(); K.UI.show('home'); const g = safe('special', () => Z.special && Z.special()); if (g) record(g.say);
        all('#home .speakbtn').forEach(b => b.click());
        Z.openList(); all('#season .speakbtn').forEach(b => b.click()); monkey('#season', 3);
        K.Book.open(); all('#book .ev-collectible').sort(() => Math.random() - .5).slice(0, 3).forEach(b => b.click());
        for (const s of C.LIST){
          Z.start(s.id);
          for (let i = 0; i < 6; i++){ all('#season .speakbtn').forEach(b => b.click()); if (Math.random() < .4) monkey('#season', 3); if (Math.random() < .2 && T.wrong) T.wrong(); T.answer(); }
          all('#season .speakbtn').forEach(b => b.click());
        }
      });
      await sleep(0);
    }
  },
  labs: async end => {
    const L = K.Labs, T = L._test; grown();
    while (performance.now() < end) for (const id of ['hakaru', 'iroita', 'wakeru', 'hako', 'michi', 'tonneru']) for (let s = 0; s < 3; s++){
      safe(id + s, () => { L.open(); monkey('#lab', 1); T.start(id, s); });
      const how = Math.random();
      for (let i = 0; i < 60 && T.q; i++){
        const q = T.q;
        all('#lab .speakbtn').forEach(b => b.click());
        if (how < .75) monkey('#lab', ri(1, 7));
        await sleep(2);
        if (T.q === q && Math.random() < .7){ safe(id + s + ' solve', () => T.solve()); await sleep(3); }
      }
      await sleep(4);
    }
  },
  move: async end => {
    const M = K.Move, T = M._test; grown();
    const teach = K.Teacher, W = teach._test;
    while (performance.now() < end){
      safe('move', () => { M.open(); monkey('#move', 2); T.way(pick(['jump', 'step', 'clap'])); T.start(); });
      for (let i = 0; i < 40; i++){ if (Math.random() < .3) safe('dots', () => T.countDots()); monkey('#move', 2); await sleep(3); }
      safe('teacher', () => { teach.open(); monkey('#teacher', 2); W.pick({ who: pick(['family', 'kazu']), kind: pick(['+', '-', '−']) }); if (Math.random() < .5) W.kazuSays(ri(0, 10)); W.begin(); });
      for (let i = 0; i < 40; i++){ monkey('#teacher', 2); if (Math.random() < .2) safe('count', () => W.countAll()); if (Math.random() < .2) safe('next', () => W.next()); await sleep(3); }
    }
  },
  review: async end => {
    const R = K.TextbookReview, S = K.Store; grown(3);
    const press = s => { const b = all('#review ' + s)[0]; if (b) b.click(); return !!b; };
    const right = () => {
      const { q } = R.inspect(), n = v => press('[data-number="' + v + '"]');
      if (q.type === 'match') for (let i = 0; i < q.a; i++){ press('[data-focus="target' + i + '"]'); press('[data-focus="pair' + i + '"]'); }
      else if (q.type === 'group' || q.type === 'sumCards') q.answer.forEach(i => press('[data-focus="' + (q.type === 'group' ? 'object' : 'card') + i + '"]'));
      else if (q.type === 'splitSmall' || q.type === 'splitLarge') for (let i = 0; i < q.b; i++) press('[aria-label="ひだりへ １つ"]');
      else if (q.cardinality) for (let i = 0; i < q.n; i++) press('[data-focus="order' + i + '"]');
      else if (['horizontal', 'vertical', 'train', 'cardinal', 'subStory'].includes(q.type)) press('[data-focus="' + (q.type === 'subStory' ? 'story' : 'order') + q.answer + '"]');
      else if (['combine', 'increase', 'zeroAdd', 'subEquation'].includes(q.type)){ press('[data-focus="field0"]'); n(q.a); n(q.b); n(q.answer); press('[aria-label="' + (q.expectedOp === '＋' ? 'たす' : 'ひく') + '"]'); }
      else n(q.answer);
      press('.review-check'); press('.review-next');
    };
    while (performance.now() < end) for (let id = 0; id < 20; id++){
      const how = Math.random();
      safe('review ' + id, () => { if (Math.random() < .2) R.open(); all('#review .speakbtn').forEach(b => b.click()); R.open(id); });
      for (let i = 0; i < 30 && R.inspect(); i++){
        all('#review .speakbtn').forEach(b => b.click());
        if (Math.random() > how) monkey('#review', ri(1, 5));
        if (R.inspect()) safe('review answer ' + id, right);
        if (i % 6 === 0) await sleep(0);
      }
      all('#review .speakbtn').forEach(b => b.click());
      await sleep(1);
    }
  },
  lessons: async end => {
    const S = K.Store; let n = 0;
    while (performance.now() < end) for (const g of K.Games.list) for (let l = 0; l < 3 && performance.now() < end; l++){
      if (n++ % 40 === 0){ S.reset(); S.recordDiagnostic([], null); if (n > 60) grown(); }
      safe('lesson ' + g.id, () => K.Session.startLevel(g, l));
      const how = Math.random();
      for (let i = 0; i < 50 && K.UI.currentName() === 'play'; i++){ all('#play .speakbtn').forEach(b => b.click()); monkey('#play', how < .5 ? 1 : 4); await sleep(3); }
      monkey('#result', 1); await sleep(2);
    }
  },
  /* question after question, answered for the child: all that a level can ask for */
  questions: async end => {
    const T = K.Session._test; let n = 0; grown();
    while (performance.now() < end) for (const g of K.Games.list) for (let l = 0; l < 3 && performance.now() < end; l++){
      safe('questions ' + g.id, () => K.Session.startLevel(g, l));
      for (let i = 0; i < 30 && K.UI.currentName() === 'play'; i++) safe('question ' + g.id, () => { T.forceCorrect(); T.flushTimers(); });
      if (n++ % 6 === 0) await sleep(0);
    }
  },
  around: async end => {
    const S = K.Store;
    let n = 0;
    grown(); S.unlockRoundTwo();
    for (const lap of [1, 2]){   // every sticker of the book, met or not
      S.selectRound(lap); K.Book.open(); await sleep(5);
      for (const b of all('#book [data-sticker-key], #book .collectible, #book .slot')) safe('book', () => b.click());
      S.selectRound(1); S.reset(); S.recordDiagnostic([], null); S.unlockRoundTwo();
    }
    while (performance.now() < end){
      if (n++ % 25 === 0){ S.reset(); S.recordDiagnostic([], null); if (n > 26) grown(); if (n > 51 && S.unlockRoundTwo){ S.unlockRoundTwo(); S.selectRound(pick([1, 2])); } }
      safe('around', () => {
        pick([() => { K.Home.render(); K.UI.show('home'); }, () => K.Book.open(), () => K.StickerWorld.open(), () => K.TransferAdventure.open(), () => K.ProgressAlbum.open && K.ProgressAlbum.open(),
          () => { K.Levels.render(pick(K.Games.list)); K.UI.show('levels'); K.Sound.say(K.Levels.speech()); }])();
        const name = K.UI.currentName();
        all('#' + name + ' .speakbtn').forEach(b => b.click());
      });
      for (let i = 0; i < 25; i++){ const now = K.UI.currentName(); if (/parent/.test(now)) break; monkey('#' + now, 2); await sleep(2); }
    }
  },
  adventures: async end => {
    const A = K.TransferAdventure; grown(3);
    while (performance.now() < end) for (let id = 0; id < 6; id++){
      safe('adventure', () => { A.open(); const c = all('#transfer [data-mission="' + id + '"]')[0]; if (c) c.click(); });
      for (let i = 0; i < 160; i++){ monkey('#transfer', 2); if (i % 5 === 0) all('#transfer .speakbtn').forEach(b => b.click()); if (i % 8 === 0) await sleep(1); }
    }
  }
};

/* made up by the tests that --heard may come from */
const ONLY_TESTS = new Set(['あ', '3こかぞえよう。ひとつずつかぞえよう', '選んでね。', '選んでね', 'テスト']);

/* ---- the rest of the numbers and of the names ---- */
const D = 'ゼロ|いち|に|さん|よん|ご|ろく|なな|はち|きゅう'.split('|');
const kana = n => n === 100 ? 'ひゃく' : n < 10 ? D[n] : (n < 20 ? '' : D[Math.floor(n / 10)]) + 'じゅう' + (n % 10 ? D[n % 10] : '');
const COUNTERS = {
  ko: '|いっこ|にこ|さんこ|よんこ|ごこ|ろっこ|ななこ|はっこ|きゅうこ|じゅっこ', tsu: '|ひとつ|ふたつ|みっつ|よっつ|いつつ|むっつ|ななつ|やっつ|ここのつ|とお',
  hiki: '|いっぴき|にひき|さんびき|よんひき|ごひき|ろっぴき|ななひき|はっぴき|きゅうひき|じゅっぴき', hon: '|いっぽん|にほん|さんぼん|よんほん|ごほん|ろっぽん|ななほん|はっぽん|きゅうほん|じゅっぽん' };
for (const k of Object.keys(COUNTERS)) COUNTERS[k] = COUNTERS[k].split('|');
/* one counted word (or, for a plain number, a whole phrase between 、) is put through 1 to 10,
   or as far as the largest it was heard with. Two numbers in a sentence are left as heard. */
function everyNumber(heard){
  const forms = new Map();
  const word = Object.entries(COUNTERS).flatMap(([kind, list]) => list.slice(1).map((w, i) => [w, kind, i + 1])).sort((a, b) => b[0].length - a[0].length);
  const plain = Array.from({ length: 100 }, (x, n) => [kana(n), 'plain', n]).reverse().sort((a, b) => b[0].length - a[0].length);
  for (const [key, text] of heard){
    const found = [];
    for (const [w, kind, n] of word){ const i = text.indexOf(w); if (i >= 0){ found.push([i, w, kind, n]); break; } }
    if (!found.length) for (const [w, kind, n] of plain){
      const m = new RegExp('(^|、)' + w + '(?!(?:に|はち)(?:マス|ます|だ|かい|にち|と、))(?=$|[、。！？]|(?:の|は|に(?!ん)|まで|だ|より|から)(?![ぁ-ん]*じゅう))').exec(text);
      if (m){ found.push([m.index + m[1].length, w, kind, n]); break; }
    }
    if (!found.length) continue;
    const [i, w, kind, n] = found[0], form = kind + '\t' + text.slice(0, i) + '\t' + text.slice(i + w.length);
    (forms.get(form) || forms.set(form, []).get(form)).push(n);
    void key;
  }
  const out = [];
  for (const [form, ns] of forms){
    const [kind, before, after] = form.split('\t'), seen = new Set(ns);
    if (seen.size < 3) continue;                       // a number that belongs to the sentence
    const lo = Math.min(...ns), hi = Math.max(...ns);
    for (let n = lo; n <= hi; n++) out.push(before + (kind === 'plain' ? kana(n) : COUNTERS[kind][n]) + after);
  }
  return out;
}

const named = ids => ids.map(id => POKEMON.pokemon[id].name);
const slots = o => named(Object.values(o).map(x => x.id));
/* any Pokémon of the child's can walk, hide or be chased: too many to record every such
   sentence. The app puts it together from parts (partsOf in 00-voice-packs.js), so what is
   recorded is every name with each PARTICLE that may follow it, and what comes before and
   after a name, once. */
const EVERY_NAME = [...new Set(Object.values(POKEMON.pokemon).map(p => p.name))].sort((a, b) => b.length - a.length);
const PARTICLES = ['を', 'は', 'が', 'に', 'の', 'まで', 'と一緒に', 'には'];
const NAME_AT = new RegExp('(^|、)(' + EVERY_NAME.join('|') + ')(' + PARTICLES.slice().sort((a, b) => b.length - a.length).join('|') + ')?(?=(、?)(.*)$)');
const MANIFEST = { voices: [] };
const VoicePacks = require('node:vm').runInNewContext(fs.readFileSync(path.join(ROOT, 'src/js/00-voice-packs.js'), 'utf8').replace('/*__VOICE_PACK_MANIFEST__*/ { voices: [] }', 'MANIFEST') + '\nVoicePacks', { MANIFEST, Map, Set, window: { addEventListener(){}, dispatchEvent(){} }, document: { addEventListener(){}, hidden: false }, Event: class {} });
/* can the app say this line from these recordings? */
function sayable(keys){
  const clips = Object.fromEntries([...keys].map(k => [k, [0, 1]])), id = 'v' + (sayable.n = (sayable.n || 0) + 1);
  MANIFEST.voices.push({ id, clips });
  return line => VoicePacks.has(id, line);
}
/* a line with a name in it → what is said before the name and after it */
function around(line){
  const m = NAME_AT.exec(line);
  if (!m) return null;
  const before = line.slice(0, m.index) + m[1], after = m[5];
  return { before, name: m[2], after, odd: !!(after && !m[3] && !m[4]) };
}
/* Lines a run meets one in a hundred of, from the lists and ranges the app makes them of.
   Where two numbers meet there are hundreds, and those are in parts (a head ends in 、). */
function rare(K){
  const upTo = (n, f, from = 1) => Array.from({ length: n - from + 1 }, (x, i) => f(kana(from + i), from + i));
  const { ko, tsu, hiki, hon } = COUNTERS, ones = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const counted = (last, irregular) => ones.reduce((l, n) => { l[n] = (irregular || {})[n] || kana(n) + last; return l; }, []);
  const fusa = '|ひとふさ|ふたふさ|さんふさ|よんふさ|ごふさ|ろくふさ|ななふさ|はちふさ|きゅうふさ|じゅうふさ'.split('|');
  const kai = n => n % 10 ? (n > 10 ? kana(n - n % 10) : '') + '|いっかい|にかい|さんかい|よんかい|ごかい|ろっかい|ななかい|はっかい|きゅうかい'.split('|')[n % 10] : kana(n).replace(/う$/, 'っ') + 'かい', squares = n => n <= 10 ? tsu[n] : kana(n) + 'マス';
  const animals = ['うさぎ', 'くま', 'ねこ', 'かえる', 'いぬ', 'ぶた'], fruits = ['りんご', 'みかん', 'ぶどう', 'いちご', 'バナナ'], players = ['きみ', 'かずぴょん', 'おうちのひと', 'おうちのひとひとりめ', 'おうちのひとふたりめ', 'おうちのひとさんにんめ'];
  const spots = ['箱の上', '箱の左', '箱の右', '机の上', '机の下', '机の右', ...animals.flatMap(a => [a + 'の右', a + 'の左', ...animals.filter(b => b !== a).map(b => a + 'と、' + b + 'の間')])];
  return [
    // the names of questions: 「すうじ 11 と 20 の くらべ」「2 と 5 と 10 の おおい ほう」
    ...upTo(20, (x, n) => ['すうじ' + n + 'と、', n + 'と、', n + 'のくらべ', n + 'のおおいほう', n + 'のすくないほう', n + 'のつぎ', n + 'のまえ']).flat(),
    ...upTo(9, (x, n) => n + 'のつぎから10まで、ゆびをおりながらかぞえよう'),
    ...ones.flatMap(n => [ko[n] + 'あって、', ko[n] + 'ふえました', ko[n] + 'とりました', ko[n] + 'と、', ko[n] + 'をあわせました', ko[n] + '入れると、', ko[n] + 'に、したいね']), 'ゼロこ', 'ゼロこ入れると、', 'トンネルで、', ...ones.map(n => ko[n] + '、減ったんだね'),
    ...['ボール', 'つみき'].flatMap(x => ['まず、' + x + 'を、リボンの上に、並べてみよう', 'リボンに、' + x + '一つ分ずつ、線を引いたよ', '並べた' + x + 'を、一つずつ数えよう']), '袋を、一つずつ数えよう', '色板を、一つずつ数えよう',
    // counted things
    ...[ko, hiki, hon, fusa, counted('わ'), counted('だい')].flatMap(list => ones.flatMap(n => [list[n], list[n] + 'になったら、できた、を押そう', '欲しいのは' + list[n]])),
    ...[ko, hon, fusa].flatMap(list => ones.flatMap(n => [list[n] + '、もらった', list[n] + '、食べた'])),
    ...['りんごが、', 'みかんが、', 'ぶどうが、', 'いちごが、', 'バナナが、', 'ケーキが、', 'くりが、'],
    ...spots.map(x => x + 'に、いるね'),
    ...['ティッシュの箱', 'お菓子の箱', 'サイコロ', '積み木', 'ジュースの缶', 'トイレットペーパー', 'ラップの芯', 'ボール', 'みかん', 'すいか', '三角の積み木'].map(x => x + 'だと、'),
    ...['丸', '四角', '三角', '小さな点'].map(x => x + 'が、写ったね'),
    ...[ko, hiki, hon, fusa, counted('わ'), counted('だい')].flatMap(list => ones.map(n => 'うすくなった' + list[n] + 'が、とったぶんだよ')),
    ...ones.flatMap(a => ones.filter(b => a + b > 10).map(b => kana(a) + 'と' + kana(b) + 'で、')),
    ...upTo(50, x => [x + 'に、', x + 'まで飛ぶよ', x + 'に戻るよ', x + 'のジャンプで、届くね']).flat(),
    // すごろく
    ...upTo(100, x => ['いま、' + x + 'にいるよ', x + 'だったね', x + 'だね', x]).flat(), 'いま、スタートにいるよ',
    ...upTo(50, x => x + 'は、'), ...fruits.flatMap(f => [f, f + 'だったね', f + 'のマス', f + 'のマスだよ', f + 'は、どこかな', f + 'に止まるほうも、あったよ']),
    ...upTo(12, x => [x + 'より、大きいね', x + 'より、小さいね', x + 'が出たから、']).flat(), ...ones.flatMap(n => ['あと、' + kana(n) + 'だよ', 'あと、' + kai(n)]), ...upTo(30, (x, n) => kai(n)),
    ...ones.slice(0, 6).map(n => 'でも、' + kana(n) + 'が出たから、大きいサイコロか、普通のサイコロ'),
    ...ones.map(n => kana(n * 10) + 'までは、'), ...ones.map(n => '次の駅、' + kana(n * 10) + 'まで、あと、いくつ'), ...ones.map(n => 'まず、駅の、' + kana(n * 10) + 'まで、進むよ'),
    ...Array.from({ length: 99 }, (x, i) => squares(i + 1)).flatMap(x => [x + '、', x]), 'おっと、', 'まだ、', 'あと、', 'はね返って、', '通り過ぎたね', '通り過ぎるよ', '通り過ぎ',
    ...players.flatMap(n => [n, ...PARTICLES.map(p => n + p + '、')]), ...upTo(50, x => x + 'ます'), '1から、100まで', '51から、100まで', 'くりは、なし',
    ...ones.map(n => 'じゅうが、' + tsu[n]),
    ...['大きい', '小さい', '普通の'].map(x => x + 'サイコロ').flatMap(x => [x, x + 'は、', x + 'か、', x + 'じゃないね']), 'ほかの箱に入っているね', '箱の中は、', ...['赤', '青', '黄色'].flatMap(x => [x + 'の箱だね', x + 'の箱は、', x + 'が、']),
    ...upTo(50, x => x + 'を、消したよ'), ...upTo(100, x => [x + 'の、', x + 'より、', x + 'は、', x + 'の宝箱に、ちょうど止めた人が、開けられるよ', '宝箱は、' + x + 'のマス']).flat(), 'もっと大きい数だよ', 'もっと小さい数だよ', '大きいね', '小さいね', 'もっと、', 'ちがいは、', 'ちがうね', '間違えたね',
    ...ones.flatMap(n => ['戻るマスに、' + kai(n) + '止まったね', 'ジャンプで、' + kai(n) + '飛んだね', 'じゅうが、' + tsu[n] + 'と、', 'じゅうが、' + tsu[n] + 'で、', kana(n * 10) + 'まで、', tsu[n] + '、数えよう', tsu[n] + 'ずつ、だね', '宝箱を、' + tsu[n] + '、開けたね',
      hiki[n] + 'と、', hiki[n] + '、つかまえたね', hiki[n] + '、見つけたね', hiki[n] + 'めだよ', ko[n] + '、拾ったよ', ko[n] + '、拾ったね', 'くりが、' + ko[n] + 'のほうも、あったよ', 'あと、' + kai(n) + '、遊べるよ']),
    ...upTo(20, x => [x + 'で、', x + 'から進むよ']).flat(), '大きいサイコロの、', 'そのあと、',
    'なかまには、', '誰も止まれなかったね', 'ゼロ', 'れい', ...upTo(5, x => '段階' + x), ...ones.map(n => 'かずぴょんの間違いを、' + ko[n] + '、見つけたね'),
    // こどもが せんせい
    ...['れい', ...upTo(20, x => x)].flatMap(x => [x + 'だって', '本当は、' + x]),
    ...upTo(12, x => x + 'と、'), 'そのうち川は、', '光っているのは、', ...upTo(20, x => x + 'だよ'),
    // a day by itself, its month and its day
    ...'いち|に|さん|し|ご|ろく|しち|はち|く|じゅう|じゅういち|じゅうに'.split('|').map(m => m + 'がつ、'), ...K.days.flatMap(d => [d, d + 'まで', d + 'からだよ', d + 'から、もらえるよ']), '次は、', '限定シールは、',
    // the year's events
    ...K.events
  ];
}
/* tails that a run may not come to, from the lists the app makes them of */
function tails(K){
  const tsu = COUNTERS.tsu.slice(1), upTo = (n, f) => Array.from({ length: n }, (x, i) => f(kana(i + 1)));
  const animals = ['うさぎ', 'くま', 'ねこ', 'かえる', 'いぬ', 'ぶた'];
  const spots = ['箱の上', '箱の隣', '机の上', '机の下', ...animals.flatMap(a => [a + 'の右', a + 'の左', ...animals.filter(b => b !== a).map(b => a + 'と、' + b + 'の間')])];
  const family = ['おうちのひと', 'おうちのひとひとりめ', 'おうちのひとふたりめ', 'おうちのひとさんにんめ', 'かずぴょん'];
  return [
    '木の実まで、歩かせよう', '追いかけよう', 'どこに、いるかな', 'どこかのマスに隠れたよ', '出てきたよ', '隠れたよ', '見つけた', 'つかまえた', '逃げられない', '何匹出す',
    'ところだよ', 'ところ', 'ところも、あったよ', 'ぴったり', 'ぴったりのほうも、あったよ', '番だよ', '番', 'シール', 'シールを取りに行こう', 'どうぞ', 'ゴール', 'おうちに着いた',
    'ジャンプ', '戻るマス', 'すすめ', 'どこに止まるかな', '止まると思うマスを、タップしてね', '宝箱を開けたよ', '仲間になったよ', '限定シールが、もらえるよ', '限定シールを、もらったよ',
    'すごろく', 'すごろくを、しまっておいたよ', 'すごろくは、四つまでだよ', 'すごろくには、誰も止まれなかったね', 'あといくつ', 'あといくつかな', '門を、くぐろう',
    ...spots.map(x => x + 'に、動かそう'), ...family.map(x => x + 'に、ついていったよ'), 'ついていったよ',
    ...tsu.flatMap(n => [n + '、逃げた', n + '、進めよう', 'あと、' + n]), ...upTo(20, n => n), ...upTo(20, n => n + 'に隠れていたよ'),
    ...upTo(50, n => n).flatMap((n, i) => { const all = i + 1, bags = Math.floor(all / 10), loose = all % 10;
      return !bags ? [] : ['じゅうが、' + tsu[bags - 1] + (loose ? 'と、' + kana(loose) : '') + 'で、' + n]; }),
    ...tsu.map((x, i) => COUNTERS.ko[i + 1]), 'くりは',
    ...K.games.flatMap(g => g.levels.flatMap((x, i) => ['', '全部、最初から正解すると、'].map(gold => g.name + 'の、レベル' + (i + 1) + 'で、' + gold + '会えるよ'))),
    ...K.labs.flatMap(name => ['いち', 'に', 'さん'].map(n => name + 'の、段階' + n + 'で、会えるよ'))
  ];
}
/* who is met where: a daily sticker is never in a ball, an event's is the only limited one */
function names(){
  const daily = named([...POKEMON.dailyPool, ...POKEMON.roundTwoDailyPool, ...POKEMON.newDailyPool, ...POKEMON.roundTwoNewDailyPool]);
  const lab = slots(POKEMON.labSlots), event = slots(POKEMON.eventSlots), school = slots(POKEMON.schoolSlots);
  const everyone = [...new Set([...slots(POKEMON.slots), ...slots(POKEMON.roundTwoSlots), ...daily, ...lab, ...event, ...school])];
  return [
    ...everyone.flatMap(n => [n + '！', n + 'は、あいぼうだよ！', n + 'に、会えたね！', n + 'を、島の好きな場所に置いてね。', n + 'の番。']),
    ...named([...Object.entries(POKEMON.slots), ...Object.entries(POKEMON.roundTwoSlots)].filter(([key]) => !key.endsWith(':g')).map(([, x]) => x.id)).map(n => n + 'は、ボールの中で、待ってるよ。'),
    ...daily.map(n => n + 'の、シールだよ！'), ...lab.map(n => n + 'が、仲間になったよ！'), ...event.map(n => n + 'の、限定シールを、もらったよ！')
  ];
}

(async () => {
  const server = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  let browser;
  try{
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
    const seed = Number(args.seed || 20261229), only = args.only ? String(args.only).split(',') : null;
    // すごろく has by far the most ways to be played
    const jobs = (only || ['sugoroku', 'sugoroku', 'sugoroku', ...Object.keys(PLAYS)]).map((name, i) => ({ name, seed: seed + i }));
    const outs = [], queue = jobs.slice(); let lists = null;
    await Promise.all(Array.from({ length: PAGES }, async () => {
      for (let job; (job = queue.shift());){
        const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
        await context.route(/^https:/, r => r.abort());
        await context.addInitScript(early, job.seed);
        const page = await context.newPage(), errors = [];
        page.on('pageerror', e => errors.push('page: ' + e.message));
        await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
        await page.evaluate(setup);
        if (!lists) lists = await page.evaluate(() => ({ games: K.Games.list.map(g => ({ name: g.name, levels: g.levels.map(l => l.t) })), days: Array.from({ length: 31 }, (x, i) => K.mathYomi('1がつ' + (i + 1) + 'にち').replace('いちがつ', '')),
          events: (() => { const C = K.EventCalendar, out = new Set();
            for (const s of C.LIST){
              for (const x of ['今やっている、' + s.name + 'のイベントで、会えるよ', s.name + 'のイベントで、会えるよ', s.name + 'のイベントは、今日が最後の日だよ', '今、' + s.name + 'のイベントだよ', '次のイベントは、' + s.name, s.name + 'の、限定シールが、もらえるよ', '島に、' + s.deco.name + 'を、飾ったよ', '島に、' + s.deco.name + 'が増えたよ']) out.add(x);
              const o = C.occurrence(s, 2027); for (let d = o.first; d <= o.last; d++){ const n = C.dayName(o, d); if (n) out.add('今日は、' + n + 'だよ'); }
            }
            for (let n = 2; n <= 40; n++) out.add('あと、' + n + 'にち、だよ');
            return [...out]; })(),
          labs: ['hakaru', 'iroita', 'wakeru', 'hako', 'michi', 'tonneru'].map(id => K.Labs.stickerInfo('lab:' + id + ':0').name) }));
        const out = await page.evaluate(`(async () => { await (${PLAYS[job.name]})(performance.now() + ${SECONDS * 1000}); return result(); })()`);
        outs.push({ ...out, name: job.name, errors });
        await context.close();
      }
    }));
    const heard = new Map(), by = {};
    const add = (key, text) => { if (!heard.has(key) || (!/[。！？!?]$/.test(heard.get(key)) && /[。！？!?]$/.test(text))) heard.set(key, text); };
    for (const o of outs) for (const [key, text] of o.lines) add(key, text);
    const keyOf = text => text.replace(/\s+/g, '').replace(/[。！？!?]+$/, '');
    if (args.heard) for (const f of fs.readdirSync(args.heard).filter(f => f.endsWith('.json')))
      for (const text of JSON.parse(fs.readFileSync(path.join(args.heard, f), 'utf8'))) if (!/NaN|undefined|null|あおい|\d+がつ\d+にちは、難しかった/.test(text) && !ONLY_TESTS.has(text.replace(/\s+/g, ''))) for (const part of mathYomi(text).match(/[^。！？!?]+[。！？!?]*/g) || []){ const line = part.replace(/\s+/g, ''); if (/[\p{L}\p{N}]/u.test(keyOf(line))) add(keyOf(line), line); }
    const corpus = JSON.parse(fs.readFileSync(CORPUS, 'utf8')), known = new Set(corpus.phrases.map(p => p.key));
    const met = heard.size;
    for (const text of [...everyNumber(heard), ...names()]) if (!heard.has(keyOf(text))) heard.set(keyOf(text), text);
    /* a sentence with a name in it that is not recorded whole: its parts are wanted instead */
    const parts = new Map(), odd = [], loose = [];
    const part = (text, comma) => { const line = keyOf(mathYomi(text)).replace(/、$/, '') + (comma ? '、' : ''); if (/[\p{L}\p{N}]/u.test(line)) parts.set(line, comma ? line : line + '。'); };
    const whole = new Set(names().map(keyOf));
    for (const key of [...heard.keys()]){
      const at = !known.has(key) && !whole.has(key) && around(key);
      if (!at) continue;
      loose.push(key); heard.delete(key);
      if (at.odd){ odd.push(key); continue; }
      if (at.before) part(at.before, true);
      if (at.after && !around(at.after)) part(at.after, false);
    }
    for (const text of tails(lists)) part(text, text === 'くりは');
    for (const text of everyNumber(new Map([...parts].filter(([line]) => !line.endsWith('、'))))) part(text, false);
    for (const text of rare(lists)) part(text, text.endsWith('、'));
    for (const n of EVERY_NAME) for (const p of PARTICLES) part(n + p, true);
    for (const [line, text] of parts) if (!known.has(line) && !heard.has(line)) heard.set(line, text);
    const pieces = new Set(parts.keys()), can = sayable([...known, ...pieces]);
    for (const key of [...heard.keys()]) if (!known.has(key) && !pieces.has(key) && !whole.has(key) && can(key)) heard.delete(key);
    odd.push(...loose.filter(key => !odd.includes(key) && !can(key)));
    if (args.loose) fs.writeFileSync(args.loose, loose.join('\n') + '\n');
    const added = [...heard].filter(([key]) => !known.has(key)).map(([key, text]) => ({ key, text })).sort((a, b) => a.key.localeCompare(b.key, 'ja'));
    for (const o of outs) by[o.name] = (by[o.name] || 0) + o.lines.filter(([key]) => !known.has(key)).length;
    console.log(JSON.stringify({ met, anyPokemon: loose.length, notSayable: odd, sentences: heard.size, added: added.length, characters: added.reduce((n, x) => n + x.text.length, 0), newByPlay: by,
      failed: outs.flatMap(o => [...o.failed.map(x => o.name + ' ' + x.join(' ×')), ...o.errors.map(e => o.name + ' ' + e)]).slice(0, 40) }, null, 1));
    if (args.output) fs.writeFileSync(args.output, JSON.stringify({ added }, null, 1) + '\n');
    if (args.write){
      corpus.phrases.push(...added);
      fs.writeFileSync(CORPUS, JSON.stringify(corpus, null, 2) + '\n');
      console.log('Wrote ' + CORPUS);
    }
  } finally { if (browser) await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
