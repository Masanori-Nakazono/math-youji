#!/usr/bin/env node
'use strict';
/* しょうがっこうの さんすう (the third lap), against the built page in an isolated browser
   profile. Never use a child's records.
   Usage: node tools/test-school.cjs     (REVIEW_SCREENSHOTS=dir also saves pictures;
   REVIEW_DIST=file tries another build; REVIEW_ONLY=name runs one of them;
   SCHOOL_ALL=1 prints every flaw the layout check finds, not the first twelve;
   SCHOOL_FROM and SCHOOL_TO have it look at some of the lessons only) */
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
      // the second lap finished but for `skip`, then the school as it stands on its first day
      window.secondBut = skip => { allBut(); K.Rounds.unlocked(); K.Rounds.select(2); return allBut2(skip); };
      window.allBut2 = skip => { const S = K.Store; K.Games.list.forEach(g => [0, 1, 2].forEach(i => { const k = g.id + ':' + i; S.data.stars[k] = 3; S.data.plays[k] = 1; if (k !== skip) S.addSticker(k); }));
        K.Rounds.rewardKeys().forEach(k => { if (k === skip) return; if (k.startsWith('treasure:')){ if (!S.data.treasures.includes(k.slice(9))) S.data.treasures.push(k.slice(9)); } else S.addSticker(k); if (S.isPending(k)) S.confirmSticker(k); });
        return K.Rounds.progress(2).missing; };
      window.G = K.School; window.H = G._test;
      window.enrol = () => { Object.assign(K.Store.school(), { reached: true, welcomed: true }); K.Store.saveSchool(); H.instant(true); };
      // every lesson open, nobody still to come
      window.enrolAll = () => { enrol(); for (let i = 0; i < K.SchoolUnits.lessons.length; i++) K.Store.school().lessons[i] = { n: 3, b: 5, d: 1, last: [5, 0, 0], out: 1, knew: 0 }; };
      window.tap = s => { const n = q(s); if (!n) throw new Error('nothing at ' + s); n.click(); };
      // the whole run answered; `miss` = how many counted questions get one wrong answer first
      window.through = (miss = 0) => { let k = 0; for (let i = 0; i < 80 && G.state.phase === 'play'; i++){ if (['drill', 'use'].includes(G.state.stage) && k < miss && H.wrong()) k++; H.solve(); } return G.state; };
      window.nextDay = (n = 1) => { window.later = (window.later || 0) + n * 864e5; };
    }, o.voice);
    return page;
  };
  const snap = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, 'school-' + name + '.png') }); };
  const run = async (o, f, arg, name) => { const page = await open(o); const r = await page.evaluate(f, arg); if (name) await snap(page, name); await page.context().close(); return r; };

  const tests = {
    /* the grown-up's page: the lesson that comes next stands first, with something to do at home */
    parentWeek: async () => {
      const r = await run({ date: '2027-01-08T10:00:00' }, () => { const o = {}, S = K.Store, d = S.dayNumber();
        const page = () => { K.Parent.render(); K.UI.show('parent'); return all('#parent .sheet-inner > section')[0]; };
        const rows = () => [...page().querySelectorAll('.todo')].map(n => [n.querySelector('.mk').textContent, n.querySelector('b').textContent, n.textContent, !!n.querySelector('.athome')]);
        const mate = (last, more) => Object.assign({ n: 1, b: last[0], d: d - 1, last, out: 0, knew: 0 }, more), sat = () => mate([5, 0, 0], { out: d - 1 });
        const school = () => S.school();
        S.reset(); S.recordDiagnostic([], null); o.shut = [G.parentWeek().length, page().textContent.includes('レッスン'), all('#parent .sheet-inner > section').findIndex(n => n.matches('.school-parent'))];
        secondBut(); enrol(); o.first = rows(); o.place = all('#parent .sheet-inner > section').findIndex(n => n.matches('.school-parent')); o.stale = /2周目の記録は|2周目で復習/.test(q('#parent').textContent);
        o.pace = /40レッスンのうち0レッスン.*終える必要はありません/.test(q('#parent').textContent);
        for (let i = 0; i < 11; i++) school().lessons[i] = sat();
        [0, 1].forEach(u => school().units[u] = { n: 1, b: 5, d: d - 1 });
        school().lessons[9] = mate([3, 0, 2], { pend: [d - 1, 0, 1] }); school().lessons[10] = mate([4, 1, 0], { pend: [d, d, 0], d });
        school().lessons[11] = mate([1, 2, 2], { n: 3 }); school().helps[11] = 4; school().lessons[12] = mate([2, 3, 0], { n: 2, d }); S.saveSchool(); o.mid = rows();
        // three goes that never passed, the rest done: it is the next lesson itself, and said once
        for (let i = 12; i < 40; i++) school().lessons[i] = sat(); school().lessons[9] = sat(); school().lessons[10] = sat(); for (let u = 0; u < 10; u++) school().units[u] = { n: 1, b: 5, d: d - 1 };
        Object.values(school().lessons).concat(Object.values(school().units)).forEach(x => { x.d = d - 9; }); S.saveSchool(); o.last = rows();
        school().lessons[11] = sat(); S.saveSchool(); o.done = rows(); o.open = all('#parent .sp-unit[open]').length;
        window.later = 120 * 864e5; o.spring = q('#parent') && (page(), q('#parent').textContent.includes('学校の授業に合わせて')); return o; });
      assert.equal(r.shut[0], 0); assert.equal(r.shut[1], false); assert.ok(r.shut[2] > 1); assert.equal(r.place, 1); assert.equal(r.stale, false); assert.equal(r.pace, true);
      assert.equal(r.first.length, 1); assert.deepEqual([r.first[0][0], r.first[0][3]], ['◎', true]); assert.match(r.first[0][1], /次のレッスン　1「たりるかな」/);
      assert.deepEqual(r.mid.map(x => x[0]), ['◎', '△', '△', '○'], JSON.stringify(r.mid)); assert.match(r.mid[0][1], /13「/); assert.match(r.mid[0][2], /2回取り組みました。直近は5問中、自力で初回正解 2問・答え直し 3問です/);
      assert.match(r.mid[1][1], /12「/); assert.match(r.mid[1][2], /下りたのは4回/); assert.match(r.mid[2][1], /10「/); assert.match(r.mid[3][2], /きょうできるのは1レッスン/);
      assert.equal(r.last.length, 1); assert.match(r.last[0][1], /12「/); assert.match(r.last[0][2], /前回から9日あいています/);
      assert.equal(r.done.length, 1); assert.match(r.done[0][1], /40レッスンを、すべて終えています/); assert.equal(r.open, 0); assert.equal(r.spring, true);
    },
    /* ten units, the present one open; a row says what the lesson is for; nothing here is spoken, cut or too small */
    parentUnits: async () => {
      for (const [w, h] of [[1180, 820], [820, 1180], [507, 768]]){
        const r = await run({ w, h }, async () => { const o = {}; secondBut(); enrol(); const S = K.Store.school(), d = K.Store.dayNumber();
          for (let i = 0; i < 13; i++) S.lessons[i] = { n: 1, b: 5, d, last: i % 2 ? [3, 1, 1] : [5, 0, 0], out: d, knew: i % 3 ? 0 : 1 }; [0, 1].forEach(u => S.units[u] = { n: 1, b: 5, d }); K.Store.saveSchool();
          heard.length = 0; K.Parent.render(); K.UI.show('parent'); await sleep(60); o.units = all('.sp-unit').length; o.open = all('.sp-unit[open]').map(n => n.dataset.unit); o.height = q('.school-parent').offsetHeight / innerHeight;
          all('.sp-unit, .sp-lesson').forEach(n => { n.open = true; }); await sleep(60);
          const S2 = K.SchoolUnits.lessons, body = all('.sp-more'); o.rows = body.length; o.said = heard.length;
          o.empty = body.filter(n => n.querySelectorAll('p').length < 2 || [...n.querySelectorAll('p')].some(p => p.textContent.length < 18)).length;
          o.same = new Set(body.map(n => n.textContent)).size; o.dots = all('.sp-lesson').slice(0, 13).filter(n => n.querySelectorAll('.sp-dots i').length !== 5).length;
          o.small = all('.school-parent summary').filter(n => n.getBoundingClientRect().height < 44).length;
          o.over = all('.school-parent *').filter(n => { const b = n.getBoundingClientRect(), p = q('.school-parent').getBoundingClientRect(); return b.width && (b.right > p.right + 1 || b.left < p.left - 1); }).length;
          const row = q('.sp-lesson[data-lesson="8"]'); o.title = row.querySelector('summary b').textContent === '9 ' + S2[8].title; return o; });
        assert.deepEqual([r.units, r.open, r.rows, r.said, r.empty, r.same, r.dots, r.small, r.over, r.title], [10, ['2'], 40, 0, 0, 40, 0, 0, 0, true], w + 'x' + h + ' ' + JSON.stringify(r));
        assert.ok(r.height < 2.6, 'the third lap takes ' + r.height + ' screens');
      }
    },
    /* the second lap's 156, and nothing less, opens the gate; once open it stays so */
    gate: async () => {
      const r = await run({}, async () => {
        const o = {}, door = () => { K.Home.render(); return q('#home .school-door'); };
        K.UI.show('home'); o.first = [G.unlocked(), door().className, door().textContent, all('#home .round-choice').length];
        door().click(); o.said = heard.at(-1); o.stay = K.UI.currentName();
        o.lapOne = allBut().length; o.afterOne = G.unlocked();
        K.Rounds.unlocked(); K.Rounds.select(2); o.left = allBut2('count:0'); o.almost = [G.unlocked(), door().textContent];
        K.Store.addSticker('count:0'); if (K.Store.isPending('count:0')) K.Store.confirmSticker('count:0');
        o.open = [G.unlocked(), door().className, q('#home .home-kazu-line, #home .speech') ? q('#home').textContent.includes('しょうがっこうの もんが ひらいたよ') : null];
        door().click(); o.gate = [K.UI.currentName(), !q('.sc-gate').hidden, q('.sc-sign').textContent];
        H.instant(true); tap('.sc-enter'); o.room = [!q('.sc-room').hidden, all('.sc-desk').length, all('.sc-line').length, heard.at(-1)];
        G.open(); o.again = q('.sc-gate').hidden; o.greet = G.greeting();
        K.Rounds.select(1); o.lap1 = [G.unlocked(), /open/.test(door().className), /fresh/.test(door().className)];
        return o; }, null);
      assert.equal(r.first[0], false); assert.doesNotMatch(r.first[1], /open/); assert.match(r.first[2], /🔒/); assert.equal(r.first[3], 2);
      assert.match(r.said, /２周目のシール156枚/); assert.equal(r.stay, 'home');
      assert.deepEqual([r.lapOne, r.afterOne], [0, false]); assert.deepEqual(r.left, ['count:0']); assert.equal(r.almost[0], false); assert.match(r.almost[1], /あと 1まい/);
      assert.equal(r.open[0], true); assert.match(r.open[1], /open.*fresh/); assert.equal(r.open[2], true);
      assert.deepEqual(r.gate, ['school', true, 'ようこそしょうがっこうの さんすう']);
      assert.deepEqual(r.room.slice(0, 3), [true, 40, 4]); assert.match(r.room[3], /きみの教室/);
      assert.equal(r.again, true); assert.equal(r.greet, null); assert.deepEqual(r.lap1, [true, true, false]);
    },
    /* the page that gives the second lap's last sticker says so, whichever kind it was */
    lastSticker: async () => {
      const r = await run({}, () => { const o = {}; o.left = secondBut('count:1').length; delete K.Store.data.stars['count:1'];
        K.Session.startLevel(K.Games.byId.count, 1); finish(); flush(); const page = K.UI.currentName();
        o.owned = K.Store.isPending('count:1') ? 'ball' : 'out'; if (o.owned === 'out') o.news = [page, q('#result').textContent.includes(K.School.NEWS.text), heard.some(t => t.includes('小学校の門が、開いた'))];
        o.once = K.School.justOpened(); return o; });
      assert.equal(r.left, 1); assert.equal(r.owned, 'out'); assert.deepEqual(r.news, ['result', true, true]); assert.equal(r.once, false);
    },
    /* nine questions in order, five of them counted; three right alone → the ball, two of three another day → the seat */
    lessonFlow: async () => {
      const r = await run({ date: '2026-12-28T10:00:00' }, () => {
        enrol(); const o = {};
        G.open(); o.plan = all('.sc-period').map(b => b.dataset.kind + b.dataset.id); o.now = all('.sc-period.now').length;
        o.shut = [G.lessonOpen(0), G.lessonOpen(1)];
        tap('.sc-period.now'); o.page = [q('.sc-lead b').textContent, !!q('.sc-knew')]; tap('.sc-start');
        o.steps = G.state.steps; const s = through(2); o.end = [s.phase, s.outcomes, s.got, G.mateState(0), G.seated()];
        o.berry = K.Store.todayCount(); o.opened = G.lessonOpen(1); o.due = G.due(0);
        nextDay(); o.due2 = G.due(0); G.open(); o.plan2 = all('.sc-period').map(b => b.dataset.kind + b.dataset.id);
        H.start('check', 0); o.checkSteps = G.state.steps; o.waitEnd = through(2).got; o.sameDay = G.due(0);
        nextDay(); H.start('check', 0); o.seat = [through(1).got, G.mateState(0), G.seated()];
        o.shelf = K.Store.roundData(1).stickers.filter(k => /^school/.test(k)); G.open(); o.desk = [all('.sc-desk.out').length, q('.sc-count b').textContent];
        H.start('lesson', 1); o.five = [through(0).got, G.mateState(1), G.seated()]; o.again = (H.start('lesson', 1), through(0).got);
        // the same lesson passed again on another day does instead of the three questions
        H.start('lesson', 2); o.b2 = through(1).got; o.b2same = (H.start('lesson', 2), through(1).got); nextDay(); o.b2next = (H.start('lesson', 2), through(1).got);
        return o; });
      assert.deepEqual(r.plan, ['lesson0']); assert.equal(r.now, 1); assert.deepEqual(r.shut, [true, false]); assert.deepEqual(r.page, ['たりるかな', true]);
      assert.deepEqual(r.steps, ['warm', 'warm', 'try', 'find', 'drill', 'drill', 'drill', 'drill', 'use']);
      assert.deepEqual(r.end, ['end', ['revised', 'revised', 'independent', 'independent', 'independent'], 'ball', 'ball', 0]);
      assert.equal(r.berry, 9); assert.equal(r.opened, true); assert.deepEqual([r.due, r.due2], [false, true]); assert.deepEqual(r.plan2, ['lesson1', 'check0']);
      assert.deepEqual(r.checkSteps, ['drill', 'drill', 'drill']); assert.equal(r.waitEnd, 'wait'); assert.equal(r.sameDay, false);
      assert.deepEqual(r.seat, ['out', 'out', 1]); assert.deepEqual(r.shelf, ['school:0']); assert.deepEqual(r.desk, [1, 'ひとり']);
      assert.deepEqual(r.five, ['out', 'out', 2]); assert.equal(r.again, 'again'); assert.deepEqual([r.b2, r.b2same, r.b2next], ['ball', 'wait', 'out']);
    },
    /* a miss in じゅんび brings the step below; a third miss later on, the step below and the same question again */
    stepsDown: async () => {
      const r = await run({}, () => {
        enrol(); const o = {}; [0, 1, 2].forEach(i => { H.start('lesson', i); through(0); });
        H.start('lesson', 3); H.wrong(); o.hint1 = q('#school .lab-hint').textContent; H.solve(); H.solve(); o.warm = G.state.steps.slice(0, 6); o.at = G.state.stage;
        while (G.state.stage !== 'drill') H.solve();
        const key = G.state.key, n = G.state.steps.length, picture = q('.sc-stage').children.length;
        H.wrong(); o.one = [G.state.misses, G.state.helped]; H.wrong(); o.two = [G.state.misses, G.state.helped]; H.wrong();
        o.down = [G.state.stage, G.state.steps.length - n, G.state.key !== key]; H.solve(); o.down2 = G.state.stage; H.solve();
        o.back = [G.state.stage, G.state.key === key, G.state.returned, q('.sc-stage').children.length >= picture, G.state.steps.length - n];
        H.wrong(); H.wrong(); o.hand = [G.state.stage, G.state.key === key, all('#school .ss-point').map(b => b.dataset.v), String(H.want.key)];
        H.solve(); o.out = G.state.outcomes; o.helps = K.Store.school().helps[3];
        // 👀 costs no miss but is help; and three goes that fall short still open the next lesson
        tap('.sc-eye'); o.eye = [G.state.misses, G.state.helped, q('#school .lab-hint').hidden];
        through(5); o.none = G.mateState(3); o.next1 = G.lessonOpen(4); [1, 2].forEach(() => { H.start('lesson', 3); through(5); }); o.next3 = [G.mateState(3), G.lessonOpen(4), G.timetable()[0].id];
        return o; });
      assert.ok(r.hint1.length > 5); assert.deepEqual(r.warm, ['warm', 'warm', 'easy', 'easy', 'again', 'try']); assert.equal(r.at, 'easy');
      assert.deepEqual(r.one, [1, false]); assert.deepEqual(r.two, [2, true]); assert.deepEqual(r.down, ['help', 2, true]); assert.equal(r.down2, 'help');
      assert.deepEqual(r.back, ['drill', true, true, true, 2]); assert.deepEqual(r.hand.slice(0, 2), ['drill', true]); assert.deepEqual(r.hand[2], [r.hand[3]]);
      assert.deepEqual(r.out, ['supported']); assert.equal(r.helps, 1); assert.deepEqual(r.eye, [0, true, false]);
      assert.equal(r.none, 'none'); assert.equal(r.next1, false); assert.deepEqual(r.next3, ['none', true, 4]);
    },
    /* 「もう しってるよ」 and まとめ */
    knownAndSummary: async () => {
      const r = await run({}, () => {
        enrol(); const o = {};
        H.start('knew', 0); o.steps = G.state.steps; o.short = [through(2).got, G.mateState(0), K.Store.school().lessons[0].n];
        H.start('knew', 0); o.four = [through(1).got, K.Store.school().lessons[0].knew]; H.start('knew', 1); o.five = through(0).got;
        o.known = K.SchoolUnits.lessons.map(l => !!l.known);
        o.early = (H.start('unit', 0), G.unitReady(0)); [2, 3, 4, 5, 6].forEach(i => { H.start('lesson', i); through(0); });
        o.ready = [G.unitReady(0), G.unitReady(1)]; G.open(); o.first = q('.sc-period.now').dataset.kind; o.deco = all('.sc-deco').length;
        tap('.sc-period.now'); o.sum = G.state.steps.length; through(0); o.lit = G.unitDone(0); o.lamp = !!q('.sc-lamp.on'); G.open(); o.deco2 = all('.sc-deco').length;
        [7, 8].forEach(i => { H.start('lesson', i); through(0); }); H.start('unit', 1); o.sum2 = G.state.steps.length; through(0); G.open();
        o.rest = [G.seated(), all('.sc-period').map(b => b.dataset.kind + b.dataset.id), !!q('.sc-rest')];
        tap('.sc-mapbtn'); o.map = [all('.sc-place').length, all('.sc-place.lit').length, all('.sc-place.later').length, all('.sc-lesson').length];
        /* the kitchen and the library: their まとめ comes when all of their own are done, and its last two are from the place before */
        for (let i = 9; i < 40; i++){ H.start('lesson', i); through(0); const u = { 14: 2, 21: 3, 24: 4, 26: 5, 32: 6, 33: 7, 36: 8, 39: 9 }[i]; if (u){ o['done' + u] = [G.unitReady(u), G.timetable()[0].kind]; H.start('unit', u); o.heard = 0; through(0); o['lit' + u] = G.unitDone(u); } }
        o.said = heard.filter(t => /(室|小屋|校庭|台|バス|飲み場)のまとめ/.test(t)).length; G.open(); o.all = [G.seated(), all('.sc-period').length, !!q('.sc-rest'), all('.sc-deco').length];
        return o; });
      assert.deepEqual(r.steps, ['drill', 'drill', 'drill', 'drill', 'use']); assert.deepEqual(r.short, ['none', 'none', 0]); assert.deepEqual(r.four, ['ball', 1]); assert.equal(r.five, 'out');
      assert.deepEqual(r.known.map((x, i) => x ? i + 1 : 0).filter(Boolean), [1, 2, 3, 4, 5, 8, 10, 11, 12, 14, 16, 18, 23, 24, 28, 32, 34, 40]); assert.equal(r.early, false); assert.deepEqual(r.ready, [true, false]);
      assert.deepEqual([r.first, r.deco, r.sum, r.lit, r.lamp, r.deco2, r.sum2], ['unit', 0, 5, true, true, 1, 5]);
      assert.deepEqual(r.rest, [8, ['lesson9'], false]); assert.deepEqual(r.map, [10, 2, 0, 50]);
      [2, 3, 4, 5, 6, 7, 8, 9].forEach(u => assert.deepEqual([u, r['done' + u], r['lit' + u]], [u, [true, 'unit'], true])); assert.equal(r.said, 9); assert.deepEqual(r.all, [39, 0, true, 10]);
    },
    /* all forty seated: called ten at a time, two changed over, taken, kept, and taken again */
    photo: async () => {
      const r = await run({ date: '2026-12-28T10:00:00' }, () => {
        const o = {}, S = K.Store; enrolAll(); S.school().lessons[39].out = 0; S.saveSchool(); G.open(); o.notYet = !!q('.sc-photo-go');
        S.school().lessons[39].out = 1; for (let i = 0; i < 10; i++) S.school().units[i] = { n: 1, b: 5, d: 1 }; G.open(); o.go = q('.sc-photo-go').className; o.rest = q('.sc-rest').textContent; tap('.sc-photo-go');
        const names = () => all('.sc-desk.out').map(b => b.getAttribute('aria-label')); o.rows = [names().length]; o.early = !!q('.sc-shoot');
        for (let i = 0; i < 4; i++){ tap('.sc-call'); o.rows.push(names().length); o.count = q('.sc-count b').textContent; } o.said = heard.slice(-4);
        const was = names(); all('.sc-desk.out')[0].click(); o.held = all('.sc-desk.held').length; all('.sc-desk.out')[39].click(); const now = names();
        o.swap = [now[0] === was[39], now[39] === was[0], now.slice(1, 39).join() === was.slice(1, 39).join(), new Set(now).size, all('.sc-desk.held').length];
        all('.sc-desk.out')[5].click(); all('.sc-desk.out')[5].click(); o.same = names().join() === now.join() && !all('.sc-desk.held').length;
        tap('.sc-shoot'); const P = S.school().photo; o.kept = [P.s.length, P.d === S.dayNumber(), all('.sc-print .sc-desk img').length, q('.sc-caption small').textContent];
        const text = S.exportText(); q('#school .topbar .btn-round').click(); o.back = [!!q('.sc-desks'), !q('.sc-print')]; tap('.sc-photo-go'); o.again = !!q('.sc-print');
        tap('.sc-retake'); all('.sc-desk.out')[0].click(); all('.sc-desk.out')[1].click(); o.untouched = S.school().photo.s.join() === P.s.join(); tap('.sc-shoot'); o.retaken = S.school().photo.s[0] === P.s[1] && S.school().photo.s[1] === P.s[0];
        o.parent = G.parentSummary().textContent; S.reset(); S.importText(text); o.restored = JSON.stringify(S.school().photo) === JSON.stringify(P);
        const d = JSON.parse(text), box = d.data || d; box.school.photo.s[0] = box.school.photo.s[1]; S.reset(); S.importText(JSON.stringify(d)); o.bad = S.school().photo; return o; });
      assert.equal(r.notYet, false); assert.match(r.go, /now/); assert.match(r.rest, /ぜんぶ できたね/); assert.deepEqual(r.rows, [0, 10, 20, 30, 40]); assert.equal(r.early, false); assert.equal(r.count, '40にん'); assert.match(r.said.join(), /四十人/);
      assert.equal(r.held, 1); assert.deepEqual(r.swap, [true, true, true, 40, 0]); assert.equal(r.same, true); assert.deepEqual(r.kept, [40, true, 40, '2026ねん 12がつ 28にち']);
      assert.deepEqual([r.back, r.again, r.untouched, r.retaken, r.restored, r.bad], [[true, true], true, true, true, true, null]); assert.match(r.parent, /クラス写真を撮りました（2026\/12\/28）/);
    },
    /* the first two laps are not touched by anything done here */
    lapsUntouched: async () => {
      const r = await run({}, () => {
        secondBut(); const S = K.Store, o = {};
        const look = () => JSON.stringify([1, 2].map(n => { const d = S.roundData(n); return [d.stars, d.plays, d.stickers.filter(k => !/^school/.test(k)), d.facts, d.pending, d.treasures, K.Rounds.progress(n)]; }).concat([S.round(), S.data.reviewRecords]));
        o.open = G.unlocked(); enrol(); const was = look();
        for (let i = 0; i < 40; i++){ H.start('lesson', i); through(i % 3); } H.start('unit', 0); through(1); G.open(); G.collection(); G.parentSummary();
        o.same = was === look(); o.round = S.round(); o.seated = G.seated(); o.games = K.Games.list.some(g => /^school/.test(g.id)); return o; });
      assert.equal(r.open, true); assert.equal(r.same, true); assert.equal(r.round, 2); assert.ok(r.seated >= 2); assert.equal(r.games, false);
    },
    /* a backup there and back, two joined, a damaged one, and one from before the school */
    backups: async () => {
      const r = await run({}, () => {
        enrol(); const S = K.Store, o = {}, J = JSON.stringify; [0, 1].forEach(i => { H.start('lesson', i); through(i); }); H.start('lesson', 2); through(5);
        const before = J(S.school()), text = S.exportText(), load = t => S.importText(t);
        S.reset(); o.empty = [S.school().reached, G.seated()]; o.ok = !!load(text); o.same = J(S.school()) === before;
        const bad = JSON.parse(text), d = bad.data || bad; d.school = { reached: 'x', lessons: { 0: { n: -4, b: 99, last: 'q', pend: [1], out: 'no' }, 77: { n: 1 }, x: null }, units: 7, helps: { 0: 1e9 } };
        load(J(bad)); G.open(); o.bad = [K.UI.currentName(), J(S.school()).length < 600, G.seated()]; delete d.school; load(J(bad)); o.old = !!S.school().lessons; return o; });
      assert.deepEqual(r.empty, [false, 0]); assert.equal(r.ok, true); assert.equal(r.same, true); assert.equal(r.bad[1], true); assert.equal(r.old, true);
    },
    /* every lesson's questions, many times over: the answer worked out again here from the
       question's own numbers, the right way through passes without a miss, a wrong one is one miss */
    questions: async () => {
      const parts = [0, 1, 2, 3, 4, 5, 6].map(p => [0, 1, 2, 3, 4].map(i => p + i * 7).concat(p + 35).filter(i => i < 40));
      const rs = await Promise.all(parts.map(ids => run({}, ids => {
        enrolAll();
        const o = { n: 0, bad: [], kinds: {} }, say = [];
        const truth = k => { const [t, rest] = k.split(/:(.*)/s), a = (rest.match(/\d+/g) || []).map(Number);
          if (t === 'split' || t === 'egg') return a[0] - a[1]; if (t === 'count') return a[0]; if (t === 'enough') return a[0];
          if (t === 'table') return a[0] - (a[1] + Number(String(rest.split(',')[1]).slice(-1)) - 0) - 0; if (t === 'other') return a[0] + 1 - a[1]; if (t === 'seats') return a[0] - a[1];
          const m = /^(calc|act|equation|grow):[a-z]*?([pm])(\d+),(\d+)/.exec(k); if (m) return m[2] === 'p' ? +m[3] + +m[4] : m[3] - m[4];
          const c = /^column:([pm])(\d+),(\d+),(\d+)$/.exec(k); if (c) return c[1] === 'p' ? c[2] - c[3] - c[4] : +c[3] + +c[4];
          if (t === 'units' || t === 'tens' || t === 'place' || t === 'bundle' || t === 'group' || t === 'where' || t === 'class') return a[0]; if (t === 'gap') return Math.abs(a[0] - a[1]); if (t === 'part') return a[0] % 10;
          if (t === 'three' || t === 'ride'){ const x = /^(\d+)([pm])(\d+)([pm])(\d+)/.exec(rest), g = (v, o, y) => o === 'p' ? v + +y : v - y; return t === 'ride' ? g(+x[1], x[2], x[3]) : g(g(+x[1], x[2], x[3]), x[4], x[5]); }
          if (t === 'short' || (t === 'cups' && !/h$/.test(rest))) return a[0]; if (t === 'cupsgap') return Math.abs(a[0] - a[1]);
          if (t === 'hop') return a[0] + a[1] * (/-/.test(rest) ? -1 : 1); if (t === 'chart') return a[0] + a[1]; if (t === 'sum') return rest[0] === 'p' ? a[0] + a[1] : a[0] - a[1]; if (t === 'kind1') return a[a[a.length - 1]];
          if (/^row:/.test(k)){ const L = rest.split('/')[0].split(',').map(Number), h = Number(rest.split('/')[1]); return h ? L[0] + h * (h > 1 ? L[1] - L[0] : L[2] - L[1]) : L[1] - (L[2] - L[1]); }
          return null; };
        /* the right choice of the boards of units 5〜7, worked out from the numbers in the key */
        const chosen = k => { const [t, rest] = k.split(/:(.*)/s), top = (L, f) => L.indexOf(f(...L));
          if (t === 'long'){ const [rank, r] = rest.split(':'), L = r.split('/')[0].split(',').map(Number), by = L.slice().sort((x, y) => y - x); return L.indexOf(rank === 'long' ? by[0] : rank === 'short' ? by[by.length - 1] : by[1]); }
          if (t === 'sides'){ const [h, w] = rest.match(/\d+/g).map(Number); return h > w ? 0 : w > h ? 1 : 2; } if (t === 'pass'){ const [d, w] = rest.match(/\d+/g).map(Number); return w < d ? 0 : 1; } if (t === 'bigger'){ const [x, y] = rest.match(/\d+/g).map(Number); return (x > y) !== /s$/.test(rest) ? 0 : 1; }
          if (t === 'read'){ const [ask, r] = rest.split(':'), [l, x] = r.split('/'), L = l.split(',').map(Number); return ask === 'most' ? top(L, Math.max) : ask === 'least' ? top(L, Math.min) : ask === 'same' ? L.findIndex((v, i) => i !== +x && v === L[x]) : null; }
          if (t === 'two'){ const [ask, r] = rest.split(':'), [l, x] = r.split('/'), [A, B] = l.split('|').map(y => y.split(',').map(Number)); return ask === 'when' ? (A[x] > B[x] ? 0 : 1) : ask === 'most' ? top(x === 'd0' ? A : B, Math.max) : null; }
          /* units 8〜10 */
          if (t === 'level' || t === 'wide'){ const L = rest.slice(1).split(',').map(Number); return top(L, rest[0] === 's' ? Math.min : Math.max); } if (t === 'pour' && !/h$/.test(rest)) return top(rest.split(',').map(Number), Math.max);
          if (t === 'cupsmore'){ const [x, y] = rest.match(/\d+/g).map(Number); return x > y ? 0 : 1; } if (t === 'direct'){ const f = +/\d/.exec(rest)[0]; return /^over/.test(rest) ? f : 1 - f; }
          if (t === 'keep' && !/h$/.test(rest)) return ['more', 'less', 'same'].indexOf(/^(more|less|same)/.exec(rest)[0]); if (t === 'day'){ const L = rest.slice(1).split(',').map(Number); return top(L, rest[0] === 'z' ? Math.max : Math.min); } return null; };
        const value = l => { const m = /^(\d+)([＋−])(\d+)$/.exec(l); return m ? (m[2] === '＋' ? +m[1] + +m[3] : m[1] - m[3]) : null; };
        for (const id of ids){ const l = K.SchoolUnits.lessons[id];
          const makes = { warm0: () => l.warm(0), warm1: () => l.warm(1), easy0: () => l.easy(0), easy1: () => l.easy(1), try: l.try, find: l.find, d0: () => l.drill(0), d1: () => l.drill(1), d2: () => l.drill(2), d3: () => l.drill(3), use: l.use };
          for (const [name, make] of Object.entries(makes)) for (let i = 0; i < 24; i++){
            const at = id + name; H.show(id, make); const Q = H.q, key = Q.key; o.n++; o.kinds[key.split(':')[0]] = 1;
            const flaw = m => o.bad.push(at + ' ' + key + ': ' + m);
            const words = [Q.text, Q.say, Q.right, ...Q.hints.flatMap(h => typeof h === 'function' ? h() : h)].join('|');
            if (/undefined|NaN|null|\[object|function/.test(words)) flaw('words ' + words);
            if (Q.hints.length !== (/^(hatch|zero|mybox)/.test(key) ? 1 : 2)) flaw('hints'); if (!q('.sc-stage').children.length) flaw('empty stage');
            const t = truth(key); if (t !== null && !/^table/.test(key) && H.want && 'key' in H.want && H.want.key !== t) flaw('answer ' + H.want.key + ' is not ' + t);
            if (/^table/.test(key)){ const [, n, k] = /^table:(\d+),(\d+)$/.exec(key), from = Number(k.slice(0, -1)), hole = Number(k.slice(-1)); if (H.want.key !== n - from - hole) flaw('table'); }
            { const c = chosen(key); if (c !== null && H.want && 'i' in H.want && H.want.i !== c) flaw('choice ' + H.want.i + ' is not ' + c); if (/^(numeral|reads)/.test(key)){ const n = Number(/\d+/.exec(key)[0]), b = all('#school .lab-choice')[H.want.i]; if ((b.getAttribute('aria-label') || b.textContent) !== (/^num/.test(key) ? String(n) : Q.right.split('、')[0])) flaw('not the numeral'); }
              if (/^read:more/.test(key)){ const [l, x] = key.split(':')[2].split('/'), L = l.split(',').map(Number), [k, j] = x.split(',').map(Number); if (H.want.key !== L[k] - L[j] || H.want.key < 1) flaw('more'); } if (/^read:count/.test(key)){ const [l, x] = key.split(':')[2].split('/'); if (H.want.key !== Number(l.split(',')[x])) flaw('count'); } if (/^two:gap/.test(key)){ const [l, x] = key.split(':')[2].split('/'), [A, B] = l.split('|').map(y => y.split(',')); if (H.want.key !== Math.abs(A[x] - B[x]) || !H.want.key) flaw('gap'); }
              if (/^sum:p/.test(key) && (+key.match(/\d+/g)[0]) % 10 + +key.match(/\d+/g)[1] > 9) flaw('carries'); if (/^sum:m/.test(key) && (+key.match(/\d+/g)[0]) % 10 < +key.match(/\d+/g)[1]) flaw('borrows'); }
            if (/^big:/.test(key)){ const [x, y] = key.match(/\d+/g).map(Number), small = /s$/.test(key); if (H.want.i !== ((x > y) !== small ? 0 : 1)) flaw('big'); }
            if (/^seq/.test(key)){ const c = key.slice(4).split('/')[0].split(',').map(Number); if (new Set(c.slice(1).map((v, i) => v - c[i])).size !== 1) flaw('uneven'); }
            if (H.want && 'key' in H.want && !all('#school .lab-key').some(b => b.dataset.v === String(H.want.key))) flaw('no key for the answer');
            const sum = /^(calc|act|equation|which|pics|stories|kind):[a-z]*?([pm])(\d+),(\d+)/.exec(key);
            if (sum && sum[2] === 'm' && +sum[4] > +sum[3]) flaw('more taken than there is');
            // the numbers of the equation are the numbers of the words (0 may be told as ひとつも)
            if (sum && !/^act/.test(key)) [sum[3], sum[4]].forEach(v => { if (!Q.text.includes(v) && !(v === '0' && /ひとつも/.test(Q.text))) flaw('words without ' + v + ': ' + Q.text); });
            if (/^(which|twin)/.test(key)){ const vs = all('#school .lab-choice').map(b => b.getAttribute('aria-label')), want = value(sum ? sum[3] + (sum[2] === 'p' ? '＋' : '−') + sum[4] : key.replace(/^twin:([pm])(\d+),(\d+)$/, (m, o, x, y) => x + (o === 'p' ? '＋' : '−') + y));
              if (value(vs[H.want.i]) !== want) flaw('the right one is wrong: ' + vs); if (/^twin/.test(key) && vs.filter(v => value(v) === want).length !== 1) flaw('two right: ' + vs); if (vs.some(v => value(v) < 0 || value(v) > 10)) flaw('out of 0〜10: ' + vs); }
            if (/^(link|tell):/.test(key)){ const vs = all('#school .lab-choice').map(b => b.getAttribute('aria-label')), k = key.split(':')[1].replace(/p/g, '＋').replace(/m/g, '−'); if (vs.length !== 3 || vs[H.want.i] !== k) flaw('not that equation: ' + vs); }
            if (/^(three|ride|link|tell):/.test(key)){ const x = key.match(/(\d+)([pm])(\d+)([pm])(\d+)/), n = [+x[1], +x[3], +x[5]]; const m1 = x[2] === 'p' ? n[0] + n[1] : n[0] - n[1], m2 = x[4] === 'p' ? m1 + n[2] : m1 - n[2];
              if (m1 < 1 || m1 > 10 || m2 < 1 || m2 > 15 || (/^ride/.test(key) && m2 > 10)) flaw('out of reach ' + m1 + ' ' + m2); if (/^(three|tell)/.test(key) && !/eq$/.test(key)) n.forEach(v => { if (!Q.text.includes(v) && v > 2) flaw('words without ' + v); }); }
            if (/^clock/.test(key)){ const [, h, x] = /:(\d+)([ho])$/.exec(key), b = all('#school .lab-choice')[H.want.i]; if ((b.getAttribute('aria-label') || b.textContent) !== h + 'じ' + (x === 'h' ? 'はん' : '')) flaw('not that time');
              /* the hands as drawn: the short one at the number, or half way to the next */
              const c = /^clock:/.test(key) ? q('.sc-stage .sk-clock') : b.querySelector('.sk-clock'), at = s => { const l = c.querySelector(s), d = Math.atan2(l.getAttribute('x2') - 50, 50 - l.getAttribute('y2')) * 180 / Math.PI; return (Math.round(d) + 360) % 360; };
              if (at('.hand-h') !== (h % 12) * 30 + (x === 'h' ? 15 : 0) || at('.hand-m') !== (x === 'h' ? 180 : 0)) flaw('hands ' + at('.hand-h') + ' ' + at('.hand-m')); }
            if (/^gather/.test(key)){ const v = Number(/\d+/.exec(key)[0]), n = all('#school .sk-eqcard').map(b => value(b.getAttribute('aria-label'))); if (n.length !== 6 || n.filter(x => x === v).length !== Math.min(3, n.filter(x => x === v).length) || !n.includes(v) || !n.some(x => x !== v)) flaw('cards ' + n); }
            const labels = all('#school .lab-choice').map(b => b.getAttribute('aria-label')); if (new Set(labels).size !== labels.length) flaw('two the same: ' + labels);
            if (i % 3 === 0){ // the right way
              H.solve(); const s = G.state; if (s.phase !== 'end' || s.outcomes[0] !== 'independent') flaw('not solved: ' + JSON.stringify(s)); }
            else { // wrong as often as it can be, all the way down and back, and still solvable
              const w = () => { const m = G.state.misses, st = G.state.stage; if (H.wrong() === false) return false; if (G.state.stage === st && G.state.misses !== m + 1) flaw('a miss not counted, ' + m + ' → ' + G.state.misses); return true; };
              if (w()){ if (q('#school .lab-hint').hidden) flaw('no hint'); w(); if (i % 3 === 2){ w(); if (G.state.stage !== 'help') flaw('no step down'); H.solve(); H.solve(); if (G.state.key !== key) flaw('not back'); w(); w(); if (!q('#school .ss-point')) flaw('nothing pointed at'); } }
              else { tap('.sc-eye'); tap('.sc-eye'); }
              for (let k = 0; k < 4; k++) H.solve(); if (G.state.phase !== 'end') flaw('stuck after misses ' + JSON.stringify(G.state)); }
          } }
        return o; }, ids)));
      const bad = rs.flatMap(r => r.bad); assert.deepEqual(bad.slice(0, 8), []); assert.equal(rs.reduce((n, r) => n + r.n, 0), 40 * 11 * 24);
      assert.equal(new Set(rs.flatMap(r => Object.keys(r.kinds))).size, 81);
    },
    /* the equation made from cards: either order for ＋, one order for −, and what is not judged */
    equations: async () => {
      const r = await run({}, () => {
        enrolAll(); const S = K.SchoolSums, o = {}, card = v => all('.sk-cardbtn').find(b => b.dataset.card === String(v)).click(), ok = () => tap('.sc-ready');
        const put = (...v) => { v.forEach(card); ok(); return [G.state.misses, !!all('.lab-key').length]; }, show = (k, a, b, view) => H.show(9, () => S.equationQ({ k, a, b, view: view || 'pic' }));
        show('join', 4, 2); ok(); o.empty = [G.state.misses, q('#school .lab-hint').textContent]; o.join = put(4, '＋', 2); show('join', 4, 2); o.turned = put(2, '＋', 4); o.asks = q('.sc-prompt').textContent;
        show('less', 6, 2); o.less = put(6, '−', 2); show('less', 6, 2); o.plus = put(6, '＋', 2); tap('.sk-cardslot.op'); card('−'); ok(); o.mended = [G.state.misses, !!all('.lab-key').length]; H.solve(); o.kept = [G.state.phase, G.state.outcomes];
        show('diff', 7, 3, 'words'); o.back = put(3, '−', 7); show('join', 3, 3); o.twice = put(3, '＋', 3);
        // a story of one's own: the numbers stay where − can be done, and it is that story that is asked
        H.show(21, () => S.makerQ(['less', 'diff'])); for (let i = 0; i < 12; i++) all('.sk-stepper .plus')[1].click(); o.max = all('.sk-count').map(n => n.textContent); for (let i = 0; i < 12; i++) all('.sk-stepper .minus')[0].click(); o.min = all('.sk-count').map(n => n.textContent);
        for (let i = 0; i < 5; i++) all('.sk-stepper .plus')[0].click(); all('.sk-opt').find(b => b.textContent === 'くらべる').click(); o.tale = q('.sk-tale').textContent; ok(); o.told = [q('.sc-prompt').textContent === o.tale, H.want.key]; return o; });
      assert.equal(r.empty[0], 0); assert.match(r.empty[1], /3つの ますに/); assert.deepEqual([r.join, r.turned], [[0, true], [0, true]]); assert.equal(r.asks, '2＋4の こたえは？');
      assert.deepEqual([r.less, r.plus, r.mended, r.back, r.twice], [[0, true], [1, false], [1, true], [1, false], [0, true]]); assert.deepEqual(r.kept, ['end', ['revised']]);
      assert.deepEqual([r.max, r.min], [['5', '4'], ['2', '1']]); assert.match(r.tale, /いぬが 7ひき、ねこが 1ぴき/); assert.deepEqual(r.told, [true, 6]);
    },
    /* the four sizes: nothing over the edge, nothing too small for a finger, with the help out as well */
    layout: async () => {
      const sizes = [[1180, 820], [1024, 768], [820, 1180], [390, 844]];
      const out = await Promise.all(sizes.map(async ([w, h]) => {
        const page = await open({ w, h }), bad = [];
        await page.evaluate(() => { enrol(); H.instant(false); const S = K.Store.school(); for (let i = 0; i < 40; i++) S.lessons[i] = { n: 3, b: 5, d: 1, last: [5, 0, 0], out: i < 6 ? 1 : 0, knew: 0 }; S.lessons[6].pend = [1, 0, 0]; S.lessons[7].pend = [1, 0, 0];
          window.flaws = (board) => { const o = [], W = innerWidth, V = innerHeight; if (document.documentElement.scrollWidth > W + 1) o.push('page wider than the window');
            const st = q('.sc-stage').getBoundingClientRect();
            if (board) all('.sc-stage *').forEach(n => { const r = n.getBoundingClientRect(); if (!r.width || n.closest('svg')) return; if (r.left < st.left - 3 || r.right > st.right + 3 || r.top < st.top - 3 || r.bottom > st.bottom + 3) o.push('out of the stage: ' + n.className); });
            all('#school button, #school [data-tap]').filter(b => b.offsetParent).forEach(b => { const r = b.getBoundingClientRect(); if (r.width < 43.5 || r.height < 43.5) o.push('small: ' + (b.className || b.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
              if (r.left < -1 || r.right > W + 1 || (board && (r.bottom > V + 1 || r.top < -1))) o.push('off the screen: ' + b.className); });
            const p = q('.sc-prompt'); if (board && p.scrollWidth > p.clientWidth + 2) o.push('prompt cut'); return [...new Set(o)].slice(0, 4); }; });
        const names = ['warm', 'easy', 'try', 'find', 'd0', 'd1', 'd2', 'd3', 'use'];
        for (const [n, go] of [['room', () => G.open()], ['map', () => tap('.sc-mapbtn')], ['lesson', () => G.openLesson(6)]]){
          await page.evaluate(go); await page.waitForTimeout(120);
          /* the screen comes in a little smaller (.985): its animation is ended and the screen measured
             in one go. Waiting for the end and measuring in a second call let a 44px desk be read as 43 on CI */
          (await page.evaluate(() => { document.getAnimations().filter(x => x.animationName === 'screenIn').forEach(x => x.finish()); return flaws(false); })).forEach(x => bad.push(n + ' ' + x)); await snap(page, w + '-' + n); }
        await page.evaluate(() => { const S = K.Store.school(); for (let i = 0; i < 40; i++) Object.assign(S.lessons[i], { out: 1 }); });
        for (const [n, go] of [['full', () => G.open()], ['pose', () => { G.photo(); for (let i = 0; i < 4; i++) tap('.sc-call'); all('.sc-desk.out')[12].click(); }], ['print', () => tap('.sc-shoot')]]){
          await page.evaluate(go); (await page.evaluate(() => { document.getAnimations().forEach(x => { try{ x.finish(); }catch(e){} }); return flaws(false); })).forEach(x => bad.push(n + ' ' + x)); await snap(page, w + '-' + n); }
        for (let id = Number(process.env.SCHOOL_FROM || 0); id < Number(process.env.SCHOOL_TO || 40); id++) for (const name of names){
          const res = await page.evaluate(async ([id, name]) => { const l = K.SchoolUnits.lessons[id]; H.show(id, name[0] === 'd' ? () => l.drill(Number(name[1])) : name === 'warm' || name === 'easy' ? () => l[name](1) : l[name]);
            /* the board is sized a frame after what is on it, and again when the hint or a late
               row of answers takes its room: measured once it has kept its size for four frames */
            const frame = async () => { let was = '', still = 0; for (let i = 0; i < 120 && still < 4; i++){ await new Promise(r => requestAnimationFrame(r));
              const st = q('.sc-stage'), now = st.getBoundingClientRect().height + st.style.getPropertyValue('--u') + st.querySelectorAll('*').length; still = now === was ? still + 1 : 0; was = now; } }; await frame(); const key = H.q.key, plain = flaws(true);
            tap('.sc-eye'); tap('.sc-eye'); await frame(); return { key, plain, helped: flaws(true) }; }, [id, name]);
          res.plain.forEach(x => bad.push([id, name, res.key, x].join(' '))); res.helped.forEach(x => bad.push([id, name, res.key, 'helped', x].join(' ')));
          if (shots) await snap(page, w + '-' + id + name + '-help');
          if (shots){ await page.evaluate(([id, name]) => { const l = K.SchoolUnits.lessons[id]; H.show(id, name[0] === 'd' ? () => l.drill(Number(name[1])) : name === 'warm' || name === 'easy' ? () => l[name](1) : l[name]); }, [id, name]); await page.waitForTimeout(60); await snap(page, w + '-' + id + name); }
        }
        await page.context().close(); return bad.map(x => w + 'x' + h + ' ' + x);
      }));
      if (process.env.SCHOOL_ALL) console.log(out.flat().join('\n'));
      assert.deepEqual(out.flat().slice(0, 12), []);
    },
    /* the book, a sticker's page and the parent's page */
    bookAndParent: async () => {
      const r = await run({}, () => { const o = {}; o.shut = [G.collection(), G.parentSummary().textContent]; enrol(); H.start('lesson', 0); through(0); H.start('lesson', 1); through(1);
        K.Book.open(); o.mates = [all('#book .sc-mates button').length, all('#book .sc-mates .out').length]; K.Book.showDetail('school:0'); o.own = document.body.textContent.includes(K.School.stickerInfo('school:0').name);
        K.Book.showDetail('school:1'); o.ball = G.stickerInfo('school:1').state; o.other = G.stickerInfo('school:40'); o.parent = G.parentSummary().textContent; return o; });
      assert.equal(r.shut[0], null); assert.match(r.shut[1], /156枚がそろうと開きます/); assert.deepEqual(r.mates, [40, 1]); assert.equal(r.own, true); assert.equal(r.ball, 'ball'); assert.equal(r.other, null);
      assert.match(r.parent, /仲間 1／40人。いま遊べるのは単元1〜10の40レッスンです。(?!続き)/); assert.match(r.parent, /自力で初回正解 5問/);
    },
    /* with real waits and a voice: a right answer moves on by itself, ← asks first, and leaving stops everything */
    realTime: async () => {
      const page = await open({ voice: true });
      const r = await page.evaluate(async () => { enrolAll(); H.instant(false); H.start('lesson', 1); const o = {}, key = G.state.key; o.asked = spoken.length >= 0;
        H.solve(); o.right = G.state.phase; o.moved = await until(() => G.state.key !== key && G.state.phase === 'play'); o.at = G.state.at;
        const b = q('#school .topbar .btn-round'); b.click(); await sleep(60); o.ask = [G.state.phase, q('#school .lab-hint').textContent]; await sleep(700); b.click(); await sleep(60); o.left = [G.state.phase, !q('.sc-room').hidden];
        const n = spoken.length; await sleep(1500); o.quiet = K.UI.currentName(); return o; });
      await page.context().close();
      assert.equal(r.right, 'right'); assert.equal(r.moved, true); assert.equal(r.at, 1); assert.equal(r.ask[0], 'play'); assert.match(r.ask[1], /おわりに する/); assert.deepEqual(r.left, ['room', true]);
    },
    /* the numbers are written with a finger, 10 as a 1 and a 0 */
    writing: async () => {
      const page = await open({}); await page.evaluate(() => { enrolAll(); H.instant(false); H.show(2, () => K.SchoolKit.writeQ({ n: 10 })); H.want && all('#school .lab-key').find(b => b.dataset.v === '10').click(); });
      const trace = async () => { await page.waitForSelector('#school .trace-start'); await page.waitForTimeout(150);
        const strokes = await page.locator('#school .trace-guide').count(); for (let s = 0; s < strokes; s++){
          const pts = await page.evaluate(i => { const p = all('#school .trace-guide')[i], m = p.getScreenCTM(), L = p.getTotalLength(); return Array.from({ length: 41 }, (x, k) => { const a = p.getPointAtLength(L * k / 40); return [a.x * m.a + m.e, a.y * m.d + m.f]; }); }, s);
          await page.mouse.move(...pts[0]); await page.mouse.down(); for (const p of pts) await page.mouse.move(...p); await page.mouse.up(); await page.waitForTimeout(60); } };
      await trace(); const mid = await page.evaluate(() => until(() => /（0）/.test(q('.sc-prompt').textContent)).then(() => [G.state.phase, q('.sc-prompt').textContent]));
      await trace(); const end = await page.evaluate(() => until(() => G.state.outcomes.length === 1 || G.state.phase === 'end').then(() => G.state.outcomes)); await page.context().close();
      assert.deepEqual(mid, ['play', 'ふだに 10 を かこう（0）']); assert.deepEqual(end, ['independent']);
    },
    /* the label above every question of every lesson, a wrong turn included, is only ever its own words */
    bandWords: async () => {
      const r = await run({}, () => { enrolAll(); const o = { lessons: 0, bands: {} };
        for (const l of K.SchoolUnits.lessons){ G.open(); H.start('lesson', l.id); o.lessons++;
          for (let i = 0; i < 40 && G.state.phase === 'play'; i++){ const t = q('#school .sc-band').textContent; (o.bands[t] = o.bands[t] || []).push(l.id); if (i === 0) H.wrong(); H.solve(); } }
        return o; });
      assert.equal(r.lessons, 40);
      const words = Object.keys(r.bands);
      assert.deepEqual(words.filter(t => /null|undefined|NaN|\[object/.test(t)), []);
      assert.ok(words.some(t => /じゅんび$/.test(t)) && words.some(t => /4／4$/.test(t)), words.join(' | '));
    },
    /* 「とりなおす」 given up, by any way out: the picture taken before is still there, with its day */
    retakeGivenUp: async () => {
      const r = await run({}, async () => {
        enrolAll(); K.Store.school().photo = { d: K.Store.dayNumber() - 3, s: Array.from({ length: 40 }, (_, i) => i) }; K.Store.saveSchool();
        const o = [], day = JSON.stringify(K.Store.school().photo), link = re => all('#school button').find(b => b.offsetParent && re.test(b.textContent));
        const toPhoto = () => link(/クラスしゃしん/).click(), ways = { back: () => q('#school .topbar .btn-round').click(), room: () => link(/きょうしつへ/).click(), home: () => { G.leave ? G.leave() : (q('#school .topbar .btn-round').click(), q('#school .topbar .btn-round').click()); } };
        for (const w of Object.keys(ways)){ G.open(); await sleep(30); toPhoto(); await sleep(30); const first = !!q('.sc-print'); (link(/とりなおす/) || document.body).click(); await sleep(30); const posing = !!q('.sc-posing');
          ways[w](); await sleep(30); G.open(); await sleep(30); toPhoto(); await sleep(30); o.push([w, first, posing, !!q('.sc-print'), JSON.stringify(K.Store.school().photo) === day].join()); }
        return o; });
      assert.deepEqual(r, ['back', 'room', 'home'].map(w => w + ',true,true,true,true'));
    },
    /* stepping down twice in a lesson does not bring the same easy questions twice */
    easyKinds: async () => {
      const r = await run({}, () => { enrolAll(); const o = { few: [], again: [] };
        K.SchoolUnits.lessons.forEach(L => {
          const kinds = [0, 1].map(i => new Set(Array.from({ length: 400 }, () => L.easy(i).key))), all = new Set([...kinds[0], ...kinds[1]]).size;
          if (kinds.some(k => k.size < 3) || all < 6) o.few.push([L.id + 1, kinds[0].size, kinds[1].size, all].join());
          let same = 0;
          for (let t = 0; t < 40; t++){ const had = []; [0, 1, 0, 1].forEach(i => { let k; for (let n = 0; n < 14; n++){ k = L.easy(i).key; if (!had.includes(k)) break; } if (had.includes(k)) same++; had.push(k); }); }
          if (same > 1) o.again.push([L.id + 1, same].join());
        });
        return o; });
      assert.deepEqual(r.few, []); assert.deepEqual(r.again, []);
    },
    /* a miss in じゅんび asks one of its two again: it is another question, not the one just seen */
    warmKinds: async () => {
      const r = await run({}, () => { enrolAll(); const o = [];
        K.SchoolUnits.lessons.forEach(L => { let same = 0;
          for (let t = 0; t < 60; t++){ const had = []; [['warm', 0], ['warm', 1], ['easy', 0], ['easy', 1], ['warm', t % 2]].forEach(([s, i]) => { let k; for (let n = 0; n < 14; n++){ k = L[s](i).key; if (!had.includes(k)) break; } if (had.includes(k)) same++; had.push(k); }); }
          if (same > 8) o.push([L.id + 1, same].join()); });
        return o; });
      assert.deepEqual(r, []);
    },
    /* no question of a lesson can be had without looking: not the upper row, not the first number, not the same number each time */
    notByHabit: async () => {
      const r = await run({ w: 820, h: 1180 }, async () => { enrolAll(); G.open(); H.start('lesson', 0); const o = {}, N = 60, half = n => n > N * .2 && n < N * .8;
        const times = f => Array.from({ length: N }, f).filter(Boolean).length, show = (id, i) => H.show(id - 1, () => K.SchoolUnits.lessons[id - 1].drill(i));
        const first = () => { const n = q('.sc-prompt').textContent.match(/\d+/g).map(Number); return n[0] > n[1]; };
        o.diff = [0, 1, 2, 3].map(i => half(times(() => { show(21, i); return first(); })));
        // the words and the picture go together: the row named first is the upper one
        o.together = times(() => { show(21, 1); const n = q('.sc-prompt').textContent.match(/\d+/g).map(Number), rows = all('#school .sc-stage .sk-pairrows > div').map(d => d.children.length); return rows[0] === n[0] && rows[1] === n[1]; });
        // the blocks of the hint lie as the picture does, and the ones that light up are those left over
        o.lit = times(() => { show(21, 1); H.wrong(); H.wrong(); const n = q('.sc-prompt').textContent.match(/\d+/g).map(Number), bars = all('#school .sk-aid .sk-bar').map(d => d.children.length), lit = all('#school .sk-aid .coachpulse').length; return bars[0] === n[0] && bars[1] === n[1] && lit === Math.abs(n[0] - n[1]); });
        // five in a ring, laid out in one row by the second hint: the row is inside the board
        const row = [];
        for (const layout of ['ring', 'scatter', 'dice']){ H.show(1, () => K.SchoolKit.countQ({ n: 5, layout, max: 5 })); await sleep(80); H.wrong(); H.wrong();
          // the row is sized to the board on the next frame, which a busy machine may be late with
          row.push(await until(() => { const b = q('#school .sc-stage').getBoundingClientRect(), t = all('#school .sk-thing').map(x => x.getBoundingClientRect());
            return t.length === 5 && t.every(x => x.left >= b.left - 3 && x.right <= b.right + 3 && Math.abs(x.top - t[0].top) < 2); }, 60)); }
        o.row = row;
        o.bent = half(times(() => { show(23, 1); return H.want.i === 0; }));
        o.column = new Set(Array.from({ length: N }, () => { show(19, 0); return H.want.key; })).size;
        const most = i => { const c = {}; for (let k = 0; k < 120; k++){ show(24, i); const t = all('#school .lab-choice')[H.want.i].getAttribute('aria-label'); c[t] = (c[t] || 0) + 1; } return Math.max(...Object.values(c)) / 120; };
        o.room = [1, 2].map(i => most(i) < .72); return o; });
      assert.deepEqual(r.diff, [true, true, true, true]); assert.equal(r.together, 60); assert.equal(r.lit, 60); assert.deepEqual(r.row, [true, true, true]); assert.equal(r.bent, true); assert.ok(r.column >= 3, 'always ' + r.column); assert.deepEqual(r.room, [true, true]);
    },
    /* as a child sees it: no third step down, pictures big enough to choose by, widths as at home, cups of their own colour, and pairs lined up by a hint */
    /* what a hint says is what the board shows (the designer's review of 2026-12-30) */
    hintsMatchTheBoard: async () => {
      const r = await run({ motion: true }, async () => {
        enrolAll(); G.open(); H.start('lesson', 0); const M = K.SchoolMeasure, S = K.SchoolSums, o = {}, words = () => q('#school').textContent;
        const show = make => H.show(0, make), hint = n => { for (let i = 0; i < n; i++) all('#school button').find(b => /👀/.test(b.textContent)).click(); };
        /* the last hint of 「ながい・みじかい」: its line is true of one tape, the right one */
        o.line = [];
        for (const rank of ['long', 'short']) for (const lens of [[7, 5, 8], [5, 8], [6, 9, 4, 7]]) for (const off of [0, 1]){
          show(() => M.longerQ({ rank, rows: lens.map((len, i) => ({ len, off: off && i ? i : 0 })) })); const want = H.want.i; hint(2);
          const x = n => n.getBoundingClientRect(), tr = all('#school .sk-track');
          const past = tr.map(t => x(t.querySelector('.sk-ribbon')).right > x(t.querySelector('.sk-endline')).left + 6), says = /はみだして いないのは/.test(words()) ? false : /はみだして いるのは/.test(words()) ? true : null;
          o.line.push([rank, lens.join(), off, says === (rank === 'long'), past.filter(v => v === says).length, past[want] === says].join('|')); }
        /* a graph: only what stands on the line is lit, never the name under it */
        const lit = () => all('#school .sk-cell.coachlit').length, bg = n => getComputedStyle(n).backgroundColor;
        show(() => M.readQ({ c: [2, 4, 1, 5], ask: 'count', k: 0 })); const base = bg(q('#school .sk-base')); hint(2);
        const col = q('#school .sk-col'), size = n => parseFloat(getComputedStyle(n).fontSize);
        o.graph = [lit(), bg(col.querySelector('.sk-base')) === base, bg(col) === 'rgba(0, 0, 0, 0)', size(q('#school .sk-base')) < size(q('#school .sk-cell')) * .75];
        show(() => M.readQ({ c: [6, 4, 1, 5], ask: 'more', k: 0, j: 1 })); hint(1); const one = bg(q('#school .sk-stack')); hint(1); await sleep(400);
        o.more = [lit(), one !== bg(q('#school .sk-stack'))];
        /* 「ひかって いる」 is still so when the pulse is over */
        o.glow = [];
        for (const make of [() => K.SchoolTens.partQ(14), () => K.SchoolPour.twoCupsQ({ a: 7, b: 4, ask: 'gap' }), () => K.SchoolPour.cupsQ({ n: 4 })]){
          show(make); hint(2); all('#school .coachpulse').forEach(n => n.getAnimations().forEach(a => a.finish())); await sleep(60);
          const L = all('#school .coachlit'); o.glow.push(L.length + ':' + L.every(n => getComputedStyle(n).outlineStyle === 'solid' && parseFloat(getComputedStyle(n).outlineWidth) >= 3)); }
        /* nothing taken away: the hint speaks of the nought */
        o.nought = [[5, 0], [5, 5], [5, 2]].map(([a, b]) => { show(() => S.equationQ({ k: 'less', a, b, view: 'words' })); hint(1); const x = /「ひとつも たべなかった」を すうじに/.test(words()); hint(1); return x + ':' + /「へる」とき/.test(words()); });
        /* red is for what is wrong */
        show(() => M.wayQ('units')); hint(2); const right = H.want.i;
        o.ways = all('#school .sk-way').map((w, i) => { const u = w.querySelector('.sk-track.under'), end = Math.max(...[...w.querySelectorAll('.sk-unit')].map(n => n.getBoundingClientRect().right));
          const red = parseFloat(getComputedStyle(u).backgroundSize), laps = [...w.querySelectorAll('.sk-lapped')].filter(n => n.offsetWidth).length;
          return [i === right, laps > 0, Math.abs(u.getBoundingClientRect().left + red - end) < 6].join(); }).sort();
        show(() => K.SchoolTens.tensQ({ n: 34, view: 'sticks' })); hint(1); o.tens = /ぼうは 30。/.test(words());
        return o; });
      r.line.forEach(x => assert.match(x, /\|true\|1\|true$/)); assert.equal(r.line.length, 12);
      assert.deepEqual(r.graph, [2, true, true, true]); assert.deepEqual(r.more, [2, true]);
      assert.deepEqual(r.glow, ['4:true', '3:true', '4:true']); assert.deepEqual(r.nought, ['true:false', 'false:true', 'false:true']);
      assert.deepEqual(r.ways, ['false,false,true', 'false,true,true', 'true,false,true']); assert.equal(r.tens, true);
      const dark = await open({}); await dark.emulateMedia({ colorScheme: 'dark' });
      const ratio = await dark.evaluate(() => { enrolAll(); G.open(); H.start('lesson', 0); H.show(0, () => K.SchoolTime.setQ(6, true)); for (let i = 0; i < 2; i++) all('#school button').find(b => /👀/.test(b.textContent)).click();
        const c = getComputedStyle(q('#school text.lit')), lum = s => { const v = s.match(/[\d.]+/g).slice(0, 3).map(x => x / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
        const [a, b] = [lum(c.fill), lum(c.stroke)].sort((x, y) => y - x); return (a + .05) / (b + .05); });
      await dark.context().close(); assert.ok(ratio > 4.5, 'the lit numeral in the dark: ' + ratio);
    },
    /* an empty plate under the 0: with the first hint where the story has a nought in it, and where 0 is the
       answer only with the second. Never on another number, and the 0 stays the size it was */
    emptyPlate: async () => {
      const r = await run({}, async () => {
        enrolAll(); G.open(); H.start('lesson', 0); const S = K.SchoolSums, o = { cards: [], keys: [] }, plates = () => all('#school .sk-none');
        const hint = () => all('#school button').find(b => /👀/.test(b.textContent)).click(), on = () => plates().map(n => n.parentNode.dataset.card || n.parentNode.dataset.v).join();
        for (const view of ['pic', 'cover', 'words']) for (const [k, a, b] of [['less', 5, 0], ['join', 4, 0], ['join', 0, 7], ['less', 5, 5], ['less', 5, 2]]){
          H.show(0, () => S.equationQ({ k, a, b, view })); const was = plates().length; hint(); const one = on(); hint();
          const z = q('#school .sk-cardbtn[data-card="0"]'); o.cards.push([k + a + b, was, one, on(), !z || z.textContent].join('|')); }
        const key = () => q('#school .lab-key[data-v="0"]').offsetHeight;
        for (const [k, a, b] of [['less', 5, 5], ['less', 5, 0], ['join', 5, 0], ['less', 5, 2]]) for (const view of ['pic', 'eq']){
          H.show(0, () => S.calcQ({ k, a, b, view })); const h = key(); hint(); const one = on(); hint(); o.keys.push([k + a + b, one, on(), key() - h].join('|')); }
        const eaten = async (make, sel, n) => { H.show(0, make); for (let i = 0; i < n; i++) all(sel)[sel.includes('plate') ? 0 : i].click(); await until(() => q('#school .lab-key')); const h = key(); hint(); const one = on(); hint(); return [one, on(), key() - h].join('|'); };
        o.act = await eaten(() => S.actQ({ k: 'less', a: 3, b: 3 }), '#school .sk-thing', 3); o.zero = await eaten(() => K.SchoolKit.zeroQ(2), '#school .sk-plate', 2);
        /* the equation made, and its answer 0: the plate is on the key by then */
        H.show(0, () => S.equationQ({ k: 'less', a: 4, b: 4, view: 'pic' })); ['4', '−', '4'].forEach(c => q('#school .sk-cardbtn[data-card="' + c + '"]').click()); q('#school .sc-ready').click(); await until(() => q('#school .lab-key'));
        hint(); o.made = on(); hint(); o.made += '|' + on();
        return o; });
      assert.equal(r.cards.length, 15); r.cards.forEach(x => assert.match(x, /^(less50|join40|join07)\|0\|0\|0\|0$|^less5[25]\|0\|\|\|(0|true)$/));
      assert.equal(r.keys.length, 8); r.keys.forEach(x => assert.match(x, /^less55\|\|0\|0$|^(less50|join50|less52)\|\|\|0$/));
      assert.equal(r.act, '|0|0'); assert.equal(r.zero, '|0|0'); assert.equal(r.made, '|0');
    },
    childsEye: async () => {
      const r = await run({}, async () => {
        enrolAll(); const o = {}, U = K.SchoolUnits.lessons, show = (id, k, i) => H.show(id - 1, () => U[id - 1][k](i));
        G.open(); H.start('lesson', 13);
        for (let i = 0; i < 60 && G.state.phase === 'play'; i++){ if (['drill', 'use'].includes(G.state.stage) && !G.state.returned) for (let k = 0; k < 3 && G.state.stage !== 'help'; k++) H.wrong();
          if (G.state.stage !== 'help' && G.state.misses === 3) o.hand = (o.hand || 0) + all('#school .ss-point').length; H.solve(); }
        o.end = [G.state.phase, G.state.steps.filter(x => x === 'help').length, G.state.steps.length, G.state.outcomes.length];
        H.start('lesson', 13); while (G.state.stage !== 'drill') H.solve(); [1, 2, 3].forEach(() => H.wrong()); o.afresh = G.state.stage;
        o.small = [];
        for (const [id, k] of [[2, 'find'], [3, 'find'], [15, 'find'], [15, 'drill'], [22, 'find']]){ show(id, k, 0); await sleep(120); o.small.push(Math.min(...all('#school .lab-choice :is(.sk-thing, .sk-block)').map(n => n.getBoundingClientRect().width))); }
        const home = ['え', 'ドア', 'テレビ', 'ソファー', 'ベッド'], wide = []; o.answers = [];
        for (let i = 0; i < 90; i++){ show(24, 'drill', 1 + i % 3); const len = G.state.key.split(':')[2].split('/')[0].split(',').map(Number), who = all('#school .lab-choice').map(n => n.getAttribute('aria-label'));
          const by = who.map((n, j) => [len[j], home.indexOf(n)]).sort((x, y) => x[0] - y[0]).map(x => x[1]); wide.push(by.every((v, j) => v >= 0 && (!j || v > by[j - 1]))); if (!o.answers.includes(who[H.want.i])) o.answers.push(who[H.want.i]); }
        o.wide = wide.every(Boolean);
        o.cups = [1, 2].map(i => { show(40, 'drill', i); return all('#school .sk-cuprows > div').map(d => [...new Set([...d.querySelectorAll('.glass')].map(n => getComputedStyle(n).stroke))].join()); });
        const rows = () => { const [x, y] = all('#school .sc-stage .sk-pairrows > div').map(d => [...d.children].map(n => n.getBoundingClientRect().x)); return Math.max(...(x.length < y.length ? x : y).map((v, i) => Math.abs(x[i] - y[i]))); };
        // whichever is the upper row, the shorter one is spread out until a hint lines it up
        o.before = 999; o.after = 0;
        for (const rev of [false, true]) for (const [a, b] of [[6, 2], [9, 8]]){ H.show(20, () => K.SchoolSums.calcQ({ k: 'diff', a, b, view: 'cover', rev })); await sleep(120); o.before = Math.min(o.before, rows()); H.wrong(); await sleep(120); o.after = Math.max(o.after, rows()); }
        return o; });
      assert.deepEqual(r.end, ['end', 4, 13, 5]); assert.ok(r.hand >= 3, 'pointed at ' + r.hand); assert.equal(r.afresh, 'help');
      r.small.forEach((w, i) => assert.ok(w >= 34, 'picture ' + i + ' is ' + w)); assert.equal(r.wide, true); assert.ok(r.answers.length >= 4, r.answers.join());
      r.cups.forEach(c => { assert.equal(c.length, 2); assert.ok(c[0] && c[1] && c[0] !== c[1], c.join(' / ')); });
      assert.ok(r.before > 30, 'spread ' + r.before); assert.ok(r.after < 3, 'lined up ' + r.after);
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
  console.log('PASS all ' + names.length + ' of しょうがっこうの さんすう');
})().catch(e => { console.error('FAIL ' + (e.stack || e)); process.exit(1); });
