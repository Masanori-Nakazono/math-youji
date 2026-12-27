/* ===========================================================
   89 — こどもが せんせい (the child sets the question)
   =========================================================== */
'use strict';

/* Everywhere else the child is the one being asked. Here they make the question —
   with their own Pokémon: how many are there, how many come (or go home) — and set
   it for someone else: an adult beside them, or かずぴょん. Then they are the one who
   says whether the answer is right, and when it is not, they count it out and show
   the right one.

   Teaching someone else makes children try harder than learning for themselves
   (the protégé effect), and young children have learned words by teaching a robot
   that needed their help; making a problem is the step after solving one. None of
   that is promised here: it is a turn of the tables that the rest of the app does
   not have, with the people who are there.

   Nothing is recorded but a berry for three questions set (within the island's
   daily limit), and a little friendship when the companion was the story's star.
   No stars, stickers, facts or today's count. */
const Teacher = (() => {
  const MAX = 10, MAX_FIRST = 9;
  const BERRY_AFTER = 3;
  let node, setupEl, workEl, guideEl, sceneWrap, controlsEl;
  let opts = { who: 'family', kind: '+', mon: null };
  let q = null, made = 0, berryGiven = false, timers = [];

  /* ---------------- who can be in the story ---------------- */
  /** Pokémon the child has out of their balls: the companion first, then the newest */
  function cast(){
    const buddy = Store.buddy();
    const keys = Store.ownedStickerKeys().filter(k => Store.canBeBuddy(k) && !Store.ownedStickerPending(k));
    const order = (buddy ? [buddy] : []).concat(keys.slice().reverse().filter(k => k !== buddy));
    const out = [];
    for (const k of order){
      const r = PokemonStickers.owned(k);
      if (r && r.image && !out.some(x => x.name === r.name)) out.push({ key: k, name: r.name, img: r.image });
      if (out.length >= 6) break;
    }
    if (!out.length) MOVING_THINGS.slice(0, 3).forEach(t => out.push({ key: '', name: t.n, e: t.e }));
    return out;
  }
  const thingOf = m => m.img ? { n: m.name, counter: 'hiki', img: m.img, moving: true, mon: m.name }
                             : Object.assign({}, MOVING_THINGS.find(t => t.e === m.e) || MOVING_THINGS[0]);

  /** shown once the child has met story sums */
  function ready(){
    return ['add', 'sub'].some(g => Games.byId[g] && (Store.introduced(g, 0) || Store.stars(g, 0) > 0));
  }
  function homeCard(){
    if (!ready()) return null;
    return el('button.home-quest.adventure-card.teacher-card', { type: 'button',
      'aria-label': 'もんだいを だそう',
      onclick(){ Sound.sfx.tap(); open(); } },
      el('span.icon', { text: '🧑‍🏫', 'aria-hidden': 'true' }),
      el('span.copy', null, el('b', { text: 'もんだいを だそう' }),
        el('small', { text: 'きみが せんせい　ポケモンで おはなしを つくろう' })),
      el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
  }

  let instant = false;          // test seam: the story and かずぴょん's thinking at once
  function later(fn, ms){
    if (instant){ if (UI.currentName() === 'teacher') fn(); return; }
    // put down in the middle, the story waits, as the other games do
    const mine = turn, id = setTimeout(() => { timers = timers.filter(x => x !== id); whenShown(() => { if (mine === turn && UI.currentName() === 'teacher') fn(); }); }, ms);
    timers.push(id);
  }
  let turn = 0;
  function stopTimers(){ turn++; timers.forEach(clearTimeout); timers = []; }

  /* ---------------- screen ---------------- */
  function build(){
    if (node) return node;
    setupEl = el('div.tc-setup');
    guideEl = el('div.tc-guide', { role: 'status', 'aria-live': 'polite' });
    sceneWrap = el('div.tc-stage');
    controlsEl = el('div.tc-controls');
    workEl = el('div.tc-work', { hidden: true }, guideEl, sceneWrap, controlsEl);
    node = el('div#teacher', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
          onclick(){ Sound.sfx.tap(); leave(); } }, '←'),
        el('h2', { text: 'もんだいを だそう' }), speakBtn(() => speech())),
      setupEl, workEl);
    return UI.register('teacher', node);
  }
  function leave(){ stopTimers(); q = null; Home.render(); UI.show('home', { replace: true }); }

  const whoName = () => opts.who === 'kazu' ? 'かずぴょん' : 'おうちのひと';
  function speech(){
    if (!q) return 'きみが先生だよ。誰に問題を出すか、増えるお話か減るお話か、誰のお話かを選んでね。';
    return q.line || '';
  }

  function open(){
    build(); stopTimers(); q = null; made = 0; berryGiven = false;
    const c = cast();
    if (!opts.mon || !c.some(m => m.name === opts.mon.name)) opts.mon = c[0];
    renderSetup();
    UI.show('teacher');
    Sound.say('今日は、きみが先生だよ。ポケモンで、お話の問題を作ろう。誰に出す？', { delay: 160 });
  }

  function renderSetup(){
    clear(setupEl);
    setupEl.hidden = false; workEl.hidden = true;
    const pick = (group, value, sel, label, face, say) => el('button.btn.tc-option' + (sel ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(sel),
      onclick(){ Sound.sfx.tap(); opts[group] = value; renderSetup(); if (say) Sound.say(say, { delay: 60 }); }
    }, face, el('span', { text: label }));
    const monFace = m => m.img ? el('img.tc-mon', { src: m.img, alt: '', draggable: 'false' }) : el('span.tc-emoji', { text: m.e });
    // a plain DOM append writes a skipped null out as the word "null"
    setupEl.append(...[
      el('div.tc-question', { text: 'だれに もんだいを だす？' }),
      el('div.tc-options', null,
        pick('who', 'family', opts.who === 'family', 'おうちのひと', el('span.tc-emoji', { text: '🧑' }), 'おうちの人に、問題を出そう。'),
        pick('who', 'kazu', opts.who === 'kazu', 'かずぴょん', el('span.tc-face', null, mascotSVG('happy')), 'かずぴょんに、問題を出そう。')),
      opts.who === 'family' ? el('div.tc-adult', { text: 'おうちのかたへ：ときどき わざと まちがえて、せんせいに なおして もらってください。' }) : null,
      el('div.tc-question', { text: 'どんな おはなし？' }),
      el('div.tc-options', null,
        pick('kind', '+', opts.kind === '+', 'ふえる おはなし', el('b.tc-sign', { text: '＋' }), '増える、お話。'),
        pick('kind', '-', opts.kind === '-', 'へる おはなし', el('b.tc-sign', { text: '−' }), '減る、お話。')),
      el('div.tc-question', { text: 'だれの おはなし？' }),
      el('div.tc-options.tc-cast', null, ...cast().map(m =>
        pick('mon', m, opts.mon && opts.mon.name === m.name, m.name, monFace(m), m.img ? m.name + '！' : null))),
      el('button.btn.btn-accent.tc-go', { type: 'button', onclick(){ Sound.sfx.tap(); begin(); } }, 'つくる ▶')
    ].filter(Boolean));
  }

  /* ---------------- making the story ---------------- */
  function begin(){
    stopTimers();
    q = { a: 0, b: 0, phase: 'first', thing: thingOf(opts.mon || cast()[0]), kind: opts.kind, who: opts.who,
          given: null, judged: null, counted: 0, line: '' };
    setupEl.hidden = true; workEl.hidden = false;
    step();
  }
  const sum = () => q.kind === '+' ? q.a + q.b : q.a - q.b;
  const nameOf = () => q.thing.mon || q.thing.n;

  function guide(text, say, quiet){
    guideEl.textContent = text;
    q.line = say;
    if (say && !quiet) Sound.say(say, { delay: 80 });
  }

  /** draw the picture as it stands; `story` puts the second group where the story
      starts (outside, or still at home) so it can be played out */
  function drawScene(story){
    clear(sceneWrap);
    const scene = el('div.scene.tc-scene');
    scene.append(el('div.ground'));
    const t = q.thing, add = q.kind === '+';
    const first = clusterSpots(Math.max(q.a, 0), add ? 30 : 50);
    first.forEach((p, i) => {
      const going = !add && i >= q.a - q.b;
      const n = el('div.actor.' + (going ? 'g2' : 'g1') + (going && q.phase !== 'story' && !story ? '.tc-going' : ''),
        { style: { left: p[0] + '%', top: p[1] + '%' }, dataset: { i: String(i) } }, thingFace(t));
      scene.append(n);
    });
    if (add){
      clusterSpots(q.b, 72).forEach((p, i) => {
        const n = el('div.actor.g2', { style: { left: (story ? 112 : p[0]) + '%', top: p[1] + '%' },
          dataset: { home: p[0] + '%', i: String(q.a + i) } }, thingFace(t));
        scene.append(n);
      });
    }
    sceneWrap.append(scene);
    return scene;
  }

  const btn = (label, fn, cls, repeat) => el('button.btn' + (cls ? '.' + cls : ''), { type: 'button',
    dataset: repeat ? { repeat } : {},
    onclick(){ Sound.sfx.tap(); fn(); } }, label);

  function step(){
    clear(controlsEl);
    const add = q.kind === '+';
    if (q.phase === 'first'){
      drawScene();
      guide(nameOf() + 'を なんびき だす？　＋で ふやそう',
        nameOf() + 'を、何匹出す？たす、のボタンで、増やそう。', q.a > 0);
      // (append writes a null out as the text「null」, so the missing button is filtered away)
      controlsEl.append(...[
        btn('− ひとつ へらす', () => { if (q.a > 1){ q.a--; step(); } }, 'tc-less', 'less'),
        btn('＋ ひとつ ふやす', () => grow('a'), 'btn-accent.tc-more', 'more-a'),
        q.a >= (add ? 1 : 2) ? btn('つぎへ ▶', () => { q.phase = 'second'; q.b = 0; step(); Sound.say(add
          ? '次は、何匹やってくる？' : '次は、何匹おうちに帰る？', { delay: 60 }); }, 'tc-next') : null].filter(Boolean));
      return;
    }
    if (q.phase === 'second'){
      drawScene();
      guide(add ? 'なんびき やってくる？' : 'なんびき おうちに かえる？',
        add ? '何匹、やってくる？' : '何匹、おうちに帰る？', true);
      const room = add ? MAX - q.a : q.a - 1;
      controlsEl.append(...[
        btn('← もどる', () => { q.phase = 'first'; q.b = 0; step(); }, 'tc-less'),
        btn(add ? '＋ ひとつ くる' : '＋ ひとつ かえる', () => { if (q.b < room) grow('b'); else full('b'); }, 'btn-accent.tc-more', 'more-b'),
        q.b >= 1 ? btn('できた！ もんだいに する ▶', () => ask(), 'tc-next') : null].filter(Boolean));
      return;
    }
  }
  /* no more can be put out: why, written where the question was as well as said (the next
     press of any button brings the question back) */
  function full(which){
    const keep = which === 'b' && q.kind === '-';
    // nine are out and one has to be left to come:「10ぴきまで」was not what had happened
    const room = which === 'a' && q.kind === '+';
    Sound.sfx.wrong();
    guideEl.textContent = keep ? '1ぴきは のこして おこう' : room ? 'あとから くる ぶんを のこして おこう' : 'ぜんぶで 10ぴきまでに しよう';
    Sound.say(keep ? '一匹は、残しておこう。' : room ? '後から来る分を、残しておこう。' : '全部で、十までにしよう。', { delay: 40 });
  }
  function grow(which){
    if (which === 'a' && q.a >= (q.kind === '+' ? MAX_FIRST : MAX)) return full('a');
    q[which]++;
    Sound.sfx.count(q[which] - 1);
    step();
    Sound.say(countUpKana(q[which]), { delay: 0, rate: 1.08 });
  }

  /* ---------------- setting it ---------------- */
  function storyLine(){
    const t = q.thing, add = q.kind === '+';
    return {
      // plain text: it is written with textContent, where a tag showed as「<b>3</b>びき」
      text: nameOf() + ' ' + thingCountText(t, q.a) + '。' + thingCountText(t, q.b) + (add ? ' やってきた。ぜんぶで いくつ？' : ' かえった。のこりは いくつ？'),
      say: nameOf() + 'が、' + thingCountKana(t, q.a) + 'いるよ。' + thingCountKana(t, q.b)
        + (add ? '、やってきたよ。全部で、いくつ？' : '、おうちに帰ったよ。残りは、いくつ？')
    };
  }
  function ask(){
    q.phase = 'story';
    clear(controlsEl);
    const scene = drawScene(true);
    const s = storyLine();
    guideEl.innerHTML = '';
    guideEl.append(el('span', { text: s.text }));
    q.line = s.say;
    Sound.say((q.who === 'kazu' ? 'かずぴょん、問題だよ。' : 'おうちの人、問題だよ。') + s.say, { delay: 100 });
    later(() => {
      Sound.sfx.swoosh();
      $$('.actor.g2', scene).forEach(n => {
        if (q.kind === '+') n.style.left = n.dataset.home;
        else { n.classList.add('leaving'); n.style.transform = 'translate(160%,-160%)'; }
      });
      later(answerTurn, 900);
    }, 1200);
  }

  function answerTurn(){
    q.phase = 'answer';
    clear(controlsEl);
    if (q.who === 'kazu'){
      controlsEl.append(el('div.tc-thinking', null, el('span.tc-face', null, mascotSVG('idle')), el('span', { text: 'かずぴょん かんがえちゅう…' })));
      // leaving hushes the voice, which runs this at once: it must not answer on the home screen
      const mine = q;
      Sound.afterSpeech(() => { if (q === mine) later(() => { if (q === mine) given(kazuAnswer()); }, 1400); });
      return;
    }
    const pad = el('div.tc-pad');
    for (let v = 0; v <= MAX; v++) pad.append(el('button.btn.tc-key', { type: 'button', text: String(v),
      onclick(){ Sound.sfx.tap(); given(v); } }));
    controlsEl.append(el('div.tc-padlabel', { text: '🧑 おうちのひとが こたえてね' }), pad);
  }
  /** right about half the time; otherwise the slips children make with stories */
  let forcedKazu = null;
  function kazuAnswer(){
    const ans = sum();
    if (forcedKazu != null){ const v = forcedKazu; forcedKazu = null; return v; }
    if (Math.random() < .5) return ans;
    const slips = [ans - 1, ans + 1, q.a, q.b].filter(v => v >= 0 && v <= MAX && v !== ans);
    return slips[Math.floor(Math.random() * slips.length)];
  }

  function given(v){
    if (!q || q.phase !== 'answer') return;
    q.given = v; q.phase = 'judge';
    clear(controlsEl);
    const judge = (says, sym, label) => el('button.btn.spot-judge' + (says ? '.yes' : '.no'), {
      type: 'button', dataset: { says: says ? 'right' : 'wrong' },
      onclick(){ judged(says); } },
      el('span.bi', { text: sym, 'aria-hidden': 'true' }), el('span.bl', { text: label }));
    controlsEl.append(
      el('div.spot-says.tc-says', null,
        q.who === 'kazu' ? el('span.tc-face', null, mascotSVG('idle')) : el('span.tc-emoji', { text: '🧑' }),
        el('span.spot-lead', { text: whoName() + 'の こたえ' }), el('b.spot-value', { text: String(v) })),
      el('div.spot-btns', null, judge(true, '◯', 'あってる'), judge(false, '✕', 'ちがうよ')));
    guide(storyLine().text + '　せんせい、あってるかな？', whoName() + 'は、' + numKana(v) + 'だって。先生、合ってるかな？');
  }

  function judged(saysRight){
    if (!q || q.phase !== 'judge') return;
    const right = q.given === sum();
    q.judged = saysRight;
    Sound.sfx.tap();
    if (saysRight === right && right){
      Sound.sfx.correct();
      return done('ほんとだ、あってたね！', '本当だ、合ってたね！');
    }
    // caught a slip, or not sure yet: either way the answer is found by counting
    count(saysRight === right
      ? ['みつけたね！ ほんとうは いくつか、かぞえて おしえて あげよう', 'よく見つけたね！本当はいくつか、数えて、教えてあげよう。']
      : ['ほんとかな？ かぞえて たしかめよう', '本当かな？数えて、確かめよう。']);
  }

  /** the child counts what the story ends with, one tap each */
  function count(line){
    q.phase = 'count'; q.counted = 0;
    clear(controlsEl);
    const targets = $$('.scene .actor', sceneWrap).filter(n => !n.classList.contains('leaving'));
    if (q.kind === '-') $$('.scene .actor.leaving', sceneWrap).forEach(n => {
      n.classList.remove('leaving'); n.classList.add('coachgone'); n.style.transform = 'translate(-50%,-50%)';
    });
    targets.forEach(n => {
      n.classList.add('tc-countable');
      n.setAttribute('role', 'button');
      n.setAttribute('tabindex', '0');
      keyPress(n);
      n.addEventListener('click', () => {
        if (!q || q.phase !== 'count' || n.classList.contains('counted')) return;
        q.counted++;
        n.classList.add('counted');
        n.append(el('span.ctag', { text: String(q.counted) }));
        Sound.sfx.count(q.counted - 1);
        Sound.say(countUpKana(q.counted), { delay: 0, rate: 1.08 });
        if (q.counted === targets.length) later(() => counted(), 700);
      });
    });
    if (!targets.length) later(() => counted(), 400);
    guide(line[0], line[1]);
  }
  function counted(){
    const ans = sum(), right = q.given === ans;
    const tail = right ? (q.who === 'kazu' ? 'かずぴょんの こたえで あってたね' : 'おうちのひとの こたえで あってたね')
                       : 'ほんとうは ' + ans + '！ おしえて くれて ありがとう';
    const say = right ? whoName() + 'の答えで、合ってたね。' : '本当は、' + numKana(ans) + '！教えてくれて、ありがとう。';
    Sound.sfx.finish();
    done(tail, say);
  }

  function done(text, say){
    q.phase = 'done';
    made++;
    clear(controlsEl);
    const add = q.kind === '+', ans = sum();
    const eq = el('div.eq.tc-eq', null, el('span.n1', { text: String(q.a) }), el('span.op', { text: add ? '＋' : '−' }),
      el('span.n2', { text: String(q.b) }), el('span.op', { text: '＝' }), el('span.box.filled', { text: String(ans) }));
    let news = null;
    if (q.thing.img && opts.mon && opts.mon.key) Buddy.addBond(opts.mon.key, 1);
    if (made >= BERRY_AFTER && !berryGiven){
      berryGiven = true;
      if (Store.earnBerry()) news = el('div.tc-news', { text: '🍓 ' + BERRY_AFTER + 'もん だしたね！ きのみを 1こ もらったよ' });
    }
    controlsEl.append(...[eq, news,
      el('div.tc-actions', null,
        btn('🔄 もう 1もん つくる', () => begin(), 'btn-accent'),
        btn('⚙️ えらびなおす', () => { q = null; renderSetup(); }),
        btn('🏠 ホーム', () => leave()))].filter(Boolean));
    guide(text, say + (news ? '三問、出したね。木の実を、一つもらったよ。' : ''));
    UI.confetti(18);
  }

  return {
    homeCard, open, build, ready,
    get state(){ return q ? { a: q.a, b: q.b, kind: q.kind, who: q.who, phase: q.phase, given: q.given,
      counted: q.counted, made, berryGiven } : { phase: 'setup', made, berryGiven }; },
    _test: {
      pick(o){ Object.assign(opts, o); },
      begin, more(which){ grow(which); }, next(){ const b = $('.tc-next', controlsEl); if (b) b.click(); },
      kazuSays(v){ forcedKazu = v; }, answer: given, judge: judged,
      instant(on){ instant = !!on; },
      /** tap every picture that is waiting to be counted */
      countAll(){ $$('.scene .actor.tc-countable:not(.counted)', sceneWrap).forEach(n => n.click()); },
      stop: stopTimers
    }
  };
})();
