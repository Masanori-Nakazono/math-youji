#!/usr/bin/env node
'use strict';
/* じぶんで かこう (src/js/09-write.js and writeQuestion), against the built page in an isolated
   browser profile: a numeral traced is written on an empty card the next time, the child's own
   line stays, and what is not it yet is met with the model laid over it, then a road, then the
   tracing. No child's records are used.
   Usage: node tools/test-write.cjs   (WRITE_DIST=file tries another build; WRITE_ONLY=name runs
   one of them; WRITE_TIMES=n more handwriting; WRITE_SHOTS=dir also saves pictures) */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.WRITE_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const recorded = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../src/voices/phrases.json'), 'utf8')).phrases.map(p => p.text));
const TIMES = Number(process.env.WRITE_TIMES || 4), shots = process.env.WRITE_SHOTS, URL = 'http://localhost:9/';

/* numerals as children draw them, set down here by hand and not taken from the app's models */
const HAND = {
  0: [[[52,16],[28,40],[22,80],[36,116],[52,124],[72,104],[78,70],[70,34],[52,16]]],
  1: [[[50,12],[50,40],[49,80],[49,122]]],
  2: [[[24,44],[32,22],[60,16],[74,36],[60,70],[32,106],[20,124],[50,119],[84,123]]],
  3: [[[28,26],[56,16],[70,34],[58,55],[42,62],[62,68],[77,90],[64,118],[36,125],[20,114]]],
  4: [[[52,12],[36,46],[20,80],[50,80],[84,78]], [[60,40],[59,82],[58,124]]],
  5: [[[34,20],[30,58],[50,52],[74,66],[74,100],[50,122],[22,110]], [[34,20],[76,18]]],
  6: [[[64,14],[38,44],[25,86],[34,116],[56,123],[73,102],[62,79],[40,80],[27,98]]],
  7: [[[20,24],[50,24],[80,23],[62,68],[50,124]]],
  8: [[[60,22],[40,17],[28,36],[48,58],[72,84],[62,118],[36,118],[28,92],[50,66],[67,40],[56,20]]],
  9: [[[70,32],[46,17],[27,40],[40,66],[63,58],[70,34],[67,80],[60,124]]]
};
const level = d => '123'.includes(d) ? 0 : '4567'.includes(d) ? 1 : 2;
const flip = s => s.map(st => st.map(([x, y]) => [100 - x, y])), back = s => s.slice().reverse().map(st => st.slice().reverse());

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const open = async (o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: o.w || 1180, height: o.h || 820 }, hasTouch: true, reducedMotion: 'reduce', colorScheme: o.dark ? 'dark' : 'light', serviceWorkers: 'block' });
    await ctx.route('**/*', r => r.request().url() === URL ? r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }) : r.abort());
    await ctx.addInitScript(() => { const D = Date, shift = new D('2027-02-01T10:00:00').getTime() - D.now(), ms = () => D.now() + shift + (window.days || 0) * 864e5;
      window.Date = class extends D { constructor(...x){ if (x.length) super(...x); else super(ms()); } static now(){ return ms(); } }; });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errors.push(m.text()); });
    await page.goto(URL);
    await page.evaluate(() => {
      const K = window.K = KazuApp, S = K.Store, T = window.T = K.Session._test;
      K.Sound.hush(); window.heard = []; K.Sound.say = t => heard.push(t); K.Sound.sfxOn = false; K.Sound.afterSpeech = f => { f(); return () => {}; };
      T.intro(false); S.reset(); S.recordDiagnostic([], null);
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)]; window.sleep = ms => new Promise(r => setTimeout(r, ms));
      window.until = async (f, what) => { for (let i = 0; i < 400; i++){ const v = f(); if (v) return v; await sleep(10); } throw new Error('never came: ' + (what || f)); };
      window.next = async i => { T.forceCorrect(); T.flushTimers(3); await until(() => !T.locked && T.idx === i, 'question ' + i); };
      window.card = async (li, d) => {
        for (let t = 0; t < 60; t++){
          K.Session.startLevel(K.Games.byId.trace, li);
          for (let i = 0; i < T.planLength; i++){
            if (i) await next(i);
            if (q('#play .writebox') && T.item === 'trace:trace:' + d){ await until(() => !all('.met-card,.meet').some(n => n.offsetParent), 'the board clear'); return true; }
          }
        }
        throw new Error('no card for ' + d);
      };
      window.eye = () => all('#play button').find(b => /👀/.test(b.textContent) && b.offsetParent && !b.closest('.choices')).click();
    });
    page.ink = async strokes => {
      for (const st of strokes){
        const pts = await page.evaluate(st => { const m = q('#play .writebox svg').getScreenCTM(); return st.map(([x, y]) => [m.a * x + m.e, m.d * y + m.f]); }, st);
        await page.evaluate(pts => { const box = q('#play .writebox'), fire = (t, [x, y]) => box.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true }));
          fire('pointerdown', pts[0]); for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 6; k++) fire('pointermove', [0, 1].map(j => pts[i - 1][j] + (pts[i][j] - pts[i - 1][j]) * k / 6)); fire('pointerup', pts[pts.length - 1]); }, pts);
      }
    };
    page.write = async (li, d, strokes) => { await page.evaluate(([li, d]) => card(li, d), [li, d]); await page.ink(strokes); };
    page.press = s => page.evaluate(s => { const b = q(s); if (!b || b.disabled) throw new Error('cannot press ' + s); b.click(); }, s);
    return page;
  };

  const tests = {
    /* the eye: big, small, leaning and wobbly lines are taken; the other way round, backwards, other numerals and scribbles are not */
    judge: async () => {
      const page = await open();
      const r = await page.evaluate(({ HAND, n }) => {
        let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, r = (a, b) => a + (b - a) * rnd();
        const child = strokes => { const s = r(.35, 1.05), sx = s * r(.75, 1.3), rot = r(-.14, .14), sl = r(-.18, .22), dx = r(-15, 30), dy = r(0, 30), f = [r(1.2, 3), r(0, 6), r(1.2, 3), r(0, 6)];
          return strokes.map(st => st.flatMap((p, i) => i ? [1, 2, 3, 4, 5].map(k => [0, 1].map(j => st[i - 1][j] + (p[j] - st[i - 1][j]) * k / 5)) : [p]).map(([x, y]) => { let u = x - 50 + sl * (70 - y), v = y - 70; u += 3.5 * Math.sin(f[0] * v / 40 + f[1]); v += 3.5 * Math.sin(f[2] * u / 40 + f[3]); return [50 + dx + (u * Math.cos(rot) - v * Math.sin(rot)) * sx, 60 + dy + (u * Math.sin(rot) + v * Math.cos(rot)) * s]; })); };
        const flip = s => s.map(st => st.map(([x, y]) => [100 - x, y])), back = s => s.slice().reverse().map(st => st.slice().reverse()), J = K.Writing.judge, o = {};
        for (const d in HAND){ const t = o[d] = { right: 0, flipped: 0, mirrored: 0, tried: 0, turned: 0, others: 0, n }; for (let i = 0; i < n; i++){ if (J(d, child(HAND[d])).ok) t.right++; const f = J(d, child(flip(HAND[d]))); if (f.why === 'mirror') t.flipped++; if (f.ok) t.mirrored++; if (J(d, child(back(HAND[d]))).ok) t.turned++; } for (const e in HAND) if (e !== d) for (let i = 0; i < n / 5; i++){ t.tried++; if (J(d, child(HAND[e])).ok) t.others++; } }
        let junk = 0; for (let i = 0; i < n * 5; i++){ const st = Array.from({ length: 5 + i % 9 }, () => [r(0, 100), r(0, 140)]); if (J(String(i % 10), [st]).ok) junk++; }
        o.junk = junk; o.few = [J('3', []).why, J('3', [[[50, 50]]]).why, J('3', [[[50, 50], [55, 56]]]).why];
        // a spot from a resting finger, and a line taken up again where it stopped, change nothing
        o.spot = J('3', HAND[3].concat([[[90, 120], [91, 121]]])).ok; o.lifted = J('3', [HAND[3][0].slice(0, 5), HAND[3][0].slice(4)]).ok;
        return o; }, { HAND, n: 20 * TIMES });
      for (const d in HAND){ const t = r[d]; assert.ok(t.right >= t.n * .95, d + ' written right was taken ' + t.right + ' times of ' + t.n); assert.equal(t.turned, 0, d + ' begun at its end was taken'); assert.ok(t.others <= t.tried * .03, 'others taken for ' + d + ': ' + t.others + ' of ' + t.tried);
        if (!'018'.includes(d)){ assert.equal(t.mirrored, 0, d + ' the other way round was taken'); assert.ok(t.flipped >= t.n * .8, d + ' the other way round was seen ' + t.flipped + ' times of ' + t.n); } }
      assert.ok(r.junk <= 2 * TIMES, 'scribbles taken: ' + r.junk); assert.deepEqual(r.few, ['empty', 'small', 'small']); assert.ok(r.spot); assert.ok(r.lifted);
      await page.context().close();
    },
    /* a numeral is traced the first time in a level and written the next; six questions as before. In the day's practice it is written once it has been written alone */
    when: async () => {
      const page = await open(); const r = await page.evaluate(async () => {
        const rows = []; for (const li of [0, 1, 2]) for (let t = 0; t < 4; t++){ K.Session.startLevel(K.Games.byId.trace, li); const row = []; for (let i = 0; i < T.planLength; i++){ if (i) await next(i); row.push([T.item, !!q('#play .writebox'), !!q('#play .trace-start')]); } rows.push(row); }
        const one = () => { K.Session.startOne({ game: K.Games.byId.trace, level: K.Games.byId.trace.levels[0], levelIndex: 0, want: 'trace:trace:3' }, { title: 'x' }); return [T.item, !!q('#play .writebox')]; };
        const before = one(); K.Store.noteWriting('3', K.Writing.pack([[[20, 20], [60, 30], [30, 90]]])); return { rows, before, after: one() }; });
      for (const row of r.rows){ assert.equal(row.length, 6); const met = new Set(); for (const [item, own, traced] of row){ assert.equal(own, met.has(item), item + ' in ' + JSON.stringify(row)); assert.equal(traced, !own); met.add(item); } assert.ok(row.filter(x => x[1]).length >= 2); }
      assert.deepEqual([r.before, r.after], [['trace:trace:3', false], ['trace:trace:3', true]]); await page.context().close();
    },
    /* every numeral can be written with a finger, its line stays as it was drawn, and it is kept */
    writes: async () => {
      const page = await open();
      for (const d in HAND){ await page.write(level(d), d, HAND[d]); const before = await page.evaluate(() => [all('.write-ink').length, T.locked, q('.write-wipe').disabled]); await page.press('.write-done');
        const r = await page.evaluate(async d => { await until(() => T.locked, 'the answer taken'); return [T.wrongThisQ, T.helped, all('.write-ink.done').length, !!K.Store.writing()[d]]; }, d);
        assert.deepEqual(before, [HAND[d].length, false, false], d); assert.deepEqual(r, [0, false, HAND[d].length, true], d); }
      const r = await page.evaluate(async () => { await card(0, 1); const o = [q('.write-done').disabled, q('.write-wipe').disabled]; q('.write-done').click(); return o.concat(T.locked, q('.write-note').textContent); });
      assert.deepEqual(r, [true, true, false, ''], 'an empty card'); await page.ink(HAND[1]); await page.press('.write-wipe'); assert.equal(await page.evaluate(() => all('.write-ink').length), 0);
      await page.context().close();
    },
    /* not it yet: no ✕ and no star lost. The model over their own line, then a road, then the tracing; and a road is not "alone" */
    ladder: async () => {
      const page = await open(); await page.write(0, '3', flip(HAND[3])); await page.press('.write-done');
      const st = () => page.evaluate(() => ({ over: all('.write-over').length, was: all('.write-ink.was').length, road: all('.write-road').length, dots: all('#play .writebox .trace-start').length, note: q('.write-note') && q('.write-note').textContent, buttons: all('#play .choices .btn').map(b => b.textContent), said: heard.at(-1), wrong: T.wrongThisQ, locked: T.locked }));
      const a = await st(); assert.deepEqual([a.over, a.was, a.road, a.dots, a.wrong, a.locked], [1, 1, 0, 0, 0, false]); assert.match(a.note, /むき/); assert.match(a.said, /向きも/); assert.deepEqual(a.buttons, ['✏️ もういちど かく']);
      await page.ink(HAND[3]); assert.equal(await page.evaluate(() => all('.write-ink').length), 1, 'drawn on while comparing');
      await page.press('.write-again'); const b = await st(); assert.deepEqual([b.over, b.was, b.road, b.dots, b.buttons.length], [0, 0, 1, 1, 2]); assert.match(b.said, /赤い丸から/);
      await page.ink(HAND[3]); await page.press('.write-done'); await page.evaluate(() => until(() => T.locked)); assert.deepEqual(await page.evaluate(() => [Object.keys(K.Store.writing()), T.wrongThisQ]), [[], 0], 'with a road it is not kept as written alone');
      // the right shape begun at its end
      await page.write(0, '2', back(HAND[2])); await page.press('.write-done'); const c = await st(); assert.match(c.note, /おなじ/); assert.equal(c.dots, 1); assert.match(c.said, /同じだね.*赤い丸から/);
      // twice not it: the tracing they know, and it can be finished
      await page.press('.write-again'); await page.ink([[[20, 20], [80, 120], [20, 120]]]); await page.press('.write-done'); await page.press('.write-again');
      const d = await page.evaluate(() => [!!q('.writebox'), !!q('#play .trace-start'), all('#play .choices .btn').length, T.item, q('#play .prompt').textContent]); assert.deepEqual(d.slice(0, 4), [false, true, 0, 'trace:trace:2']); assert.match(d[4], /なぞろう/);
      await page.evaluate(async () => { const box = q('#play .tracebox'), p = q('#play .trace-guide'), m = p.getScreenCTM(), L = p.getTotalLength(), fire = (t, k) => { const a = p.getPointAtLength(L * k).matrixTransform(m); box.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: a.x, clientY: a.y, bubbles: true, cancelable: true })); }; fire('pointerdown', 0); for (let k = 0; k <= 1.001; k += .02) fire('pointermove', Math.min(1, k)); await until(() => T.locked, 'the tracing done'); });
      assert.equal(await page.evaluate(() => T.wrongThisQ), 0); await page.context().close();
      // a whole level with every card missed once still has its three stars
      const p2 = await open(); await p2.evaluate(() => { K.Session.startLevel(K.Games.byId.trace, 0); });
      for (let i = 0; i < 6; i++){ const d = await p2.evaluate(async i => { await until(() => !T.locked && T.idx === i, 'question ' + i); return q('#play .writebox') ? T.item.slice(-1) : ''; }, i); if (d){ await p2.ink([[[10, 10], [90, 130], [10, 130]]]); await p2.press('.write-done'); await p2.press('.write-again'); await p2.ink(HAND[d]); await p2.press('.write-done'); await p2.evaluate(() => { T.flushTimers(4); }); } else await p2.evaluate(() => { T.forceCorrect(); T.flushTimers(3); }); }
      assert.equal(await p2.evaluate(async () => { for (let i = 0; i < 40 && !K.Store.stars('trace', 0); i++){ T.flushTimers(4); await sleep(20); } return K.Store.stars('trace', 0); }), 3); await p2.context().close();
    },
    /* 👀 in the middle of comparing: a road and an empty card; again: each line drawn in turn */
    help: async () => {
      const page = await open(); await page.write(1, '4', flip(HAND[4])); await page.press('.write-done');
      const r = await page.evaluate(async () => { const o = {}; eye(); await until(() => q('.write-road'), 'the road'); o.road = [all('.write-road').length, all('.trace-start').length, all('.write-over').length, all('.write-ink').length, q('.write-done') && q('.write-done').disabled, heard.at(-1), T.helped];
        eye(); await until(() => q('.write-over.alone'), 'the lines drawn'); o.walk = true; await until(() => !q('#play').classList.contains('walking'), 'the showing over').catch(() => { T.flushTimers(6); }); return o; });
      assert.deepEqual(r.road, [2, 2, 0, 0, true, '赤い丸から、線の上を、なぞろう。', true]);
      await page.ink(HAND[4]); await page.press('.write-done'); await page.evaluate(() => until(() => T.locked)); assert.equal(await page.evaluate(() => !!K.Store.writing()[4]), false);
      await page.context().close();
    },
    /* the other half of a double tap on できた！ does not press what came in its place; a palm is not a pencil */
    fingers: async () => {
      const page = await open(); await page.write(0, '3', flip(HAND[3])); const at = await page.evaluate(() => { const r = q('.write-done').getBoundingClientRect(); return [r.left + 8, r.top + r.height / 2]; });
      await page.mouse.click(...at); const over = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y).closest('.write-again'), at); await page.waitForTimeout(110); await page.mouse.click(...at); await page.waitForTimeout(60);
      assert.ok(over, 'the new button is not under the finger: nothing is tested'); assert.equal(await page.evaluate(() => all('.write-over').length), 1, 'the comparing was skipped');
      await page.evaluate(() => card(0, 1)); const n = await page.evaluate(() => { const b = q('#play .writebox'), r = b.getBoundingClientRect(), fire = (t, id, x, y) => b.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: r.left + x * r.width, clientY: r.top + y * r.height, bubbles: true, cancelable: true }));
        fire('pointerdown', 1, .5, .1); fire('pointermove', 1, .5, .4); fire('pointerdown', 2, .9, .9); fire('pointermove', 2, .8, .9); fire('pointerup', 2, .8, .9); fire('pointermove', 1, .5, .9); fire('pointerup', 1, .5, .9); q('.write-done').click(); return [all('.write-ink').length, all('.write-over').length]; });
      assert.deepEqual(n, [1, 0]); await page.context().close();
    },
    /* kept: the first and the latest, sound ones only; two copies joined; and the other way through a file */
    record: async () => {
      const page = await open(); const r = await page.evaluate(HAND => { const S = K.Store, W = K.Writing, o = {}, A = W.pack(HAND[3]), B = W.pack(HAND[5]), C = W.pack(HAND[2]), t = S.dayNumber();
        o.long = Math.max(...Object.keys(HAND).map(d => W.pack(HAND[d]).length)); o.same = Object.keys(HAND).filter(d => !W.judge(d, W.unpack(W.pack(HAND[d]))).ok);
        o.new = [S.noteWriting('3', A), S.noteWriting('3', B)]; window.days = 4; S.noteWriting('3', C); o.kept = S.writing()[3]; o.want = [t, A, t + 4, C]; o.bad = [S.noteWriting('12', A), S.noteWriting('4', '<b>'), S.noteWriting('4', '')];
        const text = S.exportText(), give = f => { const d = JSON.parse(text); f(d.data || d); S.importText(JSON.stringify(d)); }; S.reset(); o.reset = S.writing(); S.importText(text); o.back = S.writing();
        S.reset(); give(x => { x.writing = { 3: [1, A, 2, '<img>'], 4: [5, A, 6, B], x: [1, A, 1, A], 5: 'no' }; }); o.clean = S.writing(); give(x => { x.writing = { 4: [2, C, 5, C], 7: [1, A, 1, A] }; }); o.joined = S.writing(); o.joinWant = { 4: [2, C, 6, B], 7: [1, A, 1, A] };
        S.reset(); give(x => { delete x.writing; }); o.old = S.writing(); S.reset(); give(x => { x.writing = [1]; }); o.odd = S.writing(); return o; }, HAND);
      assert.ok(r.long <= 400, r.long + ' characters'); assert.deepEqual(r.same, []); assert.deepEqual(r.new, [true, false]); assert.deepEqual(r.kept, r.want); assert.deepEqual(r.bad, [false, false, false]); assert.deepEqual(r.reset, {}); assert.deepEqual(r.back, { 3: r.want });
      assert.deepEqual(Object.keys(r.clean), ['4']); assert.deepEqual(r.joined, r.joinWant); assert.deepEqual([r.old, r.odd], [{}, {}]); await page.context().close();
    },
    /* in the album, in the child's own hand, the first beside the latest; and on the grown-ups' page. Nothing there before the first one */
    shelf: async () => {
      for (const [w, h] of [[1180, 820], [320, 700]]){ const page = await open({ w, h }); const r = await page.evaluate(async HAND => { const S = K.Store, o = {}; K.ProgressAlbum.open(); o.none = !!q('.write-shelf'); K.Parent.render(); o.noneP = !!q('.writing-parent');
        for (const d of ['3', '0']) S.noteWriting(d, K.Writing.pack(HAND[d])); window.days = 9; S.noteWriting('3', K.Writing.pack(HAND[3])); K.ProgressAlbum.open(); await sleep(80);
        o.cells = [all('button.write-cell').length, all('.write-cell.none').length]; const b = s => q('button.write-cell[aria-label$="' + s + '"]'); b(3).click(); o.two = [all('.write-big').map(n => n.textContent), heard.at(-1)]; o.wide = q('.write-shelf').scrollWidth - q('.write-shelf').clientWidth; b(0).click(); o.one = [all('.write-big').map(n => n.textContent), heard.at(-1)]; b(0).click(); o.shut = q('.write-two').hidden;
        o.small = all('button.write-cell').filter(n => Math.min(n.getBoundingClientRect().width, n.getBoundingClientRect().height) < 44).length;
        K.Parent.render(); K.UI.show('parent'); const s = q('.writing-parent'); o.parent = s.textContent; o.pics = all('.write-pair svg').length; o.pw = s.scrollWidth - s.clientWidth; return o; }, HAND);
      assert.deepEqual([r.none, r.noneP], [false, false]); assert.deepEqual(r.cells, [2, 8]); assert.deepEqual(r.two, [['はじめて 2/1', 'いま 2/10'], 'さん、書けたね。']); assert.deepEqual(r.one, [['じぶんで 2/1'], '自分で、できたね。']); assert.ok(r.shut); assert.equal(r.small, 0, w + ' wide: cells under 44'); assert.ok(r.wide <= 1 && r.pw <= 1, w + ' wide: ' + r.wide + ', ' + r.pw);
      assert.match(r.parent, /まだの数字：1・2・4・5・6・7・8・9。/); assert.equal(r.pics, 3); await page.context().close(); }
    },
    /* the card is big enough to write on and everything is on the screen, in every state */
    fits: async () => {
      for (const [w, h, least] of [[1180, 820, 380], [820, 1180, 560], [1024, 768, 340], [507, 768, 300], [678, 1024, 440], [320, 700, 210], [390, 844, 290], [844, 390, 120]]){
        const page = await open({ w, h, dark: w === 507 });
        for (const d of ['4', '8']){ await page.write(level(d), d, flip(HAND[d === '8' ? 3 : 4])); for (const step of ['drawn', 'compared', 'road', 'eye']){ if (step === 'compared') await page.press('.write-done'); if (step === 'road') await page.press('.write-again'); if (step === 'eye') await page.evaluate(() => eye());
          const bad = await page.evaluate(async least => { const out = () => { const r = [], f = q('#play .playfield').getBoundingClientRect(), box = q('.writebox').getBoundingClientRect(); if (Math.abs(box.width - box.height) > 3) r.push('card ' + Math.round(box.width) + 'x' + Math.round(box.height)); if (box.width < least) r.push('card only ' + Math.round(box.width));
            for (const n of all('.writebox,.write-model,.write-note,#play .choices .btn')){ const b = n.getBoundingClientRect(); if (!b.width || n.matches(':empty')) continue; if (b.left < -1 || b.right > innerWidth + 1 || b.top < f.top - 3 || b.bottom > innerHeight + 1) r.push(n.className + ' off: ' + [b.left, b.top, b.right, b.bottom].map(Math.round)); if (n.matches('.btn') && b.height < 43) r.push(n.className + ' low ' + b.height); }
            const a = q('.write-model').getBoundingClientRect(); if (a.right > box.left + 2 && a.bottom > box.top + 2 && a.left < box.right) r.push('the model on the card'); const c = q('#play .choices .btn').getBoundingClientRect(); if (c.top < box.bottom - 2) r.push('buttons on the card'); return r; };
            let r; for (let i = 0; i < 60; i++){ r = out(); if (!r.length) break; await sleep(25); } return r; }, least);
          if (shots) await page.screenshot({ path: path.join(shots, 'write-' + w + 'x' + h + '-' + d + '-' + step + '.png') });
          assert.deepEqual(bad, [], [w + 'x' + h, d, step].join(' ')); } }
        await page.context().close();
      }
    },
    /* every line said has a recording */
    voice: async () => {
      const page = await open(); for (const d in HAND){ await page.write(level(d), d, back(HAND[d])); await page.press('.write-done'); await page.press('.write-again'); await page.press('.write-wipe').catch(() => {}); }
      for (const ink of [flip(HAND[3]), [[[10, 10], [90, 130], [10, 130]]]]){ await page.write(0, '3', ink); await page.press('.write-done'); }
      const said = await page.evaluate(() => [...new Set(heard.flatMap(t => t.match(/[^。！？]+[。！？]*/g) || []))]), mine = said.filter(t => /書|自分|お手本|かきかた|赤い丸|向き/.test(t)); assert.ok(mine.length >= 14, mine.join(' '));
      const keys = new Set([...recorded].map(t => t.replace(/[。！？]+$/, ''))); assert.deepEqual(mine.filter(t => !keys.has(t.replace(/[。！？]+$/, ''))), []); await page.context().close();
    }
  };
  let failed = 0;
  for (const name of Object.keys(tests).filter(n => !process.env.WRITE_ONLY || n === process.env.WRITE_ONLY)){
    try{ await tests[name](); console.log('ok ' + name); }
    catch(e){ failed++; console.log('FAIL ' + name + ': ' + e.message); }
  }
  if (errors.length){ failed++; console.log('FAIL page errors: ' + [...new Set(errors)].join(' / ')); }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
