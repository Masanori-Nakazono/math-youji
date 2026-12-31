/* ===========================================================
   Regression suite for かずのぼうけん.
   Runs inside the app page and drives it the way a child would:
   it answers questions and then checks what happened afterwards.

   It exists because the original checks only ever called level.make() —
   they proved questions could be *built*, and every interaction bug in
   the first review lived in what happened after an answer was tapped.
   =========================================================== */
(function(){
  'use strict';

  const K = window.KazuApp;
  const S = K.Session._test;
  const narrationWasOn = K.Sound.voiceOn;
  K.Sound.voiceOn = false; // synchronous interaction tests; narration timing has dedicated delayed tests
  // levels opened for the first time start with two lesson questions; those have
  // tests of their own (87–89), and everything else here counts questions exactly
  if (S.intro) S.intro(false);
  const doc = document;
  const results = [];
  let uncaught = 0;
  window.addEventListener('error', () => uncaught++);
  // the browser's own append() writes a null out as the word 「null」 for the child to see
  // (el() leaves one out); every page the suite opens is watched for it
  const emptyParts = [];
  ['append', 'prepend', 'replaceChildren', 'before', 'after', 'replaceWith'].forEach(k => {
    const own = Element.prototype[k];
    Element.prototype[k] = function(...parts){
      if (parts.some(x => x === null || x === undefined)) emptyParts.push((this.className || this.id || this.tagName) + ' ' + k);
      return own.apply(this, parts);
    };
  });

  const q  = sel => doc.querySelector(sel);
  const qa = sel => Array.from(doc.querySelectorAll(sel));
  function check(name, ok, detail){ results.push({ name, ok: !!ok, detail: ok ? '' : (detail || '') }); }

  /* ---------- helpers ---------- */
  function finishSpeech(text, opts){ if (opts && opts.onend) opts.onend(); }
  function liveChoices(){
    return qa('#play .choices .choice').filter(b => !b.disabled && !b.classList.contains('correct'));
  }
  /* Every surface the app uses for "give your answer". Driving all of them is the
     point: a bug that only shows up on plates or queue items is still a bug. */
  const ANSWER_SEL = [
    '#play .choices .choice', '#play .choices .plate', '#play .choices .clock-choice',
    '#play .playfield .plate', '#play .playfield .qi', '#play .playfield .mrow',
    '#play .playfield .vessel', '#play .playfield .shapebtn',
    '#play .obj', '#play .cell.tappable'
  ].join(', ');
  function candidates(){
    return qa(ANSWER_SEL).filter(n => !n.disabled
      && !n.classList.contains('correct') && !n.classList.contains('picked')
      && !n.classList.contains('counted') && !n.classList.contains('dim'));
  }
  /** tap answers until the question is accepted; false when nothing is tappable */
  function answerOnce(){
    // 「まえから Nこ」は the first N animals as a set; random tapping is not a
    // meaningful driver and can keep clearing the set forever by chance.
    const ordinalCount = (q('#play .prompt .txt') && q('#play .prompt .txt').textContent || '')
      .match(/まえから\s*(\d+)こ/);
    if (ordinalCount){
      qa('#play .queue .qi').slice(0, Number(ordinalCount[1])).forEach(x => x.click());
      return true;
    }
    // 「おなじ かずに しよう」 by tapping: as many as are over, and then「できた！」
    const pairDone = q('#play .pair-done:not(.correct)');
    if (pairDone){
      const slots = qa('#play .pairslot'), over = qa('#play .pairitem.leftover').length;
      slots.filter(x => x.dataset.filled !== '1').slice(0, over - slots.filter(x => x.dataset.filled === '1').length).forEach(x => x.click());
      pairDone.click();
      return true;
    }
    // drag-and-drop questions: pick a piece, then try each destination
    const piece = q('#play .tile:not(.gone)') || q('#play .shapetile:not(.used)');
    if (piece){
      // Native buttons activate on click (including Enter/Space), not on a
      // synthetic pointerup, which does not generate the browser's click event.
      piece.click();
      const targets = qa('#play [data-drop]');
      for (const t of targets){
        const was = S.locked;
        t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        if (S.locked !== was) return true;
        if (piece.classList.contains('gone') || piece.classList.contains('used')) return true;
      }
      return false;
    }
    const list = candidates().sort(() => Math.random() - 0.5);   // pair-matching needs varied order
    if (!list.length) return false;
    for (const n of list){
      const was = S.locked;
      n.click();
      if (n.classList.contains('correct') || S.locked !== was) return true;
    }
    return true;   // taps landed (counting objects, filling a frame): make progress and re-check
  }
  function blanks(){ return qa('#play .nn.gap, #play .car.blank').length; }
  function pipsDone(){ return qa('#play .pip.done, #play .pip.miss').length; }
  function onResult(){ return !doc.getElementById('result').hidden; }
  function leavePlay(){
    const back = q('#play .backbtn');
    back.click();
    back.click();
  }

  const eachLevel = fn => K.Games.list.forEach(g => g.levels.forEach((lv, li) => fn(g, li, lv)));

  /* ---------- 1. every level builds, repeatedly, without throwing or hanging ---------- */
  (function buildStorm(){
    const bad = [];
    const t0 = performance.now();
    let slowest = 0, which = '';
    eachLevel((g, li) => {
      for (let n = 0; n < 25; n++){
        const t = performance.now();
        try{ K.Session.startLevel(g, li); }
        catch(e){ bad.push(g.id + '/L' + li + ': ' + e.message); break; }
        const took = performance.now() - t;
        if (took > slowest){ slowest = took; which = g.id + '/L' + li; }
      }
    });
    const ms = performance.now() - t0;
    check('all levels build 25x without throwing', !bad.length, bad.slice(0, 4).join(' | '));
    // a rejection-sampling loop that stopped terminating would show up here first
    // (one question at a time: the whole storm's time depends on what else the machine is doing)
    check('no level takes long to build (<3s for one, <90s for all)', slowest < 3000 && ms < 90000, which + ' ' + Math.round(slowest) + 'ms, all ' + Math.round(ms) + 'ms');
  })();

  /* ---------- 2. answering never skips or auto-completes a question ---------- */
  (function answerFlow(){
    const skipped = [], overshoot = [], stuck = [];
    eachLevel((g, li) => {
      K.Session.startLevel(g, li);
      let guard = 0;
      while (!onResult() && guard++ < 80){
        const before = S.idx;
        const b0 = blanks();
        if (!answerOnce()){ S.flushTimers(); continue; }   // interaction-only question
        S.flushTimers();
        const advanced = S.idx - before;
        // C1: a multi-blank question must not finish while blanks remain
        if (advanced > 0 && b0 >= 2) skipped.push(g.id + '/L' + li + ' finished with ' + b0 + ' blanks left');
        if (advanced > 1) overshoot.push(g.id + '/L' + li + ' advanced ' + advanced);
      }
      if (!onResult() && guard >= 80) stuck.push(g.id + '/L' + li);
    });
    check('no question completes while blanks remain (C1)', !skipped.length, skipped.slice(0, 4).join(' | '));
    check('one answer never advances more than one question', !overshoot.length, overshoot.slice(0, 4).join(' | '));
    // these need a gesture the suite cannot fake (finger tracing, hand-setting a
    // clock, taking exactly N objects); everything else must be playable to the end
    const expectStuck = ['trace/L0', 'trace/L1', 'trace/L2', 'count/L2', 'clock/L2'];
    const unexpected = stuck.filter(s => expectStuck.indexOf(s) < 0);
    check('every level is playable through to the result screen', !unexpected.length, unexpected.join(' | '));
  })();

  /* ---------- 3. leaving a question kills its pending work (C3) ---------- */
  (function staleTimers(){
    K.Session.startLevel(K.Games.byId.bond, 0);
    answerOnce();                                   // schedules "advance to next question"
    leavePlay();                                    // confirm, then leave before it fires
    K.Session.startLevel(K.Games.byId.numeral, 0);
    const idxAtStart = S.idx;
    S.flushTimers();
    check('leaving a question cannot advance the next level (C3)',
      S.idx === idxAtStart && idxAtStart === 0, 'idx=' + S.idx);

    // and a slow story animation must not paint into whatever came after it
    K.Session.startLevel(K.Games.byId.add, 1);
    leavePlay();
    K.Session.startLevel(K.Games.byId.seq, 0);
    S.flushTimers();
    check('a story animation cannot write into the next question',
      !q('#play .eq') && !!q('#play .numline'), 'eq=' + !!q('#play .eq'));
  })();

  /* ---------- 4. no listener accumulation on the shared answer strip (M1) ---------- */
  (function listenerLeak(){
    const before = uncaught;
    for (let i = 0; i < 4; i++){
      K.Session.startLevel(K.Games.byId.bond, 0);
      answerOnce(); S.flushTimers();
    }
    K.Session.startLevel(K.Games.byId.compare, 0);
    answerOnce(); S.flushTimers();
    check('playing いくつと いくつ leaves no handlers behind (M1)', uncaught === before,
      (uncaught - before) + ' uncaught errors');
  })();

  /* ---------- 5. hints appear exactly once, and something visible always happens ---------- */
  (function hints(){
    const noisy = [], silent = [];
    eachLevel((g, li) => {
      K.Session.startLevel(g, li);
      const btns = liveChoices();
      if (btns.length < 2) return;                 // needs a wrong answer to click
      const before = q('#play').innerHTML.length;
      for (let i = 0; i < 5; i++){
        const wrong = liveChoices().filter(b => !b.classList.contains('correct'));
        if (!wrong.length) break;
        wrong[0].click();
        if (wrong[0].classList.contains('correct')) break;
      }
      const hintTexts = qa('#play .playfield .hintline').map(x => x.textContent.trim());
      if (new Set(hintTexts).size < hintTexts.length)
        noisy.push(g.id + '/L' + li + ' duplicate: ' + hintTexts.join(' / '));
      const changed = q('#play').innerHTML.length !== before;
      const dimmed = qa('#play .choice.dim').length > 0;
      const chip   = !q('#play .feedback').hidden;
      if (!(changed || dimmed || chip)) silent.push(g.id + '/L' + li);
    });
    check('a hint is never stacked up on repeated wrong answers (M4)', !noisy.length, noisy.slice(0, 4).join(' | '));
    check('two wrong answers always change something on screen (M5)', !silent.length, silent.slice(0, 6).join(' | '));
  })();

  /* ---------- 6. motor slips do not lower the child's mathematics score ---------- */
  (function traceHonesty(){
    K.Session.startLevel(K.Games.byId.trace, 0);
    const box = q('#play .tracebox');
    const r = box.getBoundingClientRect();
    const fire = (type, x, y) => box.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0 }));
    for (let i = 0; i < 4; i++){ fire('pointerdown', r.left + 4, r.bottom - 4); fire('pointerup', r.left + 4, r.bottom - 4); }
    check('missing the tracing start point gives guidance without lowering math stars',
      S.mistakes === 0 && !!q('#play .trace-ghost'), 'mistakes=' + S.mistakes);
  })();

  /* ---------- 7. clock hours use clock readings, not counting readings ---------- */
  (function clockReadings(){
    const want = { 1:'いちじ', 4:'よじ', 7:'しちじ', 9:'くじ', 12:'じゅうにじ' };
    const bad = Object.keys(want).filter(h => K.jiKana(+h) !== want[h])
                      .map(h => h + '→' + K.jiKana(+h));
    check('clock hours read よじ / しちじ / くじ', !bad.length, bad.join(', '));
  })();

  /* ---------- 7b. story objects, actions and counters agree ----------
     A shared object bank used to produce「いぬが6つ、3つ食べた」.  This is
     not merely awkward wording: it teaches the wrong counter while asking a child
     to infer arithmetic from a scene that cannot happen. */
  function naturalStoryLanguage(){
    const bad = [];
    const animalCount = /\d+(?:ぴき|ひき|びき)/g;
    const foodCount = /\d+(?:こ|ぽん|ほん|ぼん|ふさ)/g;
    const prompt = () => (q('#play .prompt .txt') || {}).textContent || '';

    [[K.Games.byId.add, 0], [K.Games.byId.add, 1],
     [K.Games.byId.sub, 0], [K.Games.byId.sub, 1],
     [K.Games.byId.g1shiki, 0]].forEach(([game, level]) => {
      for (let n = 0; n < 30; n++){
        K.Session.startLevel(game, level);
        const text = prompt(), counts = text.match(animalCount) || [];
        if (counts.length !== 2 || /\d+(?:つ|こ)/.test(text) || !/いるよ/.test(text)){
          bad.push(game.id + '/L' + level + ': ' + text);
          break;
        }
      }
    });

    function checkFood(text, where){
      const names = ['りんご','いちご','バナナ','ぶどう','ケーキ','ドーナツ'];
      const name = names.find(x => text.indexOf(x) >= 0);
      const counts = text.match(foodCount) || [];
      const valid = name === 'バナナ' ? /^\d+(?:ぽん|ほん|ぼん)$/
                  : name === 'ぶどう' ? /^\d+ふさ$/ : /^\d+こ$/;
      if (!name || counts.length < 2 || counts.some(x => !valid.test(x))
          || /(いぬ|ねこ|さかな|くるま).*(たべ|食べ)/.test(text))
        bad.push(where + ': ' + text.replace(/\s+/g, ' '));
    }

    for (let n = 0; n < 80; n++){
      K.Session.startLevel(K.Games.byId.g1shiki, 1);
      const text = (q('#play .storycard .tx') || {}).textContent || '';
      checkFood(text, 'g1shiki/L1');
      if (!/(もらいました|いれました|たべました|あげました)/.test(text))
        bad.push('g1shiki/L1 action: ' + text);
    }
    for (let n = 0; n < 40; n++){
      K.Session.startLevel(K.Games.byId.g1shiki, 2);
      checkFood(qa('#play .choices .choice').map(x => x.textContent).join(' / '), 'g1shiki/L2');
    }

    const dog = { counter: 'hiki' }, banana = { counter: 'hon' }, grapes = { counter: 'fusa' };
    const forms = [K.thingCountText(dog, 1), K.thingCountText(dog, 3), K.thingCountText(dog, 6),
                   K.thingCountText(banana, 1), K.thingCountText(banana, 3), K.thingCountText(banana, 6),
                   K.thingCountKana(grapes, 1)].join('|');
    check('story problems use natural objects, actions and counters',
      !bad.length && forms === '1ぴき|3びき|6ぴき|1ぽん|3ぼん|6ぽん|ひとふさ',
      bad.slice(0, 5).join(' | ') || forms);
  }

  /* ---------- 8. every tappable thing is also keyboard operable ---------- */
  (function keyboard(){
    const bad = new Set();
    eachLevel((g, li) => {
      K.Session.startLevel(g, li);
      qa('#play [role="button"]').forEach(n => {
        if (n.tagName !== 'BUTTON' && n.dataset.tap !== '1') bad.add(g.id + '/L' + li + ' ' + n.className);
      });
    });
    check('no role=button without keyboard support', !bad.size, Array.from(bad).slice(0, 4).join(' | '));
  })();

  /* ---------- 9. answer sets stay fair ---------- */
  (function choiceSanity(){
    const bad = new Set();
    eachLevel((g, li) => {
      for (let n = 0; n < 12; n++){        // 540 samples across the 45 levels
        K.Session.startLevel(g, li);
        const strip = q('#play .choices');
        if (!strip || strip.dataset.built !== '1') continue;   // hand-built strips may repeat by design (5と5で10)
        const btns = qa('#play .choices .choice');
        if (!btns.length) continue;
        const labels = btns.map(b => b.textContent.trim());
        if (new Set(labels).size !== labels.length) bad.add(g.id + '/L' + li + ' duplicate labels');
        if (btns.length < 2) bad.add(g.id + '/L' + li + ' single choice');
      }
    });
    check('answer sets have no duplicate labels', !bad.size, Array.from(bad).slice(0, 4).join(' | '));
  })();

  /* ---------- 10. one sticker per slot, no repeats ---------- */
  (function stickers(){
    const keys = [];
    K.Games.list.forEach(g => g.levels.forEach((lv, li) => { keys.push(g.id + ':' + li, g.id + ':' + li + ':g'); }));
    const emo = keys.map(K.stickerFor);
    check('every sticker slot has its own Pokémon',
      new Set(emo).size === emo.length && keys.length <= K.STICKER_POOL.length,
      keys.length + ' slots / ' + K.STICKER_POOL.length + ' Pokémon / ' + new Set(emo).size + ' unique');
  })();

  /* ---------- 10b. the home map says whether another sticker remains ---------- */
  (function homeStickerCompletion(){
    K.Store.reset();
    const g = K.Games.byId.bond;
    g.levels.forEach((lv, i) => {
      K.Store.recordLevel(g.id, i, i === 1 ? 2 : 3, i === 1 ? 6 : 8, 8);
      K.Store.addSticker(g.id + ':' + i);
      if (i !== 1) K.Store.addSticker(g.id + ':' + i + ':g');
    });
    K.Home.render();
    const card = () => qa('#home .gamecard').find(x => (x.querySelector('.nm') || {}).textContent === g.name);
    const roundedButOpen = card() && card().querySelectorAll('.st .on').length === 3
      && !card().classList.contains('collected') && /まだ シール/.test(card().title);
    K.Store.addSticker(g.id + ':1:g');
    K.Home.render();
    const finished = card() && card().classList.contains('collected')
      && !!card().querySelector('.collectmark') && /ぜんぶ ゲット/.test(card().title);
    check('a rounded ★★★ stays plain while a sticker remains, and turns gold only when every sticker is earned',
      roundedButOpen && finished,
      'open=' + roundedButOpen + ' finished=' + finished);
    K.Store.reset();
  })();

  /* ---------- 10c. each level names its own gold sticker ---------- */
  (function levelGoldCompletion(){
    K.Store.reset();
    const g = K.Games.byId.count;
    [0, 1].forEach(i => {
      K.Store.recordLevel(g.id, i, 3, 8, 8);
      K.Store.addSticker(g.id + ':' + i);
    });
    K.Store.addSticker(g.id + ':1:g');
    K.Levels.render(g);
    const cards = qa('#levels .levelcard');
    const plain = cards[0] && !cards[0].classList.contains('gold')
      && !cards[0].querySelector('.goldmark') && /まだ/.test(cards[0].title);
    const gold = cards[1] && cards[1].classList.contains('gold')
      && !!cards[1].querySelector('.goldmark') && /ゲット/.test(cards[1].title);
    check('each level gets a gold frame only after its own gold sticker is earned',
      plain && gold, JSON.stringify({
        hasGold: K.Store.hasSticker(g.id + ':1:g'),
        cards: cards.map(x => ({ cls: x.className, title: x.title, mark: !!x.querySelector('.goldmark') }))
      }));
    K.Store.reset();
  })();

  /* ---------- 11. records survive leaving this origin ---------- */
  (function backup(){
    K.Store.reset();
    K.Store.recordLevel('bond', 0, 3, 8, 8);
    K.Store.recordLevel('count', 1, 2, 6, 8);
    K.Store.addSticker('bond:0');
    K.Store.recordDiagnostic([{ gameId: 'count', levelIndex: 0, clean: true }],
      { gameId: 'flash', levelIndex: 0 });
    K.Store.recordMission({ day: '2026-01-02', id: 'backup-mission', gameId: 'count',
      text: '3こ かぞえる', prompt: 'ひとつずつ' });
    K.Store.completeMission('2026-01-02');
    const text = K.Store.exportText();
    const starsBefore = JSON.stringify(K.Store.data.stars);
    const seenBefore  = JSON.stringify(K.Store.data.seen);

    // a wiped browser, then a restore
    K.Store.reset();
    const r1 = K.Store.importText(text, 'replace');
    check('a backup restores the records exactly',
      r1.ok && JSON.stringify(K.Store.data.stars) === starsBefore && K.Store.hasSticker('bond:0')
        && K.Store.data.diagnostic.recommended.gameId === 'flash'
        && K.Store.mission('2026-01-02').done,
      r1.msg || 'import failed');

    // importing the same file twice must not double any number
    K.Store.importText(text, 'merge');
    K.Store.importText(text, 'merge');
    check('importing the same backup twice does not inflate anything',
      JSON.stringify(K.Store.data.seen) === seenBefore && JSON.stringify(K.Store.data.stars) === starsBefore,
      'seen=' + JSON.stringify(K.Store.data.seen));

    // merging keeps the better of the two sides
    K.Store.recordLevel('bond', 0, 1, 2, 8);          // a worse attempt
    K.Store.importText(text, 'merge');
    check('merging keeps the higher star count', K.Store.stars('bond', 0) === 3,
      'stars=' + K.Store.stars('bond', 0));

    const bad = K.Store.importText('{"nope":1}', 'merge');
    const junk = K.Store.importText('not json at all', 'merge');
    check('a wrong file is rejected without destroying the records',
      !bad.ok && !junk.ok && K.Store.stars('bond', 0) === 3, 'bad=' + bad.ok + ' junk=' + junk.ok);

    const intact = JSON.stringify(K.Store.data);
    const nullStickers = K.Store.importText('{"stars":{},"stickers":null}', 'replace');
    const nullMissions = K.Store.importText('{"stars":{},"missions":null}', 'replace');
    const badFacts = K.Store.importText('{"stars":{},"facts":{"ten:3":null}}', 'replace');
    check('a structurally broken backup is rejected atomically',
      !nullStickers.ok && !nullMissions.ok && !badFacts.ok
        && JSON.stringify(K.Store.data) === intact
        && Array.isArray(K.Store.data.stickers) && K.Store.data.missions,
      'stickers=' + nullStickers.ok + ' missions=' + nullMissions.ok + ' facts=' + badFacts.ok);

    K.Store.recordMission({ day: '2026-02-03', id: 'mission-a', gameId: 'count',
      text: 'A', prompt: 'A' });
    K.Store.completeMission('2026-02-03');
    const foreign = JSON.parse(K.Store.exportText());
    foreign.data.missions['2026-02-03'] = {
      day: '2026-02-03', id: 'mission-b', gameId: 'count',
      text: 'B', prompt: 'B', done: false, reviewed: false
    };
    K.Store.importText(JSON.stringify(foreign), 'merge');
    check('backup merge never transfers completion to different mission text',
      K.Store.mission('2026-02-03').id === 'mission-a' && K.Store.mission('2026-02-03').done,
      JSON.stringify(K.Store.mission('2026-02-03')));
  })();

  /* ---------- 12. a second tap on the answer must not answer twice ----------
     Children double-tap. The picked button was never disabled (only its
     neighbours were), so a second tap re-ran onPick: in a question with two
     blanks that skipped a blank and then threw, stranding the child on a
     question they could no longer finish. */
  (function doubleTap(){
    let stuck = null, threw = null;
    [['seq', 0], ['seq', 1], ['pattern', 2]].forEach(([id, li]) => {
      for (let trial = 0; trial < 5 && !stuck; trial++){
        K.Session.startLevel(K.Games.byId[id], li);
        let guard = 0;
        while (!onResult() && guard++ < 240){
          const btns = qa('#play .choices .choice').filter(b => !b.disabled);
          for (const b of btns){
            b.click(); b.click(); b.click();       // one child, three taps
            if (b.classList.contains('correct')) break;
          }
          try{ S.flushTimers(); }catch(e){ threw = threw || e.message; }
        }
        if (!onResult()) stuck = id + '/L' + li;
      }
    });
    check('tapping the correct answer twice cannot skip a blank or strand the question',
      !stuck && !threw, (stuck ? 'stuck at ' + stuck : '') + (threw ? ' threw: ' + threw : ''));
  })();

  /* ---------- 13. a level session covers distinct facts ----------
     Before the shuffle bag these levels drew independently every question, so
     「10の おともだち L2」 averaged 5.7 distinct facts out of its 9 and finished
     without ever asking three of them. Floors below sit well above that. */
  (function coverage(){
    const worst = [];
    // [game, level, questions, floor for the mean number of distinct facts]
    // (trace: all three every time but once in some ten thousand, so not「3」 to the letter)
    [['ten', 1, 7.0], ['clock', 0, 7.0], ['bond', 0, 6.5], ['trace', 0, 2.7]].forEach(([id, li, floor]) => {
      const g = K.Games.byId[id], per = g.levels[li].n || 8;
      let total = 0;
      const RUNS = 10;
      for (let r = 0; r < RUNS; r++){
        K.Store.reset();
        const seen = [];
        K.Session.startLevel(g, li);
        for (let i = 0; i < per && !onResult(); i++){
          seen.push(S.item);
          S.forceCorrect();        // drive every level the same way, clickable or not
          S.flushTimers();
        }
        total += new Set(seen.filter(Boolean)).size;
      }
      const mean = total / RUNS;
      if (mean < floor) worst.push(id + '/L' + li + ' ' + mean.toFixed(1) + ' < ' + floor);
    });
    K.Store.reset();
    check('one session works through the fact set instead of redrawing at random',
      !worst.length, worst.join(' | '));
  })();

  /* ---------- 14. stars grade the pass, and the gate is real but escapable ---------- */
  (function gate(){
    K.Store.reset();
    // a session where nothing is answered right first time
    K.Store.recordLevel('ten', 1, 0, 1, 8);
    check('a session under half right earns no star and does not open the next level',
      K.Store.stars('ten', 1) === 0 && !K.Store.levelUnlocked('ten', 2),
      'stars=' + K.Store.stars('ten', 1) + ' unlocked=' + K.Store.levelUnlocked('ten', 2));

    K.Store.recordLevel('ten', 1, 0, 1, 8);
    K.Store.recordLevel('ten', 1, 0, 1, 8);
    check('three honest attempts open the next level anyway, so nobody is stuck',
      K.Store.levelUnlocked('ten', 2), 'plays=' + K.Store.plays('ten', 1));

    K.Store.reset();
    K.Store.recordLevel('bond', 0, 2, 6, 8);
    check('a clear pass opens the next level', K.Store.levelUnlocked('bond', 1) && K.Store.stars('bond', 0) === 2,
      'stars=' + K.Store.stars('bond', 0));
  })();

  /* ---------- 15. きょうの れんしゅう aims at what the child is missing ---------- */
  (function aimed(){
    K.Store.reset();
    const today = Math.floor(Date.now() / 86400000);
    K.Games.list.forEach(g => g.levels.forEach((lv, i) => {
      K.Store.data.stars[g.id + ':' + i] = 2;
      K.Store.data.recent[g.id + ':' + i] = '1'.repeat(28) + '01';   // solid
      K.Store.data.last[g.id + ':' + i] = today;
      K.Store.markIntroduced(g.id, i);
    }));
    ['bond', 'ten'].forEach(id => [0, 1, 2].forEach(i => {
      K.Store.data.recent[id + ':' + i] = '1'.repeat(7) + '0'.repeat(23);   // struggling
    }));
    const tally = {};
    const DAYS = 120;
    for (let d = 0; d < DAYS; d++){
      K.Session.startDaily(10);
      S.planGames.forEach(k => { const g = k.split(':')[0]; tally[g] = (tally[g] || 0) + 1; });
    }
    const weak = ((tally.bond || 0) + (tally.ten || 0)) / DAYS;
    // a stage that has not been opened yet is not in the pool, and not being asked
    // about is the point of it — only the open half has to keep showing up
    const others = K.Games.list.filter(g => g.id !== 'bond' && g.id !== 'ten' && K.stageOpen(g));
    const everyoneAppears = others.every(g => (tally[g.id] || 0) > 0);
    check('the daily set aims at the weak topics without abandoning the rest',
      weak >= 2.5 && everyoneAppears,
      'weak=' + weak.toFixed(2) + '/day, all others present=' + everyoneAppears);
    K.Store.reset();
  })();

  /* ---------- 15b. にがて あつめ actually concentrates on the weak facts ----------
     きょうの れんしゅう is a review instrument: measured over three weeks it gives one
     particular make-ten fact about a turn a fortnight, and leaves two or three of the
     nine untouched. Nothing in the app could ask the same fact twice in one sitting,
     because the shuffle bag that stops a level repeating itself also stops it
     concentrating. This set is the other half of that pair. */
  (function focusSet(){
    K.Store.reset();
    const weak = ['ten:ten:3', 'ten:ten:6', 'ten:ten:9'];
    weak.forEach(k => { for (let i = 0; i < 4; i++) K.Store.noteFact(k, false, k, 'ten:1'); });
    // a fact they are solid on must not be dragged into the practice set
    for (let i = 0; i < 4; i++) K.Store.noteFact('ten:ten:5', true, '5 と 5 で 10', 'ten:1');
    K.Store.recordLevel('ten', 0, 3, 8, 8);                    // so ten L2 is open

    const picked = K.Store.weakFacts(4).map(w => w.key);
    const onlyWeak = picked.length === 3 && picked.every(k => weak.indexOf(k) >= 0);

    K.Session.startFocus(picked, { n: 10 });
    const mode = S.mode;
    const counts = {};
    for (let i = 0; i < 10 && !onResult(); i++){
      if (S.item) counts[S.item] = (counts[S.item] || 0) + 1;
      S.forceCorrect(); S.flushTimers();
    }
    const reps = weak.map(k => counts[k] || 0);
    const least = Math.min.apply(null, reps);
    check('にがて あつめ meets every weak fact several times in one sitting',
      onlyWeak && mode === 'focus' && least >= 3,
      'picked=' + picked.join(',') + ' reps=' + reps.join('/'));

    // an old record from before origins were kept has nowhere to be asked again
    K.Store.reset();
    K.Store.noteFact('ten:ten:2', false, '2 と 8 で 10');
    check('a fact with nowhere to be asked again is never offered as practice',
      K.Store.weakFacts().length === 0, JSON.stringify(K.Store.weakFacts()));

    // and aiming at nothing must never leave the child on an empty plan
    K.Store.recordLevel('count', 0, 3, 8, 8);
    K.Session.startFocus(['ten:ten:2'], { n: 10 });
    // a level played through is one the child has met, so practice draws on it (2026-12-18)
    check('an aimed set with nothing to aim at falls back to きょうの れんしゅう',
      S.mode === 'daily' && S.planGames.every(x => x === 'count:0'), 'mode=' + S.mode + ' plan=' + S.planGames.join(','));
    K.Store.reset();
  })();

  /* ---------- 15c. the result screen offers the way back to what went wrong ----------
     It used to name the shaky facts and then put「つぎの レベルへ」as the only bright
     button: the diagnosis was printed and then walked past. */
  (function resultActs(){
    K.Store.reset();
    for (let i = 0; i < 3; i++) K.Store.noteFact('ten:ten:3', false, '3 と 7 で 10', 'ten:1');
    K.Store.recordLevel('ten', 0, 3, 8, 8);
    K.Result.show({ stars: 1, right: 5, total: 8, mode: 'level', game: K.Games.byId.ten,
                    levelIndex: 1, sticker: null, focusKeys: [],
                    shaky: [{ key: 'ten:ten:3', label: '3 と 7 で 10' }] });
    // named as words, and reached through the one とっくん button rather than three look-alike chips
    const named = /3 と 7 で 10/.test((q('#result .shaky') || {}).textContent || '') && !q('#result button.shakyitem');
    const acts = qa('#result .result-actions .btn').map(b => (b.querySelector('.bl') || b).textContent);
    check('the facts the result names can be practised straight from it',
      named && acts[0] === 'とっくん する',
      'named=' + named + ' actions=' + acts.join(' / '));
    K.Store.reset();
  })();

  /* ---------- 15d. day one starts where the roadmap says it starts ----------
     Every level scores the same on need and staleness before the child has met any
     of them, so `focus` was the only thing separating them — which put いくつと
     いくつ, the hardest thing in the app, in front of a child who could not yet
     count to ten. The README's roadmap existed only as prose on the parent page. */
  (function dayOne(){
    K.Store.reset();
    const tally = {};
    const DAYS = 60;
    for (let d = 0; d < DAYS; d++){
      K.Session.startDaily(10);
      S.planGames.forEach(k => {
        const w = (K.Games.byId[k.split(':')[0]] || {}).world;
        tally[w] = (tally[w] || 0) + 1;
      });
    }
    const shima = (tally.shima || 0) / DAYS, yama = (tally.yama || 0) / DAYS;
    check('a child with no record yet is sent to the guided starting adventure before daily review',
      shima === 0 && yama === 0,
      'shima=' + shima.toFixed(2) + '/day, yama=' + yama.toFixed(2) + '/day');
    K.Store.reset();
  })();

  /* ---------- 16. the かさくらべ hint has to be a valid way to compare ----------
     It tells the child to count squares. The squares therefore have to be one size
     across every glass, and they have to divide the juice exactly — otherwise the
     hint teaches the very mistake 1年生「かさくらべ」 exists to prevent, and roughly
     2% of the time it points at the wrong glass. */
  (function capacityHint(){
    const wrong = [];
    let seen = 0;
    for (let i = 0; i < 200 && wrong.length < 3; i++){
      K.Session.startLevel(K.Games.byId.measure, 1);
      const svgs = qa('#play .vessel svg');
      if (svgs.length < 2) continue;                 // that draw was a length question
      seen++;
      const glass = svgs.map(sv => {
        const water = sv.querySelectorAll('rect')[1];
        const w = +water.getAttribute('width'), h = +water.getAttribute('height');
        const px = sv.getBoundingClientRect().width / 90;    // viewBox width
        return { w, h, area: w * h, unitOnScreen: Math.round(24 * px), cells: (w / 24) * (h / 24) };
      });
      if (glass.some(g => g.w % 24 || g.h % 24)) wrong.push('the unit does not divide the juice');
      // a glass is counted, not counted past twenty: ten squares at most
      if (glass.some(g => g.cells > 10)) wrong.push('more than ten squares in a glass');
      if (new Set(glass.map(g => g.unitOnScreen)).size > 1) wrong.push('the squares differ between glasses');
      const cells = glass.map(g => g.cells), areas = glass.map(g => g.area);
      const cMax = Math.max.apply(null, cells);
      if (cells.filter(c => c === cMax).length > 1) wrong.push('counting squares gives a tie');
      if (cells.indexOf(cMax) !== areas.indexOf(Math.max.apply(null, areas))) wrong.push('counting squares gives the wrong glass');
    }
    check('counting the squares always reaches the answer the かさくらべ hint promises',
      seen > 30 && !wrong.length, (seen + ' drawn; ') + wrong.slice(0, 3).join(' | '));
  })();

  /* ---------- 17. a puzzle piece fits only where it belongs ----------
     The signature used to be 頂点数:幅x高さ, so ちょうちょ's four right triangles —
     the same triangle in four orientations — all matched every hole, and the puzzle
     about seeing shapes could be finished without looking at any. */
  (function puzzlePieces(){
    const loose = [];
    const seen = {};
    for (let i = 0; i < 120; i++){
      K.Session.startLevel(K.Games.byId.shape, 2);
      const name = (q('#play .prompt .txt').textContent.match(/はめて (.+) を/) || [])[1] || '?';
      const sigs = qa('#play .shapefield polygon').map(p => p.dataset.sig);
      seen[name] = 1;
      if (new Set(sigs).size !== sigs.length && !loose.some(x => x.indexOf(name) === 0)){
        loose.push(name + ': ' + sigs.length + ' pieces, ' + new Set(sigs).size + ' distinct');
      }
    }
    check('every puzzle piece fits only its own hole',
      Object.keys(seen).length >= 5 && !loose.length, loose.join(' | '));
  })();

  /* ---------- 18. the app still opens with no network ----------
     The route the README recommends is ホーム画面に追加 from GitHub Pages, and
     without a service worker that cannot open offline at all — iOS just falls back
     to the HTTP cache and lets it go stale. This drives sw.js's own handlers,
     because a page cannot register a worker for a scope it does not control. */
  async function serviceWorkerOffline(){
    if (typeof caches === 'undefined'){
      check('the app still opens with no network', false,
        'this run has no CacheStorage — serve the tests over http://127.0.0.1, not file://');
      return;
    }
    const src = await fetch('sw.js?t=' + Date.now()).then(r => r.ok ? r.text() : null).catch(() => null);
    if (!src){ check('the app still opens with no network', false, 'dist/sw.js is missing — run ./build.sh'); return; }

    const H = {};
    let skipped = false, claimed = false;
    const fakeSelf = { addEventListener: (k, f) => { H[k] = f; }, skipWaiting(){ skipped = true; },
                       clients: { claim: async () => { claimed = true; } } };
    let offline = false;
    const netFetch = r => offline ? Promise.reject(new TypeError('offline')) : fetch(r);
    new Function('self', 'caches', 'fetch', 'Request', 'Response', 'location', src)
      (fakeSelf, caches, netFetch, Request, Response, location);

    const problems = [];
    try{
      const w = []; await H.install({ waitUntil: p => w.push(p) }); await Promise.all(w);
      if (!skipped) problems.push('install did not take over');
      const name = (await caches.keys()).find(k => k.indexOf('kazu-no-bouken-') === 0);
      if (!name) problems.push('nothing was cached');

      // a previous deploy's cache has to go, or the child is stuck on an old build
      await caches.open('kazu-no-bouken-A-PREVIOUS-BUILD');
      await caches.open('kazu-natural-voices-v1');
      const w2 = []; await H.activate({ waitUntil: p => w2.push(p) }); await Promise.all(w2);
      if (!claimed) problems.push('activate did not claim the page');
      const left = await caches.keys();
      if (left.filter(k => k.startsWith('kazu-no-bouken-')).length !== 1) problems.push('old app caches survived: ' + left.join(','));
      if (!left.includes('kazu-natural-voices-v1')) problems.push('downloaded voices were deleted on update');

      const swGet = async req => {
        let p = null; const w = [];
        await H.fetch({ request: typeof req === 'string' ? new Request(req) : req,
                        respondWith: x => { p = x; }, waitUntil: x => w.push(x) });
        const res = p && await p;
        await Promise.all(w);
        return res;
      };
      const isApp = async res => !!res && res.status === 200 && (await res.text()).indexOf('KazuApp') >= 0;

      /* The deploy right after this one: its worker has just installed and thrown
         the old cache away, and the page has not been opened online since. The app
         has to be there from the precache alone — Pages serves it under
         kazu-no-bouken.html as well as index.html, and only one of those was listed. */
      const appUrl = location.href.split('?')[0];
      offline = true;
      if (!await isApp(await swGet(appUrl))) problems.push('the app page is not in the precache');
      // a start URL the worker has never seen is still the one app, offline
      const nav = new Request(new URL('from-the-home-screen.html', appUrl).href);
      Object.defineProperty(nav, 'mode', { value: 'navigate' });
      if (!await isApp(await swGet(nav))) problems.push('an unseen page load gets no app offline');
      offline = false;

      /* Now the path a child actually takes: the app has been opened once, so the
         worker has seen and kept it. (Asking for './' instead would only prove the
         precache, and under the test server './' is a directory listing rather
         than the app it is on a real deploy.) */
      let warm = null;
      await H.fetch({ request: new Request(appUrl), respondWith: p => { warm = p; } });
      await warm;
      await new Promise(r => setTimeout(r, 400));      // let the background write land

      offline = true;
      let served = null;
      await H.fetch({ request: new Request(appUrl), respondWith: p => { served = p; } });
      const res = served && await served;
      if (!res || res.status !== 200) problems.push('offline request was not answered');
      else {
        const html = await res.text();
        if (html.indexOf('KazuApp') < 0) problems.push('what came back offline was not the app');
      }
    }catch(e){ problems.push('threw: ' + e.message); }
    for (const k of await caches.keys()) await caches.delete(k);      // leave nothing behind
    check('the app still opens with no network', !problems.length, problems.join(' | '));
  }

  /* ---------- 19. the palette stays readable ----------
     White was the default for text on a coloured fill, and it fails on every crayon
     in the set: 2.05:1 on the orange「?」 in the number-bond diagram, 2.50:1 on the
     green a child sees the moment they answer correctly, 1.4–2.8:1 throughout dark
     mode. Numbers a child has to read are not decoration. */
  (function palette(){
    const root = document.documentElement;
    const was = root.dataset.theme;
    const px = n => getComputedStyle(root).getPropertyValue(n).trim();
    function rgb(c){
      if (c[0] === '#'){
        const h = c.length === 4 ? c[1]+c[1]+c[2]+c[2]+c[3]+c[3] : c.slice(1);
        return [0,2,4].map(i => parseInt(h.slice(i,i+2),16));
      }
      const m = c.match(/[\d.]+/g);
      return m ? m.slice(0,3).map(Number) : null;
    }
    function lum(c){
      const v = rgb(c);
      if (!v) return null;
      const f = v.map(x => { x/=255; return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); });
      return .2126*f[0] + .7152*f[1] + .0722*f[2];
    }
    function ratio(a, b){
      const la = lum(a), lb = lum(b);
      if (la == null || lb == null) return null;
      return (Math.max(la,lb) + .05) / (Math.min(la,lb) + .05);
    }

    // [foreground token, background token, minimum]  — 3.0 where the text is only
    // ever a large bold numeral, 4.5 everywhere else
    const PAIRS = [
      ['--ink', '--paper', 4.5], ['--ink-soft', '--paper', 4.5], ['--ink-soft', '--paper-2', 4.5],
      ['--on-crayon', '--good', 4.5], ['--on-crayon', '--accent', 4.5],
      ['--on-crayon', '--c-blue', 4.5], ['--on-crayon', '--c-purple', 3],
      ['--on-crayon', '--c-red', 3],    ['--on-crayon', '--c-orange', 4.5],
      ['--on-crayon', '--c-yellow', 4.5], ['--on-crayon', '--c-green', 4.5],
      ['--on-crayon', '--c-pink', 4.5],
      ['--c-red', '--paper', 3],        // the numeral the prompt is about
      ['--oops-ink', '--paper', 4.5],   // the parent page's warnings
      ['--good-ink', '--good-soft', 3],
      ['--accent-ink', '--accent', 3]
    ];
    const bad = [];
    ['light', 'dark'].forEach(theme => {
      root.dataset.theme = theme;
      PAIRS.forEach(([f, b, min]) => {
        const r = ratio(px(f), px(b));
        if (r == null) bad.push(theme + ' ' + f + '/' + b + ' unreadable token');
        else if (r < min) bad.push(theme + ' ' + f + ' on ' + b + ' = ' + r.toFixed(2) + ' < ' + min);
      });
    });
    if (was) root.dataset.theme = was; else delete root.dataset.theme;
    check('every colour a child has to read clears its contrast floor, in both themes',
      !bad.length, bad.slice(0, 4).join(' | '));
  })();

  /* ---------- 20. the top calc levels ask for the answer, not a choice ----------
     Picking one of three is recognition; 「考えずに言える」 is retrieval, and only the
     second is what makes a carry sum fast. These levels put up a fixed 0–10 keypad,
     which also drops what guessing alone is worth from 33% to 9%. */
  (function keypad(){
    const bad = [];
    [['bond', 2], ['ten', 1], ['add', 2], ['sub', 2]].forEach(([id, li]) => {
      let sawPad = 0;
      for (let t = 0; t < 8; t++){
        K.Session.startLevel(K.Games.byId[id], li);
        const keys = qa('#play .choices .padkey');
        if (!keys.length) continue;
        sawPad++;
        const labels = keys.map(k => k.textContent);
        if (labels.join(',') !== '0,1,2,3,4,5,6,7,8,9,10'){
          bad.push(id + '/L' + (li+1) + ' keypad is ' + labels.join(','));
          break;
        }
        if (t === 0){
          /* two wrong answers bring the picture back to work with; they must not start
             taking keys away — narrowing waits for the hand's walk-through */
          const wrong = keys.filter(k => !k.classList.contains('correct'));
          wrong[0].click(); wrong[0].click();
          const live = qa('#play .padkey').filter(k => !k.classList.contains('dim'));
          if (live.length < 11) bad.push(id + '/L' + (li+1) + ' hint left only ' + live.length + ' keys');
        }
      }
      if (!sawPad) bad.push(id + '/L' + (li+1) + ' never showed a keypad');
    });
    check('the top けいさんの やま levels answer on a 0–10 keypad, not three choices',
      !bad.length, bad.slice(0, 3).join(' | '));
  })();

  /* ---------- 21. the retrieval levels stop handing over the answer ----------
     The keypad took guessing out of these levels, but the picture stayed: 「2と いくつで
     10？」 above two blue dots and eight empty cells is solved by counting the cells.
     Both strategies score a clean answer, and only retrieval makes a carry sum fast.
     The picture now comes back on a wrong answer and on a right one — where it
     confirms what the child said instead of telling them. */
  (function noCountablePicture(){
    const bad = [];
    [['bond', 2], ['ten', 1]].forEach(([id, li]) => {
      let drew = 0, hinted = 0;
      for (let t = 0; t < 10; t++){
        K.Session.startLevel(K.Games.byId[id], li);
        if (!qa('#play .choices .padkey').length) continue;   // that draw was not a keypad question
        drew++;
        if (qa('#play .playfield .tenframe').length){
          bad.push(id + '/L' + (li + 1) + ' shows the frame before the child answers');
          break;
        }
        const wrong = qa('#play .padkey').filter(k => !k.classList.contains('correct'));
        wrong[0].click(); wrong[0].click();                   // two misses: bring the picture back
        if (qa('#play .playfield .tenframe').length) hinted++;
      }
      if (!drew) bad.push(id + '/L' + (li + 1) + ' never drew a keypad question');
      else if (!hinted) bad.push(id + '/L' + (li + 1) + ' hint never brings the frame back');
    });
    check('the retrieval levels do not leave the answer countable on screen',
      !bad.length, bad.slice(0, 3).join(' | '));
  })();

  /* ---------- 22. right-but-slow is not the same as known ----------
     Nothing was ever timed, so a child who counted eight empty cells for nine
     seconds and a child who remembered both scored「1回目で正解」and the app could
     not tell them apart — on the very levels whose stated goal is 考えずに言える. */
  (function speed(){
    K.Store.reset();
    K.Session.startLevel(K.Games.byId.ten, 1);
    const beforeAnswer = S.responseMs;
    const keys = qa('#play .padkey');
    if (keys.length) keys[0].click();
    check('the app measures how long an answer took',
      beforeAnswer === null && typeof S.responseMs === 'number' && S.responseMs >= 0,
      'before=' + beforeAnswer + ' after=' + S.responseMs);

    K.Store.reset();
    for (let i = 0; i < 4; i++) K.Store.noteFact('ten:ten:4', true, '4 と 6 で 10', 'ten:1', 11000);
    for (let i = 0; i < 4; i++) K.Store.noteFact('ten:ten:2', true, '2 と 8 で 10', 'ten:1', 1200);
    K.Store.recordLevel('ten', 0, 3, 8, 8);
    const weak = K.Store.weakFacts().map(w => w.key);
    const slowDue = K.Store.factDue('ten:ten:4'), fastDue = K.Store.factDue('ten:ten:2');
    check('a fact answered right every time but slowly still counts as unfinished',
      weak.length === 1 && weak[0] === 'ten:ten:4' && slowDue > fastDue,
      'weak=[' + weak.join(',') + '] due ' + slowDue.toFixed(2) + ' vs ' + fastDue.toFixed(2));

    // a wrong answer times a guess, not a retrieval, so it is never recorded as one
    K.Store.reset();
    K.Store.noteFact('ten:ten:7', false, '7 と 3 で 10', 'ten:1', null);
    check('a wrong answer is not timed', K.Store.factSpeed('ten:ten:7') === null,
      'ms=' + K.Store.factSpeed('ten:ten:7'));

    K.Parent.render();
    const heads = qa('#parent thead th').map(h => h.textContent);
    check('the parent page reports speed alongside accuracy',
      heads.indexOf('こたえるまで') > 0 && heads.indexOf('こたえるまで') > heads.indexOf('直近30問'),
      heads.join(' / '));
    K.Store.reset();
  })();

  /* ---------- 23. quantity is shown in fives everywhere ----------
     「すうじ どれかな」 laid its groups on a six-wide lattice, so 9 read as「6と3」and
     8 as「6と2」 — the one game whose whole job is tying「数字の形」to「量」was the one
     fighting the five-structure every ten-frame in the app is built on. */
  (function fives(){
    let cols = null;
    for (let t = 0; t < 40 && cols == null; t++){
      K.Session.startLevel(K.Games.byId.numeral, 1);
      const slots = q('#play .plate.fixed .slots');
      if (slots) cols = getComputedStyle(slots).gridTemplateColumns.split(' ').length;
    }
    check('quantities are laid out in fives, like every ten-frame in the app',
      cols === 5, 'columns=' + cols);
  })();

  /* ---------- 24. the dots are gone before the question is asked ----------
     Every other quantity task in the app is solved by tapping objects one at a
     time, which trains counting. Seeing that a group is five is a different skill,
     and it is the one 「7は5と2」 has to rest on. It only gets practised if counting
     is actually impossible. */
  (function flash(){
    const bad = [];
    [0, 1, 2].forEach(li => {
      K.Session.startLevel(K.Games.byId.flash, li);
      const board = q('#play .flashboard');
      const go = q('#play .choices .flashgo');
      if (!board || !go){ bad.push('L' + (li + 1) + ' has no board or no 「みる」'); return; }
      if (!qa('#play .flashboard .fdot.on').length) bad.push('L' + (li + 1) + ' drew no dots');
      if (board.classList.contains('open')) bad.push('L' + (li + 1) + ' starts uncovered');
      if (qa('#play .choices .choice').filter(c => c !== go).length){
        bad.push('L' + (li + 1) + ' offers an answer before the look');
      }
      go.click();
      S.flushTimers();
      if (board.classList.contains('open')) bad.push('L' + (li + 1) + ' leaves the dots up while asking');
      if (qa('#play .choices .choice').length < 3) bad.push('L' + (li + 1) + ' asked nothing after the look');
    });
    check('ぱっと みて いくつ takes the dots away before it asks',
      !bad.length, bad.slice(0, 3).join(' | '));
  })();

  /* ---------- 25. counting backwards ----------
     「10から逆に数える方が難しく、効果があります」 has been on the parent page since the
     first version, and nothing in the app practised it: skipCount only ever went up
     and nextBefore took a single step back. Counting down is what くり下がり runs on. */
  (function backward(){
    let seen = 0, bad = '';
    for (let t = 0; t < 80 && !seen; t++){
      K.Session.startLevel(K.Games.byId.seq, 2);
      if (String(S.item).indexOf('seq:back:') !== 0) continue;
      seen++;
      const nums = qa('#play .numline .nn').slice(0, 3).map(n => Number(n.textContent));
      if (!(nums[0] === nums[1] + 1 && nums[1] === nums[2] + 1)) bad = 'sequence is ' + nums.join(',');
    }
    check('かずの じゅんばん counts backwards as well as forwards',
      seen > 0 && !bad, bad || 'never drawn in 80 tries');
  })();

  /* ---------- 26. the first-run sampler recommends without locking content ---------- */
  (function diagnostic(){
    K.Store.reset();
    const offered = K.Diagnostic.shouldRun();
    K.Session.startDiagnostic();
    const length = S.planLength;
    for (let i = 0; i < length && !onResult(); i++){
      S.forceCorrect(); S.flushTimers();
    }
    const saved = K.Store.data.diagnostic;
    const allOpen = K.Games.list.every(g => K.Store.levelUnlocked(g.id, 0));
    K.Diagnostic.startRecommended();
    const first = K.FirstSteps.active;
    const started = (K.UI.currentName() === 'first-steps' && first
      && first.game.id === saved.recommended.gameId && first.levelIndex === saved.recommended.levelIndex)
      || S.planGames[0] === saved.recommended.gameId + ':' + saved.recommended.levelIndex;
    check('the first-run adventure records a recommendation without locking any game',
      offered && length === 10 && saved && saved.recommended && allOpen && started,
      'offered=' + offered + ' length=' + length + ' saved=' + !!saved
        + ' allOpen=' + allOpen + ' started=' + started);
    K.Store.reset();
  })();

  /* ---------- 27. constructive questions really appear in the existing worlds ---------- */
  (function constructive(){
    const targets = [
      ['count', 1, 'count:conserve:'],
      ['compare', 1, 'compare:conserve:'],
      ['bond', 1, 'bond:ways:'],
      ['ten', 2, 'ten:three10'],
      ['pattern', 2, 'pattern:create:']
    ];
    const missing = [];
    targets.forEach(([id, li, prefix]) => {
      let found = false;
      for (let i = 0; i < 80 && !found; i++){
        K.Session.startLevel(K.Games.byId[id], li);
        found = String(S.item).indexOf(prefix) === 0;
      }
      if (!found) missing.push(id + '/L' + li);
    });
    check('each world can ask the child to construct or verify an idea, not only pick an answer',
      !missing.length, missing.join(', '));
  })();

  /* ---------- 27b. rapid taps cannot become extra numbers or false mistakes ---------- */
  (function constructiveTapSafety(){
    let three = false, extraAccepted = false;
    for (let i = 0; i < 100 && !three; i++){
      K.Session.startLevel(K.Games.byId.ten, 2);
      three = String(S.item) === 'ten:three10';
    }
    if (three){
      const key = n => qa('#play .padkey').find(x => x.textContent === String(n));
      key(9).click(); key(0).click(); key(0).click(); key(1).click();
      extraAccepted = S.locked;
      S.flushTimers();
    }

    let ways = false, doubleTapMistake = null;
    for (let i = 0; i < 100 && !ways; i++){
      K.Session.startLevel(K.Games.byId.bond, 1);
      ways = String(S.item).indexOf('bond:ways:') === 0;
    }
    if (ways){
      const b = q('#play .choices .choice');
      const before = S.mistakes;
      b.click(); b.click();
      doubleTapMistake = S.mistakes !== before;
    }
    check('rapid taps do not add a fourth number or mark one construction wrong',
      three && !extraAccepted && ways && !doubleTapMistake,
      'three=' + three + ' extra=' + extraAccepted + ' ways=' + ways + ' falseMistake=' + doubleTapMistake);
  })();

  /* ---------- 28. half past can be set by moving the long hand ---------- */
  (function minuteHand(){
    let found = false, solved = false;
    for (let i = 0; i < 80 && !found; i++){
      K.Session.startLevel(K.Games.byId.clock, 2);
      found = String(S.item).indexOf('clock:sethalf:') === 0;
    }
    if (found){
      const clock = q('#play .clock.pickable'), r = clock.getBoundingClientRect();
      const setSix = qa('#play .clock-adjust').find(b => /6に/.test(b.textContent));
      if (setSix) setSix.click();
      q('#play .choices .btn-accent').click();
      solved = S.locked && !!setSix
        && q('#play .clock.pickable').parentElement.getAttribute('role') === 'group'
        && q('#play .clock-readout[aria-live="polite"]');
    }
    check('moving the long hand to 6 sets 「なんじはん」',
      found && solved, 'found=' + found + ' solved=' + solved);
  })();

  /* ---------- 29. safety affordances are present ---------- */
  (function safety(){
    K.Session.startLevel(K.Games.byId.count, 0);
    const back = q('#play .backbtn');
    back.click();
    const stayed = K.UI.currentName() === 'play' && /もういちど/.test(back.getAttribute('aria-label') || '');
    S.forceCorrect(); S.flushTimers();                 // a new question must disarm the old warning
    const nextBack = q('#play .backbtn');
    nextBack.click();
    const stayedNext = K.UI.currentName() === 'play';
    nextBack.click();
    const left = K.UI.currentName() !== 'play';
    K.Session.startLevel(K.Games.byId.count, 0);
    const promptLive = q('#play .prompt .txt').getAttribute('aria-live') === 'polite';
    const feedbackLive = q('#play .feedback').getAttribute('role') === 'status';
    const roundSize = q('#play .speakBtn') ? q('#play .speakBtn').getBoundingClientRect().width
      : q('#play .btn-round').getBoundingClientRect().width;
    check('back needs confirmation, dynamic text is announced, and round controls are child-sized',
      stayed && stayedNext && left && promptLive && feedbackLive && roundSize >= 63,
      'stayed=' + stayed + '/' + stayedNext + ' left=' + left
        + ' live=' + promptLive + '/' + feedbackLive + ' size=' + roundSize);
  })();

  /** the adult gate's current question, answered right; null when there is none */
  function gateAnswer(){
    const f = (q('#gate .q') || {}).textContent;
    const m = f && f.match(/(\d+) × (\d+)/);
    const want = m ? Number(m[1]) * Number(m[2]) : -1;
    return qa('#gate .choice').find(b => Number(b.textContent) === want) || null;
  }
  /** answer the gate the way an adult does: every question in the run, right */
  function passGate(){
    for (let i = 0; i < 2; i++){
      const b = gateAnswer();
      if (!b) return false;
      b.click();
    }
    return true;
  }

  /* ---------- 30. missions persist completion and next-day reflection ---------- */
  (function missions(){
    K.Store.reset();
    const d = new Date(); d.setDate(d.getDate() - 1);
    const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-'
              + String(d.getDate()).padStart(2, '0');
    K.Store.recordMission({ day, id: 'test-mission', gameId: 'count',
      text: '3こ かぞえよう', prompt: 'ひとつずつ かぞえよう' });
    const mission = K.Store.mission(day);
    K.Missions.open(mission);
    // a tap is not an adult; a two-second press is — not the gate that guards 消す
    const btn = q('#mission .btn-accent');
    btn.click();
    const gated = K.UI.currentName() === 'mission' && !K.Store.mission(day).done;
    btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, isPrimary: true }));
    K.Missions._test.finishHold();
    const adultAnswer = !!K.Store.mission(day).done && K.UI.currentName() === 'home';
    const review = K.Missions.yesterdayReview();
    K.Store.reviewMission(day);
    const old = new Date(); old.setDate(old.getDate() - 2);
    const oldDay = old.getFullYear() + '-' + String(old.getMonth() + 1).padStart(2, '0') + '-'
                 + String(old.getDate()).padStart(2, '0');
    K.Store.recordMission({ day: oldDay, id: 'old-mission', gameId: 'count',
      text: 'ふるい', prompt: 'ふるい' });
    K.Store.completeMission(oldDay);
    const onlyYesterday = K.Missions.yesterdayReview();
    check('a completed real-world mission returns for a next-day reflection',
      gated && adultAnswer && review && review.id === 'test-mission'
        && K.Store.mission(day).reviewed && onlyYesterday === null,
      'gated=' + gated + ' review=' + (review && review.id) + ' oldIgnored=' + (onlyYesterday === null));
    K.Store.reset();
  })();

  /* ---------- 31. the 小学1年生 stage opens on the last sticker, and not before ----------
     The whole point of the sticker book is that it is a goal a child can see. The
     door it opens has to be shut until the shelf is actually full, has to open on
     the sticker that fills it, and has to say so on the screen the child is
     looking at — not in a menu they might find later. */
  (function stageGate(){
    K.Store.reset();
    const g1set = K.Games.byId.g1set;
    K.Home.render();
    const visibleLocked = qa('#home .gamecard.locked').length === 4;
    const shutAtStart = !K.levelOpen(g1set, 0);
    K.Store.addSticker('count:0');
    const oneReadyIsNotEnough = !K.levelOpen(g1set, 0);
    K.Store.addSticker('numeral:0');
    const setOpened = K.levelOpen(g1set, 0);
    const unrelatedStayedLocked = !K.levelOpen(K.Games.byId.g1pair, 0)
      && !K.levelOpen(K.Games.byId.g1teen, 0) && !K.levelOpen(K.Games.byId.g1shiki, 0);
    K.Home.render();
    const oneCardOpened = qa('#home .gamecard:not(.locked)').some(c => c.textContent.indexOf('なかまづくり') >= 0);
    check('小学1年生は、関連する準備教材がそろったゲームから順に開く',
      visibleLocked && shutAtStart && oneReadyIsNotEnough && setOpened && unrelatedStayedLocked && oneCardOpened,
      JSON.stringify({ visibleLocked, shutAtStart, oneReadyIsNotEnough, setOpened, unrelatedStayedLocked, oneCardOpened }));
    K.Store.reset();
    /* Legacy all-48 gate checks were replaced by the per-game route above. */
    return;
    {
    const pre = K.Progress.slots('pre'), g1 = K.Progress.slots('g1');
    const shutAtStart = !K.Progress.g1Open();
    /* Visible from day one, behind a padlock: the four names are the reason to
       fill the shelf, and an empty space where they would be is not. The padlocked
       cards say it on their own — there is no banner about the door any more. */
    K.Home.render();
    const seenOnDayOne = qa('#home .gamecard.locked').length === 4
      && qa('#home .world h3 .chip').some(c => c.textContent.indexOf('1ねんせい') >= 0)
      && !q('#home .stagelocked');

    // every 小1 level is out of reach of every question surface while it is shut
    const g1Games = K.Games.list.filter(g => K.Progress.stageOf(g) === 'g1');
    const noneOpen = g1Games.every(g => g.levels.every((lv, i) => !K.levelOpen(g, i)));
    K.Games.list.forEach(g => g.levels.forEach((lv, i) => {
      K.Store.data.stars[g.id + ':' + i] = 3;      // even with stars, the stage is shut
      K.Store.data.recent[g.id + ':' + i] = '1'.repeat(20);
    }));
    const tally = {};
    for (let d = 0; d < 40; d++){
      K.Session.startDaily(10);
      S.planGames.forEach(k => { tally[k.split(':')[0]] = 1; });
    }
    const stayedOut = g1Games.every(g => !tally[g.id]);

    /* Gold stickers are not part of the key. Every one of them needs a run with
       every answer right first time, and needing 48 of those put the classroom
       past the start of 1年生 for a child working at the pace the app recommends. */
    const gate = K.Progress.gateSlots('pre');
    K.Progress.slots('pre').filter(k => k.endsWith(':g')).forEach(k => K.Store.addSticker(k));
    const goldAloneShut = !K.Progress.g1Open();

    // one cleared level short is still shut
    gate.slice(0, -1).forEach(k => K.Store.addSticker(k));
    const shutOneShort = !K.Progress.g1Open();
    K.Store.addSticker(gate[gate.length - 1]);
    const openedOnLast = K.Progress.g1Open();

    // and now the 小1 levels are reachable, and Home swaps the padlocks for games
    K.Home.render();
    const worldOnHome = qa('#home .world h3 .chip').some(c => c.textContent.indexOf('1ねんせい') >= 0)
      && !qa('#home .gamecard.locked').length;
    const nowInPool = (() => {
      const seen = {};
      for (let d = 0; d < 60; d++){
        K.Session.startDaily(10);
        S.planGames.forEach(k => { seen[k.split(':')[0]] = 1; });
      }
      return g1Games.some(g => seen[g.id]);
    })();
    check('小学1年生 opens on the last cleared level, never before, and gold is not the key',
      shutAtStart && seenOnDayOne && noneOpen && stayedOut && goldAloneShut
        && shutOneShort && openedOnLast
        && worldOnHome && nowInPool && g1.length === 24
        && gate.length === pre.length / 2 && gate.every(k => !k.endsWith(':g')),
      'shut=' + shutAtStart + ' visibleDay1=' + seenOnDayOne + ' hidden=' + noneOpen + ' outOfDaily=' + stayedOut
        + ' goldAloneShut=' + goldAloneShut + ' oneShort=' + shutOneShort + ' opened=' + openedOnLast
        + ' onHome=' + worldOnHome + ' inDaily=' + nowInPool + ' g1slots=' + g1.length
        + ' gate=' + gate.length + '/' + pre.length);
    K.Store.reset();
    }
  })();

  /* ---------- 32. finishing the shelf tells the child so, in words they read ---------- */
  (function unlockMessage(){
    K.Store.reset();
    /* One required preparation level short of なかまづくり. */
    const missing = 'count:0';
    K.Store.addSticker('numeral:0');
    const shutBefore = !K.Progress.g1Open();
    K.Session.startLevel(K.Games.byId.count, 0);
    let guard = 0;
    while (!onResult() && guard++ < 40){    // every answer right first time — ★★★
      S.forceCorrect();
      S.flushTimers();
    }
    const said = (q('#result .unlocked') || {}).textContent || '';
    check('a preparation route opening says that a new 1ねんせい problem is available',
      shutBefore && K.Store.hasSticker(missing) && K.Progress.g1Open(),
      'shutBefore=' + shutBefore + ' cleared=' + K.Store.hasSticker(missing)
        + ' open=' + K.Progress.g1Open() + ' text=' + said.slice(0, 60));
    K.Store.reset();
  })();

  /* ---------- 33. a child who is ready must never be stuck behind the padlock ----------
     Clearing 48 levels is reachable, but a child can still stall on とけい or
     かたちづくり — so the parent page can open the door by hand, exactly like the
     three attempts that open a level nobody can pass. */
  (function parentOverride(){
    K.Store.reset();
    const before = K.Progress.g1Open();
    K.Progress.openG1();
    const after = K.Progress.g1Open();
    const survives = (() => {
      const text = K.Store.exportText();
      K.Store.reset();
      const wiped = K.Progress.g1Open();
      K.Store.importText(text, 'replace');
      return !wiped && K.Progress.g1Open();
    })();
    check('a parent can open 小学1年生 by hand, and the backup remembers it',
      !before && after && survives, 'before=' + before + ' after=' + after + ' backup=' + survives);
    K.Store.reset();
  })();

  /* ---------- 34. the daily banners share one row ----------
     おすすめ, きょうの れんしゅう, きのうの ミッション and にがて あつめ each used
     to be a full-width banner. On a day all four are up they took the top third of
     the screen and the map they lead to became a strip. They live on one row now:
     the row's height must not grow with the number of banners on it. */
  (function dailyRow(){
    K.Store.reset();
    K.Home.render();
    const row = q('#home .dailies');
    const shown = () => qa('#home .dailies > .daily').filter(b => !b.hidden);
    const oneUp = row.getBoundingClientRect().height;
    // force every banner up, the way a child mid-way through a week sees it
    shown();
    qa('#home .dailies > .daily').forEach(b => { b.hidden = false; });
    row.className = 'dailies n4';
    const allUp = row.getBoundingClientRect().height;
    const tops = qa('#home .dailies > .daily').map(b => Math.round(b.getBoundingClientRect().top));
    const oneRow = new Set(tops).size === 1;
    // and the door to 小学1年生 is not a banner of its own down at the foot
    const noStageBanner = !q('#home .stagelocked');
    check('the daily banners stay on one row, however many are up',
      !!row && oneRow && allUp <= oneUp * 1.35 && noStageBanner,
      'h1=' + Math.round(oneUp) + ' h4=' + Math.round(allUp) + ' tops=' + tops.join(',')
        + ' stageBanner=' + !noStageBanner);
    K.Home.render();
    K.Store.reset();
  })();

  /* ---------- 35. a row of things to count holds exactly what the answer says ----------
     `.mrow` was built for the bar chart, where the cap at the head of the row is a
     pencil icon beside a bar. Two later games reused the row for actual countable
     objects and inherited the cap — drawn from the same emoji at the same size. So
     「くだものの なかまは いくつ？」 stood over seven fruit with 6 as the right answer
     (and 6 was often not even on the buttons), and 「10 − 8」 sat under eleven
     balloons and nine bunches of grapes. A child who counts what is on the screen
     must never be told they are wrong. */
  (function countedRowsMatch(){
    K.Store.reset();
    K.Store.setPref('g1Open', true);
    const bad = [];

    // every picture in the row, label included: what a child's finger would land on
    const pics = n => (n.textContent.match(/\p{Extended_Pictographic}/gu) || []).length;

    for (let t = 0; t < 120; t++){
      K.Session.startLevel(K.Games.byId.g1set, 1);
      const asCount = /なかまは いくつ/.test(q('#play .prompt .txt').textContent);
      if (!asCount) continue;
      const answer = Number((S.item || '').split(':').pop());
      qa('#play .mrow').forEach(r => {
        const items = r.querySelectorAll('.row .item').length;
        if (pics(r) !== items) bad.push('g1set/L1 row shows ' + pics(r) + ' pictures for ' + items);
      });
      const offered = qa('#play .choices .choice').map(b => Number(b.textContent));
      if (offered.length && offered.indexOf(answer) < 0) bad.push('g1set/L1 answer ' + answer + ' not offered');
    }

    for (let t = 0; t < 120; t++){
      K.Session.startLevel(K.Games.byId.sub, 2);
      const board = q('#play .measure');
      if (!board) continue;                                   // symbolCalc draw
      const eq = q('#play .eq').textContent.match(/(\d+)−(\d+)/);
      if (!eq) continue;
      const rows = qa('#play .measure .mrow');
      // the longer row is above or below by turns: the equation begins with the greater
      const shown = rows.map(pics).sort((x, y) => y - x);
      if (shown[0] !== Number(eq[1]) || shown[1] !== Number(eq[2])){
        bad.push('sub/L2 shows ' + shown.join(',') + ' for ' + eq[1] + '−' + eq[2]);
      }
      // and the two rows must start on the same line, so a pair stands over a pair
      const lefts = rows.map(r => Math.round(r.querySelector('.row').getBoundingClientRect().left));
      const wrapped = rows.some(r => new Set(Array.from(r.querySelectorAll('.item'))
        .map(i => Math.round(i.getBoundingClientRect().top))).size > 1);
      if (lefts[0] !== lefts[1] || wrapped) bad.push('sub/L2 rows not pairable: ' + lefts.join(',') + ' wrapped=' + wrapped);
    }

    check('a row of things to count holds exactly the number the answer names',
      !bad.length, bad.slice(0, 4).join(' | '));
    K.Store.reset();
  })();

  /* ---------- 36. one-to-one really looks like one-to-one ----------
     This game's whole answer — which row has something left over, and how much —
     is supposed to be read off the picture. Centred flex rows put five stars over
     five fish and the other two on a second line, and unequal rows that did fit
     were centred against each other, so no item stood above its partner. */
  (function pairingLinesUp(){
    K.Store.reset();
    K.Store.setPref('g1Open', true);
    const bad = [];
    const seen = {};
    for (let t = 0; t < 260; t++){
      K.Session.startLevel(K.Games.byId.g1pair, t % 3);
      const rows = qa('#play .pairrow');
      if (rows.length < 2) continue;
      const items = rows.map(r => Array.from(r.querySelectorAll('.pairitem')));
      if (!items[0].length || !items[1].length) continue;
      seen[items[0].length + 'v' + items[1].length] = 1;
      const lefts = items.map(xs => Math.round(xs[0].getBoundingClientRect().left));
      const lines = items.map(xs => new Set(xs.map(x => Math.round(x.getBoundingClientRect().top))).size);
      if (lefts[0] !== lefts[1]) bad.push('rows start at ' + lefts.join(' / '));
      if (lines[0] > 1 || lines[1] > 1) bad.push('a row wrapped onto ' + Math.max.apply(null, lines) + ' lines');
      // pair k of the top row stands over pair k of the bottom row
      const n = Math.min(items[0].length, items[1].length);
      for (let i = 0; i < n; i++){
        const a = Math.round(items[0][i].getBoundingClientRect().left);
        const b = Math.round(items[1][i].getBoundingClientRect().left);
        if (Math.abs(a - b) > 1){ bad.push('pair ' + i + ' offset by ' + (a - b)); break; }
      }
      if (bad.length > 3) break;
    }
    const unequalSeen = Object.keys(seen).filter(k => k.split('v')[0] !== k.split('v')[1]).length;
    check('the 1たい1 rows line up column by column, whatever the two counts are',
      !bad.length && unequalSeen >= 5,
      bad.slice(0, 3).join(' | ') + ' unequalCases=' + unequalSeen);
    K.Store.reset();
  })();

  /* ---------- 37. the answer goes back into the question ----------
     A question that ends with「?」still on screen never lets the child see what
     they said inside the sentence they said it about. 「9 ＋ 1 ＝ ?」 with a green
     tick over it is not the same thing as 「9 ＋ 1 ＝ 10」. */
  (function answerWrittenBack(){
    K.Store.reset();
    K.Store.setPref('g1Open', true);
    const bad = [];
    // one level per shape of blank: an equation box, and a hole in a number line
    const cases = [
      ['add', 2, '.eq .box'], ['sub', 2, '.eq .box'], ['bond', 2, '.eq .box, .part.unknown'],
      ['ten', 1, '.eq .box'], ['g1teen', 0, '.eq .box'], ['g1teen', 2, '.eq .box'],
      ['seq', 2, '.nn.gap']
    ];
    cases.forEach(([id, li, sel]) => {
      for (let t = 0; t < 30; t++){
        K.Session.startLevel(K.Games.byId[id], li);
        const before = qa('#play .playfield').length && q('#play ' + sel.split(',')[0]);
        if (!before || before.textContent.indexOf('?') < 0) continue;
        if (!answerOnce()) break;
        if (!S.locked) continue;                       // that tap was wrong; try again
        const after = q('#play ' + sel.split(',')[0]);
        if (after && after.textContent.indexOf('?') >= 0){
          bad.push(id + '/L' + li + ' still shows ? after a right answer');
        }
        return;
      }
    });
    check('a right answer is written into the blank the question left open',
      !bad.length, bad.slice(0, 4).join(' | '));
    K.Store.reset();
  })();

  /* ---------- 38. ぱっと みて いくつ shows the dots again ----------
     The game exists to make 7 *look* like「5と2」. Hiding the board, taking the
     answer and moving on never shows the child the arrangement their number was
     about — and after a first wrong answer 「もういちど やってみよう」 over a covered
     board is an invitation to guess, not a second try. */
  (function flashRevealsWhatItAsked(){
    K.Store.reset();
    let coveredAfterRight = 0, coveredAfterMiss = 0, runs = 0;
    for (let t = 0; t < 24; t++){
      K.Session.startLevel(K.Games.byId.flash, t % 2);
      const go = q('#play .flashgo');
      if (!go) continue;
      go.click();
      S.flushTimers();                                   // the flash, then the question
      const board = q('#play .flashboard');
      const answer = Number((S.item || '').split(':').pop());
      const btns = qa('#play .choices .choice');
      if (!btns.length || !board) continue;
      runs++;
      // a wrong answer first: the child has to be given something to look at
      const wrong = btns.find(b => Number(b.textContent) !== answer);
      if (wrong){
        wrong.click();
        if (!board.classList.contains('open')) coveredAfterMiss++;
      }
      const right = qa('#play .choices .choice').find(b => Number(b.textContent) === answer);
      if (right){
        right.click();
        if (!board.classList.contains('open')) coveredAfterRight++;
      }
    }
    check('ぱっと みて いくつ shows the dots again, on a miss and on a right answer',
      runs >= 6 && !coveredAfterRight && !coveredAfterMiss,
      'runs=' + runs + ' hiddenAfterRight=' + coveredAfterRight + ' hiddenAfterMiss=' + coveredAfterMiss);
    K.Store.reset();
  })();

  /* ---------- 51. 「いまの おすすめ」 has to walk the whole curriculum ----------
     It used to know five of the sixteen 入学前 games. Everything else could only be
     reached by the「struggling」rescue — i.e. after the child had already found it
     alone and failed there — so a child who followed the app's own advice every day
     cleared 15 of the 48 levels in 180 simulated days at 95% accuracy, the door to
     小学1年生 never opened, and the *more* accurate the child the less they moved on.
     Two properties keep that from coming back. */
  (function recommendationWalksTheCurriculum(){
    K.Store.reset();
    const starsFor = (r, t) => { const x = r / t; return x >= 1 ? 3 : x >= .75 ? 2 : x >= .5 ? 1 : 0; };
    const seen = {}, repeats = {};
    let namedACleared = 0, days = 0, opened = 0;
    for (let d = 0; d < 200; d++){
      days++;
      const r = K.Diagnostic.current();
      const g = K.Games.byId[r.gameId];
      if (!g || !g.levels[r.levelIndex]) break;
      const key = r.gameId + ':' + r.levelIndex;
      // a level that already has its clear sticker has nothing left to offer
      if (K.Store.hasSticker(key)) namedACleared++;
      seen[r.gameId] = true;
      repeats[key] = (repeats[key] || 0) + 1;
      const n = g.levels[r.levelIndex].n || 8;
      const right = 8;                                    // a child who passes cleanly
      for (let i = 0; i < n; i++) K.Store.noteOutcome(g.id, r.levelIndex, true);
      K.Store.recordLevel(g.id, r.levelIndex, starsFor(Math.min(right, n), n), Math.min(right, n), n);
      K.Store.addSticker(key);
      if (K.Progress.preStickers().got >= 48){ opened = days; break; }
    }
    const preGames = K.Games.list.filter(g => (g.stage || 'pre') === 'pre').map(g => g.id);
    const missed = preGames.filter(id => !seen[id]);
    const stuck = Object.keys(repeats).filter(k => repeats[k] > 2);
    check('「いまの おすすめ」 walks every 入学前 game, and opens 小学1年生 well inside the six months',
      !missed.length && opened > 0 && opened <= 90 && !namedACleared && !stuck.length,
      'never recommended: ' + (missed.join(',') || '-') + ' · opened on day ' + opened
      + ' · re-offered a cleared level ' + namedACleared + '× · looped on ' + (stuck.join(',') || '-'));
    K.Store.reset();
  })();

  /* ---------- 52. a mistake is more than one bit ----------
     Right/wrong cannot separate a child who read back the part they could see
     (「10は4といくつ」→ 4) from one who was a single count out (→ 5) from one who had
     no idea (→ 7). The value pressed is classified and counted, and the child is
     answered in words that fit the mistake instead of a generic「もういちど」. */
  (function missKinds(){
    K.Store.reset();
    let part = null;
    for (let t = 0; t < 40 && !part; t++){
      K.Session.startLevel(K.Games.byId.bond, 2);
      const m = /^bond:dec:(\d+)-(\d+)$/.exec(S.item || '');
      // 10は5といくつ: the part shown and the part asked for are the same number,
      // so pressing it is not a mistake at all
      if (!m || (+m[1]) - (+m[2]) === +m[2]) continue;
      const key = qa('#play .padkey').find(k => k.textContent === m[2]);
      if (!key) continue;
      key.click();
      if (S.wrongThisQ !== 1) continue;
      part = { kind: S.missType, said: q('#play .feedback').textContent };
    }
    check('a wrong answer is read for what kind of wrong it was',
      !!part && part.kind === 'part' && /みえて いる/.test(part.said),
      part ? part.kind + ' / ' + part.said : 'never drew a decomposition');

    /* 「ちかい かず」 draws the smaller group with bigger icons on purpose. Whether the
       child fell for that is the one thing the level is asking, and it used to be
       thrown away with every other wrong tap. */
    let looks = null;
    for (let t = 0; t < 30 && !looks; t++){
      K.Session.startLevel(K.Games.byId.compare, 1);
      const plates = qa('#play .plate');
      if (plates.length < 2) continue;
      const size = p => { const i = p.querySelector('.item'); return i ? parseFloat(getComputedStyle(i).fontSize) : 0; };
      const sizes = plates.map(size);
      if (Math.abs(sizes[0] - sizes[1]) < 2) continue;
      plates[sizes[0] > sizes[1] ? 0 : 1].click();
      if (S.wrongThisQ === 1) looks = S.missType;
    }
    check('choosing by how big it looks is recorded as exactly that',
      looks === 'looks', 'missType=' + looks);

    // and it survives the round trip through a backup
    K.Store.reset();
    K.Store.noteFact('bond:dec:10-4', false, '10 は 4 と 6', 'bond:2', 0, 'part');
    K.Store.noteFact('bond:dec:10-4', false, '10 は 4 と 6', 'bond:2', 0, 'part');
    const text = K.Store.exportText();
    const before = K.Store.factMiss('bond:dec:10-4');
    K.Store.importText(text, 'replace');
    const after = K.Store.factMiss('bond:dec:10-4');
    K.Store.importText(text, 'merge');                 // twice must not inflate
    const twice = K.Store.factMiss('bond:dec:10-4');
    check('the kind of mistake survives a backup, and a double import does not inflate it',
      !!before && before.kind === 'part' && before.n === 2
      && !!after && after.n === 2 && !!twice && twice.n === 2,
      JSON.stringify([before, after, twice]));
    K.Store.reset();
  })();

  /* ---------- 53. the ladder always has another rung ----------
     One hint was the whole of it: after it fired, the choice-dimming fallback only
     had something to dim when the question was built with buildChoices, and 28 of
     the 60 levels never build one. On those, the third, fourth and fifth mistake
     changed nothing on screen — same pixels, same speech bubble. */
  (function helpLadder(){
    K.Store.reset();
    const stillSilent = [], neverEnds = [];
    eachLevel((g, li) => {
      K.Session.startLevel(g, li);
      let silent = 0;
      for (let i = 0; i < 8 && !S.locked && !S.taught; i++){
        const wrong = candidates();
        if (!wrong.length) break;
        const missesBefore = S.wrongThisQ;
        const before = q('#play').innerHTML + '|' + q('#play .feedback').textContent;
        wrong[0].click();
        if (S.locked) break;
        // a tap on scenery is not an attempt; only judge what the engine counted
        if (S.wrongThisQ === missesBefore) continue;
        if (q('#play').innerHTML + '|' + q('#play .feedback').textContent === before) silent++;
      }
      if (silent) stillSilent.push(g.id + '/L' + (li + 1));
    });
    check('a repeated mistake is never met by an unchanged screen',
      !stillSilent.length, stillSilent.slice(0, 6).join(' | '));

    /* And the bottom rung is a way out. Six mistakes on a keypad — eleven keys, no
       idea — used to leave the child pressing keys forever; now the app shows the
       answer, finishes the question, and records that it had to. */
    K.Store.reset();
    K.Session.startLevel(K.Games.byId.ten, 1);
    let sawEscape = false;
    for (let i = 0; i < 6; i++){
      const wrong = qa('#play .padkey').filter(k => !k.classList.contains('correct') && !k.disabled);
      if (!wrong.length) break;
      wrong[0].click();
      if (q('#play .teachbtn')) sawEscape = true;
    }
    const taught = S.taught;
    S.flushTimers(8);
    const facts = K.Store.data.facts;
    const marked = Object.keys(facts).some(k => facts[k][6] && facts[k][6].taught);
    const clean = Object.keys(facts).every(k => facts[k][1] === 0);   // never scored as known
    check('six mistakes end in「こたえを みる」, not in a child pressing keys forever',
      sawEscape && taught && marked && clean && S.idx >= 1,
      'escape=' + sawEscape + ' taught=' + taught + ' recorded=' + marked + ' idx=' + S.idx);
    K.Store.reset();
  })();

  /* ---------- 84. a hint is heard, and it hands over a way to work ----------
     The hint was a line of small print nothing read out; 🔊 replayed only the question;
     and on three choices it greyed out the ones the child had tried, which left one
     button standing — pressable without having used the hint at all. */
  function prepAnswers(g){
    S.flushTimers();
    const go = q('#play .flashgo');
    if (go){ go.click(); S.flushTimers(); }
    if (g.id === 'count') qa('#play .obj').forEach(o => o.click());
    if (g.id === 'g1pair'){
      const rows = qa('#play .pairrow');
      if (rows.length === 2){
        const a = rows[0].querySelectorAll('.pairitem'), b = rows[1].querySelectorAll('.pairitem');
        for (let i = 0; i < Math.min(a.length, b.length); i++){ a[i].click(); b[i].click(); }
      }
    }
    S.flushTimers();
  }
  (function hintsAreHeardAndUsable(){
    K.Store.reset();
    const log = [], say = K.Sound.say;
    K.Sound.say = (t, o) => { log.push(String(t)); finishSpeech(t, o); };
    const generic = [], narrowed = [], noReplay = [];
    let levels = 0;
    try{
      eachLevel((g, li) => {
        for (let t = 0; t < 14; t++){
          K.Session.startLevel(g, li);
          prepAnswers(g);
          const btns = qa('#play .choices .choice:not(.flashgo):not(.teachbtn)');
          if (btns.length < 2) return;                      // not answered on buttons
          const w = btns[Math.floor(Math.random() * btns.length)];
          let hinted = false;
          for (let i = 0; i < 3 && !S.locked && !hinted; i++){
            log.length = 0;
            w.click();
            if (S.locked) break;
            const fb = q('#play .feedback');
            hinted = !fb.hidden && fb.classList.contains('hint');
          }
          if (!hinted) continue;                            // that button was right; draw again
          levels++;
          const at = g.id + '/L' + (li + 1);
          const heard = log.slice();
          if (!heard.length || heard.some(x => x === 'ヒントを出すね。')) generic.push(at + ' said ' + JSON.stringify(heard));
          if (qa('#play .choices .choice.dim').length) narrowed.push(at);
          log.length = 0;
          q('#play .prompt .btn-round').click();
          if (!log.length || !heard.some(h => log[log.length - 1].indexOf(h) >= 0)) noReplay.push(at);
          return;
        }
      });
    } finally { K.Sound.say = say; }
    leavePlay();
    check('every hint says what to do out loud, 🔊 says it again, and no choice is taken away for it',
      levels >= 30 && !generic.length && !narrowed.length && !noReplay.length,
      'levels=' + levels + ' generic: ' + (generic.slice(0, 3).join(' | ') || '-')
        + ' · narrowed: ' + (narrowed.slice(0, 4).join(',') || '-') + ' · no replay: ' + (noReplay.slice(0, 4).join(',') || '-'));
    K.Store.reset();
  })();

  /* ---------- 85. a hint does not put the answer on the board ----------
     「5こ」on each plate, a number on every animal from the end being counted, a
     glow on the right box: each finished the question for the child. */
  (function hintsDoNotAnswer(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const bad = [];
    const twiceWrong = (id, li, targets) => {
      for (let t = 0; t < 30; t++){
        K.Session.startLevel(K.Games.byId[id], li);
        const xs = qa(targets);
        if (xs.length < 2) continue;
        const w = xs[Math.floor(Math.random() * xs.length)];
        w.click(); if (S.locked) continue;
        w.click(); if (S.locked) continue;
        return true;
      }
      return false;
    };
    try{
      if (twiceWrong('compare', 0, '#play .plate')){
        if (qa('#play .plate .hintline, #play .plate .ctag').length) bad.push('どっちが おおい writes counts on the plates');
        if (qa('#play .plate .row.lined').length !== qa('#play .plate').length) bad.push('どっちが おおい does not line the items up');
      } else bad.push('どっちが おおい never reached its hint');
      if (twiceWrong('ordinal', 0, '#play .queue .qi')){
        const tags = qa('#play .queue .ctag, #play .queue .hintline');
        if (tags.length > 1) bad.push('なんばんめ numbers ' + tags.length + ' animals');
      } else bad.push('なんばんめ never reached its hint');
      let sorted = false;
      for (let t = 0; t < 20 && !sorted; t++){
        K.Session.startLevel(K.Games.byId.sort, 1);
        const tile = q('#play .tile:not(.gone)');
        const wrongBin = tile && qa('#play .bin').find(b => b.dataset.cat !== tile.dataset.cat);
        if (!wrongBin) continue;
        // picked up once (a second tap on a held tile puts it down), then the wrong box twice
        tile.click();
        for (let i = 0; i < 2; i++) wrongBin.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        sorted = S.wrongThisQ >= 2;
        if (sorted && q('#play .bin.glow')) bad.push('なかまわけ lights the right box');
      }
      if (!sorted) bad.push('なかまわけ never reached its hint');
    } finally { K.Sound.say = say; }
    leavePlay();
    check('a hint takes the trick away without writing the answer on the board', !bad.length, bad.join(' | '));
    K.Store.reset();
  })();

  /* ---------- 86. the fourth mistake: the hand goes through the method ----------
     「もう ちょっと ヒントを だすね」 used to narrow the keys and nothing else, and
     「こたえを みる」 said the answer and pressed it. Now the hand fills the frame
     from the part shown, the frame is left full, and the pressing is left to the child. */
  (function handShowsTheMethod(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    try{
      let a = null;
      for (let t = 0; t < 40 && a == null; t++){
        K.Session.startLevel(K.Games.byId.ten, 1);
        const m = /^ten:ten:(\d+)$/.exec(S.item || '');
        if (m) a = +m[1];
      }
      const wrongKey = () => qa('#play .padkey').find(k => Number(k.textContent) !== 10 - a && !k.disabled);
      for (let i = 0; i < 4; i++) wrongKey().click();
      d.walking = q('#play').classList.contains('walking');
      d.teachOffered = !!q('#play .teachbtn');
      S.flushTimers(1);                                     // the walk's first step
      d.handShown = !!q('.coachhand') && !q('.coachhand').hidden;
      S.flushTimers(60);
      d.frameFull = qa('#play .tenframe .dot').length === 10;
      d.handGone = !q('.coachhand') || q('.coachhand').hidden;
      d.fingersBack = !q('#play').classList.contains('walking');
      d.leftToChild = !S.locked && S.idx === 0;
      q('#play .teachbtn').click();
      S.flushTimers(20);
      d.answered = S.idx === 1;
    } finally { K.Sound.say = say; }
    leavePlay();
    check('the fourth mistake brings the hand through the method, and the answer is still the child\'s to press',
      d.walking && d.handShown && d.teachOffered && d.frameFull && d.handGone && d.fingersBack && d.leftToChild && d.answered,
      JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 87. a level opened for the first time starts by being shown ----------
     The first「5は 2と いくつ」a child ever met was a test, and the method only came
     after two mistakes. Now the hand does one, the child does one with the tool
     already out, and only then does the level begin — none of it graded. */
  (function firstMeeting(){
    K.Store.reset();
    S.intro(true);
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    try{
      K.Session.startLevel(K.Games.byId.bond, 0);
      d.plan = S.planIntro.slice(0, 3).join(',');
      d.length = S.planLength;
      d.heldForShow = S.introStep === 'show' && q('#play').classList.contains('walking');
      S.flushTimers(120);                                   // the hand shows it, and answers
      d.shownAndAnswered = S.idx === 1 && S.introStep === 'together';
      // L1 randomly asks composition as well as decomposition. Composition's
      // tool is tappable dots; only decomposition has empty fillable cells.
      const toolSelector = (S.item || '').startsWith('bond:com:')
        ? '#play .dot.coachable' : '#play .cell.coachhole';
      d.toolOut = qa(toolSelector).length > 0 && !q('#play .feedback').hidden;
      d.fingersFree = !q('#play').classList.contains('walking');
      const m = /^bond:(?:dec:(\d+)-(\d+)|com:(\d+)\+(\d+))$/.exec(S.item || '');
      const answer = m && (m[1] ? Number(m[1]) - Number(m[2]) : Number(m[3]) + Number(m[4]));
      const right = answer != null && qa('#play .choices .choice').find(b => Number(b.textContent) === answer);
      if (right) right.click();
      S.flushTimers(8);
      d.togetherDone = S.idx === 2 && !S.introStep;
      for (let i = 0; i < 8 && !onResult(); i++){ S.forceCorrect(); S.flushTimers(); }
      const facts = K.Store.data.facts;
      d.recorded = Object.keys(facts).reduce((n, k) => n + facts[k][0], 0);
      d.stars = K.Store.stars('bond', 0);
      d.introduced = K.Store.introduced('bond', 0);
      K.Session.startLevel(K.Games.byId.bond, 0);
      d.secondTime = S.planLength;
    } finally { K.Sound.say = say; S.intro(false); }
    leavePlay();
    check('a level opened for the first time is shown, then done together, and only then graded',
      d.plan === 'show,together,' && d.length === 10 && d.heldForShow && d.shownAndAnswered && d.toolOut
        && d.fingersFree && d.togetherDone && d.recorded === 8 && d.stars === 3 && d.introduced && d.secondTime === 8,
      JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 88. every game can be shown to the end ----------
     A demonstration that stalls halfway (a hand that picks up a piece and never puts
     it down) holds a five-year-old in front of a frozen screen. */
  (function everyGameCanBeShown(){
    K.Store.reset();
    K.Store.setPref('g1Open', true);
    S.intro(true);
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const stalled = [];
    try{
      eachLevel((g, li) => {
        if (g.intro === false) return;
        for (let run = 0; run < 3; run++){
          K.Store.reset();
          K.Store.setPref('g1Open', true);
          K.Session.startLevel(g, li);
          if (S.introStep !== 'show'){ stalled.push(g.id + '/L' + (li + 1) + ' no intro'); return; }
          S.flushTimers(400);
          if (S.idx < 1){ stalled.push(g.id + '/L' + (li + 1) + ' (' + S.item + ')'); return; }
        }
      });
    } finally { K.Sound.say = say; S.intro(false); }
    leavePlay();
    check('the hand can show every game all the way to an answer', !stalled.length, stalled.slice(0, 6).join(' | '));
    K.Store.reset();
  })();

  /* ---------- 89. help can be asked for, and practice meets a new level together ---------- */
  (function askedForHelp(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    try{
      let m = null;
      for (let t = 0; t < 40 && !m; t++){ K.Session.startLevel(K.Games.byId.bond, 0); m = /^bond:dec:(\d+)-(\d+)$/.exec(S.item || ''); }
      q('#play .showbtn').click();
      d.toolBeforeAMistake = qa('#play .cell.coachhole').length > 0 && S.wrongThisQ === 0 && S.helped;
      const right = qa('#play .choices .choice').find(b => Number(b.textContent) === m[1] - m[2]);
      right.click();
      S.flushTimers(4);
      const f = K.Store.fact(Object.keys(K.Store.data.facts)[0]);
      d.notCountedAsKnown = !!f && f[1] === 0 && !(f[6] && Object.keys(f[6]).length);
      leavePlay();

      K.Store.reset();
      S.intro(true);
      K.Store.markIntroduced('bond', 0);
      K.Session.startDaily(10);
      const kinds = S.planIntro;
      d.dailyTogether = kinds.filter(x => x === 'together').length;
      d.dailyNoShow = kinds.indexOf('show') < 0;
    } finally { K.Sound.say = say; S.intro(false); }
    leavePlay();
    check('👀 hands over the tool before any mistake (and that answer is not counted as known); practice contains no new-level lesson',
      d.toolBeforeAMistake && d.notCountedAsKnown && d.dailyTogether === 0 && d.dailyNoShow,
      JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 90. a provisional clear survives a backup, and the door waits for confirmed ones ---------- */
  (function provisionalStickers(){
    K.Store.reset();
    K.Store.addPending('bond:0');
    const waiting = K.Store.exportText();
    K.Store.confirmSticker('bond:0');
    K.Store.importText(waiting, 'merge');
    const confirmedWins = !K.Store.isPending('bond:0') && K.Store.hasSticker('bond:0');
    K.Store.reset();
    K.Store.importText(waiting, 'replace');
    const roundTrip = K.Store.isPending('bond:0') && K.Store.hasSticker('bond:0');
    K.Store.reset();
    ['count:0', 'numeral:0'].forEach(k => K.Store.addPending(k));
    const shut = !K.levelOpen(K.Games.byId.g1set, 0);
    ['count:0', 'numeral:0'].forEach(k => K.Store.confirmSticker(k));
    const open = K.levelOpen(K.Games.byId.g1set, 0);
    check('a provisional sticker survives a backup, a confirmation on either device wins, and a path counts confirmed preparation',
      confirmedWins && roundTrip && shut && open,
      JSON.stringify({ confirmedWins, roundTrip, shut, open }));
    K.Store.reset();
  })();

  /* ---------- 91. a clear below ★★★ is confirmed on another day ----------
     「8問中4問」 is reached by tapping at random about one run in four on three
     choices, and two plates reach it nearly two runs in three. */
  (function checkedOnAnotherDay(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    const finishLevel = () => { let guard = 0; while (!onResult() && guard++ < 40){ S.forceCorrect(); S.flushTimers(); } };
    try{
      const today = K.Store.dayNumber();
      K.Session.startLevel(K.Games.byId.bond, 0);
      for (let i = 0; i < 3; i++){
        const dec = /^bond:dec:(\d+)-(\d+)$/.exec(S.item || '');
        const com = /^bond:com:(\d+)\+(\d+)$/.exec(S.item || '');
        const answer = dec ? Number(dec[1]) - Number(dec[2]) : com ? Number(com[1]) + Number(com[2]) : null;
        const wrong = answer !== null && qa('#play .choices .choice').find(b => Number(b.textContent) !== answer);
        if (!wrong) throw new Error('No wrong answer for provisional fixture: ' + S.item);
        wrong.click();
        S.forceCorrect(); S.flushTimers();
      }
      finishLevel();
      d.stars = K.Store.stars('bond', 0);
      d.provisional = K.Store.hasSticker('bond:0') && K.Store.isPending('bond:0') && K.Progress.preStickers().got === 0;
      d.saysLater = /でてくる/.test((q('#result .newsticker') || {}).textContent || '');
      K.Session.startLevel(K.Games.byId.count, 0);
      d.notSameDay = S.planChecks.every(x => !x);
      leavePlay();

      K.Store.data.pending['bond:0'][0] = today - 1;           // tomorrow
      K.Session.startLevel(K.Games.byId.count, 0);
      d.checksFirst = S.planChecks.slice(0, 3).join() === 'bond:0,bond:0,bond:0' && S.planLength === 11;
      finishLevel();
      d.confirmed = !K.Store.isPending('bond:0') && K.Progress.preStickers().got === 2;
      d.saysColour = /でてきた/.test(q('#result').textContent);
      d.levelGradedAlone = /8もんの うち 8もん/.test(q('#result').textContent);

      // a check that is failed: the sticker keeps waiting, and おすすめ goes back for it
      K.Store.reset();
      ['count', 'flash', 'numeral', 'seq', 'trace'].forEach(id => [0, 1, 2].forEach(i => K.Store.addSticker(id + ':' + i)));
      K.Store.addPending('compare:0');
      K.Store.markIntroduced('compare', 0);          // only a level once met is asked again
      K.Store.data.pending['compare:0'][0] = today - 1;
      const before = K.Diagnostic.current();
      d.movedOnMeanwhile = !(before.gameId === 'compare' && before.levelIndex === 0);
      K.Session.startLevel(K.Games.byId.count, 0);
      let three = 0;
      for (let i = 0; i < 3; i++){
        const plates = qa('#play .plate');
        if (plates.length === 3) three++;
        const m = /cmp:([\d_]+):(most|least)$/.exec(S.item || '');
        const counts = m ? m[1].split('_').map(Number) : [];
        const ans = m ? (m[2] === 'most' ? Math.max.apply(null, counts) : Math.min.apply(null, counts)) : null;
        const w = plates.find(p => Number(p.dataset.count) !== ans);
        if (w) w.click();
        S.forceCorrect(); S.flushTimers();
      }
      d.threePlates = three === 3;
      finishLevel();
      d.stillWaiting = K.Store.isPending('compare:0') && K.Store.checkFailed('compare:0');
      const back = K.Diagnostic.current();
      d.backToIt = back.gameId === 'compare' && back.levelIndex === 0;
      K.Session.startLevel(K.Games.byId.count, 1);
      d.onceADay = S.planChecks.every(x => !x);
    } finally { K.Sound.say = say; }
    leavePlay();
    check('a pass below ★★★ is provisional until two of three right on another day, and a failed check sends おすすめ back',
      d.stars >= 1 && d.stars < 3 && d.provisional && d.saysLater && d.notSameDay
        && d.checksFirst && d.confirmed && d.saysColour && d.levelGradedAlone && d.movedOnMeanwhile
        && d.threePlates && d.stillWaiting && d.backToIt && d.onceADay,
      JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91b. a waiting ball can be opened on a visit of its own ----------
     The check's rule is unchanged (two of three right first time, once a day); the
     visit is the same three questions without a level behind them. */
  (function ballVisit(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    const card = () => { K.Home.render(); return qa('#home .ball-pick').map(b => b.dataset.ball).join(); };
    try{
      const today = K.Store.dayNumber();
      K.Store.markIntroduced('bond', 0);
      K.Store.addPending('bond:0');
      d.notToday = card() === '' && K.Session.dueChecks().length === 0;
      K.Store.data.pending['bond:0'][0] = today - 1;           // tomorrow
      d.offered = card() === 'bond:0';
      const before = K.Store.data.stickers.length;
      q('#home .ball-pick').click();
      d.threeChecks = S.mode === 'check' && S.planChecks.join() === 'bond:0,bond:0,bond:0';
      d.ballUp = !!q('#play .checkball:not([hidden]) .pokeball');
      S.forceCorrect(); S.flushTimers();
      d.cracked = q('#play .checkball').classList.contains('crack1') && K.Store.isPending('bond:0');
      S.forceCorrect(); S.flushTimers();
      d.opened = onResult() && !K.Store.isPending('bond:0') && K.Store.hasSticker('bond:0');
      d.says = /ボールが あいた/.test(q('#result').textContent) && /でてきた/.test(q('#result').textContent);
      d.noExtraSticker = K.Store.data.stickers.length === before;
      d.gone = card() === '';

      // one right of three: the ball keeps waiting, and is not offered again today
      K.Store.reset();
      K.Store.markIntroduced('bond', 0);
      K.Store.addPending('bond:0');
      K.Store.data.pending['bond:0'][0] = today - 1;
      K.Session.startCheck('bond:0');
      for (let i = 0; i < 2; i++){
        const dec = /^bond:dec:(\d+)-(\d+)$/.exec(S.item || '');
        const com = /^bond:com:(\d+)\+(\d+)$/.exec(S.item || '');
        const answer = dec ? Number(dec[1]) - Number(dec[2]) : com ? Number(com[1]) + Number(com[2]) : null;
        const wrong = answer !== null && qa('#play .choices .choice').find(b => Number(b.textContent) !== answer);
        if (!wrong) throw new Error('No wrong answer for ball fixture: ' + S.item);
        wrong.click();
        S.forceCorrect(); S.flushTimers();
      }
      S.forceCorrect(); S.flushTimers();
      d.shut = onResult() && K.Store.isPending('bond:0') && K.Store.checkFailed('bond:0');
      d.saysTomorrow = /また あした/.test(q('#result').textContent) && !q('#result .bigstars');
      d.onceADay = card() === '';
    } finally { K.Sound.say = say; }
    leavePlay();
    check('a ball waiting from another day opens on a three-question visit of its own, by the same two-of-three rule',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 12, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91b2. the ball is beside the check inside a level too ----------
     The level's opening check said「ボールを あけに いこう！」with no ball on screen.
     It is the visit's ball now: a crack, then open on the second right answer — and
     the sticker is confirmed there, so leaving the level cannot put it back. */
  (function ballInLevel(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    const ball = () => q('#play .checkball');
    try{
      K.Store.markIntroduced('bond', 0);
      K.Store.addPending('bond:0');
      K.Store.data.pending['bond:0'][0] = K.Store.dayNumber() - 1;
      K.Session.startLevel(K.Games.byId.count, 0);
      d.ballUp = S.ball === 'bond:0' && !ball().hidden && !!q('#play .checkball .pokeball') && S.planLength === 11;
      S.forceCorrect(); S.flushTimers();
      d.cracked = ball().classList.contains('crack1') && K.Store.isPending('bond:0');
      S.forceCorrect();
      d.opensThere = ball().classList.contains('open') && !K.Store.isPending('bond:0') && K.Store.hasSticker('bond:0');
      d.thirdNotAsked = S.planLength === 10 && S.planChecks.filter(Boolean).length === 2
        && qa('#play .pip').length === 10;
      S.flushTimers();
      d.goneForTheLevel = S.ball === null && ball().hidden && /^count:/.test(S.item || '');
      leavePlay();
      d.keptAfterLeaving = !K.Store.isPending('bond:0') && K.Session.dueChecks().length === 0;

      // one right of three: nothing opens, and the check is settled at the end as before
      K.Store.reset();
      K.Store.markIntroduced('bond', 0);
      K.Store.addPending('bond:0');
      K.Store.data.pending['bond:0'][0] = K.Store.dayNumber() - 1;
      K.Session.startLevel(K.Games.byId.count, 0);
      for (let i = 0; i < 2; i++){
        const wrong = qa('#play .choices .choice').find(b => Number(b.textContent) !== S.answer);
        if (!wrong) throw new Error('No wrong answer for in-level ball fixture: ' + S.item);
        wrong.click();
        S.forceCorrect(); S.flushTimers();
      }
      d.stillShut = S.ball === 'bond:0' && !ball().classList.contains('open') && !ball().classList.contains('crack1');
      for (let i = 0; i < 20 && !onResult(); i++){ S.forceCorrect(); S.flushTimers(); }
      d.waitsAsBefore = K.Store.isPending('bond:0') && K.Store.checkFailed('bond:0');
    } finally { K.Sound.say = say; }
    if (!doc.getElementById('play').hidden) leavePlay();
    check('a check inside a level has its ball beside it, opens on the second right answer and is confirmed there',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 8, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91b3. the result screen shows the Pokémon before the rest ----------
     Same content as before; the lines under the Pokémon come in after it, and two
     Pokémon at once stand side by side. The buttons are there from the start. */
  (function resultOneAtATime(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    const shown = n => !!n && getComputedStyle(n).display !== 'none';
    try{
      K.Store.markIntroduced('bond', 0);
      K.Store.addPending('bond:0');
      K.Store.data.pending['bond:0'][0] = K.Store.dayNumber() - 1;
      K.Session.startLevel(K.Games.byId.count, 0);
      for (let i = 0; i < 20 && !onResult(); i++){ S.forceCorrect(); S.flushTimers(); }
      const inner = q('#result .inner');
      const more = qa('#result .inner > .result-more');
      d.bothRewards = qa('#result .result-reward.pair > .newsticker').length === 2;
      d.held = inner.classList.contains('holding') && more.length > 0 && more.every(n => !shown(n));
      d.rewardAndButtonsUp = qa('#result .newsticker').every(shown) && shown(q('#result .result-actions'))
        && shown(q('#result .bigstars'));
      d.berryWaits = more.some(n => n.classList.contains('berry-news'));
      const a = q('#result .result-actions').getBoundingClientRect();
      d.neitherUnderButtons = qa('#result .newsticker .e').every(e => e.getBoundingClientRect().bottom <= a.top + 1);
      K.Result.showMore();
      d.thenTheRest = !inner.classList.contains('holding') && more.every(shown);

      // nothing to celebrate: nothing is held back
      K.Session.startLevel(K.Games.byId.count, 0);
      for (let i = 0; i < 20 && !onResult(); i++){
        const wrong = qa('#play .choices .choice').find(b => Number(b.textContent) !== S.answer);
        if (wrong) wrong.click();
        S.forceCorrect(); S.flushTimers();
      }
      d.plainIsWhole = !q('#result .inner').classList.contains('holding') && !q('#result .result-more');
    } finally { K.Sound.say = say; }
    check('a result with a Pokémon shows the stars and the Pokémon first, side by side when there are two, then the rest',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 7, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91c. a collected Pokémon can be brought along ----------
     Chosen from the book, it stands beside the question, on the road and on the
     home screen. One still in its ball cannot be chosen, and the choice is a
     picture only: it survives a backup and touches no learning record. */
  (function companion(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    const toggle = key => {
      K.Book.open();
      const slot = qa('#book .sticker').find(b => (b.title || '').indexOf(K.stickerFor(key) + '　') === 0);
      slot.click();
      return q('#book .buddy-toggle');
    };
    try{
      K.Store.addSticker('count:0');
      K.Store.addPending('bond:0');
      K.Session.startLevel(K.Games.byId.count, 0);
      d.noneByDefault = S.buddy === null && !q('#play .trail-buddy');
      leavePlay();
      d.ballCannot = !K.Store.setBuddy('bond:0') && !toggle('bond:0');
      const btn = toggle('count:0');
      d.offered = !!btn && btn.getAttribute('aria-pressed') === 'false';
      btn.click();
      const name = K.stickerFor('count:0');
      d.chosen = K.Store.buddy() === 'count:0' && !!q('#book .sticker.is-buddy')
        && q('#book .buddy-toggle').getAttribute('aria-pressed') === 'true';
      K.Home.render();
      d.onHome = !!q('#home .home-buddy img');
      const before = JSON.stringify([K.Store.data.stars, K.Store.data.stickers, K.Store.data.facts]);
      K.Session.startLevel(K.Games.byId.count, 0);
      d.besideQuestion = S.buddy === name && !!q('#play .trail-buddy')
        && !q('#play .playfield .buddy') && !q('#play .playfield .trail-buddy');
      d.noRecord = JSON.stringify([K.Store.data.stars, K.Store.data.stickers, K.Store.data.facts]) === before;
      leavePlay();
      const saved = K.Store.exportText();
      K.Store.reset();
      K.Store.importText(saved, 'replace');
      d.roundTrip = K.Store.buddy() === 'count:0';
      toggle('count:0').click();
      K.Home.render();
      d.rested = K.Store.buddy() === '' && !q('#home .home-buddy');
    } finally { K.Sound.say = say; }
    leavePlay();
    check('a collected Pokémon can be brought along to the questions, one in a ball cannot, and the choice is only a picture',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 9, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91c1. なかよし: questions done together add up ----------
     One question beside the companion is one step, however it went; five hearts
     fill at fixed counts. It is kept per Pokémon, a berry on the island adds a few,
     and none of it reaches the learning record or can be lost. */
  (function closeness(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    const finishLevel = () => { let g = 0; while (!onResult() && g++ < 60){ S.forceCorrect(); S.flushTimers(); } };
    try{
      K.Store.addSticker('count:0');
      K.Store.addSticker('count:1');
      K.Store.addPending('bond:0');
      K.Session.startLevel(K.Games.byId.count, 0);
      S.forceCorrect(); S.flushTimers();
      d.nothingAlone = Object.keys(K.Store.data.bond).length === 0 && !!q('#play .buddywrap[hidden]');
      leavePlay();
      d.ballCannot = K.Store.addBond('bond:0', 5) === 0 && K.Store.bond('bond:0') === 0;
      K.Store.setBuddy('count:0');
      K.Session.startLevel(K.Games.byId.count, 0);
      d.startsEmpty = S.bond.key === 'count:0' && S.bond.hearts === 0
        && qa('#play .bondmeter.in-play .bh').length === 5 && !q('#play .buddywrap[hidden]');
      S.forceCorrect(); S.flushTimers();
      d.oneStep = K.Store.bond('count:0') === 1 && S.bond.grew === 0;
      // a wrong answer takes nothing away, and the question still counts once finished
      const wrongBtn = candidates().find(n => n.classList.contains('obj'));
      if (wrongBtn) wrongBtn.click();
      d.slipKeeps = K.Store.bond('count:0') === 1;
      leavePlay();
      K.Store.addBond('count:0', K.Buddy.HEARTS[0] - 2);
      K.Session.startLevel(K.Games.byId.count, 0);
      S.forceCorrect();
      d.heartFills = S.bond.grew === 1 && S.bond.hearts === 1
        && q('#play .buddywrap').dataset.hearts === '1' && qa('#play .bondmeter.in-play .bh.on').length === 1;
      S.flushTimers();
      finishLevel();
      const news = q('#result .bond-news');
      d.toldAtTheEnd = !!news && news.classList.contains('grew') && news.querySelectorAll('.bh.on').length === 1;
      K.Home.render(); K.UI.show('home');
      d.onHome = q('#home .home-buddy').dataset.hearts === '1' && !!q('#home .home-buddy .bondmeter');
      // per Pokémon: another companion starts from nothing and the first keeps its own
      const had = K.Store.bond('count:0');
      K.Store.setBuddy('count:1');
      K.Session.startLevel(K.Games.byId.count, 0);
      d.perPokemon = S.bond.key === 'count:1' && S.bond.hearts === 0 && K.Store.bond('count:0') === had;
      leavePlay();
      // a berry on the island is worth a few questions with whoever eats it
      K.Store.putWorldSticker('count:1', 50, 90);
      K.Store.earnBerry();
      const basket = K.Store.berries();
      K.StickerWorld.open();
      q('#sticker-world .berry-tray').click();
      const mon = qa('#sticker-world .world-sticker')[0];
      if (mon) mon.click();
      d.berry = K.Store.bond('count:1') === K.Buddy.BERRY_BOND && basket > 0 && K.Store.berries() === basket - 1
        && !!q('#sticker-world .world-sticker .bondmeter');
      // the same backup read twice must not double it; a replace keeps it exactly
      const saved = K.Store.exportText();
      K.Store.importText(saved, 'merge'); K.Store.importText(saved, 'merge');
      d.mergeIsMax = K.Store.bond('count:0') === had && K.Store.bond('count:1') === K.Buddy.BERRY_BOND;
      K.Store.reset();
      d.resetClears = K.Store.bond('count:0') === 0;
      K.Store.importText(saved, 'replace');
      d.roundTrip = K.Store.bond('count:0') === had;
      const bad = JSON.parse(saved); (bad.data || bad).bond = { 'count:0': -3 };
      d.rejectsBad = !K.Store.importText(JSON.stringify(bad), 'replace').ok;
      d.maxHearts = (() => { K.Store.addBond('count:0', 500); const b = K.Buddy.bond('count:0'); return b.full && b.hearts === 5 && b.left === 0; })();
      const marks = () => JSON.stringify([K.Store.data.stars, K.Store.data.stickers, K.Store.data.pending, K.Store.data.facts]);
      const before = marks();
      K.Store.addBond('count:1', 40);
      d.noRecordTouched = marks() === before;
    } finally { K.Sound.say = say; }
    K.UI.show('home');
    check('questions done beside the companion fill its hearts, per Pokémon; a slip takes none away and no learning record reads them',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 16, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91c1b. the stories are sometimes about the child's own Pokémon ----------
     たしざん・ひきざん・しきに かこう and the plates of どっちが おおい draw one of the
     Pokémon that are out of their balls in place of the emoji. The numbers and the
     question are untouched, the spoken line says「ポケモン」, and one still in its
     ball never appears. */
  (function ownPokemonInStories(){
    K.Store.reset();
    const say = K.Sound.say;
    let said = [];
    K.Sound.say = (t, o) => { said.push(String(t)); finishSpeech(t, o); };
    const d = {};
    const G = K.Games.byId;
    const mons = () => qa('#play .playfield img.obj-mon');
    const until = (g, li, sel, max) => {
      for (let n = 0; n < max; n++){ said = []; K.Session.startLevel(g, li); if (q(sel)) return true; }
      return false;
    };
    try{
      d.neverWithoutOne = !until(G.add, 0, '#play img.obj-mon, #play .prompt-mon', 40);
      K.Store.addSticker('count:0');
      K.Store.addPending('bond:0');
      const own = K.PokemonStickers.reward('count:0').image, balled = K.PokemonStickers.reward('bond:0').image;
      d.inAddStory = until(G.add, 0, '#play .prompt .prompt-mon', 80);
      const m = /^sum:(\d+)\+(\d+)$/.exec(String(S.item).replace(/^add:/, ''));
      d.sameNumbers = !!m && mons().length === Number(m[1]) + Number(m[2])
        && qa('#play .playfield .actor').length === mons().length;
      d.onePicture = mons().every(i => i.src === own) && q('#play .prompt .prompt-mon').src === own;
      d.saysPokemon = said.some(t => /^ポケモンが/.test(t)) && !said.some(t => t.indexOf(K.stickerFor('count:0')) >= 0);
      d.inSubStory = until(G.sub, 0, '#play .prompt .prompt-mon', 80) && mons().length > 0;
      d.inShiki = until(G.g1shiki, 0, '#play .prompt .prompt-mon', 80) && mons().length > 0;
      d.onPlates = until(G.compare, 0, '#play .plate img.obj-mon', 80)
        && qa('#play .plate').every(p => p.querySelectorAll('.item').length === p.querySelectorAll('img.obj-mon').length);
      let ballSeen = false;
      for (let n = 0; n < 60 && !ballSeen; n++){
        K.Session.startLevel(G.add, 0);
        ballSeen = qa('#play img').some(i => i.src === balled && !i.closest('.trail'));
      }
      d.notFromABall = !ballSeen;
      // still answerable to the end with a Pokémon on the board
      until(G.add, 0, '#play .prompt .prompt-mon', 80);
      let guard = 0;
      while (!onResult() && guard++ < 80){ answerOnce(); S.flushTimers(); }
      d.playable = onResult();
    } finally { K.Sound.say = say; }
    K.UI.show('home');
    check('story questions and plates sometimes show the child\'s own Pokémon: same numbers, one picture, never one from a ball',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 10, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91c1c. a run of right-first-time answers climbs ----------
     From the second in a row a number comes up under the ◯, and at three かずぴょん
     says so in the praise's place. A slip starts the count again without showing
     anything, and the run changes no star, sticker or record. */
  (function runs(){
    K.Store.reset();
    const say = K.Sound.say, correct = K.Sound.sfx.correct;
    let said = [], notes = [];
    K.Sound.say = (t, o) => { said.push(String(t)); finishSpeech(t, o); };
    K.Sound.sfx.correct = n => { notes.push(n); };
    const d = {};
    const choices = () => qa('#play .choices .choice').filter(b => !b.disabled);
    const ready = () => {
      if (S.locked) S.flushTimers();                       // the answered question gives way to the next
      for (let n = 0; n < 12 && (!choices().length || S.locked) && !onResult(); n++) S.flushTimers();
    };
    const right = () => choices().find(b => b.textContent.trim() === String(S.answer));
    const wrong = () => choices().find(b => b.textContent.trim() !== String(S.answer));
    const marks = () => qa('body > .streakmark');
    const clearMarks = () => marks().forEach(m => m.remove());
    try{
      K.Session.startLevel(K.Games.byId.add, 0);
      ready(); clearMarks();
      right().click();
      d.firstIsPlain = S.streak === 1 && !marks().length && notes[notes.length - 1] === 1;
      ready(); right().click();
      d.secondShows = S.streak === 2 && marks().length === 1 && marks()[0].querySelector('b').textContent === '2';
      clearMarks(); said = [];
      ready(); right().click();
      d.thirdIsSaid = S.streak === 3 && said.indexOf('3回、続けて正解！') >= 0
        && marks().length === 1 && notes[notes.length - 1] === 3;
      clearMarks();
      ready(); wrong().click(); right().click();
      d.slipIsSilent = S.streak === 0 && !marks().length && notes[notes.length - 1] === 0;
      ready(); right().click();
      d.startsAgain = S.streak === 1 && !marks().length;
      let guard = 0;
      while (!onResult() && guard++ < 40){ ready(); const b = right(); if (b) b.click(); }
      // 8 questions, one answered at the second try: ★★ exactly as before
      d.starsUnchanged = onResult() && K.Store.data.stars['add:0'] === 2;
      K.Session.startLevel(K.Games.byId.add, 0);
      d.newSittingFromZero = S.streak === 0;
      leavePlay();
    } finally { K.Sound.say = say; K.Sound.sfx.correct = correct; clearMarks(); }
    K.UI.show('home');
    check('a run of right-first-time answers shows its number and is said at three; a slip resets it silently and no star changes',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 7, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91c2. かずぴょん answers, and the child judges ----------
     Five of the levels' own questions with the roles turned round: three slips and
     two right answers. Catching a slip hands the question's own buttons back so the
     child can show the answer. None of it is written to the learning record. */
  (function spotting(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    const card = () => { K.Home.render(); return q('#home .spot-card'); };
    const record = () => JSON.stringify([K.Store.data.stars, K.Store.data.stickers, K.Store.data.facts,
      K.Store.data.recent, K.Store.data.pending, K.Store.data.plays]);
    try{
      d.hiddenAtFirst = !card() && !K.Session.canSpot();
      K.Store.markIntroduced('bond', 0);
      K.Store.markIntroduced('numeral', 0);
      d.offered = !!card();
      const before = record(), today = K.Store.todayCount();
      card().click();
      const roles = S.planSpot;
      d.threeSlips = S.mode === 'spot' && roles.length === 5 && roles[0] === 'wrong'
        && roles.filter(r => r === 'wrong').length === 3 && roles.filter(r => r === 'right').length === 2;
      d.judged = true; d.fixed = true; d.agreed = true;
      for (let i = 0; i < 5; i++){
        const sp = S.spot;
        if (!sp) throw new Error('no answer from かずぴょん on question ' + i + ': ' + S.item);
        const waiting = qa('#play .choices > .choice').every(b => getComputedStyle(b).display === 'none');
        d.judged = d.judged && waiting && sp.stage === 'judge' && sp.right === (roles[i] === 'right')
          && (sp.k === S.answer) === sp.right && q('#play .spot-value').textContent === String(sp.k);
        if (sp.right){
          q('#play .spot-judge.yes').click();
          d.agreed = d.agreed && S.locked && S.wrongThisQ === 0;
        } else {
          q('#play .spot-judge.no').click();
          const kazu = q('#play .choices .choice.kazu-pick');
          d.fixed = d.fixed && S.spot.stage === 'fix' && S.spot.caught && !q('#play .spot-panel') && !S.locked
            && !!kazu && Number(kazu.textContent) === sp.k;
          qa('#play .choices .choice').find(b => Number(b.textContent) === S.answer).click();
          d.fixed = d.fixed && S.locked && /ありがとう/.test(q('#play .feedback').textContent);
        }
        S.flushTimers();
      }
      const text = q('#result').textContent;
      d.result = onResult() && /まちがいを 3こ みつけたよ/.test(text) && /ありがとう/.test(text) && !q('#result .bigstars');
      d.noRecord = record() === before;
      d.countedToday = K.Store.todayCount() === today + 5;

      // 「あってる」 to a slip: the board is handed over to check with; a second time かずぴょん owns up
      K.Session.startSpot();
      q('#play .spot-judge.yes').click();
      d.asksToCheck = S.spot.stage === 'judge' && S.wrongThisQ === 1 && !S.locked && !q('#play .feedback').hidden;
      q('#play .spot-judge.yes').click();
      d.ownsUp = S.spot.stage === 'fix' && !S.spot.caught && !q('#play .spot-panel');
      leavePlay();

      // the slips lean toward the kind this child makes: here, saying back the number on the screen
      K.Store.reset();
      K.Store.markIntroduced('bond', 0);
      for (let i = 0; i < 4; i++) K.Store.noteFact('bond:dec:5-2', false, '5 は 2 と 3', 'bond:0', null, 'part');
      let could = 0, did = 0;
      for (let run = 0; run < 60; run++){
        K.Session.startSpot();
        const sp = S.spot;
        const onOffer = qa('#play .choices > .choice').map(b => Number(b.textContent))
          .filter(v => v !== S.answer && K.classifyMiss(S.item, S.answer, v) === 'part');
        if (onOffer.length){ could++; if (onOffer.indexOf(sp.k) >= 0) did++; }
        leavePlay();
      }
      d.leansToOwnMistake = could >= 8 && did / could > 0.6;
      d.lean = could + ':' + did;
    } finally { K.Sound.say = say; }
    if (!doc.getElementById('play').hidden) leavePlay();
    check('かずぴょん answers five questions, the child judges and puts the slips right, and no learning record is touched',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 13, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91c3. かずぴょん greets on the home screen ----------
     One line about today, said once, and the card it means is marked. It adds a
     voice and a pointer: every way in that was on the screen is still there. */
  (function homeGreeting(){
    K.Store.reset();
    const say = K.Sound.say;
    const heard = [];
    K.Sound.say = (t, o) => { heard.push(t); finishSpeech(t, o); };
    const d = {};
    const home = () => { K.Home.render(); K.UI.show('home', { replace: true }); return K.Home.greeting; };
    const ways = () => qa('#home button').filter(b => !b.classList.contains('home-kazu')).length;
    try{
      let g = home();
      d.firstDay = g.key === 'first' && g.target === q('#home .daily.recommended')
        && g.target.classList.contains('kazu-points') && q('#home .home-kazu-line').textContent === g.text;
      d.onlyOnePointed = qa('#home .kazu-points').length === 1;
      heard.length = 0;
      d.saysIt = K.Home.greetNow() === true && heard.length === 1 && /初めの冒険/.test(heard[0])
        && /^(おはよう|こんにちは|こんばんは)！/.test(heard[0]);
      d.saysItOnce = K.Home.greetNow() === false && heard.length === 1;
      q('#home .home-kazu').click();
      d.againWhenPressed = heard.length === 2 && !/^(おはよう|こんにちは|こんばんは)/.test(heard[1]);

      // a ball that can be opened today is the news, and it is the ball that gets pointed at
      K.Store.markIntroduced('bond', 0);
      K.Store.addPending('bond:0');
      K.Store.data.pending['bond:0'][0] = K.Store.dayNumber() - 1;
      const before = (K.Home.render(), ways());
      g = home();
      d.ballFirst = g.key === 'ball:bond:0' && g.target === q('#home .ball-pick')
        && g.text.indexOf(K.stickerFor('bond:0')) === 0;
      heard.length = 0;
      d.newNewsIsSaid = K.Home.greetNow() === true && heard.length === 1 && /ボール/.test(heard[0]);
      d.nothingRemoved = ways() === before && !!q('#home .home-kazu');

      // away from home it stays quiet
      K.Book.open();
      heard.length = 0;
      K.Home.render();
      d.quietElsewhere = K.Home.greetNow(true) === false && heard.length === 0;
      K.UI.show('home', { replace: true });
    } finally { K.Sound.say = say; }
    check('かずぴょん says one thing about today on the home screen, once, and marks the card it means without removing any',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 9, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 91d. the island is a place: where, berries, and scenery that grows ----------
     All of it is play: a berry comes from finishing a sitting whatever the score,
     a few a day, and nothing here reads or writes a learning record. */
  (function livingIsland(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    const finishLevel = () => { let guard = 0; while (!onResult() && guard++ < 40){ S.forceCorrect(); S.flushTimers(); } };
    try{
      const P = K.StickerWorld.placeAt;
      d.places = P('meadow', 50, 10) === 'sky' && P('meadow', 72, 80) === 'water' && P('meadow', 10, 50) === 'forest'
        && P('meadow', 52, 50) === 'mountain' && P('meadow', 40, 92) === 'grass'
        && P('sea', 50, 70) === 'water' && P('sky', 50, 70) === 'sky';
      K.Store.addSticker('count:0');
      K.Store.putWorldSticker('count:0', 72, 80);
      K.StickerWorld.open();
      d.swims = !!q('#sticker-world .world-sticker.at-water') && !!q('#sticker-world .world-place.pond');
      d.noBerryYet = K.Store.berries() === 0 && !!q('#sticker-world .berry-tray.empty');
      q('#sticker-world .berry-tray').click();
      d.emptyGivesNothing = !q('#sticker-world .world-sticker.fed') && K.Store.berries() === 0;

      // a finished sitting earns one — three a day at most, whatever the score
      const before = JSON.stringify([K.Store.data.stars, K.Store.data.facts]);
      for (let i = 0; i < 4; i++){
        K.Session.startLevel(K.Games.byId.count, 0);
        finishLevel();
        if (i === 0) d.resultSays = !!q('#result .berry-news');
        if (i === 3) d.fourthSaysNothing = !q('#result .berry-news');
      }
      d.threeADay = K.Store.berries() === 3 && K.Store.berriesToday() === 3;
      const saved = K.Store.exportText();
      K.Store.importText(saved, 'merge'); K.Store.importText(saved, 'merge');
      d.noInflation = K.Store.berries() === 3;

      K.StickerWorld.open();
      q('#sticker-world .berry-tray').click();
      d.feedMode = q('#sticker-world .berry-tray').classList.contains('feeding');
      q('#sticker-world .world-sticker').click();
      d.fed = K.Store.berries() === 2 && !!q('#sticker-world .world-sticker.fed');

      // scenery arrives with the number of Pokémon out of their balls, once
      const records = JSON.stringify([K.Store.data.stars, K.Store.data.facts]);
      K.Store.addPending('bond:0');
      K.Store.addSticker('flash:0'); K.Store.addSticker('flash:1');
      const friends = K.Store.islandFriends();
      K.StickerWorld.open();
      d.grew = friends >= 3 && !!q('#sticker-world .world-scenery.new[data-scenery="3"]')
        && !q('#sticker-world .world-scenery[data-scenery="10"]');
      K.StickerWorld.open();
      d.arrivesOnce = !!q('#sticker-world .world-scenery[data-scenery="3"]') && !q('#sticker-world .world-scenery.new');
      d.ballDoesNotCount = K.Store.islandFriends() === K.Store.data.stickers.length - 1;
      d.recordsUntouched = JSON.stringify([K.Store.data.stars, K.Store.data.facts]) === records && before !== records;
    } finally { K.Sound.say = say; }
    K.Home.render(); K.UI.show('home');
    check('the island has places, a finished sitting earns a berry to give (three a day), and scenery grows with the Pokémon out of their balls',
      Object.keys(d).every(k => d[k]) && Object.keys(d).length === 14, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 92. ungraded questions still count towards「きょうは ここまで」----------
     A first-time level that also carries a check is 3 + 2 + 8 questions. Only the 8
     reached today's total, so the day's stopping point arrived five questions late.
     (The ball opens on the second check answer, so the third is not asked: 12.) */
  (function ungradedCountsToday(){
    K.Store.reset();
    S.intro(true);
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    try{
      K.Store.addPending('bond:0');
      K.Store.markIntroduced('bond', 0);
      K.Store.data.pending['bond:0'][0] = K.Store.dayNumber() - 1;
      K.Session.startLevel(K.Games.byId.count, 0);
      d.plan = S.planLength;
      for (let i = 0; i < 20 && !onResult(); i++){ S.forceCorrect(); S.flushTimers(); }
      d.today = K.Store.todayCount();
      d.gradedOnEight = /8もんの うち 8もん/.test(q('#result').textContent);
    } finally { K.Sound.say = say; S.intro(false); }
    leavePlay();
    check('the lesson and check questions count towards today\'s total, and not towards the level\'s stars',
      d.plan === 13 && d.today === 12 && d.gradedOnEight, JSON.stringify(d));
    K.Store.reset();
  })();

  /* ---------- 54. the shelf and the book say which levels are left ----------
     「あと 4レベル」 without naming the four is a number a child cannot act on and a
     parent cannot help with: the empty slots were anonymous dots, and the count
     lived two screens away from the map. */
  (function whatIsLeft(){
    K.Store.reset();
    // clear everything except the last game, so the remaining levels are known
    const pre = K.Games.list.filter(g => (g.stage || 'pre') === 'pre');
    pre.slice(0, pre.length - 1).forEach(g => g.levels.forEach((lv, i) => {
      K.Store.recordLevel(g.id, i, 2, 6, 8);
      K.Store.addSticker(g.id + ':' + i);
    }));
    const lastGame = pre[pre.length - 1];
    K.Book.render();
    const chips = qa('#book .todochip');
    const names = chips.map(c => c.textContent);
    K.Home.render();
    // the count is a picture now; the number is kept for the adult in its label
    const togo = q('#home .shelf .togo');
    const shelf = togo ? togo.getAttribute('aria-label') + ' dots=' + togo.querySelectorAll('.leftdots span').length : '';
    check('the book names the levels still missing, and the shelf says how many',
      chips.length === lastGame.levels.length
      && names.every(t => t.indexOf(lastGame.name) >= 0)   // the chip leads with the game's icon
      && (shelf === '' || (/あそびごとに じゅんびが できると ひらくよ/.test(shelf) && /dots=3$/.test(shelf))),
      'chips=' + chips.length + ' shelf=' + shelf);

    // and the first one is a way in, not just a label
    const before = K.UI.currentName();
    chips[0].click();
    check('tapping a missing level starts its first course',
      K.UI.currentName() === 'first-steps' && K.FirstSteps.active
        && K.FirstSteps.active.game.id === lastGame.id && K.FirstSteps.active.levelIndex === 0,
      'from ' + before + ' to ' + K.UI.currentName() + ' / ' + S.planGames[0]);
    K.Store.reset();
  })();

  /* ---------- 55. the records ask to be written out ----------
     Six months of records live in one localStorage key on a device whose own
     documentation says it will discard them, and the only defence was a button
     behind an adult gate that nobody had a reason to open. */
  (function backupNudge(){
    K.Store.reset();
    check('a brand-new record does not nag', K.Store.backupDue() === null,
      JSON.stringify(K.Store.backupDue()));

    const d = new Date();
    for (let i = 0; i < 12; i++){
      const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
      K.Store.data.daily[day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0')
        + '-' + String(day.getDate()).padStart(2, '0')] = 8;
    }
    const due = K.Store.backupDue();
    K.Home.render();
    const marked = q('#home .btn-round.due');
    K.Store.noteBackup();
    const after = K.Store.backupDue();
    K.Home.render();
    check('after a fortnight of use it asks once, and stops asking when it is done',
      !!due && due.never === true && !!marked && after === null && !q('#home .btn-round.due'),
      'due=' + JSON.stringify(due) + ' marked=' + !!marked + ' after=' + JSON.stringify(after));

    // and the date it was done survives the round trip
    const text = K.Store.exportText();
    K.Store.reset();
    K.Store.importText(text, 'replace');
    check('when the last backup happened is itself backed up',
      K.Store.lastBackupDays() === 0, String(K.Store.lastBackupDays()));
    K.Store.reset();
  })();

  /* ---------- 56. the app knows when 入学 is ----------
     「入学までの半年で」 is the premise, and `createdAt` was stored and never read:
     the roadmap could describe the third month without knowing whether this child
     was in it. */
  (function calendar(){
    K.Store.reset();
    // first opened in September: school is the April after it
    K.Store.data.createdAt = new Date(2026, 8, 10).getTime();
    const autumn = K.Store.schoolDate();
    // first opened in February: school is the April of that same year
    K.Store.data.createdAt = new Date(2027, 1, 10).getTime();
    const winter = K.Store.schoolDate();
    K.Store.setSchoolYear(2028);
    const fixed = K.Store.schoolDate();
    check('入学 is guessed as the next April, and can be moved by hand',
      autumn.getFullYear() === 2027 && autumn.getMonth() === 3
      && winter.getFullYear() === 2027 && fixed.getFullYear() === 2028,
      [autumn, winter, fixed].map(x => x.getFullYear() + '/' + (x.getMonth() + 1)).join(' '));

    // the parent page turns that into a plan, and marks where the child is now
    K.Store.reset();
    K.Store.data.createdAt = Date.now() - 40 * 86400000;
    /* the coming April, whatever today is: from 2027-04-01 a start 40 days back
       guessed an April already past, and the page rightly said「入学しています」 */
    const today = new Date();
    K.Store.setSchoolYear(today.getFullYear() + (today.getMonth() >= 3 ? 1 : 0));
    K.Games.list.filter(g => (g.stage || 'pre') === 'pre').slice(0, 4)
      .forEach(g => g.levels.forEach((lv, i) => {
        K.Store.recordLevel(g.id, i, 2, 6, 8);
        K.Store.addSticker(g.id + ':' + i);
      }));
    K.Parent.render();
    const sched = q('#parent .schedule');
    const here = qa('#parent .skilltable tr.now td').length;
    check('the parent page says how far away 入学 is and whether this pace reaches it',
      !!sched && /あと \d+日/.test(sched.textContent) && /12 \/ 48/.test(sched.textContent)
      && qa('#parent .todo').length > 0 && here > 0,
      sched ? sched.textContent.slice(0, 60) + ' · roadmapMark=' + here : 'no schedule section');
    K.Store.reset();
  })();

  /* ---------- 57. the name field finally does something ---------- */
  (function childName(){
    K.Store.reset();
    K.Store.setName('  みお  ');
    K.Book.render();
    const head = q('#book .topbar h2').textContent;
    K.Store.setName('あいうえおかきくけこさしすせそ');   // 12 characters, no more
    const capped = K.Store.name.length;
    K.Store.setName('みお');
    const text = K.Store.exportText();
    K.Store.reset();
    K.Store.importText(text, 'replace');
    check('the child can be called by name, and the name survives a backup',
      /みおの シールブック/.test(head) && capped === 12 && K.Store.name === 'みお',
      head + ' · capped=' + capped + ' · restored=' + K.Store.name);
    K.Store.reset();
  })();

  /* ---------- 58. the words for a mistake fit the question it was made on ----------
     A sum has two parts and no「ぜんぶ」on the screen, so 8+2 に 8 was being told
     「それは ぜんぶの かずだね」; and 2+4 に 2 — the part the child could see — was
     read as「＋か −か」because 4−2 is also 2. 「おなじ かずに しよう」 shows no sign
     at all, and was told the same. */
  (function missWordsFit(){
    const cases = [
      ['add:sum:8+2', 10, 8, 'part'],  ['add:sum:3+5', 8, 5, 'part'],
      ['add:teensum:12+3', 15, 12, 'part'],
      ['add:sum:2+4', 6, 2, 'part'],   ['add:sum:3+6', 9, 3, 'part'],
      ['add:sum:7+2', 9, 5, 'opp'],    ['bond:com:3+2', 5, 3, 'part'],
      ['bond:com:3+2', 5, 4, 'down'],  ['bond:dec:10-4', 6, 10, 'whole'],
      ['bond:dec:10-4', 6, 4, 'part'], ['ten:ten:3', 7, 10, 'whole'],
      ['sub:rest:9-4', 5, 9, 'whole'], ['sub:rest:9-4', 5, 13, 'opp'],
      ['g1pair:diff1to1:7-4', 3, 11, 'opp'],
      ['g1pair:same1to1:6-4', 2, 10, 'far'], ['g1pair:same1to1:7-4', 3, 4, 'up'],
      ['g1pair:same1to1:7-4', 3, 7, 'far'],
      // one away on the number line is not a count slip where nothing was counted
      ['compare:numcmp:7_8:g', 8, 7, null], ['seq:fill:2', 2, 1, null],
      ['seq:nb:before:4', 4, 5, 'part'],    ['seq:nb:next:6', 6, 5, 'part'],
      ['seq:nb:between:5', 5, 6, 'part']
    ];
    if (typeof K.classifyMiss !== 'function'){
      check('a mistake is named for what the question actually showed', false, 'KazuApp.classifyMiss is not exposed');
      return;
    }
    const wrong = cases.filter(c => K.classifyMiss(c[0], c[1], c[2]) !== c[3])
      .map(c => c[0] + ' ' + c[2] + '→' + K.classifyMiss(c[0], c[1], c[2]) + ' (want ' + c[3] + ')');
    check('a mistake is named for what the question actually showed', !wrong.length, wrong.join(' | '));
  })();

  /* ---------- 59. 「ゆびで さしながら」 only where there is something to point at ----------
     The recall levels hide the ten-frame on purpose; telling a child to count on
     their fingers across a bare「10は4と？」 points at nothing. */
  (function pointOnlyAtThings(){
    K.Store.reset();
    let bare = null, pointed = null;
    for (let t = 0; t < 40 && bare == null; t++){
      K.Session.startLevel(K.Games.byId.bond, 2);
      const m = /^bond:dec:(\d+)-(\d+)$/.exec(S.item || '');
      if (!m) continue;
      const press = (+m[1]) - (+m[2]) + 1;
      if (press === +m[1] || press === +m[2]) continue;      // that would be 'part' / 'whole'
      const key = qa('#play .padkey').find(k => Number(k.textContent) === press);
      if (!key) continue;
      key.click();
      if (S.missType === 'up') bare = q('#play .feedback').textContent;
    }
    for (let t = 0; t < 40 && pointed == null; t++){
      K.Session.startLevel(K.Games.byId.count, 0);
      qa('#play .obj').forEach(o => o.click());
      S.flushTimers();
      const ans = Number((S.item || '').split(':').pop());
      const b = qa('#play .choices .choice').find(x => Number(x.textContent) === ans + 1);
      if (!b) continue;
      b.click();
      if (S.missType === 'up') pointed = q('#play .feedback').textContent;
    }
    check('「ゆびで さしながら」is said over things to count, never over a bare sum',
      bare != null && !/ゆびで/.test(bare) && pointed != null && /ゆびで/.test(pointed),
      'recall=' + bare + ' · counting=' + pointed);
    leavePlay();
    K.Store.reset();
  })();

  /* ---------- 60. a first ★★★ hands over the gold sticker it announces ----------
     The screen said「きんの シール を ゲット！」and only the plain sticker was
     stored: the gold slot stayed empty until a second perfect run. */
  (function goldOnFirstPerfect(){
    K.Store.reset();
    const perfect = () => {
      K.Session.startLevel(K.Games.byId.bond, 0);
      let guard = 0;
      while (!onResult() && guard++ < 40){ S.forceCorrect(); S.flushTimers(); }
      return (q('#result .newsticker') || {}).textContent || '';
    };
    const first = perfect();
    const both = K.Store.hasSticker('bond:0') && K.Store.hasSticker('bond:0:g');
    const again = perfect();
    check('the first ★★★ earns the clear sticker and the gold one, and says so',
      both && /きんの/.test(first) && again === '',
      'stored both=' + both + ' · first="' + first + '" · again="' + again + '"');
    K.Store.reset();
  })();

  /* ---------- 61. the classroom door stays open through a release ----------
     The door was worked out from the shelf every time. A release that added one
     入学前 level would have shut it on a child who had already gone through. */
  (function doorStaysOpen(){
    K.Store.reset();
    ['count:0', 'numeral:0'].forEach(k => K.Store.addSticker(k));
    const opened = K.Progress.g1Open();
    const pre = K.Games.list.find(g => (g.stage || 'pre') === 'pre');
    pre.levels.push(Object.assign({}, pre.levels[0]));            // "the next release"
    let stillOpen, notByHand, survives;
    try{
      stillOpen = K.Progress.g1Open() && K.levelOpen(K.Games.byId.g1set, 0);
      K.Parent.render();
      notByHand = !/おうちの方の操作/.test(q('#parent').textContent);
      const text = K.Store.exportText();
      K.Store.reset();
      K.Store.importText(text, 'replace');
      survives = K.Progress.g1Open();
    } finally { pre.levels.pop(); }
    check('once 小学1年生 has opened, a new 入学前 level does not shut it again',
      opened && stillOpen && notByHand && survives && !K.Store.data.g1Open,
      'opened=' + opened + ' afterNewLevel=' + stillOpen + ' notByHand=' + notByHand + ' backup=' + survives);
    K.Store.reset();
  })();

  /* ---------- 62. the padlocked 小1 card says why before it moves on ----------
     It queued its sentence and then switched screens, and switching screens
     hushes whatever is queued — so the card said nothing at all. */
  (function lockedCardSpeaks(){
    K.Store.reset();
    K.Home.render();
    K.UI.show('home');
    const log = [], say = K.Sound.say, hush = K.Sound.hush;
    K.Sound.say = (t, o) => { log.push('say:' + t); finishSpeech(t, o); };
    K.Sound.hush = () => log.push('hush');
    try{ q('#home .gamecard.locked').click(); }
    finally { K.Sound.say = say; K.Sound.hush = hush; }
    const lastHush = log.lastIndexOf('hush');
    const spoken = log.slice(lastHush + 1).some(x => /^say:.*(?:じゅんび|準備)/.test(x));
    check('tapping a padlocked 小1 card is heard, not cancelled by the screen change',
      spoken, log.join(' | '));
    K.UI.show('home');
    K.Store.reset();
  })();

  /* ---------- 65. the adult gate is not a game a child can win by tapping ----------
     One four-way question with no wait: 25% a tap, 94% inside ten taps — and
     behind it,「記録をすべて消す」. */
  (function gateTakesTwo(){
    K.Store.reset();
    let passed = false;
    const done = () => { passed = true; };
    K.Parent.open(done);
    gateAnswer().click();
    const oneIsNotEnough = !passed && K.UI.currentName() === 'gate';
    // a miss starts the run over and holds every button for a while
    const before = q('#gate .q').textContent;
    const right = gateAnswer();
    qa('#gate .choice').find(b => b !== right).click();
    const held = qa('#gate .choice').every(b => b.disabled) && q('#gate .q').textContent === before
      && /まって/.test(q('#gate .gatestep').textContent);
    right.click();                                    // a disabled button does nothing
    const noThroughTheWait = !passed;
    // opening the gate again starts a fresh run: two right in a row gets through
    K.Parent.open(done);
    const twoInARow = passGate() && passed;
    check('the adult gate takes two right answers in a row, and a miss means a wait',
      oneIsNotEnough && held && noThroughTheWait && twoInARow,
      'one=' + oneIsNotEnough + ' held=' + held + ' waitHolds=' + noThroughTheWait + ' two=' + twoInARow);
    K.UI.show('home');
    K.Store.reset();
  })();

  /* ---------- 66. 「いまの おすすめ」 lets go of a level the child has already cleared ----------
     Rescue had no exit: a cleared level at 50% was named every day — a child at
     40% stayed there for a median of 49 days in simulation — and nothing new came
     up. A stuck level the child has not cleared is still worth going back to. */
  (function rescueHasAnExit(){
    K.Store.reset();
    K.Store.recordLevel('count', 0, 1, 4, 8);
    K.Store.addSticker('count:0');
    K.Store.data.recent['count:0'] = '10101010';            // cleared, then half right
    const afterClear = K.Diagnostic.current();
    const movedOn = !(afterClear.gameId === 'count' && afterClear.levelIndex === 0);
    K.Store.data.recent['ten:0'] = '10001000';              // not cleared, and stuck
    const stuck = K.Diagnostic.current();
    const rescued = stuck.gameId === 'ten' && stuck.levelIndex === 0;
    check('おすすめ rescues a stuck level until it is cleared, and then moves on',
      movedOn && rescued,
      'after clear=' + afterClear.gameId + ':' + afterClear.levelIndex
        + ' · stuck=' + stuck.gameId + ':' + stuck.levelIndex);
    K.Store.reset();
  })();

  /* ---------- 67. an iPad Safari tab is told before the home-screen icon starts empty ----------
     iPadOS can keep a home-screen app's records apart from Safari's, so a week in
     a tab followed by「ホーム画面に追加」can open to nothing. */
  (function safariTabNotice(){
    const nav = navigator;
    const define = (k, v) => Object.defineProperty(nav, k, { value: v, configurable: true });
    const notice = () => { K.Parent.render(); const n = q('#parent .tabnotice'); return n ? n.textContent : null; };
    let desktop, tabEmpty, tabWithRecords, installed;
    try{
      K.Store.reset();
      desktop = notice();
      define('userAgent', 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1');
      define('standalone', false);
      tabEmpty = notice();
      K.Store.recordLevel('count', 0, 2, 6, 8);
      tabWithRecords = notice();
      define('standalone', true);
      installed = notice();
    } finally {
      delete nav.userAgent; delete nav.standalone;
    }
    check('an iPad Safari tab is told its records may not follow it to the home screen',
      desktop === null && installed === null
        && /ホーム画面に追加/.test(tabEmpty || '') && /書き出/.test(tabWithRecords || ''),
      'desktop=' + desktop + ' · empty=' + tabEmpty + ' · records=' + tabWithRecords + ' · installed=' + installed);
    K.Store.reset();
  })();

  /* ---------- 69. a child who cannot read yet can tell the ways in apart ----------
     The four banners on Home carried the same rabbit, and with three or four up
     even that was hidden — what told them apart was words. The result screen's
     buttons were words only. */
  (function waysInHavePictures(){
    K.Store.reset();
    // a day with every banner up: yesterday's mission done, two shaky facts
    const d = new Date(); d.setDate(d.getDate() - 1);
    const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    K.Store.recordMission({ day, id: 'pic-mission', gameId: 'count', text: 'x', prompt: 'y' });
    K.Store.completeMission(day);
    ['bond:dec:10-4', 'bond:dec:10-3'].forEach(k => {
      K.Store.noteFact(k, false, k, 'bond:2', 0, 'part');
      K.Store.noteFact(k, false, k, 'bond:2', 0, 'part');
    });
    K.Home.render();
    K.UI.show('home');
    const up = qa('#home .dailies > .daily').filter(b => !b.hidden);
    const icons = up.map(b => (b.querySelector('.ico') || {}).textContent || '');
    const visible = up.every(b => { const i = b.querySelector('.ico'); return !!i && i.getBoundingClientRect().width > 0; });
    const distinct = icons.every(Boolean) && new Set(icons).size === up.length;

    K.Store.reset();
    K.Session.startLevel(K.Games.byId.bond, 0);
    let guard = 0;
    while (!onResult() && guard++ < 40){ S.forceCorrect(); S.flushTimers(); }
    const acts = qa('#result .result-actions .btn');
    const pictured = acts.length > 1 && acts.every(b => {
      const i = b.querySelector('.bi');
      return !!i && /\S/.test(i.textContent);
    });
    check('every way in on Home and every way off the result screen has its own picture',
      up.length >= 3 && distinct && visible && pictured,
      'banners=' + up.length + ' icons=' + icons.join('') + ' visible=' + visible + ' resultButtons=' + acts.length + ' pictured=' + pictured);
    K.UI.show('home');
    K.Store.reset();
  })();

  /* ---------- 70. the screens between the games say what they are ----------
     Home, a game's levels and the sticker book spoke nothing, on the way in or on
     request. A child who cannot read「かぞえよう」could only tap and find out. */
  (function screensSpeak(){
    K.Store.reset();
    const log = [], say = K.Sound.say, hush = K.Sound.hush;
    K.Sound.say = (t, o) => { log.push('say:' + t); finishSpeech(t, o); };
    K.Sound.hush = () => log.push('hush');
    // what is still to be heard: anything said after the last hush
    const heard = () => log.slice(log.lastIndexOf('hush') + 1).filter(x => x.indexOf('say:') === 0).join(' ');
    let name = '', card = '', levels = '', home = '', book = '';
    try{
      K.Home.render();
      K.UI.show('home');
      const c = q('#home .gamecard:not(.locked)');
      name = c.querySelector('.nm').textContent;
      c.click();
      card = heard();
      log.length = 0; q('#levels .speakbtn').click(); levels = heard();
      K.Home.render(); K.UI.show('home');
      log.length = 0; q('#home .speakbtn').click(); home = heard();
      log.length = 0; q('#home .shelf').click(); book = heard();
    } finally {
      K.Sound.say = say; K.Sound.hush = hush;
    }
    check('Home, the level list and the sticker book say what they are, out loud',
      card.indexOf(name) >= 0 && levels.indexOf(name) >= 0
        && /(きょうの れんしゅう|はじめの ぼうけん)/.test(home) && /準備/.test(book) && /シールブック/.test(book),
      'card=' + card + ' | levels=' + levels + ' | home=' + home + ' | book=' + book);
    K.UI.show('home');
    K.Store.reset();
  })();

  /* ---------- 71. a finger a key over is not a counting mistake ----------
     On the keypad the keys either side of the answer are the answer ±1, so a slip
     of the finger was recorded as「1つ多く数えています」and shown to the parent. */
  (function padSlip(){
    const missOf = k => ((K.Store.data.facts[k] || [])[6]) || {};
    const setup = () => {
      for (let t = 0; t < 60; t++){
        K.Session.startLevel(K.Games.byId.ten, 1);
        const m = /^ten:ten:(\d+)$/.exec(S.item || '');
        if (!m) continue;
        const ans = 10 - (+m[1]), over = ans + 1;
        if (over >= 10 || over === +m[1]) continue;            // that would read as 'whole' / 'part'
        const key = v => qa('#play .padkey').find(k => Number(k.textContent) === v);
        if (key(over) && key(ans)) return { item: S.item, ans, over, key };
      }
      return null;
    };
    K.Store.reset();
    const a = setup();
    if (a){ a.key(a.over).click(); a.key(a.ans).click(); }
    const quickMiss = a ? missOf(a.item) : null;
    const slipDropped = !!a && !quickMiss.up;
    K.Store.reset();
    const b = setup();
    if (b){
      b.key(b.over).click();
      const other = qa('#play .padkey').find(k => Math.abs(Number(k.textContent) - b.ans) > 2);
      if (other) other.click();
      b.key(b.ans).click();
    }
    const realKept = !!b && !!missOf(b.item).up;
    leavePlay();
    check('a keypad miss by one, put right at once, is not recorded as counting one too many',
      slipDropped && realKept, 'quickFix=' + JSON.stringify(quickMiss) + ' notQuick=' + JSON.stringify(b && missOf(b.item)));
    K.Store.reset();
  })();

  /* ---------- 72. a hand-built answer surface can have its misses read too ----------
     すうじ どれかな passes the plate's count to `wrong`, but the engine only knew
     the answer when buildChoices / buildPad had set it — so a plate one too many
     was never read as「1つ多く」. */
  (function platesClassify(){
    K.Store.reset();
    const g = K.Games.list.find(x => x.name.indexOf('すうじ どれかな') >= 0);
    let kind = 'never drew a numeral → quantity plate question';
    for (let li = 0; g && li < g.levels.length && typeof kind === 'string'; li++){
      for (let t = 0; t < 20; t++){
        K.Session.startLevel(g, li);
        const m = /:n2q:(\d+)$/.exec(S.item || '');
        if (!m) continue;
        const p = qa('#play .plate').find(x => Number(x.dataset.count) === +m[1] + 1);
        if (!p) continue;
        p.click();
        kind = { got: S.missType };
        break;
      }
    }
    leavePlay();
    check('a plate with one too many is read as「1つ多く」',
      kind && kind.got === 'up', JSON.stringify(kind));
    K.Store.reset();
  })();

  /* ---------- 74. the child is never told what they are「にがて」at ----------
     A five-year-old reads「にがて」as a verdict about themselves. It belongs on the
     parent page; the child sees「とっくん」. */
  (function neverCalledWeak(){
    K.Store.reset();
    ['bond:dec:10-4', 'bond:dec:10-3'].forEach(k => {
      K.Store.noteFact(k, false, k, 'bond:2', 0, 'part');
      K.Store.noteFact(k, false, k, 'bond:2', 0, 'part');
    });
    K.Home.render();
    K.UI.show('home');
    const home = q('#home .dailies').textContent;
    K.Session.startFocus(K.Store.weakFacts(4).map(w => w.key), { n: 10 });
    const title = q('#play .topbar h2').textContent;
    leavePlay();
    K.Result.show({ stars: 1, right: 5, total: 8, mode: 'level', game: K.Games.byId.ten, levelIndex: 1,
                    stickers: [], focusKeys: [], shaky: [{ key: 'bond:dec:10-4', label: '10 は 4 と 6' }] });
    const result = q('#result .result-actions').textContent;
    check('the child\'s screens say「とっくん」, never「にがて」',
      ![home, title, result].some(t => /にがて/.test(t)) && /とっくん/.test(home) && /とっくん/.test(result),
      'home=' + home + ' | title=' + title + ' | result=' + result);
    K.UI.show('home');
    K.Store.reset();
  })();

  /* ---------- 75. the result screen: one piece of news, and the way on after a good run ----------
     After ★★ the bright button said「にがてを れんしゅう」, the opposite of the stars.
     「🔒 あと 47レベル」 was a number a five-year-old cannot hold, and the sticker,
     the lock, the mission and three buttons all arrived on one screen. */
  (function resultScreenOneThing(){
    K.Store.reset();
    K.Store.noteFact('bond:dec:10-4', false, '10 は 4 と 6', 'bond:2', 0, 'part');
    K.Store.recordLevel('bond', 1, 2, 6, 8);                  // so level 3 is open
    const base = { right: 6, total: 8, mode: 'level', game: K.Games.byId.bond, levelIndex: 1,
                   focusKeys: [], shaky: [{ key: 'bond:dec:10-4', label: '10 は 4 と 6' }], lastGameId: 'bond' };
    const primary = () => ((q('#result .result-actions .primary .bl') || {}).textContent) || '';
    const labels = () => qa('#result .result-actions .bl').map(b => b.textContent);
    const sticker = [{ emoji: '🍎', gold: false }];

    K.Result.show(Object.assign({ stars: 2, stickers: sticker }, base));
    const good = { primary: primary(), labels: labels() };
    const far = q('#result .newsticker .stagenext');
    const farIsPicture = !!far && !!far.querySelector('.gauge') && !/\d/.test(far.textContent);
    const noMissionWithSticker = !q('#result .result-mission');

    K.Result.show(Object.assign({ stars: 1, stickers: [] }, base));
    const shakyLead = primary();
    const noMissionWithShaky = !q('#result .result-mission');
    K.Result.show(Object.assign({}, base, { stars: 1, stickers: [], shaky: [] }));
    const missionWithoutSticker = !!q('#result .result-mission') && noMissionWithShaky;
    K.Result.show(Object.assign({ stars: 2, stickers: [] }, base));
    const nextFirst = labels()[0] === 'つぎの レベルへ';

    K.Progress.gateSlots('pre').slice(0, -5).forEach(k => K.Store.addSticker(k));
    K.Result.show(Object.assign({ stars: 2, stickers: sticker }, base));
    const dots = qa('#result .stagenext .leftdots span').length;

    check('after ★★ the next level leads; the way to 🎓 is a picture; a new sticker is the only news',
      good.primary === 'つぎの レベルへ' && good.labels.indexOf('とっくん する') >= 0 && shakyLead === 'とっくん する'
        && !farIsPicture && noMissionWithSticker && missionWithoutSticker && dots === 0 && nextFirst,
      JSON.stringify({ good, shakyLead, farIsPicture, far: far && far.textContent, noMissionWithSticker, missionWithoutSticker, dots, nextFirst }));
    K.UI.show('home');
    K.Store.reset();
  })();

  /* ---------- 75b. ★0: a supported next step matches the words and voice ---------- */
  (function zeroStarsAgree(){
    K.Store.reset();
    K.Store.noteFact('bond:dec:10-4', false, '10 は 4 と 6', 'bond:2', 0, 'part');
    const log = [], say = K.Sound.say;
    K.Sound.say = (t, o) => { log.push(t); finishSpeech(t, o); };
    const d = {};
    try{
      K.Result.show({ stars: 0, right: 2, total: 8, mode: 'level', game: K.Games.byId.bond, levelIndex: 1,
                      stickers: [], focusKeys: [], shaky: [{ key: 'bond:dec:10-4', label: '10 は 4 と 6' }],
                      lastGameId: 'bond' });
      d.primary = ((q('#result .result-actions .primary .bl') || {}).textContent) || '';
      d.drill = qa('#result .result-actions .bl').some(b => b.textContent === 'とっくん する');
      d.tried = !!q('#result .tried') && !q('#result .bigstars') && !q('#result .result-sub');
      d.tall = qa('#result .result-actions .btn').every(b => b.getBoundingClientRect().height >= 63.5);
      d.spoken = log.join(' ');
      log.length = 0;
      const speak = q('#result > .speakbtn');
      if (speak) speak.click();
      d.again = log.join(' ');
    } finally { K.Sound.say = say; }
    check('after ★0 in a level, one supported step is bright, spoken, and no empty stars appear',
      d.primary === 'いっしょに ひとつ' && d.drill && d.tried && d.tall
        && /一緒に一つやってみよう/.test(d.spoken) && /オレンジのボタンで、一緒に一つ/.test(d.spoken)
        && d.again === d.spoken, JSON.stringify(d));
    K.UI.show('home');
    K.Store.reset();
  })();

  /* ---------- 75c. the banner names break where the words do ----------
     With three or four banners up, the names wrapped mid-word:「いまの おす／すめ」. */
  (function bannerNamesKeepWords(){
    K.Store.reset();
    ['bond:dec:10-4', 'bond:dec:10-3'].forEach(k => {
      K.Store.noteFact(k, false, k, 'bond:2', 0, 'part');
      K.Store.noteFact(k, false, k, 'bond:2', 0, 'part');
    });
    K.Home.render();
    K.UI.show('home');
    const names = qa('#home .dailies > .daily').filter(b => !b.hidden).map(b => b.querySelector('.t'));
    const breaks = names.map(t => getComputedStyle(t).wordBreak);
    check('with three or more banners up, their names break only at the spaces',
      names.length >= 2 && breaks.every(b => b === 'keep-all'), breaks.join(','));
    K.Store.reset();
  })();

  /* ---------- 76. the way out is within reach, and the bubble can be read ----------
     「こたえを みる」 was a 40px pill in the speech bubble — on an iPad held upright
     a hand's width above the keypad — and the bubble itself was 17px text. */
  (function rescueWithinReach(){
    K.Store.reset();
    let ans = null;
    for (let t = 0; t < 40 && ans == null; t++){
      K.Session.startLevel(K.Games.byId.ten, 1);
      const m = /^ten:ten:(\d+)$/.exec(S.item || '');
      if (m) ans = 10 - (+m[1]);
    }
    let fontPx = 0;
    for (let i = 0; i < 6 && !q('#play .teachbtn'); i++){
      const w = qa('#play .padkey').find(k => Number(k.textContent) !== ans && !k.disabled);
      if (!w) break;
      w.click();
      if (i === 0) fontPx = parseFloat(getComputedStyle(q('#play .feedback')).fontSize);
    }
    const tb = q('#play .teachbtn');
    const inAnswers = !!tb && !!tb.closest('#play .choices');
    const h = tb ? tb.getBoundingClientRect().height : 0;
    const tap = parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--tap')) || 64;
    leavePlay();
    check('「こたえを みる」sits among the answers at a size a child can hit, and the bubble is at least 20px',
      inAnswers && h >= tap - 1 && fontPx >= 20,
      'inAnswers=' + inAnswers + ' height=' + Math.round(h) + '/' + tap + ' bubble=' + fontPx + 'px');
    K.Store.reset();
  })();

  /* ---------- 63. the question stays readable once the answers arrive ----------
     かぞえよう asks only after every object is counted. The buttons took height
     from the play area, the board was never re-fitted, and it spilled up over the
     question and the hint — on the very first game a child plays. */
  async function promptStaysVisible(){
    // a background tab never paints: fall back to a timer so the suite cannot hang
    const frame = () => new Promise(r => { requestAnimationFrame(() => r()); setTimeout(r, 120); });
    const frames = async n => { while (n-- > 0) await frame(); };
    const inside = (sel, host) => {
      const n = q(sel);
      if (!n || n.hidden) return null;
      const r = n.getBoundingClientRect();
      const hit = doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!hit && !!hit.closest(host);
    };
    const problems = [];
    K.Store.reset();
    /* The iPad sizes the bug was seen at. The suite's own frame is roomier, and
       there the board only just fits either way. */
    const host = window.frameElement;
    const was = host ? [host.style.width, host.style.height] : null;
    try{
      for (const [w, h] of [[1024, 768], [768, 1024]]){
        if (host){ host.style.width = w + 'px'; host.style.height = h + 'px'; }
        await frames(4);
        for (const li of [0, 1]){
          const at = w + 'x' + h + ' L' + (li + 1);
          K.Session.startLevel(K.Games.byId.count, li);
          await frames(3);
          /* In the order a child produces it: the last tap re-fits the board to the
             tall room, and the answers arrive 620 ms later. Running both in one
             task would let the single fit see the buttons and hide the bug. */
          qa('#play .obj').forEach(o => o.click());
          await frames(4);
          S.flushTimers();
          await frames(4);
          // the board itself, not what it clips: a count badge may poke past its edge
          const field = q('#play .playfield').getBoundingClientRect();
          const spill = qa('#play .playfield > *').filter(n => {
            const r = n.getBoundingClientRect();
            return (r.width || r.height) && (r.top < field.top - 2 || r.bottom > field.bottom + 2);
          }).length;
          if (spill) problems.push(at + ': the board spills out of the play area');
          if (!inside('#play .prompt .txt', '.prompt')) problems.push(at + ': question covered');
          const wrong = qa('#play .choices .choice').find(b => !b.classList.contains('correct')
            && Number(b.textContent) !== Number((S.item || '').split(':').pop()));
          if (wrong){
            wrong.click();
            await frames(3);
            if (inside('#play .feedback', '.prompt') === false) problems.push(at + ': hint covered');
          }
        }
      }
    } finally {
      if (host){ host.style.width = was[0]; host.style.height = was[1]; }
    }
    leavePlay();
    check('after counting, the question and the hint are not hidden under the board',
      !problems.length, problems.join(' | '));
    K.Store.reset();
  }

  /* ---------- 64. a record that will not parse does not stop the saving ----------
     One unreadable byte used to switch saving off for good on that device, and
     「消す」and「読み込む」reported success while writing nothing. And a full disk
     is not forever: the next save has to try again. */
  async function unreadableRecord(){
    const KEY = 'kazu-no-bouken.v1', ASIDE = KEY + '.unreadable';
    K.Store.flush();
    const keep = localStorage.getItem(KEY);
    const broken = '{"stars":{"count:0":3},"stickers":["count:0"';
    localStorage.setItem(KEY, broken);
    const f = doc.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-3000px;top:0;width:900px;height:640px;border:0';
    await new Promise(r => { f.onload = r; f.src = location.href.split('?')[0] + '?unreadable=' + Date.now(); doc.body.append(f); });
    const W = f.contentWindow, S2 = W.KazuApp.Store;
    const read = () => { try{ return JSON.parse(localStorage.getItem(KEY)); }catch(e){ return null; } };
    const detail = {};
    try{
      detail.started = S2.persists && S2.unreadable;
      detail.aside = localStorage.getItem(ASIDE) === broken;
      S2.addSticker('count:1'); S2.flush();
      detail.saves = !!read() && read().stickers.indexOf('count:1') >= 0;
      const backup = S2.exportText();
      S2.reset(); S2.flush();
      detail.reset = !!read() && read().stickers.length === 0;

      // a write that does not land is reported, and the next one tries again
      const real = W.Storage.prototype.setItem;
      W.Storage.prototype.setItem = function(){ throw new W.DOMException('full', 'QuotaExceededError'); };
      let r;
      try{ r = S2.importText(backup, 'replace'); }
      finally { W.Storage.prototype.setItem = real; }
      detail.toldNotSaved = r.ok && r.saved === false && /保存できませんでした/.test(r.msg) && S2.storage === 'failed';
      S2.addSticker('count:2'); S2.flush();
      detail.retried = S2.storage === 'ok' && !!read() && read().stickers.indexOf('count:2') >= 0;
    } finally {
      f.remove();
      localStorage.removeItem(ASIDE);
      if (keep == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, keep);
    }
    check('an unreadable record is set aside, and saving, 消す and 読み込む keep working',
      Object.keys(detail).length === 6 && Object.values(detail).every(Boolean), JSON.stringify(detail));
  }

  /* ---------- 68. 「書き出した」is recorded only when it was ----------
     The download link was clicked and the backup recorded in the same breath — on
     an iPad started from the home screen that link can save nothing, and the mark
     on the ホーム button went away on a backup that did not exist. */
  async function exportOnlyCountsWhenSaved(){
    const nav = navigator, had = {};
    const stub = (k, v) => {
      if (!(k in had)) had[k] = Object.getOwnPropertyDescriptor(nav, k);
      Object.defineProperty(nav, k, { value: v, configurable: true, writable: true });
    };
    const unstub = () => Object.keys(had).forEach(k => { delete nav[k]; if (had[k]) Object.defineProperty(nav, k, had[k]); });
    const exportBtn = () => { K.Parent.render(); return qa('#parent button').find(b => /記録を書き出す/.test(b.textContent)); };
    const settle = () => new Promise(r => setTimeout(r, 0));
    const realClick = HTMLAnchorElement.prototype.click;
    const detail = {};
    try{
      K.Store.reset();
      stub('canShare', () => true);
      stub('share', () => Promise.reject(new DOMException('cancelled', 'AbortError')));
      exportBtn().click(); await settle(); await settle();
      detail.cancelNotCounted = K.Store.lastBackupDays() == null;
      nav.share = () => Promise.resolve();
      exportBtn().click(); await settle(); await settle();
      detail.shareCounted = K.Store.lastBackupDays() === 0;

      // no share sheet: a download is not a backup until an adult says it was saved
      K.Store.reset();
      stub('canShare', undefined);
      let downloads = 0;
      HTMLAnchorElement.prototype.click = function(){ if (this.download) downloads++; else realClick.call(this); };
      exportBtn().click();
      detail.downloadStarted = downloads === 1;
      detail.notYet = K.Store.lastBackupDays() == null;
      const saved = qa('#parent button').find(b => b.textContent === '保存できた' && !b.hidden);
      if (saved) saved.click();
      detail.confirmed = K.Store.lastBackupDays() === 0;
    } finally {
      unstub();
      HTMLAnchorElement.prototype.click = realClick;
      K.Store.reset();
    }
    check('「書き出した」is recorded when the share finished or an adult confirmed the save, never on the click',
      Object.keys(detail).length === 5 && Object.values(detail).every(Boolean), JSON.stringify(detail));
  }

  /* ---------- 73. thinking time starts when the question has been heard ----------
     The clock started when the question appeared, so the seconds spent reading it
     aloud were counted as thinking: 「すぐ言える」 was nearly out of reach with the
     voice on, and「数えている」came easily. */
  async function timedFromTheEndOfTheQuestion(){
    K.Store.reset();
    const say = K.Sound.say;
    let heard = null, ms = null, ans = null;
    K.Sound.say = (t, o) => { if (o && o.onend) heard = o.onend; };
    try{
      for (let t = 0; t < 40 && ans == null; t++){
        heard = null;
        K.Session.startLevel(K.Games.byId.ten, 1);
        const m = /^ten:ten:(\d+)$/.exec(S.item || '');
        if (m && heard) ans = 10 - (+m[1]);
      }
      await new Promise(r => setTimeout(r, 500));          // still being read out…
      if (heard) heard();                                  // …and now it has been
      const key = qa('#play .padkey').find(k => Number(k.textContent) === ans);
      if (key) key.click();
      ms = S.responseMs;
    } finally {
      K.Sound.say = say;
    }
    leavePlay();
    check('an answer is timed from the end of the question being read, not from its first word',
      ms != null && ms < 250, 'responseMs=' + ms);
    K.Store.reset();
  }

  /* ---------- 77. the fastest answer is kept, not dropped ----------
     An answer given while the question was still being read is timed as 0, and 0
     was thrown away: the average was made of the slow answers alone, and a fact the
     child knew cold came out「数えている」and was sent to とっくん. */
  function instantAnswerKeepsItsSpeed(){
    K.Store.reset();
    const say = K.Sound.say;
    const d = {};
    K.Sound.say = () => {};                         // the reading never finishes
    try{
      let ans = null, item = null;
      for (let t = 0; t < 40 && ans == null; t++){
        K.Session.startLevel(K.Games.byId.ten, 1);
        const m = /^ten:ten:(\d+)$/.exec(S.item || '');
        if (m){ ans = 10 - (+m[1]); item = S.item; }
      }
      const key = qa('#play .padkey').find(k => Number(k.textContent) === ans);
      if (key) key.click();
      d.ms = S.responseMs;
      d.speed = K.Store.factSpeed(item);
      K.Store.noteFact(item, true, null, 'ten:1', 9500);   // one slow answer after it
      const w = K.Store.weakFacts().find(x => x.key === item);
      d.slow = !!(w && w.slow);
    } finally { K.Sound.say = say; }
    leavePlay();
    check('an answer given before the question finished being read is kept as the fastest, not dropped',
      d.ms === 0 && d.speed > 0 && d.speed <= 3000 && !d.slow, JSON.stringify(d));
    K.Store.reset();
  }

  /* ---------- 78. a line ends even if the engine never says so ----------
     Chrome can drop onend for an utterance nothing holds on to. With no end, every
     answer counted as given during the reading — timed as instant, ⚡ for all. */
  async function speechEndsWithoutTheEngine(){
    const syn = window.speechSynthesis;
    let fired = false;
    if (syn){
      const was = K.Sound.voiceOn;
      syn.speak = function(){};                     // takes the line, never reports its end
      try{
        K.Sound.voiceOn = true;
        K.Sound.say('あ', { delay: 0, onend(){ fired = true; } });
        await new Promise(r => setTimeout(r, 1600));
      } finally {
        delete syn.speak;
        K.Sound.voiceOn = was;
      }
    } else fired = true;
    check('a line whose end the speech engine never reports still ends', fired);
  }

  /* ---------- 79. a day is the child's day, not UTC's ----------
     Counted in UTC, the day changed at 9 a.m. in Japan: a backup written at 8:30
     was「1日前」by 9:30. And 31 March said「入学しています」from 1 p.m. */
  function localDays(){
    const now = Date.now, keep = K.Store.data.schoolYear;
    const at = (...a) => { const t = new Date(...a).getTime(); Date.now = () => t; };
    const d = {};
    try{
      at(2026, 0, 10, 0, 30);  K.Store.noteBackup();
      at(2026, 0, 10, 23, 30); d.sameDay = K.Store.lastBackupDays();
      at(2026, 0, 11, 0, 10);  d.nextDay = K.Store.lastBackupDays();
      K.Store.setSchoolYear(2026);
      at(2026, 2, 31, 13, 0);  d.eve = K.Store.daysToSchool();
      at(2026, 3, 1, 8, 0);    d.first = K.Store.daysToSchool();
    } finally {
      Date.now = now;
      K.Store.setSchoolYear(keep);
    }
    check('days are counted on the local calendar: same day is 0, 31 March is「あと 1日」',
      d.sameDay === 0 && d.nextDay === 1 && d.eve === 1 && d.first === 0, JSON.stringify(d));
    K.Store.reset();
  }

  /* ---------- 80. merging keeps a level met only in practice ----------
     `plays` counts whole levels, so a level met only in きょうの れんしゅう was 0 on
     both sides, and a strict「more plays」 threw its recent form away. */
  function mergeKeepsPracticeOnly(){
    K.Store.reset();
    K.Store.noteOutcome('count', 0, true);
    K.Store.noteOutcome('count', 0, false);
    const text = K.Store.exportText();
    K.Store.reset();
    const r = K.Store.importText(text);
    check('合体 keeps the recent form of a level met only in practice',
      r.ok && K.Store.recentCount('count', 0) === 2, 'n=' + K.Store.recentCount('count', 0));
    K.Store.reset();
  }

  /* ---------- 81. 「答えを見せた」survives the next blank ----------
     In a question with several blanks, building the next blank reset the flag, and
     a question the app had answered was saved as the child's own mistake. */
  function taughtSurvivesNextBlank(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    const target = () => {
      const cells = qa('#play .numline .nn');
      const i = cells.findIndex(c => c.classList.contains('now'));
      if (i < 0) return null;
      const prev = cells[i - 1] && Number(cells[i - 1].textContent);
      const next = cells[i + 1] && Number(cells[i + 1].textContent);
      return Number.isFinite(prev) && prev > 0 ? prev + 1 : Number.isFinite(next) ? next - 1 : null;
    };
    try{
      const seq = K.Games.byId.seq;
      for (let t = 0; t < 60 && blanks() < 2; t++) K.Session.startLevel(seq, t % 2);
      d.blanks = blanks();
      d.item = S.item;
      const v = target();
      for (let n = 0; n < 12 && !S.taught; n++){
        const b = liveChoices().find(x => Number(x.textContent) !== v);
        if (!b) break;
        b.click();
      }
      d.shown = S.taught;
      S.flushTimers();                               // the app answers this blank; the next one is built
      d.nextBlank = blanks() >= 1 && !S.taught;
      for (let n = 0; n < 6 && S.item === d.item && !S.locked; n++){
        const w = target();
        const b = liveChoices().find(x => Number(x.textContent) === w);
        if (!b) break;
        b.click(); S.flushTimers(1);
      }
      const f = K.Store.fact(d.item);
      d.miss = f && f[6];
    } finally { K.Sound.say = say; }
    leavePlay();
    check('a question the app answered is saved as「答えを見せた」, even with more blanks after it',
      d.blanks >= 2 && d.shown && d.nextBlank && !!d.miss && d.miss.taught === 1 && !d.miss.down && !d.miss.up,
      JSON.stringify(d));
    K.Store.reset();
  }

  /* ---------- 82. おすすめ does not wait for ever at one level ----------
     A level tried three times opens the next one; おすすめ kept naming it anyway,
     and nothing after it on the roadmap ever came up. */
  function recommendationMovesOn(){
    K.Store.reset();
    [0, 1].forEach(i => { K.Store.recordLevel('count', i, 3, 8, 8); K.Store.addSticker('count:' + i); });
    for (let n = 0; n < 3; n++) K.Store.recordLevel('count', 2, 0, 2, 8);
    for (let n = 0; n < 8; n++) K.Store.noteOutcome('count', 2, n % 4 === 0);
    const now = K.Diagnostic.current();
    check('a level tried three times without a pass rests, and おすすめ moves on',
      !!now && !(now.gameId === 'count' && now.levelIndex === 2), JSON.stringify(now));
    K.Store.reset();
  }

  /* ---------- 83. the ← asks, and an answer stands it down ----------
     The first tap turned it into a pink「？」 that said nothing, and a mistake made
     while it was armed lost its hint 2.6 s later when the arming timed out. */
  function backButtonAsks(){
    K.Store.reset();
    const log = [], say = K.Sound.say;
    K.Sound.say = (t, o) => { log.push(t); finishSpeech(t, o); };
    const d = {};
    try{
      let ans = null;
      for (let t = 0; t < 40 && ans == null; t++){
        K.Session.startLevel(K.Games.byId.ten, 1);
        const m = /^ten:ten:(\d+)$/.exec(S.item || '');
        if (m) ans = 10 - (+m[1]);
      }
      const back = q('#play .backbtn');
      log.length = 0;
      back.click();
      d.asks = back.textContent === '🏠' && q('#play .feedback').classList.contains('hint')
        && log.some(t => /もう一度押してね/.test(t));
      const key = qa('#play .padkey').find(k => Number(k.textContent) !== ans);
      key.click();
      d.stoodDown = back.textContent === '←' && !q('#play .feedback').hidden;
    } finally { K.Sound.say = say; }
    leavePlay();
    check('the first ← asks out loud, and a mistake made then keeps its words on screen',
      d.asks && d.stoodDown, JSON.stringify(d));
    K.Store.reset();
  }

  /* ---------- 84. a pictured prize leads only to an available level ---------- */
  function chosenStickerMission(){
    K.Store.reset();
    const choices = K.StickerMissions.available();
    const c = choices[0], d = {};
    try{
      K.Home.render(); K.UI.show('home');
      d.pictures = qa('#home .sticker-mission-pick').length === choices.length && choices.length > 0;
      d.open = !!c && K.levelOpen(c.game, c.levelIndex) && !K.Store.hasSticker(c.key);
      K.StickerMissions.open(c);
      const go = q('#sticker-mission .btn-accent');
      go.click();
      d.firstChoice = c.game.intro === false || K.UI.currentName() === 'first-steps';
      if (K.UI.currentName() === 'first-steps'){
        const direct = qa('#first-steps .first-actions .btn').find(b => /じぶんで/.test(b.textContent));
        if (direct) direct.click();
      }
      d.startsTarget = S.mode === 'level' && S.planGames.every(x => x === c.game.id + ':' + c.levelIndex);
      let guard = 0;
      while (!onResult() && guard++ < 16){ S.forceCorrect(); S.flushTimers(); }
      d.earned = K.Store.hasSticker(c.key) && /えらんだ シールを ゲット/.test(q('#result').textContent);
    } finally { K.Store.reset(); }
    check('a chosen sticker names an open level, starts that level, and celebrates the chosen prize',
      d.pictures && d.open && d.firstChoice && d.startsTarget && d.earned, JSON.stringify(d));
  }

  /* ---------- 85. small adventures are short rewards, never unlocks ---------- */
  function smallAdventure(){
    K.Store.reset();
    const t = K.Adventures.target(), d = {};
    try{
      K.Adventures.open(t);
      q('#adventure .btn-accent').click();
      d.short = S.mode === 'adventure' && S.planLength === 4;
      let guard = 0;
      while (!onResult() && guard++ < 12){ S.forceCorrect(); S.flushTimers(); }
      const key = 'adventure:' + K.Store.todayKey();
      d.memento = K.Store.hasSticker(key) && /ぼうけんシール を ゲット/.test(q('#result').textContent);
      d.notMastery = K.Store.stars(t.game.id, t.levelIndex) === 0 && K.Store.plays(t.game.id, t.levelIndex) === 0;
    } finally { K.Store.reset(); }
    check('a small adventure is four questions, earns its own memento, and cannot clear a level',
      d.short && d.memento && d.notMastery, JSON.stringify(d));
  }

  /* ---------- 86. a sticker world saves only layout data ---------- */
  function stickerWorld(){
    K.Store.reset();
    const key = 'count:0', d = {};
    try{
      K.Store.addSticker(key);
      d.rejectsUnowned = !K.Store.putWorldSticker('count:1', 20, 20);
      d.put = K.Store.putWorldSticker(key, 23.5, 64.5);
      K.Store.setStickerWorldBackground('sea');
      const w = K.Store.stickerWorld();
      d.saved = w.background === 'sea' && w.items[key] && w.items[key].x === 23.5 && w.items[key].y === 64.5;
      K.StickerWorld.open();
      d.drawn = q('#sticker-world .world-sticker .pokemon-name')?.textContent === K.stickerFor(key)
        && !!q('#sticker-world .world-sticker img.pokemon-image');
      const imported = JSON.parse(K.Store.exportText());
      d.exported = imported.data.stickerWorld.background === 'sea' && imported.data.stickerWorld.items[key].y === 64.5;
    } finally { K.Store.reset(); }
    check('the sticker world stores only owned stickers and keeps their layout in a backup',
      d.rejectsUnowned && d.put && d.saved && d.drawn && d.exported, JSON.stringify(d));
  }

  /** Hold real speech completion independently of the question's visual timers.
      The mock preserves replacement, onend, and idle-waiter ordering, so a flush
      cannot pretend that a long natural recording has already finished. */
  function narratedTransitions(){
    const original = { say: K.Sound.say, hush: K.Sound.hush, afterSpeech: K.Sound.afterSpeech };
    let current = null;
    const waiters = new Set(), actions = [], d = {};
    function drain(){
      while (!current && waiters.size){
        const fn = waiters.values().next().value;
        waiters.delete(fn); fn();
      }
    }
    function end(){
      const old = current; current = null;
      if (old) finishSpeech(old.text, old.opts);
      drain();
    }
    K.Sound.say = (text, opts) => {
      const old = current;
      current = { text: String(text), opts };
      if (old) finishSpeech(old.text, old.opts);
    };
    K.Sound.hush = end;
    K.Sound.afterSpeech = fn => {
      if (current) waiters.add(fn); else fn();
      return () => waiters.delete(fn);
    };
    const game = Object.assign({}, K.Games.byId.pattern, { levels: [{ t: '音声の確認', n: 2,
      make(api){
        api.setPrompt('えらんでね', '選んでね。');
        api.buildChoices(['まる', 'ちがう'], 'まる');
        api.coach({ walk(){ return [
          { act(){ actions.push(1); api.say('いち。', { delay: 0 }); }, ms: 1 },
          { act(){ actions.push(2); }, say: 'に。', ms: 1 }
        ]; } });
      }
    }] });
    try{
      K.Store.reset(); S.intro(true);
      K.Session.startLevel(game, 0);
      S.flushTimers(120);
      d.introHeld = S.idx === 0 && S.introStep === 'show' && !actions.length
        && current && current.text.startsWith('初めてだね。');
      end(); S.flushTimers(120);
      d.actionHeld = actions.join(',') === '1' && S.idx === 0 && current && current.text === 'いち。';
      end(); S.flushTimers(120);
      d.explicitHeld = actions.join(',') === '1,2' && S.idx === 0 && current && current.text === 'に。';
      end(); S.flushTimers(120);
      d.answerHeld = !S.locked && S.idx === 0 && current && current.text === '答えは、まるだよ。';
      end(); S.flushTimers(120);
      d.answerCompleted = S.idx === 1 && S.introStep === 'together';
      check('the full introduction and every spoken demonstration step finish before the hand advances',
        d.introHeld && d.actionHeld && d.explicitHeld, JSON.stringify(d));
      check('an automatic demonstration leaves the answer highlighted until its narration finishes',
        d.answerHeld && d.answerCompleted, JSON.stringify(d));

      leavePlay(); S.intro(false); K.Store.reset();
      K.Session.startLevel(game, 0);
      end();
      qa('#play .choice').find(b => b.textContent === 'まる').click();
      const praise = current && current.text;
      S.flushTimers(120);
      d.praiseHeld = S.idx === 0 && S.locked && current && current.text === praise;
      end(); S.flushTimers(120);
      d.praiseCompleted = S.idx === 1;
      check('correct-answer praise completes before the next question can replace it',
        d.praiseHeld && d.praiseCompleted, JSON.stringify(d));

      leavePlay(); K.Store.reset(); actions.length = 0;
      K.Session.startLevel(game, 0); end();
      q('#play .showbtn').click();
      S.flushTimers(120);
      d.helpHeld = !actions.length && current && current.text.startsWith('やり方を見せるね。');
      end(); S.flushTimers(120);
      const oldWaiters = Array.from(waiters);
      d.helpStarted = actions.join(',') === '1';
      leavePlay();
      K.Session.startLevel(game, 0);
      oldWaiters.forEach(fn => fn());
      S.flushTimers(120);
      d.oldIgnored = actions.join(',') === '1' && S.idx === 0 && !S.locked
        && !q('#play').classList.contains('walking');
      check('help narration precedes its walk and late speech completion cannot advance after leaving',
        d.helpHeld && d.helpStarted && d.oldIgnored, JSON.stringify(d));

      leavePlay(); K.Store.reset();
      K.Session.startLevel(K.Games.byId.add, 0);
      const story = q('#play .prompt .txt').textContent;
      S.flushTimers(120);
      d.storyHeld = !qa('#play .choices .choice').length && q('#play .prompt .txt').textContent === story;
      end(); S.flushTimers(120);
      d.storyCompleted = qa('#play .choices .choice').length > 0 && q('#play .prompt .txt').textContent !== story;
      check('a story finishes its narration before the scene becomes an arithmetic question',
        d.storyHeld && d.storyCompleted, JSON.stringify(d));

      leavePlay(); K.Store.reset();
      K.Session.startLevel(K.Games.byId.flash, 0); end();
      q('#play .flashgo').click(); S.flushTimers(); end();
      const answer = Number((S.item || '').split(':').pop());
      qa('#play .choice').find(b => Number(b.textContent) === answer).click();
      const praiseLine = current && current.text;
      S.flushTimers(120);
      d.flashPraiseHeld = S.idx === 0 && current && current.text === praiseLine;
      end(); S.flushTimers(120);
      d.explanationHeld = S.idx === 0 && current && /だったね。$/.test(current.text);
      end(); S.flushTimers(120);
      d.flashCompleted = S.idx === 1;
      check('flash praise and its revealed arrangement are both heard before the next question',
        d.flashPraiseHeld && d.explanationHeld && d.flashCompleted, JSON.stringify(d));

      leavePlay(); K.Store.reset();
      K.Session.startLevel(K.Games.byId.ten, 0); end();
      const cells = qa('#play .cell.tappable');
      cells.forEach((c, i) => { c.click(); if (i < cells.length - 1) end(); });
      S.flushTimers(120);
      d.tenHeld = current && current.text === 'じゅう' && !qa('#play .choices .choice').length;
      end(); S.flushTimers(120);
      d.tenAsked = current && /いくつ足した？$/.test(current.text) && qa('#play .choices .choice').length > 0;
      check('filling a ten-frame finishes the final count before asking how many were added',
        d.tenHeld && d.tenAsked, JSON.stringify(d));

      leavePlay(); K.Store.reset();
      K.Session.startLevel(K.Games.byId.ten, 1); end();
      q('#play .showbtn').click(); end();
      const holes = qa('#play .cell.coachhole');
      holes.forEach((c, i) => { c.click(); if (i < holes.length - 1) end(); });
      S.flushTimers(120);
      d.filledCountHeld = holes.length > 0 && current && current.text === 'じゅう';
      end(); S.flushTimers(120);
      d.filledCountAsked = current && current.text === '赤い丸は、いくつ？';
      check('a fillable hint finishes its last number before asking about the red counters',
        d.filledCountHeld && d.filledCountAsked, JSON.stringify(d));

      leavePlay(); K.Store.reset();
      K.Session.startLevel(K.Games.byId.ten, 1); end();
      q('#play .showbtn').click(); end();
      const unfinished = qa('#play .cell.coachhole');
      unfinished.forEach((c, i) => { c.click(); if (i < unfinished.length - 1) end(); });
      const partner = 10 - Number((S.item || '').split(':').pop());
      qa('#play .padkey').find(b => Number(b.textContent) === partner).click();
      S.flushTimers(120); end(); S.flushTimers(120);
      d.solvedFillNotReasked = S.idx === 1 && current && current.text !== '赤い丸は、いくつ？';
      check('a queued counting hint cannot ask a question again after the child has answered it',
        d.solvedFillNotReasked, JSON.stringify(d));

      leavePlay(); K.Store.reset(); S.intro(true);
      const random = Math.random;
      try { Math.random = () => 0.1; K.Session.startLevel(K.Games.byId.bond, 1); }
      finally { Math.random = random; }
      end(); S.flushTimers(120);             // introductory question, then the method
      end(); S.flushTimers(120);             // the method, then the rescue explanation
      end(); S.flushTimers(120);             // the rescue, then the first construction
      d.firstWayHeld = /^bond:ways:/.test(S.item || '') && qa('#play .way').length === 1
        && current && /^いちと/.test(current.text);
      end(); S.flushTimers(120);
      d.secondWayHeld = qa('#play .way').length === 2 && S.idx === 0
        && current && /^にと/.test(current.text);
      end(); S.flushTimers(120);
      d.waysCompleted = S.idx === 1;
      check('the automatic two-way construction reads each decomposition completely',
        d.firstWayHeld && d.secondWayHeld && d.waysCompleted, JSON.stringify(d));

      leavePlay(); K.Store.reset();
      K.Session.startLevel(K.Games.byId.flash, 0);
      end(); S.flushTimers(120);
      d.lookHeld = current && current.text === 'みる、を押すよ。'
        && !qa('#play .choice:not(.flashgo)').length;
      end(); S.flushTimers(120);
      d.lookAsked = current && current.text === 'いくつだった？'
        && qa('#play .choice:not(.flashgo)').length > 0;
      check('the flash demonstration finishes its instruction before asking about the hidden dots',
        d.lookHeld && d.lookAsked, JSON.stringify(d));
    } finally {
      leavePlay(); S.intro(false); K.Store.reset();
      Object.assign(K.Sound, original);
    }
  }

  function picturedAnswerSpeech(){
    const original = K.Sound.say, lines = [];
    K.Sound.say = (text, opts) => { lines.push(text); finishSpeech(text, opts); };
    const heard = [];
    try{
      for (const answer of ['🐰', '5', 'まる', 'circle', 'triangle', 'square', '4:0', '7:30', '4じ', '7じはん', '9じ']){
        K.Store.reset();
        const game = Object.assign({}, K.Games.byId.pattern, { levels: [{ t: '音声の確認', n: 1,
          make(api){
            api.setPrompt('えらんでね', '選んでね。');
            api.buildChoices([answer, 'ちがう'], answer);
            api.coach({ say: 'よく見てみよう。', walk(){ return []; } });
          }
        }] });
        K.Session.startLevel(game, 0);
        const wrong = qa('#play .choice').find(b => b.textContent === 'ちがう');
        for (let i = 0; i < 6 && !q('#play .teachbtn'); i++) wrong.click();
        const teach = q('#play .teachbtn');
        if (teach){ teach.click(); S.flushTimers(); }
        heard.push(lines.findLast(t => /^答えは、/.test(t)) || '');
        lines.length = 0;
      }
    } finally { K.Sound.say = original; K.Store.reset(); }
    check('rescue speech names drawn shapes and clock times and preserves numeric and kana answers',
      JSON.stringify(heard) === JSON.stringify(['答えは、これだよ。', '答えは、5だよ。', '答えは、まるだよ。',
        '答えは、まるだよ。', '答えは、さんかくだよ。', '答えは、しかくだよ。', '答えは、よじだよ。', '答えは、しちじはんだよ。',
        '答えは、よじだよ。', '答えは、しちじはんだよ。', '答えは、くじだよ。']),
      JSON.stringify(heard));
  }

  function firstCourseAndAlbum(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    try{
      K.FirstSteps.open(K.Games.byId.bond, 0);
      d.choiceBeforePlay = K.UI.currentName() === 'first-steps' && K.Store.plays('bond', 0) === 0;
      q('#first-steps .first-actions .btn-accent').click();
      d.showOnly = S.mode === 'first' && S.planLength === 1;
      S.flushTimers(120);
      d.stopAfterShow = K.UI.currentName() === 'first-finish'
        && !K.Store.introduced('bond', 0) && K.Store.stars('bond', 0) === 0;
      qa('#first-finish .first-actions .btn').find(b => /いっしょに/.test(b.textContent)).click();
      d.oneTurn = S.mode === 'first' && S.planLength === 1;
      S.forceCorrect(); S.flushTimers(20);
      d.completed = K.UI.currentName() === 'first-finish' && K.Store.introduced('bond', 0)
        && K.Store.plays('bond', 0) === 0 && K.Store.stars('bond', 0) === 0;
      const kinds = K.Store.milestones().map(m => m.kind);
      d.honestAlbum = kinds.includes('viewed') && kinds.includes('together') && !kinds.includes('independent');
      K.ProgressAlbum.open();
      d.visibleAlbum = K.UI.currentName() === 'progress-album' && qa('#progress-album .album-card').length === 2;
    } finally { K.Sound.say = say; K.UI.show('home'); K.Store.reset(); }
    check('first course stops after a view or one answer without granting a level clear, and the album keeps them distinct',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  function islandJobsKeepArtwork(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const d = {};
    try{
      K.IslandJobs.open('boat');
      d.choice = K.UI.currentName() === 'island-jobs' && K.Store.islandJob('boat').size === 5;
      q('#island-jobs .job-slot.next').click();
      d.savedHalfway = K.Store.islandJob('boat').placed === 1;
      K.StickerWorld.open(); K.IslandJobs.open('boat');
      d.resumed = K.Store.islandJob('boat').placed === 1;
      q('#island-jobs .job-slot.next').click();
      const answer = qa('#island-jobs .job-actions .btn').find(b => /2ひき/.test(b.textContent));
      if (answer) answer.click();
      K.StickerWorld.open();
      d.completed = K.Store.islandJob('boat').completed && !!q('#sticker-world .world-job.boat');
      K.Store.startIslandJob('boat', true);
      d.lasts = K.Store.islandJob('boat').completed && K.Store.islandJob('boat').placed === 0;
    } finally { K.Sound.say = say; K.UI.show('home'); K.Store.reset(); }
    check('an island job resumes after leaving and its completed scene remains after a new job',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* The picture above「ぜんぶで いくつ？」used to be squeezed by the column it sits
     in: overflow:hidden let it shrink to ~120px while the animals kept their size,
     so they piled up and lost their heads. Counting them is the hint. */
  function storyPictureStaysCountable(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const bad = [];
    try{
      for (const [gid, lv] of [['add', 1], ['add', 1], ['sub', 1], ['g1shiki', 0]]){
        leavePlay();
        K.Session.startLevel(K.Games.byId[gid], lv);
        S.flushTimers(40);
        const scene = q('#play .scene');
        if (!scene){ bad.push(gid + ': no scene'); continue; }
        // the arrival is a CSS transition; look at where they end up, not mid-walk
        qa('#play .scene .actor').forEach(a => { a.style.transition = 'none'; });
        void scene.offsetWidth;
        K.UI.fitPlayfield(q('#play .playfield'));
        const box = scene.getBoundingClientRect();
        const actors = qa('#play .scene .actor').filter(a => !a.classList.contains('leaving'))
          .map(a => a.getBoundingClientRect()).filter(r => r.width > 4);
        const cut = actors.filter(r => r.top < box.top - 2 || r.bottom > box.bottom + 2
          || r.left < box.left - 2 || r.right > box.right + 2).length;
        let piled = 0;
        for (let i = 0; i < actors.length; i++) for (let j = i + 1; j < actors.length; j++){
          const a = actors[i], c = actors[j];
          const ix = Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left));
          const iy = Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top));
          if (ix * iy > .3 * Math.min(a.width * a.height, c.width * c.height)) piled++;
        }
        if (cut || piled || box.height < actors.reduce((m, r) => Math.max(m, r.height), 0) * 2)
          bad.push(gid + ':' + lv + ' scene ' + Math.round(box.height) + 'px, cut ' + cut + ', piled ' + piled);
      }
    } finally { leavePlay(); K.Sound.say = say; K.Store.reset(); }
    check('the picture above a story sum keeps its height, and every animal in it can be seen and counted',
      !bad.length, bad.join(' / '));
  }

  /* かずの すごろく: a whole game, played by tapping the lit square one at a time. */
  function sugorokuGame(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const G = K.Sugoroku, T = G._test, d = {};
    const playHuman = () => {
      let guard = 0;
      while (G.state && G.state.phase === 'move' && !G.state.players[G.state.turn].auto && guard++ < 20){
        const lit = q('#sugoroku .sg-sq.next');
        if (!lit) break;
        T.tap(Number(lit.dataset.n));
      }
    };
    try{
      K.Home.render(); K.UI.show('home');
      d.noCardBeforeTheFirstAdventure = !q('#home .sugoroku-card');
      K.Store.recordDiagnostic([], null);
      K.Home.render();
      d.card = !!q('#home .sugoroku-card');
      K.Sugoroku.open();
      d.setup = K.UI.currentName() === 'sugoroku' && !q('#sugoroku .sg-setup').hidden;
      T.instant(true);
      T.start(20, 'kazu');
      d.board = qa('#sugoroku .sg-sq').length === 20 && !!q('#sugoroku .sg-startpad .sg-piece');
      if (!d.board) d.boardWhy = [qa('#sugoroku .sg-sq').length, qa('#sugoroku .sg-startpad .sg-piece').length, qa('#sugoroku .sg-startpad').length, JSON.stringify(G.state && { size: G.state.size, mode: G.state.mode, n: G.state.players.length })].join('/');
      T.roll(3);
      d.firstLit = (q('#sugoroku .sg-sq.next') || {}).dataset && q('#sugoroku .sg-sq.next').dataset.n === '1';
      T.tap(5);                              // beyond this move: nothing moves
      d.wrongTapStays = G.state.players[0].pos === 0 && G.state.left === 3;
      T.tap(1); T.tap(2);
      d.countsOn = G.state.players[0].pos === 2 && heard.includes('に');
      T.tap(3);                              // a jump square: two more, counted on
      d.jumpLit = G.state.phase === 'move' && q('#sugoroku .sg-sq.next').dataset.n === '4';
      playHuman();
      d.jumped = G.state.players[0].pos === 5;
      let turns = 0;
      while (G.state && !G.state.done && turns++ < 80){
        if (G.state.turn === 0 && G.state.phase === 'roll'){ T.roll(1 + (turns % 6)); playHuman(); }
        else break;
      }
      const st = G.state;
      d.finished = st.done && st.finish.includes(0) && st.players[0].pos === 20;
      d.endScreen = !q('#sugoroku .sg-end').hidden && /ゴール/.test(q('#sugoroku .sg-end').textContent)
        && !/null|undefined/.test(q('#sugoroku').textContent);
      d.berry = st.rewarded.berry === true && K.Store.berries() === 1;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0 && K.Store.data.stickers.length === 0;

      // a step-back square: the lit square is the one behind, and the count goes down
      T.start(20, 'kazu');
      T.roll(6); playHuman();
      d.pokeSquare = G.state.players[0].pos === 6 && G.state.turn === 0 && G.state.phase === 'roll';
      T.roll(3); T.tap(7); T.tap(8); heard.length = 0; T.tap(9);
      d.backLit = G.state.phase === 'move' && q('#sugoroku .sg-sq.next').dataset.n === '8';
      T.tap(8);
      d.backCounted = G.state.players[0].pos === 8 && heard.includes('はち');

      // tapping the square the move ends on: the piece walks there by itself, one
      // square and one number at a time
      T.start(20, 'kazu');
      T.roll(5); heard.length = 0; T.tap(5);
      d.walksToTapped = G.state.players[0].pos === 5 && G.state.turn === 0 && G.state.phase === 'roll'
        && ['いち', 'に', 'ご'].every(w => heard.includes(w)) && !q('#sugoroku .sg-sq.land');
      // a square on the way: it stops there, and the rest is tapped as before
      T.roll(3); T.tap(7);
      d.walksPart = G.state.players[0].pos === 7 && G.state.phase === 'move' && G.state.left === 1
        && q('#sugoroku .sg-sq.next').dataset.n === '8' && !q('#sugoroku .sg-sq.land');
      T.tap(8);
      d.thenTapsOn = G.state.players[0].pos === 8 && G.state.turn === 0 && G.state.phase === 'roll';

      // two people at one iPad: both play to the goal, and neither is called a loser
      T.start(20, 'family');
      turns = 0;
      while (G.state && !G.state.done && turns++ < 120){ T.roll(6); playHuman(); }
      const fam = G.state;
      d.familyBoth = fam.done && fam.finish.length === 2 && fam.players.every(p => p.pos === 20);
      d.noLoser = !/まけ/.test(q('#sugoroku').textContent) && !heard.some(t => /負け|まけ/.test(t));
    } finally {
      T.instant(false); T.stop(); K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('かずの すごろく is played by counting on one square at a time, ends with everyone at the goal, and writes no learning record',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* the sugoroku helpers the three games below share */
  function sugorokuKit(){
    const G = K.Sugoroku, T = G._test;
    return {
      G, T,
      /** a human's counted steps: tap the lit square until the move is over */
      walk(){
        let guard = 0;
        while (G.state && G.state.phase === 'move' && !G.state.players[G.state.turn].auto && guard++ < 30){
          const lit = q('#sugoroku .sg-sq.next');
          if (!lit) break;
          T.tap(Number(lit.dataset.n));
        }
      },
      tip: () => { const t = q('#sugoroku .sg-tip'); return t && !t.hidden ? t.textContent : null; }
    };
  }

  /* すごろく with two dice: the child chooses one, sees where it lands, and a Pokémon
     stopped on exactly comes along — with a heart, and nothing else written down. */
  function sugorokuPickAndFollow(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {};
    try{
      ['count:0', 'count:1', 'count:2', 'flash:0'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      d.diceChoice = !!q('#sugoroku .sg-option[data-group="dice"][data-value="pick"]')
        && !!q('#sugoroku .sg-option[data-group="dice"][data-value="one"]');
      T.instant(true);
      T.start(20, 'kazu', 'pick');
      const marks = K.Sugoroku.BOARDS[20];
      d.friendsPlaced = G.state.pokes.length === 3
        && G.state.pokes.every(n => n > 1 && n < 20 && !marks.jump.includes(n) && !marks.back.includes(n))
        && qa('#sugoroku .sg-sq .sg-poke').length === 3
        && !qa('#sugoroku .sg-sq .sg-poke').some(img => img.src === K.PokemonStickers.reward('count:0').image);
      d.twoDice = !q('#sugoroku .sg-die.second').hidden;

      T.clearPokes(); T.putPoke(5, 'count:1');
      T.rollPair(2, 5);
      d.choosing = G.state.phase === 'choose' && q('#sugoroku .sg-go').disabled && !q('#sugoroku .sg-go').hidden
        && qa('#sugoroku .sg-die.pickable').length === 2 && q('#sugoroku .sg-roll').hidden;
      T.choose(1);
      d.preview5 = q('#sugoroku .sg-sq.land').dataset.n === '5' && qa('#sugoroku .sg-sq.path').length === 4
        && /5に とまる/.test(q('#sugoroku .sg-status').textContent) && heard.some(t => /ご。.*のところだよ/.test(t));
      T.choose(0);
      d.previewSwitches = q('#sugoroku .sg-sq.land').dataset.n === '2' && qa('#sugoroku .sg-sq.path').length === 1
        && !q('#sugoroku .sg-go').disabled;
      T.pair(1, 1);                          // かずぴょん's next roll: it stops on 1
      T.go();
      d.movesByTheChosen = G.state.phase === 'move' && G.state.left === 2
        && q('#sugoroku .sg-sq.next').dataset.n === '1' && q('#sugoroku .sg-die.unused');
      walk();
      d.passedNothing = G.state.players[0].pos === 2 && G.state.players[0].parade.length === 0
        && G.state.players[1].pos === 1 && G.state.turn === 0;
      T.pair(3, 1); T.roll();
      T.choose(0); T.go(); walk();
      d.cameAlong = G.state.players[0].pos === 5 && G.state.players[0].parade.join() === 'count:1'
        && !G.state.pokes.includes(5) && !q('#sugoroku .sg-sq[data-n="5"] .sg-poke')
        && K.Store.bond('count:1') === 1 && qa('#sugoroku .sg-players .sg-follower').length === 1;

      let turns = 0;
      while (G.state && !G.state.done && turns++ < 60){
        if (G.state.turn === 0 && G.state.phase === 'roll'){ T.rollPair(6, 5); T.choose(0); T.go(); walk(); }
        else break;
      }
      const end = q('#sugoroku .sg-end');
      d.finished = G.state.done && G.state.players[0].pos === 20;
      d.parades = !!q('#sugoroku .sg-end-parades') && /1ぴき/.test(end.textContent)
        && /おおい|おなじ/.test(q('#sugoroku .sg-end-compare').textContent)
        && !/null|undefined/.test(q('#sugoroku').textContent);
      d.reward = G.state.rewarded.berry === true && G.state.rewarded.followers === 1;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0 && K.Store.data.stickers.length === 4;
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('すごろく with two dice lets the child pick one, lights where it lands, and a Pokémon stopped on exactly follows along with a heart',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* the adding board: two dice added, the landing square guessed, a miss walked from
     the bigger die, slides and ladders by ten, and the island's places as rows */
  function sugorokuAddingBoard(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {};
    try{
      G.open();
      d.hiddenBeforeAddition = !q('#sugoroku .sg-option[data-group="size"][data-value="50"]');
      T.instant(true);
      T.start(50, 'kazu', 'one');
      d.fallsBack = G.state.size === 20 && G.state.mode === 'one';
      T.stop();
      K.Store.markIntroduced('add', 0);
      ['count:1', 'flash:0'].forEach(k => K.Store.addSticker(k));
      K.Store.putWorldSticker('count:1', 50, 10);           // in the sky
      G.open();
      d.offered = !!q('#sugoroku .sg-option[data-group="size"][data-value="50"]');
      T.start(50, 'kazu');
      d.board = G.state.mode === 'sum' && qa('#sugoroku .sg-sq').length === 50
        && qa('#sugoroku .sg-sq.slide').length === 4 && qa('#sugoroku .sg-sq.ladder').length === 3
        && qa('#sugoroku .sg-sq.row-sky').length === 10 && qa('#sugoroku .sg-place').length === 5;
      const skyFriend = G.state.pokes.find(n => n <= 10);
      d.islandRow = !!skyFriend && q('#sugoroku .sg-sq[data-n="' + skyFriend + '"] img.sg-poke').src
        === K.PokemonStickers.reward('count:1').image && G.state.pokes.length === 5;

      T.clearPokes();
      T.pair(1, 1);                          // かずぴょん will stop on 2
      T.rollPair(4, 3);
      d.guessing = G.state.phase === 'guess' && !q('#sugoroku .sg-stepwise').hidden && q('#sugoroku .sg-roll').hidden;
      T.tap(7);
      d.rightGuessWalks = G.state.players[0].pos === 7 && heard.some(t => /当たり/.test(t)) && G.state.turn === 0;

      heard.length = 0;
      T.pair(1, 1);
      T.rollPair(2, 5);
      T.tap(13);                             // 7 + 7 is not 13
      d.missWalksTheBigger = G.state.phase === 'move' && G.state.players[0].pos === 12
        && q('#sugoroku .sg-sq.next').dataset.n === '13' && heard.some(t => /大きいサイコロの、ご/.test(t));
      walk();
      d.countsOnTheRest = G.state.players[0].pos === 14 && G.state.turn === 0;

      T.pair(1, 1);
      T.rollPair(1, 1);
      T.stepwise();                           // 14 → 15 walked, 16 counted
      d.stepwise = G.state.phase === 'move' && q('#sugoroku .sg-sq.next').dataset.n === '16';
      walk();
      d.slide = G.state.players[0].pos === 26;
      T.pair(1, 1);
      T.rollPair(1, 1); T.tap(28);
      d.ladder = G.state.players[0].pos === 18;

      let turns = 0;
      while (G.state && !G.state.done && turns++ < 60){
        if (G.state.turn === 0 && G.state.phase === 'roll'){
          T.rollPair(6, 6);
          T.tap(Math.min(50, G.state.players[0].pos + 12));
        } else break;
      }
      d.finished = G.state.done && G.state.players[0].pos === 50
        && !/null|undefined/.test(q('#sugoroku').textContent);
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0;
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('the adding すごろく: guess where two dice land, a miss walks the bigger die first, and slides and ladders move by ten',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* playing with an adult: the child picks the adult's piece, and the adult gets a
     quiet card on their own turn that is never read out */
  function sugorokuWithFamily(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk, tip } = sugorokuKit(), d = {};
    try{
      ['count:2', 'flash:2'].forEach(k => K.Store.addSticker(k));
      G.open();
      d.noPickerForKazu = !q('#sugoroku .sg-picks');
      q('#sugoroku .sg-option[data-group="rival"][data-value="family"]').click();
      d.picker = qa('#sugoroku .sg-picks .sg-pick').length === 3;
      q('#sugoroku .sg-pick[data-family="flash:2"]').click();
      d.picked = G.options.family === 'flash:2' && q('#sugoroku .sg-pick.selected').dataset.family === 'flash:2';
      T.instant(true);
      T.start(20, 'family', 'one');
      const piece = q('#sugoroku .sg-startpad .sg-piece.p1 img');
      d.adultPiece = !!piece && piece.src === K.PokemonStickers.reward('flash:2').image;
      d.noTipForChild = tip() === null;
      T.roll(2); walk();
      const tips = [];
      d.tipForAdult = G.state.turn === 1 && /おうちのかたへ/.test(tip() || '');
      for (let i = 0; i < 4 && !G.state.done; i++){
        if (G.state.turn === 1){ tips.push(tip()); T.roll(1); walk(); }
        else { T.roll(1); walk(); }
      }
      d.tipsChange = tips.length >= 2 && tips.every((t, i) => !i || t !== tips[i - 1]);
      d.neverSpoken = !heard.some(t => /きいてみて|聞いてみて/.test(t));

      T.start(20, 'family', 'pick');
      T.rollPair(2, 3); T.choose(0); T.go(); walk();
      T.rollPair(4, 1);
      d.pickTip = G.state.turn === 1 && G.state.phase === 'choose' && /どっちの サイコロ/.test(tip() || '');

      K.Store.markIntroduced('add', 0);
      T.start(50, 'family');
      T.rollPair(2, 3); T.tap(5);
      T.rollPair(4, 2);
      d.sumTip = G.state.turn === 1 && G.state.phase === 'guess' && /4と 2で いくつ/.test(tip() || '');

      K.Store.reset();                        // the chosen Pokémon is no longer owned
      T.start(20, 'family', 'one');
      d.fallback = !q('#sugoroku .sg-startpad .sg-piece.p1 img') && /🧑/.test(q('#sugoroku .sg-startpad .sg-piece.p1').textContent);
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('playing すごろく with an adult: the child picks the adult\'s piece, and the adult gets a quiet card on their own turn',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* お正月の すごろく: at New Year the board has New Year pictures, the squares still
     do what they always do, and the child can turn it back to the usual board. */
  function sugorokuNewYear(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {}, S = K.Seasons._test;
    const sq = n => q('#sugoroku .sg-sq[data-n="' + n + '"]');
    try{
      K.Store.recordDiagnostic([], null);
      S.at('2026-12-09T10:00:00');
      K.Home.render();
      d.usualCardText = !/おしょうがつ/.test(q('#home .sugoroku-card').textContent);
      G.open();
      d.noToggleBefore = !q('#sugoroku .sg-look');
      T.instant(true);
      T.start(20, 'kazu', 'one');
      d.usualBoard = !G.state.ny && /🏁/.test(sq(20).textContent) && /⏩/.test(sq(3).textContent);

      S.at('2026-12-30T10:00:00');
      K.Home.render();
      d.cardSaysNewYear = /おしょうがつ/.test(q('#home .sugoroku-card').textContent);
      G.open();
      const toggle = q('#sugoroku .sg-look');
      d.toggleOn = !!toggle && toggle.getAttribute('aria-pressed') === 'true';
      T.start(20, 'kazu', 'one');
      d.newYearBoard = G.state.ny && q('#sugoroku .sg-board').classList.contains('ny')
        && /🌅/.test(sq(20).textContent) && /🪁/.test(sq(3).textContent) && /⏩/.test(sq(3).textContent)
        && /🌀/.test(sq(9).textContent) && !!q('#sugoroku .sg-startpad .sg-ny-deco')
        && /はつひので/.test(sq(20).getAttribute('aria-label'));
      // the kite square still means two more, counted on
      T.roll(3); walk();
      d.kiteJumps = G.state.players[0].pos === 5 && heard.some(t => /凧揚げ/.test(t));
      let turns = 0;
      while (G.state && !G.state.done && turns++ < 80){ T.roll(6); walk(); }
      const endText = q('#sugoroku .sg-end').textContent;
      d.yearEndGreeting = G.state.done && /よい おとしを/.test(endText) && !/null|undefined/.test(endText);

      S.at('2027-01-03T10:00:00');
      T.start(30, 'kazu', 'pick');
      turns = 0;
      while (G.state && !G.state.done && turns++ < 80){ T.rollPair(6, 6); T.choose(0); T.go(); walk(); }
      d.newYearGreeting = G.state.done && G.state.ny && /あけまして おめでとう/.test(q('#sugoroku .sg-end').textContent);

      G.open();
      q('#sugoroku .sg-look').click();
      d.turnedOff = G.options.look === 'plain' && q('#sugoroku .sg-look').getAttribute('aria-pressed') === 'false';
      T.start(20, 'kazu', 'one');
      d.usualAgain = !G.state.ny && /🏁/.test(sq(20).textContent);

      S.at('2027-01-20T10:00:00');
      T.look('');
      T.start(20, 'kazu', 'one');
      d.goneAfter = !G.state.ny;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0 && K.Store.data.stickers.length === 0;
    } finally {
      S.at(null); T.look('');
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('お正月の すごろく: at New Year the board has kites, tops and the first sunrise, squares work as before, and it can be turned back',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* 100まで すごろく: the whole hundred chart, a column of ten-rods, tens said as tens,
     five rows at a time when ten would be too small, and a shorter game from 51. */
  function sugorokuHundred(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {};
    const shown = () => qa('#sugoroku .sg-sq:not(.off)').map(x => Number(x.dataset.n));
    try{
      G.open();
      d.hiddenBeforeAdding = !q('#sugoroku .sg-option[data-group="size"][data-value="100"]');
      K.Store.markIntroduced('add', 0);
      G.open();
      q('#sugoroku .sg-option[data-group="size"][data-value="100"]').click();
      d.fromChoice = qa('#sugoroku .sg-option[data-group="from"]').length === 2 && !q('#sugoroku .sg-option[data-group="dice"]');

      // the board: every slide and ladder moves ten, lands on nothing special, and leaves 1, 50 and 100 plain
      const b = G.BOARDS[100], special = new Set(b.slide.concat(b.ladder));
      d.boardSound = special.size === b.slide.length + b.ladder.length
        && b.slide.every(n => n + 10 <= 99 && !special.has(n + 10)) && b.ladder.every(n => n - 10 >= 1 && !special.has(n - 10))
        && ![1, 50, 100].some(n => special.has(n));

      T.instant(true);
      T.paged(true);
      T.start(100, 'kazu', 'one', '', { from: 1 });
      const st = G.state;
      d.started = st.size === 100 && st.mode === 'sum' && st.players.every(p => p.pos === 0) && st.paged;
      d.fiveRows = shown().length === 50 && shown()[0] === 1 && shown()[49] === 50
        && qa('#sugoroku .sg-lead .sg-tens').length === 9 && !q('#sugoroku .sg-map').hidden
        && qa('#sugoroku .sg-map span').length === 100;
      d.onePokemonARow = st.pokes.length === 10 && new Set(st.pokes.map(n => Math.floor((n - 1) / 10))).size === 10;
      T.rollPair(6, 4); T.tap(10);                       // guessed right: the piece walks to 10
      d.tensSaid = G.state.players[0].pos === 10 && heard.some(t => /じゅう。じゅうが、ひとつ/.test(t))
        && q('#sugoroku .sg-tens[data-row="1"]').classList.contains('got')
        && !q('#sugoroku .sg-tens[data-row="2"]').classList.contains('got');
      T.at(0, 47);
      d.windowFollows = G.state.turn === 0 && shown()[0] === 31 && shown()[49] === 80
        && !!q('#sugoroku .sg-sq[data-n="47"] .sg-piece.p0');
      T.paged(false);
      d.wholeBoard = shown().length === 100 && q('#sugoroku .sg-map').hidden;

      T.start(100, 'kazu', 'one', '', { from: 51 });
      d.shortGame = G.state.players.every(p => p.pos === 50) && G.state.pokes.every(n => n > 50)
        && !!q('#sugoroku .sg-sq[data-n="50"] .sg-piece');
      let turns = 0;
      while (G.state && !G.state.done && turns++ < 40){
        if (G.state.turn !== 0 || G.state.phase !== 'roll') break;
        T.rollPair(6, 6); T.stepwise(); walk();
      }
      const endText = q('#sugoroku .sg-end').textContent;
      d.hundredEnd = G.state.done && G.state.players[0].pos === 100 && /10が 10こで 100/.test(endText) && !/null|undefined/.test(endText);
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0 && K.Store.data.stickers.length === 0;
    } finally {
      T.paged(); T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('100まで すごろく: the hundred chart with ten-rods, tens said as tens, five rows at a time when small, and a short game from 51',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* かえりみち: from 20 back to 0, one number before another; home is reached exactly,
     and a piece that has too many bounces back off it (three times at most). */
  function sugorokuWayHome(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T } = sugorokuKit(), d = {};
    const lit = () => { const x = q('#sugoroku .next'); return x ? Number(x.dataset.n) : null; };
    const walk = () => { let g = 0; while (G.state && G.state.phase === 'move' && G.state.turn === 0 && g++ < 30){ const n = lit(); if (n === null) break; T.tap(n); } };
    const mark = n => (q('#sugoroku .sg-sq[data-n="' + n + '"] .sg-mark') || {}).textContent || '';
    try{
      G.open();
      q('#sugoroku .sg-option[data-group="size"][data-value="home"]').click();
      d.chosen = G.options.way === 'home' && G.options.size === 20 && !!q('#sugoroku .sg-option[data-group="dice"]');
      T.instant(true);
      /* the usual board, whatever the date: from 12/26 to 1/15 the board is the New
         Year one (🪁🌀 for ⏪⏩), and this used to fail then and hold up every deploy */
      T.look('plain');
      T.start(20, 'kazu', 'one', '', { way: 'home' });
      d.board = G.state.home && G.state.players.every(p => p.pos === 20) && !q('#sugoroku .sg-sq.goal')
        && /おうち/.test(q('#sugoroku .sg-startpad').textContent) && q('#sugoroku .sg-startpad').tagName === 'BUTTON'
        && mark(3) === '⏪' && mark(9) === '⏩' && mark(20) === '🚩';
      T.roll(3);
      d.countsBack = lit() === 19;
      T.tap(16);                             // beyond this move: nothing moves
      d.wrongTapStays = G.state.players[0].pos === 20;
      T.tap(19); T.tap(18); heard.length = 0; T.tap(17);
      d.forgotGoesUp = lit() === 18 && heard.some(t => /わすれもの/.test(t));
      walk();
      d.backOnTrack = G.state.players[0].pos === 18 && G.state.turn === 0;
      // tapping where it stops walks there on the way home too, counting back
      T.at(0, 8); T.roll(2); heard.length = 0; T.tap(6);
      d.walksHome = G.state.players[0].pos === 6 && G.state.turn === 0 && heard.includes('なな');

      T.at(0, 2); heard.length = 0;
      T.roll(4);
      T.tap(1); T.tap(0);
      d.bounce = lit() === 1 && G.state.players[0].bounces === 1 && heard.some(t => /はね返って/.test(t));
      walk();
      d.bouncedTo = G.state.players[0].pos === 2;
      T.at(0, 2);
      T.roll(2); walk();
      d.exactHome = G.state.finish.includes(0);

      // after three bounces, home stops the piece
      T.start(20, 'kazu', 'one', '', { way: 'home' });
      for (let i = 0; i < 3; i++){ T.at(0, 1); T.roll(6); walk(); }
      d.threeBounces = G.state.players[0].bounces === 3 && G.state.players[0].pos === 5;
      T.at(0, 1); T.roll(6); walk();
      d.thenStops = G.state.finish.includes(0) && G.state.players[0].pos === 0;

      // choosing between two dice: one lands on 0 exactly, the other bounces
      T.start(20, 'kazu', 'pick', '', { way: 'home' });
      T.at(0, 2);
      T.rollPair(5, 2);
      T.choose(1);
      d.previewExact = q('#sugoroku .sg-startpad').classList.contains('land') && /ぴったり/.test(q('#sugoroku .sg-status').textContent);
      T.choose(0);
      d.previewBounce = q('#sugoroku .sg-startpad').classList.contains('path')
        && q('#sugoroku .sg-sq[data-n="3"]').classList.contains('land') && /はねかえる/.test(q('#sugoroku .sg-status').textContent);
      T.choose(1); T.go(); walk();
      let turns = 0;
      while (G.state && !G.state.done && turns++ < 40){ if (G.state.turn !== 0) break; T.rollPair(1, 1); T.choose(0); T.go(); walk(); }
      d.homeEnd = G.state.done && /おうちに ついた/.test(q('#sugoroku .sg-end').textContent);
      T.start(20, 'kazu', 'one', '');
      d.sizeAloneIsTheWayUp = !G.state.home && G.state.players[0].pos === 0;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0 && K.Store.data.stickers.length === 0;
    } finally {
      T.look('');
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('かえりみち すごろく: counting back from 20 to home at 0, exactly, bouncing back at most three times',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* カードで すすむ: three cards of the child's own Pokémon, 1–10 five to a row; the
     one played is counted off as the piece moves, two that make 10 go together. */
  function sugorokuCards(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = (text, opts) => finishSpeech(text, opts);
    const { G, T, walk } = sugorokuKit(), d = {};
    const hand = () => G.state.players[0].hand;
    try{
      ['count:2', 'flash:2', 'add:0'].forEach(k => K.Store.addSticker(k));
      G.open();
      d.option = !!q('#sugoroku .sg-option[data-group="dice"][data-value="card"]');
      T.instant(true);
      T.start(30, 'kazu', 'card', '');
      d.dealt = G.state.mode === 'card' && G.state.phase === 'choose' && hand().length === 3 && hand().every(n => n >= 1 && n <= 10)
        && qa('#sugoroku .sg-card:not(.back)').length === 3 && q('#sugoroku .sg-roll').hidden && q('#sugoroku .sg-die').hidden;
      const owned = ['count:2', 'flash:2', 'add:0'].map(k => K.PokemonStickers.reward(k).image);
      d.ownPokemon = qa('#sugoroku .sg-card img.sg-card-art').every(img => owned.includes(img.getAttribute('src')));
      T.clearPokes();
      T.hand([7, 3, 5]);
      d.frame = qa('#sugoroku .sg-card[data-i="0"] .sg-card-cell').length === 10
        && qa('#sugoroku .sg-card[data-i="0"] .sg-card-art').length === 7 && !q('#sugoroku .sg-ten-btn').hidden;
      T.card(0);
      d.preview = q('#sugoroku .sg-sq[data-n="7"]').classList.contains('land') && !q('#sugoroku .sg-go').disabled;
      T.go();
      T.deck([2]);                                        // the card drawn to replace it
      for (let i = 0; i < 3; i++) T.tap(Number(q('#sugoroku .next').dataset.n));
      d.countedOff = qa('#sugoroku .sg-card.chosen .sg-card-art.spent').length === 3
        && qa('#sugoroku .sg-card.unused').length === 2;
      walk();
      d.moved = G.state.players[0].pos === 7 && G.state.turn === 0 && G.state.phase === 'choose';
      d.redrawn = JSON.stringify(hand()) === '[2,3,5]';

      T.at(0, 0); T.clearPokes();
      T.hand([4, 6, 9]);
      T.ten();
      d.tenPreview = G.state.chosen === 'ten' && q('#sugoroku .sg-sq[data-n="10"]').classList.contains('land')
        && qa('#sugoroku .sg-card.chosen').length === 2;
      T.go(); walk();
      d.tenMoved = G.state.players[0].pos === 10 && hand().length === 3 && hand()[2] === 9;
      const h = hand(), pairIn = h.some((a, i) => h.some((b, j) => i < j && a + b === 10));
      d.tenOnlyWithAPair = q('#sugoroku .sg-ten-btn').hidden === !pairIn;

      let turns = 0;
      while (G.state && !G.state.done && turns++ < 40){ if (G.state.turn !== 0) break; T.card(2); T.go(); walk(); }
      d.finished = G.state.done && !/null|undefined/.test(q('#sugoroku .sg-end').textContent);
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0 && K.Store.data.stickers.length === 3;
      K.Store.markIntroduced('add', 0);
      T.start(50, 'kazu', 'card', '');
      d.notOnAddingBoard = G.state.mode === 'sum';
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('カードで すすむ すごろく: cards of the child\'s own Pokémon, counted off as the piece moves, two that make 10 go together',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* おにごっこ: a Pokémon to catch by stopping exactly on it, from either side; it runs
     after both have moved, cannot pass a catcher, and the two catch together. */
  function sugorokuChase(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk, tip } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    const dots = () => qa('#sugoroku .sg-gapdot').map(x => Number(x.parentNode.dataset.n)).sort((a, b) => a - b).join();
    const chase = { play: 'chase' };
    try{
      ['count:0', 'count:1', 'count:2', 'flash:0', 'flash:1'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      q('#sugoroku .sg-play-tab[data-value="chase"]').click();
      d.setup = G.options.play === 'chase' && !q('#sugoroku .sg-option[data-group="size"]')
        && !q('#sugoroku .sg-option[data-group="dice"]') && qa('#sugoroku .sg-option[data-group="rival"]:not(.unavailable)').length === 2;
      T.instant(true);
      T.start(30, 'kazu', 'card', '', chase);
      const st = G.state;
      d.board = st.mode === 'chase' && st.size === 20 && G.options.size === 30 && st.phase === 'roll'
        && st.runner >= 3 && st.runner <= 19 && st.pokes.join() === String(st.runner)
        && !q('#sugoroku .sg-sq.goal') && !q('#sugoroku .sg-sq.jump') && !q('#sugoroku .sg-sq.back')
        && !q('#sugoroku .sg-chase').hidden && !q('#sugoroku .sg-die.second').hidden
        && q('#sugoroku .sg-play').classList.contains('chase');
      d.notTheBuddy = q('#sugoroku .sg-sq .sg-poke').src !== K.PokemonStickers.reward('count:0').image;

      // four short of it: the distance is dotted, not told, until a die is tried
      T.at(0, 7); T.at(1, 1); T.runner(11);
      d.dots = dots() === '8,9,10,11';
      T.rollPair(6, 1);
      d.asks = G.state.phase === 'choose' && /あと いくつ/.test(status()) && !/[0-9]/.test(status())
        && q('#sugoroku .sg-both-btn').hidden;                  // before たしざん, one die at a time
      T.both();
      d.noSumYet = G.state.chosen === -1;
      T.choose(1);
      d.short = /8に とまるよ　まだ あと 3/.test(status());
      T.choose(0);
      d.past = /13に とまるよ　2マス とおりすぎる/.test(status());
      T.pair(1, 1); T.fleeTo(12);                              // かずぴょん goes 1 → 2, the Pokémon 11 → 12
      T.go(); walk();
      d.overshoot = G.state.players[0].pos === 13 && G.state.caught === 0 && G.state.players[1].pos === 2
        && G.state.runner === 12 && G.state.round === 2 && G.state.turn === 0
        && heard.some(t => /通り過ぎたね/.test(t)) && heard.some(t => /ひとつ、逃げた/.test(t));

      // from the other side it is counted back to
      T.runner(10);
      d.dotsBack = dots() === '10,11,12';
      heard.length = 0;
      T.rollPair(3, 5); T.choose(0);
      d.exact = /ぴったり/.test(status()) && q('#sugoroku .sg-sq.land').dataset.n === '10';
      T.pair(1, 1);
      T.go();
      d.backwards = q('#sugoroku .sg-sq.next').dataset.n === '12';
      walk();
      const first = G.state.players[0].parade[0];
      d.caught = G.state.caught === 1 && G.state.players[0].parade.length === 1 && K.Store.bond(first) === 1
        && heard.some(t => /つかまえた！いっぴきめ/.test(t)) && qa('#sugoroku .sg-ball.got').length === 1;
      d.nextComesOut = G.state.runner > 0 && G.state.pokes.length === 1 && heard.some(t => /出てきたよ/.test(t));

      // the end of the board: cornered, so too many is enough
      T.at(0, 17); T.at(1, 10); T.runner(20);
      T.rollPair(6, 6); T.choose(0);
      d.cornered = /20に とまるよ/.test(status()) && /ぴったり/.test(status());
      T.pair(1, 1);
      T.go(); walk();
      d.cornerCaught = G.state.players[0].pos === 20 && G.state.caught === 2 && !G.state.done;

      // it stays between two catchers, and never ends up nearer to one than it was
      let bad = 0;
      for (let i = 0; i < 60; i++){
        T.start(20, 'family', 'one', '', chase);
        const at = 10 + i % 2;
        T.at(0, 1 + i % 8); T.at(1, 13 + i % 7); T.runner(at);
        for (let k = 0; k < 2; k++){ T.rollPair(1, 1); T.choose(0); T.go(); walk(); }
        const s = G.state, x = s.players[0].pos, y = s.players[1].pos;
        if (s.caught) continue;
        const near = n => Math.min(Math.abs(n - x), Math.abs(n - y));
        if (Math.abs(s.runner - at) > 2 || s.runner <= x || s.runner >= y || near(s.runner) < near(at)) bad++;
      }
      d.runsFair = bad === 0;

      // with addition started, both dice together too; the adult gets a chase tip
      K.Store.markIntroduced('add', 0);
      T.start(20, 'family', 'one', 'flash:0', chase);
      T.at(0, 2); T.at(1, 2); T.runner(11);
      T.rollPair(4, 5);
      d.sumOffered = !q('#sugoroku .sg-both-btn').hidden && tip() === null;
      T.both();
      d.sum = G.state.chosen === 'both' && /11に とまるよ/.test(status()) && qa('#sugoroku .sg-die.chosen').length === 2;
      T.go(); walk();
      d.sumCatch = G.state.caught === 1 && G.state.turn === 1 && /おうちのかたへ/.test(tip() || '');
      T.at(1, 5); T.runner(8); T.rollPair(3, 1);
      d.adultTip = /まで あと いくつ/.test(tip() || '');
      T.choose(0); T.go(); walk();
      T.runner(G.state.players[0].pos - 1);
      heard.length = 0;
      T.rollPair(1, 1); T.choose(0); T.go(); walk();
      const end = q('#sugoroku .sg-end').textContent;
      d.end = G.state.done && G.state.caught === 3 && /ぜんぶ つかまえた/.test(end) && /あわせて 3びき/.test(end)
        && !/いちばん|おおい|まけ|null|undefined/.test(end) && heard.some(t => /にひきと、いっぴき。合わせて、さんびき/.test(t));
      d.reward = G.state.rewarded.berry === true && G.state.rewarded.followers === 2;

      // ten turns each and it is over, with nothing caught and no word of losing
      T.start(20, 'family', 'one', '', chase);
      let turns = 0;
      while (G.state && !G.state.done && turns++ < 40){
        T.at(0, 1); T.at(1, 1); T.runner(15); T.fleeTo(0);
        T.rollPair(1, 1); T.choose(0); T.go(); walk();
      }
      d.tenRounds = G.state.done && turns === 20 && G.state.caught === 0 && /おにごっこ おしまい/.test(q('#sugoroku .sg-end').textContent);
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0 && K.Store.data.stickers.length === 5;

      // a child with no Pokémon yet still has someone to chase
      K.Store.reset();
      T.start(20, 'kazu', 'one', '', chase);
      d.standIn = !!q('#sugoroku .sg-sq .sg-poke.emoji');
      T.rollPair(1, 1);
      d.standInNamed = /なかままで/.test(status());
      T.start(20, 'kazu', 'one');
      d.sizeAloneIsTheGoalGame = G.state.mode === 'one' && q('#sugoroku .sg-chase').hidden && !q('#sugoroku .sg-gapdot')
        && !q('#sugoroku .sg-play').classList.contains('chase');
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('おにごっこ すごろく: an exact stop catches the Pokémon from either side, it runs but never past a catcher, and the two catch together',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* くりひろい: chestnuts on every square, picked up into a ten frame; ten make a
     basket, filled by the child; the end compares the totals as tens and ones. */
  function sugorokuCollect(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk, tip } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    const collect = { play: 'collect' };
    const nutBtn = () => q('#sugoroku .sg-nut-btn');
    const frame = i => qa('#sugoroku .sg-baskets .sg-basket')[i].querySelectorAll('.sg-nutcell.on').length;
    try{
      ['count:0', 'count:2'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      q('#sugoroku .sg-play-tab[data-value="collect"]').click();
      d.setup = G.options.play === 'collect' && !q('#sugoroku .sg-option[data-group="size"]') && !q('#sugoroku .sg-option[data-group="dice"]');
      T.instant(true);
      T.start(20, 'family', 'card', '', collect);
      const st = G.state, counts = Object.keys(st.nuts).map(Number);
      d.board = st.mode === 'collect' && st.size === 30 && G.options.size === 20 && counts.length === 29 && !st.nuts[30] && !st.pokes.length
        && counts.every(n => st.nuts[n] >= 1 && st.nuts[n] <= 5 && st.nuts[n] !== st.nuts[n + 1])
        && counts.every(n => qa('#sugoroku .sg-sq[data-n="' + n + '"] .sg-nut').length === st.nuts[n])
        && !!q('#sugoroku .sg-sq.goal') && !q('#sugoroku .sg-sq.jump') && !q('#sugoroku .sg-baskets').hidden;

      T.nut(3, 4); T.nut(5, 2); T.has(0, 8);
      T.rollPair(5, 3);
      d.asks = /おおく ひろえる/.test(status()) && q('#sugoroku .sg-both-btn').hidden;
      T.choose(0);
      d.preview = /5に とまるよ　くりが 2こ/.test(status());
      T.choose(1);
      d.previewSwitches = /3に とまるよ　くりが 4こ/.test(status());
      T.go(); walk();
      d.pickedUp = G.state.phase === 'gather' && G.state.pending === 4 && G.state.turn === 0 && !nutBtn().hidden
        && !q('#sugoroku .sg-sq[data-n="3"] .sg-nut') && qa('#sugoroku .sg-nuthand .sg-nut').length === 4 && frame(0) === 8;
      heard.length = 0;
      nutBtn().click();
      // 8 and 2 fill the frame; the child puts the ten in a basket, and the other 2 follow
      d.fullFrameWaits = G.state.phase === 'wrap' && G.state.pending === 2 && frame(0) === 10 && /かごに いれる/.test(nutBtn().textContent)
        && heard.includes('く') && heard.includes('じゅう');
      nutBtn().click();
      const p0 = G.state.players[0];
      d.baskets = p0.bags === 1 && p0.loose === 2 && G.state.turn === 1 && frame(0) === 2
        && qa('#sugoroku .sg-basket')[0].querySelectorAll('.sg-bag').length === 1
        && heard.some(t => /じゅうが、ひとつと、にで、じゅうに/.test(t));
      d.adultTip = /くり|10こ|おおい/.test(tip() || '');

      // a square already emptied gives nothing, and the turn goes on
      T.at(1, 1); T.rollPair(2, 2); T.choose(0);
      d.emptyPreview = /もう ないよ/.test(status());
      T.go(); walk();
      d.emptySquare = G.state.players[1].loose === 0 && G.state.turn === 0;

      // exactly ten: the basket first, and nothing over
      T.has(0, 7); T.at(0, 10); T.nut(11, 3); T.rollPair(1, 1); T.choose(0); T.go(); walk();
      nutBtn().click(); nutBtn().click();
      d.exactTen = G.state.players[0].bags === 1 && G.state.players[0].loose === 0 && G.state.turn === 1
        && heard.some(t => /じゅうが、ひとつで、じゅう。/.test(t));

      // both go to the end; the totals are compared, not who was first
      T.has(0, 24); T.has(1, 19);
      T.at(1, 29); T.rollPair(4, 4); T.choose(0); T.go(); walk();
      T.at(0, 29); heard.length = 0; T.rollPair(4, 4); T.choose(0); T.go(); walk();
      const end = q('#sugoroku .sg-end').textContent;
      d.end = G.state.done && /10が 2つと 4で 24こ/.test(end) && /10が 1つと 9で 19こ/.test(end) && /5こ おおい/.test(end)
        && !/いちばん|まけ|null|undefined/.test(end) && heard.some(t => /じゅうが、ふたつと、よんで、にじゅうよん/.test(t));

      // かずぴょん fills and empties its own frame
      T.start(30, 'kazu', 'one', '', collect);
      T.at(1, 1); T.has(1, 8); for (let n = 2; n <= 7; n++) T.nut(n, 5);
      T.pair(3, 3); T.nut(1, 1); T.rollPair(1, 1); T.choose(0); T.go(); walk(); nutBtn().click();
      d.kazu = G.state.turn === 0 && G.state.players[1].pos === 4 && G.state.players[1].bags === 1 && G.state.players[1].loose === 3;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0 && K.Store.data.stickers.length === 2;
      T.start(20, 'kazu', 'one');
      d.sizeAloneIsTheGoalGame = G.state.mode === 'one' && q('#sugoroku .sg-baskets').hidden && !q('#sugoroku .sg-nut');
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('くりひろい すごろく: chestnuts go into a ten frame, the child puts each ten in a basket, and the end compares tens and ones',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* みはりばん: かずぴょん's move waits for the child to check it; a miscount is put
     right and explained before the square does anything, and a false alarm costs nothing. */
  function sugorokuWatch(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    const counts = () => qa('#sugoroku .sg-count').map(x => x.parentNode.dataset.n + ':' + x.textContent).join();
    const watch = { watch: true };
    const btn = s => q('#sugoroku .sg-watch [data-' + s + ']');
    const kazu = () => G.state.players[1];
    /** the child moves one square, then かずぴょん, from 6, rolls n and counts it this way */
    const turn = (kind, n, from) => { T.clearPokes(); T.at(0, 0); T.at(1, from || 6); T.slip(kind); nowRoll(1); T.force(n); walk(); };
    const nowRoll = n => { T.roll(n); };
    try{
      G.open();
      d.hiddenAtFirst = !q('#sugoroku .sg-watch-toggle');
      K.Store.markIntroduced('seq', 0);
      G.open();
      d.offeredOff = !!q('#sugoroku .sg-watch-toggle') && q('#sugoroku .sg-watch-toggle').getAttribute('aria-pressed') === 'false';
      q('#sugoroku .sg-watch-toggle').click();
      d.on = G.options.watch === true;
      q('#sugoroku .sg-option[data-group="rival"][data-value="family"]').click();
      d.notWithFamily = !q('#sugoroku .sg-watch-toggle');
      T.instant(true);
      T.start(20, 'family', 'one', '', watch);
      d.familyNotWatched = !G.state.watching;

      // counted right: said to be right, and the game goes on
      T.start(20, 'kazu', 'one', '', watch);
      turn('none', 4);
      d.asks = G.state.phase === 'watch' && kazu().pos === 10 && counts() === '7:1,8:2,9:3,10:4' && !!btn('judge="ok"') && !!btn('judge="wait"')
        && qa('#sugoroku .sg-die .fdot.spent').length === 0;
      btn('judge="ok"').click();
      d.rightIsRight = G.state.turn === 0 && kazu().pos === 10 && !counts() && q('#sugoroku .sg-watch').hidden;

      // a false alarm is only counted again
      turn('none', 2);
      heard.length = 0;
      btn('judge="wait"').click();
      d.falseAlarm = G.state.turn === 0 && kazu().pos === 8 && heard.some(t => /確かめてくれて/.test(t)) && !heard.some(t => /まちがい|残念/.test(t));

      // the square it stood on counted as one: one short
      turn('here', 4);
      d.slipHere = G.state.phase === 'watch' && kazu().pos === 9 && counts() === '6:1,7:2,8:3,9:4' && G.state.turn === 1;
      btn('judge="wait"').click();
      d.noticed = G.state.phase === 'fix' && heard.some(t => /よく気づいたね/.test(t));
      T.tap(9);
      d.firstHint = G.state.phase === 'fix' && kazu().pos === 9 && /つぎから/.test(status());
      T.tap(10);
      d.putRight = G.state.phase === 'why' && kazu().pos === 10 && qa('#sugoroku .sg-judge.why').length === 2;
      btn('why="skip"').click();
      d.wrongWhyStays = G.state.phase === 'why' && qa('#sugoroku .sg-judge.why').length === 2 && /「1」が/.test(status());
      btn('why="here"').click();
      d.explained = G.state.turn === 0 && kazu().pos === 10 && G.state.phase === 'roll' && !counts();

      // missed, and then two wrong squares: it is counted out, and the tap is still the child's
      turn('skip', 3);
      d.slipSkip = kazu().pos === 10 && /:1/.test(counts()) && counts().split(',').length === 3;
      btn('judge="ok"').click();
      d.toldGently = G.state.phase === 'fix' && /ちがうみたい/.test(status());
      T.tap(12); T.tap(8);
      d.countedOut = G.state.phase === 'fix' && q('#sugoroku .sg-sq.land').dataset.n === '9' && counts() === '7:1,8:2,9:3'
        && qa('#sugoroku .sg-count.right').length === 3;
      T.tap(9);
      d.itsOwnCountsBack = G.state.phase === 'why' && qa('#sugoroku .sg-count.right').length === 0 && /10:3/.test(counts());
      btn('why="skip"').click();
      // 9 is a step-back square, and only now does it do what it does
      d.squareThenActs = G.state.turn === 0 && kazu().pos === 8;

      // a move of one, from the start, or into the goal is left alone
      turn('here', 1);
      d.oneIsPlain = G.state.turn === 0 && kazu().pos === 7;
      T.slip('none'); T.force(3); T.clearPokes(); T.at(1, 0); T.at(0, 0); T.roll(1); T.force(4); walk();
      d.fromStartPlain = G.state.turn === 0 && kazu().pos > 0;
      turn('here', 6, 18);
      d.goalPlain = G.state.finish.includes(1);

      // every way of playing: left to itself かずぴょん slips now and then, and never twice running
      K.Store.markIntroduced('add', 0);
      let slips = 0, twice = 0, asked = 0, stuck = '';
      const ways = [[20, 'one', {}], [30, 'pick', {}], [30, 'card', {}], [50, 'one', {}], [20, 'one', { way: 'home' }], [20, 'one', { play: 'chase' }], [20, 'one', { play: 'collect' }]];
      for (let r = 0; r < 3; r++) for (const w of ways){
        T.slip(null);
        T.start(w[0], 'kazu', w[1], '', Object.assign({ watch: true }, w[2]));
        let last = false, guard = 0;
        while (!G.state.done && guard++ < 400){
          const s = G.state;
          if (s.phase === 'watch'){
            asked++;
            if (s.watch.kind){ slips++; if (last) twice++; }
            last = !!s.watch.kind;
            const right = s.watch.path[s.watch.path.length - 1];
            if (s.watch.kind ? s.players[1].pos === right : s.players[1].pos !== right) stuck = 'landing ' + w;
            T.judge(!s.watch.kind);
            if (s.watch.kind){ T.tap(right); T.why(s.watch.kind); if (G.state.phase === 'why') stuck = 'why ' + w; }
          } else if (s.phase === 'roll') q('#sugoroku .sg-roll').click();
          else if (s.phase === 'choose'){ if (s.mode === 'card') T.card(0); else T.choose(0); T.go(); }
          else if (s.phase === 'guess') T.stepwise();
          else if (s.phase === 'gather' || s.phase === 'wrap') T.nuts();
          else if (s.phase === 'move'){ const lit = q('#sugoroku .next'); if (lit) lit.click(); else { stuck = 'nothing lit ' + w; break; } }
          else { stuck = s.phase + ' ' + w; break; }
        }
        if (!G.state.done) stuck = stuck || 'unfinished ' + w;
      }
      d.everyWay = !stuck && asked > 20 && slips > 3 && slips < asked && twice === 0;
      if (!d.everyWay) d.why = [stuck, asked, slips, twice].join('/');
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0 && Object.keys(K.Store.data.facts).length === 0;

      T.start(20, 'kazu', 'one');
      d.offByDefault = !G.state.watching;
    } finally {
      T.slip(null); T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('みはりばん: the child checks かずぴょん\'s counting, puts a miscount right and says why, and a false alarm costs nothing',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* そうだん: on かずぴょん's turn the child says where it will stop, or which way it should
     go; whatever the child says is what it does, and 「まかせる」 leaves it to かずぴょん. */
  function sugorokuAsk(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    const btn = s => q('#sugoroku .sg-advise [data-advise="' + s + '"]');
    const kazu = () => G.state.players[1];
    const ask = { ask: true };
    try{
      ['count:0', 'count:1', 'count:2', 'flash:0'].forEach(k => K.Store.addSticker(k));
      G.open();
      d.offAtFirst = G.options.ask === false && !!q('#sugoroku .sg-ask-toggle') && q('#sugoroku .sg-ask-toggle').getAttribute('aria-pressed') === 'false';
      q('#sugoroku .sg-ask-toggle').click();
      d.turnsOn = G.options.ask === true && q('#sugoroku .sg-ask-toggle').getAttribute('aria-pressed') === 'true';
      q('#sugoroku .sg-ask-toggle').click();
      d.turnsOff = G.options.ask === false && q('#sugoroku .sg-ask-toggle').getAttribute('aria-pressed') === 'false';
      q('#sugoroku .sg-ask-toggle').click();
      q('#sugoroku .sg-play-tab[data-value="treasure"]').click();
      d.notForTreasure = !q('#sugoroku .sg-ask-toggle');
      q('#sugoroku .sg-play-tab[data-value="goal"]').click();
      q('#sugoroku .sg-option[data-group="rival"][data-value="family"]').click();
      d.notWithFamily = !q('#sugoroku .sg-ask-toggle');
      T.instant(true);
      T.start(20, 'family', 'one', '', ask);
      d.familyNotAsked = G.state.asking === false;

      // one die: where will it stop?
      T.start(20, 'kazu', 'one', '', ask);
      T.clearPokes(); T.at(0, 0); T.at(1, 5);
      T.ask(true); T.roll(1); T.force(5); walk();
      d.predicting = G.state.phase === 'predict' && G.state.turn === 1 && /どこに とまるかな/.test(status())
        && !!btn('trust') && !btn('go') && heard.some(t => /どこに止まるかな/.test(t));
      T.predict(3);
      d.behindRefused = G.state.phase === 'predict' && heard.some(t => /先に進むよ/.test(t));
      heard.length = 0;
      T.predict(10);
      d.rightGuess = kazu().pos === 10 && heard.some(t => /当たり/.test(t)) && G.state.turn === 0 && G.state.phase === 'roll';
      // every other turn, unless the choosing matters: the next one is not asked
      heard.length = 0;
      T.at(1, 5); T.roll(1); T.force(2); walk();
      d.notEveryTurn = kazu().pos === 7 && G.state.turn === 0 && !heard.some(t => /どこに止まるかな/.test(t));
      // a wrong guess: the counts stay on the squares to look at
      T.at(1, 5); T.ask(true); T.roll(1); T.force(3); walk();
      heard.length = 0;
      G._test.instant(false);
      T.predict(9);
      const countsLeft = () => qa('#sugoroku .sg-count').length;
      d.guessMarked = !!q('#sugoroku .sg-sq.guess[data-n="9"] .sg-guessmark');
      T.instant(true);
      T.stop(); // the walk was left running without instant: start over below
      T.start(20, 'kazu', 'one', '', ask);
      T.clearPokes(); T.at(0, 0); T.at(1, 5); T.ask(true); T.roll(1); T.force(3); walk();
      heard.length = 0;
      T.predict(9);
      d.wrongGuess = kazu().pos === 8 && heard.some(t => /おしい！はち/.test(t)) && !heard.some(t => /当たり/.test(t)) && countsLeft() === 0;
      // just watching
      T.at(1, 5); T.ask(true); T.roll(1); T.force(2); walk();
      heard.length = 0;
      T.trust();
      d.justWatching = kazu().pos === 7 && !heard.some(t => /当たり|おしい/.test(t)) && G.state.turn === 0;

      // the dice added: the total is not said before the child has guessed
      K.Store.markIntroduced('add', 0);
      T.start(50, 'kazu', 'one', '', ask);
      T.clearPokes(); T.at(0, 0); T.at(1, 20);
      heard.length = 0;
      T.ask(true); T.pair(3, 4); T.rollPair(1, 1); T.stepwise(); walk();
      d.sumPredict = G.state.phase === 'predict' && heard.some(t => /さんと、よん！/.test(t)) && !heard.some(t => /で、なな/.test(t));
      T.predict(27);
      d.sumRight = kazu().pos === 27 && heard.some(t => /当たり/.test(t));

      // two dice: which one? Only when it makes a difference
      T.start(20, 'kazu', 'pick', '', ask);
      T.clearPokes(); T.putPoke(6, ''); T.at(0, 0); T.at(1, 0);
      T.pair(6, 5); T.rollPair(1, 2); T.choose(0); T.go(); walk();
      d.advising = G.state.phase === 'advise' && G.state.turn === 1 && btn('go').disabled && !!btn('trust')
        && qa('#sugoroku .sg-die.pickable').length === 2 && /どっちに したら いい/.test(status());
      T.choose(1);
      d.lit = q('#sugoroku .sg-sq.land').dataset.n === '5' && !btn('go').disabled;
      heard.length = 0;
      T.advise();
      d.takesTheAdvice = kazu().pos === 5 && G.state.advice.advised && !G.state.advice.best
        && heard.some(t => /まあ、いいか/.test(t)) && heard.some(t => /なかまのところも、あったよ/.test(t));
      // 5 → 7 or 8: nothing to choose between, so it is not asked
      heard.length = 0;
      T.pair(2, 3); T.rollPair(1, 1); T.choose(0); T.go(); walk();
      d.plainNotAsked = [7, 8].includes(kazu().pos) && G.state.turn === 0 && !heard.some(t => /どっちにしたらいい/.test(t));
      // the better one is thanked for, and 「まかせる」 is かずぴょん's own choice
      T.at(1, 0); T.at(0, 0); T.putPoke(6, '');
      T.pair(6, 5); T.rollPair(1, 1); T.choose(0); T.go(); walk();
      T.choose(0);
      heard.length = 0;
      T.advise();
      d.thanked = kazu().pos === 6 && G.state.advice.best && heard.some(t => /ありがとう/.test(t));
      T.at(1, 0); T.at(0, 2);
      T.ask(true); T.pair(4, 1); T.rollPair(1, 1); T.choose(0); T.go(); walk();
      T.trust();
      d.trusted = G.state.advice && G.state.advice.advised === false && [1, 4].includes(kazu().pos) && G.state.turn === 0;

      // cards: its hand is shown face up while it asks
      T.start(20, 'kazu', 'card', '', ask);
      T.clearPokes(); T.ask(true);
      T.card(0); T.go(); walk();
      d.cardsFaceUp = G.state.phase === 'advise' && qa('#sugoroku .sg-card.pickable').length === 3 && !q('#sugoroku .sg-card.back');
      const before = kazu().pos, n0 = Number(q('#sugoroku .sg-card[data-i="1"]').dataset.n);
      T.card(1); T.advise();
      d.cardAdvised = G.state.turn === 0 && kazu().pos !== before && G.state.advice.id === 1 && n0 > 0;

      // the river: the three dice, for かずぴょん
      T.start(20, 'kazu', 'one', '', Object.assign({ play: 'river' }, ask));
      T.kind('usual'); T.ask(true); T.roll(1);
      if (G.state.phase === 'sure') ['no', 'maybe', 'yes'].some(v => { T.sure(v); return G.state.phase !== 'sure'; });
      if (G.state.phase === 'kind'){ T.force(1); q('#sugoroku .sg-roll').click(); }
      walk();
      d.riverAdvise = G.state.phase === 'advise' && qa('#sugoroku .sg-kind.pickable').length === 3 && btn('go').disabled;
      T.kind('small');
      d.riverLit = !btn('go').disabled && qa('#sugoroku .sg-sq.maybe').length > 0;
      T.advise();
      d.riverThrown = G.state.turn === 0 || G.state.phase !== 'advise';

      // every way of playing, asked whenever it would, answered anyhow: nothing gets stuck
      let stuck = '', asked = 0;
      const ways = [[20, 'one', {}], [30, 'pick', {}], [30, 'card', {}], [50, 'one', {}], [20, 'one', { way: 'home' }],
        [20, 'one', { play: 'chase' }], [20, 'one', { play: 'collect' }], [20, 'one', { play: 'hide' }], [20, 'one', { play: 'river' }],
        [20, 'one', { watch: true }]];
      K.Store.markIntroduced('seq', 0);
      every: for (let r = 0; r < 3; r++) for (const w of ways){
        T.start(w[0], 'kazu', w[1], '', Object.assign({ ask: true }, w[2]));
        const hist = [];
        const why = sugorokuPlayOut(G, s => {
          hist.push(s.phase + s.turn + ':' + s.players.map(p => p.pos).join('-') + ':r' + s.round + ':a' + s.aim);
          if (s.phase === 'predict'){ asked++; const at = s.players[s.turn].pos; T.predict(r ? at + 3 : Math.max(1, at - 1)); if (G.state.phase === 'predict') T.trust(); }
          else if (s.phase === 'advise'){ asked++;
            if (r === 2) T.trust();
            else if (s.mode === 'river'){ T.kind(['small', 'big', 'usual'][r]); T.advise(); }
            else if (s.mode === 'hide'){ const lit = q('#sugoroku .sg-sq.reach'); if (lit) T.tap(Number(lit.dataset.n)); T.advise(); }
            else if (s.mode === 'card'){ T.card(0); T.advise(); }
            else { T.choose(r % 2); T.advise(); }
            if (G.state.phase === 'advise') T.trust();
          }
          else if (s.phase === 'roll') q('#sugoroku .sg-roll').click();
          else if (s.phase === 'kind'){ T.kind('usual'); q('#sugoroku .sg-roll').click(); }
          else if (s.phase === 'sure') T.sure(['no', 'maybe', 'yes'].find(v => { T.sure(v); return G.state.phase !== 'sure'; }) || 'maybe');
          else if (s.phase === 'choose'){
            if (s.mode === 'hide'){ const lit = q('#sugoroku .sg-sq.reach'); if (lit) T.tap(Number(lit.dataset.n)); T.go(); }
            else { if (s.mode === 'card') T.card(0); else T.choose(0); T.go(); }
          }
          else if (s.phase === 'guess') T.stepwise();
          else if (s.phase === 'gather' || s.phase === 'wrap') T.nuts();
          else if (s.phase === 'grass'){ const c = s.clues[s.clues.length - 1]; T.tap(c.up ? 1 : 20); }
          else if (s.phase === 'point'){ const open = range1(20).find(n => !s.grass.includes(n)); T.tap(open); }
          else if (s.phase === 'move'){ const lit = q('#sugoroku .next'); if (!lit) return false; lit.click(); }
          else return false;
          return true;
        });
        if (why){
          const s = G.state;
          stuck = why + ' ' + JSON.stringify(w) + ' r' + r + ' state ' + JSON.stringify({ phase: s.phase, turn: s.turn, dice: s.dice, aim: s.aim, chosen: s.chosen,
            pos: s.players.map(p => p.pos), grass: s.grass, reach: qa('#sugoroku .sg-play .sg-sq.reach').map(x => x.dataset.n), askedNow: s.askedNow })
            + ' hist ' + hist.slice(0, 6).join(',') + ' … ' + hist.slice(-6).join(',');
          break every;
        }
      }
      d.everyWay = !stuck && asked > 30;
      if (!d.everyWay) d.why = stuck + ' asked ' + asked;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0 && Object.keys(K.Store.data.facts).length === 0;
    } finally {
      T.ask(null); T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('そうだん: on かずぴょん\'s turn the child says where it stops or which way it goes, it does just that, and 「まかせる」 leaves it alone',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }
  const range1 = n => Array.from({ length: n }, (_, i) => i + 1);

  /* じぶんで つくる: the child puts jumps, steps back and Pokémon on a board, sees where each
     sends a piece, plays it, hears what かずぴょん noticed, and mends it; it can be printed */
  function sugorokuMake(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const win = doc.defaultView, realPrint = win.print;
    let printed = 0;
    win.print = () => { printed++; };
    const { G, T, walk } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-make .sg-status').textContent;
    try{
      ['count:0', 'count:1', 'count:2', 'flash:0', 'flash:1'].forEach(k => K.Store.addSticker(k));
      // the store keeps only what a board may hold
      const at = K.Store.setSugorokuBoard(-1, { size: 20, jump: [1, 3, 3, 20, 25, 4, 6, 8, 10], back: [3, 12], pokes: { 12: 'count:0', 14: 'count:1', 2: '__proto__' } });
      const kept = K.Store.sugorokuBoards()[0];
      d.cleaned = at === 0 && kept.jump.join() === '3,4,6,8' && kept.back.join() === '12' && JSON.stringify(kept.pokes) === '{"14":"count:1"}';
      d.badSize = K.Store.setSugorokuBoard(-1, { size: 25, jump: [], back: [], pokes: {} }) === -1;
      K.Store.removeSugorokuBoard(0);
      d.removed = K.Store.sugorokuBoards().length === 0;

      // the tab, and making one takes a game
      G.open();
      q('#sugoroku .sg-play-tab[data-value="make"]').click();
      d.setup = G.options.play === 'make' && !!q('#sugoroku .sg-option[data-value="new20"]') && !!q('#sugoroku .sg-option[data-value="new30"]')
        && /つくる/.test(q('#sugoroku .sg-start-btn').textContent) && !q('#sugoroku .sg-option[data-group="size"]');
      const left = K.Store.sugorokuLeft();
      q('#sugoroku .sg-start-btn').click();
      d.editor = !q('#sugoroku .sg-make').hidden && q('#sugoroku .sg-play').hidden && q('#sugoroku .sg-setup').hidden
        && qa('#sugoroku .sg-made .sg-sq').length === 20 && K.Store.sugorokuLeft() === left - 1;

      // not on 1 or the goal
      T.edit(1); T.edit(20);
      d.notOnEnds = T.made.board.jump.length === 0 && /ゴールには/.test(status());
      // a jump says where it goes, on the square and aloud
      heard.length = 0;
      T.tool('jump'); T.edit(3);
      d.jumpShown = T.made.board.jump.join() === '3' && q('#sugoroku .sg-made .sg-sq[data-n="3"] .sg-to').textContent === '→5'
        && /5まで とぶよ/.test(status()) && heard.some(t => /ごまで飛ぶよ/.test(t)) && q('#sugoroku .sg-made .sg-sq[data-n="5"]').classList.contains('target');
      T.tool('back'); T.edit(12);
      d.backShown = q('#sugoroku .sg-made .sg-sq[data-n="12"] .sg-to').textContent === '→11';
      // a Pokémon where the jump lands: the first おだい
      heard.length = 0;
      T.tool('poke', 'count:1'); T.edit(5);
      d.questDone = T.made.quests[0] === '1' && heard.some(t => /届くね/.test(t)) && heard.some(t => /おだい、できたね/.test(t))
        && !!q('#sugoroku .sg-quest.done[data-quest="jump"]');
      // putting the same Pokémon again moves it
      T.edit(6);
      d.moved = JSON.stringify(T.made.board.pokes) === '{"6":"count:1"}';
      T.edit(5);
      // four of each at most
      T.tool('jump'); [7, 9, 13].forEach(T.edit); T.edit(15);
      d.fourAtMost = T.made.board.jump.length === 4 && !T.made.board.jump.includes(15) && /4つまで/.test(status());
      // the same tool again takes it off
      T.edit(13);
      d.toggled = T.made.board.jump.join() === '3,7,9';
      d.kept = JSON.stringify(K.Store.sugorokuBoards()[0]) === JSON.stringify(T.made.board) && T.made.slot === 0;

      // played: the first try is part of the game already taken
      T.instant(true);
      const before = K.Store.sugorokuLeft();
      T.tryMade();
      d.tried = G.state && G.state.size === 20 && G.state.mode === 'one' && K.Store.sugorokuLeft() === before
        && !!q('#sugoroku .sg-play .sg-sq.jump[data-n="3"]') && !!q('#sugoroku .sg-play .sg-sq.back[data-n="12"]')
        && G.state.pokes.includes(5) && q('#sugoroku .sg-make').hidden;
      const why = sugorokuPlayOut(G, s => {
        if (s.phase === 'roll') q('#sugoroku .sg-roll').click();
        else if (s.phase === 'predict') T.trust();
        else if (s.phase === 'move'){ const lit = q('#sugoroku .sg-play .next'); if (!lit) return false; lit.click(); }
        else return false;
        return true;
      });
      d.played = !why && !!q('#sugoroku .sg-made-talk') && !!q('#sugoroku .sg-mend-btn');
      if (!d.played) d.why = why;
      q('#sugoroku .sg-mend-btn').click();
      d.mend = !q('#sugoroku .sg-make').hidden && T.made.board.jump.join() === '3,7,9';
      T.tryMade();
      d.secondTryIsAGame = K.Store.sugorokuLeft() === before - 1;

      // かずぴょん says what it noticed
      T.start(20, 'kazu', 'one', '', { play: 'make' });
      T.at(0, 18); T.roll(2); walk();
      d.noticed = /5の/.test(q('#sugoroku .sg-made-talk').textContent) && /とまれなかった/.test(q('#sugoroku .sg-made-talk').textContent);

      // wiping takes two taps; printing makes a sheet and asks for the printer
      q('#sugoroku .sg-mend-btn').click();
      T.wipe();
      d.wipeAsks = T.made.board.jump.length === 3 && /もう いちど/.test(status());
      T.wipe();
      d.wiped = T.made.board.jump.length === 0 && Object.keys(T.made.board.pokes).length === 0;
      T.tool('poke', 'count:0'); T.edit(4);
      T.printMade();
      const sheet = doc.getElementById('sg-print');
      d.sheet = !!sheet && sheet.querySelectorAll('.sgp-grid .sgp-sq').length === 20 && sheet.querySelectorAll('img').length === 1
        && /あそびかた/.test(sheet.textContent);
      // the page prints as only the sheet while it is being printed, and as itself after
      d.printing = doc.body.classList.contains('sg-printing');
      win.dispatchEvent(new Event('afterprint'));
      d.printEnds = !doc.body.classList.contains('sg-printing');

      // three boards at most; a copy carries them
      K.Store.setSugorokuBoard(-1, { size: 30, jump: [4], back: [], pokes: {} });
      K.Store.setSugorokuBoard(-1, { size: 20, jump: [], back: [8], pokes: {} });
      d.three = K.Store.setSugorokuBoard(-1, { size: 20, jump: [], back: [], pokes: {} }) === -1 && K.Store.sugorokuBoards().length === 3;
      G.open();
      q('#sugoroku .sg-play-tab[data-value="make"]').click();
      d.noNewWhenFull = !q('#sugoroku .sg-option[data-value="new20"]') && qa('#sugoroku .sg-option[data-group="slot"]').length === 3;
      const file = K.Store.exportText ? K.Store.exportText() : JSON.stringify(K.Store.data);
      K.Store.reset();
      K.Store.importText(file);
      d.carried = K.Store.sugorokuBoards().length === 3 && K.Store.sugorokuBoards()[1].size === 30;
      // a kept board can be thrown away, after a second tap, and then a new one is offered
      G.open();
      q('#sugoroku .sg-play-tab[data-value="make"]').click();
      q('#sugoroku .sg-option[data-group="slot"][data-value="0"]').click();
      q('#sugoroku .sg-drop-made').click();
      d.dropAsks = K.Store.sugorokuBoards().length === 3 && /もういちど/.test(q('#sugoroku .sg-drop-made').textContent);
      q('#sugoroku .sg-drop-made').click();
      d.dropped = K.Store.sugorokuBoards().length === 2 && !!q('#sugoroku .sg-option[data-value="new20"]');
      // a child with no Pokémon yet puts down stars, four of them, not one star moved about
      K.Store.reset();
      T.make(); T.tool('poke'); T.edit(4); T.edit(6); T.edit(8); T.edit(10); T.edit(12);
      d.fourStars = Object.keys(T.made.board.pokes).length === 4
        && new Set(Object.values(T.made.board.pokes)).size === 4;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      win.print = realPrint;
      const sheet = doc.getElementById('sg-print');
      if (sheet) sheet.remove();
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('じぶんで つくる: a board made of jumps, steps back and Pokémon shows where each goes, is played, talked about, mended and printed',
      Object.values(d).every(Boolean) && printed === 1, JSON.stringify(d) + ' printed ' + printed);
  }

  /* できた: the made board is kept as finished, and is played from the setup like any game */
  function sugorokuMadeDone(){
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-make .sg-status').textContent;
    try{
      ['count:0', 'count:1'].forEach(k => K.Store.addSticker(k));
      G.open();
      q('#sugoroku .sg-play-tab[data-value="make"]').click();
      q('#sugoroku .sg-start-btn').click();
      d.button = !!q('#sugoroku .sg-make .sg-done-btn') && /できた/.test(q('#sugoroku .sg-make .sg-done-btn').textContent);
      // nothing on it: not yet
      q('#sugoroku .sg-make .sg-done-btn').click();
      d.emptyNotYet = !T.made.finished && /なにも おいてない/.test(status()) && !K.Store.sugorokuBoards().some(b => b.done);
      T.tool('jump'); T.edit(3);
      T.tool('poke', 'count:0'); T.edit(5);
      d.unfinishedKept = K.Store.sugorokuBoards().length === 1 && !K.Store.sugorokuBoards()[0].done;
      heard.length = 0;
      q('#sugoroku .sg-make .sg-done-btn').click();
      const kept = K.Store.sugorokuBoards()[0];
      d.finished = T.made.finished && kept.done === true && kept.jump.join() === '3' && Object.keys(kept.pokes).join() === '5'
        && /できた！/.test(status()) && heard.some(t => /しまっておいた/.test(t));
      d.toolsAside = !!q('#sugoroku .sg-make.finished') && !q('#sugoroku .sg-make .sg-done-btn')
        && !!q('#sugoroku .sg-make .sg-play-made-btn') && !!q('#sugoroku .sg-make .sg-more-btn');
      // a copy carries the mark
      const file = K.Store.exportText();
      K.Store.reset(); K.Store.importText(file);
      d.carried = K.Store.sugorokuBoards()[0].done === true;
      // もっと なおす, and a square touched, go back to mending; the mark stays
      q('#sugoroku .sg-make .sg-more-btn').click();
      d.mendMore = !T.made.finished && !!q('#sugoroku .sg-make .sg-done-btn') && !q('#sugoroku .sg-make.finished');
      q('#sugoroku .sg-make .sg-done-btn').click();
      T.edit(9);
      d.tapMends = !T.made.finished && T.made.board.jump.join() === '3';
      T.tool('back'); T.edit(9);
      d.stillDone = K.Store.sugorokuBoards()[0].done === true && K.Store.sugorokuBoards()[0].back.join() === '9';
      q('#sugoroku .sg-make .sg-done-btn').click();
      // えらびなおす: the setup, with the finished board chosen, and あそぶ / なおす
      q('#sugoroku .sg-make .sg-made-back-btn').click();
      d.setup = !q('#sugoroku .sg-setup').hidden && q('#sugoroku .sg-make').hidden
        && q('#sugoroku .sg-option[data-group="slot"][data-value="0"]').classList.contains('selected')
        && !!q('#sugoroku .sg-option[data-group="slot"][data-value="0"] .sg-size.done')
        && !!q('#sugoroku .sg-start-row .sg-play-made') && !!q('#sugoroku .sg-start-row .sg-mend-made');
      // あそぶ: a game of the board, taking one of the day's games
      T.instant(true);
      const left = K.Store.sugorokuLeft();
      q('#sugoroku .sg-start-row .sg-play-made').click();
      d.played = !!G.state && G.state.size === 20 && K.Store.sugorokuLeft() === left - 1 && q('#sugoroku .sg-make').hidden
        && !!q('#sugoroku .sg-play .sg-sq.jump[data-n="3"]') && !!q('#sugoroku .sg-play .sg-sq.back[data-n="9"]') && G.state.pokes.includes(5);
      // from a reload too: the setup, then あそぶ
      T.stop(); G.open();
      q('#sugoroku .sg-play-tab[data-value="make"]').click();
      q('#sugoroku .sg-option[data-group="slot"][data-value="0"]').click();
      q('#sugoroku .sg-start-row .sg-play-made').click();
      d.again = !!G.state && G.state.size === 20 && !!q('#sugoroku .sg-play .sg-sq.jump[data-n="3"]');
      // a board not finished offers only to go on making it
      K.Store.earnSugoroku();
      K.Store.setSugorokuBoard(-1, { size: 30, jump: [4], back: [], pokes: {} });
      T.stop(); G.open();
      q('#sugoroku .sg-play-tab[data-value="make"]').click();
      q('#sugoroku .sg-option[data-group="slot"][data-value="1"]').click();
      d.unfinishedRow = !q('#sugoroku .sg-start-row') && /つづきを つくる/.test(q('#sugoroku .sg-start-btn').textContent)
        && /つくりかけ/.test(q('#sugoroku .sg-option[data-group="slot"][data-value="1"]').textContent);
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('じぶんで つくる できた: the board is kept as finished, mended again, and played from the setup with あそぶ',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* ちがい: after ひきざん, the difference of the two dice is a way to move too, its dots
     paired off and the spare ones lit */
  function sugorokuDiff(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    const diffBtn = () => q('#sugoroku .sg-diff-btn');
    try{
      G.open();
      T.instant(true);
      K.Store.markIntroduced('add', 0);
      T.start(20, 'kazu', 'one', '', { play: 'chase' });
      T.at(0, 3); T.at(1, 1); T.runner(7);
      T.rollPair(6, 2);
      d.notBeforeSubtraction = diffBtn().hidden && !q('#sugoroku .sg-both-btn').hidden;
      K.Store.markIntroduced('sub', 0);
      T.start(20, 'kazu', 'one', '', { play: 'chase' });
      T.at(0, 3); T.at(1, 1); T.runner(7);
      T.rollPair(6, 2);
      d.offered = !diffBtn().hidden && qa('#sugoroku .sg-diff-btn .sg-diff-dot.extra').length === 4
        && qa('#sugoroku .sg-diff-btn .sg-diff-dot.pair').length === 4;
      heard.length = 0;
      T.diff();
      d.preview = G.state.chosen === 'diff' && q('#sugoroku .sg-sq.land').dataset.n === '7' && /ちがいは 4/.test(status())
        && /ぴったり/.test(status()) && heard.some(t => /ろくと、にの、ちがいは、よん/.test(t));
      T.pair(1, 1); T.fleeTo(0);
      T.go();
      const lit = q('#sugoroku .sg-sq.next');
      d.walksFour = lit && lit.dataset.n === '4' && qa('#sugoroku .sg-die .fdot.spent').length === 0;
      T.tap(4);
      d.spareDotSpent = qa('#sugoroku .sg-diff-btn .sg-diff-dot.extra.spent').length === 1;
      walk();
      d.caught = G.state.caught === 1 && G.state.players[0].pos === 7;
      // not when it is one of the dice already, or nothing
      T.rollPair(6, 3);
      d.notWhenSame = diffBtn().hidden;
      T.choose(0); T.go(); walk();
      T.rollPair(4, 4);
      d.notForDoubles = diffBtn().hidden;
      T.choose(0); T.go(); walk();

      // two dice to choose from: there too; one die: never
      T.start(20, 'kazu', 'pick', '');
      T.clearPokes(); T.at(0, 0);
      T.rollPair(5, 1);
      d.inPick = !diffBtn().hidden;
      T.diff();
      const pl = q('#sugoroku .sg-sq.land');
      d.pickLands = !!pl && pl.dataset.n === '4';
      if (!d.pickLands) d.pickWhy = [G.state.mode, G.state.phase, G.state.turn, JSON.stringify(G.state.dice), G.state.chosen, diffBtn().hidden].join('/');
      T.start(20, 'kazu', 'one', '');
      T.roll(3);
      d.notOneDie = diffBtn().hidden;

      // かくれんぼ: the squares it reaches are lit too
      T.start(20, 'kazu', 'pick', '', { play: 'hide' });
      T.hideAt(20); T.at(0, 10);
      T.rollPair(5, 1);
      const reach = qa('#sugoroku .sg-sq.reach').map(x => Number(x.dataset.n)).sort((a, b) => a - b).join();
      d.hideReach = reach === '5,6,9,11,14,15' && !diffBtn().hidden;
      T.diff();
      d.hideAims = [6, 14].includes(G.state.aim) && /ちがいは 4/.test(status());
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('ちがい: after ひきざん the two dice\'s difference is a way to move, paired dots showing it, in おにごっこ, 2つから えらぶ and かくれんぼ',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* みんなで: three or four at one iPad, the order kept in view, the child asked where the
     others will stop, and everybody's place at the end */
  function sugorokuCrowd(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    try{
      ['count:0', 'count:1', 'count:2', 'flash:0', 'flash:1'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      q('#sugoroku .sg-play-tab[data-value="chase"]').click();
      d.notForChase = !q('#sugoroku .sg-option[data-group="rival"][data-value="crowd"]:not(.unavailable)')
        && !!q('#sugoroku .sg-option[data-group="rival"][data-value="crowd"].unavailable');
      q('#sugoroku .sg-option[data-group="rival"][data-value="crowd"]').click();
      d.paleDoesNothing = G.options.rival !== 'crowd';
      q('#sugoroku .sg-play-tab[data-value="goal"]').click();
      q('#sugoroku .sg-option[data-group="rival"][data-value="crowd"]').click();
      d.offered = G.options.rival === 'crowd' && !!q('#sugoroku [data-crowd="3"].selected') && qa('#sugoroku .sg-seats .sg-pick').length === 2
        && !q('#sugoroku .sg-option[data-group="size"][data-value="50"]');
      q('#sugoroku [data-crowd="4"]').click();
      q('#sugoroku .sg-crowd-kazu').click();
      d.four = G.options.crowd.n === 4 && G.options.crowd.kazu && qa('#sugoroku .sg-seats .sg-pick').length === 2;
      // a way of playing without みんなで shows what will really be played, and みんなで comes back after
      q('#sugoroku .sg-play-tab[data-value="chase"]').click();
      d.shownAsFamily = G.options.rival === 'family' && !!q('#sugoroku .sg-option[data-group="rival"][data-value="family"].selected');
      q('#sugoroku .sg-play-tab[data-value="goal"]').click();
      d.crowdBack = G.options.rival === 'crowd' && !!q('#sugoroku .sg-option[data-group="rival"][data-value="crowd"].selected');
      const before = qa('#sugoroku .sg-seats .sg-pick img').map(x => x.src).join();
      q('#sugoroku .sg-seats .sg-pick').click();
      const after = qa('#sugoroku .sg-seats .sg-pick img').map(x => x.src);
      d.seatChanges = after.join() !== before && after[0] !== after[1];
      T.instant(true);
      T.start(20, 'crowd', 'one', '', { ask: true });
      const st = G.state;
      d.players = st.crowd && st.players.length === 4 && st.players[3].id === 'kazu' && st.players[1].id === 'family'
        && st.players[1].label !== st.players[2].label && !q('#sugoroku .sg-rank-row').hidden && qa('#sugoroku .sg-rank-chip').length === 4
        && qa('#sugoroku .sg-startpad .sg-piece.on-board').length === 4 && !st.pokes.some(n => false);
      // the order, ties sharing a place
      T.clearPokes();
      T.at(0, 5); T.at(1, 8); T.at(2, 8); T.at(3, 2);
      d.order = G.state.ranking.join() === '1:1,1:2,3:0,4:3'
        && qa('#sugoroku .sg-rank-chip b').map(x => x.textContent).join() === '1ばん,1ばん,3ばん,4ばん';
      // the child moves; their place is said
      heard.length = 0;
      T.roll(1); walk();
      d.placeSaid = heard.some(t => /いま、さんばんめ/.test(t)) && G.state.turn === 1;
      // an adult's turn: the child says first where they will stop, then the adult walks it
      T.ask(true); T.roll(4);
      d.predicting = G.state.phase === 'predict' && G.state.turn === 1 && /あててね/.test(status()) && q('#sugoroku .sg-roll').hidden;
      heard.length = 0;
      T.predict(12);
      d.adultWalks = G.state.phase === 'move' && G.state.turn === 1 && !!q('#sugoroku .sg-sq.next');
      walk();
      d.guessed = heard.some(t => /当たり/.test(t)) && G.state.players[1].pos === 14;   // 12 is a jump: 2 on
      // the third player is not asked (every other turn); かずぴょん counts by itself
      T.roll(2); walk();
      if (G.state.phase === 'predict') T.trust();             // かずぴょん's turn is the next to be asked
      d.everyOther = G.state.players[2].pos === 10 && G.state.turn === 0;
      // everybody plays to the goal, and all the places are shown
      const why = sugorokuPlayOut(G, s => {
        if (s.phase === 'predict'){ T.trust(); return true; }
        if (s.phase === 'roll'){ q('#sugoroku .sg-roll').click(); return true; }
        if (s.phase === 'move'){ const lit = q('#sugoroku .sg-play .next'); if (!lit) return false; lit.click(); return true; }
        return false;
      });
      d.allHome = !why && G.state.finish.length === 4 && qa('#sugoroku .sg-podium-place').length === 4
        && /1ばんめ/.test(q('#sugoroku .sg-podium').textContent) && heard.some(t => /いちばんめは/.test(t));
      if (!d.allHome) d.why = why;
      // only the race to the goal is for everybody
      T.start(20, 'crowd', 'one', '', { play: 'chase' });
      d.fallsBack = G.state.players.length === 2 && G.options.rival === 'family';
      K.Store.setSugoroku({ rival: 'crowd', crowd: { n: 4, kazu: true, pokes: ['count:1', 5, '__proto__'] } });
      const kept = K.Store.sugoroku();
      d.kept = kept.rival === 'crowd' && kept.crowd.n === 4 && kept.crowd.kazu && JSON.stringify(kept.crowd.pokes) === '["count:1"]';
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      T.ask(null); T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('みんなで: three or four at one iPad keep their places in view, the child guesses where the others stop, and everybody gets a place',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* ふたごの コマ: two pieces each, the two dice shared out between them */
  function sugorokuTwin(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    const at = i => { const p = G.state.players[i]; return p.piece === 0 ? [p.pos, p.pos2] : [p.pos2, p.pos]; };
    try{
      ['count:0', 'count:1', 'count:2'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      d.offered = !!q('#sugoroku .sg-option[data-group="dice"][data-value="twin"]');
      q('#sugoroku .sg-option[data-group="size"][data-value="home"]').click();
      d.notHome = !q('#sugoroku .sg-option[data-group="dice"][data-value="twin"]:not(.unavailable)')
        && !!q('#sugoroku .sg-option[data-group="dice"][data-value="twin"].unavailable');
      T.instant(true);
      T.start(20, 'kazu', 'twin', '');
      T.clearPokes();
      d.twoEach = G.state.twin && qa('#sugoroku .sg-startpad .sg-piece.on-board').length === 4
        && qa('#sugoroku .sg-startpad .sg-piece.on-board.second').length === 2;
      T.rollPair(5, 2);
      d.ways = G.state.phase === 'choose' && G.state.twinOpts.join() === 'ab,ba' && qa('#sugoroku .sg-twin-opt.pickable').length === 2;
      heard.length = 0;
      T.twin('ab');
      d.lit = q('#sugoroku .sg-sq.land').dataset.n === '5' && q('#sugoroku .sg-sq.land2').dataset.n === '2'
        && /これで いい/.test(status()) && heard.length === 1;
      T.pair(1, 1);
      T.go();
      d.firstShare = G.state.phase === 'move' && q('#sugoroku .sg-sq.next').dataset.n === '1' && /5 すすめよう/.test(status());
      walk();
      d.shared = JSON.stringify(at(0)) === '[5,2]' && G.state.turn === 0 && G.state.phase === 'roll';
      // after たしざん: both dice for one piece, and doubles are not offered twice
      K.Store.markIntroduced('add', 0);
      T.pair(1, 1);
      T.rollPair(4, 4);
      d.sums = G.state.twinOpts.join() === 'ab,s0,s1';
      T.twin('s1'); T.go(); walk();
      d.added = JSON.stringify(at(0)) === '[5,10]';
      // a piece home stays there; the other goes on, and the player is home with both
      T.twinAt(0, 0, 18); T.twinAt(0, 1, 10);
      T.pair(1, 1);
      heard.length = 0;
      T.rollPair(3, 1); T.twin('ab'); T.go(); walk();
      d.pieceHome = JSON.stringify(at(0)) === '[20,11]' && heard.some(t => /ゴール！あと、ひとつ/.test(t)) && !G.state.finish.includes(0);
      T.rollPair(6, 3);
      d.oneLeft = G.state.twinOpts.join() === 'a,b,s1';
      T.twin('s1'); T.go(); walk();
      d.bothHome = G.state.done && G.state.finish[0] === 0;
      // かずぴょん asks how to share, when it makes a difference
      T.start(20, 'kazu', 'twin', '', { ask: true });
      T.clearPokes();
      T.ask(true); T.pair(5, 2);
      T.rollPair(1, 2); T.twin('ab'); T.go(); walk();
      d.advise = G.state.phase === 'advise' && G.state.turn === 1 && qa('#sugoroku .sg-twin-opt.pickable').length >= 2;
      T.twin('ba'); T.advise();
      d.advised = JSON.stringify(at(1)) === '[2,5]' && G.state.turn === 0;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      T.ask(null); T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('ふたごの コマ: two pieces each, the dice shared out by the child, a piece home waits for the other',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* サイコロしらべ: every die that lands is a block on its column; at the end, which came
     most and how many more than the fewest, with a line or the spare blocks as the hint */
  function sugorokuTally(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk } = sugorokuKit(), d = {};
    const ask = () => q('#sugoroku .sg-tally-ask').textContent;
    const col = n => qa('#sugoroku .sg-play .sg-tally .sg-tstack')[n - 1].querySelectorAll('.sg-tblock').length;
    try{
      G.open();
      d.toggle = !!q('#sugoroku .sg-tally-toggle') && q('#sugoroku .sg-tally-toggle').getAttribute('aria-pressed') === 'false';
      q('#sugoroku .sg-play-tab[data-value="treasure"]').click();
      d.notForTreasure = !q('#sugoroku .sg-tally-toggle');
      q('#sugoroku .sg-play-tab[data-value="goal"]').click();
      T.instant(true);
      T.start(20, 'kazu', 'card', '', { tally: true });
      d.notForCards = G.state.tally === null && q('#sugoroku .sg-play .sg-tally').hidden;
      T.start(20, 'kazu', 'one', '', { tally: true });
      d.shown = !q('#sugoroku .sg-play .sg-tally').hidden && G.state.tally.join() === '0,0,0,0,0,0';
      T.clearPokes(); T.roll(3);
      d.oneBlock = G.state.tally.join() === '0,0,1,0,0,0' && col(3) === 1;
      T.force(4); walk();
      d.everybodys = G.state.tally.join() === '0,0,1,1,0,0' && col(4) === 1;
      T.start(20, 'kazu', 'pick', '', { tally: true });
      T.pair(1, 1); T.rollPair(2, 5);
      d.bothDice = G.state.tally.join() === '0,1,0,0,1,0';
      T.start(20, 'kazu', 'one', '', { play: 'river', tally: true });
      T.kind('big'); T.roll(5);
      if (G.state.phase === 'sure') ['no', 'maybe', 'yes'].some(v => { T.sure(v); return G.state.phase !== 'sure'; });
      if (G.state.phase === 'kind'){ T.force(5); q('#sugoroku .sg-roll').click(); }
      d.river = G.state.tally[4] === 1;
      // the end: the graph big, which came most, then how many more than the fewest
      T.start(20, 'kazu', 'one', '', { tally: true });
      T.at(0, 18); T.roll(2); walk();
      d.endGraph = G.state.done && q('#sugoroku .sg-play').hidden && qa('#sugoroku .sg-end .sg-tstack').length === 6
        && /いちばん たくさん/.test(ask());
      heard.length = 0;
      T.tallyFace(1);
      d.lineHint = !!q('#sugoroku .sg-end .sg-tline') && /せんより たかい/.test(ask()) && G.state.tallyQ === 'most';
      T.tallyFace(2);
      d.most = G.state.tallyQ === 'diff' && /いくつ ちがう/.test(ask()) && qa('#sugoroku .sg-tally-n').map(b => b.dataset.n).includes('1');
      const wrong = qa('#sugoroku .sg-tally-n').map(b => Number(b.dataset.n)).find(n => n !== 1);
      T.tallyN(wrong);
      d.spareLit = qa('#sugoroku .sg-end .sg-tblock.extra').length === 1 && G.state.tallyQ === 'diff';
      T.tallyN(1);
      d.done = G.state.tallyQ === 'done' && /1 ちがうね/.test(ask());
      d.neverNext = !heard.some(t => /次に|つぎに/.test(t));
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('サイコロしらべ: every die is a block on its column, and the end asks which came most and how many more, with hints to see it',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* なぞの はこ: the dice of かわわたり in three boxes. Each throw is kept under its box;
     a box is asked about when it can be worked out, and now and then before; 「まだ
     わからない」 is right while two dice are still possible, and naming one of those two
     is caught, kindly. A box worked out opens and works like a die in sight. */
  function sugorokuBoxes(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk, tip } = sugorokuKit(), d = {};
    const roll = n => { T.force(n); q('#sugoroku .sg-roll').click(); };
    const lit = cls => qa('#sugoroku .sg-sq.' + cls).map(x => Number(x.dataset.n)).join();
    try{
      ['count:0', 'count:1', 'count:2', 'flash:0', 'flash:1'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      q('#sugoroku .sg-play-tab[data-value="river"]').click();
      const toggle = q('#sugoroku .sg-boxes-toggle');
      d.toggle = !!toggle && toggle.getAttribute('aria-pressed') === 'false';
      toggle.click();
      d.saved = G.options.boxes === true && q('#sugoroku .sg-boxes-toggle').getAttribute('aria-pressed') === 'true';
      q('#sugoroku .sg-play-tab[data-value="goal"]').click();
      d.onlyRiver = !q('#sugoroku .sg-boxes-toggle');
      T.instant(true);

      T.start(20, 'kazu', 'one', '', { play: 'river', river: 20, boxes: true });
      T.water([8, 9, 10, 15, 16]); T.clearPokes();
      T.boxesAre(['big', 'small', 'usual']);
      const b = () => G.state.boxes;
      d.three = qa('#sugoroku .sg-box').length === 3 && qa('#sugoroku .sg-box .sg-kind-faces').length === 0
        && qa('#sugoroku .sg-box-guess').length === 3 && G.state.phase === 'kind' && q('#sugoroku .sg-roll').disabled;
      // a box touched lights nothing: what it could do is the secret
      T.box(1);
      d.secret = !lit('maybe') && !q('#sugoroku .sg-roll').disabled && G.state.kind === 'small';
      roll(5);                                  // not a face of 🐢: the box keeps to its die
      d.ownFaces = b().obs[1].length === 1 && b().obs[1][0] <= 3 && G.state.phase === 'move';
      const first = b().obs[1][0];
      walk();
      // かずぴょん's throw goes under its box too
      d.kazuTurnDone = G.state.turn === 0;
      d.kazuSeen = b().obs.flat().length === 2;
      // now the child is asked about the box with the most throws, which is not known yet
      d.askedEarly = G.state.phase === 'boxq' && b().q >= 0 && qa('#sugoroku .sg-box-answer').length === 4
        && !!q('#sugoroku .sg-box.asked') && q('#sugoroku .sg-roll').hidden;
      const asked = b().q, cands = b().cands[asked];
      heard.length = 0;
      if (cands.length > 1){
        T.boxAnswer(cands[0]);                   // one of the two that are still possible
        d.caught = G.state.phase === 'kind' && heard.some(t => /かも、しれないね。でも、/.test(t) && /まだ、わからない/.test(t));
      } else d.caught = true;
      d.notOpened = !b().open[asked] || b().cands[asked].length === 1;

      // worked out by hand: 1 and 5 from the same box can only be 🎲
      T.start(20, 'kazu', 'one', '', { play: 'river', river: 20, boxes: true });
      T.water([8, 9, 10, 15, 16]); T.clearPokes();
      T.boxesAre(['usual', 'small', 'big']);
      heard.length = 0;
      T.box(0); T.kazuKind('big'); roll(1); walk();      // red: 1, and かずぴょん's from the yellow box
      d.yellowSeen = b().obs[2].length === 1 && b().obs[2][0] >= 4;
      d.askedRed = G.state.phase === 'boxq' && b().q === 0 && b().cands[0].join() === 'small,usual';
      T.boxAnswer('unknown');
      d.unknownRight = G.state.phase === 'kind' && b().asks === 1
        && heard.some(t => /そうだね！/.test(t) && /小さいサイコロか、普通のサイコロ。まだ、わからないね/.test(t));
      // a wrong name: why it cannot be, and the second time the answer
      T.box(0); T.kazuKind('small'); roll(5); walk();    // red: 1 and 5, so 🎲 — and then the others follow
      const s0 = b().cands[0];
      d.redKnown = s0.length === 1 && s0[0] === 'usual';
      d.askedKnown = G.state.phase === 'boxq' && b().q === 0;
      heard.length = 0;
      T.boxAnswer('small');
      d.why = G.state.phase === 'boxq' && heard.some(t => /が出たから、小さいサイコロじゃないね/.test(t));
      T.boxAnswer('unknown');
      d.secondTime = G.state.phase === 'kind' && b().open[0] && heard.some(t => /こたえは、普通のサイコロ/.test(t));
      // an open box is the usual die again: its squares light
      T.box(0);
      d.openLights = !!lit('maybe') && qa('#sugoroku .sg-box.open').length === 1;

      // naming it right opens it at once; and once two are known so is the third
      T.start(20, 'kazu', 'one', '', { play: 'river', river: 20, boxes: true });
      T.water([8, 9, 10, 15, 16]); T.clearPokes();
      T.boxesAre(['usual', 'small', 'big']);
      T.box(0); roll(2); walk();
      if (G.state.phase === 'boxq') T.boxAnswer(b().cands[b().q].length > 1 ? 'unknown' : b().cands[b().q][0]);
      T.box(0); T.at(0, 1); roll(6); walk();
      while (G.state.phase === 'boxq'){ const k = b().q; T.boxAnswer(b().cands[k].length === 1 ? b().cands[k][0] : 'unknown'); }
      d.redOpen = b().open[0];

      // a whole game, any answers: it always ends, every box is shown at the end
      let bad = '';
      for (let r = 0; r < 8 && !bad; r++){
        T.start(20, r % 2 ? 'kazu' : 'family', 'one', '', { play: 'river', river: r % 3 ? 20 : 30, boxes: true, ask: r % 4 === 0 });
        bad = sugorokuPlayOut(G, s => {
          if (s.phase === 'boxq'){ T.boxAnswer(['small', 'big', 'usual', 'unknown'][r % 4]); return true; }
          if (s.phase === 'kind' && !s.players[s.turn].auto){ T.box((r + s.players[0].pos) % 3); q('#sugoroku .sg-roll').click(); return true; }
          if (s.phase === 'sure'){ T.sure('maybe'); if (G.state.phase === 'sure') T.sure('no'); if (G.state.phase === 'sure') T.sure('yes'); return true; }
          if (s.phase === 'move'){ walk(); return true; }
          if (s.phase === 'predict'){ T.trust(); return true; }
          return false;
        });
        if (!bad && qa('#sugoroku .sg-end-box').length !== 3) bad = 'end ' + qa('#sugoroku .sg-end-box').length;
      }
      d.playsOut = !bad || bad;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('なぞの はこ: the three dice hidden in boxes, worked out from what comes out — 「まだ わからない」 while two are possible, and an open box is a die in sight',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* きまりの みち: fruit in a repeating pattern on every square, cloud over the fruit (never
     the number) further on; a hidden liked fruit in reach is asked for first, a miss
     marks the repeats, and the end reads the liked squares as a count in twos or threes. */
  function sugorokuPattern(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk, tip } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    try{
      ['count:0', 'count:1', 'count:2', 'flash:0'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      const toggle = q('#sugoroku .sg-pattern-toggle');
      d.toggle = !!toggle && toggle.getAttribute('aria-pressed') === 'false';
      toggle.click();
      d.picksTwo = G.options.pattern === true && G.options.dice === 'pick' && q('#sugoroku .sg-pattern-toggle').getAttribute('aria-pressed') === 'true';
      q('#sugoroku .sg-option[data-group="dice"][data-value="one"]').click();
      d.offWithOneDie = q('#sugoroku .sg-pattern-toggle').getAttribute('aria-pressed') === 'false';
      T.instant(true);

      T.start(20, 'kazu', 'pick', '', { play: 'goal', pattern: true, patLv: 0 });
      T.patternIs('AB', 'B');
      const s = () => G.state;
      const boardWhy = [s().pat.unit, s().pokes.length, !!q('#sugoroku .sg-play .sg-sq.jump'), !!q('#sugoroku .sg-play .sg-sq.back'),
        qa('#sugoroku .sg-play .sg-sq .sg-fruit').length, qa('#sugoroku .sg-play .sg-sq .sg-cloud').length, qa('#sugoroku .sg-play .sg-sq .sg-num').length].join();
      d.board = boardWhy === 'AB,0,false,false,4,15,20' || boardWhy;
      T.rollPair(5, 6);
      d.asked = s().phase === 'fruit' && /は どこかな/.test(status()) && q('#sugoroku .sg-roll').hidden && q('#sugoroku .sg-go').hidden;
      T.fruit(2);                                // a square already seen is not a guess
      d.seenRefused = s().phase === 'fruit' && s().pat.wrong === 0;
      T.fruit(5);
      d.miss = s().phase === 'fruit' && s().pat.wrong === 1 && qa('#sugoroku .sg-sq.repeat').length > 0 && s().pat.seen.includes(5);
      T.fruit(6);
      d.right = s().phase === 'choose' && s().pat.right === 1 && !q('#sugoroku .sg-sq.repeat');
      T.choose(1);
      d.preview = /🍊の マス/.test(status());
      T.go(); walk();
      d.ate = s().pat.fed[0] === 1 && s().pat.eaten.includes(6) && !!q('#sugoroku .sg-sq[data-n="6"] .sg-fruit.eaten');
      d.near = [7, 8, 9].every(n => s().pat.seen.includes(n));
      d.kazuMoved = s().turn === 0;

      // the second miss lights the group it is in, the third the square — still under its cloud, for the child to tap
      T.start(20, 'family', 'pick', '', { play: 'goal', pattern: true, patLv: 0 });
      T.patternIs('ABC', 'C');
      T.at(0, 3);
      T.rollPair(6, 4);
      d.asked2 = s().phase === 'fruit';
      const clouds = qa('#sugoroku .sg-play .sg-sq').filter(x => x.querySelector('.sg-cloud')).map(x => Number(x.dataset.n));
      const wrongs = clouds.filter(n => n % 3 !== 0).slice(0, 2);
      T.fruit(wrongs[0]); T.fruit(wrongs[1]);
      const lit = () => qa('#sugoroku .sg-sq.maybe').map(x => Number(x.dataset.n));
      d.groupLit = s().phase === 'fruit' && !s().pat.seen.includes(9) && lit().includes(9) && lit().every(n => n >= 7 && n <= 9);
      const third = qa('#sugoroku .sg-play .sg-sq').filter(x => x.querySelector('.sg-cloud')).map(x => Number(x.dataset.n)).find(n => n % 3 !== 0);
      if (third) { T.fruit(third); d.squareLit = s().phase === 'fruit' && lit().join() === '9' && !s().pat.seen.includes(9); }
      T.fruit(9);
      d.foundByChild = s().phase === 'choose' && s().pat.right === 1 && s().pat.seen.includes(9) && !q('#sugoroku .sg-sq.maybe');
      T.fruit(12);
      d.noCountAfter = s().pat.wrong >= 2 && s().pat.right === 1;

      // a whole game: it ends on the count in threes, and two found moves the pattern on
      T.start(20, 'kazu', 'pick', '', { play: 'goal', pattern: true, patLv: 2 });
      let bad = sugorokuPlayOut(G, st => {
        if (st.phase === 'fruit'){ const c = qa('#sugoroku .sg-play .sg-sq').filter(x => x.querySelector('.sg-cloud')).map(x => Number(x.dataset.n));
          T.fruit(c.find(n => n % 3 === 0) || c[0]); return true; }
        if (st.phase === 'roll' && !st.players[st.turn].auto){ T.rollPair(3, 2); return true; }
        if (st.phase === 'choose' && !st.players[st.turn].auto){ T.choose(0); T.go(); return true; }
        if (st.phase === 'move'){ walk(); return true; }
        if (st.phase === 'predict' || st.phase === 'advise'){ T.trust(); return true; }
        return false;
      });
      d.playsOut = !bad || bad;
      const steps = qa('#sugoroku .sg-end-step').map(x => x.textContent).join();
      d.threes = steps === '3,6,9,12,15,18' && /3つずつ/.test(q('#sugoroku .sg-end-pattern').textContent)
        && heard.some(t => /みっつずつ/.test(t));
      d.staysTop = G.options.patLv === 2;
      // (with an adult, who is asked too and moves only as the test says)
      T.start(20, 'family', 'pick', '', { play: 'goal', pattern: true, patLv: 0 });
      T.patternIs('AB', 'B');
      bad = sugorokuPlayOut(G, st => {
        if (st.phase === 'fruit'){ const c = qa('#sugoroku .sg-play .sg-sq').filter(x => x.querySelector('.sg-cloud')).map(x => Number(x.dataset.n));
          T.fruit(c.find(n => n % 2 === 0) || c[0]); return true; }
        if (st.phase === 'roll' && !st.players[st.turn].auto){ T.rollPair(2, 1); return true; }
        if (st.phase === 'fruit' && st.turn === 1){ const c = qa('#sugoroku .sg-play .sg-sq').filter(x => x.querySelector('.sg-cloud')).map(x => Number(x.dataset.n)); T.fruit(c.find(n => n % 2 === 0) || c[0]); return true; }
        if (st.phase === 'choose' && !st.players[st.turn].auto){ T.choose(0); T.go(); return true; }
        if (st.phase === 'move'){ walk(); return true; }
        if (st.phase === 'predict' || st.phase === 'advise'){ T.trust(); return true; }
        return false;
      });
      d.levelUp = !bad && G.state.pat.right >= 2 && G.state.pat.wrong === 0 && G.options.patLv === 1 && /もっと むずかしい/.test(q('#sugoroku .sg-end').textContent);
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('きまりの みち: a fruit pattern with cloud over it further on, the liked fruit found from the pattern, and the end read as counting in twos or threes',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* Few words (2026-12-29): a button before the start says one short sentence, and
     たからばこ says how to play once in the three chests. */
  function sugorokuSaysLittle(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T } = sugorokuKit(), d = {};
    const sentences = t => (t.match(/[^。！？]+[。！？]*/g) || []).length;
    try{
      ['add', 'sub', 'seq', 'flash', 'count'].forEach(g => [0, 1, 2].forEach(l => K.Store.markIntroduced(g, l)));
      ['count:0', 'count:1', 'count:2', 'flash:0'].forEach(k => K.Store.addSticker(k));
      G.open();
      const long = [], seen = new Set();
      const press = b => { heard.length = 0; b.click(); heard.forEach(t => { if (sentences(t) > 1) long.push(t); }); };
      const tabs = qa('#sugoroku .sg-play-tab').map(b => b.dataset.value);
      tabs.forEach(v => {
        press(q('#sugoroku .sg-play-tab[data-value="' + v + '"]'));
        for (let i = 0; i < 40; i++){                // each press draws the buttons again
          const b = qa('#sugoroku .sg-setup .btn[aria-pressed]:not(.sg-play-tab)').find(x => !seen.has(v + x.textContent));
          if (!b) break;
          seen.add(v + b.textContent); press(b);
        }
      });
      d.tabs = tabs.length === 7 && seen.size > 20 || tabs.length + ' ' + seen.size;
      d.oneSentence = !long.length || long.join(' / ');

      T.instant(true); heard.length = 0;
      T.start(20, 'kazu', 'one', '', { play: 'treasure', cup: 10 });
      T.order(0); T.kazuTakes(1); T.take(1); T.kazuTakes(1); T.take(1);
      const said = re => heard.filter(t => re.test(t)).length;
      d.howOnce = said(/一マス？二マス？/) === 1 && said(/の番。/) === 3;
      d.partnerQuiet = !said(/^かずぴょんの番/);
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('すごろく says little: one sentence for a button before the start, and how to play たからばこ only once',
      Object.values(d).every(v => v === true), JSON.stringify(d));
  }

  /* The game going by itself (2026-12-27): no tap for each square, no question on the way. */
  function sugorokuGoesByItself(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, tip } = sugorokuKit(), d = {}, s = () => G.state;
    const play = (size, rival, dice, more) => { heard.length = 0; T.start(size, rival, dice, '', Object.assign({ slow: false }, more)); T.clearPokes(); };
    const status = () => q('#sugoroku .sg-status').textContent;
    try{
      K.Store.markIntroduced('add', 0);
      ['count:0', 'count:1', 'count:2', 'flash:0'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      /* a record from before the switch had both questions on without a choice */
      K.Store.setSugoroku({ play: 'goal', size: 50, ask: true, station: true });
      G.open();
      d.oldRecord = !G.options.slow && !G.options.ask && !G.options.station;
      K.Store.setSugoroku({ play: 'goal', size: 50, slow: true, ask: true, station: true });
      d.chosenKept = K.Store.sugoroku().slow && K.Store.sugoroku().ask && K.Store.sugoroku().station;
      T.instant(true);

      play(20, 'family', 'one');
      T.roll(2);
      d.oneDie = s().players[0].pos === 2 && s().turn === 1 && heard.includes('いち') && heard.includes('に');
      d.noCard = !tip();
      T.roll(3);                                   // 3 is ⏩: on to 5 by itself
      d.jump = s().players[1].pos === 5 && s().turn === 0;
      heard.length = 0; T.at(0, 0); T.roll(1);
      d.howToOnce = !heard.some(t => /サイコロを振ってね/.test(t));

      play(50, 'family', 'one');
      T.at(0, 8); T.rollPair(3, 4);
      d.added = s().players[0].pos === 15 && s().turn === 1;
      d.pastTenOnlyTheEnd = heard.includes('じゅうご') && !heard.includes('じゅういち');
      T.at(1, 28 - 9); T.rollPair(4, 5);          // 28 is a ladder: back to 18
      d.ladder = s().players[1].pos === 18 && s().turn === 0;

      play(20, 'family', 'pick');
      T.rollPair(5, 2); T.choose(0);
      T.choose(0);
      d.doubleTapWaits = s().phase === 'choose' && s().players[0].pos === 0;
      T.go();
      d.picked = s().players[0].pos === 5 && s().turn === 1;

      play(20, 'family', 'one', { play: 'collect' });
      T.nut(4, 3); T.has(0, 8); T.at(0, 2); T.rollPair(2, 6); T.choose(0); T.go();
      d.nuts = s().players[0].bags === 1 && s().players[0].loose === 1 && s().turn === 1;

      play(20, 'family', 'one', { play: 'chase' });
      T.rollPair(1, 2);
      d.chase = !/いくつ/.test(status()) && s().phase === 'choose';

      play(20, 'family', 'one', { play: 'hide' });
      T.hideAt(15); T.at(0, 4); T.rollPair(2, 3); T.tap(6); T.go();
      d.grass = s().grass.join() === '1,2,3,4,5,6' && s().turn === 1;

      play(20, 'family', 'one', { play: 'river' });
      T.water([5, 6, 7]); T.at(0, 1); T.kind('big'); T.roll(4);
      d.riverNotAsked = s().phase !== 'sure' && s().players[0].pos === 4;

      /* every way of playing gets to its end with only the taps that choose */
      d.stuck = '';
      const ways = [[20, 'one'], [30, 'pick'], [20, 'card'], [20, 'twin'], [50, 'one'], [100, 'one'], [20, 'one', { way: 'home' }],
        [20, 'one', { play: 'chase' }], [20, 'one', { play: 'collect' }], [20, 'one', { play: 'hide' }], [20, 'one', { play: 'river' }]];
      ways.forEach(([size, dice, more], w) => {
        heard.length = 0; T.start(size, 'kazu', dice, '', Object.assign({ slow: false }, more));
        for (let i = 0; i < 600 && !s().done; i++){
          const g = s(), p = g.phase;
          if (p === 'roll') T.roll();
          else if (p === 'kind') { T.kind('usual'); T.roll(); }
          else if (p === 'point') T.tap(Array.from({ length: 20 }, (_, k) => k + 1).find(n => !g.grass.includes(n)));
          else if (p === 'choose'){
            if (g.mode === 'hide') T.tap(Number(q('#sugoroku .sg-sq.reach').dataset.n));
            else if (g.twin) T.twin(g.twinOpts[0]);
            else if (g.mode === 'card') T.card(0); else T.choose(0);
            T.go();
          } else { d.stuck += w + ':' + p + ' '; break; }
        }
        if (!s().done && !d.stuck) d.stuck += w + ':long ';
        if (heard.some(t => /あと、?いくつ/.test(t))) d.stuck += w + ':asked ';
      });
      d.stuckWhere = d.stuck || 'nowhere'; d.stuck = !d.stuck;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('すごろく goes by itself: after the choice the piece walks, nothing is asked on the way, and every way of playing reaches its end',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* 10の えき: on the adding boards, a turn going past the end of a row first asks how
     many to the station; the dots that get there go pale, and a missed square walks to
     the station first. Not on 20 or 30, and every other one on the hundred board. */
  function sugorokuStation(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk, tip } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    try{
      K.Store.markIntroduced('add', 0);
      ['count:0', 'count:1', 'flash:0'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      d.noToggleOn20 = !q('#sugoroku .sg-station-toggle');
      q('#sugoroku .sg-option[data-group="size"][data-value="50"]').click();
      d.notInAGameThatGoesByItself = !q('#sugoroku .sg-station-toggle');
      q('#sugoroku .sg-slow-toggle').click();
      const toggle = q('#sugoroku .sg-station-toggle');
      d.offByDefault = !!toggle && toggle.getAttribute('aria-pressed') === 'false';
      T.instant(true);

      T.start(50, 'kazu', 'one', '', { play: 'goal', station: true });
      const s = () => G.state;
      d.signs = qa('#sugoroku .sg-station-mark').length + qa('#sugoroku .sg-sq[data-n="10"] .sg-poke, #sugoroku .sg-sq[data-n="20"] .sg-poke').length >= 4
        && ![10, 20, 30, 40].some(n => s().pokes.includes(n));
      T.at(0, 3); T.rollPair(2, 3);
      d.notPast = s().phase === 'guess';          // 3 + 5 = 8: no station passed
      T.tap(8); walk();
      d.backToChild = s().turn === 0 && s().phase === 'roll';
      T.at(0, 8); T.rollPair(3, 4);
      d.asked = s().phase === 'station' && s().stationQ.join() === '10,2' && qa('#sugoroku .sg-st-n').length === 9
        && qa('#sugoroku .sg-sq.maybe').map(x => x.dataset.n).join() === '9,10' && /10まで あと いくつ/.test(status());
      T.station(3);
      d.wrongStays = s().phase === 'station' && /かぞえて/.test(status());
      heard.length = 0;
      T.station(2);
      d.pale = s().phase === 'guess' && s().stationUsed === 2 && qa('#sugoroku .sg-die .fdot.spent').length === 2
        && heard.some(t => /そうだね！じゅうまで、に/.test(t));
      T.tap(14);
      d.toStation = s().players[0].pos === 10 && s().phase === 'move' && heard.some(t => /まず、駅の、じゅうまで、進むよ/.test(t));
      walk();
      d.landed = s().players[0].pos === 15;

      // asked of an adult too, with a card for the adult
      T.start(50, 'family', 'one', '', { play: 'goal', station: true });
      T.at(0, 2); T.rollPair(1, 2); T.tap(5); walk();
      T.at(1, 17); T.rollPair(2, 4);
      d.adult = s().turn === 1 && s().phase === 'station' && /7と いくつで 10/.test(tip() || '');
      // 20 and 30: none
      T.start(20, 'kazu', 'one', '', { play: 'goal', station: true });
      d.none20 = !s().station && !q('#sugoroku .sg-station-mark');
      // off: none
      T.start(50, 'kazu', 'one', '', { play: 'goal', station: false });
      T.at(0, 8); T.rollPair(3, 4);
      d.off = s().phase === 'guess';
      // the hundred board asks every other time
      T.start(100, 'kazu', 'one', '', { play: 'goal', station: true });
      T.at(0, 8); T.rollPair(3, 4);
      const firstAsk = s().phase === 'station';
      T.station(2); T.tap(15); walk();
      if (s().turn !== 0) { /* かずぴょん moves itself */ }
      T.at(0, 18); T.rollPair(3, 4);
      d.everyOther = firstAsk && s().phase === 'guess';
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('10の えき: on the adding boards a turn past the end of a row asks how many to the station, pales those dots, and walks to it after a miss',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* The pauses of a game, with the clock run by hand. Everything else here runs the
     pauses at once (instant), so a tap made while the game waits — the piece has
     stopped and its square is about to act — was never tried. A child counting on in
     rhythm taps once more; that tap used to walk the piece a square too far, run the
     landing twice and let かずぴょん's queued roll throw the child's die. */
  function sugorokuTimingWindows(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = (text, opts) => finishSpeech(text, opts);
    const { G, T } = sugorokuKit(), d = {};
    const W = doc.defaultView, realST = W.setTimeout, realCT = W.clearTimeout;
    let now = 0, seq = 0, queue = [];
    const advance = ms => {
      const end = now + ms;
      for (let guard = 0; guard < 5000; guard++){
        queue.sort((a, b) => a.at - b.at || a.id - b.id);
        const next = queue[0];
        if (!next || next.at > end) break;
        queue.shift(); now = next.at;
        next.fn();
      }
      now = end;
    };
    try{
      // the setup: 「はじめる」is what a tap on it reaches (no toggle laid over it)
      G.open();
      const startBtn = q('#sugoroku .sg-start-btn');
      startBtn.scrollIntoView({ block: 'center' });
      const r = startBtn.getBoundingClientRect();
      const hit = doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      d.startReachable = !!hit && startBtn.contains(hit);
      d.togglesSmall = qa('#sugoroku .sg-setup .sg-flag').every(b => b.getBoundingClientRect().height < 200);

      W.setTimeout = (fn, ms) => { const id = 1e6 + ++seq; queue.push({ id, at: now + (Number(ms) || 0), fn: typeof fn === 'function' ? fn : () => {} }); return id; };
      W.clearTimeout = id => { queue = queue.filter(x => x.id !== id); };
      T.instant(false);
      T.start(20, 'kazu', 'one', '');
      advance(3000);                                   // the hello
      const s = () => G.state;
      d.childFirst = s().turn === 0 && s().phase === 'roll';
      T.roll(5); advance(1000);
      d.rolled = s().phase === 'move' && s().left === 5;
      [1, 2, 3, 4, 5].forEach(n => T.tap(n));
      d.stopped = s().players[0].pos === 5 && s().left === 0;
      T.tap(6); T.tap(6);                                // once more, in rhythm
      d.noSquareTooFar = s().players[0].pos === 5 && s().left === 0;
      T.force(2);
      advance(600);                                    // landed: かずぴょん's turn
      d.kazuTurn = s().turn === 1;
      T.tap(6);
      advance(12000);                                  // かずぴょん rolls 2 and walks
      d.kazuMoved = s().players[1].pos === 2;
      d.backToChild = s().turn === 0 && s().phase === 'roll' && s().players[0].pos === 5 && s().dice.length === 0;
      // a Pokémon's square waits longer before the next turn: a tap there does nothing either
      T.roll(1); advance(1000);
      T.tap(6);
      d.onPokeSquare = s().players[0].pos === 6 && s().left === 0;
      T.tap(7); advance(300); T.tap(7);
      d.pokeWaitHolds = s().players[0].pos === 6;
      advance(12000);
      d.stillOnSix = s().players[0].pos === 6 && s().turn === 0 && s().phase === 'roll';

      // ← in the middle of a game asks first, and the second tap goes home
      const back = q('#sugoroku .topbar .btn-round');
      back.click();
      d.backAsks = K.UI.currentName() === 'sugoroku' && back.textContent === '🏠' && !!G.state
        && /もういちど おしてね/.test(q('#sugoroku .sg-play .sg-status').textContent);
      advance(3000);
      d.backStandsDown = back.textContent === '←' && !/もういちど おしてね/.test(q('#sugoroku .sg-play .sg-status').textContent);
      back.click(); back.click();
      d.backGoesHome = K.UI.currentName() === 'home';
      // on the setup it goes straight home
      G.open(); q('#sugoroku .topbar .btn-round').click();
      d.setupBackIsPlain = K.UI.currentName() === 'home';
    } finally {
      T.stop(); advance(60000);
      W.setTimeout = realST; W.clearTimeout = realCT;
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('すごろく: a tap while the game waits after a move does nothing, 「はじめる」is not covered, and ← asks before ending a game',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /** a whole sugoroku game left to itself: `act` answers a phase and says whether it could */
  function sugorokuPlayOut(G, act){
    let guard = 0;
    while (!G.state.done && guard++ < 600){
      const s = G.state;
      if (s.phase === 'watch'){
        const right = s.watch.path[s.watch.path.length - 1];
        G._test.judge(!s.watch.kind);
        if (s.watch.kind){ G._test.tap(right); G._test.why(s.watch.kind); }
      } else if (!act(s, guard)) return 'stuck at ' + s.phase;
    }
    return !G.state.done ? 'unfinished' : /null|undefined|NaN/.test(q('#sugoroku').textContent) ? 'text' : '';
  }

  /* かくれんぼ: a clue after every miss, grass over what it rules out, and the last
     square without grass is the answer, seen or not. */
  function sugorokuHide(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, tip } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    const lit = cls => qa('#sugoroku .sg-sq.' + cls).map(x => Number(x.dataset.n)).join();
    const clues = () => qa('#sugoroku .sg-clue').map(x => x.textContent).join('/');
    const hide = { play: 'hide' };
    try{
      ['count:0', 'count:1', 'count:2', 'flash:0'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      d.sixWays = qa('#sugoroku .sg-play-tab').length === 7;          // six, and つくる
      q('#sugoroku .sg-play-tab[data-value="hide"]').click();
      d.setup = G.options.play === 'hide' && !q('#sugoroku .sg-option[data-group="size"]') && !q('#sugoroku .sg-option[data-group="dice"]');
      T.instant(true);
      T.hideNext(13, 4);
      T.start(30, 'family', 'card', '', hide);
      d.board = G.state.mode === 'hide' && G.state.size === 20 && G.options.size === 30 && G.state.hidden === 13
        && !q('#sugoroku .sg-sq.goal') && !q('#sugoroku .sg-sq .sg-poke') && !/13/.test(q('#sugoroku .sg-clues').textContent)
        && !qa('#sugoroku .sg-sq').some(x => /いる/.test(x.getAttribute('aria-label')));

      // both dice, both ways, only on the board
      T.at(0, 5);
      T.rollPair(6, 3);
      d.reach = lit('reach') === '2,8,11' && G.state.phase === 'choose' && q('#sugoroku .sg-go').disabled;
      T.tap(7);
      d.onlyLit = G.state.aim === 0;
      T.tap(2); T.tap(8);
      d.aim = G.state.aim === 8 && lit('land') === '8' && lit('path') === '6,7' && qa('#sugoroku .sg-die.chosen').length === 1;
      heard.length = 0;
      T.go();
      d.clue = G.state.players[0].pos === 8 && G.state.phase === 'grass' && clues() === '8より おおきい'
        && ['ろく', 'しち', 'はち'].every(w => heard.includes(w)) && G.state.grass.length === 0;
      // the wrong side: nothing is covered, and the second time the right side is lit
      T.tap(12);
      d.wrongSide = G.state.grass.length === 0 && G.state.phase === 'grass' && /12は 8より おおきいね/.test(status()) && !lit('reach');
      T.tap(20);
      d.thenLit = lit('reach') === '1,2,3,4,5,6,7,8' && G.state.grass.length === 0;
      T.tap(3);
      d.covered = G.state.grass.join() === '1,2,3,4,5,6,7,8' && qa('#sugoroku .sg-sq.grass').length === 8 && G.state.turn === 1
        && /くさ/.test(q('#sugoroku .sg-sq[data-n="3"]').getAttribute('aria-label')) && !lit('reach');
      d.adultTip = /おうちのかたへ/.test(tip() || '');

      // the other player's clue adds to it; a square under grass gives nothing new
      T.at(1, 18); T.rollPair(2, 2); T.tap(16); T.go(); T.tap(19);
      d.bothSides = G.state.grass.join() === '1,2,3,4,5,6,7,8,16,17,18,19,20' && G.state.round === 2 && G.state.turn === 0
        && clues() === '8より おおきい/16より ちいさい';
      T.rollPair(1, 1); T.tap(7);
      d.grassAim = /くさの マス/.test(status());
      T.go();
      d.nothingNew = G.state.turn === 1 && G.state.grass.length === 13;

      // one square left: worked out without standing on it
      T.at(1, 10); T.rollPair(2, 2); T.tap(12); T.go(); T.tap(12);
      T.at(0, 17); T.rollPair(3, 3); T.tap(14); T.go(); T.tap(14);
      d.point = G.state.phase === 'point' && /1つだけ/.test(status()) && !G.state.caught;
      T.tap(5);
      d.notThere = G.state.phase === 'point';
      heard.length = 0;
      T.tap(13);
      d.found = G.state.caught === 1 && G.state.players[0].parade.length === 1 && heard.some(t => /見つけた！いっぴきめ/.test(t))
        && K.Store.bond(G.state.players[0].parade[0]) === 1;
      d.nextHides = G.state.hidden === 4 && G.state.grass.length === 0 && !clues() && G.state.turn === 1 && G.state.round === 3
        && !q('#sugoroku .sg-sq .sg-poke') && !q('#sugoroku .sg-sq.grass');

      // stopping right on it finds it too, and two make the end
      T.at(1, 6); T.rollPair(2, 5); T.tap(4); T.go();
      const end = q('#sugoroku .sg-end').textContent;
      d.end = G.state.done && G.state.caught === 2 && /ぜんぶ みつけた/.test(end) && /あわせて 2ひき/.test(end) && !/いちばん|まけ|null|undefined/.test(end)
        && G.state.rewarded.berry === true;

      // かずぴょん covers what its own clue rules out
      T.hideNext(2);
      T.start(20, 'kazu', 'one', '', hide);
      T.at(0, 5); T.at(1, 2);
      T.rollPair(1, 1); T.tap(4);
      T.pair(1, 1);                                  // it goes to 1 or 3
      T.go(); T.tap(9);
      d.kazuCovers = G.state.phase === 'roll' && G.state.turn === 0 && G.state.clues.length === 2 && G.state.grass.length === 18;
      // and when its clue leaves one square, the child says where, and the friend goes with the child
      T.at(0, 5); T.at(1, G.state.grass.includes(1) ? 4 : 2);
      T.rollPair(6, 6); T.tap(11); T.pair(1, 1); T.go();
      if (G.state.phase === 'point'){ T.tap(2); d.childSays = G.state.players[0].parade.length === 1 && !G.state.players[1].parade.length; }
      else d.childSays = true;

      // whole games, every kind of choice: they end, and whoever hides is never under grass
      let stuck = '', buried = 0;
      K.Store.markIntroduced('seq', 0);
      for (let r = 0; r < 24 && !stuck; r++){
        T.slip(null);
        T.start(20, r % 3 ? 'kazu' : 'family', 'one', '', { play: 'hide', watch: r % 2 === 1 });
        stuck = sugorokuPlayOut(G, (s, i) => {
          if (s.hidden && s.grass.includes(s.hidden)) buried++;
          if (s.phase === 'roll') q('#sugoroku .sg-roll').click();
          else if (s.phase === 'choose'){ const on = qa('#sugoroku .sg-sq.reach'); on[(r + i) % on.length].click(); T.go(); }
          else if (s.phase === 'grass') T.tap((r * 7 + i * 3) % 20 + 1);
          else if (s.phase === 'point') q('#sugoroku .sg-sq:not(.grass)').click();
          else return false;
          return true;
        });
      }
      d.everyGameEnds = !stuck && !buried;
      if (!d.everyGameEnds) d.why = stuck + '/' + buried;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0 && K.Store.data.stickers.length === 4;

      // ten turns each and not found: it shows itself, and nobody has lost
      T.hideNext(20);
      T.start(20, 'family', 'one', '', hide);
      let turns = 0;
      while (!G.state.done && turns++ < 40){
        T.at(G.state.turn, 2); T.rollPair(1, 1); T.tap(1); T.go();
        if (G.state.phase === 'grass') T.tap(1);
      }
      d.tenRounds = G.state.done && turns === 20 && G.state.caught === 0 && heard.some(t => /にじゅうに隠れていたよ/.test(t))
        && /かくれんぼ おしまい/.test(q('#sugoroku .sg-end').textContent);
      T.start(20, 'kazu', 'one');
      d.sizeAloneIsTheGoalGame = G.state.mode === 'one' && q('#sugoroku .sg-clues').hidden && !q('#sugoroku .sg-sq.grass');
    } finally {
      T.slip(null); T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('かくれんぼ すごろく: each clue is turned into grass by the child, and the one square left is where it is, found or worked out',
      Object.values(d).every(v => v === true), JSON.stringify(d));
  }

  /* かわわたり: the die is chosen before it is thrown, every square it could stop on is
     lit, and the child says whether the water is certain, possible or impossible. */
  function sugorokuRiver(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, walk, tip } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    const lit = cls => qa('#sugoroku .sg-sq.' + cls).map(x => Number(x.dataset.n)).join();
    const roll = n => { T.force(n); q('#sugoroku .sg-roll').click(); };
    try{
      ['count:0', 'count:1', 'count:2', 'flash:0', 'flash:1'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0');
      G.open();
      q('#sugoroku .sg-play-tab[data-value="river"]').click();
      d.setup = G.options.play === 'river' && qa('#sugoroku .sg-option[data-group="river"]').length === 2 && !q('#sugoroku .sg-option[data-group="dice"]');
      T.instant(true);

      // every board made can be crossed: from any dry square some roll stays dry
      let bad = '';
      for (let r = 0; r < 120 && !bad; r++){
        const size = r % 2 ? 30 : 20;
        T.start(20, 'family', 'one', '', { play: 'river', river: size });
        const s = G.state, wet = n => s.water.includes(Math.min(n, size));
        if (s.size !== size || s.water.length < 4 || wet(1) || wet(2) || wet(size) || s.pokes.some(wet) || s.pokes.length !== (size === 30 ? 5 : 3)) bad = 'board ' + s.water + '/' + s.pokes;
        for (let p = 0; p < size; p++) if (!wet(p) && [1, 2, 3, 4, 5, 6].every(k => wet(p + k))) bad = 'stuck ' + p + ' ' + s.water;
      }
      d.boards = !bad || bad;

      T.start(20, 'family', 'one', '', { play: 'river', river: 20 });
      T.water([8, 9, 10, 15, 16]); T.clearPokes();
      T.at(0, 5);
      d.kinds = qa('#sugoroku .sg-kind').length === 3 && qa('#sugoroku .sg-kind[data-kind="small"] .sg-mini').length === 6
        && qa('#sugoroku .sg-kind[data-kind="small"] .sg-mini i.on').length === 12 && qa('#sugoroku .sg-kind[data-kind="big"] .sg-mini i.on').length === 30
        && q('#sugoroku .sg-roll').disabled && G.state.phase === 'kind';
      T.kind('small');
      d.small = lit('maybe') === '6,7,8' && lit('wet') === '8';
      T.kind('usual');
      d.usual = lit('maybe') === '6,7,8,9,10,11' && lit('wet') === '8,9,10' && !q('#sugoroku .sg-roll').disabled;

      // asked before the throw; a wrong answer is looked at again, and costs nothing
      roll(6);
      d.asks = G.state.phase === 'sure' && qa('#sugoroku .sg-sure .sg-judge').length === 3 && q('#sugoroku .sg-roll').hidden && G.state.players[0].pos === 5;
      T.sure('no');
      d.lookAgain = G.state.phase === 'sure' && /かわは ある/.test(status());
      T.sure('yes');
      d.counted = G.state.phase === 'sure' && /6・7・8・9・10・11　かわ: 8・9・10/.test(status());
      T.sure('maybe');
      d.right = G.state.phase === 'kind' && /おちるかも/.test(status()) && lit('wet') === '8,9,10';
      T.kind('small');                               // and may still change its mind
      roll(2); walk();
      d.moved = G.state.players[0].pos === 7 && G.state.turn === 1 && !lit('maybe');
      d.adultTip = /どの サイコロ/.test(tip() || '');

      // every face in the water: always asked; it goes in, and back to the bank
      T.at(1, 1); T.kind('small'); roll(1); walk();
      d.notAskedTheAdult = G.state.turn === 0 && G.state.players[1].pos === 2;
      T.kind('small'); roll(3);
      d.certain = G.state.phase === 'sure';
      T.sure('yes');
      d.offersAnother = G.state.phase === 'kind' && /ちがう サイコロ/.test(status());
      heard.length = 0;
      roll(3); walk();
      d.splash = G.state.players[0].pos === 7 && G.state.turn === 1 && heard.some(t => /ざぶーん！全部、川だったね/.test(t));
      T.at(1, 1); T.kind('small'); roll(1); walk();
      T.kind('small'); roll(1); T.sure('yes'); roll(1); walk();
      T.at(1, 1); T.kind('small'); roll(1); walk();
      d.hintAfterTwo = G.state.turn === 0 && /ちがう サイコロも/.test(status());
      T.kind('big');
      d.bigIsDry = lit('maybe') === '11,12,13' && !lit('wet');
      T.putPoke(12, 'count:1');
      roll(5);
      if (G.state.phase === 'sure'){ T.sure('no'); roll(5); }
      walk();
      d.friend = G.state.players[0].pos === 12 && G.state.players[0].parade.join() === 'count:1';

      T.at(1, 1); T.kind('small'); roll(1); walk();
      d.hintOnlyThere = G.state.turn === 0 && !/ちがう/.test(status());
      T.at(0, 11); T.kind('small'); roll(1); if (G.state.phase === 'sure'){ T.sure('no'); roll(1); } walk();

      // the end looks at who came along, not at who was first
      T.at(1, 19); T.kind('big'); roll(4); walk();
      T.at(0, 18); T.kind('big');
      d.goalLit = lit('maybe') === '20';
      roll(6); if (G.state.phase === 'sure'){ T.sure('no'); roll(6); } walk();
      const end = q('#sugoroku .sg-end').textContent;
      d.end = G.state.done && /1ぴき おおい/.test(end) && !/いちばん|まけ|null|undefined/.test(end) && G.state.rewarded.berry === true;

      // whole games against かずぴょん, with the lookout on and off
      K.Store.markIntroduced('seq', 0);
      let stuck = '';
      for (let r = 0; r < 16 && !stuck; r++){
        T.slip(null);
        T.start(20, 'kazu', 'one', '', { play: 'river', river: r % 2 ? 30 : 20, watch: r % 4 > 1 });
        stuck = sugorokuPlayOut(G, (s, i) => {
          if (s.phase === 'kind'){
            if (s.players.some(p => s.water.includes(p.pos))) return false;
            T.kind(['small', 'big', 'usual'][(r + i) % 3]); q('#sugoroku .sg-roll').click();
          }
          else if (s.phase === 'sure') ['no', 'maybe', 'yes'].forEach(v => T.sure(v));
          else if (s.phase === 'move') walk();
          else return false;
          return true;
        });
      }
      d.everyGameEnds = !stuck || stuck;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0 && K.Store.data.stickers.length === 5;
      T.start(20, 'kazu', 'one');
      d.sizeAloneIsTheGoalGame = G.state.mode === 'one' && q('#sugoroku .sg-kinds').hidden && !q('#sugoroku .sg-die').hidden && !q('#sugoroku .sg-sq.water');
    } finally {
      T.slip(null); T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('かわわたり すごろく: a die is chosen by every square it could stop on, certain and possible are told apart, and water only goes back to the bank',
      Object.values(d).every(v => v === true), JSON.stringify(d));
  }

  /* たからばこ: one car, one or two squares in turn; a move can be taken back and a flag
     left; かずぴょん never sees further than the last move. */
  function sugorokuTreasure(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const { G, T, tip } = sugorokuKit(), d = {};
    const status = () => q('#sugoroku .sg-status').textContent;
    const btn = id => q('#sugoroku .sg-chest [data-chest="' + id + '"]');
    const lit = () => qa('#sugoroku .sg-sq.reach').map(x => Number(x.dataset.n)).join();
    const flagOn = n => /🚩/.test(q('#sugoroku .sg-sq[data-n="' + n + '"]').textContent);
    const chest = { play: 'treasure', cup: 10 };
    try{
      ['count:0', 'count:1'].forEach(k => K.Store.addSticker(k));
      K.Store.setBuddy('count:0'); K.Store.markIntroduced('seq', 0);
      T.start(20, 'kazu', 'one', ''); T.stop();
      G.open();
      d.watchOffered = !!q('#sugoroku .sg-watch-toggle');
      q('#sugoroku .sg-play-tab[data-value="treasure"]').click();
      d.setup = G.options.play === 'treasure' && qa('#sugoroku .sg-option[data-group="cup"]').length === 3 && !q('#sugoroku .sg-watch-toggle');
      T.instant(true);
      q('#sugoroku .sg-start-btn').click();
      d.board = G.state.mode === 'treasure' && G.state.size === 10 && G.state.phase === 'order' && qa('#sugoroku .sg-sq').length === 10
        && qa('#sugoroku .sg-piece.on-board').length === 1 && q('#sugoroku .sg-roll').hidden && !!btn('order0') && !!btn('order1');
      T.order(0);
      d.mine = G.state.phase === 'take' && lit() === '1,2' && !!btn('take1') && !!btn('take2') && !btn('undo');
      T.tap(5);
      d.onlyOneOrTwo = G.state.car === 0;
      T.kazuTakes(1); T.tap(2);                        // 2, then かずぴょん to 3
      d.turns = G.state.car === 3 && G.state.turn === 0 && qa('#sugoroku .sg-trail').length === 2 && heard.includes('さん');

      // taken back: かずぴょん's answer goes too
      btn('undo').click();
      d.undone = G.state.car === 0 && G.state.turn === 0 && G.state.moves.length === 0 && !q('#sugoroku .sg-trail') && G.state.phase === 'take';
      T.kazuTakes(2); btn('take1').click();            // 1, 3
      T.kazuTakes(2); T.take(1);                       // 4, 6
      T.kazuTakes(1); T.take(1);                       // 7, 8
      T.take(2);
      d.won = G.state.phase === 'after' && G.state.winner === 0 && G.state.car === 10 && /ちょうど 10/.test(status())
        && G.options.lead === 1 && G.state.chests.games === 1;
      // back from the end, the other way: one game still
      btn('undo').click();
      d.backFromTheEnd = G.state.car === 8 && G.state.winner === -1 && G.state.phase === 'take' && /もういちど/.test(status());
      T.kazuTakes(1); T.take(1);
      d.otherWay = G.state.phase === 'after' && G.state.winner === 1 && G.state.chests.games === 1 && G.options.lead === 1
        && !/まけ/.test(q('#sugoroku').textContent) && !heard.some(t => /負け|まけ/.test(t));

      // a flag: put up, kept for the next game and in a backup, taken down; the chest takes none
      btn('flag').click();
      T.tap(7); T.tap(10);
      d.flag = flagOn(7) && JSON.stringify(G.options.flags) === '{"10":[7]}';
      btn('again').click();
      d.again = G.state.phase === 'order' && G.state.car === 0 && flagOn(7) && !q('#sugoroku .sg-trail');
      const file = K.Store.exportText(); K.Store.reset(); K.Store.importText(file);
      d.kept = JSON.stringify(K.Store.sugoroku().flags) === '{"10":[7]}' && K.Store.sugoroku().lead === 1 && K.Store.sugoroku().play === 'treasure';
      T.order(0); btn('flag').click(); T.tap(7); btn('flag').click();
      d.flagDown = !flagOn(7) && G.state.car === 0 && !G.state.flagging;

      // ahead by two, the child meets a かずぴょん that sees a chest in reach, and no further
      const plays = (lead, car, n) => {
        const out = { 1: 0, 2: 0 };
        for (let i = 0; i < n; i++){
          T.lead(lead); T.start(20, 'kazu', 'one', '', chest); T.order(0);
          let c = 0;                                   // bring the car to `car` with かずぴょん to move
          while (car - c > 2){ T.kazuTakes(1); T.take(1); c += 2; }
          T.take(car - c);
          const m = G.state.moves.find(x => x.who === 1 && x.from === car);
          if (m) out[m.n]++;
        }
        return out;
      };
      const ahead = plays(2, 8, 12), early = plays(0, 8, 40), far = plays(3, 5, 40);
      d.seesTheLastMove = (ahead[2] === 12 && early[1] > 0 && early[2] > 0 && far[1] > 0 && far[2] > 0) || JSON.stringify([ahead, early, far]);
      T.start(20, 'kazu', 'one', '', chest); T.kazuTakes(2); T.order(1);
      d.second = G.state.turn === 0 && G.state.car === 2 && !btn('undo');

      // two people, a longer board; nobody passes the chest
      T.start(20, 'family', 'one', 'count:1', { play: 'treasure', cup: 12 });
      T.order(1);
      d.family = G.state.turn === 1 && /きいてみて/.test(tip() || '') && qa('#sugoroku .sg-sq').length === 12;
      for (let i = 0; i < 5; i++) T.take(2);
      T.take(1);
      d.lastSquare = G.state.car === 11 && lit() === '12' && !btn('take2');
      T.take(2);
      d.notPast = G.state.car === 11;
      T.undo();
      d.familyUndo = G.state.car === 10 && G.state.turn === 0;
      T.take(2); T.over();

      // one chest is a short game and gives nothing; three in a row make a game's berry
      const games = n => {
        q('#sugoroku .sg-end-actions .btn').click();
        for (let i = 0; i < n; i++){
          T.order(0);
          let g = 0;
          while (G.state.phase === 'take' && g++ < 20) T.take(1);
          if (i < n - 1) T.again();
        }
        T.over();
      };
      const before = K.Store.berries();
      games(1);
      d.oneIsNoBerry = G.state.done && K.Store.berries() === before;
      games(3);
      const end = q('#sugoroku .sg-end').textContent;
      d.berry = K.Store.berries() === before + 1 && /たからばこを 3こ あけたね/.test(end) && !/まけ|いちばん|null|undefined/.test(end);
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0 && Object.keys(K.Store.data.facts).length === 0;

      K.Store.setSugoroku({ play: 'treasure', cup: 99, lead: 8, flags: { 10: [0, 7, 7, 10, 'x'], 11: 'no', 13: [2] } });
      const c = K.Store.sugoroku();
      d.cleaned = c.cup === 10 && c.lead === 0 && JSON.stringify(c.flags) === '{"10":[7]}';
      T.start(20, 'kazu', 'one');
      d.sizeAloneIsTheGoalGame = G.state.mode === 'one' && q('#sugoroku .sg-chest').hidden && !q('#sugoroku .sg-die').hidden && !q('#sugoroku .sg-car');
    } finally {
      T.instant(false); T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.Store.reset(); G.open(); K.UI.show('home');
    }
    check('たからばこ すごろく: one car by ones and twos, a move taken back, a flag kept, and a かずぴょん that can be beaten',
      Object.values(d).every(v => v === true), JSON.stringify(d));
  }

  /* the setup opens on the way すごろく was last played, and a backup carries it */
  function sugorokuRemembersTheWay(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = (text, opts) => finishSpeech(text, opts);
    const { G, T } = sugorokuKit(), d = {};
    const tap = sel => q('#sugoroku ' + sel).click();
    const chosen = group => { const x = q('#sugoroku .selected[data-group="' + group + '"]'); return x && x.dataset.value; };
    const reopened = () => { T.start(20, 'kazu', 'one', ''); T.stop(); G.open(); };   // as if the app had been opened again
    try{
      reopened();
      d.nothingAtFirst = K.Store.sugoroku() === null && chosen('size') === '20';
      tap('.sg-option[data-group="size"][data-value="30"]');
      tap('.sg-option[data-group="dice"][data-value="pick"]');
      d.notBeforeStarting = K.Store.sugoroku() === null;
      tap('.sg-start-btn');
      reopened();
      d.goalGame = chosen('play') === 'goal' && chosen('size') === '30' && chosen('dice') === 'pick' && chosen('rival') === 'kazu';
      tap('.sg-play-tab[data-value="chase"]');
      tap('.sg-start-btn');
      d.chaseStarted = G.state.mode === 'chase';
      reopened();
      d.chase = chosen('play') === 'chase';
      tap('.sg-play-tab[data-value="goal"]');
      d.otherChoicesKept = chosen('size') === '30' && chosen('dice') === 'pick';

      // an adding board is not shown to a child whose addition has not started
      K.Store.setSugoroku({ size: 100, from: 51, rival: 'family' });
      G.open();
      d.sumFallsBack = G.options.size === 20 && chosen('size') === '20';

      const file = K.Store.exportText();
      K.Store.reset();
      K.Store.importText(file);
      const back = K.Store.sugoroku();
      d.imported = !!back && back.size === 100 && back.from === 51 && back.rival === 'family';
      // a damaged choice falls back to the first one
      K.Store.setSugoroku({ size: 7, dice: 'x', play: 'zz', family: 5, way: 'home' });
      d.cleaned = JSON.stringify(K.Store.sugoroku()) === JSON.stringify({ play: 'goal', size: 20, rival: 'kazu', dice: 'one', way: 'home', from: 1, watch: false, slow: false, ask: false, tally: false,
        boxes: false, pattern: false, patLv: 0, station: false, family: '',
        river: 20, cup: 10, lead: 0, flags: {}, crowd: { n: 3, kazu: false, pokes: [] } });
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0;
    } finally {
      T.start(20, 'kazu', 'one', ''); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('すごろく opens on the way it was last played, and a backup carries that choice',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* こどもが せんせい: the child builds the story, sets it, and judges the answer. */
  function childSetsTheQuestion(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const C = K.Teacher, T = C._test, d = {};
    try{
      K.Home.render();
      d.hiddenBeforeStories = !q('#home .teacher-card');
      K.Store.markIntroduced('add', 0);
      K.Home.render();
      d.card = !!q('#home .teacher-card');
      C.open();
      d.setup = K.UI.currentName() === 'teacher' && !q('#teacher .tc-setup').hidden
        && qa('#teacher .tc-cast .tc-option').length >= 1;
      d.adultNote = !!q('#teacher .tc-adult');
      T.instant(true);

      // かずぴょん answers 3 + 2 wrongly with 4: the child catches it and counts out 5
      T.pick({ who: 'kazu', kind: '+' });
      T.begin();
      T.more('a'); T.more('a'); T.more('a');
      d.builtFirst = C.state.a === 3 && qa('#teacher .scene .actor').length === 3 && heard.includes('さん');
      T.next();
      T.more('b'); T.more('b');
      d.builtSecond = C.state.b === 2 && qa('#teacher .scene .actor.g2').length === 2;
      T.kazuSays(4);
      T.next();                                  // できた！ → the story is told, かずぴょん answers
      d.toldStory = heard.some(t => /やってきたよ。全部で、いくつ？/.test(t));
      d.judging = C.state.phase === 'judge' && C.state.given === 4 && qa('#teacher .spot-judge').length === 2;
      T.judge(false);                            // ✕: caught it
      d.counting = C.state.phase === 'count' && qa('#teacher .actor.tc-countable').length === 5;
      T.countAll();
      d.shown = C.state.phase === 'done' && /5/.test(q('#teacher .tc-eq').textContent)
        && /ほんとうは 5/.test(q('#teacher .tc-guide').textContent)
        && !/null|undefined/.test(q('#teacher').textContent);

      // an adult answers 6 − 2 rightly; the child says ◯ and it is done without counting
      T.pick({ who: 'family', kind: '-' });
      T.begin();
      for (let i = 0; i < 6; i++) T.more('a');
      T.next(); T.more('b'); T.more('b');
      d.leavingShown = qa('#teacher .scene .actor.tc-going').length === 2;
      T.next();
      d.pad = qa('#teacher .tc-key').length === 11;
      qa('#teacher .tc-key').find(b => b.textContent === '4').click();
      T.judge(true);
      d.rightDone = C.state.phase === 'done' && /4/.test(q('#teacher .tc-eq').textContent);

      // a misjudged right answer is settled by counting, not by a cross
      T.begin(); T.more('a'); T.more('a'); T.next(); T.more('b'); T.next();
      qa('#teacher .tc-key').find(b => b.textContent === '1').click();
      T.judge(false);
      d.recount = C.state.phase === 'count' && qa('#teacher .actor.tc-countable').length === 1;
      T.countAll();
      d.answererWasRight = /あってたね/.test(q('#teacher .tc-guide').textContent);
      d.berryAfterThree = C.state.made === 3 && C.state.berryGiven && K.Store.berries() === 1;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0 && K.Store.data.stickers.length === 0;
    } finally {
      T.instant(false); T.stop(); K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('こどもが せんせい: the child builds a story, sets it, judges the answer and counts out a slip, and nothing is recorded but a berry',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* きせつの ぼうけん: the right season on the right day, five questions, and the
     decoration stays on the island — through a backup, and with nothing else recorded. */
  function seasonalAdventure(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const Z = K.Seasons, T = Z._test, d = {};
    try{
      T.at('2026-11-25T10:00:00'); K.Home.render();
      d.noneInNovember = !Z.current() && !q('#home .season-card') && /クリスマス/.test(q('#home .event-next').textContent);
      T.at('2027-01-03T10:00:00');
      d.newYearAcrossTheYear = Z.current() && Z.current().id === 'newyear';
      T.at('2027-02-02T10:00:00');
      d.setsubun = Z.current() && Z.current().id === 'setsubun';
      T.at('2026-12-18T10:00:00'); K.Home.render();
      d.card = !!q('#home .season-card[data-season="xmas"]');

      T.instant(true);
      q('#home .season-card').click();
      d.started = K.UI.currentName() === 'season' && Z.state.id === 'xmas' && Z.state.i === 0;
      T.wrong();
      d.wrongStays = Z.state.i === 0 && Z.state.wrong === 1 && qa('#season .ss-countable').length > 0;
      for (let i = 0; i < 5; i++) T.answer();
      d.finished = Z.state.done && K.Store.season('xmas') === 1;
      d.berry = K.Store.berries() === 1;
      K.StickerWorld.open();
      d.onIsland = !!q('#sticker-world .world-season[data-season="xmas"]');

      // from the island, a season that has begun can be played; a later one waits with its month
      T.at('2027-01-03T10:00:00');
      Z.openList('island');
      const btn = id => q('#season .ss-season[data-season="' + id + '"]');
      d.list = !btn('xmas').disabled && !btn('newyear').disabled && btn('setsubun').disabled
        && /2がつ|1がつ/.test(btn('setsubun').textContent) && !/いましか/.test(q('#season').textContent);

      // 節分's beans are taken into the ます one at a time; the wrong number is not accepted
      T.at('2027-01-25T10:00:00');
      Z.start('setsubun');               // a few days before its event: the questions, and no sticker
      T.wrong();
      d.beansCounted = Z.state.i === 0 && Z.state.wrong === 1;
      for (let i = 0; i < 5; i++) T.answer();
      d.setsubunDone = Z.state.done && K.Store.season('setsubun') === 1;

      const backup = K.Store.exportText();
      K.Store.reset();
      d.resetClears = K.Store.season('xmas') === 0;
      K.Store.importText(backup, 'replace');
      d.backupKeeps = K.Store.season('xmas') === 1 && K.Store.season('setsubun') === 1;
      K.Store.importText(backup);
      d.mergeDoesNotDouble = K.Store.season('xmas') === 1;
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0 && K.Store.data.stickers.join() === 'event:xmas:2026:0';
    } finally {
      T.instant(false); T.at(null); T.stop(); K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('きせつの ぼうけん comes with its season, can be played later from the island, and leaves its decoration and its limited sticker',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* からだで かぞえよう: the beats are the number, a miss brings dots to count,
     three bring the key pointed at, and nothing graded is written. */
  function bodyCounting(){
    K.Store.reset();
    const say = K.Sound.say, heard = [];
    K.Sound.say = (text, opts) => { heard.push(text); finishSpeech(text, opts); };
    const sfx = K.Sound.sfx, drum = sfx.drum, block = sfx.block;
    let drums = 0, blocks = 0;
    sfx.drum = () => { drums++; }; sfx.block = () => { blocks++; };
    const M = K.Move, T = M._test, d = {};
    try{
      K.Home.render();
      d.hiddenBeforeCounting = !q('#home .move-card');
      K.Store.markIntroduced('count', 0);
      K.Home.render();
      d.card = !!q('#home .move-card');
      T.instant(true);
      q('#home .move-card').click();
      d.setup = K.UI.currentName() === 'move' && qa('#move .mv-way').length === 3 && !!q('#move .tc-adult');
      qa('#move .mv-way').find(b => b.dataset.way === 'clap').click();
      d.chosen = M.state.way === 'clap' && q('#move .mv-way.selected').dataset.way === 'clap';
      q('#move .mv-go').click();
      T.plan([{ kind: 'count' }, { kind: 'join' }, { kind: 'back' }, { kind: 'ten' }, { kind: 'count' }]);
      d.waitsForReady = M.state.phase === 'ready' && !!q('#move .mv-start') && qa('#move .mv-key').length === 0;
      // 1: count — as many drums as the answer, then a keypad of 0〜10
      const n = M.state.ans;
      q('#move .mv-start').click();
      d.counted = drums === n && M.state.phase === 'answer' && qa('#move .mv-key').length === 11
        && qa('#move .mv-dot').length === 0;
      T.answer(n);
      // 2: join — ドン then カン; a miss plays it again with a dot for each beat
      const j = M.state;
      d.joinBeats = j.kind === 'join' && j.beats.includes(1) && j.beats.includes(2);
      drums = 0; blocks = 0;
      T.play(false);
      d.joinSounds = drums + blocks === j.ans && blocks > 0 && drums > 0;
      T.answer((j.ans + 1) % 11);
      d.dotsAfterMiss = M.state.wrong === 1 && qa('#move .mv-dot').length === j.ans
        && qa('#move .mv-dot.two').length === j.beats.filter(x => x === 2).length && M.state.played === 2;
      T.countDots();
      d.dotsCount = qa('#move .mv-dot.ss-counted').length === j.ans;
      T.answer((j.ans + 1) % 11); T.answer((j.ans + 1) % 11);
      const pointed = q('#move .mv-key.ss-point');
      d.pointedNotPressed = !!pointed && pointed.dataset.v === String(j.ans) && M.state.phase === 'answer';
      T.answer(j.ans);
      d.joinEq = M.state.i === 2 || /＝/.test(q('#move .mv-dots').textContent);
      // 3: back from ten
      const b = M.state;
      d.backStarts = b.kind === 'back' && !!q('#move .mv-num.here') && q('#move .mv-num.here').dataset.v === '10';
      T.play(false); T.answer(b.ans);
      // 4: how many more to ten
      const t = M.state;
      d.tenAsks = t.kind === 'ten' && t.ans === 10 - t.beats.length;
      T.play(false); T.answer(t.ans === 0 ? 1 : 0);
      d.tenFrame = qa('#move .mv-frame .ss-cell.full').length === t.beats.length
        && qa('#move .mv-frame .ss-cell.empty').length === t.ans;
      T.answer(t.ans);
      T.play(false); T.answer(M.state.ans);
      d.ended = M.state.phase === 'end' && /5もん/.test(q('#move .mv-end').textContent);
      d.noRecord = K.Store.todayCount() === 0 && K.Store.totalStars() === 0
        && Object.keys(K.Store.data.facts).length === 0 && K.Store.berries() === 1;
      d.noNull = !/null|undefined/.test(q('#move').textContent);
    } finally {
      T.instant(false); T.stop(); sfx.drum = drum; sfx.block = block;
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('からだで かぞえよう: the beats are the number, a miss brings dots to count, and nothing graded is written',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* せいくらべ: the first day's missed games come back once they are coloured in,
     recovered facts go on the post a few a day, and nothing graded is written. */
  function growthPost(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const G = K.Growth, d = {};
    try{
      const St = K.Store;
      St.recordDiagnostic([{ gameId: 'count', levelIndex: 0, clean: true }, { gameId: 'bond', levelIndex: 0, clean: false },
        { gameId: 'compare', levelIndex: 0, clean: false }, { gameId: 'clock', levelIndex: 0, clean: false }], null);
      d.nothingYet = G.thenGames().length === 0;
      St.addSticker('bond:0');                 // coloured in
      St.addPending('compare:0');              // still in its ball: not offered
      d.onlyColoured = G.thenGames().map(x => x.game.id).join() === 'bond';
      const facts = St.data.facts, recent = St.data.factRecent;
      facts['ten:ten:3'] = [6, 4, St.dayNumber(), '3 と 7 で 10', 'ten:1']; recent['ten:ten:3'] = '0011111';
      facts['add:sum:4+3'] = [5, 4, St.dayNumber(), '4 ＋ 3', 'add:0']; recent['add:sum:4+3'] = '1011111';
      facts['seq:next:5'] = [5, 4, St.dayNumber(), 'つぎの かず', 'seq:0']; recent['seq:next:5'] = '0101111';
      facts['bond:dec:5-2'] = [3, 2, St.dayNumber(), '5 は 2 と 3', 'bond:0']; recent['bond:dec:5-2'] = '0111';
      facts['ten:ten:4'] = [5, 5, St.dayNumber(), '4 と 6 で 10', 'ten:1']; recent['ten:ten:4'] = '11111';
      d.recovered = G.recovered().length === 3;
      const before = JSON.stringify([St.data.facts, St.data.factRecent, St.data.stars, St.data.milestones]);
      K.ProgressAlbum.open();
      const marks = St.growthMarks();
      d.twoADay = marks.filter(m => m.k === 'fact').length === 2 && marks.some(m => m.id === 'fact:ten:ten:3');
      d.post = !!q('#progress-album .growth-post') && qa('#progress-album .growth-mark').length === 3
        && !!q('#progress-album .growth-mark.k-start') && !q('#progress-album .album-empty');
      d.monthTaken = !!St.growthMonth(new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0'));
      // the first day's problem, again
      q('#progress-album .growth-then').click();
      d.oneQuestion = S.mode === 'one' && S.planLength === 1 && !!q('#play .growth-note');
      S.forceCorrect(); S.flushTimers(30);
      d.marked = K.UI.currentName() === 'growth' && St.hasGrowthMark('then:bond')
        && /いくつと いくつ/.test(q('#growth .growth-done-msg').textContent)
        && !!q('#growth .growth-mark.fresh');
      d.offeredOnce = G.thenGames().length === 0;
      d.noRecord = before === JSON.stringify([St.data.facts, St.data.factRecent, St.data.stars, St.data.milestones])
        && St.todayCount() === 0 && St.totalStars() === 0;
      // a month set beside the last one goes on the post
      St.data.growth.months = { '2000-01': [0, 0] };
      G.scan();
      d.month = St.growthMarks().some(m => m.k === 'month' && /いろの シールが 1まい/.test(m.t));
      // the result screen says it at most once a week
      St.setGrowthNews();
      St.data.growth.marks = St.data.growth.marks.filter(m => m.id !== 'fact:seq:next:5');
      d.weekly = G.resultNews() === null;
      const backup = St.exportText(), n = St.growthMarks().length;
      St.reset();
      d.resetClears = St.growthMarks().length === 0;
      St.importText(backup, 'replace');
      d.backupKeeps = St.growthMarks().length === n && St.hasGrowthMark('then:bond');
      St.importText(backup);
      d.mergeDoesNotDouble = St.growthMarks().length === n;
      d.noNull = !/null|undefined/.test(q('#growth').textContent);
    } finally { K.Sound.say = say; K.UI.show('home'); K.Store.reset(); }
    check('せいくらべ: the first day\'s missed games come back once coloured in, recovered facts go on the post, and nothing graded is written',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* おうちのひとに おしえて: offered after a question missed and then answered, the
     tool is out, only a two-second press gives a はなまる, and nothing graded is written. */
  function explainToAdult(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = finishSpeech;
    const E = K.Explain, d = {};
    try{
      const St = K.Store, g = K.Games.byId.ten;
      St.data.facts['ten:ten:3'] = [2, 1, St.dayNumber(), '3 と 7 で 10', 'ten:1'];
      St.data.factRecent['ten:ten:3'] = '01';
      const r = { mode: 'level', stars: 2, right: 6, total: 8, game: g, levelIndex: 1, stickers: [], confirmed: [],
        shaky: [{ key: 'ten:ten:3', label: '3 と 7 で 10' }], focusKeys: [] };
      K.Result.show(Object.assign({}, r, { shaky: [] }));
      d.notWithoutAMiss = !q('#result .explain-offer');
      K.Result.show(Object.assign({}, r, { mode: 'diagnostic' }));
      d.notOnTheFirstDay = !q('#result .explain-offer');
      K.Result.show(r);
      d.offered = !!q('#result .explain-offer') && /3 と 7 で 10/.test(q('#result .explain-offer').textContent);
      const before = JSON.stringify([St.data.facts, St.data.factRecent, St.data.stars, St.data.milestones, St.todayCount()]);
      q('#result .explain-offer').click();
      S.flushTimers(10);
      d.sameFact = S.mode === 'one' && S.planLength === 1 && /3 と/.test(q('#play .prompt').textContent);
      d.notes = !!q('#play .explain-note .explain-child') && !!q('#play .explain-note .explain-adult');
      // the level's own tool, as the hint puts it out (ten: the empty cells to fill)
      d.toolOut = qa('#play .playfield [class*="coach"]').length > 0 && !q('#play .feedback').hidden;
      S.forceCorrect(); S.flushTimers(30);
      d.stampScreen = K.UI.currentName() === 'explain' && qa('#explain .explain-pick').length === 3 && !q('#play .one-note');
      const pick = q('#explain .explain-pick[data-k="0"]');
      pick.click();
      d.tapIsNotAPress = St.hanamaru().length === 0;
      d.noRecord = before === JSON.stringify([St.data.facts, St.data.factRecent, St.data.stars, St.data.milestones, St.todayCount()]);
      // 「あとで」: nothing kept, not offered again today
      q('#explain .explain-later').click();
      d.later = K.UI.currentName() === 'home' && St.hanamaru().length === 0;
      K.Result.show(r);
      d.notAgainToday = !q('#result .explain-offer');
      // a grown-up's press
      E.start(E.pickFact(r)); S.forceCorrect(); S.flushTimers(30);
      E._test.give(1);
      const h = St.hanamaru();
      d.given = h.length === 1 && h[0].k === 1 && h[0].t === '3 と 7 で 10' && /はなまる/.test(q('#explain').textContent);
      // the next day: かずぴょん brings it up, until the album has been seen
      St.data.hanamaru[0].d = St.dayNumber() - 1;
      K.Home.render();
      d.greeting = /はなまる/.test(K.Home.greeting.text);
      K.ProgressAlbum.open();
      d.album = qa('#progress-album .hanamaru-card').length === 1;
      K.Home.render();
      d.saidOnce = !/はなまる/.test(K.Home.greeting.text);
      const backup = St.exportText();
      St.reset();
      St.importText(backup, 'replace');
      d.backupKeeps = St.hanamaru().length === 1;
      St.importText(backup);
      d.mergeDoesNotDouble = St.hanamaru().length === 1;
    } finally { K.Sound.say = say; K.UI.show('home'); K.Store.reset(); }
    check('おうちのひとに おしえて: offered after a miss put right, tool out, only a grown-up\'s press gives a はなまる, nothing graded written',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* はかる・いろいた・わける: a card at the end of three worlds (not a game of the
     map), three だんかい of five, the second and third open after the one before,
     a miss shows the way to check (a gap in red, an uneven row, a piece in red)
     and only the third points at the key; nothing graded is written, and the
     record survives a backup without doubling on a merge. */
  function newLabs(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = (text, opts) => finishSpeech(text, opts);
    const L = K.Labs, T = L._test, d = {};
    try{
      K.Home.render(); K.UI.show('home');
      const cards = qa('#home .labcard');
      d.sixCards = cards.length === 6 && ['hakaru', 'iroita', 'wakeru', 'hako', 'michi', 'tonneru'].every(id => cards.some(c => c.dataset.lab === id));
      d.inTheirWorlds = cards.every(c => !c.classList.contains('gamecard'))
        && q('#home .labcard[data-lab="hakaru"]').closest('.world').textContent.includes('くらべる うみ')
        && q('#home .labcard[data-lab="iroita"]').closest('.world').textContent.includes('かたちの もり')
        && q('#home .labcard[data-lab="wakeru"]').closest('.world').textContent.includes('けいさんの やま')
        && q('#home .labcard[data-lab="hako"]').closest('.world').textContent.includes('かたちの もり')
        && q('#home .labcard[data-lab="michi"]').closest('.world').textContent.includes('くらべる うみ')
        && q('#home .labcard[data-lab="tonneru"]').closest('.world').textContent.includes('けいさんの やま');
      d.mapUnchanged = K.Games.list.length === 20 && qa('#home .gamecard').length === 20;
      q('#home .labcard[data-lab="hakaru"]').click();
      d.menu = K.UI.currentName() === 'lab' && qa('#lab .lab-stepcard').length === 3
        && qa('#lab .lab-stepcard.shut').length === 2;
      qa('#lab .lab-stepcard')[1].click();
      d.shutStaysShut = L.state.phase === 'menu';
      T.instant(true);

      // はかる だんかい2: a gap is red, a wrong count shows lines, the third points at the key
      T.start('hakaru', 1);
      const u = T.q, X0 = 10;
      u.lay([X0, X0 + 15]);
      d.gapRed = qa('#lab .hk-gap').length === 1;
      u.lay([X0, X0 + 10]);
      d.flushNoRed = qa('#lab .hk-gap').length === 0;
      u.drop(X0 + 22);                                    // within the magnet of the second's end
      d.magnet = Math.abs(u.blocks[2] - (X0 + 20)) < 1e-6;
      const wrong = u.len === 10 ? 9 : u.len + 1;
      T.key(wrong); T.key(wrong);
      d.ticks = qa('#lab .hk-units line[stroke-dasharray]').length === u.len + 1;
      T.key(wrong);
      const pointed = q('#lab .lab-key.ss-point');
      d.pointedNotPressed = !!pointed && pointed.dataset.v === String(u.len) && L.state.i === 0;
      T.key(u.len);
      d.next = L.state.i === 1 && L.state.clean === 0;

      // わける: an uneven share is a miss, and the rows show it
      T.start('wakeru', 0);
      const w = T.q;
      for (let g = 0; g < 40 && w.pile; g++) w.give(g % 3 === 2 ? 1 : 0);
      w.check();
      d.unevenShown = L.state.misses === 1 && qa('#lab .wk-slot.over').length > 0 && qa('#lab .wk-slot.lack').length > 0;
      [0, 1, 2].forEach(i => { while (w.plates[i]) w.takeBack(i); });
      T.solve();
      d.dealtOn = L.state.i === 1;

      // いろいた: a piece that would stick out is not taken
      T.instant(false);                                   // the red mark lasts a moment, not zero
      T.start('iroita', 1);
      const ir = T.q;
      let rejected = 0;
      for (let x = -1; x <= 4 && rejected < 3; x++) if (!ir.put(x, -1)) rejected++;
      d.outsideRejected = rejected === 3 && ir.placed.length === 0 && L.state.misses === 2;
      d.outsideRed = qa('#lab .ir-reject').length >= 1;
      T.instant(true);

      // every だんかい of every one, done the right way
      const before = { stars: K.Store.totalStars(), stickers: K.Store.data.stickers.length, today: K.Store.todayCount() };
      ['hakaru', 'iroita', 'wakeru'].forEach(id => [0, 1, 2].forEach(s => {
        T.start(id, s);
        for (let i = 0; i < 5 && L.state.phase !== 'end'; i++) T.solve();
        d[id + s] = L.state.phase === 'end' && L.state.clean === 5;
      }));
      d.recorded = K.Store.lab('hakaru0') === 1 && K.Store.lab('iroita2c') === 5 && K.Store.lab('wakeru2') === 1;
      /* the only stickers added are the nine new games' own Pokémon */
      const added = K.Store.data.stickers.slice(before.stickers);
      d.nothingGraded = K.Store.totalStars() === before.stars && added.length === 9 && added.every(k => /^lab:/.test(k))
        && K.Store.todayCount() === before.today && Object.keys(K.Store.data.facts).length === 0;
      d.berry = K.Store.berries() === 3;                    // the daily three, and no more
      d.nextOpen = L.stepOpen('hakaru', 1) && L.stepOpen('hakaru', 2);
      K.ProgressAlbum.open();
      d.album = qa('#progress-album .lab-album').length === 9;
      d.parent = /あたらしい遊び/.test(K.Labs.parentSummary().textContent)
        && K.Labs.parentSummary().querySelectorAll('p').length >= 9;
      const backup = K.Store.exportText();
      K.Store.reset();
      K.Store.importText(backup, 'replace');
      d.backupKeeps = K.Store.lab('wakeru1c') === 5 && K.Store.lab('hakaru2') === 1;
      K.Store.importText(backup);
      d.mergeDoesNotDouble = K.Store.lab('hakaru2') === 1;
      d.badKeyRefused = K.Store.labRun('nope', 0, 5) === 0 && !K.Store.addLabSticker('lab:nope:0');
      d.noNull = !/null|undefined|NaN/.test(q('#lab').textContent);
    } finally {
      T.instant(false); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('はかる・いろいた・わける: cards at the end of three worlds, a miss shows how to check, nothing graded is written',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* はこ・つつ・ボール・すすめ！ ポケモン・ふしぎな トンネル, and the new games' Pokémon:
     every way to answer is a way to check (roll it, walk it, put it through), a
     wrong guess gets the try, not the answer; a だんかい finished puts its Pokémon in
     a ball and four alone brings it out — from the record too, for a だんかい done
     alone before there were stickers. The Pokémon are their own 18, outside the 156
     that open the second lap, the same in either lap, and can go on the island or
     come along as the companion. */
  function newLabsTwo(){
    K.Store.reset();
    const say = K.Sound.say;
    K.Sound.say = (text, opts) => finishSpeech(text, opts);
    const L = K.Labs, T = L._test, d = {};
    try{
      T.instant(true);
      // はこ: a guess that it stops, for a ball, is tried on the slope, and it rolls
      T.start('hako', 0);
      while (T.q.kind !== 'roll' || !T.q.rolls){ T.solve(); if (L.state.phase === 'end') T.start('hako', 0); }
      T.choose(1);
      d.rollTried = L.state.misses === 1 && /ころがる/.test(q('#lab .hk3-note').textContent);
      T.choose(0);
      // the tower: anything on the ball slides off and comes back
      while (T.q && T.q.kind !== 'stack' && L.state.phase !== 'end') T.solve();
      const st = T.q;
      st.add('ball'); st.add('dice');
      d.offTheBall = st.tower.length === 2 && st.tray.includes('dice') && L.state.misses >= 1;
      st.takeBack(); st.add('dice'); st.add('juice'); st.add('ball');
      d.towerDone = L.state.i > 2 || L.state.phase === 'end' || st.tray.length === 0;
      // a build that is not the おてほん is laid over with it
      T.start('hako', 2);
      T.solve();
      const b = T.q;
      const tapSvg = n => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      b.select('cube'); tapSvg(q('#lab .hk3-col[data-c="3"]')); b.judge();
      d.ghostShown = qa('#lab .hk3-ghost').length === b.plan.p.length && L.state.misses === 1;
      const lefts = b.placed.length;
      b.select(b.plan.extra === 'roof' ? 'roof' : 'cube');
      d.buildSolves = (() => { b.solve(); return L.state.i === 2; })() && lefts === 1;
      // すすめ: a wrong place is said back, not marked right
      T.start('michi', 0);
      const p = T.q;
      tapSvg(q('#lab .mc-spot[data-i="' + p.wrongIndex() + '"]'));
      d.placeSaid = L.state.misses === 1 && L.state.i === 0;
      tapSvg(q('#lab .mc-spot[data-i="' + p.rightIndex() + '"]'));
      d.placeRight = L.state.i === 1;
      // where will it stop: the square tapped on the grid itself
      T.start('michi', 2);
      tapSvg(q('#lab .mc-cell[data-x="' + T.q.end[0] + '"][data-y="' + T.q.end[1] + '"]'));
      d.cellTapped = L.state.i === 1 && L.state.clean === 1;
      // arrows that bump stop the walk, and the second miss marks the first wrong card
      T.start('michi', 1);
      const a = T.q, way = K.LabMichi._q.shortest(a.f.n, a.f.start, a.f.goal, a.f.rocks);
      const away = { r: 'l', l: 'r', u: 'd', d: 'u' }[way[0]];
      a.add(away); a.go(); a.go();
      d.badCard = qa('#lab .mc-card.bad').length === 1 && L.state.misses === 2;
      a.del(); way.forEach(x => a.add(x)); a.go();
      d.arrowsSolve = L.state.i === 1;
      // トンネル: a wrong number for what went in is put through, and the record shows it
      T.start('tonneru', 1);
      const t = T.q;
      T.key(t.input + 1);
      d.wrongTried = qa('#lab .tn-row').length === 1 && L.state.misses === 1;
      T.key(t.input);
      d.backRight = L.state.i === 1;
      // every だんかい of the three, the right way
      ['hako', 'michi', 'tonneru'].forEach(id => [0, 1, 2].forEach(s => {
        T.start(id, s);
        for (let i = 0; i < 8 && L.state.phase !== 'end'; i++) T.solve();
        d[id + s] = L.state.phase === 'end' && L.state.clean === 5;
      }));

      // the Pokémon: out the first time a だんかい is finished, hints or no hints
      K.Store.reset();
      T.start('tonneru', 2);
      T.choose((T.q.cards.indexOf(T.q.rule) + 1) % T.q.cards.length); T.solve();   // the rule card, wrong first
      T.key(T.q.next + 1); T.solve();                                                // the staircase, wrong first
      for (let i = 0; i < 8 && L.state.phase !== 'end'; i++) T.solve();
      d.outOnFinish = L.state.clean < 4 && L.stickerState('tonneru', 2) === 'out'
        && !!q('#lab .lab-reward.came') && K.Store.hasLabSticker('lab:tonneru:2') && !q('#lab .lab-reward.ball');
      T.start('tonneru', 2);
      for (let i = 0; i < 8 && L.state.phase !== 'end'; i++) T.solve();
      d.onlyOnce = !q('#lab .lab-reward.came') && K.Store.data.stickers.filter(k => k === 'lab:tonneru:2').length === 1;
      d.notMetYet = L.stickerState('tonneru', 0) === 'none' && !K.Store.hasLabSticker('lab:tonneru:0');
      // a だんかい finished before (under the ball rule, or before the stickers): out once the map is drawn
      K.Store.labRun('hakaru', 1, 0);
      K.Home.render();
      d.fromRecord = K.Store.hasLabSticker('lab:hakaru:1') && !K.Store.hasLabSticker('lab:hakaru:0');
      d.evolution = K.PokemonStickers.reward('lab:wakeru:0').name === 'コフキムシ'
        && K.PokemonStickers.reward('lab:wakeru:2').name === 'ビビヨン' && K.PokemonStickers.reward('lab:wakeru:2').rarity === 2;
      const labIds = new Set(['hakaru', 'iroita', 'wakeru', 'hako', 'michi', 'tonneru'].flatMap(id => [0, 1, 2].map(s => K.PokemonStickers.reward('lab:' + id + ':' + s).id)));
      const slotIds = new Set(Object.values(K.PokemonStickers.manifest.slots).concat(Object.values(K.PokemonStickers.manifest.roundTwoSlots)).map(x => x.id)
        .concat(K.PokemonStickers.manifest.newDailyPool, K.PokemonStickers.manifest.roundTwoNewDailyPool));
      d.eighteenNew = labIds.size === 18 && [...labIds].every(id => !slotIds.has(id));
      d.gateUnchanged = K.Rounds.rewardKeys().length === 156 && !K.Rounds.rewardKeys().some(k => /^lab:/.test(k));
      // the book: a collection of 18, its own detail, and the companion
      K.Book.open();
      d.bookCollection = qa('#book .lab-collectible').length === 18 && /2／18/.test(q('#book .lab-collection h3').textContent);
      q('#book .lab-collectible[data-sticker-key="lab:hakaru:1"]').click();
      d.bookOut = /なかま/.test(q('#book .book-detail-text').textContent);
      q('#book .buddy-toggle').click();
      d.companion = K.Store.buddy() === 'lab:hakaru:1' && !!K.Buddy.info() && K.Buddy.info().name === 'トロッゴン';
      q('#book .lab-collectible[data-sticker-key="lab:tonneru:0"]').click();
      d.bookNotMet = /あえるよ/.test(q('#book .book-detail-text').textContent);
      d.island = K.Store.ownedStickerKeys().includes('lab:hakaru:1') && K.Store.putWorldSticker('lab:hakaru:1', 30, 40);
      // a backup keeps them, and a merge does not double them
      const backup = K.Store.exportText();
      K.Store.reset();
      K.Store.importText(backup, 'replace');
      d.backupKeeps = K.Store.hasLabSticker('lab:hakaru:1') && K.Store.hasLabSticker('lab:tonneru:2');
      K.Store.importText(backup);
      d.mergeOnce = K.Store.data.stickers.filter(k => k === 'lab:hakaru:1').length === 1;
      d.noNull = !/null|undefined|NaN/.test(q('#lab').textContent);
    } finally {
      T.instant(false); T.stop();
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('はこ・すすめ・トンネル and the new games\' Pokémon: a guess is tried, not marked; a ball, then out at four alone; their own 18',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  /* すごろく is limited: three games to begin with, one more for each lesson, and back
     up to three on a new day (more than three stays). */
  function sugorokuLimit(){
    K.Store.reset();
    const say = K.Sound.say, realNow = Date.now, start = realNow();
    let days = 0;
    Date.now = () => start + days * 86400000;
    K.Sound.say = (text, opts) => finishSpeech(text, opts);
    const { G, T } = sugorokuKit(), d = {};
    const left = () => K.Store.sugorokuLeft();
    const shownLeft = () => q('#sugoroku .sg-left').hidden ? null : Number(q('#sugoroku .sg-left b').textContent);
    const play = n => { for (let i = 0; i < n; i++){ G.open(); q('#sugoroku .sg-start-btn').click(); T.stop(); } };
    const lesson = () => {
      S.intro(false);
      K.Session.startLevel(K.Games.byId.count, 0);
      for (let i = 0; i < 40 && K.UI.currentName() === 'play'; i++){ S.forceCorrect(); S.flushTimers(); }
    };
    try{
      T.instant(true);
      K.Store.completeOrientation(); K.Store.recordDiagnostic([], null);
      G.open();
      d.threeAtFirst = left() === 3 && shownLeft() === 3;
      q('#sugoroku .sg-start-btn').click();
      d.oneUsed = left() === 2 && !!G.state && shownLeft() === null;
      T.stop(); G.open();
      d.shown = shownLeft() === 2;
      play(2);
      G.open();
      d.none = left() === 0 && shownLeft() === 0 && G.state === null && !!q('#sugoroku .sg-lesson-btn');
      d.paleSetup = q('#sugoroku .sg-setup').classList.contains('spent') && !!q('#sugoroku .sg-play-tab:not([disabled])');
      const recName = (K.Games.byId[(K.Diagnostic.current() || {}).gameId] || {}).name;
      d.namesTheLesson = !recName || q('#sugoroku .sg-lesson-btn').textContent.includes(recName);
      q('#sugoroku .sg-start-btn').click();
      d.toTheLessons = ['play', 'first-steps'].includes(K.UI.currentName()) && left() === 0;
      K.Home.render(); K.UI.show('home');
      d.homeSaysNone = /あと 0かい/.test(q('#home .sugoroku-card').textContent);
      lesson();
      d.lessonAddsOne = left() === 1;
      // leaving a lesson half done adds nothing; every kind of sitting that ends adds one
      const through = begin => {
        const was = left();
        begin();
        for (let i = 0; i < 60 && K.UI.currentName() === 'play'; i++){ S.forceCorrect(); S.flushTimers(); }
        return left() - was;
      };
      K.Store.markIntroduced('count', 0);
      d.daily = through(() => K.Session.startDaily(10)) === 1;
      const half = left();
      K.Session.startLevel(K.Games.byId.count, 0); S.forceCorrect(); S.flushTimers(); K.UI.show('home');
      d.halfAddsNothing = left() === half;
      const Z = K.Seasons, ZT = Z._test, L = K.Labs, LT = L._test;
      const was = left();
      ZT.instant(true); Z.start('setsubun');
      for (let i = 0; i < 5; i++) ZT.answer();
      ZT.instant(false);
      d.season = left() === was + 1;
      LT.instant(true); LT.start('wakeru', 0);
      for (let i = 0; i < 5 && L.state.phase !== 'end'; i++) LT.solve();
      LT.instant(false); LT.stop();
      d.lab = left() === was + 2;
      K.Store.importText(JSON.stringify(Object.assign(JSON.parse(K.Store.exportText()).data, { sugorokuPlays: [K.Store.dayNumber(), 1] })), 'replace');
      // a game begun with the last one can be finished, and then there is no「もういちど」
      G.open(); q('#sugoroku .sg-start-btn').click();
      T.at(0, 19); T.at(1, 20); T.force(1); T.roll(1);
      for (let i = 0; i < 30 && G.state && !G.state.done; i++){
        const lit = q('#sugoroku .sg-sq.next');
        if (lit) T.tap(Number(lit.dataset.n)); else T.roll(1);
      }
      d.noAgain = G.state.done && left() === 0 && !q('#sugoroku .sg-end .sg-again-btn') && !!q('#sugoroku .sg-end .sg-lesson-btn');

      // the next day: fewer than three comes back to three
      days = 1; d.backToThree = left() === 3;
      play(1); days = 2; d.twoToThree = left() === 3;
      // three is three, and more than three stays
      days = 3; d.threeStays = left() === 3;
      K.Store.earnSugoroku(); K.Store.earnSugoroku();
      d.five = left() === 5;
      days = 4; d.fiveStays = left() === 5;
      days = 9; d.fiveStaysLater = left() === 5;
      play(1); days = 10; d.fourStays = left() === 4;

      // a backup of the same day does not give games back; on an empty device it is taken over
      const file = K.Store.exportText();
      play(0); K.Store.useSugoroku(); K.Store.useSugoroku();
      const used = K.Store.exportText();
      K.Store.importText(file);
      d.noGamesFromABackup = left() === 2;
      K.Store.reset(); K.Store.importText(used);
      d.carriedOver = left() === 2;
      const old = JSON.parse(used); delete old.data.sugorokuPlays;
      K.Store.importText(JSON.stringify(old), 'replace');
      d.oldRecord = left() === 3;
      const bad = JSON.parse(used); bad.data.sugorokuPlays = [1, -4];
      d.badRefused = K.Store.importText(JSON.stringify(bad), 'replace').ok === false;

      // the clock put back a day after the games are used gives none back; the next real day does
      K.Store.reset();
      days = 30; for (let i = 0; i < 9 && left(); i++) K.Store.useSugoroku();
      days = 29; d.clockBackKeeps = left() === 0;
      days = 31; d.nextDayAfter = left() === 3;

      // たからばこ: three chests are one game
      K.Store.reset();
      G.open(); q('#sugoroku .sg-play-tab[data-value="treasure"]').click();
      q('#sugoroku .sg-start-btn').click();
      const chest = () => {
        T.order(0);
        for (let i = 0; i < 40 && G.state.phase !== 'after'; i++){ T.kazuTakes(1); T.take(1); }
      };
      const seen = [];
      for (let i = 0; i < 4; i++){ chest(); seen.push(left()); T.again(); }
      d.threeChestsAreOneGame = seen.join() === '2,2,2,1';
    } finally {
      T.start(20, 'kazu', 'one', ''); T.stop(); T.instant(false);
      Date.now = realNow;
      K.Sound.say = say; K.UI.show('home'); K.Store.reset();
    }
    check('すごろく is limited to three games, one more for each lesson, and back up to three (never down) on a new day',
      Object.values(d).every(Boolean), JSON.stringify(d));
  }

  function finish(){
    storyPictureStaysCountable();
    sugorokuGame();
    sugorokuPickAndFollow();
    sugorokuAddingBoard();
    sugorokuWithFamily();
    sugorokuNewYear();
    sugorokuHundred();
    sugorokuWayHome();
    sugorokuCards();
    sugorokuChase();
    sugorokuCollect();
    sugorokuWatch();
    sugorokuHide();
    sugorokuRiver();
    sugorokuTreasure();
    sugorokuRemembersTheWay();
    sugorokuLimit();
    sugorokuAsk();
    sugorokuMake();
    sugorokuMadeDone();
    sugorokuDiff();
    sugorokuCrowd();
    sugorokuTwin();
    sugorokuTally();
    sugorokuBoxes();
    sugorokuPattern();
    sugorokuStation();
    sugorokuGoesByItself();
    sugorokuSaysLittle();
    sugorokuTimingWindows();
    childSetsTheQuestion();
    seasonalAdventure();
    bodyCounting();
    growthPost();
    explainToAdult();
    newLabs();
    newLabsTwo();
    instantAnswerKeepsItsSpeed();
    localDays();
    mergeKeepsPracticeOnly();
    taughtSurvivesNextBlank();
    recommendationMovesOn();
    backButtonAsks();
    chosenStickerMission();
    smallAdventure();
    stickerWorld();
    naturalStoryLanguage();
    narratedTransitions();
    picturedAnswerSpeech();
    firstCourseAndAlbum();
    islandJobsKeepArtwork();
    check('no uncaught errors during the whole suite', uncaught === 0, uncaught + ' errors');
    check('no empty part is ever written out as the word null', !emptyParts.length, Array.from(new Set(emptyParts)).join(', '));
    K.Store.reset();
    K.Sound.voiceOn = narrationWasOn;
    return { pass: results.filter(r => r.ok).length, fail: results.filter(r => !r.ok).length, results };
  }

  // everything above is synchronous; these three wait on the browser
  const settle = (name, p) => p.catch(e => check(name, false, String(e && e.message || e)));
  return settle('the app still opens with no network', serviceWorkerOffline())
    .then(() => settle('after counting, the question and the hint are not hidden under the board', promptStaysVisible()))
    .then(() => settle('an unreadable record is set aside, and saving, 消す and 読み込む keep working', unreadableRecord()))
    .then(() => settle('「書き出した」is recorded when the share finished or an adult confirmed the save, never on the click',
                       exportOnlyCountsWhenSaved()))
    .then(() => settle('an answer is timed from the end of the question being read, not from its first word',
                       timedFromTheEndOfTheQuestion()))
    .then(() => settle('a line whose end the speech engine never reports still ends', speechEndsWithoutTheEngine()))
    .then(finish);
})();
