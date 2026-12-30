#!/usr/bin/env node
/* Add what しょうがっこうの さんすう (the third lap) says to the speech corpus.
 *
 * Usage: bash build.sh && node tools/collect-school-speech.cjs [--write] [--rounds=1500] [--seconds=35] [--output=path]
 * --check fails when a line has no recording (CI): it would be read by the device voice.
 * Without --write nothing in src/ is changed; --output saves the new lines for reading over.
 *
 * Its questions are put together from numbers, things and stories, so whole lines run to
 * many thousands. Sound looks a line up sentence by sentence when the whole of it has no
 * recording, so sentences are what is collected: a few thousand, and they come to an end.
 *
 * Lines already in the corpus are left exactly as they are. Run collect-speech.cjs first
 * when both are wanted: it writes the corpus afresh, and this one adds to it.
 * An isolated browser profile; never a child's records. Playwright/Chromium as elsewhere.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map(x => { const [k, v] = x.replace(/^--/, '').split('='); return [k, v == null ? true : v]; }));
const ROUNDS = Number(args.rounds || 1500), SECONDS = Number(args.seconds || 35), PAGES = 4;
const CORPUS = path.join(ROOT, 'src/voices/phrases.json');
const EXPORTS = 'SchoolPour, Progress,';
let html = fs.readFileSync(path.join(ROOT, 'dist/kazu-no-bouken.html'), 'utf8');
assert.equal(html.split(EXPORTS).length, 2, 'the exports of 99-main.js have changed');
html = html.replace(EXPORTS, 'SchoolPour, mathYomi, Progress,');

/* in the page: everything that reaches Sound.say, as sentences, spelled as they are looked up */
const setup = seed => {
  let a = seed >>> 0;
  Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const K = window.K = KazuApp, S = K.Store;
  const D = Date, begun = D.now(); window.days = 0;
  window.Date = class extends D { constructor(...x){ if (x.length) super(...x); else super(D.now() + window.days * 864e5); } static now(){ return D.now() + window.days * 864e5; } };
  window.lines = new Map(); window.whole = new Set(); window.failed = new Map(); window.clock = () => (D.now() - begun) / 1000;
  window.record = text => {
    // a board that is not drawn yet has no numbers to speak of
    if (text == null || text === '' || /NaN|undefined/.test(text)) return;
    whole.add(String(text));
    for (const part of K.mathYomi(text).match(/[^。！？!?]+[。！？!?]*/g) || []){
      const line = part.replace(/\s+/g, ''), key = line.replace(/[。！？!?]+$/, '');
      if (!/[\p{L}\p{N}]/u.test(key)) continue;
      const old = lines.get(key);
      if (!old || (!/[。！？!?]$/.test(old) && line !== key)) lines.set(key, line);
    }
  };
  window.safe = (at, fn) => { try{ return fn(); }catch(e){ const k = at + ': ' + e.message; failed.set(k, (failed.get(k) || 0) + 1); } };
  K.Sound.hush(); K.Sound.voiceOn = true; K.Sound.sfxOn = false;
  K.Sound.say = record; K.Sound.afterSpeech = fn => { fn(); return () => {}; };
  K.Session._test.intro(false); S.reset(); S.recordDiagnostic([], null);
  window.G = K.School; window.H = G._test; H.instant(true);
  window.all = s => [...document.querySelectorAll(s)];
  window.count = K.SchoolUnits.lessons.length;
  /* `out`: how many are seated; the rest have been gone through and have nobody yet */
  window.seat = (out, rest) => {
    Object.assign(S.school(), { reached: true, welcomed: true, lessons: {} });
    for (let i = 0; i < count; i++) if (i < out || rest) S.school().lessons[i] = { n: 3, b: 5, d: 1, last: [5, 0, 0], out: i < out ? 1 : 0, knew: 0 };
    S.saveSchool();
  };
  window.makes = l => ({ warm0: () => l.warm(0), warm1: () => l.warm(1), easy0: () => l.easy(0), easy1: () => l.easy(1), try: () => l.try(), find: () => l.find(),
    d0: () => l.drill(0), d1: () => l.drill(1), d2: () => l.drill(2), d3: () => l.drill(3), use: () => l.use() });
  window.hints = q => (q.hints || []).forEach(h => { const x = typeof h === 'function' ? h() : h; if (x) record(x[1] || x[0]); });
  window.through = miss => { let k = 0; for (let i = 0; i < 90 && G.state.phase === 'play'; i++){ if (['drill', 'use'].includes(G.state.stage) && k < miss && H.wrong()) k++; H.solve(); } return G.state; };
  /* 「できた」 with nothing made yet, then any button of the board, as a child does who only tries
     things, and 👀 as far as it goes: what is said about those is in no question's own words */
  window.poke = () => {
    const eye = () => { const b = document.querySelector('#school .sc-eye'); if (b && !b.hidden) b.click(); };
    all('#school .sc-ready').forEach(b => b.click());
    if (Math.random() < .5){ eye(); eye(); eye(); }
    for (let i = 0; i < 24 && G.state.phase === 'play'; i++){
      const on = all('#school .sc-stage button, #school .sc-stage [data-tap], #school .sc-controls button, #school .sc-pad button:not(.lab-key):not(.lab-choice)').filter(b => !b.disabled && b.offsetParent);
      if (!on.length) break;
      on[Math.floor(Math.random() * on.length)].dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    }
    eye(); eye(); eye();
  };
  window.result = extra => ({ lines: [...lines], whole: whole.size, failed: [...failed], ...extra });
};

/* the questions of some lessons: put together many times over, then played on the screen */
const questions = ({ ids, rounds, seconds }) => {
  seat(count);
  const late = {};
  for (const id of ids){
    const l = K.SchoolUnits.lessons[id];
    for (const [name, make] of Object.entries(makes(l))) for (let i = 0; i < rounds; i++) safe(id + name, () => {
      const before = lines.size, q = make();
      record(q.say || q.text); record(q.right);
      try{ hints(q); }catch(e){}   // some speak of the board, which is drawn only below
      if (i >= rounds * .8 && lines.size > before) late[id] = (late[id] || 0) + lines.size - before;
    });
  }
  let shown = 0;
  const from = clock();
  for (let i = 0; i === 0 || clock() - from < seconds; i++) for (const id of ids) for (const [name, make] of Object.entries(makes(K.SchoolUnits.lessons[id]))) safe(id + name + ' shown', () => {
    H.show(id, make); shown++;
    const q = H.q, hear = () => all('#school .choice-hear').forEach(b => b.click());
    hear(); hints(q);
    if (i % 4 === 3){ poke(); return; }
    if (i % 4 === 1){ // one press at a time: the hints of a question of several parts change on the way
      for (let k = 0; k < 40 && G.state.phase === 'play' && H.q === q; k++){
        hints(q); hear();
        if (!H.want) q.solve(H.api);
        else ('key' in H.want ? all('#school .lab-key').find(b => b.dataset.v === String(H.want.key)) : all('#school .lab-choice')[H.want.i]).click();
      }
      return;
    }
    if (i % 3 === 0) H.solve();
    else { H.wrong(); hear(); H.wrong(); hear(); hints(q); if (i % 3 === 2) H.wrong(); for (let k = 0; k < 4; k++){ hear(); H.solve(); } }
    hear();
  });
  return result({ late, shown });
};

/* everything around the questions, for every classmate and every number of them */
const around = () => {
  const S = K.Store, day = () => S.dayNumber();
  for (let n = 1; n <= 156; n++) record('あと、' + n + '枚だよ。');
  for (const t of K.SchoolKit.THINGS) record((t.s || t.n) + 'は、もうないよ。');
  document.body.append(G.door()); all('.school-door').at(-1).click(); all('.school-door').at(-1).remove();
  Object.assign(S.school(), { reached: true }); { const g = G.greeting(); if (g) record(g.say); } record(G.NEWS && G.NEWS.say);
  G.open(); safe('gate', () => document.querySelector('.sc-enter').click());
  for (let n = 0; n <= count; n++){
    seat(n); G.open(); G.open();
    all('.sc-mapbtn').slice(0, 1).forEach(b => b.click()); all('#school .sc-lesson.shut').forEach(b => b.click());
  }
  for (let i = 0; i < count; i++) for (const miss of [0, 1, 2, 5]) safe('lesson ' + i, () => {
    seat(i); G.openLesson(i); record((G.stickerInfo(G.stickerKey(i)) || {}).say);
    H.start('lesson', i); H.wrong(); through(miss);
    G.openLesson(i); record((G.stickerInfo(G.stickerKey(i)) || {}).say); G.open();
    if (G.mateState(i) === 'ball'){ H.start('lesson', i); through(1); days++; G.openLesson(i); G.open(); H.start('check', i); through(2); days++; H.start('check', i); through(miss === 2 ? 0 : 1); G.openLesson(i); }
    if (G.mateState(i) === 'out'){ H.start('lesson', i); through(1); }
    days++;
  });
  for (const l of K.SchoolUnits.lessons) if (l.known) for (const miss of [0, 1, 3]) safe('knew ' + l.id, () => { seat(l.id); H.start('knew', l.id); through(miss); days++; });
  for (let u = 0; u < G.PLACES.length; u++) for (const miss of [0, 1, 2, 3, 4, 5]) safe('unit ' + u, () => { seat(count); if (miss === 0) delete S.school().units[u]; H.start('unit', u); through(miss); days++; });
  // three misses: one step down, and back to the same question
  safe('steps', () => { seat(count); H.start('lesson', 3); while (G.state.stage !== 'drill') H.solve(); H.wrong(); H.wrong(); H.wrong(); H.solve(); H.solve(); });
  safe('photo', () => {
    seat(count); for (let u = 0; u < G.PLACES.length; u++) S.school().units[u] = { n: 1, b: 5, d: 1 }; G.open(); G.photo(); for (let i = 0; i < 4; i++) document.querySelector('.sc-call').click();
    document.querySelector('.sc-shoot').click(); all('#school .topbar .btn-round')[0].click(); G.photo();
  });
  return result({ day: day() });
};

/* the pieces of what is spoken, as the source has them; one that was never heard is a flow missed here */
function spokenPieces(){
  const out = new Map();
  for (const file of fs.readdirSync(path.join(ROOT, 'src/js')).filter(f => /^89-school/.test(f))){
    const source = fs.readFileSync(path.join(ROOT, 'src/js', file), 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, ' ');
    for (const [, text] of source.matchAll(/'((?:[^'\\\n]|\\.)*)'/g))
      // the words on the screen are spaced; the spoken ones are not, and have 、 and 。
      if (/[、。]/.test(text) && !/\s/.test(text) && /[぀-ヿ]{2}/.test(text)) out.set(text, file);
  }
  return out;
}

/* A sentence with one number in it was met with most of its numbers; here it gets the rest.
   Taken from the lines themselves, so that a new thing to count needs nothing here. */
const NUMBERS = { plain: 'ゼロ|いち|に|さん|よん|ご|ろく|なな|はち|きゅう|じゅう', ko: 'いっこ|にこ|さんこ|よんこ|ごこ|ろっこ|ななこ|はっこ|きゅうこ|じゅっこ' };
function everyNumber(heard){
  const out = [], ko = NUMBERS.ko.split('|');
  for (const text of heard.values()){
    const m = new RegExp('^([^、]+が、)(' + NUMBERS.ko + ')([。！？]*)$').exec(text);
    if (m) for (const n of ko) out.push(m[1] + n + m[3]);
  }
  const digit = NUMBERS.plain.split('|');
  for (let n = 1; n <= 99; n++){
    const t = Math.floor(n / 10), u = n % 10;
    out.push((t ? (t > 1 ? digit[t] : '') + 'じゅう' : '') + (u ? digit[u] : ''));
  }
  for (const [i, n] of ko.entries()) out.push('いま、' + n + 'だよ。', 'いま、' + digit[i + 1] + 'だよ。');
  for (let n = 11; n <= 20; n++) out.push('いま、' + (n === 20 ? 'にじゅう' : 'じゅう' + digit[n - 10]) + 'だよ。');
  return out;
}

(async () => {
  const server = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  let browser;
  try{
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
    const run = async (seed, fn, arg) => {
      const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      await context.route(/^https:/, r => r.abort());
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push('page: ' + e.message));
      await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
      await page.evaluate(setup, seed);
      const out = await page.evaluate(fn, arg);
      await context.close();
      return { ...out, errors };
    };
    const seed = Number(args.seed || 20261228);
    const first = await run(seed, around);
    const rest = await Promise.all(Array.from({ length: PAGES }, (x, p) => run(seed + p + 1, questions,
      { ids: Array.from({ length: 40 }, (y, i) => i).filter(i => i % PAGES === p), rounds: ROUNDS, seconds: SECONDS })));
    const heard = new Map();
    for (const r of [first, ...rest]) for (const [key, text] of r.lines) if (!heard.has(key) || !/[。！？!?]$/.test(heard.get(key))) heard.set(key, text);
    for (const text of everyNumber(heard)){ const key = text.replace(/[。！？]+$/, ''); if (!heard.has(key)) heard.set(key, text); }
    const corpus = JSON.parse(fs.readFileSync(CORPUS, 'utf8')), known = new Set(corpus.phrases.map(p => p.key));
    const added = [...heard].filter(([key]) => !known.has(key)).map(([key, text]) => ({ key, text })).sort((a, b) => a.key.localeCompare(b.key, 'ja'));
    const everything = [...heard.values()].join('\n'), unheard = [...spokenPieces()].filter(([text]) =>
      text.split(/[。！？]/).some(x => x.replace(/^、|、$/g, '').length > 1 && !everything.includes(x)));
    /* whole sentences only an unlucky order of taps would bring out: recorded all the same */
    const sure = unheard.filter(([text, file]) => file !== '89-school.js' && !/^[、。はがをに]/.test(text) && /。$/.test(text));
    for (const [text] of sure) for (const line of text.match(/[^。！？]+[。！？]*/g)){ const key = line.replace(/[。！？]+$/, '');
      if (!heard.has(key) && !known.has(key)){ heard.set(key, line); added.push({ key, text: line }); } }
    const report = { sentences: heard.size, known: heard.size - added.length, added: added.length, characters: added.reduce((n, x) => n + x.text.length, 0),
      shown: rest.reduce((n, r) => n + r.shown, 0), stillNewAtTheEnd: Object.assign({}, ...rest.map(r => r.late)),
      failed: [first, ...rest].flatMap(r => [...r.failed.map(x => x.join(' ×')), ...r.errors]).slice(0, 20), unheard: unheard.map(([text, file]) => file + ' ' + text) };
    console.log(JSON.stringify(report, null, 1));
    if (args.output) fs.writeFileSync(args.output, JSON.stringify({ added }, null, 1) + '\n');
    if (args.check && (added.length || report.failed.length)){
      console.log('FAIL not in the corpus: ' + added.map(x => x.text).join(' ') + ' ' + report.failed.join(' '));
      process.exitCode = 1;
    }
    if (args.write){
      corpus.phrases.push(...added);
      fs.writeFileSync(CORPUS, JSON.stringify(corpus, null, 2) + '\n');
      console.log('Wrote ' + CORPUS);
    }
  } finally { if (browser) await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
