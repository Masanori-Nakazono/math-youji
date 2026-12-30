#!/usr/bin/env node
'use strict';
/* The review of 2026-12-31 (three designers and three engineers): the findings again,
   against the built page, in an isolated browser profile. Never use a child's records.
   Usage: node tools/test-review-fixes-15.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures;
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
      colorScheme: o.dark ? 'dark' : 'light', reducedMotion: o.motion ? 'no-preference' : 'reduce', serviceWorkers: 'block' });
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
      window.G = K.School; window.H = G._test;
      window.enrolAll = () => { Object.assign(K.Store.school(), { reached: true, welcomed: true }); K.Store.saveSchool(); H.instant(true); for (let i = 0; i < K.SchoolUnits.lessons.length; i++) K.Store.school().lessons[i] = { n: 3, b: 5, d: 1, last: [5, 0, 0], out: 1, knew: 0 }; };
      window.tap = s => { const n = q(s); if (!n) throw new Error('nothing at ' + s); n.click(); };
      /* one wrong answer, pressed, to whatever is asked */
      window.bad = () => { const C = () => all('#play .choices .choice').filter(b => !b.disabled && !b.matches('.dim, .teachbtn, .correct')), t = b => b.textContent.trim();
        if (q('#play .three-sum')) for (let i = 0; i < 3; i++) C().find(b => t(b) === '0').click();
        else if (/2まい/.test(q('#play .prompt').textContent)){ const c = C(); for (const a of c){ const b = c.find(x => x !== a && Number(t(x)) + Number(t(a)) !== 10); if (b){ a.click(); b.click(); break; } } }
        else if (q('#play .ways-whole')){ if (!q('#play .way')){ C()[0].click(); flush(); } C()[0].click(); }
        else if (/こ タップ/.test(q('#play .prompt').textContent)){ all('#play .qi.marked').forEach(x => x.click()); const k = Number(q('#play .prompt').textContent.match(/(\d)こ/)[1]); all('#play .queue .qi').slice(-k).forEach(x => x.click()); }
        else C().find(b => t(b) !== String(T.answer)).click();
        flush(); };
      window.at = n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    }, o.voice);
    /* the two halves of a finger's double tap, 90 ms apart */
    page.twice = async (x, y, gap = 90) => { await page.mouse.click(x, y); await page.waitForTimeout(gap); await page.mouse.click(x, y); };
    return page;
  };
  const snap = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, 'r15-' + name + '.png') }); };
  const run = async (o, f, arg, name) => { const page = await open(o); const r = await page.evaluate(f, arg); if (name) await snap(page, name); await page.context().close(); return r; };

  const tests = {
    /* D1-1. 「こたえを みる」 on a question with no single right button shows the answer on the board */
    shownAnswer: async () => {
      for (const [id, l, sel, name] of [['ten', 2, () => /2まい/.test(q('#play .prompt').textContent), 'pair'], ['ten', 2, () => q('#play .three-sum'), 'three'], ['bond', 1, () => q('#play .ways-whole'), 'ways']]){
        const r = await run({}, async ([id, l, src]) => {
          unlock(); await find(id, l, new Function('return ' + src)());
          // four mistakes and the button, as a child who is stuck comes to it
          for (let i = 0; i < 9 && !q('#play .teachbtn'); i++)bad();
          const b = q('#play .teachbtn'); if (!b) return 'no button';
          const pressed = []; document.addEventListener('click', e => { const c = e.target.closest('.choice:not(.teachbtn)'); if (c && !c.disabled) pressed.push(c.textContent); }, true);
          b.click(); for (let i = 0; i < 40 && pressed.length < 2; i++){ flush(1); await sleep(20); }
          return pressed.length;
        }, [id, l, sel.toString()]);
        assert.ok(r >= (name === 'ways' ? 1 : 2), name + ': nothing was pressed (' + r + ')');
      }
    },
    /* D1-2, E1-1. 「まえから 3こ」: how many are chosen, asked again after a while, and all three shown */
    threeNotThird: async () => {
      const r = await run({}, async () => {
        unlock(); await find('ordinal', 1, () => /こ タップ/.test(q('#play .prompt').textContent) && !/2こ/.test(q('#play .prompt').textContent));
        const k = Number(q('#play .prompt').textContent.match(/(\d)こ/)[1]), its = all('#play .queue .qi'), out = { k };
        heard.length = 0; its[k - 1].click(); out.now = (q('#play .ovc-now') || {}).textContent; await sleep(3900); out.again = heard.join('|');
        for (let i = 0; i < 6 && !q('#play .teachbtn'); i++)bad();
        its[k].click(); const seen = []; its.forEach((x, i) => x.addEventListener('click', () => seen.push(i)));
        const b = q('#play .teachbtn'); if (!b) return Object.assign(out, { none: true });
        b.click(); for (let i = 0; i < 30 && !seen.length; i++){ flush(1); await sleep(20); }
        out.shown = seen.slice(-k).join(); return out;
      });
      assert.match(r.now || '', /いま 1こ/); assert.match(r.again, /タップしてね/);
      assert.equal(r.shown, [0, 1, 2, 3].slice(0, r.k).join(), JSON.stringify(r));
    },
    /* D1-3. two triangles alike but for their size */
    size: async () => {
      const r = await run({}, async () => {
        unlock(); await find('shape', 2, () => /おおきな き/.test(q('#play .prompt').textContent));
        const tiles = all('#play .shapetile').filter(t => t.dataset.sig.split(' ').length === 3), slots = all('#play .shapeslot');
        const t = tiles[0], s = slots.find(x => x.dataset.sig !== t.dataset.sig && x.dataset.sig.split(' ').length === 3);
        t.click(); s.click(); return q('#play .feedback').textContent;
      });
      assert.match(r, /おおきさ/);
    },
    /* D1-4. what a hint adds is numbered like the rest; D1-5. いちばん, of three; D1-10. */
    teens: async () => {
      const r = await run({}, async () => {
        unlock(); await find('g1teen', 2, () => /＋/.test(q('#play .eq').textContent)); bad(); bad(); await sleep(60);
        const c = all('#play .coachhole'); c.forEach(x => x.click()); const a = Number(q('#play .eq').textContent.match(/\d+/)[0]);
        const tags = all('#play .dot.add .ctag').map(x => Number(x.textContent)), out = { n: c.length, tags, want: c.map((x, i) => a + 1 + i) };
        out.three = []; for (let i = 0; i < 60; i++){ K.Session.startLevel(K.Games.byId.measure, 1); const n = all('#play .vessel').length; if (n) out.three.push((n === 3) === /いちばん/.test(q('#play .prompt').textContent)); }
        for (let i = 0; i < 60 && !out.actor; i++){ await find('add', 0, () => all('#play .actor').length); for (let g = 0; g < 12 && !all('#play .choices .choice').length; g++) flush(1); const a = Number(T.answer), b = all('#play .choices .choice').find(x => Math.abs(Number(x.textContent) - a) === 1); if (b && all('#play .actor').length){ b.click(); const f = q('#play .feedback').textContent; if (!/みえて いる/.test(f)) out.actor = f; } } return out;
      });
      assert.ok(r.n > 0); assert.deepEqual(r.tags, r.want); assert.ok(r.three.length > 10 && r.three.every(Boolean)); assert.match(r.actor, /かぞえて みよう/);
    },
    /* E1-4. おおきさ くらべ L2 is not to be had by one rule; D1-8. nor とけい L2 by「はん」 */
    rules: async () => {
      const r = await run({}, async () => {
        const o = { fat: [0, 0], edge: [0, 0], half: [0, 0], near: [0, 0], pick: [0, 0] }, best = (l, f, max) => { const v = l.map(f), m = (max ? Math.max : Math.min)(...v); return l.filter((x, i) => v[i] === m); };
        for (let i = 0; i < 500; i++){ K.Session.startLevel(K.Games.byId.measure, 1); const v = all('#play .vessel'), p = q('#play .prompt').textContent;
          if (v.length){ const more = /おおい/.test(p), cells = x => Number(x.dataset.cells), w = x => Number(x.querySelectorAll('rect')[1].getAttribute('width')), fat = best(v, w, more), ans = best(v, cells, more)[0]; o.fat[1]++; if (fat.length === 1 && fat[0] === ans) o.fat[0]++; }
          else { const m = all('#play .mrow'), long = /ながい/.test(p), end = x => parseFloat(x.querySelector('.stickbar').style.width) + parseFloat((x.querySelector('.gap') || { style: { width: '0' } }).style.width), ans = best(m, x => Number(x.dataset.len), long)[0]; o.edge[1]++; if (best(m, end, long)[0] === ans) o.edge[0]++; } }
        for (let i = 0; i < 400; i++){ K.Session.startLevel(K.Games.byId.clock, 1); const c = all('#play .clock-choice');
          const read = c.length ? null : all('#play .choice').map(b => b.textContent).filter(t => /じ/.test(t)); const a = T.answer ? String(T.answer) : '';
          if (read){ const h = read.filter(t => /はん/.test(t)).length; o.half[1]++; if (h === 1 || h === 3) o.half[0]++;
            const by = read.map(t => [parseInt(t, 10), /はん/.test(t)]); o.near[1]++; if (by.some(([h, f]) => by.some(([g, e]) => f === e && g === h % 12 + 1))) o.near[0]++; }
          else { const by = c.map(x => x.dataset.t.split(':').map(Number)); o.pick[1]++; if (by.some(([h, m]) => by.some(([g, n]) => m === n && g === h % 12 + 1))) o.pick[0]++; } }
        return o;
      });
      const part = k => r[k][0] / Math.max(1, r[k][1]);
      assert.ok(part('fat') < .75, 'the widest is the answer ' + r.fat); assert.ok(part('edge') < .62, 'the furthest end is the answer ' + r.edge);
      assert.ok(part('near') > .97, '8じはん and 9じはん side by side: ' + r.near); assert.ok(part('pick') > .97, 'the clocks: ' + r.pick);
    },
    /* D1-7. the second ？ is asked afresh; D1-9. 「おなじ かずに しよう」 can be wrong, and mended; D1-11. */
    afresh: async () => {
      const r = await run({}, async () => {
        const out = {}; unlock(); await find('pattern', 2, () => all('#play .car.blank').length === 2);
        bad(); out.before = !q('#play .feedback').hidden;
        const was = q('#play .car.now'); for (const b of all('#play .choice')){ if (q('#play .car.now') !== was) break; b.click(); } await sleep(700); flush();
        out.second = q('#play .car.now') !== was; out.after = q('#play .feedback').hidden;
        await find('g1pair', 2, () => all('#play .pairrow').length); let slots = null;
        for (let i = 0; i < 60 && !slots; i++){ await find('g1pair', 2, () => all('#play .pairrow').length);
          for (let g = 0; g < 14; g++){ const R = all('#play .pairrow').map(x => [...x.children].filter(y => y.matches('.pairitem:not(.paired):not(.leftover)'))); if (R.length < 2 || !R[0].length || !R[1].length) break; R[0][0].click(); R[1][0].click(); }
          flush(); if (all('#play .pairslot').length) slots = all('#play .pairslot'); }
        const need = slots.length - 2, done = q('#play .pair-done');
        out.done = !!done; if (!done) return out;
        slots.slice(0, need + 1).forEach(s => s.click()); done.click(); out.over = q('#play .feedback').textContent; out.locked = T.locked;
        slots[0].click(); done.click(); out.right = done.matches('.correct'); out.left = all('#play .leftover').length; out.tags = all('#play .pairrow').map(r => [...r.querySelectorAll('.tag')].length); return out;
      });
      assert.ok(r.before && r.second, JSON.stringify(r)); assert.ok(r.after, 'the first ？\'s words were still there');
      assert.ok(r.done, 'no できた！'); assert.match(r.over, /おおいみたい/); assert.ok(r.right, JSON.stringify(r)); assert.equal(r.left, 0); assert.equal(r.tags[0], r.tags[1]);
      const back = await run({}, async () => { unlock(); await find('compare', 1, () => q('#play .conserve-row')); await until(() => q('#play .conserve-back')); const b = getComputedStyle(q('#play .conserve-back')); bad(); bad(); await sleep(50); return [b.backgroundColor, q('#play .conserve-back').matches('.coachpulse')]; });
      assert.notEqual(back[0], 'rgba(0, 0, 0, 0)'); assert.ok(back[1], 'the button the hint names does not light');
    },
    /* D2-1. each thing asked in a school lesson starts its own hints, and its own way to a step down */
    parts: async () => {
      const r = await run({}, () => { enrolAll(); const U = K.SchoolUnits.lessons, out = { n: 0, told: [], down: [] };
        // the run itself: two looks at the first part, one at the second
        for (let id = 0; id < U.length; id++) for (const s of [1, 2, 3]){ seed(id * 7 + s); H.start('lesson', id);
          for (let g = 0; g < 30 && G.state.phase === 'play'; g++){ const Q = H.q; tap('.sc-eye'); tap('.sc-eye'); const w = H.want;
            if (w){ const b = 'key' in w ? all('#school .lab-key').find(x => x.dataset.v === String(w.key)) : all('#school .lab-choice')[w.i]; b.click(); }
            else { H.solve(); continue; }
            if (H.q === Q && G.state.phase === 'play' && H.want){ out.n++; tap('.sc-eye'); const p = q('#school .ss-point'), v = H.want; if (p && ('key' in v ? p.dataset.v === String(v.key) : p.dataset.i === String(v.i))) out.told.push(id + 1); }
            if (H.q === Q) H.solve(); } }
        return out; });
      assert.ok(r.n > 5, 'no question of two parts: ' + r.n); assert.deepEqual(r.told, [], 'the first 👀 of a second part points at the answer in lessons ' + r.told);
    },
    /* E3-1. the second half of a double tap is the same answer, in every game */
    doubleTap: async () => {
      const page = await open(); const out = {};
      const lab = async () => { const xy = await page.evaluate(() => { unlock(); K.Labs._test.instant(false); K.Labs._test.start('wakeru', 0); return at(q('.wk-done')); }); await page.waitForTimeout(500); await page.twice(...xy); return page.evaluate(() => K.Labs.state.misses); };
      out.lab = await lab();
      const xy = await page.evaluate(() => { enrolAll(); H.instant(false); H.start('lesson', 2); return null; }); void xy; await page.waitForTimeout(600);
      const key = await page.evaluate(async () => { for (let i = 0; i < 30 && !(H.want && 'key' in H.want); i++){ H.instant(true); H.solve(); H.instant(false); } const b = all('#school .lab-key').find(x => x.dataset.v !== String(H.want.key)); return at(b); });
      await page.waitForTimeout(500); await page.twice(...key); out.school = await page.evaluate(() => G.state.misses);
      const pick = await page.evaluate(() => { K.Seasons.start('setsubun'); return at(q('.ss-done, .ss-choice')); }); await page.waitForTimeout(500);
      const wrong = await page.evaluate(() => { const S = K.Seasons._test, q0 = S.q || (S.run && S.run.q); const b = all('.ss-choice').find(x => q0 && x.dataset.v !== String(q0.ans)) || q('.ss-done'); window.oops = 0; const w = K.Sound.sfx.wrong; K.Sound.sfx.wrong = () => { oops++; return w(); }; return at(b); }); void pick;
      await page.twice(...wrong); out.season = await page.evaluate(() => oops);
      await page.context().close();
      assert.deepEqual(out, { lab: 1, school: 1, season: 1 });
    },
    /* E3-6, E3-8. 👀 pressed twice is one hint, and a card tapped twice is one card */
    twiceIsOnce: async () => {
      const page = await open(), out = {};
      const eye = await page.evaluate(async () => { enrolAll(); H.instant(false); H.start('lesson', 2); await sleep(700); return at(q('.sc-eye')); });
      await page.twice(...eye); out.eye = await page.evaluate(() => (G.state.part || { eyes: q('#school .ss-hint, #school .lab-hint, #school .sc-hint') ? 2 : 0 }).eyes);
      const card = await page.evaluate(async () => { H.instant(true); for (let id = 0; id < K.SchoolUnits.lessons.length; id++) for (let i = 0; i < 3; i++){ seed(id * 5 + i); H.start('lesson', id); for (let g = 0; g < 14 && G.state.phase === 'play'; g++){ if (/^equation/.test(G.state.key)){ H.instant(false); await sleep(700); return at(all('.sc-stage .sk-hand button').find(b => /^[1-9]$/.test(b.textContent))); } H.solve(); } } return null; });
      assert.ok(card, 'no しきを つくろう met'); await page.twice(...card);
      out.put = await page.evaluate(() => all('.sc-stage button').filter(b => !b.closest('.sk-hand') && /^[1-9]$/.test(b.textContent.trim())).length);
      // 3＋3: two taps meant as two
      await page.waitForTimeout(500); await page.evaluate(() => { const s = all('.sc-stage button').find(b => !b.closest('.sk-hand') && /^[1-9]$/.test(b.textContent.trim())); if (s) s.click(); });
      await page.twice(...card, 330); out.slow = await page.evaluate(() => all('.sc-stage button').filter(b => !b.closest('.sk-hand') && /^[1-9]$/.test(b.textContent.trim())).length);
      const help = await page.evaluate(async () => { unlock(); T.intro(false); K.Store.markIntroduced('ten', 0); K.Session.startLevel(K.Games.byId.ten, 0); await until(() => !T.locked); await sleep(1500); heard.length = 0; return at(all('#play button').find(b => /👀/.test(b.textContent) && b.offsetParent)); });
      await page.twice(...help); await page.waitForTimeout(700); out.walk = await page.evaluate(() => /やり方を見せるね/.test(heard.join('')));
      await page.context().close(); assert.deepEqual(out, { eye: 1, put: 1, slow: 2, walk: false });
    },
    /* E3-9. すうじを なぞろう: the call after nine quiet seconds waits for the voice, and says what the board shows */
    trace: async () => {
      const r = await run({}, async () => { unlock(); const say = K.Sound.afterSpeech; let hold = [], talking = true; K.Sound.afterSpeech = f => { if (talking) hold.push(f); else f(); }; const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms === 9000 ? 60 : ms, ...a);
        T.intro(false); K.Session.startLevel(K.Games.byId.trace || K.Games.list.find(g => /なぞ/.test(g.name)), 0); await sleep(500); const during = heard.filter(t => /なぞってね|なぞってみよう/.test(t)).length; talking = false; hold.splice(0).forEach(f => f()); await sleep(300); K.Sound.afterSpeech = say; window.setTimeout = st; return [during, heard.filter(t => /なぞってね|なぞってみよう/.test(t)).pop()]; });
      assert.equal(r[0], 0, 'over the voice'); assert.match(r[1] || '', /赤い丸/);
    },
    /* E3-7. かくれんぼ, nobody found: the last words are heard to their end */
    hidden: async () => {
      const src = fs.readFileSync(path.resolve(__dirname, '../src/js/89-sugoroku.js'), 'utf8');
      assert.doesNotMatch(src.slice(src.indexOf('に隠れていたよ！')).slice(0, 120), /return later\(/);
    },
    /* E3-2. a sticker's card is not shut by the tap that opened it, and D3-12: the chest opens when touched */
    bookAndChest: async () => {
      const page = await open(); const L = await page.evaluate(() => { unlock(); K.Book.open(); return all('#book .sticker').filter(n => { const r = n.getBoundingClientRect(); return r.top > 150 && r.bottom < innerHeight - 20; }).slice(0, 12).map(at); });
      await page.waitForTimeout(500); let shut = 0;
      for (const p of L){ await page.twice(...p, 130); shut += await page.evaluate(() => { const d = q('.book-detail'), h = d.hidden; if (!h) all('.book-detail button').pop().click(); return h ? 1 : 0; }); await page.waitForTimeout(450); }
      assert.equal(shut, 0, shut + ' of ' + L.length + ' cards opened and shut');
      const box = await page.evaluate(() => { const w = K.WORLDS[0].id; K.Games.list.filter(g => g.world === w).forEach(g => [0, 1, 2].forEach(i => K.Store.addSticker(g.id + ':' + i + ':g'))); K.Treasures.open(w); return [w, at(q('.treasure-showcase')), !!q('.treasure-open')]; });
      assert.ok(box[2], 'the chest is not ready'); await page.waitForTimeout(500); await page.twice(...box[1]);
      assert.ok(await page.evaluate(w => K.Store.hasTreasure(w), box[0]), 'the chest did not open'); await page.context().close();
    },
    /* D3-1. くりひろい by itself: nothing to press, and かずぴょん's turn is not passed over */
    chestnuts: async () => {
      const r = await run({ date: '2026-12-30T10:00:00', motion: true }, async () => {
        unlock(); seed(7); K.Store.setSugoroku(Object.assign({}, K.Sugoroku.options, { play: 'collect', rival: 'kazu', slow: false, ask: false, watch: false, look: '' })); K.Sugoroku.open(); q('.sg-start-btn').click();
        const turns = [], g = () => K.Sugoroku.state; let last = -1, pressed = 0; const t0 = performance.now();
        while (performance.now() - t0 < 24000 && turns.length < 7 && !g().done){ const s = g(); if (s.turn !== last){ last = s.turn; turns.push(last); }
          const vis = x => all(x).find(b => b.offsetParent && !b.hidden && !b.disabled);
          if (s.turn === 0){ const b = s.phase === 'roll' ? vis('.sg-roll') : s.phase === 'choose' ? (s.chosen === -1 ? vis('.sg-die.pickable') : vis('.sg-go')) : null; if (b) b.click(); const n = vis('.sg-nut-btn'); if (n){ pressed++; n.click(); await sleep(60); } }
          await sleep(25); }
        return { turns, pressed }; });
      assert.equal(r.pressed, 0, 'the orange button is out in 自動'); assert.ok(r.turns.length >= 4, 'turns ' + r.turns); assert.ok(r.turns.every((t, i) => t === i % 2), 'turns ' + r.turns);
    },
    /* D3-2, E1-2. わける: a child who touches only what is lit gets there, whatever was dealt */
    share: async () => {
      const r = await run({}, async () => { unlock(); const out = { n: 0, stuck: 0, wrongWords: 0, after: '' };
        for (const step of [0, 1]) for (let s = 1; s <= 12; s++){ seed(s); const L = lab('wakeru', s % 2 ? step : step); if (!/deal|remainder/.test(L.q.kind)) continue; const Q = L.q; out.n++;
          // everything out, the first plate with too many
          for (let i = 0; i < 40 && Q.pile; i++){ const p = Q.plates; Q.give(p[0] < p[1] + 2 ? 0 : 1 + i % (Q.k - 1)); const n = Q.plates.reduce((a, b) => a + b, 0); if (n === p.reduce((a, b) => a + b, 0)) Q.give(Q.k - 1); }
          if (Q.pile || Q.plates.every(x => x === Q.plates[0])){ out.n--; continue; }
          Q.check(); Q.check(); if (/あげてね/.test(q('#lab .lab-hint, .lab-hint').textContent) && !Q.pile) out.wrongWords++;
          let i = 0; for (; i < 30; i++){ const b = q('.wk-next'); if (!b) break; b.click(); }
          if (!(Q.plates.every(x => x === Q.each) && Q.pile === Q.rest)) out.stuck++; }
        return out; });
      assert.ok(r.n >= 8, 'only ' + r.n); assert.equal(r.wrongWords, 0); assert.equal(r.stuck, 0, r.stuck + ' of ' + r.n + ' stuck');
      const dealt = await run({}, async () => { unlock(); seed(3); const L = lab('wakeru', 0), Q = L.q; for (let i = 0; i < 9 && Q.pile; i++) Q.give(Q.plates[0] < 4 ? 0 : 1); while (Q.pile) Q.give(1); if (Q.plates[0] === Q.plates[1]) Q.takeBack(0); Q.check(); Q.check(); Q.check(); await sleep(4200); return [Q.plates.join(), q('.lab-hint').textContent, !!q('.wk-done.wk-next') && !q('.wk-plate.wk-next')]; });
      assert.match(dealt[1], /おなじに なったね/); assert.equal(dealt[2], true, 'できた！ is not lit');
    },
    /* D3-3, E1-3. はかる: what the second hint says is what the board shows; D3-4 */
    measure: async () => {
      const r = await run({}, async () => { unlock(); const out = [];
        for (let s = 1; s <= 12; s++){ seed(s); const L = lab('hakaru', 0); if (L.q.kind !== 'tape') continue; const b = all('.hk-obj')[s % 2]; b.dispatchEvent(new MouseEvent('click', { bubbles: true })); L.choose(1 - L.q.right); L.choose(1 - L.q.right); await sleep(1000);
          const said = q('.lab-hint').textContent, note = q('.hk-note').textContent; out.push(/はみだした/.test(said) === /はみだした/.test(note) && /はみだした|たりない/.test(note)); }
        seed(2); const L = lab('hakaru', 1); L.q.lay(Array.from({ length: L.q.len + 1 }, (_, i) => 10 + i * 10)); return { out, U: L.q.kind, past: null }; });
      assert.ok(r.out.length > 4); assert.ok(r.out.every(Boolean), JSON.stringify(r.out));
      const past = await run({}, () => { unlock(); seed(2); const L = lab('hakaru', 1); for (let i = 0; i < L.q.len + 1; i++) L.q.tapPile(); L.key(L.q.len + 1); return q('.lab-hint').textContent; });
      assert.match(past, /リボンから はみだした/);
    },
    /* D3-5. 「いま 4こ だよ」 goes when a bean moves; D3-6. the album; D3-7, D3-8, D3-9. the labs */
    words: async () => {
      const bean = await run({}, () => { unlock(); for (let i = 0; i < 40; i++){ K.Seasons.start('setsubun'); for (let g = 0; g < 5 && !q('.ss-done'); g++) K.Seasons._test.answer(); if (q('.ss-done')) break; } if (!q('.ss-done')) return 'none'; const pile = all('.ss-bean'); pile[0].click(); q('.ss-done').click(); const a = q('#season .lab-hint, #season .ss-hint, #season [class*=hint]').textContent; all('.ss-bean')[1].click(); return [a, all('#season [class*=hint]').filter(x => x.offsetParent).map(x => x.textContent).join()]; });
      assert.match(bean[0], /いま 1/); assert.doesNotMatch(bean[1], /いま 1/);
      const album = await run({}, () => { K.Store.labRun('hakaru', 0, 5); K.ProgressAlbum.open(); return [all('.lab-album').length, heard.join()]; });
      assert.ok(album[0]); assert.doesNotMatch(album[1], /空っぽ/);
      const labs = await run({}, async () => { unlock(); const out = {};
        for (let s = 1; s < 60 && !out.tower; s++){ seed(s); const L = lab('hako', 0); for (let g = 0; g < 5 && L.q.kind !== 'stack'; g++) L.solve(); if (!L.q || L.q.kind !== 'stack') continue; L.q.add('ball'); L.q.add('juice'); await sleep(1100); L.q.add('juice'); await sleep(1100); const t = q('.hk3-top'); out.tower = [q('.lab-hint').textContent, t.getAttribute('role'), t.getAttribute('aria-label')]; }
        lab('michi', 2); out.cells = all('.mc-cell').map(c => c.getAttribute('aria-label')); return out; });
      assert.match(labs.tower[0], /タップすると もどせる/); assert.equal(labs.tower[1], 'button'); assert.ok(labs.tower[2]);
      assert.equal(new Set(labs.cells).size, 25); assert.ok(labs.cells.every(Boolean));
      const iro = await run({}, async () => { unlock(); for (let n = 1; n < 40; n++){ seed(n); lab('iroita', 2); const p = all('.ir-piece')[n % all('.ir-piece').length]; p.dispatchEvent(new MouseEvent('click', { bubbles: true })); await sleep(20);
          const svgEl = q('.ir-board'), b = all('.ir-piece')[0].getBBox(), pt = svgEl.createSVGPoint(); pt.x = b.x + b.width / 2; pt.y = b.y + b.height / 2; const c = pt.matrixTransform(svgEl.getScreenCTM()), said = [];
          for (let i = 0; i < 4 && all('.ir-trayp').length; i++){ q('.ir-bg').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: c.x, clientY: c.y })); said.push(q('.lab-hint').textContent); }
          if (said.length === 4 && /かさなっちゃう|はみだしちゃう/.test(said[0])) return [said, !!q('.ir-ghost')]; } return null; });
      assert.ok(iro); assert.match(iro[0][0], /かさなっちゃう/); assert.ok(iro[1]);
    },
    /* D3-10, D3-11. the dark page */
    dark: async () => {
      const r = await run({ dark: true }, async () => { unlock(); lab('wakeru', 0); const s = getComputedStyle(q('.wk-slot:not(.has)')); const slot = [s.borderTopColor, parseFloat(s.borderTopWidth)]; let bg = ''; for (let i = 1; i < 40 && !bg; i++){ seed(i); lab('hakaru', 2); const t = q('.hk-sheets'); if (t) bg = getComputedStyle(t).backgroundColor; } return { slot, bg }; }, null, 'dark');
      assert.ok(r.slot[1] >= 1.5); assert.notEqual(r.bg, 'rgba(0, 0, 0, 0)');
    },
    /* E3-4. すごろく: 「1つずつ すすむ」 after the station is not a mistake */
    stepwise: async () => {
      const r = await run({ date: '2026-12-30T10:00:00' }, async () => { unlock(); K.Store.setSugoroku(Object.assign({}, K.Sugoroku.options, { size: 50, station: true, slow: true, rival: 'kazu', look: '' })); K.Sugoroku.open(); q('.sg-start-btn').click(); const X = K.Sugoroku._test;
        await until(() => K.Sugoroku.state && K.Sugoroku.state.phase === 'roll' && K.Sugoroku.state.turn === 0); X.at(0, 6); X.rollPair(5, 3); await until(() => K.Sugoroku.state.phase === 'station'); X.station(4); await until(() => K.Sugoroku.state.phase === 'guess'); heard.length = 0; q('.sg-stepwise').click(); return heard.join(); });
      assert.match(r, /駅/); assert.doesNotMatch(r, /おしい/);
    },
    // E2-8: WebKit before 16.4 stops at the whole script for one of these
    lookbehind: async () => {
      const src = path.resolve(__dirname, '../src/js'), bad = fs.readdirSync(src).filter(f => fs.readFileSync(path.join(src, f), 'utf8').includes('(?<=') || fs.readFileSync(path.join(src, f), 'utf8').includes('(?<!'));
      assert.deepEqual(bad, []);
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
  console.log('PASS all ' + names.length + ' of the review of 2026-12-31');
})().catch(e => { console.error('FAIL ' + (e.stack || e)); process.exit(1); });
