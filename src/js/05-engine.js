/* ===========================================================
   05 — the session runner: one question after another
   =========================================================== */
'use strict';

const Session = (() => {
  let node, titleEl, pipsEl, promptTxt, fieldEl, choicesEl, speakBtn, showBtn, backBtn, moodEl, feedbackEl, worldEl;
  /* Where this question lives. The four worlds were names on the home map only:
     every question, wherever it came from, was asked on the same paper. */
  const WORLD_MARK = { shima: '🏝️', umi: '🌊', yama: '⛰️', mori: '🌳', kyoshitsu: '🏫' };
  let refit = () => {};
  let plan = [];          // [{game, level, levelIndex}]
  let idx = 0, mistakes = 0, firstTryRight = 0, wrongThisQ = 0;
  let locked = false, mode = 'level', curGame = null, curLevelIdx = 0;
  /* A chosen level sticker is a visual destination for this run.  An adventure
     is a separate short practice path.  Neither is written as a learning result. */
  let rewardTarget = null, adventureTarget = null;
  let firstTarget = null, firstPhase = null, visitMilestone = null;
  let hintBtns = [], hintExtras = [], hintShown = false, lastSpeech = '';
  /* Most questions keep their hint back until a second mistake, so the child
     gets a real second try first. A question whose picture is already hidden
     (ぱっと みて いくつ) has nothing to try with: 「もういちど」 over a covered
     board is an invitation to guess. Those games ask for their hint at 1. */
  let hintAfter = 2, extrasShown = false;
  /* ---------- the help ladder ----------
     One hint used to be the whole of it. After that the screen stopped answering:
     the game's own hint fires once, and the choice-dimming fallback only has
     something to dim when the question was built with `buildChoices` — 28 of the
     60 levels never build one (every keypad, every hand-made answer surface), so
     the third, fourth and fifth mistake there changed nothing at all, down to the
     pixel, with the speech bubble still reading「ヒントを だすね」.

     Now every mistake past the first moves something, and the bottom of the ladder
     is a way out: 「こたえを みる」 appears, and if it is not taken the app takes it
     itself. Reaching the answer that way is recorded as `taught` — it is not a
     first-try success, it does not earn ★, and 「にがて あつめ」 comes back for it.
     Same reasoning as「3回まじめに挑戦すれば次のレベルは開く」: a five-year-old must
     never be left in front of a door they cannot move. */
  const STRONG_AFTER = 2, TEACH_AFTER = 4;   // mistakes past the game's own hint
  let hintStrongFns = [], showFn = null, answerBtn = null, answerText = null, taught = false;
  /* `taught` guards one answer surface and is reset with it; this one is the
     record, and belongs to the whole question. With several blanks, the next blank
     used to wipe it, and a question the app had answered was saved as the child's
     own mistake. */
  let taughtQ = false;
  /* ---------- the coach ----------
     What the game hands over when the child gets stuck. `tool` changes the board
     into something to work with (dots to count, holes to fill, bars lined up);
     `text`/`say` are the words for it, in the bubble and out loud; `walk` returns the
     steps the hand goes through to show the method. The hint used to be a line of
     small text in the playfield that nothing read out, so a child who cannot read
     yet was told「ヒントを だすね」and then shown nothing they could use. */
  let coach = null, hintSpeech = '', walkToken = 0, walked = false;
  /* ---------- meeting a level for the first time ----------
     A new idea used to arrive as a test: the first「なんじはん」a child ever saw was a
     question to get right, and the explanation of「はん」only came as a hint after two
     misses. The first time a level is opened, two questions go in front of it:
       'show'     — the hand goes through the method and answers; input waits
       'together' — the tool is on the board from the start and the child answers
     Neither is recorded or graded: they are the lesson, not the child's work.
     `helped` records both requested and automatic hints, so the answer is recorded
     as supported even when the child first tried it without help. */
  let introOn = true, demo = null, demoRunning = false, demoWalked = null, demoWaits = 0;
  // Help belongs to the whole question; a new answer surface must not erase it.
  let touched = false, helped = false;
  /* ---------- checking a clear on another day ----------
     Three questions from a provisionally cleared level, asked on a later day, first
     thing: two right first time confirms the sticker. They are not graded as the
     level being played. See `pending` in 02-store.js. */
  const CHECK_N = 3, CHECK_PASS = 2;
  let checkTally = {}, announced = new Set();
  /** the level a waiting sticker belongs to, if it can be asked about today */
  function checkTarget(key){
    const cut = key.lastIndexOf(':');
    const g = Games.byId[key.slice(0, cut)], li = Number(key.slice(cut + 1));
    if (!g || !g.levels[li] || !levelOpen(g, li) || !Store.introduced(g.id, li)) return null;
    return { game: g, level: g.levels[li], levelIndex: li, check: key };
  }
  function checkSteps(exceptKey, maxLevels){
    const out = [];
    for (const key of Store.pendingDue()){
      if (out.length >= maxLevels * CHECK_N) break;
      if (key === exceptKey) continue;               // replaying it is the check
      const t = checkTarget(key);
      if (!t) continue;
      for (let i = 0; i < CHECK_N; i++) out.push(Object.assign({}, t));
    }
    return out;
  }
  /** the balls that can be opened today, oldest first */
  function dueChecks(){ return Store.pendingDue().filter(k => !!checkTarget(k)); }
  /* What this question is *about*. Every generator names its item, so the app can
     avoid asking the same fact twice in one sitting, steer toward the facts this
     child keeps missing, and tell the parent which ones they are. */
  let curItem = null, curLabel = null;
  let past = [], curKin = null;   // this level's questions so far, and what this one follows from (08-kin.js)
  /* What the answer was, and what kind of wrong the first mistake was. Right/wrong
     is one bit; it cannot separate 「見えている方を言った」 from 「1つ ずれた」, and those
     are different children. See 06-miss.js. */
  let curAnswer = null, missType = null;
  let focusKeys = [];             // the facts a 集中練習 session is aimed at
  /* ---------- how long the answer took ----------
     けいさんの やま is named for「考えずに言える」— an answer that arrives rather than
     one that is worked out. Right-first-time cannot tell those apart: a child who
     counts eight empty cells for nine seconds and a child who remembers both score a
     clean answer, and only the second makes a carry sum fast. So time the first
     response, and only where speed is actually the goal (`game.fluent`). */
  let askedAt = 0, respondedMs = null, swiftCount = 0;
  /* When the question had finished being read out (0 while it still is). Timing
     from the moment it appeared counted the reading as thinking: with the voice on,
     「3秒以内」was nearly out of reach and「9秒以上 = 数えている」came easily, and that
     bias went straight into the parent page and into what gets practised. An answer
     given before the reading ends counts as instant — the child did not need it. */
  let spokenAt = 0;
  function markResponse(){
    if (respondedMs != null || !askedAt) return;
    const now = performance.now();
    respondedMs = Math.round(Math.max(0, now - Math.max(askedAt, spokenAt || now)));
  }
  /* A keypad key sits beside the keys one either side of it, so a finger that
     lands a key over reads exactly like「1つ多く数えた」. A ±1 miss put right at
     once is taken as the finger, not the counting: the question still is not a
     first-try right, but the parent page is not told the child counts one too many. */
  const PAD_SLIP_MS = 1500;
  /** the two presses of ← that end a run are two decisions, not one double tap */
  const QUIT_SECOND_MS = 400;
  let slipAt = 0;
  let usedItems = new Set();      // the shuffle bag for the current session
  let answered = new Set();       // the facts answered so far in it
  let shaky = [];                 // facts missed this session, for the result screen
  let grown = [];                 // facts missed before and answered alone when they came back
  let sessionOutcomes = [];       // [{ gameId, levelIndex, clean }] for diagnostic/recommendation
  let quitArmed = false, quitTimer = null, quitArmedAt = 0;
  /** the last question has been answered and only the praise is left */
  let finishing = false;
  /* ---------- the road to the Pokémon ----------
     The sticker rule —「half of them right first time」— was invisible until the
     result screen: nothing on the way said how close the Pokémon was, and a run
     that fell short ended in a surprise「おしい！」. The road makes the rule something
     a child can watch. One stone per graded question; the level's Pokémon waits on
     the stone where the sticker becomes certain, the gold one on the last. かずぴょん
     takes a step for every first-try answer and never steps back. It changes no
     rule: it only draws `firstTryRight` against the thresholds `starsFor` already has. */
  let trailEl, trail = null;
  /* ---------- opening a ball ----------
     Most clears are below ★★★, so most Pokémon arrive in a ball — and the ball
     used to open as one still line on the result screen of some other level, eleven
     questions into the next day. 「ボールを あけに いこう」 is those same three check
     questions as a visit of their own: the ball sits beside the question, cracks at
     each answer right first time, and opens on the second — the rule the check
     always had (two of three), shown on the question that earned it. */
  let ballEl, ballOpened = false;
  /* The same ball rides with the check wherever the check is asked. A level begun
     on a later day opens with those three questions and said「ボールを あけに いこう！」
     over a screen with no ball on it; the Pokémon then came out as one still line
     on the result screen, eight questions later. Now the ball is beside those
     questions too, and it opens on the answer that settles it. `ballKey` is the
     ball on screen; `ballsOpen` the ones this sitting has opened; `confirmedNow`
     the stickers confirmed at that moment rather than at the end. */
  let ballKey = null, ballsOpen = new Set(), confirmedNow = [];
  /* The companion, beside かずぴょん in every kind of session. Outside the board:
     the things on the board are things to count, and it must never be one of them. */
  let buddyEl;
  /* なかよし: the hearts under the companion. `bondKey` is the Pokémon this sitting
     is spent with; `bondGrew` the number of hearts reached during it, for the
     result screen. One question done together is one step, however it went. */
  let buddyWrap, bondEl, bondKey = '', bondGrew = 0;
  /* Right first time, several in a row. Every right answer used to be met by the
     same ◯ and the same four notes, the eighth exactly like the first; a run now
     climbs — the notes rise, a number comes up under the ◯, and かずぴょん says so at
     three, five, eight and ten. A slip only starts the count again, silently: the
     number is on screen for a second with the ◯ and is never shown going away. */
  let streak = 0;
  const STREAK_LINES = { 3: '3回、続けて正解！', 5: '5回、続けて正解！すごいね！',
                         8: '8回、続けて正解！かんぺき！', 10: '10回、続けて正解！びっくり！' };
  function setupBuddy(){
    if (!buddyEl) return;
    const b = Buddy.info();
    buddyEl.hidden = !b;
    if (buddyWrap) buddyWrap.hidden = !b;
    buddyEl.classList.remove('hop', 'bond-up');
    bondKey = b ? b.key : ''; bondGrew = 0;
    if (b){ buddyEl.src = b.image; buddyEl.dataset.name = b.name; }
    else buddyEl.removeAttribute('src');
    paintBond();
  }
  /** for the result screen: who came along, and whether a heart filled this sitting */
  function bondNews(){
    if (!bondKey || !buddyEl || buddyEl.hidden) return null;
    return { key: bondKey, name: buddyEl.dataset.name || '', grew: bondGrew };
  }
  function paintBond(){
    if (!bondEl) return;
    Buddy.paintMeter(bondEl, bondKey);
    if (buddyWrap) buddyWrap.dataset.hearts = bondEl.dataset.hearts;
  }
  /** the question just finished was done together; true when it filled a heart */
  function stepBond(){
    if (!bondKey || !buddyEl || buddyEl.hidden) return false;
    const b = Buddy.addBond(bondKey, 1);
    paintBond();
    Buddy.floatHeart(buddyEl);
    if (!b.grew) return false;
    bondGrew = b.hearts;
    buddyEl.classList.remove('bond-up');
    void buddyEl.offsetWidth;
    buddyEl.classList.add('bond-up');
    if (bondEl){ bondEl.classList.remove('grew'); void bondEl.offsetWidth; bondEl.classList.add('grew'); }
    return true;
  }
  function setupBall(){
    ballOpened = false; ballKey = null; ballsOpen = new Set(); confirmedNow = [];
    if (!ballEl) return;
    clear(ballEl); ballEl.hidden = true; ballEl.className = 'checkball';
  }
  /** Put this check's ball beside the question, as cracked as its answers so far
      have made it — or take the ball away for a question that is not a check. */
  function showBall(key){
    if (!ballEl || (key || null) === ballKey) return;
    ballKey = key || null;
    clear(ballEl); ballEl.className = 'checkball'; ballEl.hidden = !ballKey;
    if (!ballKey) return;
    const r = PokemonStickers.reward(ballKey);
    ballEl.append(
      el('img.checkball-mon', { src: r.image, alt: '', draggable: 'false' }),
      el('span.pokeball', { 'aria-hidden': 'true' }));
    ballEl.dataset.name = r.name;
    ballEl.setAttribute('aria-label', r.name + 'の ボール');
    const t = checkTally[ballKey];
    if (t && t.right) ballEl.classList.add('crack' + Math.min(t.right, CHECK_PASS));
  }
  /** one answer right first time: a crack, or — on the one that settles it — out it comes */
  function hitBall(key, right){
    if (!ballEl || ballEl.hidden || key !== ballKey) return false;
    ballEl.classList.remove('hit');
    void ballEl.offsetWidth;
    ballEl.classList.add('hit', 'crack' + Math.min(right, CHECK_PASS));
    if (right < CHECK_PASS || ballsOpen.has(key)) return false;
    ballsOpen.add(key);
    ballOpened = true;
    ballEl.classList.add('open');
    return true;
  }
  function openBall(){
    const name = ballEl.dataset.name || '';
    const img = $('.checkball-mon', ballEl);
    const card = el('div.trail-meet.ball-open', { 'aria-hidden': 'true' },
      el('img', { src: img ? img.src : '', alt: '', draggable: 'false' }),
      el('b', { text: name + 'が でてきた！' }));
    document.body.append(card);
    setTimeout(() => card.remove(), 2300);
    Sound.sfx.finish();
    UI.confetti(48);
  }
  function setupTrail(){
    trail = null;
    if (!trailEl) return;
    clear(trailEl); trailEl.hidden = true;
    if (mode !== 'level' || !curGame) return;
    const n = plan.filter(p => !p.intro && !p.check).length;
    if (n < 2) return;
    let need = n;
    for (let k = 1; k <= n; k++) if (starsFor(k, n) >= 1){ need = k; break; }
    const key = curGame.id + ':' + curLevelIdx;
    const mon = (k, got, gold) => {
      const r = PokemonStickers.reward(k);
      return el('img.trail-mon' + (got ? '' : '.shadow') + (gold ? '.gold' : ''),
        { src: r.image, alt: '', draggable: 'false', dataset: { name: r.name } });
    };
    trail = { n, need, key, at: 0, cells: [],
      hadPlain: Store.hasConfirmed(key), hadGold: Store.hasSticker(key + ':g') };
    const start = el('span.stone.start');
    trail.cells.push(start); trailEl.append(start);
    for (let i = 1; i <= n; i++){
      const c = el('span.stone' + (i === need || i === n ? '.goal' : ''));
      if (i === need) c.append(trail.plainMon = mon(key, trail.hadPlain, false));
      else if (i === n) c.append(trail.goldMon = mon(key + ':g', trail.hadGold, true));
      trail.cells.push(c); trailEl.append(c);
    }
    trail.walker = mascotSVG('happy', 'trail-walker');
    // the companion walks the road too, a step behind かずぴょん
    trail.buddy = Buddy.node('trail-buddy');
    if (trail.buddy) trailEl.append(trail.buddy);
    trailEl.append(trail.walker);
    trailEl.hidden = false;
    placeWalker();
  }
  function trailLabel(){
    if (!trail) return;
    const left = trail.need - trail.at;
    trailEl.setAttribute('aria-label', left > 0 ? 'ポケモンまで あと ' + left + 'ぽ'
      : 'ポケモンに あえたよ。きんの ポケモンまで あと ' + (trail.n - trail.at) + 'ぽ');
  }
  function placeWalker(){
    if (!trail) return;
    const c = trail.cells[trail.at];
    // on a Pokémon's stone, stand beside it rather than on top of it
    const share = c.classList.contains('goal') ? 0.2 : 0.5;
    trail.walker.style.transform = 'translateX(' + (c.offsetLeft + c.offsetWidth * share) + 'px)';
    if (trail.buddy) trail.buddy.style.transform = trail.walker.style.transform;
    trail.cells.forEach((x, i) => x.classList.toggle('walked', i > 0 && i <= trail.at));
    trailLabel();
  }
  /** One step forward. Returns the Pokémon reached on this step, if it is a new meeting. */
  function stepTrail(){
    if (!trail || trail.at >= trail.n) return null;
    trail.at = Math.min(trail.n, firstTryRight);
    placeWalker();
    let met = null;
    if (trail.at === trail.need && trail.plainMon.classList.contains('shadow')){
      trail.plainMon.classList.remove('shadow'); met = trail.plainMon;
    }
    if (trail.at === trail.n && trail.goldMon && trail.goldMon.classList.contains('shadow')){
      trail.goldMon.classList.remove('shadow'); met = trail.need === trail.n ? met : null;
    }
    return met;
  }
  /** The meeting itself: the Pokémon comes up large for a moment, by name. */
  function meetPokemon(img){
    const name = img.dataset.name || '';
    const card = el('div.trail-meet', { 'aria-hidden': 'true' },
      el('img', { src: img.src, alt: '', draggable: 'false' }),
      el('b', { text: name + 'に あえたね！' }));
    document.body.append(card);
    setTimeout(() => card.remove(), 2300);
    Sound.sfx.star(1);
    const r = trailEl.getBoundingClientRect();
    UI.confetti(34, r.left + r.width / 2, r.bottom + 40);
  }

  /* ---------- かずぴょんの まちがい さがし ----------
     In all sixty levels the child is the one being asked. Here the roles turn round:
     かずぴょん answers, and the child says whether it is right — and, when it is not,
     shows かずぴょん the answer. The questions are the levels' own (the same boards,
     the same hints); only the first move is different. The engine already knows the
     answer and the choices of every `buildChoices` / `buildPad` question, so no game
     had to be rewritten for it.

     かずぴょん's slips are not random: each wrong value is read with `classifyMiss`,
     and the kinds this child has actually made in that game (06-miss.js, recorded on
     the facts) are the likeliest to come up. The child meets their own mistake from
     the outside, where it is somebody else's and can be looked at.

     It is a visit, not a test: nothing here is written to stars, stickers, unlocks
     or the fact record. Judging an answer is not the same evidence as producing one,
     so the record the levels are graded on stays made of the child's own answers. */
  const SPOT_N = 5;
  const SPOT_LEVELS = { count: [0, 1], numeral: [0, 1, 2], compare: [2], bond: [0, 1, 2],
                        ten: [1], add: [0, 1, 2], sub: [0, 1, 2] };
  /* the questions that end in one numeric answer surface; a level's other formats
     (plates, おなじ／かわった, an open split) are re-rolled past */
  const SPOT_ITEMS = /^(?:count[LS]|q2n|teen|numcmp|dec|com|ten|sum|rest|diff):/;
  let spot = null, spotFound = 0, spotSlips = 0;
  /* One question asked for another screen's sake — the first day's problem again
     (せいくらべ), or one to explain to a grown-up (おしえて). Like かずぴょん's
     questions it is a visit: nothing is written to the records the child is graded
     on, and the screen that asked gets told how it went. */
  let oneTask = null, oneClean = false;
  function spotPool(){
    const out = [];
    Object.keys(SPOT_LEVELS).forEach(id => {
      const g = Games.byId[id];
      if (!g) return;
      SPOT_LEVELS[id].forEach(i => {
        // like きょうの れんしゅう: only ground the child has already been shown
        if (g.levels[i] && levelOpen(g, i) && Store.introduced(g.id, i))
          out.push({ game: g, level: g.levels[i], levelIndex: i });
      });
    });
    return out;
  }
  function canSpot(){ return spotPool().length > 0; }
  /** the kinds of mistake this child has made in this game: { kind: count } */
  function missTally(gameId){
    const out = {}, facts = Store.data.facts || {}, pre = gameId + ':';
    for (const k in facts){
      const m = k.indexOf(pre) === 0 && facts[k] && facts[k][6];
      if (m) for (const t in m) out[t] = (out[t] || 0) + m[t];
    }
    return out;
  }
  /** The wrong answer かずぴょん gives: one of the values on the surface, leaning
      toward the kind of slip this child makes. A wild guess (`far`) is easy to catch
      and teaches little, so it only leads when nothing nearer is on offer. */
  function spotSlip(wrongs, answer){
    const tally = missTally(plan[idx].game.id);
    const own = (Store.fact(curItem) || [])[6] || {};
    const read = wrongs.map(v => ({ v, kind: classifyMiss(curItem, answer, v) }));
    const near = read.some(x => x.kind !== 'far');
    let total = 0;
    read.forEach(x => {
      x.w = x.kind === 'far' ? (near ? 0.1 : 1) : 1;
      if (x.kind && x.kind !== 'far') x.w += 2 * Math.min(4, tally[x.kind] || 0) + 3 * Math.min(2, own[x.kind] || 0);
      total += x.w;
    });
    let r = Math.random() * total;
    for (const x of read){ r -= x.w; if (r <= 0) return x.v; }
    return read[read.length - 1].v;
  }
  /** Called by buildChoices / buildPad once their buttons exist. The real buttons
      stay where they are, out of sight, until the child has judged. */
  function spotOffer(values, answer, btnOf){
    if (mode !== 'spot' || spot) return;
    spot = { stage: 'off' };              // one offer per question, whatever it turns out to be
    if (typeof answer !== 'number' || !answerBtn || values.length < 2
        || values.some(v => typeof v !== 'number')) return;
    const right = plan[idx].spot === 'right';
    const k = right ? answer : spotSlip(values.filter(v => v !== answer), answer);
    const judge = (says, sym, label) => el('button.btn.spot-judge' + (says ? '.yes' : '.no'), {
      type: 'button', dataset: { says: says ? 'right' : 'wrong' },
      onclick(e){ spotJudge(says, e.currentTarget); } },
      el('span.bi', { text: sym, 'aria-hidden': 'true' }), el('span.bl', { text: label }));
    const panel = el('div.spot-panel', null,
      el('div.spot-says', { role: 'img', 'aria-label': 'かずぴょんの こたえは ' + k },
        mascotSVG('idle', 'spot-face'),
        el('span.spot-lead', { text: 'かずぴょんの こたえ' }),
        el('b.spot-value', { text: String(k) })),
      el('div.spot-btns', null, judge(true, '◯', 'あってる'), judge(false, '✕', 'ちがうよ')));
    Object.assign(spot, { stage: 'judge', k, right, misjudged: 0, caught: false, line: null, panel,
      btn: btnOf(k), pad: choicesEl.classList.contains('pad'), base: lastSpeech });
    choicesEl.classList.remove('pad');
    choicesEl.classList.add('spot-judging');
    choicesEl.append(panel);
    /* two numbers to compare are only on the answer buttons, which are out of sight now:
       they are shown on the board and said, or there is nothing to judge by */
    if (/numcmp:/.test(curItem)){
      $('.hintline', node).after(el('div.spot-nums', { role: 'img', 'aria-label': values.join(' と ') },
        values.map(v => el('b.spot-value', { text: String(v) }))));
      spot.base = values.map(v => numKana(v)).join('と、') + '。' + spot.base;
    }
    // the question, and then what かずぴょん made of it
    lastSpeech = spot.base + 'かずぴょんは、' + numKana(k) + 'だと思うって。合ってるかな？';
    Sound.say(lastSpeech, { delay: 220 });
    if (refit) refit();
  }
  /** the real answer surface comes back */
  function spotOpen(){
    choicesEl.classList.remove('spot-judging');
    if (spot.pad) choicesEl.classList.add('pad');
    spot.panel.remove();
    if (refit) refit();
  }
  /** かずぴょん was wrong: the child shows it the answer, on the question's own buttons */
  function spotFix(text, say){
    spot.stage = 'fix';
    spot.line = ['おしえて くれて ありがとう！', '教えてくれて、ありがとう！'];
    spotOpen();
    if (spot.btn) spot.btn.classList.add('tried', 'dim', 'kazu-pick');
    lastSpeech = spot.base;
    setMood('soft');
    showFeedback('hint', text);
    Sound.say(say, { delay: 200 });
  }
  function spotJudge(saysRight, button){
    if (locked || !spot || spot.stage !== 'judge' || node.classList.contains('walking')) return;
    disarmQuit();
    if (saysRight === spot.right){
      if (!spot.right){
        spot.caught = !spot.misjudged;
        Sound.sfx.place();
        spotFix('みつけたね！ ほんとうは どれかな？ おしえて あげよう',
                'よく見つけたね！本当は、どれかな？かずぴょんに、教えてあげて。');
        return;
      }
      if (!spot.misjudged) spot.line = ['ほんとだ、あってたね！', '本当だ、合ってたね！'];
      spot.stage = 'done';
      spotOpen();
      if (answerBtn && answerBtn.isConnected) answerBtn.click();   // runs the question's own reveal
      return;
    }
    spot.misjudged++; wrongThisQ++; mistakes++;
    Sound.sfx.wrong();
    setMood('soft');
    if (button){ button.classList.add('wrong'); later(() => button.classList.remove('wrong'), 460); }
    if (spot.misjudged === 1){
      /* not「ちがうよ」: the board is handed over so the child can check for themselves */
      if (coach && coach.tool && !hintShown) hint('本当かな？確かめてみよう。');
      else {
        showFeedback('oops', 'ほんとかな？ もういちど よく みて みよう');
        Sound.say('本当かな？もう一度、よく見てみよう。', { delay: 260 });
      }
      return;
    }
    /* A second time, かずぴょん settles it itself: nobody is left pressing the same
       button at a screen that will not move. */
    if (spot.right){
      spot.stage = 'done';
      spotOpen();
      showFeedback('hint', 'かずぴょんの こたえで あってたよ');
      Sound.say('かずぴょんの答えで、合ってたよ。', { delay: 150 });
      afterNarration(() => { if (!locked && answerBtn && answerBtn.isConnected) answerBtn.click(); }, 900);
    } else spotFix('あっ、かずぴょん まちがえてた！ ほんとうは どれかな？',
                   'あっ、かずぴょん、間違えてた！本当は、どれかな？');
  }

  /* ---------- timer lifecycle ----------
     Every delayed callback in a question is tied to an epoch. Leaving a question
     (next question, quit, a new level) bumps the epoch and clears the pending
     timers, so a slow animation from the previous question can never write into
     the current one — or, worse, answer it. */
  let epoch = 0;
  const timers = new Map();          // id -> { fn, epoch }, so tests can run them on demand
  function later(fn, ms){
    const mine = epoch;
    const id = setTimeout(() => { timers.delete(id); if (mine === epoch) fn(); }, ms);
    timers.set(id, { fn, epoch: mine });
    return id;
  }
  /** Automatic teaching waits for both the board's animation and its narration.
      Observe speech after the minimum delay: an action can replace the prompt,
      and that replacement must finish too. Leaving a question invalidates even
      callbacks whose audio has already begun.
      Hiding the app stops the voice, which ends the wait — so with the iPad put down
      during「やったね！」the next question came, and was read, to nobody. It waits for
      the child to be back; only the end of a run (`away`) goes on, because the record
      is written there and a hidden app may never come back. */
  function afterNarration(fn, ms, valid, away){
    const mine = epoch, go = () => { if (mine === epoch && (!valid || valid())) fn(); };
    later(() => Sound.afterSpeech(() => { if (away) go(); else whenShown(go); }), ms);
  }
  function killTimers(){
    epoch++;
    timers.forEach((v, id) => clearTimeout(id));
    timers.clear();
    endWalk();
  }

  /** Test seam: run every pending question timer now instead of waiting for it.
      Lets the regression suite check what happens *after* an answer, which is where
      the interaction bugs live. */
  function flushTimers(limit){
    let ran = 0;
    for (let pass = 0; pass < (limit || 12) && timers.size; pass++){
      const due = Array.from(timers.entries());
      due.forEach(([id, t]) => { clearTimeout(id); timers.delete(id); if (t.epoch === epoch){ t.fn(); ran++; } });
    }
    return ran;
  }

  function build(){
    if (node) return node;
    titleEl   = el('h2');
    pipsEl    = el('div.pips');
    promptTxt = el('div.txt', { 'aria-live': 'polite', 'aria-atomic': 'true' });
    fieldEl   = el('div.playfield');
    choicesEl = el('div.choices');
    feedbackEl = el('div.feedback', {
      hidden: true, 'aria-live': 'polite', 'aria-atomic': 'true', role: 'status'
    });
    speakBtn  = el('button.btn.btn-ghost.btn-round', {
      'aria-label': 'もういちど きく', title: 'もういちど きく',
      // the question, and the hint if one is up: a child who missed the hint's words
      // has no other way to hear them again
      onclick(){ Sound.sfx.tap(); if (lastSpeech || hintSpeech) Sound.say(lastSpeech + hintSpeech, { delay: 40 }); }
    }, '🔊');
    /* 👀: the help a child can ask for before getting it wrong. Help that only ever
       arrives after two mistakes teaches that being wrong is how you get help. */
    showBtn = el('button.btn.btn-ghost.btn-round.showbtn', {
      type: 'button', 'aria-label': 'みせて', title: 'みせて',
      onclick(){ Sound.sfx.tap(); askForHelp(); }
    }, '👀');
    moodEl = mascotSVG('idle', 'talk');
    moodEl.style.width = 'calc(var(--u)*4.6)';
    moodEl.style.height = 'calc(var(--u)*4.6)';

    backBtn = el('button.btn.btn-ghost.btn-round.backbtn', {
      'aria-label': 'もどる', onclick: quit
    }, '←');
    node = el('div#play', null,
      el('div.topbar', null,
        backBtn, worldEl = el('span.worldmark', { 'aria-hidden': 'true' }),
        titleEl, trailEl = el('div.trail', { hidden: true, role: 'img' }), pipsEl),
      el('div.prompt', null, moodEl,
        buddyWrap = el('span.buddywrap', { hidden: true },
          buddyEl = el('img.buddy', { hidden: true, alt: '', draggable: 'false', 'aria-hidden': 'true' }),
          bondEl = Buddy.meter('', 'in-play')),
        el('div.txtwrap', null, promptTxt, feedbackEl),
        ballEl = el('div.checkball', { hidden: true, role: 'img' }), speakBtn, showBtn),
      fieldEl, choicesEl);
    UI.register('play', node);
    // has a finger been on this question yet — the together-tool must not wipe the child's own work
    const touch = () => { touched = true; };
    node.addEventListener('pointerdown', touch, true);
    node.addEventListener('click', touch, true);
    refit = UI.watchFit(fieldEl);
    if (window.ResizeObserver) new ResizeObserver(() => placeWalker()).observe(trailEl);   // its place is in px: turned, it stood beside the wrong stone
    return node;
  }

  function setMood(m){
    const fresh = mascotSVG(m, m === 'cheer' ? 'cheer' : 'talk');
    fresh.style.width = 'calc(var(--u)*4.6)';
    fresh.style.height = 'calc(var(--u)*4.6)';
    moodEl.replaceWith(fresh);
    moodEl = fresh;
  }

  /** Wrong answers have to be visible, not just audible: a device with no
      Japanese voice must still show the child that something happened. */
  function showFeedback(kind, text, extra){
    feedbackEl.hidden = false;
    feedbackEl.className = 'feedback ' + kind;
    clear(feedbackEl);
    // the mark and its words are one piece: a long hint left 💡 alone on the first line
    feedbackEl.append(el('span.fbline', null,
      el('span.mk', { text: kind === 'oops' ? '？' : kind === 'thanks' ? '💛' : kind === 'back' ? '🌷' : '💡' }), el('span.fbtx', { text })));
    if (extra) feedbackEl.append(extra);
    feedbackEl.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
      && feedbackEl.animate([{ transform: 'translateX(-.4em)' }, { transform: 'none' }], { duration: 260 });
  }
  /** the 🔊 beside an answer, which says it without choosing it */
  const hearBtn = say => el('button.choice-hear', { type: 'button', 'aria-label': 'この こたえを きく',
    onclick(e){ e.stopPropagation(); Sound.sfx.tap(); Sound.say(say, { delay: 0 }); } }, '🔊');
  function clearFeedback(){ feedbackEl.hidden = true; clear(feedbackEl); }

  /** Is there anything on the board the child could count right now? The recall
      levels keep the ten-frame back until the hint, and ぱっと みて hides its dots
      on purpose — telling a child to point at things that are not there is noise. */
  const COUNTABLE = '.obj, .dot, .item, .qi, .pairitem, .actor, .cell.tappable';
  function hasCountables(){
    return $$(COUNTABLE, fieldEl).some(n => {
      /* Not opacity: the whole screen fades in, and a tap during that fade is
         still a tap over things to count. ぱっと みて lays a cover over its dots. */
      if (n.closest('.flashboard:not(.open)')) return false;
      if (n.checkVisibility && !n.checkVisibility({ visibilityProperty: true })) return false;
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }
  function disarmQuit(){
    quitArmed = false;
    clearTimeout(quitTimer);
    if (backBtn){
      backBtn.textContent = '←';
      backBtn.setAttribute('aria-label', 'もどる');
    }
  }

  /* The first tap asks. It used to turn the button into a pink「？」with the
     mistake colour and say nothing — to a child who cannot read, a telling-off
     with no way to tell what for. It is a question, so it looks like the hints,
     shows where the button goes, and says it out loud. */
  function quit(e){
    if (!quitArmed){
      quitArmed = true;
      quitArmedAt = performance.now();
      backBtn.textContent = '🏠';
      backBtn.setAttribute('aria-label', 'もういちど おすと おわる');
      showFeedback('hint', 'おわりに する？ もういちど おしてね');
      Sound.say('終わりにする？もう一度押してね。', { delay: 60 });
      clearTimeout(quitTimer);
      quitTimer = setTimeout(() => {
        disarmQuit();
        // the hint the question had covered comes back
        if (hintShown && !locked && !taught) hintAgain(); else clearFeedback();
      }, 2600);
      return;
    }
    /* A double tap is one press: the second half of it must not end the run before
       the question「おわりに する？」has even been heard. */
    if (e && e.detail > 0 && performance.now() - quitArmedAt < QUIT_SECOND_MS) return;
    disarmQuit();
    /* Eight answers were given, the last one right, and the child left while
       かずぴょん was still cheering: that run happened, so it is recorded and the
       result screen shows it, exactly as if the praise had been waited out. */
    if (finishing && locked){
      finishing = false;
      killTimers();
      Sound.hush();
      Sound.sfx.tap();
      idx++;
      finish();
      return;
    }
    killTimers();
    Sound.hush();
    Sound.sfx.tap();
    if (mode === 'one' && oneTask){
      const t = oneTask;
      oneTask = null;
      dropNotes();
      if (t.onQuit){ t.onQuit(); return; }
    }
    if (mode === 'first' && firstTarget){
      const prior = FirstSteps.active;
      FirstSteps.open(firstTarget.game, firstTarget.levelIndex,
        prior && prior.game === firstTarget.game && prior.levelIndex === firstTarget.levelIndex ? prior.opts : null);
      return;
    }
    if (mode === 'level') Levels.render(curGame); else Home.render();
    UI.show(mode === 'level' ? 'levels' : 'home', { replace: true });
  }

  /* ---------- public entry points ---------- */
  function startLevel(game, levelIndex, opts){
    build();
    killTimers();
    mode = 'level'; curGame = game; curLevelIdx = levelIndex;
    rewardTarget = opts && opts.stickerMission || null;
    adventureTarget = null;
    firstTarget = null; firstPhase = null;
    const lv = game.levels[levelIndex];
    const n = lv.n || 8;
    plan = [];
    for (let i = 0; i < n; i++) plan.push({ game, level: lv, levelIndex });
    if (needsIntro(game, levelIndex)){
      plan.unshift({ game, level: lv, levelIndex, intro: 'show' },
                   { game, level: lv, levelIndex, intro: 'together' });
    }
    plan.unshift(...checkSteps(game.id + ':' + levelIndex, 1));
    titleEl.textContent = game.name + '　' + lv.t;
    begin();
  }

  function startDaily(count){
    build();
    killTimers();
    mode = 'daily'; curGame = null; rewardTarget = null; adventureTarget = null;
    const pool = [];
    Games.list.forEach(g => {
      g.levels.forEach((lv, i) => {
        /* Daily practice is retrieval, never a surprise lesson. */
        if (levelOpen(g, i) && Store.introduced(g.id, i)) pool.push({ game: g, level: lv, levelIndex: i });
      });
    });
    if (!pool.length){                       // nothing unlocked yet — never leave an empty plan
      plan = [];
      returnHome();
      return;
    }
    const n = count || 10;
    const checks = checkSteps(null, 2);
    const back = missedSteps(checks);
    plan = arrangeDaily(checks.concat(drawDailyPlan(pool, Math.max(4, n - checks.length), back))
      .map(p => Object.assign({}, p)));
    titleEl.textContent = 'きょうの れんしゅう';
    begin();
    back.forEach(p => usedItems.add(p.want));      // its own turn is coming: no other question asks it first
  }

  /* ---------- a question that was missed comes back ----------
     Put right and never seen again, a missed question taught only that the last
     button pressed was the right one. It returns twice: a few questions later in
     the same sitting — far enough that the answer has to be found, not copied —
     and, whatever happened then, on the next day of practice. It takes the place of
     another question, so the sitting is still ten; two at a time, so it never turns
     into a sitting of everything that went wrong. */
  const MAX_BACK = 2, BACK_AFTER = 3;
  /** up to two facts missed on an earlier day, as steps of today's set */
  function missedSteps(checks){
    const out = [];
    for (const f of Store.missedFacts()){
      const cut = f.at.lastIndexOf(':'), g = Games.byId[f.at.slice(0, cut)], li = Number(f.at.slice(cut + 1));
      if (!g || !g.levels[li] || !levelOpen(g, li) || !Store.introduced(g.id, li)) continue;
      // a level with its check today is asked three times already; two facts of one game are one topic
      if (checks.some(c => c.game === g && c.levelIndex === li) || out.some(p => p.game === g)) continue;
      out.push({ game: g, level: g.levels[li], levelIndex: li, want: f.key, again: 'before' });
      if (out.length >= MAX_BACK) break;
    }
    return out;
  }
  /** this question is the one it came back for (a generator can fail to find it) */
  const isBack = step => !!step.again && curItem === step.want;
  /** the question just finished was missed: give it a later place in this sitting */
  function comeBack(pip){
    const step = plan[idx];
    if (step.again === 'now' || plan.filter(p => p.again === 'now').length >= MAX_BACK) return;
    // never the last place: a sitting ends on something the child can do
    const free = i => i < plan.length - 1 && !plan[i].check && !plan[i].again;
    const meets = i => plan[i - 1].game === step.game || plan[i + 1].game === step.game;
    const places = [];
    for (let i = idx + BACK_AFTER; i < plan.length - 1; i++) if (free(i)) places.push(i);
    if (!places.length && free(idx + BACK_AFTER - 1)) places.push(idx + BACK_AFTER - 1);
    if (!places.length) return;                    // too near the end: it waits for the next day
    const at = places.find(i => !meets(i)) || places[0];
    plan[at] = { game: step.game, level: step.level, levelIndex: step.levelIndex, want: curItem, again: 'now', missed: pip };
    const there = $$('.pip', pipsEl)[at];
    if (there) there.classList.add('again');
  }
  /** it came back, and this time the child did it alone */
  function backDone(pip){
    const step = plan[idx];
    shaky = shaky.filter(x => x.key !== curItem);
    if (!grown.some(x => x.key === curItem)) grown.push({ key: curItem, label: curLabel || step.game.name });
    if (pip){ pip.classList.remove('done'); pip.classList.add('grown'); }
    if (step.missed){ step.missed.classList.remove('miss'); step.missed.classList.add('mended'); }
  }

  /** The order of the day. Start and end on what this child does best, keep one game
      from following itself, and have the hard ones early enough to come back. */
  function arrangeDaily(steps){
    const ease = p => {
      if (p.again) return -1;
      const acc = Store.recentAccuracy(p.game.id, p.levelIndex);
      return Store.recentCount(p.game.id, p.levelIndex) < 4 ? 0.5 : Math.round(acc * 10) / 10;
    };
    const rest = shuffle(steps).sort((a, b) => ease(b) - ease(a));
    if (rest.length < 3) return rest;
    const first = rest.shift();
    // two different games at the two ends, unless that means ending on something hard
    const other = rest.findIndex(p => p.game !== first.game);
    const last = rest.splice(other > 0 && ease(rest[other]) >= 0.6 ? other : 0, 1)[0];
    const cost = order => order.reduce((sum, p, i) => {
      const before = order[i - 1], hard = ease(p) < 0.6;
      if (before && before.game === p.game) sum += before.levelIndex === p.levelIndex ? 15 : 10;
      if (before && hard && ease(before) < 0.6) sum += 1;
      if (hard && i < order.length - 1 && i >= order.length - BACK_AFTER) sum += 1;
      return sum;
    }, 0);
    let best = null, least = Infinity;
    for (let t = 0; t < 120 && least > 0; t++){
      const order = [first].concat(shuffle(rest), last), c = cost(order);
      if (c < least){ least = c; best = order; }
    }
    return best;
  }

  /** 「ボールを あけに いこう」: the three check questions for one waiting sticker,
      on their own. The rule is the check's own — two of three right first time,
      once a day — and a level started today still carries the check as before. */
  function startCheck(key){
    const due = dueChecks();
    const k = due.indexOf(key) >= 0 ? key : due[0];
    const t = k && checkTarget(k);
    if (!t){ returnHome(); return; }
    build();
    killTimers();
    mode = 'check'; curGame = null; rewardTarget = null; adventureTarget = null;
    firstTarget = null; firstPhase = null;
    plan = [];
    for (let i = 0; i < CHECK_N; i++) plan.push(Object.assign({}, t));
    titleEl.textContent = 'ボールを あけよう　' + t.game.name;
    begin();
  }

  /** 「かずぴょんの まちがい さがし」: five questions かずぴょん answers first. Three of
      its answers are wrong and two are right — always saying「ちがうよ」must not be
      the way through — and the first is a slip, so the game explains itself. */
  function startSpot(){
    const pool = spotPool();
    if (!pool.length){ returnHome(); return; }
    build();
    killTimers();
    mode = 'spot'; curGame = null; rewardTarget = null; adventureTarget = null;
    firstTarget = null; firstPhase = null;
    /* lean toward the levels this child finds hard — that is where their own
       mistakes are — without letting one level fill the sitting */
    const bag = pool.map(p => {
      const acc = Store.recentAccuracy(p.game.id, p.levelIndex);
      return { p, w: 1 + (acc == null ? 0.5 : (1 - acc) * 3), n: 0 };
    });
    const picks = [];
    for (let guard = 0; picks.length < SPOT_N && guard < 200; guard++){
      const live = bag.filter(x => x.n < 2 || bag.every(y => y.n >= 2));
      let total = 0;
      live.forEach(x => { total += x.w; });
      let r = Math.random() * total, hit = live[live.length - 1];
      for (const x of live){ r -= x.w; if (r <= 0){ hit = x; break; } }
      hit.n++;
      picks.push(hit.p);
    }
    const roles = ['wrong'].concat(shuffle(['wrong', 'wrong', 'right', 'right']));
    plan = shuffle(picks).map((p, i) => Object.assign({}, p, { spot: roles[i] }));
    spotFound = 0; spotSlips = 0;
    titleEl.textContent = 'まちがい さがし';
    begin();
  }

  /** One question for another screen: `step` is {game, level, levelIndex, want?};
      `task` is { title, tool (put the level's tool on the board at once), onShow(node),
      onDone({clean}), onQuit() }. */
  function startOne(step, task){
    if (!step || !step.game || !step.level){ returnHome(); return; }
    build();
    killTimers();
    mode = 'one'; curGame = null; rewardTarget = null; adventureTarget = null;
    firstTarget = null; firstPhase = null;
    oneTask = task || {}; oneClean = false;
    plan = [Object.assign({}, step)];
    titleEl.textContent = oneTask.title || step.game.name;
    begin();
  }
  /** what a visit put beside the question goes when the question does */
  function dropNotes(){ if (node) $$('.one-note', node).forEach(n => n.parentNode.removeChild(n)); }

  /** A short first-run sampler. It chooses a starting point; it never locks content
      or labels a child. Every game remains available from Home. */
  function startDiagnostic(){
    build();
    killTimers();
    mode = 'diagnostic'; curGame = null; rewardTarget = null; adventureTarget = null;
    const picks = [
      ['count', 0], ['numeral', 0], ['seq', 0], ['compare', 0], ['ordinal', 0],
      ['measure', 0], ['bond', 0], ['shape', 0], ['pattern', 0], ['clock', 0]
    ];
    plan = picks.map(([id, levelIndex]) => {
      const game = Games.byId[id];
      return game && game.levels[levelIndex]
        ? { game, level: game.levels[levelIndex], levelIndex }
        : null;
    }).filter(Boolean);
    titleEl.textContent = 'はじめの ぼうけん';
    begin();
  }

  /** Has this child been shown this level's method yet? A level already played, or
      met often enough in practice, counts as known ground. */
  function needsIntro(g, i){
    return introOn && g.intro !== false && !Store.introduced(g.id, i)
      && Store.plays(g.id, i) === 0 && Store.recentCount(g.id, i) < 4;
  }

  /* Three or four facts, ten questions: enough for each of them to come round
     several times in one sitting. More than four and it is another sampler. */
  const MAX_FOCUS_FACTS = 4;

  /** Practise the handful of facts this child keeps missing, several times each.

      きょうの れんしゅう is a *review* instrument: ten questions spread over every
      unlocked level. Measured over three weeks, that gives one particular fact
      —「4と6で10」— about one turn a fortnight, and leaves two or three of the nine
      make-ten facts untouched entirely. Nothing in the app could ask the same fact
      twice in one sitting, because the shuffle bag that stops a level repeating
      itself also stops it concentrating. This is the other half of the pair: the
      bag is drawn from the weak set instead of from the level. */
  function startFocus(keys, opts){
    build();
    killTimers();
    const o = opts || {};
    const want = [];
    (keys || []).forEach(k => {
      if (want.length >= MAX_FOCUS_FACTS || want.some(x => x.want === k)) return;
      const at = Store.factOrigin(k);
      if (!at) return;                                   // never met: nowhere to ask it
      const cut = at.lastIndexOf(':');
      const g = Games.byId[at.slice(0, cut)], li = Number(at.slice(cut + 1));
      if (!g || !g.levels[li] || !levelOpen(g, li)) return;
      want.push({ game: g, level: g.levels[li], levelIndex: li, want: k });
    });
    if (!want.length){ startDaily(10); return; }         // nothing to aim at yet
    mode = 'focus'; curGame = null; rewardTarget = null; adventureTarget = null;
    focusKeys = want.map(x => x.want);
    plan = [];
    /* Round-robin, not shuffled. A B C A B C spaces each fact out inside the
       sitting, which is what retrieval practice wants; massing them back to back
       would let the child copy the last answer instead of retrieving it. */
    const n = o.n || 10;
    for (let i = 0; i < n; i++) plan.push(want[i % want.length]);
    titleEl.textContent = 'とっくん';
    begin();
  }

  /** A short, supported return to a hard idea.  A level clear keeps its existing
      evidence threshold; an adventure only says that the child completed this
      four-question attempt, so it never unlocks a level by itself. */
  function startAdventure(target){
    const t = target;
    if (!t || !t.game || !t.level || !levelOpen(t.game, t.levelIndex)) return;
    build();
    killTimers();
    mode = 'adventure'; curGame = null; curLevelIdx = t.levelIndex;
    rewardTarget = null;
    adventureTarget = { game: t.game, levelIndex: t.levelIndex, want: t.want || null };
    const targetStep = () => ({ game: t.game, level: t.level, levelIndex: t.levelIndex, want: t.want || null });
    if (needsIntro(t.game, t.levelIndex)){
      /* show + together replace two scored questions, keeping the visit short */
      plan = [Object.assign(targetStep(), { intro: 'show' }), Object.assign(targetStep(), { intro: 'together' }),
              targetStep(), targetStep()];
    } else {
      const warmIndex = t.levelIndex > 0 && levelOpen(t.game, t.levelIndex - 1) ? t.levelIndex - 1 : t.levelIndex;
      const warm = { game: t.game, level: t.game.levels[warmIndex], levelIndex: warmIndex };
      plan = [warm, targetStep(), targetStep(), warm];
    }
    titleEl.textContent = 'ちいさな ぼうけん　' + t.game.name;
    begin();
  }

  /** A child may see the method and stop, or choose one supported turn. Neither
      visit is a level attempt or evidence for a sticker or unlock. */
  function startFirst(game, levelIndex, phase){
    if (!game || !game.levels[levelIndex] || !levelOpen(game, levelIndex)) return;
    build(); killTimers();
    mode = 'first'; curGame = game; curLevelIdx = levelIndex;
    rewardTarget = null; adventureTarget = null;
    firstTarget = { game, levelIndex }; firstPhase = phase === 'show' ? 'show' : 'together';
    const step = { game, level: game.levels[levelIndex], levelIndex };
    plan = phase === 'afterShow' ? [Object.assign({}, step, { intro: 'together' })]
      : firstPhase === 'show' ? [Object.assign({}, step, { intro: 'show' })]
      : [Object.assign({}, step, { intro: 'show' }), Object.assign({}, step, { intro: 'together' })];
    titleEl.textContent = 'はじめてコース　' + game.name;
    begin();
  }

  /** How badly this child needs this level today.
      The old round-robin handed every game the same ~0.66 questions a day whether
      the child was at 10% or 97%, which made the daily set a sampler rather than
      practice. This is the same 10 questions, aimed. */
  /* Where a child with no record yet should start. The README's roadmap says the
     first two months belong to かずの しま; until this, the roadmap existed only as
     prose on the parent page. */
  const STARTER_WORLD = { shima: 1.7, umi: 0.85, yama: 0.5, mori: 0.7 };

  function dailyWeight(p){
    const acc  = Store.recentAccuracy(p.game.id, p.levelIndex);
    const seen = Store.recentCount(p.game.id, p.levelIndex);
    const need = acc == null ? 1 : 1 - acc;                    // 0 solid … 1 struggling
    const cold = Math.min(1, Store.daysSince(p.game.id, p.levelIndex) / 14);
    /* On day one every level scores the same on need (1) and cold (1), so `focus`
       was the only thing separating them — which put いくつと いくつ, the hardest
       thing in the app, in front of a child who could not yet count to ten. Ramp
       the priority in with the evidence that earns it. */
    const focus = 1 + ((p.game.focus || 1) - 1) * Math.min(1, seen / 8);
    const done  = Store.stars(p.game.id, p.levelIndex) >= 3 ? 0.45 : 1;
    const start = seen ? 1 : (STARTER_WORLD[p.game.world] || 0.8);
    return (0.35 + need * 1.6 + cold * 0.8) * focus * done * start;
  }

  /** `back` = questions that already have a place; they count toward the caps */
  function drawDailyPlan(pool, n, back){
    const bag = pool.map(p => ({ p, w: dailyWeight(p) }));
    const out = [], perGame = {}, perLevel = {};
    // caps keep an aimed set from turning into a single-topic grind, and keep the
    // ten questions coming from at least four different games
    const MAX_GAME = 3, MAX_LEVEL = 2;
    (back || []).forEach(p => {
      const lk = p.game.id + ':' + p.levelIndex;
      perGame[p.game.id] = (perGame[p.game.id] || 0) + 1;
      perLevel[lk] = (perLevel[lk] || 0) + 1;
      out.push(p);
    });
    for (let guard = 0; out.length < n && guard < n * 40; guard++){
      let total = 0;
      for (const x of bag) total += x.w;
      if (total <= 0) break;
      let r = Math.random() * total, hit = null;
      for (const x of bag){ r -= x.w; if (r <= 0){ hit = x; break; } }
      if (!hit) break;
      const gid = hit.p.game.id, lk = gid + ':' + hit.p.levelIndex;
      if ((perGame[gid] || 0) >= MAX_GAME || (perLevel[lk] || 0) >= MAX_LEVEL){ hit.w = 0; continue; }
      perGame[gid] = (perGame[gid] || 0) + 1;
      perLevel[lk] = (perLevel[lk] || 0) + 1;
      hit.w *= 0.45;                       // taper, so the weakest topic leads without owning the set
      out.push(hit.p);
    }
    while (out.length < n) out.push(pool[ri(0, pool.length - 1)]);
    return out;                            // arrangeDaily puts them in order
  }

  function begin(){
    disarmQuit();
    idx = 0; mistakes = 0; firstTryRight = 0; swiftCount = 0; streak = 0;
    if (mode !== 'focus') focusKeys = [];
    usedItems = new Set(); answered = new Set(); past = []; shaky = []; grown = []; sessionOutcomes = []; visitMilestone = null;
    clear(pipsEl);
    checkTally = {}; announced = new Set();
    plan.forEach(p => pipsEl.append(el('div.pip' + (p.intro ? '.intro' : p.check ? '.check' : ''))));
    setupTrail();
    setupBall();
    setupBuddy();
    UI.show('play');
    placeWalker();                // offsets are only real once the screen is laid out
    nextQuestion();
  }

  /* ---------- question lifecycle ---------- */
  function api(){
    const mine = epoch;
    const stale = () => mine !== epoch;
    const a = {
      field: fieldEl,
      choices: choicesEl,
      level: plan[idx].level,
      levelIndex: plan[idx].levelIndex,
      game: plan[idx].game,
      /** `again`: what 🔊 says, when that is more than what is said now (a story just heard) */
      setPrompt(html, speech, again){
        if (stale()) return;
        promptTxt.innerHTML = html;
        const now = speech != null ? speech : String(html).replace(/<[^>]*>/g, '');
        lastSpeech = again || now;
        spokenAt = 0;
        Sound.say(now, { delay: 220, onend(){ if (!stale()) spokenAt = performance.now(); } });
      },
      say(t, o){ if (stale()) return; lastSpeech = t; Sound.say(t, o); },
      afterSpeech(fn){ return Sound.afterSpeech(() => whenShown(() => { if (!stale()) fn(); })); },
      /** The board was re-arranged without adding anything (classes, sizes): fit it
          to its box again. Added nodes are noticed on their own. */
      refit(){ if (!stale() && refit) refit(); },
      /** Name the fact this question asks. `label` is what the result screen and
          the parent page will call it. Optional: a game that names nothing simply
          keeps the old purely-random behaviour. */
      item(key, label){
        if (stale() || key == null) return;
        curItem = a.game.id + ':' + key;
        curLabel = label || null;
      },
      /** For a hand-built answer surface: what the answer is. buildChoices and
          buildPad say it themselves; without this a number passed to `wrong` had
          nothing to be read against, and the miss went unclassified. */
      answer(v){ if (!stale()) curAnswer = v; },
      /** In a 集中練習 session, the fact this question is supposed to ask (the part
          of the item key after the game id), or null in a normal session.

          A generator that reads this hits the requested fact on its first build.
          One that ignores it still works: the engine re-rolls it and settles for
          the same level, which is the right topic if not the exact fact. */
      /** this fact (its key as given to `item`) has been answered already in this sitting */
      answered(key){ return answered.has(a.game.id + ':' + key); },
      /** The level's own questions answered so far, [{ key, how }], `how` when it followed from
          the one before. Null outside a level, in its first-time demonstration and in a check;
          a check in between leaves a null, so nothing follows from across it. */
      get past(){ return mode === 'level' && !plan[idx].check && !plan[idx].intro ? past : null; },
      /** this question follows from the last one; `k.seen`: its answer can be read off it */
      kin(k){ if (!stale()) curKin = k; },
      /** a level being played, rather than the day's practice and the like */
      get inLevel(){ return mode === 'level'; },
      /** A check question on another day. A generator with a two-way format (two
          plates, おなじ／かわった) asks it with three instead: a coin toss confirms nothing. */
      get check(){ return !!(plan[idx] && plan[idx].check); },
      get want(){
        const w = plan[idx] && plan[idx].want;
        if (!w) return null;
        const p = a.game.id + ':';
        return w.indexOf(p) === 0 ? w.slice(p.length) : null;
      },
      /** The old one-function hint: `fn` becomes the coach's tool.
          `after` = how many mistakes before it fires (default 2, minimum 1). */
      onHint(fn, after){ if (stale()) return; a.coach({ tool: fn, after }); },
      /** What to do when the child is stuck. Everything is optional.
            tool()  — change the board into something to work with; never the answer
            text    — kana for the bubble (a string, or a function read after tool runs)
            say     — the same for the voice, written for the speech engine
            walk()  — steps for the hand: [{ at: node | () => node, say, act(), ms }]
            after   — mistakes before the tool appears (default 2)
          Calling it again (a question with several blanks) replaces what it names. */
      /** the next part of a question asked in two (the sign, then the number): a hint
          already given was for the part before, so this part's own hint comes at its
          first mistake rather than never */
      newPart(){
        if (stale()) return;
        Mine.clear(); mineFn = null;
        if (hintShown){ hintShown = false; hintAfter = wrongThisQ + 1; }
        walked = false; hintSpeech = '';
        /* the first-time demonstration walks from part to part by itself: stopping its
           hand here left the pairs unmade and the lesson standing still */
        if (demoRunning) return;
        endWalk();
        if (!quitArmed) clearFeedback();     // the 💡 line was about the part before
      },
      /** How this question draws an answer that was not right (08-mine.js): fn(given) puts
          it on the board at the first mistake, and returns true when the picture shows an
          amount, so that「ちょっと おおい／たりない みたい」can be said over it. */
      mine(fn){ if (!stale()) mineFn = fn; },
      coach(c){
        if (stale() || !c) return;
        coach = Object.assign({}, coach || {}, c);
        if (c.after) hintAfter = Math.max(1, c.after);
        // a together-question hands its tool over as soon as it has one, before any finger
        if (demo === 'together' && c.tool && !touched && !hintShown) later(togetherHint, 30);
      },
      /** Show (and take) the correct action, for the bottom rung of the ladder.
          `buildChoices` / `buildPad` questions need nothing: the engine presses the
          right button, which runs the question's own reveal. A hand-made answer
          surface has to say how — usually one line, tapping its own right element.
          Optional: without it the engine still ends the question rather than
          leaving the child pressing wrong things forever. */
      onShow(fn){ if (!stale()) showFn = fn; },
      correct(o){ if (!stale()) onCorrect(o || {}); },
      /** `given` is what the child actually chose: a value the engine can read
          against the answer, or a tag a generator supplies for something the item
          key cannot say ('looks', 'rev'). Optional — omitting it only costs the
          diagnosis, never the behaviour. */
      /* true when the engine has already spoken its help: a line of the game's own on
         top of it would cut that help off, and the child would only see it written */
      /* `own` = { text, say }: this game's own reason, shown and said in place of
         「もういちど やってみよう」. It used to be only said, and with the voice off
         「1と7」then「7と1」was a ✕ with no reason at all. */
      wrong(target, given, own){ return stale() ? true : onWrong(target, given, own) === true; },
      /** delayed work that dies with the question */
      later(fn, ms){ return later(fn, ms); },
      get locked(){ return locked; },

      /** A fixed 0–10 keypad.

          Picking the answer out of three options is recognition; the goal these
          levels are named for ("考えずに言える") is retrieval, and the two are not
          the same skill. Eleven keys that never change position ask the child to
          produce the number instead of discriminating between three candidates —
          and drop what guessing alone is worth from 33% to 9%.

          Facing eleven blank keys with no idea is discouraging, so the keypad
          registers its own hint: after two wrong answers it dims everything more
          than two away, leaving a handful to think between. */
      buildPad(answer, opts){
        if (stale()) return choicesEl;
        const o = opts || {};
        const lo = o.lo == null ? 0 : o.lo, hi = o.hi == null ? 10 : o.hi;
        clear(choicesEl);
        askedAt = performance.now();     // a story animation is not thinking time
        curAnswer = answer;
        newSurface();
        choicesEl.classList.add('pad');
        choicesEl.dataset.built = '1';
        /* No hintBtns: the engine's fallback dims one more wrong answer on every
           mistake, and stacked on the narrowing below that left just two keys —
           a coin flip, which is the opposite of what the keypad is for. The
           narrowing is the visible response to a second wrong answer. */
        hintBtns = [];
        const keys = [];
        let settled = false;
        for (let v = lo; v <= hi; v++){
          const b = el('button.choice.padkey', { type: 'button', text: String(v) });
          const val = v;
          b.addEventListener('click', () => {
            if (locked || stale()) return;
            markResponse();
            if (val === answer){
              if (settled) return;
              settled = true;
              Mine.clear();
              b.classList.add('correct');
              keys.forEach(x => { if (x !== b) x.disabled = true; });
              if (o.onPick && o.onPick(val, b) === false) return;
              a.correct(o.correctOpts);
            } else {
              b.classList.add('wrong', 'tried');
              later(() => b.classList.remove('wrong'), 460);
              a.wrong(b, val);
            }
          });
          if (v === answer){ answerBtn = b; answerText = String(v); }
          keys.push(b);
          if (o.speech){
            const hear = hearBtn(typeof o.speech === 'function' ? o.speech(val, v) : String(o.speech));
            choicesEl.append(el('div.choice-audio', null, b, hear));
          } else choicesEl.append(b);
        }
        hintExtras.push(() => {
          keys.forEach(b => {
            if (Math.abs(Number(b.textContent) - answer) > 2) b.classList.add('dim');
          });
        });
        // one more rung: eleven keys → five → three. Still a choice, not a coin flip.
        hintStrongFns.push(() => {
          keys.forEach(b => {
            if (Math.abs(Number(b.textContent) - answer) > 1) b.classList.add('dim');
          });
        });
        const all = [];
        for (let v = lo; v <= hi; v++) all.push(v);
        spotOffer(all, answer, v => keys[v - lo]);
        return choicesEl;
      },

      /** Big tappable answer buttons.
          opts.onPick(value, button) runs on a correct pick; returning false keeps
          the question open (used by questions that ask for several answers). */
      buildChoices(values, answer, opts){
        if (stale()) return choicesEl;
        const o = opts || {};
        clear(choicesEl);
        askedAt = performance.now();
        curAnswer = answer;
        newSurface();
        choicesEl.dataset.built = '1';
        hintBtns = [];
        let settled = false;              // one accepted answer per set of buttons
        const plain = [], btnFor = new Map();
        values.forEach(v => {
          const val = (v && typeof v === 'object' && 'v' in v) ? v.v : v;
          const b = el('button.choice' + (o.cls ? '.' + o.cls : ''), { type: 'button' });
          const content = o.render ? o.render(val, v) : String(val);
          if (content && content.nodeType) b.append(content); else b.textContent = content;
          const hit = o.match ? o.match(val, answer) : val === answer;
          b.addEventListener('click', () => {
            if (locked || stale()) return;
            markResponse();
            if (hit){
              /* A five-year-old taps twice. The picked button was never disabled —
                 only its neighbours were — so a second tap ran onPick again. In a
                 question with several blanks that skipped a blank and then threw,
                 leaving the child on a question they could no longer finish.
                 `settled` belongs to this set of buttons: the next set (the next
                 blank) gets a fresh one. */
              if (settled) return;
              settled = true;
              Mine.clear();
              b.classList.add('correct');
              $$('.choice', choicesEl).forEach(x => { if (x !== b) x.disabled = true; });
              if (o.onPick && o.onPick(val, b) === false) return;
              a.correct(o.correctOpts);
            } else {
              b.classList.add('wrong', 'tried');
              later(() => b.classList.remove('wrong'), 460);
              a.wrong(b, val);
            }
          });
          if (hit && !answerBtn){ answerBtn = b; answerText = typeof content === 'string' ? content : String(val); }
          if (!hit) hintBtns.push(b);
          plain.push(val); btnFor.set(val, b);
          /* a choice that is a sentence can be heard, as a key can: the story
             choices passed what to say, and it was dropped here, so a child who
             cannot read yet was stopped by the reading, not the sum */
          if (o.speech){
            const hear = hearBtn(typeof o.speech === 'function' ? o.speech(val, v) : String(o.speech));
            choicesEl.append(el('div.choice-audio' + (o.cls ? '.' + o.cls : ''), null, b, hear));
          } else choicesEl.append(b);
        });
        // a rendered or matched choice is not a bare number かずぴょん could have said
        if (!o.render && !o.match) spotOffer(plain, answer, v => btnFor.get(v));
        return choicesEl;
      }
    };
    return a;
  }

  /* A question with several blanks builds a new set of buttons for each one. The
     rungs of the ladder belong to the *surface*, not the question: pointing
     「こたえを みる」 at the button that answered the previous blank leaves the child
     on a board where nothing works. Mistakes keep accumulating across the blanks,
     so a child who needed showing on the first one is shown the next one quickly. */
  function newSurface(){
    answerBtn = null; answerText = null; hintStrongFns = []; taught = false;
  }

  function resetSurface(){
    Mine.clear(); mineFn = null;
    locked = false; hintBtns = []; hintExtras = []; hintShown = false;
    hintAfter = 2; extrasShown = false;
    coach = null; hintSpeech = ''; walked = false; endWalk();
    demoRunning = false; helped = false;
    askedAt = 0; respondedMs = null; spokenAt = 0; slipAt = 0;
    curItem = null; curLabel = null; curAnswer = null; missType = null; curKin = null;
    hintStrongFns = []; showFn = null; answerBtn = null; answerText = null; taught = false; taughtQ = false;
    clear(fieldEl); clear(choicesEl); delete choicesEl.dataset.built;
    choicesEl.classList.remove('pad', 'spot-judging');
    spot = null;
    clearFeedback();
    fieldEl.className = 'playfield';
  }

  /* How hard to look for a better question before settling.
     TRIES builds are cheap (the whole build-storm test does 25 per level), and a
     rejected build dies with its epoch, so nothing it scheduled can survive. */
  const TRIES = 7, PICKY = 2, DUE_ENOUGH = 0.55;
  /* A generator that ignores api.want has to be re-rolled onto the fact. Levels
     name between five and forty-five facts, so this lands most of the time and
     falls back to the same level when it does not. Twenty-four was not enough for a
     level with forty-five facts (「10と 19、どっちが おおきい」came up three times in
     twenty-five), and a build costs about a millisecond: keep looking for a moment. */
  const FOCUS_TRIES = 24, FOCUS_MORE = 600, FOCUS_MS = 220;
  /* A level's formats that かずぴょん cannot answer (plates, an open split) come up
     at most half the time, so this is as good as certain to land on one it can. */
  const SPOT_TRIES = 18;

  /** Draw a question, re-rolling to avoid repeating a fact and to favour the ones
      this child owes practice to. The generator is random, so we cannot go back to
      an earlier draw — we accept the one that is on screen when we stop. */
  function drawQuestion(step){
    const tries = step.want ? FOCUS_TRIES : mode === 'spot' ? SPOT_TRIES : TRIES;
    const before = curItem, began = performance.now();   // the question just answered
    let more = 12;
    for (let t = 0; t < tries || step.want; t++){
      killTimers();
      resetSurface();
      try{
        step.level.make(api());
      }catch(err){
        console.error('question build failed', err);
        promptTxt.textContent = 'よみこみに しっぱいしました';
        return;
      }
      if (mode === 'spot'){
        /* only a question かずぴょん can answer out loud; a repeat is better than
           a format it cannot play, so the bag gives way near the end */
        const ok = !!curItem && SPOT_ITEMS.test(curItem.slice(curItem.indexOf(':') + 1));
        if (t === tries - 1 || (ok && (!usedItems.has(curItem) || t >= tries - 4))){
          if (curItem) usedItems.add(curItem);
          return;
        }
        continue;
      }
      if (!curItem) return;                      // this game does not name its items
      if (step.want){
        // the shuffle bag is deliberately out of the way here: repeating the fact
        // inside one sitting is the entire point of a 集中練習 session
        if (curItem === step.want) return;
        if (t >= tries - 1 && (t >= FOCUS_MORE || performance.now() - began > FOCUS_MS)) return;
        continue;
      }
      if (t === tries - 1){
        // the bag is empty (every fact has come up already): start a fresh pass, though
        // not with the one just answered — the same screen again looks like no progress
        if (curItem === before && more-- > 0){ t--; continue; }
        if (usedItems.has(curItem)) usedItems.clear();
        usedItems.add(curItem);
        return;
      }
      if (usedItems.has(curItem)) continue;
      if (t >= PICKY || Store.factDue(curItem) >= DUE_ENOUGH){
        usedItems.add(curItem);
        return;
      }
    }
  }

  function nextQuestion(){
    disarmQuit();
    killTimers();
    finishing = false;
    wrongThisQ = 0;
    $$('.pip', pipsEl).forEach((p, i) => p.classList.toggle('now', i === idx));
    setMood('idle');
    const step = plan[idx];
    if (mode === 'check') titleEl.textContent = 'ボールを あけよう　' + step.game.name;
    else if (step.check) titleEl.textContent = 'たしかめ　' + step.game.name + '　' + step.level.t;
    else if (mode === 'one') titleEl.textContent = (oneTask && oneTask.title) || step.game.name;
    else if (mode !== 'level'){
      const modeName = mode === 'spot' ? 'まちがい さがし'
                     : mode === 'daily' ? 'きょうの れんしゅう'
                     : mode === 'focus' ? 'とっくん'
                     : mode === 'adventure' ? 'ちいさな ぼうけん'
                     : mode === 'first' ? 'はじめてコース' : 'はじめの ぼうけん';
      titleEl.textContent = modeName + '　' + step.game.name;
    } else if (curGame) titleEl.textContent = curGame.name + '　' + curGame.levels[curLevelIdx].t;
    demo = step.intro || null;
    touched = false;
    const world = WORLDS.find(w => w.id === step.game.world);
    node.dataset.world = step.game.world || '';
    node.style.setProperty('--wc', world ? world.color : 'var(--card-edge)');
    worldEl.textContent = WORLD_MARK[step.game.world] || '';
    showBall(step.check || null);
    dropNotes();
    drawQuestion(step);
    if (mode === 'one' && oneTask){
      const t = oneTask;
      if (t.onShow) t.onShow(node);
      /* Once the question has been read: the tool goes on the board (what is to be
         explained is how, so the thing to show it with is out already), and then
         the visit's own line. In that order, because each new line cuts off the
         one before it. */
      /* afterNarration, not afterSpeech + later: leaving while the question was
         still being read let these run on the home screen, in the new epoch */
      afterNarration(() => {
        if (locked) return;
        if (t.tool && coach && coach.tool && !hintShown) askForHelp();
        if (t.line) afterNarration(() => { if (!locked) Sound.say(t.line, { delay: 120 }); }, 60);
      }, 150);
    }
    // hand-built answer surfaces (plates, a queue of animals, the clock hand) never
    // call buildChoices, so start their clock here
    if (!askedAt) askedAt = performance.now();
    UI.fitPlayfield(fieldEl);     // size this question to the room it has
    refit();                      // and again next frame, once fonts/SVGs have settled
    if (demo) startIntro();
    if (isBack(step)){
      const now = step.again === 'now';
      titleEl.textContent = '🌱 ' + (now ? 'さっきの' : 'まえの') + ' もんだい　' + step.game.name;
      const pip = $$('.pip', pipsEl)[idx];
      if (pip) pip.classList.add('again');
      if (now) later(() => {
        if (locked) return;
        spokenAt = 0;
        const mine = epoch;
        Sound.say('さっきの問題に、戻ってきたよ。' + lastSpeech,
          { delay: 200, onend(){ if (mine === epoch) spokenAt = performance.now(); } });
      }, 40);
    }
    if (step.check && !announced.has(step.check)){
      announced.add(step.check);
      later(() => {
        if (locked) return;
        showFeedback('hint', 'ボールを あけに いこう！ まえの レベルを たしかめるよ');
        Sound.say('ボールを開けにいこう。前にクリアした、' + step.game.name + 'を、確かめよう。' + lastSpeech, { delay: 200 });
      }, 40);
    }
  }

  /** Dim one more wrong choice, so a repeated mistake is never met by a still screen. */
  function dimOne(){
    const live = hintBtns.filter(b => !b.classList.contains('dim'));
    if (live.length > 1) live[ri(0, live.length - 1)].classList.add('dim');
  }

  /** a game's own hint: if it fails, the question goes on without it */
  const runHint = fn => { try{ fn(); }catch(e){ console.error('hint failed', e); } };
  function runExtras(){
    if (extrasShown) return;
    extrasShown = true;
    hintExtras.forEach(runHint);
  }

  const val = v => typeof v === 'function' ? v() : v;
  const hasTool = () => !!(coach && coach.tool);

  /* ---------- the hand walks through the method ----------
     Taps on the board are held off while it moves (CSS on #play.walking): a
     demonstration a finger can interrupt halfway is a demonstration of nothing.
     The steps are question timers, so leaving the question ends the walk too. */
  function endWalk(){
    walkToken++;
    if (node) node.classList.remove('walking');
    if (typeof Coach !== 'undefined') Coach.hide();
  }
  /** false when the game has nothing to show */
  function runWalk(onDone, startMs){
    let steps = null;
    if (coach && coach.walk){ try{ steps = coach.walk(); }catch(e){ console.error('walk failed', e); } }
    if (!steps || !steps.length) return false;
    walked = true;
    endWalk();
    const mine = walkToken;
    node.classList.add('walking');
    let i = 0;
    const next = () => {
      if (mine !== walkToken) return;
      if (locked){ endWalk(); return; }
      if (i >= steps.length){ endWalk(); if (onDone) onDone(); return; }
      const s = steps[i++] || {};
      let at = null;
      try{ at = typeof s.at === 'function' ? s.at() : s.at; }catch(e){}
      if (at) Coach.point(at);
      if (s.act){ try{ s.act(); }catch(e){ console.error('walk step failed', e); } }
      if (s.say) Sound.say(s.say, { delay: 0 });
      afterNarration(next, s.ms || Math.max(700, 400 + String(s.say || '').length * 170), () => mine === walkToken);
    };
    afterNarration(next, startMs == null ? 500 : startMs, () => mine === walkToken);
    return true;
  }

  /** First rung: the game's tool, in words the child hears. */
  function hint(prefix){
    Mine.clear();                     // the tools work on the same board
    hintShown = true;
    helped = true;
    const c = coach || {};
    if (c.tool){ try{ c.tool(wrongThisQ); }catch(e){ console.error('hint failed', e); } }
    let text = null, say = null;
    try{ text = val(c.text); say = val(c.say); }catch(e){ console.error('hint text failed', e); }
    hintSpeech = say || (text ? text.replace(/\s+/g, '') + '。' : '');
    showFeedback('hint', text || 'ヒントを だすね');
    Sound.say((prefix || '') + (hintSpeech || 'ヒントを出すね。'), { delay: 260 });
    /* Only a question with nothing to hand over narrows its choices here. With a
       tool on the board, greying out what the child tried turned three choices into
       one — the question could be finished without using the hint at all. */
    if (!c.tool){
      hintBtns.forEach(b => { if (b.classList.contains('tried')) b.classList.add('dim'); });
      if (wrongThisQ >= 2) dimOne();
    } else {
      /* The pink rings did the same thing more quietly: with three choices and two
         of them ringed, the third could be pressed without counting. Once the tool
         is on the board, the board is where the answer is found. */
      hintBtns.forEach(b => b.classList.remove('tried'));
    }
  }

  /* When the hand has shown the way,「やりかたを みせるね」stayed on the strip as if
     something were still to come, and the hint the child could work from was gone.
     It goes back to the hint. */
  function hintAgain(walkedFor){
    if (locked || taught) return;
    /* the walk itself moved the question on (ぱっと みて: it pressed「みる」): the next
       part's hint has not been given yet, so it must not say it is showing anything */
    if (walkedFor && walkedFor !== coach && !hintShown){ clearFeedback(); return; }
    let text = null;
    try{ text = coach ? val(coach.text) : null; }catch(e){}
    if (text) showFeedback('hint', text);
    else clearFeedback();
  }

  /** Second rung: the hand shows the method, and only then do the choices narrow. */
  function strongHint(){
    offerTeach();
    const narrow = () => {
      runExtras();
      hintStrongFns.forEach(runHint);
      // leave exactly one wrong answer standing beside the right one
      for (let i = 0; i < 12 && hintBtns.filter(b => !b.classList.contains('dim')).length > 1; i++) dimOne();
    };
    showFeedback('hint', 'やりかたを みせるね');
    Sound.say('やり方を見せるね。よく見ててね。', { delay: 200 });
    if (!runWalk(() => { narrow(); hintAgain(); }, 1500)){
      narrow();
      showFeedback('hint', 'もう ちょっと ヒントを だすね');
      Sound.say('もう少し、ヒントを出すね。', { delay: 260 });
    }
  }

  /** The way out, offered before it is taken — where the answers are, at a size a
      five-year-old hits. It lived in the speech bubble at 40px, which on an iPad
      held upright was a hand's width above the keypad the child was pressing. */
  function offerTeach(){
    if ($('.teachbtn', choicesEl)) return;
    choicesEl.append(el('button.btn.teachbtn', {
      type: 'button', onclick(e){ e.stopPropagation(); teach(); }
    }, el('span.bi', { text: '👀', 'aria-hidden': 'true' }), el('span.bl', { text: 'こたえを みる' })));
  }

  /** Bottom rung. Press the right button if there is one — that runs the question's
      own reveal, so the answer lands inside the sentence the child was reading —
      otherwise let the game show it, and end the question either way. */
  /** Answer the question the way a child would: press its own right button (which
      runs its reveal), or let the game do its right action, and end it either way. */
  function pressAnswer(onDone){
    showFeedback('hint', 'こたえは これだよ');
    // A pictured answer has no spoken name in its emoji. The highlighted choice
    // supplies the reference; do not let TTS say an incomplete「答えは、だよ」.
    const spoken = spokenAnswerLabel(answerText);
    /* an answer that is a whole little story (「…もらった」) is read after「これだよ」 */
    const story = spoken != null && /た$/.test(spoken);
    Sound.say(story ? `答えは、これだよ。${spoken}。` : spoken != null ? `答えは、${spoken}だよ。` : 'こうすると、できるよ。', { delay: 150 });
    if (answerBtn && answerBtn.isConnected && !answerBtn.disabled){
      const button = answerBtn;
      button.classList.add('showme');
      afterNarration(() => {
        if (locked) return;
        if (button.isConnected && !button.disabled) button.click();
        if (onDone) afterNarration(onDone, 800);
      }, 900);
      return;
    }
    afterNarration(() => {
      if (locked) return;
      /* teach() put the choices out of use, and a question that shows its answer by pressing
         its own pressed nothing:「こたえは これだよ」over an empty board */
      if (showFn) $$('.choice', choicesEl).forEach(b => { b.disabled = false; });
      if (showFn){ try{ showFn(); }catch(e){ console.error('show failed', e); } }
      afterNarration(() => {
        if (!locked) onCorrect({ quiet: true, delay: 1400 });
        if (onDone) onDone();
      }, 1000);
    }, 0);
  }

  function startIntro(){
    if (demo === 'show'){
      demoRunning = true; demoWalked = new Set(); demoWaits = 0;
      node.classList.add('walking');
      showFeedback('hint', 'はじめて だね。やりかたを みせるね');
      const line = '初めてだね。見ててね。' + lastSpeech;
      Sound.say(line, { delay: 350 });
      afterNarration(demoStep, Math.min(6000, 900 + line.length * 150));
      return;
    }
    later(() => {                        // after togetherHint has had its turn
      if (locked || hintShown || demo !== 'together') return;
      showFeedback('hint', 'こんどは いっしょに やって みよう');
      Sound.say('今度は、一緒にやってみよう。' + lastSpeech, { delay: 200 });
    }, 60);
  }

  /* Walk whatever the question has to walk, phase by phase (count, then ask; the
     story, then the sum), and answer once there is an answer to give. A question
     with nothing to show hands itself back rather than holding the child up. */
  function demoStep(){
    if (!demoRunning || locked) return;
    node.classList.add('walking');
    if (coach && coach.walk && !demoWalked.has(coach)){
      demoWalked.add(coach);
      if (runWalk(() => { if (demoRunning){ node.classList.add('walking'); later(demoStep, 350); } }, 150)) return;
    }
    if ((answerBtn && answerBtn.isConnected && !answerBtn.disabled) || showFn){
      pressAnswer(() => {
        if (demoRunning && !locked) later(demoStep, 350);
      });                              // another blank waits for this one's reveal
      return;
    }
    if (++demoWaits > 14){
      demoRunning = false;
      endWalk();
      showFeedback('hint', 'こんどは じぶんで やって みよう');
      Sound.say('今度は、自分でやってみよう。', { delay: 150 });
      return;
    }
    later(demoStep, 500);
  }

  function togetherHint(){
    if (locked || hintShown || touched || demo !== 'together' || !coach || !coach.tool) return;
    hint('今度は、一緒にやってみよう。' + lastSpeech);
  }

  function askForHelp(){
    // the second half of a double tap: the next help would talk over the one just given
    if (locked || taught || demoRunning || node.classList.contains('walking') || UI.echo()) return;
    if (!coach || (!coach.tool && !coach.walk)){ if (lastSpeech) Sound.say(lastSpeech, { delay: 40 }); return; }
    helped = true;
    if (!hintShown && coach.tool){ hint(); return; }
    if (!walked && coach.walk){
      showFeedback('hint', 'やりかたを みせるね');
      Sound.say('やり方を見せるね。よく見ててね。', { delay: 200 });
      /* nothing for the hand to do here: the words that were helping come back, and are
         read again, rather than「みせるね」with nothing after it */
      const shownFor = coach;
      if (!runWalk(() => hintAgain(shownFor), 1300)){ hintAgain(); Sound.say(hintSpeech || lastSpeech, { delay: 40 }); }
      return;
    }
    Sound.say(hintSpeech || lastSpeech, { delay: 40 });
  }

  function teach(){
    if (locked || taught) return;
    taught = true; taughtQ = true;
    Mine.clear();
    // stop the child racking up misses on a board that is already being answered
    $$('.choice', choicesEl).forEach(b => { if (b !== answerBtn) b.disabled = true; });
    const tb = $('.teachbtn', choicesEl);
    if (tb) tb.remove();
    const press = pressAnswer;
    /* 「こたえを みる」 used to say the answer and press it: the child saw *that* it
       was 3, never *why*. If the hand has not been through the method yet, it goes
       through it first, and the answer lands at the end of it. */
    if (!walked){
      showFeedback('hint', 'いっしょに みて みよう');
      Sound.say('一緒に見てみよう。', { delay: 150 });
      if (runWalk(press, 1200)) return;
    }
    endWalk();
    press();
  }

  let missedEl = null, missedAt = 0, mineFn = null;
  function onWrong(target, given, own){
    // once the answer is being shown, taps on the old surface are not attempts
    if (locked || taught) return true;
    /* the second half of a double tap is the same answer, not another mistake: it
       skipped「もういちど」and turned a slip put right into one that needed help */
    const now = performance.now(), ev = window.event;
    if (target && target === missedEl && now - missedAt < 400 && ev && ev.isTrusted) return true;
    missedEl = target || null; missedAt = now;
    if (!own) Mine.clear();           // the answer before this one
    /* an answer means the child is still playing: stand the ← down, or its timer
       clears the bubble 2.6 s later and takes this mistake's hint with it */
    disarmQuit();
    markResponse();
    wrongThisQ++;
    mistakes++;
    if (wrongThisQ === 1 && choicesEl.classList.contains('pad')
        && Math.abs(Number(given) - Number(curAnswer)) === 1) slipAt = performance.now();
    /* The first mistake is the diagnostic one — later ones are increasingly guided,
       so they say less about what the child was thinking. */
    if (!missType){
      missType = (typeof given === 'string' && MISS_KINDS[given])
        ? given
        : classifyMiss(curItem, curAnswer, given);
    }
    Sound.sfx.wrong();
    setMood('soft');
    // a companion that knows the child leans in at a slip (see .care; ♥2 and up)
    if (buddyEl && !buddyEl.hidden){
      buddyEl.classList.remove('care', 'hop'); void buddyEl.offsetWidth; buddyEl.classList.add('care');
    }
    if (target && target.classList){
      target.classList.add('wrong');
      later(() => target.classList.remove('wrong'), 460);
    }

    if (wrongThisQ === hintAfter && !hintShown){ hint(); return true; }
    if (wrongThisQ >= hintAfter + TEACH_AFTER){ teach(); return true; }
    if (wrongThisQ === hintAfter + STRONG_AFTER){ strongHint(); return true; }
    if (wrongThisQ > hintAfter){
      /* between the rungs: still say something new. With a tool on the board the
         something is「use it」, said again; without one, one more choice goes grey. */
      if (hasTool()){
        showFeedback('hint', 'まだ ちがうね。ヒントを つかって みよう');
        Sound.say('まだ違うね。' + (hintSpeech || 'よく見てみよう。'), { delay: 260 });
      } else {
        dimOne();
        showFeedback('hint', 'まだ ちがうね。よく みて みよう');
      }
      if (wrongThisQ > hintAfter + STRONG_AFTER) offerTeach();
      return true;
    }
    /* Before the hint: name the mistake if we can read it. 「1つ多く数えた」 and
       「見えている方を言った」 need different words, and the generic line said neither. */
    if (own){ showFeedback('oops', own.text); Sound.say(own.say, { delay: 280 }); return; }
    /* and show it: their own answer, on the board (08-mine.js) */
    let amount = false;
    const pointable = hasCountables();   // before the picture brings its own things to count
    if (mineFn && given != null && !hintShown && !demoRunning){
      try{ amount = mineFn(given) === true; }catch(e){ console.error('own answer failed', e); Mine.clear(); }
    }
    const off = Number(given) - Number(curAnswer);
    if (amount && Math.abs(off) <= 2 && (!missType || missType === 'far' || (!pointable && /^(up|down)$/.test(missType)))){
      /* one out, with things on the board:「ゆびで さしながら」says how, so that stays */
      showFeedback('oops', off > 0 ? 'ちょっと おおいみたい' : 'ちょっと たりないみたい');
      Sound.say(off > 0 ? 'ちょっと多いみたい。' : 'ちょっと足りないみたい。', { delay: 260 });
      return;
    }
    const line = missChild(missType, pointable);
    showFeedback('oops', line || 'もういちど やってみよう');
    Sound.say(line ? line.replace(/\s+/g, '') : '惜しいね。もう一度やってみよう。', { delay: 260 });
  }

  function onCorrect(o){
    if (locked) return;
    locked = true;
    if (curItem) answered.add(curItem);
    Mine.clear();
    disarmQuit();
    markResponse();
    clearFeedback();
    const scaffold = plan[idx].intro || null;
    const clean = wrongThisQ === 0 && !helped && !scaffold;
    if (!scaffold) sessionOutcomes.push({
      gameId: plan[idx].game.id, levelIndex: plan[idx].levelIndex, clean
    });
    // a check question in a level session belongs to the other level, not this one's stars
    const graded = !scaffold && !(mode === 'level' && plan[idx].check);
    let met = null;
    if (clean && graded){ firstTryRight++; met = stepTrail(); }
    let opened = false;
    if (plan[idx].check){
      const t = checkTally[plan[idx].check] || (checkTally[plan[idx].check] = { n: 0, right: 0 });
      t.n++;
      if (clean){ t.right++; opened = hitBall(plan[idx].check, t.right); }
    }
    past.push(graded && curItem ? { key: curItem.slice(curItem.indexOf(':') + 1), how: curKin ? curKin.how : null } : null);
    const g = plan[idx].game;
    const readOff = clean && !!(curKin && curKin.seen);   // right, but it was there to be read
    const timed = g.fluent && clean && !readOff ? respondedMs : null;
    if (graded && timed != null && timed <= FLUENT_FAST_MS) swiftCount++;
    if (slipAt && wrongThisQ === 1 && performance.now() - slipAt < PAD_SLIP_MS
        && (missType === 'up' || missType === 'down')) missType = null;
    if (scaffold === 'together' && !taughtQ && (mode === 'level' || mode === 'adventure' || mode === 'first'))
      Store.markIntroduced(g.id, plan[idx].levelIndex);
    /* かずぴょん's questions are a visit: what the child judged is not written into
       the record their own answers are graded on */
    const visit = mode === 'spot' || mode === 'one';
    if (mode === 'one') oneClean = clean;
    if (visit && spot && spot.stage !== 'off' && !spot.right){
      spotSlips++;
      if (spot.caught) spotFound++;
    }
    if (mode !== 'diagnostic' && !visit){
      const kind = scaffold === 'show' || taughtQ ? 'viewed' : scaffold === 'together' ? 'together'
        : helped ? 'supported' : wrongThisQ ? 'revised' : 'independent';
      Store.recordMilestone(g.id, plan[idx].levelIndex, kind, curLabel);
      if (!visitMilestone || Store.milestoneRank(kind) >= Store.milestoneRank(visitMilestone.kind))
        visitMilestone = { gameId: g.id, levelIndex: plan[idx].levelIndex, kind, label: curLabel || '' };
    }
    if (mode !== 'diagnostic' && !scaffold && !visit){
      Store.noteOutcome(g.id, plan[idx].levelIndex, clean);
      if (curItem && !readOff){
        /* 'taught' outranks the reading of the first mistake: what matters about
           this question is that the child did not get there on their own. */
        Store.noteFact(curItem, clean, curLabel, g.id + ':' + plan[idx].levelIndex, timed,
                       taughtQ ? 'taught' : missType);
        if (!clean && !shaky.some(x => x.key === curItem)){
          shaky.push({ key: curItem, label: curLabel || plan[idx].game.name, taught: taughtQ });
        }
      }
    }
    streak = clean ? streak + 1 : 0;
    Sound.sfx.correct(streak);
    setMood('happy');
    const pip = $$('.pip', pipsEl)[idx];
    if (pip){ pip.classList.remove('now'); pip.classList.add(scaffold ? 'introdone' : clean ? 'done' : 'miss'); }
    const back = clean && isBack(plan[idx]);
    if (back) backDone(pip);
    else if (mode === 'daily' && !clean && curItem && !plan[idx].check) comeBack(pip);
    /* the things on the board are glad too — after the answer, never while the
       child is still thinking */
    fieldEl.classList.add('cheer');
    if (buddyEl && !buddyEl.hidden) Buddy.hop(buddyEl);
    if (trail && trail.buddy && clean && graded) Buddy.hop(trail.buddy);
    /* a question finished beside the companion is a step closer to it — any
       question, however it went: the hearts are time together, not a second mark */
    const closer = scaffold !== 'show' && stepBond();
    if (!o.quiet && scaffold !== 'show'){
      UI.bigMark('◯');
      if (streak >= 2) UI.streakMark(streak);
      const praise = wrongThisQ === 0
        ? pick(['やったね！', '正解！', 'すごい！', '上手だね！', 'ばっちり！', 'その調子！',
                'いいね！', 'さすが！', 'お見事！', 'ぴったり！'])
        : pick(['できたね！', 'よく頑張ったね！', 'その通り！']);
      /* in かずぴょん's own words when the child put it right, or agreed with reason */
      const thanks = visit && spot && spot.line;
      if (thanks){ showFeedback('thanks', thanks[0]); Sound.say(thanks[1], { delay: 320 }); }
      else if (closer && !met && !opened){
        /* a heart filled: said in the praise's place, and held like it */
        const line = Buddy.grewLine(buddyEl.dataset.name || '', bondGrew);
        showFeedback('thanks', line[0]);
        Sound.say(line[1], { delay: 320 });
        later(() => Sound.sfx.star(1), 200);
      }
      else if (back){ showFeedback('back', 'もういちど できたね！'); Sound.say('もう一度、できたね！', { delay: 320 }); }
      else if (!met && !opened) Sound.say(STREAK_LINES[streak] || praise, { delay: 320 });
    }
    /* the step that reaches the Pokémon is the peak of the run, and it happens
       here, on the question that earned it — not eight questions later */
    if (met){
      /* said in the praise's place and held like it: the next question waits for
         this line exactly as it waits for「やったね！」 */
      Sound.say((met.dataset.name || '') + 'に、会えたね！', { delay: 320 });
      later(() => meetPokemon(met), 420);
    }
    /* the ball opens here, on the answer that settled it: two right is the check
       passed, so the third question has nothing left to decide and is not asked */
    if (opened){
      Sound.say((ballEl.dataset.name || '') + 'が、ボールから出てきたよ！', { delay: 320 });
      later(openBall, 420);
      if (mode === 'check') plan = plan.slice(0, idx + 1);
      else {
        /* Inside a level or きょうの れんしゅう the same holds: the check's own rule is
           met, so the sticker is confirmed here, where the child saw the ball open
           (leaving before the end must not put the Pokémon back), and what is left
           of this check is not asked. */
        const k = plan[idx].check;
        if (Store.confirmSticker(k)) confirmedNow.push(k);
        for (let i = plan.length - 1; i > idx; i--){
          if (plan[i].check !== k) continue;
          plan.splice(i, 1);
          const spare = $$('.pip', pipsEl)[i];
          if (spare) spare.remove();
        }
      }
    }
    const burst = o.quiet || scaffold === 'show' ? 0 : streak >= 8 ? 60 : streak >= 5 ? 36 : streak >= 3 ? 18 : 0;
    if (!met && !opened && (burst || (idx + 1) % 4 === 0)) UI.confetti(Math.max(burst, (idx + 1) % 4 === 0 ? 22 : 0));
    /* the last answer is in: leaving during the praise still keeps the run */
    finishing = idx + 1 >= plan.length;
    afterNarration(() => {
      idx++;
      if (idx < plan.length){ nextQuestion(); return; }
      const away = document.hidden;
      finish();
      if (away) whenShown(() => { if (UI.currentName() === 'result') Result.sayAgain(); });
    }, Math.max(o.delay || 950, met || opened ? 2500 : closer ? 1500 : 0), null, finishing);
  }

  /** 3 = every question right first time, 0 = under half. Levels vary in length,
      so grade the share, not the count. */
  function starsFor(right, total){
    if (!total) return 0;
    const r = right / total;
    return r >= 1 ? 3 : r >= 0.75 ? 2 : r >= 0.5 ? 1 : 0;
  }

  function finish(){
    killTimers();
    if (mode === 'one'){
      const t = oneTask || {};
      oneTask = null;
      dropNotes();
      if (t.onDone) t.onDone({ clean: oneClean });
      else { returnHome(); }
      return;
    }
    if (mode === 'first'){
      Store.countToday(plan.length);
      FirstSteps.finish(firstTarget.game, firstTarget.levelIndex, firstPhase, visitMilestone);
      return;
    }
    if (mode === 'spot'){
      /* the questions took the child's time, so today's count and the island's berry
         know about them; nothing else does — no stars, no sticker, no unlock, no record */
      Store.countToday(plan.length);
      const got = Store.earnBerry();
      Store.earnSugoroku();
      Sound.sfx.finish(); UI.confetti(60);
      Result.show({ stars: 0, right: 0, total: plan.length, mode, game: null, levelIndex: 0,
                    stickers: [], confirmed: [], shaky: [], focusKeys: [],
                    spotFound, spotSlips, berry: got, berryFirst: got && Store.berriesToday() === 1,
                    bond: bondNews() });
      return;
    }
    // the lesson questions are not graded, and neither are another level's checks
    const total = plan.filter(p => !p.intro && !(mode === 'level' && p.check)).length;
    /* Stars used to be `mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1` — one star was
       guaranteed for finishing, so the unlock gate really only asked whether the
       child had sat through the level. Grade the questions answered right first
       time instead, and let a session score nothing. */
    const stars = mode === 'diagnostic' ? 3 : starsFor(firstTryRight, total);
    /* ★★★ says every answer was right first time. This says they arrived — which is
       the thing these levels are actually for, and the thing three stars could not
       distinguish from nine seconds of counting. Only on the games where speed is
       the stated goal, and never on きょうの れんしゅう, which mixes them all. */
    const swift = stars === 3 && total > 0 && mode !== 'daily' && mode !== 'check'
                  && plan.every(p => p.check || p.game.fluent) && swiftCount / total >= 0.75;
    // a session that did not pass should not get a party; it gets an invitation
    if (mode === 'check'){ if (!ballOpened) Sound.sfx.place(); }
    else if (stars >= 1){ Sound.sfx.finish(); UI.confetti(60); }
    else Sound.sfx.place();
    /* A first clear with every answer right first time earns both stickers — the
       clear and the gold — exactly as the book promises. Handing out only the
       plain one while the screen said「きんの シール」left the gold slot empty. */
    const newStickers = [];
    /* The last sticker on the shelf is the moment the 小1 classroom opens, and the
       child has to be told so on the screen they are already looking at. Read the
       gate before the sticker is handed out, so「もう開いていた」and「いま開いた」
       stay distinguishable. */
    const wasOpen = Progress.g1Open(), lapWasOpen = !!Store.data.roundTwoReached;
    const confirmed = confirmedNow.slice(), waiting = [];
    Object.keys(checkTally).forEach(k => {
      if (confirmedNow.indexOf(k) >= 0) return;          // its ball opened on the question
      const t = checkTally[k];
      /* a ball visit stops at the second right answer: two of three is already met */
      if (t.n < CHECK_N && !(mode === 'check' && t.right >= CHECK_PASS)) return;
      if (t.right >= CHECK_PASS){ if (Store.confirmSticker(k)) confirmed.push(k); }
      else { Store.failCheck(k); waiting.push(k); }
    });
    if (mode === 'level'){
      const key = curGame.id + ':' + curLevelIdx;
      Store.recordLevel(curGame.id, curLevelIdx, stars, firstTryRight, total);
      if (swift) Store.recordSwift(curGame.id, curLevelIdx);
      /* A sticker means "cleared", so it waits for a pass — and below ★★★ it waits
         for another day too. Eight right first time is not something guessing
         reaches, so ★★★ is confirmed on the spot; so is a pass on a later day. */
      if (stars >= 1){
        if (!Store.hasSticker(key)){
          if (stars === 3) Store.addSticker(key); else Store.addPending(key);
          newStickers.push({ key, emoji: stickerFor(key), gold: false, pending: stars < 3 });
        } else if (Store.isPending(key) && (stars === 3 || Store.pendingFrom(key) < Store.dayNumber())){
          if (Store.confirmSticker(key)) confirmed.push(key);
        }
      }
      if (stars === 3 && Store.addSticker(key + ':g')){
        newStickers.push({ key: key + ':g', emoji: stickerFor(key + ':g'), gold: true });
      }
    } else if (mode === 'adventure'){
      /* This sticker is a completion memento, not a mastery badge.  It is one per
         calendar day so a child can finish feeling successful without being led
         into a reward loop of identical short sessions. */
      const key = 'adventure:' + Store.todayKey();
      if (Store.addSticker(key)) newStickers.push({ key, emoji: stickerFor(key), adventure: true });
      Store.countToday(total);                 // no marks are kept, but the questions were answered
    } else if (mode === 'diagnostic'){
      const recommended = Diagnostic.recommendFrom(sessionOutcomes);
      Store.recordDiagnostic(sessionOutcomes, recommended);
    } else if (mode === 'check'){
      /* the Pokémon that came out is the reward; a visit earns no sticker of its own.
         Its questions were answered today, though: a day of only this was a day not played */
      Store.countToday(total);
    } else {
      if (mode === 'daily'){
        Store.recordPractice(firstTryRight, total);
        Store.completePracticeToday();
      } else Store.recordFocus(firstTryRight, total);
      // one sticker per calendar day, per set
      const key = (mode === 'daily' ? 'daily:' : 'focus:') + Store.todayKey();
      if (Store.addSticker(key)) newStickers.push({ key, emoji: stickerFor(key), gold: stars === 3 });
    }
    /* The two lesson questions and another level's three checks are not graded, but
       they were answered: leaving them out of today's count let a first-time level with
       a check run to 13 questions while「きょうは ここまで」still counted 8. */
    if (mode !== 'diagnostic') Store.countToday(plan.length - total);
    /* A berry for the island for every sitting that reached its end — whatever the
       score, a few a day. It is for having done the questions, not for the result. */
    const berry = mode !== 'diagnostic' && Store.earnBerry();
    if (mode !== 'diagnostic') Store.earnSugoroku();          // a lesson done: one more game of すごろく
    const justOpenedG1 = !wasOpen && Progress.g1Open();
    if (justOpenedG1){
      Sound.sfx.unlockSfx();
      UI.confetti(90);
    }
    const gameCounts = {};
    plan.forEach(x => { gameCounts[x.game.id] = (gameCounts[x.game.id] || 0) + 1; });
    const primaryGameId = mode === 'level' && curGame ? curGame.id
      : Object.keys(gameCounts).sort((a, b) => gameCounts[b] - gameCounts[a])[0] || null;
    Result.show({ stars, right: firstTryRight, total, mode, game: curGame, levelIndex: curLevelIdx,
                  stickers: newStickers, confirmed: confirmed.map(k => ({ key: k, emoji: stickerFor(k) })),
                  /* the ball this sitting set out to open, and that stayed shut */
                  waiting: mode === 'check' ? [] : waiting.filter(k => confirmed.indexOf(k) < 0).map(stickerFor), lapWasOpen,
                  shaky: mode === 'diagnostic' ? [] : shaky.slice(0, 3), grown: grown.slice(0, 3),
                  focusKeys: focusKeys.slice(), swift, unlockedG1: justOpenedG1,
                  recommended: mode === 'diagnostic' ? Diagnostic.recommendFrom(sessionOutcomes) : null,
                  lastGameId: primaryGameId, rewardTarget, adventureTarget, milestone: visitMilestone,
                  berry, berryFirst: berry && Store.berriesToday() === 1,
                  ballName: mode === 'check' && ballEl ? ballEl.dataset.name || '' : '',
                  bond: bondNews() });
  }

  return {
    startLevel, startDaily, startFocus, startAdventure, startFirst, startDiagnostic, startCheck, dueChecks,
    startSpot, canSpot, startOne, build,
    _test: {
      /** what かずぴょん said on this question, and where the judging has got to */
      get spot(){ return spot && spot.stage !== 'off'
        ? { k: spot.k, right: spot.right, stage: spot.stage, caught: spot.caught } : null; },
      get planSpot(){ return plan.map(p => p.spot || null); },
      get answer(){ return curAnswer; },
      flushTimers,
      get idx(){ return idx; },
      get planLength(){ return plan.length; },
      get planGames(){ return plan.map(p => p.game.id + ':' + p.levelIndex); },
      get item(){ return curItem; },
      /** Test seam: finish the current question without using its own input.
          Lets the suite measure what the engine *draws* for levels it cannot
          drive by clicking (tracing, dragging, turning the clock hand). */
      forceCorrect(){ onCorrect({ quiet: true, delay: 0 }); },
      get shaky(){ return shaky.slice(); },
      get grown(){ return grown.slice(); },
      get locked(){ return locked; },
      get mistakes(){ return mistakes; },
      get pending(){ return timers.size; },
      get mode(){ return mode; },
      get responseMs(){ return respondedMs; },
      get missType(){ return missType; },
      get taught(){ return taught; },
      get taughtQ(){ return taughtQ; },
      get wrongThisQ(){ return wrongThisQ; },
      get planItems(){ return plan.map(p => p.want || null); },
      get planAgain(){ return plan.map(p => p.again || null); },
      /** the first-meeting questions are on by default; most of the suite tests the rest */
      intro(on){ introOn = !!on; },
      get introStep(){ return plan[idx] ? plan[idx].intro || null : null; },
      get planIntro(){ return plan.map(p => p.intro || null); },
      get planChecks(){ return plan.map(p => p.check || null); },
      get helped(){ return helped; },
      get trail(){ return trail ? { n: trail.n, need: trail.need, at: trail.at } : null; },
      get ball(){ return ballKey; },
      get buddy(){ return buddyEl && !buddyEl.hidden ? buddyEl.dataset.name || '' : null; },
      get streak(){ return streak; },
      get bond(){ return { key: bondKey, grew: bondGrew, hearts: bondEl ? Number(bondEl.dataset.hearts || 0) : 0 }; }
    }
  };
})();
