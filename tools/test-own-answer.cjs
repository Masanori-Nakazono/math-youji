#!/usr/bin/env node
'use strict';
/* うらの さんすう (the book's review), against the built page: after a mistake the child's own
   answer is drawn next to the question, the hint is a picture for every kind of question, what
   was found out stays on the screen, and the questions do not lean to one answer.
   No child's records are used.
   Usage: node tools/test-own-answer.cjs     (REVIEW_DIST=file tries another build, REVIEW_ONLY=name one test) */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.REVIEW_DIST || path.resolve(__dirname, '../dist/kazu-no-bouken.html'));

(async () => {
  const server = http.createServer((req, res) => {
    if (!/^\/(index\.html)?$/.test(req.url)){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/^https:\/\//, r => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const K = window.K = KazuApp, S = K.Store, R = window.R = K.TextbookReview;
    K.Sound.hush(); K.Sound.voiceOn = K.Sound.sfxOn = false; window.said = []; K.Sound.say = t => { said.push(t); };
    S.reset(); S.recordDiagnostic([], null); S.setPref('secondRoundReached', true); R.lessons.forEach(l => S.addSticker(l.key));
    window.at = s => document.querySelector('#review ' + s); window.all = s => [...document.querySelectorAll('#review ' + s)];
    window.count = s => all(s).length; window.now = () => R.inspect().q;
    window.tap = s => { const b = at(s); if (!b) throw new Error('missing ' + s + ' in ' + now().type); b.click(); };
    window.say = t => all('button').find(b => b.textContent === t).click();
    window.check = () => tap('.review-check');
    window.SUMS = ['combine', 'increase', 'zeroAdd', 'subEquation']; window.ORDER = ['horizontal', 'vertical', 'train', 'cardinal'];
    /* a question of a lesson for which `ok` holds */
    window.ask = (id, ok = () => true) => { for (let i = 0; i < 600; i++){ R.open(id); if (ok(now())) return now(); } throw new Error('no such question ' + id); };
    window.sum = (a, op, b, v) => { tap('[data-focus="field0"]'); [a, b, v].forEach(n => tap('[data-number="' + n + '"]')); tap('[data-focus="op' + op + '"]'); };
    /* a wrong answer, checked; false for くまと かさ, which cannot be finished wrongly */
    window.wrong = () => {
      const q = now(), t = q.type;
      if (t === 'match') return false;
      if (t === 'group') tap('[data-focus="object' + q.things.findIndex(v => v !== q.thing) + '"]');
      else if (t === 'sumCards') q.cards.forEach((c, i) => { if (!q.answer.includes(i)) tap('[data-focus="card' + i + '"]'); });
      else if (/^split/.test(t)) for (let i = 0; i < (q.b > 1 ? q.b - 1 : q.b + 1); i++) tap('[aria-label="ひだりへ １つ"]');
      else if (q.cardinality) for (let i = 0; i < q.n - 1; i++) tap('[data-focus="order' + i + '"]');
      else if (ORDER.includes(t)) tap('[data-focus="order' + (q.a - 1 - q.answer) + '"]');
      else if (t === 'subStory') tap('[data-focus="story' + q.stories.findIndex(s => !s.correct) + '"]');
      else if (SUMS.includes(t)) sum(q.a, q.expectedOp, q.b, q.answer === 10 ? 9 : q.answer + 1);
      else tap('[data-number="' + (q.answer === 10 ? 9 : q.answer + 1) + '"]');
      check(); return true;
    };
  });

  const tests = {
    /* the answers are spread, 10 − □ is there, the end of the row is not a third of「なんばんめ」,
       and no「なんばんめ」is right from the wrong side */
    async spread(){
      const r = await page.evaluate(() => {
        const N = 3000, out = {}, share = (id, f, step = i => i) => { let n = 0; for (let i = 0; i < N; i++) if (f(R.generate(id, step(i)))) n++; return n / N; };
        out.small = [16, 17, 18].map(id => share(id, q => q.answer <= 1));
        out.zero = [16, 17, 18, 19].map(id => share(id, q => q.a === q.b));
        out.fromTen = [16, 17, 19].map(id => share(id, q => q.a === 10));
        out.toTen = [12, 13].map(id => share(id, q => q.answer === 10));
        out.bad = [12, 13, 16, 17, 18, 19].map(id => share(id, q => q.a < 0 || q.b < 1 || Math.max(q.a, q.b) > 10 || q.type !== 'difference' && q.expectedOp === '−' && q.b > q.a));
        out.end = [4, 5, 6].map(id => share(id, q => q.n === 1 || q.n === q.a));
        out.middle = [4, 5, 6].map(id => share(id, q => 2 * q.n === q.a + 1)).concat(share(7, q => 2 * q.n === q.a + 1, i => 2 * i + 1));
        out.allOfThem = share(7, q => q.n === q.a || q.n === 1, i => 2 * i);
        out.right = share(6, q => q.flip);
        out.nth = [4, 5, 6].map(id => share(id, q => (q.fromRight ? q.a - q.n : q.n - 1) !== q.answer || q.fromRight !== (q.reverse !== q.flip)));
        return out;
      });
      r.small.forEach(x => assert.ok(x < .28, 'answers of 0 and 1: ' + r.small)); r.zero.forEach(x => assert.ok(x > .05 && x < .16, 'nothing left: ' + r.zero));
      r.fromTen.forEach(x => assert.ok(x > .12, 'from ten: ' + r.fromTen)); r.toTen.forEach(x => assert.ok(x > .07 && x < .2, 'to ten: ' + r.toTen));
      assert.deepEqual(r.bad, [0, 0, 0, 0, 0, 0]); r.end.forEach(x => assert.ok(x > .06 && x < .22, 'the ends: ' + r.end));
      assert.deepEqual(r.middle, [0, 0, 0, 0]); assert.equal(r.allOfThem, 0); assert.ok(r.right > .4 && r.right < .6, 'the front on the right ' + r.right);
      assert.deepEqual(r.nth.map(x => x === 0 || x), [true, true, true]);
    },
    /* しきに あう おはなし: four different stories, one right, and not always the smaller number */
    async stories(){
      const r = await page.evaluate(() => {
        let bigger = 0, bad = []; const N = 2000;
        for (let i = 0; i < N; i++){
          const q = R.generate(19, i), subs = q.stories.filter(s => s.op === '−'), off = subs.find(s => !s.correct);
          if (new Set(q.stories.map(s => s.text)).size !== 4 || subs.length !== 2 || q.stories.filter(s => s.correct).length !== 1 || !q.stories[q.answer].correct) bad.push('set ' + JSON.stringify(q.stories));
          if (off.a > 10 || off.b < 1 || off.b > off.a || off.a === q.a && off.b === q.b) bad.push(JSON.stringify(off));
          if (q.stories.some(s => !s.text.startsWith(s.a + 'こ') || !s.text.includes(s.b + 'こ'))) bad.push('words');
          if (off.a > q.a || off.b > q.b) bigger++;
        }
        return { bad: bad.slice(0, 3), bigger: bigger / N };
      });
      assert.deepEqual(r.bad, []); assert.ok(r.bigger > .3 && r.bigger < .7, 'the other one is the bigger: ' + r.bigger);
    },
    /* nothing is drawn before a mistake; after it, as many as the child said, and it follows the next choice */
    async ownAnswer(){
      const r = await page.evaluate(() => {
        const bad = [], is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(name + ' ' + JSON.stringify(got) + ' not ' + JSON.stringify(want)); };
        const OWN = '.review-mine, .review-mine-row, .review-mine-sum, .mine, .review-bar, .review-start', num = n => tap('[data-number="' + n + '"]');
        for (let id = 0; id < 20; id++) for (let n = 0; n < 6; n++){ ask(id, q => q.type !== 'match'); is('before ' + id, count(':is(' + OWN + ')'), 0); wrong(); if (!count(':is(' + OWN + ')')) bad.push('nothing drawn ' + id); }
        for (const id of [1, 3]){ ask(id, q => /^(count|zeroCount)$/.test(q.type)); wrong(); is('count', count('.review-block.mine'), now().value); num(0); is('none', [count('.review-block.mine'), count('.review-mine')], [0, 1]); num(7); is('seven', count('.review-block.mine'), 7); }
        for (const id of [2, 10, 11]){
          const q = ask(id); wrong(); const known = id === 2 ? 5 : q.b;
          is('box ' + id, [count('.review-hidden .mine'), count('.review-hidden .ghost')], [q.value, 0]);
          is('sum ' + id, at('.review-mine-sum').textContent, '✏️ ' + known + 'と ' + q.value + 'で ' + (known + q.value));
          num(9); is('follows ' + id, count('.review-hidden .mine'), 9); num(0); is('empty ' + id, at('.review-hidden').textContent, '？');
        }
        { let q; for (let i = 0; i < 40; i++){ R.open(3); tap('[data-number="' + now().answer + '"]'); check(); tap('.review-next'); q = now(); if (q.a > 2) break; } num(q.a - 2); check(); is('stair', [count('.review-stair.gap .mine'), at('.review-stair.gap span').textContent], [q.a - 2, String(q.a - 2)]); }
        for (const id of [4, 5, 6]){ const q = ask(id); wrong(); is('which one ' + id, all('.review-start').map(b => +b.textContent), [q.a + 1 - q.n]); tap('[data-focus="order' + q.answer + '"]'); is('not told ' + id, count('.review-start'), 0); }
        { const q = ask(7); wrong(); is('how many', all('.review-start.mine').map(b => +b.textContent), Array.from({ length: q.n - 1 }, (_, i) => i + 1)); }
        { ask(0); wrong(); is('picked', count('.review-picked > *'), 1); tap('[data-focus="object' + now().answer[0] + '"]'); is('picked two', count('.review-picked > *'), 2); }
        for (const id of [8, 9]){ ask(id); wrong(); is('plate ' + id, count('.review-plate:first-child strong.mine') + count('.review-place'), 1); }
        const cells = i => all('.review-mine-sums .review-bar')[i].querySelectorAll('i');
        for (const id of [12, 13, 14, 17]){
          const q = ask(id, q => q.a > 1 && (id === 14 || q.b > 0)); wrong();
          is('sum shown ' + id, [cells(0).length, cells(1).length], [q.expectedOp === '＋' ? q.a + q.b : q.a, q.values[2]]);
          is('taken ' + id, [...cells(0)].filter(c => c.className.includes('gone')).length, q.expectedOp === '−' ? q.b : 0);
          sum(q.a, '−', 1, 4); is('the other sign ' + id, [cells(0).length, [...cells(0)].filter(c => c.className.includes('gone')).length, cells(1).length], [q.a, 1, 4]);
        }
        { ask(15); wrong(); const q = now(); is('two cards', all('.review-expression').map(b => b.querySelectorAll('.review-bar i').length), q.cards.map((c, i) => q.answer.includes(i) ? 0 : c.a + c.b)); }
        { const q = ask(16); wrong(); is('left and taken', [count('.review-token.mine'), count('.review-token.gone')], [q.value, q.b]); }
        { const q = ask(18, q => q.answer < 9); wrong(); is('put on the shorter', [count('.review-token.mine'), count('.review-token')], [q.value, q.value + Math.min(q.a, q.b)]); }
        { ask(19); wrong(); const s = now().stories[now().selected[0]]; is('the story', [count('.review-bar'), count('.review-story .review-bar i'), count('.review-bar .gone')], [1, s.op === '＋' ? s.a + s.b : s.a, s.op === '−' ? s.b : 0]); }
        if (document.querySelector('#review').textContent.match(/null|undefined|false/)) bad.push('a word that is not one');
        return bad;
      });
      assert.deepEqual(r, []);
    },
    /* the hint is a picture in the lessons where it was only words, and does not press the answer */
    async hints(){
      const r = await page.evaluate(() => {
        const bad = [], is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(name + ' ' + JSON.stringify(got) + ' not ' + JSON.stringify(want)); };
        for (const id of [8, 9]){ const q = ask(id); say('👀 ヒント'); is('places ' + id, count('.review-plate:first-child .review-place'), q.b); tap('[aria-label="ひだりへ １つ"]'); is('one filled ' + id, count('.review-place'), q.b - 1); }
        { const q = ask(15); say('👀 ヒント'); is('every card', all('.review-expression').map(b => b.querySelectorAll('i').length), q.cards.map(c => c.a + c.b)); is('none pressed', q.selected, []); }
        { const q = ask(19); say('👀 ヒント'); is('the sum', [count('.review-equation-title i'), count('.review-equation-title .gone'), count('.review-story i')], [q.a, q.b, 0]); }
        { ask(0); wrong(); check(); const q = now(); is('still to find', [count('.review-picked .over'), count('.review-picked .review-place')], [1, q.answer.length]); }
        for (const id of [10, 11]){
          const q = ask(id, q => q.answer < 9); wrong(); check(); is('one too many ' + id, [count('.review-hidden .mine'), count('.review-hidden .over'), count('.review-hidden .ghost')], [q.answer + 1, 1, 0]);
          tap('[data-number="1"]'); is('places left ' + id, count('.review-hidden .ghost'), q.answer - 1);
        }
        for (const id of [4, 5, 6]) for (let i = 0; i < 12; i++){ const q = ask(id); say('👀 ヒント'); const first = all('.review-object-choice').findIndex(b => b.querySelector('.review-start')); is('from the side asked ' + id, first, q.fromRight ? q.a - 1 : 0); }
        return bad;
      });
      assert.deepEqual(r, []);
    },
    /* the train: the engine and「まえ」on the same side, whichever that is */
    async train(){
      const r = await page.evaluate(() => { const seen = {}, bad = []; for (let i = 0; i < 40; i++){ const q = ask(6), d = all('.review-direction'), front = d.findIndex(x => x.textContent.includes('まえ'));
        seen[front] = 1; if (!d[front].querySelector('.review-engine') || count('.review-engine') !== 1 || front !== (q.flip ? 1 : 0) || !d[1 - front].textContent.includes('うしろ')) bad.push(i); } return { bad, seen: Object.keys(seen).length }; });
      assert.deepEqual(r, { bad: [], seen: 2 });
    },
    /* what was found out is there to be read until the next question */
    async found(){
      const r = await page.evaluate(() => {
        const bad = [], done = id => { const q = ask(id); say('👀 ヒント'); say('いっしょに やってみる'); check(); return q; };
        const is = (name, got, want) => { if (got !== want) bad.push(name + ': ' + got + ' not ' + want); }, text = s => at(s).textContent;
        let q = done(2); is('five', text('.review-answer'), q.a + 'は 5と ' + q.answer);
        for (const id of [10, 11]){ q = done(id); is('parts', text('.review-answer'), q.a + 'は ' + q.b + 'と ' + q.answer); }
        for (const id of [8, 9]){ q = done(id); is('split', text('.review-fact'), q.a + 'は ' + q.b + 'と ' + q.answer); }
        q = done(16); is('take', text('.review-answer'), q.a + ' − ' + q.b + ' ＝ ' + q.answer);
        q = done(18); is('difference', text('.review-answer'), Math.max(q.a, q.b) + ' − ' + Math.min(q.a, q.b) + ' ＝ ' + q.answer);
        q = done(15); q.cards.forEach((c, i) => is('card', all('.review-expression')[i].textContent, c.a + ' ＋ ' + c.b + ' ＝ ' + (c.a + c.b)));
        q = done(19); is('story', text('.review-equation-title'), q.a + ' − ' + q.b + ' = ' + (q.a - q.b));
        for (const id of [4, 5, 6]){ q = done(id); is('counted', all('.review-start.got').map(b => +b.textContent).sort((x, y) => x - y).join(), Array.from({ length: q.n }, (_, i) => i + 1).join()); }
        if (count('.mine, .review-mine')) bad.push('the wrong answer is still there');
        return bad;
      });
      assert.deepEqual(r, []);
    },
    /* on the screens it is used on, with the most there can be: nothing past the side, nothing
       under the buttons that was just drawn, and「たしかめる」in reach */
    async fits(){
      const bad = [];
      for (const [width, height] of [[1180, 820], [1024, 768], [820, 1180], [507, 768], [390, 844], [320, 740]]){
        await page.setViewportSize({ width, height });
        bad.push(...await page.evaluate(w => {
          const out = [], box = n => n.getBoundingClientRect();
          for (let id = 0; id < 20; id++) for (let n = 0; n < 4; n++){
            ask(id, q => q.type !== 'match' && (n < 2 || Math.max(q.a, q.b) >= Math.min(8, [5, 5, 10, 10, 8, 8, 8, 8, 5, 7, 9, 10, 8, 8, 8, 8, 8, 8, 8, 8][id]) || id === 0 || id === 3)); wrong();
            for (const st of ['wrong', 'most', 'hint']){
              if (st === 'most'){ if (!at('.review-number')) continue; if (SUMS.includes(now().type)) sum(10, '＋', 10, 10); else tap('[data-number="10"]'); }
              if (st === 'hint'){ if (now().showHint) continue; say('👀 ヒント'); }
              const where = w + ' ' + id + ' ' + st, body = at('.review-body'), foot = box(at('.review-foot'));
              if (body.scrollWidth > body.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1) out.push(where + ' wide');
              const scene = box(at('.review-scene'));
              for (const m of all('.review-mine, .review-mine-row, .review-mine-sum, .review-bar, .review-token, .review-block, .review-bar i')){ const b = box(m); if (b.left < scene.left - 1 || b.right > scene.right + 1) { out.push(where + ' past the card ' + m.className); break; } }
              for (const m of all('.review-bar i')) if (box(m).width < 4.9){ out.push(where + ' too thin'); break; }
              for (const m of all('.review-expression, .review-story')) if ([...m.querySelectorAll('i')].some(i => box(i).right > box(m).right || box(i).bottom > box(m).bottom)) out.push(where + ' out of its card');
              const c = box(at('.review-check')); if (c.bottom > innerHeight + 1 || c.top < 0) out.push(where + ' no button');
              if (st !== 'most') for (const m of [at('.review-mine-sums'), at('.review-mine-row'), all('[aria-pressed="true"]').filter(b => b.querySelector('.review-bar')).pop()]) if (m && box(m).bottom > foot.top + 2) out.push(where + ' under the buttons');
            }
          }
          return out;
        }, width));
      }
      await page.setViewportSize({ width: 1024, height: 768 });
      assert.deepEqual([...new Set(bad)], []);
    },
    /* the pictures are silent: the words said after a mistake are the ones there were */
    async voice(){
      const r = await page.evaluate(() => { const lines = new Set(); for (let id = 0; id < 20; id++) for (let n = 0; n < 5; n++){ ask(id, q => q.type !== 'match'); said.length = 0; wrong(); said.forEach(t => lines.add(t)); } return [...lines].sort(); });
      assert.deepEqual(r, ['もういちど、えや むきを よく みてみよう。', 'カードの ２つの かずを たして みよう。', 'しきと おはなしを、もういちど よく みてみよう。'].sort());
    }
  };

  let failed = 0;
  for (const [name, fn] of Object.entries(tests)){
    if (process.env.REVIEW_ONLY && process.env.REVIEW_ONLY !== name) continue;
    try { await fn(); console.log('ok   ' + name); }
    catch (e){ failed++; console.log('FAIL ' + name + '\n' + e.message); }
  }
  if (errors.length){ failed++; console.log('page errors:', errors); }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})();
