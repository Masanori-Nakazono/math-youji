#!/usr/bin/env node
'use strict';
/* The review of 2026-12-26 (a designer and an engineer): the findings again, against the
   built page, in an isolated browser profile. Never use a child's records.
   Also what no test noticed when it was broken on purpose: that exactly one answer of a
   question is right, and that stars, friendships and albums never go backwards.
   Usage: node tools/test-review-fixes-14.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures;
   REVIEW_DIST=file tries another build, to see that these checks fail on the old one;
   REVIEW_ONLY=name runs one of them) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.REVIEW_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const shots = process.env.REVIEW_SCREENSHOTS;

/* a voice with a length (145ms a kana), `speed` times as fast; `spoken` has what reached it */
const VOICE = speed => {
  const st = window.setTimeout.bind(window);
  window.spoken = []; let cur = null;
  window.SpeechSynthesisUtterance = class { constructor(t){ this.text = t; this.rate = 1; } };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => [{ name: 'Kyoko', lang: 'ja-JP', voiceURI: 'k', localService: true }],
    speak(u){ if (!u.text.trim()) return; const me = { u }; spoken.push(u.text); cur = me;
      me.id = st(() => { if (cur === me) cur = null; if (u.onend) u.onend(); }, (u.text.length * 145 + 150) / speed); },
    cancel(){ if (!cur) return; const me = cur; cur = null; clearTimeout(me.id); if (me.u.onerror) me.u.onerror(); },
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
      reducedMotion: o.motion ? 'no-preference' : 'reduce', serviceWorkers: 'block' });
    await ctx.route(/^https:\/\/(?!fonts\.(googleapis|gstatic)\.com\/)/, r => r.abort());
    if (o.voice) await ctx.addInitScript(VOICE, 1);
    if (o.date) await ctx.addInitScript(DAY, o.date);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(voice => {
      const K = window.K = KazuApp; K.Sound.hush(); K.Sound.voiceOn = !!voice; K.Sound.sfxOn = false;
      window.T = K.Session._test; T.intro(false); K.Store.reset(); K.Store.recordDiagnostic([], null);
      window.heard = [];
      if (voice){ K.Sound.voiceId = 'device:auto'; K.Store.setPref('voiceId', 'device:auto'); }
      else { K.Sound.say = t => heard.push(t); K.Sound.afterSpeech = f => { f(); return () => {}; }; }
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)];
      window.sleep = ms => new Promise(r => setTimeout(r, ms));
      window.until = async (f, n = 200) => { for (let i = 0; i < n; i++){ if (f()) return true; await sleep(50); } return false; };
      window.flush = (n = 10) => { for (let k = 0; k < n && T.pending; k++) T.flushTimers(); };
      window.find = async (id, l, ok) => { for (let i = 0; i < 900; i++){ K.Session.startLevel(K.Games.byId[id], l); if (!ok || ok()){ await sleep(80); return; } } throw new Error('never: ' + id + l); };
      window.eye = () => all('#play button').find(b => /👀/.test(b.textContent)).click();
      window.press = re => { const b = all('button').find(b => b.offsetParent && re.test(b.textContent)); if (!b) throw new Error('no button ' + re); b.click(); };
      window.lab = (id, s) => { const L = K.Labs._test; L.instant(true); L.start(id, s); return L; };
      window.unlock = () => { K.Games.list.forEach(g => [0, 1, 2].forEach(i => { const k = g.id + ':' + i; K.Store.data.stars[k] = 3; K.Store.data.plays[k] = 1; K.Store.addSticker(k); }));
        K.Store.data.sugorokuPlays = [K.Store.dayNumber(), 50]; };
      window.seed = n => { let a = n >>> 0; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
      window.finish = () => { for (let i = 0; i < 60 && K.UI.currentName() === 'play'; i++){ T.forceCorrect(); flush(); } };
      window.mids = s => all(s).map(x => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      // the whole first lap but one sticker
      window.allBut = skip => { const S = K.Store; unlock(); S.setPref('transferReached', true);
        K.Rounds.rewardKeys().forEach(k => { if (k === skip) return;
          if (k.startsWith('treasure:')){ if (!S.data.treasures.includes(k.slice(9))) S.data.treasures.push(k.slice(9)); } else S.addSticker(k);
          if (S.isPending(k)) S.confirmSticker(k); }); return K.Rounds.progress(1).missing; };
    }, o.voice);
    return page;
  };
  const snap = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, 'r14-' + name + '.png') }); };
  const run = async (o, f, arg, name) => { const page = await open(o); const r = await page.evaluate(f, arg); if (name) await snap(page, name); await page.context().close(); return r; };
  const LAP = /ぜんぶ そろったよ！ ２しゅうめが ひらいたよ/;

  const tests = {
    /* every choice of the same question is pressed in turn: one is right, never two or none */
    oneRight: async () => {
      const levels = await run({}, () => K.Games.list.flatMap(g => [0, 1, 2].map(i => [g.id, i])));
      const parts = [0, 1, 2, 3].map(p => levels.filter((x, i) => i % 4 === p));
      const rs = await Promise.all(parts.map(part => run({}, async part => {
        unlock(); const out = { n: 0, bad: [], levels: 0 }, random = Math.random;
        const cand = () => { const c = all('#play .choices .choice, #play .choices .pickset, #play .choices .plate, #play .choices .clock-choice').filter(b => !b.disabled && b.offsetParent);
          return c.length > 1 ? c : all('#play .playfield .plate, #play .playfield .qi, #play .playfield .mrow, #play .playfield .vessel').filter(b => b.offsetParent && (b.tabIndex >= 0 || b.getAttribute('role') === 'button')); };
        for (const [id, li] of part){
          let here = 0;
          for (let s = 0; s < 10; s++){
            const make = () => { seed(7000 + s * 31 + li * 7 + id.length * 131); K.Session.startLevel(K.Games.byId[id], li); flush(8); return T.item + (q('#play .prompt .txt') || {}).textContent; };
            K.Store.data.facts = {}; const was = make(), n = cand().length, ok = [];
            // any answer is right in these, or it takes more than one tap
            if (n < 2 || /^(make|ordinal:ovc:ko|measure:order|g1pair:|bond:ways|pattern:create|g1set:(own|make)|ten:(pair|three)|g1shiki:make)/.test(T.item)) continue;
            let same = true;
            for (let j = 0; j < n && same; j++){ K.Store.data.facts = {}; if (make() !== was){ same = false; break; } const d = cand()[j]; if (!d){ same = false; break; }
              d.click(); if (T.mistakes === 0 && (T.locked || T.idx > 0 || d.classList.contains('correct'))) ok.push(j); }
            if (!same) continue;
            here++; out.n++; if (ok.length !== 1) out.bad.push(id + ' L' + (li + 1) + ' ' + was + ' right: ' + ok.length + ' of ' + n);
          }
          if (here) out.levels++;
        }
        Math.random = random; return out;
      }, part)));
      const n = rs.reduce((a, r) => a + r.n, 0), lv = rs.reduce((a, r) => a + r.levels, 0), bad = rs.flatMap(r => r.bad);
      assert.deepEqual(bad.slice(0, 5), []); assert.ok(n > 200 && lv > 30, n + ' questions, ' + lv + ' levels');
    },
    /* the questions answered with more than one tap */
    oneRightMade: async () => {
      const r = await run({}, async () => {
        unlock(); const out = {};
        await find('ten', 2, () => /^ten:pair/.test(T.item)); let cs = all('#play .choices .choice');
        const two = cs.flatMap(a => cs.filter(b => b !== a).map(b => [a, b])).find(([a, b]) => Number(a.textContent) + Number(b.textContent) === 9)
          || [cs[0], cs.find(b => b !== cs[0] && Number(b.textContent) + Number(cs[0].textContent) !== 10)];
        two.forEach(b => b.click()); out.pair = [T.mistakes, T.locked];
        for (let near = 0, i = 0; near < 3 && i < 200; i++){ await find('ten', 2, () => /^ten:pair/.test(T.item)); cs = all('#play .choices .choice');
          const nine = cs.flatMap(a => cs.filter(b => b !== a).map(b => [a, b])).find(([a, b]) => Number(a.textContent) + Number(b.textContent) === 9); if (!nine) continue;
          near++; nine.forEach(b => b.click()); if (!T.mistakes || T.locked) out.nine = 'nine was taken for ten'; }
        // half past, and the clock that shows the same hour without the half
        const half = () => { const m = /pick:(\d+):(\d+)/.exec(T.item || ''); return m && q('#play .clock-choice[data-t="' + m[1] + ':' + (30 - m[2]) + '"]'); };
        await find('clock', 1, half); half().click(); out.half = [T.mistakes, T.locked];
        await find('clock', 2, () => /^clock:set:/.test(T.item)); const goal = Number(T.item.split(':')[2]), at = () => Number(q('#play .clock-readout').textContent.match(/\d+/)[0]);
        for (let i = 0; i < 13 && at() !== goal % 12 + 1; i++) press(/1じ すすめる/); press(/これで いい/); out.after = [T.mistakes, T.locked];
        press(/1じ もどす/); press(/これで いい/); out.at = [T.mistakes, T.locked];
        // うえ：ひろさ the sheet with more squares, counted here one by one
        const L = lab('hakaru', 2); out.grid = 0; out.gridBad = 0;
        for (let i = 0; i < 400 && out.grid < 25; i++){ L.start('hakaru', 2); for (let k = 0; k < 7; k++){ if (q('.hk-grid')) { out.grid++; const n = s => all('.hk-grid [data-sheet="' + s + '"] rect').length;
          const m = K.Labs.state.i, right = n('a') > n('b') ? 0 : 1; heard.length = 0; L.choose(1 - right); if (/広いね！/.test(heard.join())) out.gridBad++; heard.length = 0; L.choose(right); if (!/広いね！/.test(heard.join())) out.gridBad++; break; }
          L.solve(); await sleep(1); if (!K.Labs.state) break; } }
        // いろいた: the same number of pieces in the wrong places is not the おてほん
        out.move = 0; out.moveBad = 0;
        for (let i = 0; i < 12; i++){ L.start('iroita', 2); const Q = L.q, [x, y] = Q.placed[0]; Q.lift(0); if (!Q.put(x, y)) continue; out.move++; if (all('.lab-key').length) out.moveBad++; }
        return out;
      });
      assert.deepEqual(r.pair, [1, false]); assert.equal(r.nine, undefined); assert.deepEqual(r.half, [1, false], 'half past was the hour'); assert.deepEqual(r.after, [1, false], 'an hour late was right'); assert.equal(r.at[1], true);
      assert.ok(r.grid >= 5, 'no squares to count ' + r.grid); assert.equal(r.gridBad, 0); assert.ok(r.move > 5); assert.equal(r.moveBad, 0, 'the pieces were taken for the おてほん');
    },
    /* nothing the child has is ever taken back, by a worse day or by reading a copy in */
    neverLess: async () => {
      const r = await run({}, () => {
        const S = K.Store, out = {}, copy = f => { const d = JSON.parse(S.exportText()); f(d.data || d); return JSON.stringify(d); };
        S.recordLevel('count', 0, 3, 8, 8); S.recordLevel('count', 0, 1, 4, 8); out.stars = S.stars('count', 0);
        S.addSticker('count:0'); S.addBond('count:0', 9); const day = S.dayNumber();
        const EV = 'event:setsubun:2026:0'; S.data.eventDays = { [EV]: 10 }; S.data.sugorokuPlays = [day, 1]; S.data.growth = { marks: [{ id: 'x:1', d: 100, k: 'then', t: 'x' }], months: {}, news: 0 };
        S.importText(copy(d => { d.bond['count:0'] = 2; d.stars['count:0'] = 2; d.sugorokuPlays = [day, 9]; d.eventDays = { [EV]: 20 }; d.growth.marks = [{ id: 'x:1', d: 200, k: 'then', t: 'x' }]; }), 'merge');
        out.merged = [S.data.bond['count:0'], S.stars('count', 0), S.data.sugorokuPlays[1], (S.data.growth.marks[0] || {}).d, S.data.eventDays[EV]];
        S.importText(copy(d => { d.bond['count:0'] = 12; d.growth.marks = [{ id: 'x:1', d: 50, k: 'then', t: 'x' }]; }), 'merge');
        out.more = [S.data.bond['count:0'], (S.data.growth.marks[0] || {}).d]; return out;
      });
      assert.equal(r.stars, 3, 'a worse day took stars away'); assert.deepEqual(r.merged, [9, 3, 1, 100, 10], 'a copy took something back, or gave games back'); assert.deepEqual(r.more, [12, 50]);
    },
    /* a ball that stayed shut on another day is what おすすめ goes back for */
    backForIt: async () => {
      const r = await run({ date: '2026-12-26T16:00:00' }, () => { const S = K.Store, at = () => { const n = K.Diagnostic.nextUncleared(); return n && n.gameId + ':' + n.levelIndex; }; const first = at(), [g, l] = first.split(':'); S.recordLevel(g, +l, 1, 4, 8); S.addPending(first); const then = at();
        window.later = 864e5; S.data.pending[first][2] = 1; return [first, then, S.checkFailed(first), at()]; });
      assert.notEqual(r[1], r[0]); assert.equal(r[2], true); assert.equal(r[3], r[0]);
    },
    /* the numbers of 1たい1 are read, and do not cover the picture under them */
    tags: async () => {
      const r = await run({}, async () => { unlock(); await find('g1pair', 1); for (let g = 0; g < 14; g++){ const R = all('#play .pairrow').map(x => [...x.children].filter(y => y.matches('.pairitem:not(.paired):not(.leftover)'))); if (R.length < 2 || !R[0].length || !R[1].length) break; R[0][0].click(); R[1][0].click(); }
        await until(() => q('#play .leftover'), 40); flush(); eye(); await sleep(30); eye(); await until(() => q('#play .pairitem > .ctag'), 60); return all('#play .pairitem > .ctag').map(t => { const a = t.getBoundingClientRect(), b = t.parentElement.getBoundingClientRect(); return a.width * a.height / (b.width * b.height); }); });
      assert.ok(r.length, 'no numbers'); assert.ok(Math.max(...r) < .35, 'covering ' + r[0]);
    },
    /* 1. a mistake does not send every picture somewhere else; turning the iPad may */
    stay: async () => {
      for (const [w, h] of [[820, 1180], [744, 1133], [1180, 820]]){
        const r = await run({ w, h, motion: true }, async () => { unlock(); const out = { n: 0, moved: 0, most: 0 };
          for (let i = 0; i < 9; i++){ await find('count', 2, () => all('#play .objfield .obj').length > 9); await sleep(350); const a = mids('#play .objfield .obj');
            const b = all('#play .objfield .obj')[0]; b.click(); press(/できた/); await sleep(700); const c = mids('#play .objfield .obj'); out.n++;
            const far = Math.max(...a.map((p, k) => Math.hypot(p[0] - c[k][0], p[1] - c[k][1]))); out.most = Math.max(out.most, far); if (far > 60) out.moved++; } return out; });
        assert.equal(r.moved, 0, w + ': pictures moved in ' + r.moved + ' of ' + r.n + ', ' + Math.round(r.most) + 'px');
      }
    },
    /* 3. the wrong picture shakes where it is */
    shake: async () => {
      const r = await run({ motion: true }, async () => { unlock(); const out = [];
        for (let i = 0; i < 5; i++){ await find('g1set', 0, () => all('#play .obj').length > 4 && !q('#play .choices .choice')); await sleep(400); const os = all('#play .obj'), a = mids('#play .obj'), size = parseFloat(getComputedStyle(os[0]).fontSize);
          for (let k = 0; k < os.length; k++){ os[k].click(); if (os[k].classList.contains('notmine')){ let far = 0; for (let f = 0; f < 14; f++){ await sleep(20); const c = mids('#play .obj')[k]; far = Math.max(far, Math.hypot(c[0] - a[k][0], c[1] - a[k][1])); } out.push(far / size); break; } } }
        return out; });
      assert.ok(r.length, 'no wrong picture was found'); assert.ok(Math.max(...r) < .6, 'it flew ' + r.map(x => x.toFixed(2)));
    },
    /* 2. measured while it pops, the board was drawn small and stayed small */
    shrink: async () => {
      // measured on purpose in the middle of a pop: the size must be the one it has at rest
      for (const [w, h] of [[1133, 744], [820, 1180]]){
        const r = await run({ w, h, motion: true }, async () => { unlock(); const out = [];
          for (const [id, l] of [['seq', 0], ['g1pair', 1], ['measure', 0], ['compare', 0]]){ await find(id, l); await sleep(1200);
            const f = all('#play *').find(e => e.style && e.style.getPropertyValue('--u')); if (!f) continue; const u = () => parseFloat(f.style.getPropertyValue('--u'));
            K.UI.fitPlayfield(f); const rest = u(), pops = all('#play .playfield > *').map(x => x.animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1.7)', offset: .9 }, { transform: 'none' }], { duration: 4000 }));
            await sleep(50); K.UI.fitPlayfield(f); out.push([id, u() / rest, pops.length]); pops.forEach(a => a.cancel()); }
          return out; });
        assert.ok(r.length >= 3 && r.every(x => x[2]), 'nothing was measured: ' + JSON.stringify(r)); r.forEach(x => assert.ok(Math.abs(x[1] - 1) < .03, x[0] + ' ' + w + ': ' + x[1].toFixed(2) + ' of its size'));
      }
    },
    /* 4. (on Safari's engine) the cards stay square, and clear of the line under them */
    shapes: async () => {
      const r = await run({}, async () => { unlock(); await find('shape', 0); const bs = all('#play .shapebtn'), s = getComputedStyle(bs[0]);
        return { min: [s.minWidth, s.minHeight], off: Math.max(...bs.map(b => { const r = b.getBoundingClientRect(); return Math.abs(r.width - r.height); })) }; });
      assert.deepEqual(r.min, ['0px', '0px']); assert.ok(r.off < 2);
    },
    /* 5, 6, 18. an answer in words can be heard */
    hear: async () => {
      const r = await run({}, async () => {
        unlock(); const S = K.Sugoroku, G = S._test, out = {}; S.open(); G.instant(true);
        const listen = s => all(s + ' .choice-hear').filter(b => b.offsetParent).map(b => { heard.length = 0; b.click(); return heard.join(); });
        G.start(20, 'family', 'one', '', { play: 'river' }); await sleep(40); G.water([2, 3, 4]); G.kind(q('.sg-kind.pickable').dataset.kind); await sleep(20); G.go(); await sleep(20); if (S.state.phase !== 'sure') press(/サイコロを ふる/); await sleep(40);
        out.sure = listen('.sg-sure'); out.phase = S.state.phase;
        out.wide = all('.sg-sure .sg-hear').every(x => { const b = x.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; });
        G.start(20, 'kazu', 'one', '', { watch: true }); G.clearPokes(); G.ask(false); G.at(0, 1); G.at(1, 4);
        // the child moves one square; かずぴょん rolls 3 and counts the square it is on
        G.slip('here'); G.roll(1); G.force(3); for (let i = 0; i < 80 && S.state.phase !== 'watch'; i++){ if (q('.sg-sq.next')) q('.sg-sq.next').click(); await sleep(30); }
        const w = S.state.watch; G.judge(false); await sleep(40); G.tap(w.path[w.path.length - 1]); await until(() => q('[data-why]'), 40);
        out.why = listen('.sg-watch:not(.sg-sure)');
        const L = lab('michi', 0); for (let i = 0; i < 40 && !(L.q && L.q.kind === 'where'); i++){ L.solve(); await sleep(5); }
        await sleep(40); out.where = all('.lab-choice').map(b => b.textContent.trim()); out.whereSaid = listen('#lab');
        await find('compare', 1, () => /conserve/.test(T.item)); flush(); await until(() => q('#play .choice-hear')); out.same = listen('#play'); return out;
      });
      assert.equal(r.phase, 'sure', JSON.stringify(r)); assert.deepEqual(r.sure, ['絶対、落ちない。', '落ちるかも。', '絶対、落ちる。']); assert.ok(r.wide);
      assert.equal(r.why.length, 2, JSON.stringify(r)); assert.equal(r.where.length, 3); assert.equal(r.whereSaid.length, 3); assert.ok(r.whereSaid.every(x => x.length > 3));
      assert.deepEqual(r.same, ['同じ。', '変わった。']);
    },
    /* 7. circles that look alike to a colour-blind child are never in one question */
    colours: async () => {
      const r = await run({}, () => { unlock(); const out = []; for (let i = 0; i < 360; i++){ K.Session.startLevel(K.Games.byId.pattern, i % 3); const t = q('#play').textContent;
        if (['🔴', '🟢', '🟠'].filter(x => t.includes(x)).length > 1 || (t.includes('🔵') && t.includes('🟣'))) out.push(T.item); } return out; });
      assert.deepEqual(r, []);
    },
    /* 8, 12. what the voice says of two Pokémon, and of a ball that stayed shut */
    balls: async () => {
      const r = await run({ date: '2026-12-26T16:00:00' }, async () => {
        const S = K.Store, out = {}; ['bond', 'numeral'].forEach(g => { S.data.stars[g + ':0'] = 1; S.addPending(g + ':0'); }); S.markIntroduced('bond', 0); S.markIntroduced('numeral', 0);
        const go = async miss => { window.later = (window.later || 0) + 864e5; heard.length = 0; K.Session.startLevel(K.Games.byId.count, 0); const key = T.planChecks[0]; out.checks = T.planChecks.filter(Boolean).length;
          for (let i = 0; i < 40 && K.UI.currentName() === 'play'; i++){ const wrong = miss ? T.planChecks[T.idx] : T.idx > 3 && T.idx < 7; if (miss && wrong) eye(); else if (wrong) { const b = all('#play .choices .choice, #play .choices .plate, #play .playfield .plate').find(b => { const n = T.mistakes; b.click(); return T.mistakes > n; }); void b; } T.forceCorrect(); flush(); }
          await sleep(60); return { key, name: K.stickerFor(key), wait: (q('#result .ball-waiting') || {}).textContent || '', said: heard.join('') }; };
        out.shut = await go(true); out.open = await go(false); return out;
      });
      assert.ok(r.checks >= 3); assert.ok(r.shut.wait.includes(r.shut.name), JSON.stringify(r.shut)); assert.match(r.shut.said, new RegExp(r.shut.name + 'は、ボールの中で、待ってるよ'));
      const s = r.open.said, out = s.indexOf('出てきたね'), into = s.indexOf('ボールに入ったよ'); assert.ok(out >= 0, s); if (into >= 0) assert.ok(s.slice(out, into).includes('シールだよ'), s);
      assert.equal(r.open.wait, '');
    },
    /* 13. the last of the 156 stickers is news wherever it comes from, and only once */
    lap: async () => {
      const level = await run({ date: '2027-03-20T16:00:00' }, async () => { const left = allBut('clock:2:g'); K.Session.startLevel(K.Games.byId.clock, 2); finish(); await sleep(60);
        const a = [left, q('#result').textContent, heard.join('')]; heard.length = 0; K.Session.startLevel(K.Games.byId.clock, 2); finish(); await sleep(60); return a.concat(q('#result').textContent); }, null, 'lap');
      assert.deepEqual(level[0], ['clock:2:g']); assert.match(level[1], LAP); assert.match(level[2], /２周目が、開いたよ/); assert.doesNotMatch(level[3], LAP);
      const chest = await run({ date: '2027-03-20T16:00:00' }, async () => { const k = K.Rounds.rewardKeys().find(k => k.startsWith('treasure:')); const left = allBut(k); K.Treasures.open(k.slice(9)); q('.treasure-open').click(); await sleep(40); return [left.length, q('#treasure').textContent, heard.join('')]; });
      assert.equal(chest[0], 1); assert.match(chest[1], LAP); assert.match(chest[2], /２周目が、開いたよ/);
      const story = await run({ date: '2027-03-20T16:00:00' }, async () => { const k = K.Rounds.rewardKeys().find(k => /^transfer/.test(k)); const left = allBut(k); K.TransferAdventure.open(); q('[data-mission="' + (k.match(/\d+/) || [0])[0] + '"]').click(); await sleep(40);
        for (let i = 0; i < 5; i++){ const n = q('#transfer .transfer-prompt').textContent.match(/\d+/g).map(Number); for (let j = 0; j < n[1] - n[0]; j++) all('#transfer .transfer-controls .btn')[1].click(); q('.transfer-check').click(); await sleep(20); q('.transfer-next').click(); await sleep(20); }
        return [left.length, q('#transfer').textContent, heard.join('')]; });
      assert.equal(story[0], 1); assert.match(story[1], LAP); assert.match(story[2], /２周目が、開いたよ/);
    },
    /* 9. the dotted おてほん keeps its shape wherever the building stands, and following it is right */
    model: async () => {
      const r = await run({}, async () => { const out = { n: 0, bad: [] }; const L = lab('hako', 2);
        for (let i = 0; i < 60 && out.n < 24; i++){ L.start('hako', 2); for (let g = 0; g < 6 && L.q && (L.q.kind !== 'build' || new Set(L.q.plan.p.map(p => p[1])).size < 2); g++){ L.solve(); await sleep(1); } const Q = L.q; if (!Q || Q.kind !== 'build') continue;
          const shape = l => { const x0 = Math.min(...l.map(p => p[0])), y0 = Math.min(...l.map(p => p[1])); return l.map(p => (p[0] - x0) + ',' + (p[1] - y0)).sort().join(' '); };
          const at = s => all(s).map(x => { const b = x.getBoundingClientRect(); return [Math.round(b.left / 3), Math.round(b.top / 3)]; });
          Q.select(Q.plan.p[0][0]); for (let c = 9; c > 0 && !Q.placed.length; c--) Q.drop(c); if (!Q.placed.length) continue; Q.judge(); out.n++;
          const g = all('.hk3-ghost'); if (g.length !== Q.plan.p.length){ out.bad.push('pieces ' + g.length); continue; }
          const xs = new Set(at('.hk3-ghost').map(p => p[0])).size, want = new Set(Q.plan.p.map(p => p[1])).size; if (xs < want) out.bad.push('squeezed ' + xs + ' of ' + want); }
        return out; });
      assert.ok(r.n > 8, 'only ' + r.n); assert.deepEqual(r.bad, []);
    },
    /* 20. a tape too short is not「はみだしたら」 */
    tape: async () => {
      const r = await run({}, async () => { const L = lab('hakaru', 0), out = []; for (let i = 0; i < 24; i++){ L.start('hakaru', 0); if (!/たての ぼうと よこの ぼう/.test(q('#lab').textContent)) continue; heard.length = 0; const a = all('.lab-choice'); a[0].click(); if (/長いね/.test(heard.join())) continue; a[0].click(); out.push(heard.join('')); } return out; });
      assert.ok(r.length, 'the two sticks never came'); r.forEach(t => assert.match(t, /足りなかったら/, t));       // たて was wrong: よこ is the longer
    },
    /* 10, 24, 25, 30. すごろく */
    sugoroku: async () => {
      const r = await run({}, async () => { unlock(); const S = K.Sugoroku, G = S._test, out = {}; S.open(); G.instant(true);
        const st = () => q('#sugoroku .sg-status').textContent;
        G.start(20, 'kazu', 'one', '', { play: 'goal', way: 'home', ask: true }); G.clearPokes(); G.at(1, 3); G.at(0, 15); G.ask(true); G.force(2); q('.sg-die').click(); for (let i = 0; i < 30 && S.state.phase !== 'predict'; i++){ if (q('.sg-sq.next')) q('.sg-sq.next').click(); G.force(3); await sleep(40); }
        out.asked = S.state.phase; heard.length = 0; const seen = []; G.predict(0); for (let i = 0; i < 40; i++){ seen.push(st()); await sleep(20); } out.zero = seen.concat(heard).join('|');
        for (const n of [50, 20]){ S.open(); press(/ゴールまで/); press(n === 50 ? /1→50/ : /1→20/); await sleep(20); heard.length = 0; press(/みんなで/); out['crowd' + n] = [(q('.sg-offnote') || {}).textContent || '', heard.join('')]; }
        G.start(20, 'family', 'one', '', { play: 'treasure', cup: 10 }); await sleep(30); G.order(0); await sleep(30); for (const k of [2, 2, 2, 2, 1]){ G.take(k); await sleep(30); } G.flag(); G.flag(); out.flag = st(); return out; });
      assert.equal(r.asked, 'predict'); assert.match(r.zero, /当たり！/, r.zero.slice(-200)); assert.match(r.crowd50[0], /1→20/); assert.match(r.crowd50[1], /30まで/); assert.equal(r.crowd20[0], ''); assert.match(r.flag, /あと 1マス/);
      for (const [w, h] of [[375, 744], [375, 810], [440, 820]]){ const edge = await run({ w, h }, async () => { unlock(); K.Sugoroku.open(); await sleep(80); return all('.sg-play-tabs .btn').map(b => b.getBoundingClientRect()).filter(b => b.left < 0 || b.right > innerWidth).length; }); assert.equal(edge, 0, w + ': tabs cut at the sides'); }
    },
    /* 11. a check on another day never asks the question that any tap answers */
    checkAsks: async () => {
      const r = await run({ date: '2026-12-26T16:00:00' }, async () => { unlock(); const S = K.Store, out = { n: 0, tap: 0 };
        for (let i = 0; i < 12; i++){ S.data.stickers = S.data.stickers.filter(k => !/^g1pair:2/.test(k)); S.data.stars['g1pair:2'] = 1; S.markIntroduced('g1pair', 2); S.addPending('g1pair:2'); window.later = (window.later || 0) + 864e5; K.Session.startLevel(K.Games.byId.count, 0); if (T.planChecks[0] !== 'g1pair:2') continue; out.n++;
          for (let g = 0; g < 14; g++){ const R = all('#play .pairrow').map(x => [...x.children].filter(y => y.matches('.pairitem:not(.paired):not(.leftover)'))); if (R.length < 2 || !R[0].length || !R[1].length) break; R[0][0].click(); R[1][0].click(); } flush(); if (q('#play .pairslot')) out.tap++; }
        return out; });
      assert.ok(r.n >= 8, 'no checks: ' + r.n); assert.equal(r.tap, 0);
    },
    /* 14, 15. しきに かこう: a sentence is a line, and what came is one group */
    stories: async () => {
      for (const [w, h] of [[820, 1180], [1180, 820]]){ const r = await run({ w, h }, async () => { unlock(); const out = { n: 0, bad: [] }; const rows = x => { const g = document.createRange(); g.selectNodeContents(x); return new Set([...g.getClientRects()].map(b => Math.round(b.top / 6))).size; };
        for (let i = 0; i < 12; i++){ await find('g1shiki', 1); const last = all('#play .storycard .one').pop(); out.n++; if (!last || rows(last) > 1) out.bad.push('line ' + (last ? last.textContent : 'none')); eye(); await sleep(30); eye(); await sleep(200); const sets = all('#play .shiki-set'); if (q('#play .shiki-pic') && !sets.length) out.bad.push('no groups'); sets.filter(s => s.children.length).forEach(s => { if (new Set([...s.children].filter(x => x.matches('.item')).map(x => Math.round(x.getBoundingClientRect().top / 8))).size > 1) out.bad.push('split'); }); } return out; });
        assert.deepEqual(r.bad, [], w + ''); }
    },
    /* 16. the review's「むすんで」 has lines; 17. who came stands apart */
    pictures: async () => {
      for (const [w, h] of [[1180, 820], [820, 1180], [1133, 744], [375, 812]]){ const page = await open({ w, h });
        const p = await page.evaluate(async () => { allBut('none'); const R = K.TextbookReview; for (let id = 0; id < 20; id++){ R.open(id); if (R.inspect() && R.inspect().q.type === 'difference') break; } await sleep(60); const { a, b } = R.inspect().q;
          press(/👀 ヒント/); await sleep(60); const pair = all('.review-pair'); const out = pair.map(x => x.getBoundingClientRect()).filter(r => r.left < 0 || r.right > innerWidth).length;
          return { a, b, pairs: pair.filter(x => !x.classList.contains('left')).length, left: all('.review-pair.left').length, lines: all('.review-pair:not(.left) .line').every(x => x.getBoundingClientRect().height > 8), out }; });
        await snap(page, 'pairs-' + w); assert.equal(p.pairs, Math.min(p.a, p.b)); assert.equal(p.left, Math.abs(p.a - p.b)); assert.ok(p.lines); assert.equal(p.out, 0); await page.context().close(); }
      const came = await run({}, async () => { unlock(); K.TransferAdventure.open(); const m = all('[data-mission]').map(b => b.dataset.mission); for (const id of m){ K.TransferAdventure.open(); const b = q('[data-mission="' + id + '"]'); if (!b || b.disabled) continue; b.click(); await sleep(30); if (!/あひる/.test((q('.transfer-subjects') || {}).innerHTML || '')) continue;
          const more = n => { for (let i = 0; i < n; i++) all('.transfer-controls .btn')[1].click(); }; const n = q('.transfer-prompt').textContent.match(/\d+/g).map(Number); more(n[0]); q('.transfer-check').click(); await sleep(30); const came = Math.min(3, 10 - n[0]); more(came); return [all('.transfer-object').length, all('.transfer-object.brought').length, n[0], came]; } return null; }, null, 'came');
      assert.ok(came); assert.ok(came[3] > 0); assert.equal(came[1], came[3], came.join()); assert.equal(came[0], came[2] + came[3]);
    },
    /* 18.「かずは かわった？」: sometimes it did, in plain sight, and the row can be put back */
    conserve: async () => {
      const page = await open(); const r = await page.evaluate(async () => { unlock(); const out = { same: 0, more: 0, less: 0, bad: [] };
        const seen = () => all('#play .conserve-row > span:not(.away)').length;
        /* 40 of them, and on until each kind has come: at a fifth each, one in 300 runs of 40 has too few of one */
        for (let i = 0; i < 800 && (out.same + out.more + out.less < 40 || out.same < 9 || out.more < 2 || out.less < 2); i++){ K.Session.startLevel(K.Games.byId[i % 2 ? 'count' : 'compare'], 1); if (!/conserve/.test(T.item)) continue; const a = seen(); flush(); await sleep(5); flush(); const b = seen(); out[b === a ? 'same' : b > a ? 'more' : 'less']++;
          const bt = q('#play .conserve-back'); if (!bt){ out.bad.push('no button'); continue; } bt.click(); if (seen() !== a || q('#play .conserve-row').matches('.spread')) out.bad.push('not put back'); bt.click(); if (seen() !== b) out.bad.push('not spread again');
          eye(); if (all('#play .conserve-row > span:not(.away) > .ctag').length !== b) out.bad.push('marks');
          const want = a === b ? 'おなじ' : 'かわった', wrong = all('#play .choice').find(x => x.textContent !== want); wrong.click(); const m = T.mistakes; all('#play .choice').find(x => x.textContent === want).click(); if (m !== 1 || T.mistakes !== 1 || !T.locked) out.bad.push('judged ' + a + '→' + b + ' ' + m + T.locked); }
        return out; });
      await snap(page, 'conserve'); await page.context().close();
      assert.deepEqual(r.bad.slice(0, 4), []); assert.ok(r.same > 8 && r.more > 1 && r.less > 1, JSON.stringify(r));
    },
    /* 21, 22, 23. */
    words: async () => {
      const r = await run({}, async () => { unlock(); const out = {}; const fb = () => q('#play .feedback').textContent; const bad = []; for (let i = 0; i < 12; i++){ await find('seq', i % 2, () => /^seq:fill/.test(T.item)); eye(); if (/ひだり/.test(fb())) bad.push(fb()); } out.left = bad;
        await find('ten', 0, () => /fill10/.test(T.item)); heard.length = 0; eye(); await until(() => q('#play .coachhole'), 40); out.ten = [fb(), heard.join(), all('#play .coachhole').length, all('#play .tenframe .cell').filter(c => !c.firstChild).length];
        return out; });
      assert.deepEqual(r.left, []); assert.match(r.ten[0], /タップ/); assert.match(r.ten[1], /空いている/); assert.equal(r.ten[2], r.ten[3]); assert.ok(r.ten[2] > 1);
    },
    /* 33. 「みる」 pressed while the question is still being read */
    flash: async () => {
      const r = await run({ voice: true }, async () => { unlock(); const out = []; for (let i = 0; i < 4; i++){ K.Session.startLevel(K.Games.byId.flash, i % 3); await sleep(300); q('#play .flashgo').click(); await until(() => q('#play .flashboard.open'), 40); while (q('#play .flashboard.open')) await sleep(10); const t = performance.now(); while (!all('#play .choices button').some(b => !b.classList.contains('flashgo')) && performance.now() - t < 4000) await sleep(10); out.push(Math.round(performance.now() - t)); } return out; });
      assert.ok(Math.max(...r) < 700, 'the answers came after ' + r);
    },
    /* 34. a check from another game does not hide「かぞえないで」 (the plan's own code is what is judged) */
    swift: async () => {
      const r = await run({ date: '2026-12-26T16:00:00' }, async () => { const S = K.Store; S.data.stars['count:0'] = 1; S.addPending('count:0'); S.markIntroduced('count', 0); S.data.stars['ten:0'] = 3; S.addSticker('ten:0'); window.later = 864e5; K.Session.startLevel(K.Games.byId.ten, 1); const checks = T.planChecks.filter(Boolean).length;
        for (let i = 0; i < 200 && K.UI.currentName() === 'play'; i++){ const m = /ten:ten:(\d+)/.exec(T.item || ''), at = T.idx; const b = m && all('#play .choices .choice').find(x => x.textContent === String(10 - m[1])); if (b) b.click(); else T.forceCorrect(); for (let z = 0; z < 20 && T.idx === at && K.UI.currentName() === 'play'; z++){ T.flushTimers(); await sleep(3); } }
        return [checks, !!q('#result .swift')]; });
      assert.ok(r[0] > 0); assert.equal(r[1], true);
    },
    /* 35, 36. the parent page */
    parent: async () => {
      const r = await run({ date: '2027-04-05T16:00:00' }, () => { const S = K.Store, page = () => { K.Parent.render(); K.UI.show('parent'); return q('#parent').textContent; }; allBut('none'); const out = {};
        S.data.recent = { 'sub:0': '1100000000' }; out.easy = page(); S.data.recent = { 'sub:2': '1100000000' }; out.gap = page(); K.Rounds.unlocked(); S.selectRound(2); out.lap2 = page(); return out; });
      const next = t => t.slice(t.indexOf('今週やること'), t.indexOf('今週やること') + 420);
      assert.match(next(r.easy), /求残/); assert.doesNotMatch(next(r.easy), /1対1/); assert.match(next(r.gap), /1対1/);
      assert.match(next(r.lap2), /1周目で いちばん低かったのは　ひきざん　《ちがいは いくつ》/); assert.doesNotMatch(next(r.lap2), /から始めてください/); assert.match(r.lap2, /入学前のレベル（2周目）/);
    },
    /* 19, 26〜29. how it fits */
    fits: async () => {
      const train = await run({ motion: true }, async () => { unlock(); await find('pattern', 0, () => q('#play .car.blank')); const t = q('#play .train'), c = q('#play .car.blank'); let room = 1e9; for (let i = 0; i < 45; i++){ room = Math.min(room, c.getBoundingClientRect().top - t.getBoundingClientRect().top); await sleep(45); } return room; });
      assert.ok(train >= 0, 'the card is cut by ' + -train);
      for (const [w, h] of [[507, 768], [375, 744], [590, 820]]){ const rows = await run({ w, h }, async () => { unlock(); K.Home.render(); K.UI.show('home'); await sleep(80); const b = all('#home .home-head button').filter(b => b.offsetParent && b.getBoundingClientRect().width < 90); return [b.length, new Set(b.map(x => Math.round(x.getBoundingClientRect().top / 14))).size]; }); assert.equal(rows[1], 1, w + ': the buttons are on ' + rows[1] + ' rows'); }
      for (const [w, h] of [[744, 1133], [768, 1024], [820, 1180]]){ const alone = await run({ w, h }, async () => { unlock(); K.Home.render(); K.UI.show('home'); await sleep(80); return all('#home .gamegrid').map(g => [...g.children].filter(x => x.offsetParent)).filter(c => c.length === 6).map(c => new Set(c.map(x => Math.round(x.getBoundingClientRect().top / 10))).size); }); assert.ok(alone.length); assert.ok(alone.every(n => n === 1), w + ': rows ' + alone); }
      const names = await run({ w: 507, h: 768 }, async () => { unlock(); K.Home.render(); K.UI.show('home'); await sleep(80); return all('.labcard .nm').map(n => n.scrollWidth - n.clientWidth); }); assert.ok(names.length && Math.max(...names) <= 1, names.join());
    },
    /* 31. かずぴょん stands by its stone after a turn; 32. two hearts too alike for some eyes */
    trail: async () => {
      const page = await open(); await page.evaluate(async () => { unlock(); K.Session.startLevel(K.Games.byId.count, 0); T.forceCorrect(); flush(); T.forceCorrect(); flush(); await sleep(200); });
      // how far it stands from its own stone, in stones
      const off = () => page.evaluate(() => { const w = q('#play .trail-walker').getBoundingClientRect(), c = q('#play .trail-walker').parentElement.children[T.trail.at].getBoundingClientRect(); return Math.abs(w.left + w.width / 2 - c.left - c.width / 2) / c.width; });
      const a = await off(); await page.setViewportSize({ width: 590, height: 820 }); await page.waitForTimeout(500); const b = await off(); await page.context().close();
      assert.ok(Math.abs(a - b) < .3, 'beside another stone: ' + a.toFixed(2) + ' → ' + b.toFixed(2));
      const hearts = await run({ date: '2027-09-20T10:00:00' }, () => document.documentElement.innerHTML.includes("pool: ['💜', '💛', '💚']"));
      assert.equal(hearts, false);
    }
  };

  let failed = 0;
  const names = Object.keys(tests).filter(n => !process.env.REVIEW_ONLY || n === process.env.REVIEW_ONLY);
  const one = async n => { try{ await tests[n](); console.log('PASS ' + n); }catch(e){ failed++; console.log('FAIL ' + n + ': ' + String(e.message).slice(0, 500)); } };
  // three at a time: the ones with motion are measured by the clock
  const queue = names.slice(); await Promise.all([0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()); }));
  if (errors.length){ failed++; console.log('FAIL errors on the page: ' + errors.slice(0, 3).join(' | ')); }
  await browser.close(); server.close();
  if (failed) process.exit(1);
  console.log('PASS all ' + names.length + ' of the review of 2026-12-26');
})().catch(e => { console.error('FAIL ' + (e.stack || e)); process.exit(1); });
