#!/usr/bin/env node
'use strict';
/* おはなの みずやり (the third lap's review), against the built page in an isolated browser
   profile. Never use a child's records.
   Usage: node tools/test-water.cjs   (WATER_DIST=file tries another build; WATER_ONLY=name
   runs one of them; WATER_SHOTS=dir also saves pictures) */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.WATER_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));
const shots = process.env.WATER_SHOTS, URL = 'http://localhost:9/';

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
    await page.goto(URL);
    await page.evaluate(() => {
      const K = window.K = KazuApp, S = K.Store;
      K.Sound.hush(); window.heard = []; K.Sound.say = t => heard.push(t); K.Sound.sfxOn = false; K.Sound.afterSpeech = f => { f(); return () => {}; };
      K.Session._test.intro(false); S.reset(); S.recordDiagnostic([], null);
      window.q = s => document.querySelector(s); window.all = s => [...document.querySelectorAll(s)]; window.sleep = ms => new Promise(r => setTimeout(r, ms));
      window.G = K.School; window.H = G._test; H.instant(true); window.today = () => S.dayNumber();
      // classmates 0..n-1 took their seats `ago` days ago
      window.seat = (n, ago) => { Object.assign(S.school(), { reached: true, welcomed: true, lessons: {} }); for (let i = 0; i < n; i++) S.school().lessons[i] = { n: 1, b: 5, d: today() - ago, last: [5, 0, 0], out: today() - ago, knew: 0 }; S.school().seated = n; S.saveSchool(); };
      window.rec = i => S.school().lessons[i];
      window.water = (miss = 0) => { H.start('water'); const ids = []; for (let i = 0; i < 60 && G.state.phase === 'play'; i++){ if (G.state.stage === 'drill' && ids.length < 9 && !G.state.returned){ ids.push(K.School.state.key); for (let k = 0; k < miss && G.state.stage === 'drill'; k++) H.wrong(); } H.solve(); } return G.state; };
    });
    return page;
  };
  const run = async (o, f, arg) => { const page = await open(o); const r = await page.evaluate(f, arg); await page.context().close(); return r; };

  const tests = {
    /* who is asked, and when: two days after the seat, then ever later; never more than three, once a day, from different places */
    when: async () => {
      const r = await run({}, () => { const o = {};
        o.none = G.thirsty(); seat(1, 1); o.early = G.thirsty(); seat(1, 2); o.due = G.thirsty();
        o.gaps = []; let was = today(); for (let k = 0; k < 7; k++){ if (k){ let n = 0; while (!G.thirsty().length && n++ < 90) window.days = (window.days || 0) + 1; o.gaps.push(today() - was); } was = today(); o.left = water().phase; o.same = G.thirsty().length; }
        o.rec = rec(0).w.slice(1);
        seat(40, 30); K.Store.school().water = 0; o.many = G.thirsty(); o.units = new Set(o.many.map(i => K.SchoolUnits.lessons[i].unit)).size;
        // the one furthest past its time comes first
        seat(9, 3); rec(5).d = rec(5).out = today() - 20; o.first = G.thirsty()[0];
        // a ball is not in its seat; the lesson itself done again counts as having met it
        seat(3, 9); rec(0).out = 0; rec(0).pend = [today() - 9, 0, 0]; rec(1).d = today(); o.who = G.thirsty();
        return o; });
      assert.deepEqual([r.none, r.early, r.due], [[], [], [0]]); assert.deepEqual(r.gaps, [5, 12, 25, 40, 40, 40]); assert.equal(r.left, 'end'); assert.equal(r.same, 0); assert.deepEqual(r.rec, [4, 4]);
      assert.equal(r.many.length, 3); assert.equal(r.units, 3); assert.equal(r.first, 5); assert.deepEqual(r.who, [2]);
    },
    /* alone it grows; put right it stays and comes back sooner; with help it starts its waits again. It never goes back */
    grows: async () => {
      const r = await run({}, () => { const o = {}, f = () => K.SchoolWater.flower(rec(0)).e;
        seat(1, 60); o.seed = f(); water(0); o.one = [f(), rec(0).w.slice(1)]; o.end = [q('.ss-end-title').textContent, q('.ss-end-news').textContent, all('.sc-garden .grew').length]; o.said = heard.at(-1);
        rec(0).w = [today() - 12, 2, 2]; K.Store.school().water = 0; water(1); o.revised = [f(), rec(0).w.slice(1)]; o.kind = q('.ss-end-news').textContent;
        rec(0).w = [today() - 25, 3, 3]; K.Store.school().water = 0; water(2); o.helped = [f(), rec(0).w.slice(1), heard.at(-1)];
        // a third miss: one step down and back to the same question, and one answer is kept for it
        rec(0).w = [today() - 25, 3, 3]; K.Store.school().water = 0; o.down = [water(3).outcomes, rec(0).w.slice(1)]; return o; });
      assert.equal(r.seed, '🌱'); assert.deepEqual(r.one, ['🌿', [1, 1]]); assert.deepEqual(r.end, ['みずやり できたね！', 'おはなが そだったよ', 1]); assert.equal(r.said.startsWith('最後まで、できたね！自分で、いちもん、できたよ。'), true, r.said);
      // the natural voice has every sentence of it
      const spoken = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../src/voices/phrases.json'), 'utf8')).phrases.map(p => p.text));
      for (const line of [r.said, r.helped[2]]) for (const part of line.match(/[^。！？]+[。！？]/g)) assert.ok(spoken.has(part), 'no recording: ' + part);
      assert.deepEqual(r.revised, ['🌷', [1, 2]]); assert.match(r.kind, /げんきに/); assert.deepEqual(r.helped.slice(0, 2), ['🌻', [0, 3]]); assert.doesNotMatch(r.helped[2], /自分で/); assert.deepEqual(r.down, [['supported'], [0, 3]]);
    },
    /* the classroom shows it; leaving halfway keeps what was watered; the record lives through saving, joining and rubbish */
    room: async () => {
      const r = await run({}, () => { const o = {}, S = K.Store;
        seat(12, 4); G.open(); o.room = [all('.sc-desk.out .sc-flower').length, all('.sc-drop').length, all('.sc-water .who img').length, all('.sc-water.now').length, q('.sc-water').getAttribute('aria-label')];
        o.door = G.door().textContent; q('.sc-water').click(); o.play = [G.state.kind, G.state.steps.length, q('.sc-band').textContent, !!q('.sc-band img')]; const first = G.state.steps.length;
        H.solve(); o.kept = Object.values(S.school().lessons).filter(x => x.w).length; H.stop(); G.open(); o.again = [first, G.thirsty().length, all('.sc-water').length];
        water(); G.open(); o.done = [all('.sc-water').length, all('.sc-drop').length, /みずやり/.test(G.door().textContent)]; window.days = (window.days || 0) + 1; G.open(); o.tomorrow = all('.sc-water').length;
        o.others = [S.round(), S.totalStars(), S.data.stickers.filter(k => !/^school:/.test(k)).length]; return o; });
      assert.deepEqual(r.room, [12, 3, 3, 0, 'おはなの みずやり　3もん']); assert.match(r.door, /みずやり/); assert.deepEqual(r.play.slice(0, 2), ['water', 3]); assert.match(r.play[2], /の おはな1／3/); assert.equal(r.play[3], true);
      assert.equal(r.kept, 1); assert.deepEqual(r.again, [3, 3, 1]); assert.deepEqual(r.done, [0, 0, false]); assert.equal(r.tomorrow, 1); assert.deepEqual(r.others, [1, 0, 0]);
    },
    /* every lesson can be asked at every stage of its flower */
    everyLesson: async () => {
      const r = await run({}, () => { const bad = []; let asked = 0;
        for (let i = 0; i < 40; i++) for (const s of [0, 1, 2, 4]){ seat(40, 1); rec(i).d = rec(i).out = today() - 60; rec(i).w = s ? [today() - 50, s, s] : undefined; K.Store.school().water = 0;
          if (G.thirsty().join() !== String(i)){ bad.push(['who', i, s, G.thirsty()]); continue; } const end = water(0); asked++; if (end.phase !== 'end' || end.outcomes.join() !== 'independent' || rec(i).w[1] !== Math.min(4, s + 1)) bad.push([i, s, end.phase, end.outcomes]); }
        return { bad, asked }; });
      assert.deepEqual(r.bad, []); assert.equal(r.asked, 160);
    },
    /* nothing cut, covered or too small, on the sizes it is used at */
    fits: async () => {
      for (const [w, h, dark] of [[1180, 820], [820, 1180], [1024, 768], [507, 768, true], [320, 700]]){
        const page = await open({ w, h, dark }), shot = async n => { if (shots) await page.screenshot({ path: path.join(shots, 'water-' + w + '-' + n + '.png') }); };
        const inside = s => page.evaluate(s => all(s).filter(n => n.offsetParent).flatMap(n => { const r = n.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || n.scrollWidth > n.clientWidth + 1 ? [s + ' ' + n.textContent + [r.left, r.right, n.scrollWidth, n.clientWidth].map(Math.round)] : []; }), s);
        await page.evaluate(async () => { seat(40, 1); [3, 9, 24].forEach((i, k) => { rec(i).d = rec(i).out = today() - 60; rec(i).w = [today() - 50, k + 1, k + 1]; }); K.Store.school().photo = { d: today(), s: Array.from({ length: 40 }, (x, i) => i) };
          for (let u = 0; u < 10; u++) K.Store.school().units[u] = { n: 1, b: 5, d: today() - 1 }; G.open(); await sleep(250); });
        await shot('room');
        const room = await page.evaluate(() => { const b = q('.sc-water').getBoundingClientRect(), pad = n => n.getBoundingClientRect(); return { h: b.height, lit: !!q('.sc-water.now'), say: heard.at(-1),
          cut: all('.sc-desk.out').filter(d => { const D = pad(d), f = pad(d.querySelector('.sc-flower')); return f.right > D.right + 1 || f.bottom > D.bottom + 1 || f.width > D.width * .62; }).length }; });
        assert.ok(room.h >= 44, w + ' card ' + room.h); assert.equal(room.cut, 0, w + ' flowers'); assert.equal(room.lit, true); assert.match(room.say, /光っているボタン/);
        for (const s of ['.sc-water', '.sc-water b', '.sc-desk', '.sc-count', '.sc-count > *']) assert.deepEqual(await inside(s), [], w + ' ' + s);
        /* halfway through the year: the day's lessons stand above it, and the desks keep a finger's height */
        const mid = await page.evaluate(async () => { const S = K.Store.school(); for (let i = 24; i < 40; i++) delete S.lessons[i]; S.photo = null; S.lessons[22].out = S.lessons[23].out = 0; S.lessons[22].pend = S.lessons[23].pend = [today() - 3, 0, 0]; S.units = {}; G.open(); await sleep(250);
          const B = n => n.getBoundingClientRect(), t = B(q('.sc-table')), c = B(q('.sc-water')), d = B(q('.sc-desks')); return { plan: all('.sc-period').length, lit: !!q('.sc-water.now'), order: t.bottom <= c.top + 1 && c.bottom <= d.top + 1, desk: Math.min(...all('.sc-desk.out').map(n => B(n).height)) }; });
        assert.deepEqual([mid.plan, mid.lit, mid.order], [3, false, true], w + ' midway'); assert.ok(mid.desk >= 40, w + ' desks ' + mid.desk); await shot('mid');
        await page.evaluate(async () => { q('.sc-water').click(); await sleep(250); }); await shot('play');
        for (const s of ['.sc-band', '.sc-band > *', '.sc-top', '.sc-eye', '.lab-key']) assert.deepEqual(await inside(s), [], w + ' ' + s);
        const top = await page.evaluate(() => { const a = q('.sc-band').getBoundingClientRect(), b = q('.sc-eye').getBoundingClientRect(); return a.right <= b.left + 1 || a.bottom <= b.top + 1; }); assert.equal(top, true, w + ' band over the hint button');
        await page.evaluate(async () => { for (let i = 0; i < 40 && G.state.phase === 'play'; i++) H.solve(); await sleep(250); }); await shot('end');
        for (const s of ['.sc-garden', '.ss-end-news', '.ss-end-title']) assert.deepEqual(await inside(s), [], w + ' ' + s);
        await page.context().close();
      }
    },
    /* the grown-up's page says what it is and when the next is */
    parent: async () => {
      const r = await run({}, () => { seat(40, 4); rec(1).w = [today(), 1, 1]; K.Parent.render(); K.UI.show('parent'); heard.length = 0; const t = all('#parent .sheet-inner > section')[0].textContent;
        return { week: /復習　「おはなの みずやり」3問/.test(t), rows: all('.sp-water').map(n => n.textContent).slice(0, 2), note: q('.lab-parent-more') ? /花はしぼまず/.test(q('#parent').textContent) : false, said: heard.length }; });
      assert.equal(r.week, true); assert.equal(r.note, true); assert.match(r.rows[0], /🌱　まだ出ていません。そろそろ/); assert.match(r.rows[1], /🌿　今日やりました。次は5日後/); assert.equal(r.said, 0);
    },
    /* kept in the record: sound values stay, the rest is left out; two copies joined keep the later day and the taller flower */
    record: async () => {
      const r = await run({}, () => { const S = K.Store, o = {}, t = today(), ws = () => [0, 1, 2, 3].map(i => rec(i) && rec(i).w || null), give = f => { const d = JSON.parse(text), b = d.data || d; f(b.school); S.importText(JSON.stringify(d)); };
        seat(4, 9); rec(0).w = [t - 3, 1, 3]; rec(1).w = [t - 1, 2, 2]; S.school().water = t; S.saveSchool(); const text = S.exportText();
        S.reset(); S.importText(text); o.back = [ws(), S.school().water === t];
        S.reset(); give(x => { x.lessons[0].w = [t - 1, 9, 9]; x.lessons[1].w = ['x', 1, 1]; x.lessons[2].w = 'no'; x.lessons[3].out = 0; x.lessons[3].w = [t, 1, 1]; x.water = -4; }); o.clean = [ws(), S.school().water];
        S.reset(); S.importText(text); give(x => { x.lessons[0].w = [t - 1, 0, 1]; x.lessons[1].w = [t - 9, 4, 4]; x.lessons[2].w = [t - 2, 1, 1]; delete x.water; }); o.joined = [ws(), S.school().water === t];
        S.reset(); give(x => { Object.values(x.lessons).forEach(l => { delete l.w; }); delete x.water; }); o.old = [ws(), S.school().water, G.thirsty().length];
        return { o, t }; });
      const { o, t } = r;
      assert.deepEqual(o.back, [[[t - 3, 1, 3], [t - 1, 2, 2], null, null], true]); assert.deepEqual(o.clean, [[[t - 1, 4, 4], null, null, null], 0]);
      assert.deepEqual(o.joined, [[[t - 1, 0, 3], [t - 1, 2, 4], [t - 2, 1, 1], null], true]); assert.deepEqual(o.old, [[null, null, null, null], 0, 3]);
    }
  };
  let failed = 0;
  for (const name of Object.keys(tests).filter(n => !process.env.WATER_ONLY || n === process.env.WATER_ONLY)){
    try{ await tests[name](); console.log('ok ' + name); }
    catch(e){ failed++; console.log('FAIL ' + name + ': ' + e.message); }
  }
  if (errors.length){ failed++; console.log('FAIL page errors: ' + [...new Set(errors)].join(' / ')); }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
