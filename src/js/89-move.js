/* ===========================================================
   89 — からだで かぞえよう (counting with the whole body)
   =========================================================== */
'use strict';

/* Everything else in the app is done sitting down, with a finger. Here かずぴょん
   plays a drum and the child moves once on every beat — a jump, a step on the
   spot, or a clap — counting out loud, and then says on the keypad how many there
   were. The movement is the number: 3 beats of ドン and then 2 of カン is three
   jumps and two more; ten, and back one step a beat, is counting down.

   In a four-week trial with 120 four-to-five-year-olds, numeracy built on
   movements that were part of the task beat the same lessons with unrelated
   exercise, with watching, or sitting; the children who moved also enjoyed the
   lessons more (Mavilidi et al., 2018). Movement added to a story without being
   the mathematics did not help (Mavilidi et al., 2023) — so here the count of the
   movements is always the answer.

   The app cannot see the child move and does not pretend to: what it checks is
   the number. When it is wrong the beats are played again with a dot for each one,
   and the dots can be counted with a finger; after three tries the right key is
   pointed at (pressing it is the child's). No stars, stickers, facts or today's
   count: a berry at the end (within the daily limit), and a little friendship for
   each question when the companion came along. */
const Move = (() => {
  const N = 5;
  const WAYS = {
    jump: { icon: '🦘', name: 'ジャンプ', verb: 'とぼう', sayVerb: '跳ぼう', did: 'とんだ', sayDid: '跳んだ', ms: 950 },
    step: { icon: '🦶', name: 'あしぶみ', verb: 'あしぶみ しよう', sayVerb: '足踏みしよう', did: 'ふんだ', sayDid: '踏んだ', ms: 780 },
    clap: { icon: '👏', name: 'てびょうし', verb: 'てを たたこう', sayVerb: '手を叩こう', did: 'たたいた', sayDid: '叩いた', ms: 680 }
  };
  const ORDER = ['jump', 'step', 'clap'];
  let way = 'jump';

  const r = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const met = id => Games.byId[id] && [0, 1, 2].some(l => Store.introduced(id, l) || Store.stars(id, l) > 0);
  /** the kinds this child has met the mathematics of; counting is always there */
  function kinds(){
    const out = ['count'];
    if (met('add')) out.push('join');
    if (met('seq') || met('sub')) out.push('back');
    if (met('ten')) out.push('ten');
    return out;
  }
  /** shown once the child has counted in the app */
  function ready(){ return met('count') || Store.totalStars() > 0; }

  /* ---------------- questions ----------------
     Each one says what to do, the beats to play (1 = ドン, 2 = カン), and the
     answer. `big` lets the first question of a sitting stay small. */
  const MAKE = {
    count(big){
      const n = big ? r(3, 7) : r(2, 5);
      return { kind: 'count', beats: Array(n).fill(1), ans: n,
        before: ['ドンの かずだけ ' + WAYS[way].verb, 'ドンの数だけ、' + WAYS[way].sayVerb + '。かぞえながらね。'],
        ask: ['なんかい ' + WAYS[way].did + '？', '何回、' + WAYS[way].sayDid + '？'] };
    },
    join(){
      let a = r(1, 4), b = r(1, 3);
      while (a + b > 7) b--;
      return { kind: 'join', beats: Array(a).fill(1).concat(Array(b).fill(2)), ans: a + b, a, b,
        before: ['ドンと カン、ぜんぶで いくつかな', 'ドンのあとに、カンも鳴るよ。全部で、いくつかな。'],
        ask: ['ぜんぶで なんかい ' + WAYS[way].did + '？', '全部で、何回、' + WAYS[way].sayDid + '？'] };
    },
    back(){
      const k = r(1, 4);
      return { kind: 'back', beats: Array(k).fill(1), ans: 10 - k, k,
        before: ['いまは 10。ドンの たびに ひとつ もどるよ', '今は、十。ドンのたびに、きゅう、はち、と、一つずつ戻って数えよう。'],
        ask: ['いま いくつ？', '今、いくつ？'] };
    },
    ten(){
      const a = r(5, 8);
      return { kind: 'ten', beats: Array(a).fill(1), ans: 10 - a, a,
        before: ['ドンの かずを おぼえてね', 'ドンの数を、覚えてね。' + WAYS[way].sayVerb + '。'],
        ask: ['10に するには あと なんかい？', '十にするには、あと、何回？'] };
    }
  };
  function plan(){
    const ks = kinds();
    const out = ['count'];
    // the other kinds this child has met, in turn, so a sitting is not five of one
    const rest = ks.filter(k => k !== 'count');
    for (let i = 1; i < N; i++) out.push(rest.length ? rest[(i - 1) % rest.length] : 'count');
    // and not a number already asked for in the same way
    const seen = new Set();
    return out.map((k, i) => {
      let q;
      for (let n = 0; n < 60; n++){
        q = k === 'count' ? MAKE.count(i > 0) : MAKE[k]();
        if (!seen.has(k + q.ans)) break;
      }
      seen.add(k + q.ans);
      return q;
    });
  }

  /* ---------------- screen ---------------- */
  let node, setupEl, playEl, endEl, pipsEl, promptEl, stageEl, dotsEl, controlsEl, padEl, kazuEl, drumEl, buddyEl, backGuard;
  let run = null, timers = [], instant = false;
  /* each playing of the beats has a number: a wait left over from a sitting that
     was left (or a replay pressed again) cannot start a second drum over this one */
  let playToken = 0;
  function later(fn, ms){
    if (instant){ if (UI.currentName() === 'move') fn(); return; }
    const id = setTimeout(() => { timers = timers.filter(x => x !== id); whenShown(() => { if (UI.currentName() === 'move') fn(); }); }, ms);
    timers.push(id);
  }
  function stop(){ timers.forEach(clearTimeout); timers = []; playToken++; }

  function homeCard(){
    if (!ready()) return null;
    return el('button.home-quest.adventure-card.move-card', { type: 'button',
      'aria-label': 'からだで かぞえよう',
      onclick(){ Sound.sfx.tap(); open(); } },
      el('span.icon', { text: '🦘', 'aria-hidden': 'true' }),
      el('span.copy', null, el('b', { text: 'からだで かぞえよう' }),
        el('small', { text: 'たいこに あわせて ジャンプ・あしぶみ・てびょうし' })),
      el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
  }

  function build(){
    if (node) return node;
    setupEl = el('div.mv-setup');
    pipsEl = el('div.pips.ss-pips');
    promptEl = el('div.mv-prompt', { role: 'status', 'aria-live': 'polite' });
    kazuEl = el('span.mv-kazu', null, mascotSVG('happy'));
    drumEl = el('span.mv-drum', { 'aria-hidden': 'true' }, '🥁');
    buddyEl = el('span.mv-buddy');
    dotsEl = el('div.mv-dots');
    stageEl = el('div.mv-stage', null, el('div.mv-band', null, kazuEl, drumEl, buddyEl), dotsEl);
    padEl = el('div.tc-pad.mv-pad');
    controlsEl = el('div.mv-controls');
    playEl = el('div.mv-play', { hidden: true }, promptEl, stageEl, controlsEl, padEl);
    endEl = el('div.ss-end.mv-end', { hidden: true });
    /* ← in the middle of the questions asks first, as the lessons do */
    const backBtn = el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
      onclick(e){ Sound.sfx.tap(); if (backGuard.press(e, !!run && run.phase !== 'done' && !playEl.hidden)) leave(); } }, '←');
    backGuard = UI.backAsk(backBtn);
    node = el('div#move', null,
      el('div.topbar', null,
        backBtn,
        el('h2', { text: 'からだで かぞえよう' }), pipsEl,
        speakBtn(() => run && run.q ? (run.phase === 'answer' ? run.q.ask[1] : run.q.before[1])
          : 'たいこに合わせて、体を動かして数えよう。どうやって動く？')),
      setupEl, playEl, endEl);
    return UI.register('move', node);
  }
  function leave(){ stop(); run = null; returnHome(); }

  function open(){
    build(); stop(); run = null;
    renderSetup();
    UI.show('move');
    Sound.say('たいこに合わせて、体を動かして数えよう。どうやって動く？', { delay: 160 });
  }
  function renderSetup(){
    clear(setupEl); clear(pipsEl);
    setupEl.hidden = false; playEl.hidden = true; endEl.hidden = true;
    setupEl.append(
      el('div.tc-question', { text: 'どうやって うごく？' }),
      el('div.tc-options', null, ...ORDER.map(id => {
        const w = WAYS[id], sel = id === way;
        return el('button.btn.tc-option.mv-way' + (sel ? '.selected' : ''), { type: 'button',
          'aria-pressed': String(sel), dataset: { way: id },
          onclick(){ Sound.sfx.tap(); way = id; renderSetup(); Sound.say(w.name + '！', { delay: 40 }); } },
          el('span.tc-emoji', { text: w.icon }), el('span', { text: w.name }));
      })),
      el('div.tc-adult', { text: 'おうちのかたへ：まわりに ものが ない ところで。よるや マンションでは あしぶみ・てびょうしが おすすめです。' }),
      el('button.btn.btn-accent.tc-go.mv-go', { type: 'button', onclick(){ Sound.sfx.tap(); start(); } }, 'はじめる ▶'));
  }

  function start(){
    stop();
    run = { qs: plan(), i: 0, q: null, wrong: 0, phase: 'ready', played: 0, bond: Store.buddy() || '' };
    setupEl.hidden = true; endEl.hidden = true; playEl.hidden = false;
    clear(pipsEl);
    for (let i = 0; i < N; i++) pipsEl.append(el('div.pip'));
    clear(buddyEl);
    const b = Buddy.node('mv-buddy-img');
    if (b) buddyEl.append(b);
    UI.show('move');
    ask();
  }

  function ask(){
    run.q = run.qs[run.i];
    run.wrong = 0; run.phase = 'ready'; run.played = 0;
    $$('.pip', pipsEl).forEach((p, i) => { p.classList.toggle('now', i === run.i); p.classList.toggle('done', i < run.i); });
    clear(dotsEl); clear(padEl); clear(controlsEl);
    drawStart();
    promptEl.textContent = run.q.before[0];
    controlsEl.append(el('button.btn.btn-accent.mv-start', { type: 'button',
      onclick(){ Sound.sfx.tap(); play(false); } }, '🥁 よーい スタート'));
    Sound.say(run.q.before[1] + 'よーい、スタートを押してね。', { delay: 160 });
  }
  /** what is on the board before a beat: the 10 that counting down starts from */
  function drawStart(){
    clear(dotsEl);
    if (run.q.kind === 'back') dotsEl.append(stripOf());
  }
  function stripOf(){
    const s = el('div.mv-strip');
    for (let v = 10; v >= 0; v--) s.append(el('button.mv-num' + (v === 10 ? '.here' : ''), { type: 'button',
      dataset: { v: String(v) }, text: String(v),
      onclick(e){ const n = e.currentTarget; if (run && run.phase === 'answer' && v < 10){ n.classList.toggle('marked'); Sound.sfx.count(10 - v); } } }));
    return s;
  }

  /* ---------------- the beats ---------------- */
  /** play this question's beats; `dots` puts a dot down for each, to count afterwards */
  function play(dots){
    if (!run || run.phase === 'beating') return;
    run.phase = 'beating';
    run.played++;
    const token = ++playToken, mine = run;
    clear(padEl); clear(controlsEl);
    if (dots){ clear(dotsEl); if (run.q.kind === 'back') dotsEl.append(stripOf()); }
    const row = el('div.mv-row');
    if (dots) dotsEl.append(run.q.kind === 'ten' ? frameOf(0) : row);
    promptEl.textContent = dots ? 'てんを みながら もういちど' : 'せーの！';
    const beats = run.q.beats;
    const go = i => {
      if (token !== playToken || run !== mine || run.phase !== 'beating') return;
      if (i >= beats.length){ later(answerTurn, 500); return; }
      const two = beats[i] === 2;
      if (two) Sound.sfx.block(); else Sound.sfx.drum();
      bounce(two);
      if (dots){
        if (run.q.kind === 'ten') fillFrame(i + 1);
        else row.append(dotOf(two));
      }
      // a breath between ドン and カン, so the two groups are heard as two
      const gap = WAYS[way].ms + (two !== (beats[i + 1] === 2) && i + 1 < beats.length ? 650 : 0);
      later(() => go(i + 1), gap);
    };
    Sound.say(dots ? 'もう一度。点を見ながら、数えよう。せーの。' : 'せーの。', { delay: 60 });
    if (instant) go(0);
    else Sound.afterSpeech(() => later(() => go(0), 350));
  }
  function bounce(two){
    [kazuEl, drumEl].forEach(n => { n.classList.remove('mv-hit'); void n.offsetWidth; n.classList.add('mv-hit'); });
    drumEl.textContent = two ? '🪘' : '🥁';
    const img = $('img', buddyEl);
    if (img) Buddy.hop(img);
  }
  const dotOf = two => el('span.mv-dot' + (two ? '.two' : ''));
  function frameOf(filled){
    const f = el('div.ss-frame.mv-frame');
    for (let i = 0; i < 10; i++) f.append(el('span.ss-cell' + (i < filled ? '.full' : '.empty'), null,
      i < filled ? el('span.mv-dot') : null));
    return f;
  }
  function fillFrame(n){
    const cells = $$('.ss-cell', dotsEl);
    const c = cells[n - 1];
    if (c && !c.firstChild){ c.classList.remove('empty'); c.classList.add('full'); c.append(el('span.mv-dot')); }
  }

  /* ---------------- answering ---------------- */
  function answerTurn(){
    if (!run) return;
    run.phase = 'answer';
    promptEl.textContent = run.q.ask[0];
    clear(controlsEl);
    controlsEl.append(el('button.btn.mv-again', { type: 'button',
      onclick(){ Sound.sfx.tap(); play(run.wrong > 0); } }, '🔁 もういちど きく'));
    clear(padEl);
    for (let v = 0; v <= 10; v++) padEl.append(el('button.btn.tc-key.mv-key', { type: 'button',
      dataset: { v: String(v) }, text: String(v),
      onclick(e){ pick(v, e.currentTarget); } }));
    if (run.wrong >= 1) makeCountable();
    if (run.wrong >= 3) pointAt();
    Sound.say(run.q.ask[1], { delay: 80 });
  }
  function pick(v, btn){
    if (!run || run.phase !== 'answer') return;
    if (v === run.q.ans) return right(btn);
    miss(btn);
  }
  function right(btn){
    const q = run.q;
    run.phase = 'done';
    Sound.sfx.correct();
    if (btn) btn.classList.add('correct');
    $$('.mv-key', padEl).forEach(b => { b.disabled = true; });
    UI.bigMark('◯');
    if (run.bond){ const after = Buddy.addBond(run.bond, 1); if (after.grew) Buddy.floatHeart($('img', buddyEl)); }
    if (q.kind === 'join'){
      dotsEl.append(el('div.eq.mv-eq', null, String(q.a), el('span.op', { text: '＋' }), String(q.b),
        el('span.op', { text: '＝' }), el('span.box.filled', { text: String(q.ans) })));
    } else if (q.kind === 'back'){
      const here = $$('.mv-num', dotsEl).find(n => n.dataset.v === String(q.ans));
      if (here) here.classList.add('landed');
    } else if (q.kind === 'ten'){
      // the rest of the ten, played out: the frame fills up
      if (!$('.mv-frame', dotsEl)){ clear(dotsEl); dotsEl.append(frameOf(q.a)); }
      $$('.ss-cell', dotsEl).forEach((c, i) => { if (i >= q.a && !c.firstChild){ c.classList.remove('empty'); c.classList.add('full'); c.append(el('span.mv-dot.two')); } });
      dotsEl.append(el('div.eq.mv-eq', null, String(q.a), el('span.op', { text: 'と' }), String(q.ans),
        el('span.op', { text: 'で' }), el('span.box.filled', { text: '10' })));
    }
    const say = q.kind === 'ten' ? 'そう！' + numKana(q.a) + 'と、' + numKana(q.ans) + 'で、十！' : 'そう！' + numKana(q.ans) + '！';
    Sound.say(say, { delay: 60 });
    /* and not before the line is over:「…で、十！」 lost its ten, which is what it was for */
    const mine = run, token = playToken;
    const next = () => { if (run !== mine || token !== playToken || UI.currentName() !== 'move') return;
      run.i++; if (run.i < N) ask(); else finish(); };
    later(() => { if (instant) next(); else Sound.afterSpeech(() => whenShown(next)); }, 1600);
  }
  function miss(btn){
    run.wrong++;
    Sound.sfx.wrong();
    if (btn){ btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong'); setTimeout(() => btn.classList.remove('wrong'), 460); }
    if (run.wrong === 1){
      /* the first time: the beats again, and this time a dot is left for each */
      promptEl.textContent = 'おしい！ てんを だして もういちど ならすよ';
      Sound.say('惜しい！点を出して、もう一度、鳴らすよ。', { delay: 60 });
      run.phase = 'wait';
      const mine = run, token = playToken;
      const again = () => { if (run === mine && token === playToken && run.phase === 'wait') play(true); };
      if (instant) again();
      else Sound.afterSpeech(() => later(again, 300));
      return;
    }
    const line = run.q.kind === 'back' ? ['10から ゆびで もどって かぞえよう', '十から、指で戻って、数えよう。']
      : run.q.kind === 'ten' ? ['あいている ところを かぞえよう', '空いているところを、数えよう。']
      : ['てんを ひとつずつ タップして かぞえよう', '点を、一つずつタップして、数えよう。'];
    promptEl.textContent = run.q.ask[0] + '　' + line[0];
    if (run.wrong >= 3) pointAt();
    Sound.say(line[1], { delay: 60 });
  }
  /** the dots (or the empty cells of the ten) can be counted with a finger */
  function makeCountable(){
    const nodes = run.q.kind === 'ten' ? $$('.ss-cell.empty', dotsEl) : $$('.mv-dot', dotsEl);
    let n = 0;
    nodes.forEach(x => {
      if (x.classList.contains('ss-countable')) return;
      x.classList.add('ss-countable');
      x.setAttribute('aria-label', 'かぞえる');
      tappable(x, () => {
        if (x.classList.contains('ss-counted')) return;
        n++;
        x.classList.add('ss-counted');
        x.append(el('span.ctag', { text: String(n) }));
        Sound.sfx.count(n - 1);
        Sound.say(countUpKana(n), { delay: 0, rate: 1.08 });
      });
    });
  }
  /** after three tries the right key is pointed at — never pressed for the child */
  function pointAt(){
    const b = $$('.mv-key', padEl).find(x => x.dataset.v === String(run.q.ans));
    if (b){ b.classList.remove('ss-point'); void b.offsetWidth; b.classList.add('ss-point'); }
  }

  function finish(){
    const berry = Store.earnBerry();
    Store.earnSugoroku();
    run.q = null; run.phase = 'end';
    playEl.hidden = true; endEl.hidden = false;
    $$('.pip', pipsEl).forEach(p => { p.classList.remove('now'); p.classList.add('done'); });
    clear(endEl);
    const w = WAYS[way];
    endEl.append(...[
      el('div.ss-end-deco', { text: w.icon }),
      el('div.ss-end-title', { text: 'からだで 5もん かぞえたね！' }),
      berry ? el('div.ss-end-news', { text: '🍓 きのみを 1こ もらったよ' }) : null,
      el('div.ss-end-actions', null,
        el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); start(); } }, '🔄 もういちど'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); run = null; renderSetup(); } }, '⚙️ うごきかたを かえる'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); leave(); } }, '🏠 ホーム'))
    ].filter(Boolean));
    UI.confetti(40);
    Sound.sfx.finish();
    Sound.say('体で、五問、数えたね！' + (berry ? '木の実を、一つもらったよ。' : ''), { delay: 300 });
  }

  return {
    homeCard, open, build, ready, kinds,
    get state(){ return run ? { i: run.i, phase: run.phase, wrong: run.wrong, played: run.played,
      kind: run.q ? run.q.kind : null, ans: run.q ? run.q.ans : null,
      beats: run.q ? run.q.beats.slice() : null, way } : { phase: 'setup', way }; },
    _test: {
      instant(on){ instant = !!on; },
      way(id){ if (WAYS[id]) way = id; },
      start, play,
      /** fix this sitting's questions: [{kind, …}] read through MAKE, or given whole */
      plan(list){ if (run){ run.qs = list.map(x => x.beats ? x : MAKE[x.kind](true)); run.i = 0; ask(); } },
      answer(v){ const b = $$('.mv-key', padEl).find(x => x.dataset.v === String(v)); if (b) b.click(); return !!b; },
      countDots(){ $$('.ss-countable:not(.ss-counted)', dotsEl).forEach(n => n.click()); },
      stop
    }
  };
})();
