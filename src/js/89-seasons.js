/* ===========================================================
   89 — きせつの ぼうけん (adventures for the time of year)
   =========================================================== */
'use strict';

/* The app is used every day from autumn until school starts in April, and nothing
   in it knew what time of year it was. Between December and April there are five
   things a five-year-old's year is made of — Christmas, New Year, 節分, ひなまつり,
   and getting ready for school — and each one already has numbers in it: presents
   in a sack of ten, the dice of a New Year すごろく, a bean for every oni, the steps
   of the doll stand, a pencil box of ten.

   While a season is on, the home screen has one more card: five questions in that
   season's pictures, the same mathematics as the levels (counting, あと いくつで
   10, ＋ and −, pairing up what is left over, 10と いくつ, patterns, order). The
   first time the five are finished, that season's decoration goes up on the island
   and stays.

   Nothing is lost by missing one. A season that has begun this school year can be
   played any time afterwards from the island's「きせつ」button, and the card never
   says「いましか ない」. A future season is shown with its month, so there is
   something to look forward to. No stars, stickers, facts or today's count are
   written: only the season (for the island) and a berry within the daily limit. */
const Seasons = (() => {
  /* months run Dec → Apr; `from`/`to` are [month, day], inclusive */
  const LIST = [
    { id: 'xmas', name: 'クリスマス', icon: '🎄', from: [12, 1], to: [12, 25],
      deco: { e: '🎄', name: 'クリスマスツリー', x: 71, y: 50 } },
    { id: 'newyear', name: 'おしょうがつ', icon: '🎍', from: [12, 26], to: [1, 15],
      deco: { e: '🎍', name: 'かどまつ', x: 26, y: 78 } },
    { id: 'setsubun', name: 'せつぶん', icon: '👹', from: [1, 20], to: [2, 3],
      deco: { e: '👹', name: 'おにの おめん', x: 62, y: 60 } },
    { id: 'hina', name: 'ひなまつり', icon: '🎎', from: [2, 15], to: [3, 3],
      deco: { e: '🎎', name: 'おひなさま', x: 44, y: 84 } },
    { id: 'school', name: '1ねんせいの じゅんび', icon: '🎒', from: [3, 10], to: [4, 10],
      deco: { e: '🎒', name: 'ランドセル', x: 10, y: 66 } }
  ];
  const byId = Object.fromEntries(LIST.map(s => [s.id, s]));
  const N = 5;

  /* ---------------- the calendar ---------------- */
  /** position within a December-to-April school year: Dec 1 = 1, Apr 30 = 151; other months 0 */
  function yearDay(m, d){
    const before = { 12: 0, 1: 31, 2: 62, 3: 91, 4: 122 };
    return before[m] === undefined ? 0 : before[m] + d;
  }
  let clock = null;                   // test seam: a fixed date
  const now = () => clock ? new Date(clock) : new Date();
  const today = () => { const t = now(); return yearDay(t.getMonth() + 1, t.getDate()); };
  const startOf = s => yearDay(s.from[0], s.from[1]);
  const endOf = s => yearDay(s.to[0], s.to[1]);
  /** the season on today, or null */
  function current(){
    const t = today();
    return t ? LIST.find(s => t >= startOf(s) && t <= endOf(s)) || null : null;
  }
  /** a season can be played once it has begun this school year — or once finished */
  function open(s){
    const t = today();
    return Store.season(s.id) > 0 || (t > 0 && t >= startOf(s));
  }
  const monthOf = s => s.from[0] + 'がつ';

  /* ---------------- questions ----------------
     Each season is five questions made from a handful of kinds. A kind draws the
     board, says what it is asking, gives the answer and the choices, and knows
     which pictures a child counts when it goes wrong. */
  const r = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const numberChoices = (ans, lo, hi) => shuffle([ans].concat(distractors(ans, 2, lo, hi, 2)));

  function rowsOf(n, e, cls){
    // fives, the way the whole app shows quantity
    const wrap = el('div.ss-rows');
    for (let i = 0; i < n; i += 5){
      const row = el('div.ss-row');
      for (let k = i; k < Math.min(n, i + 5); k++) row.append(el('span.ss-item' + (cls ? '.' + cls : ''), { text: e }));
      wrap.append(row);
    }
    return wrap;
  }
  function frameOf(filled, e, size){
    const f = el('div.ss-frame');
    for (let i = 0; i < (size || 10); i++)
      f.append(el('span.ss-cell' + (i < filled ? '.full' : '.empty'), null, i < filled ? el('span.ss-item', { text: e }) : null));
    return f;
  }

  const KINDS = {
    /** how many — in rows of five */
    count(o){
      const n = r(o.lo, o.hi);
      const board = rowsOf(n, o.e);
      return { board, text: o.text, say: o.say, ans: n, choices: numberChoices(n, 1, 12),
               countables: () => $$('.ss-item', board), hint: ['ひとつずつ タップして かぞえよう', '一つずつタップして、数えよう。'] };
    },
    /** a frame of ten with some in it: how many more */
    make10(o){
      const k = r(o.lo, o.hi), ans = 10 - k;
      const board = frameOf(k, o.e);
      return { board, text: o.text(k), say: o.say(k), ans, choices: numberChoices(ans, 0, 10),
               countables: () => $$('.ss-cell.empty', board), hint: ['あいている ところを かぞえよう', '空いているところを、数えよう。'] };
    },
    /** two groups that come together */
    add(o){
      const a = r(o.a[0], o.a[1]), b = r(o.b[0], o.b[1]);
      const board = el('div.ss-groups', null, rowsOf(a, o.e1 || o.e), el('span.ss-plus', { text: '＋' }), rowsOf(b, o.e2 || o.e, 'b'));
      return { board, text: o.text(a, b), say: o.say(a, b), ans: a + b, eq: [a, '＋', b], choices: numberChoices(a + b, 1, 12),
               countables: () => $$('.ss-item', board), hint: ['ぜんぶ タップして かぞえよう', '全部タップして、数えよう。'] };
    },
    /** some go: what is left */
    sub(o){
      const a = r(o.a[0], o.a[1]), b = r(o.b[0], Math.min(o.b[1], a - 1));
      const board = rowsOf(a, o.e);
      $$('.ss-item', board).slice(a - b).forEach(x => x.classList.add('gone'));
      return { board, text: o.text(a, b), say: o.say(a, b), ans: a - b, eq: [a, '−', b], choices: numberChoices(a - b, 0, 10),
               countables: () => $$('.ss-item:not(.gone)', board), hint: ['うすいのは もう ない ぶん。のこりを かぞえよう', '薄いのは、もうない分。残りを、数えよう。'] };
    },
    /** one each: how many are over */
    pair(o){
      const b = r(o.b[0], o.b[1]), a = b + r(1, o.d || 3);
      const board = el('div.ss-pairs', { style: { '--pn': String(a) } });
      const top = el('div.ss-pairrow'), bot = el('div.ss-pairrow');
      for (let i = 0; i < a; i++) top.append(el('span.ss-item' + (i >= b ? '.over' : ''), { text: o.eTop }));
      for (let i = 0; i < b; i++) bot.append(el('span.ss-item.b', { text: o.eBot }));
      board.append(top, bot);
      return { board, text: o.text, say: o.say, ans: a - b, choices: numberChoices(a - b, 0, 8),
               countables: () => $$('.ss-item.over', board), hint: ['ペアに ならない ぶんを かぞえよう', '上と下をペアにして、ペアにならない分を、数えよう。'] };
    },
    /** a box of ten and some more */
    teen(o){
      const k = r(o.lo, o.hi);
      // the box of ten on top and the loose ones under it, the way 20までの かず lays out a teen
      const board = el('div.ss-groups.teen', null, frameOf(10, o.e), rowsOf(k, o.e, 'b'));
      return { board, text: o.text(k), say: o.say(k), ans: 10 + k, choices: numberChoices(10 + k, 10, 20),
               countables: () => $$('.ss-groups > .ss-rows .ss-item', board), countFrom: 10,
               hint: ['はこは 10。そこから かぞえよう', '箱は、十。十から、続けて数えよう。'] };
    },
    /** the two dice of a すごろく */
    dice(o){
      const a = r(1, 5), b = r(1, 5);
      const board = el('div.ss-groups', null, dieNode(a), el('span.ss-plus', { text: '＋' }), dieNode(b, true));
      return { board, text: o.text, say: o.say, ans: a + b, eq: [a, '＋', b], choices: numberChoices(a + b, 2, 11),
               countables: () => $$('.fdot.on', board), hint: ['てんを ぜんぶ かぞえよう', '点を、全部数えよう。'] };
    },
    /** what comes next */
    pattern(o){
      const unit = o.unit, len = 5;
      const seq = Array.from({ length: len }, (_, i) => unit[i % unit.length]);
      const ans = unit[len % unit.length];
      const board = el('div.ss-train', null, ...seq.map(e => el('span.ss-item', { text: e })), el('span.ss-q.box', { text: '?' }));
      const others = o.pool.filter(e => e !== ans);
      return { board, text: o.text, say: o.say, ans, choices: shuffle([ans].concat(others.slice(0, 2))), pictures: true,
               pattern: () => $$('.ss-item', board).slice(0, unit.length),
               hint: ['おなじ ならびが くりかえして いるよ', '同じ並びが、繰り返しているよ。よく見てね。'] };
    },
    /** the Nth one */
    ordinal(o){
      const items = shuffle(o.items.slice()).slice(0, 5), n = r(2, 4), ans = items[n - 1];
      const board = el('div.ss-line' + (o.down ? '.down' : ''), null,
        ...items.map(e => el('span.ss-item.ss-step', { text: e })));
      const others = shuffle(items.filter(e => e !== ans)).slice(0, 2);
      return { board, text: o.text(n), say: o.say(n), ans, choices: shuffle([ans].concat(others)), pictures: true,
               countables: () => $$('.ss-item', board), hint: [o.down ? 'うえから じゅんばんに かぞえよう' : 'ひだりから じゅんばんに かぞえよう',
                 o.down ? '上から、順番に数えよう。' : '左から、順番に数えよう。'] };
    },
    /** take this many out of a pile */
    take(o){
      const pile = el('div.ss-pile'), box = el('div.ss-box', null, el('span.ss-boxlabel', { text: o.boxLabel }));
      for (let i = 0; i < 10; i++) pile.append(el('button.ss-item.ss-bean', { type: 'button', text: o.e }));
      const board = el('div.ss-take', null, pile, box);
      return { board, text: o.text, say: o.say, ans: o.n, take: { pile, box }, hint: ['いれた まめを かぞえて みよう', '入れた豆を、数えてみよう。'] };
    }
  };

  function dieNode(n, second){
    const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]],
      4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]] };
    const g = el('div.dice.ss-die');
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++){
      const on = PIPS[n].some(p => p[0] === x && p[1] === y);
      g.append(el('span.fdot' + (on ? (second ? '.on.b' : '.on') : '')));
    }
    return g;
  }

  const k = (kind, o) => () => KINDS[kind](o);
  const QUESTIONS = {
    xmas: [
      k('count', { e: '🎁', lo: 6, hi: 9, text: 'プレゼントは いくつ？', say: 'プレゼントは、いくつ？' }),
      k('make10', { e: '🎁', lo: 6, hi: 9, text: n => 'ふくろに 10こ はいるよ。いま ' + n + 'こ。あと いくつ？',
        say: n => '袋に、十個入るよ。今、' + koKana(n) + '。あと、いくつ？' }),
      k('pattern', { unit: ['🔴', '⭐'], pool: ['🔴', '⭐', '🔔'], text: 'かざりの つぎは どれ？', say: '飾りの、次は、どれ？' }),
      k('add', { e: '🍓', a: [2, 5], b: [1, 4], text: (a, b) => 'ケーキに いちごが ' + a + 'こ。' + b + 'こ のせたよ。ぜんぶで？',
        say: (a, b) => 'ケーキに、いちごが' + koKana(a) + '。' + koKana(b) + '、のせたよ。全部で、いくつ？' }),
      k('pair', { eTop: '🎁', eBot: '🧦', b: [3, 5], text: 'くつしたに 1つずつ いれたよ。プレゼントは いくつ あまる？',
        say: '靴下に、一つずつ入れたよ。プレゼントは、いくつ余る？' })
    ],
    newyear: [
      k('dice', { text: 'すごろくの サイコロ。ぜんぶで いくつ？', say: 'すごろくのサイコロ。全部で、いくつ？' }),
      k('count', { e: '🪁', lo: 5, hi: 9, text: 'たこは いくつ？', say: '凧は、いくつ？' }),
      k('sub', { e: '🍡', a: [5, 9], b: [1, 4], text: (a, b) => 'おだんごが ' + a + 'こ。' + b + 'こ たべたよ。のこりは？',
        say: (a, b) => 'お団子が、' + koKana(a) + '。' + koKana(b) + '、食べたよ。残りは、いくつ？' }),
      k('teen', { e: '🍊', lo: 1, hi: 6, text: n => 'みかん 10この はこと ' + n + 'こ。ぜんぶで？',
        say: n => 'みかん十個の箱と、' + koKana(n) + '。全部で、いくつ？' }),
      k('ordinal', { items: ['🪁', '🍊', '🎍', '🐉', '⛩️', '🎴'], text: n => 'ひだりから ' + n + 'ばんめは どれ？',
        say: n => '左から、' + banmeKana(n) + 'は、どれ？' })
    ],
    setsubun: [
      k('take', { e: '🫘', n: 6, boxLabel: 'ます', text: 'まめを 6こ ますに いれよう', say: '豆を、六個、ますに入れよう。入れたら、できたを押してね。' }),
      k('pair', { eTop: '🫘', eBot: '👹', b: [2, 4], text: 'おにに まめを 1こずつ。まめは いくつ あまる？',
        say: '鬼に、豆を一つずつ。豆は、いくつ余る？' }),
      k('sub', { e: '🫘', a: [6, 9], b: [2, 4], text: (a, b) => 'まめが ' + a + 'こ。' + b + 'こ なげたよ。のこりは？',
        say: (a, b) => '豆が、' + koKana(a) + '。' + koKana(b) + '、投げたよ。残りは、いくつ？' }),
      k('count', { e: '👹', lo: 5, hi: 10, text: 'おには なんびき？', say: '鬼は、何匹？' }),
      k('add', { e: '🐟', a: [2, 5], b: [2, 4], text: (a, b) => 'いわしが ' + a + 'ひきと ' + b + 'ひき。ぜんぶで？',
        say: (a, b) => 'いわしが、' + hikiKana(a) + 'と、' + hikiKana(b) + '。全部で、何匹？' })
    ],
    hina: [
      k('ordinal', { down: true, items: ['🎎', '🏮', '🌸', '🍡', '🍑', '🎵'], text: n => 'ひなだんの うえから ' + n + 'ばんめは どれ？',
        say: n => 'ひな壇の、上から' + banmeKana(n) + 'は、どれ？' }),
      k('pattern', { unit: ['🌸', '⬜', '🟩'], pool: ['🌸', '⬜', '🟩'], text: 'ひしもちの いろ。つぎは どれ？', say: 'ひし餅の色。次は、どれ？' }),
      k('make10', { e: '🌸', lo: 5, hi: 9, text: n => 'ももの はなが ' + n + 'こ さいたよ。あと いくつで 10こ？',
        say: n => '桃の花が、' + koKana(n) + '咲いたよ。あと、いくつで十個？' }),
      k('add', { e1: '🌸', e2: '🌼', a: [2, 5], b: [2, 4], text: (a, b) => 'ピンクの はなが ' + a + 'こ、きいろが ' + b + 'こ。ぜんぶで？',
        say: (a, b) => 'ピンクの花が' + koKana(a) + '、黄色が' + koKana(b) + '。全部で、いくつ？' }),
      k('count', { e: '🍑', lo: 6, hi: 10, text: 'ももは いくつ？', say: '桃は、いくつ？' })
    ],
    school: [
      k('pair', { eTop: '📕', eBot: '🎒', b: [2, 4], text: 'ランドセルに 1さつずつ。きょうかしょは いくつ あまる？',
        say: 'ランドセルに、一冊ずつ。教科書は、いくつ余る？' }),
      k('teen', { e: '✏️', lo: 1, hi: 8, text: n => 'えんぴつ 10ぽんの はこと ' + n + 'ほん。ぜんぶで？',
        say: n => '鉛筆十本の箱と、' + honKana(n) + '。全部で、何本？' }),
      k('ordinal', { items: ['🐰', '🐻', '🐱', '🐶', '🐼', '🐸'], text: n => 'ならんでるよ。ひだりから ' + n + 'ばんめは どれ？',
        say: n => '並んでるよ。左から、' + banmeKana(n) + 'は、どれ？' }),
      k('sub', { e: '🍙', a: [5, 9], b: [1, 4], text: (a, b) => 'おにぎりが ' + a + 'こ。' + b + 'こ たべたよ。のこりは？',
        say: (a, b) => 'おにぎりが、' + koKana(a) + '。' + koKana(b) + '、食べたよ。残りは、いくつ？' }),
      k('count', { e: '🌷', lo: 7, hi: 10, text: 'にゅうがくしきの チューリップは いくつ？', say: '入学式の、チューリップは、いくつ？' })
    ]
  };

  /* ---------------- home and island ---------------- */
  function homeCard(){
    const s = current();
    if (!s) return null;
    const done = Store.season(s.id) > 0;
    return el('button.home-quest.adventure-card.season-card', { type: 'button', dataset: { season: s.id },
      'aria-label': s.name + 'の ぼうけん',
      onclick(){ Sound.sfx.tap(); start(s.id); } },
      el('span.icon', { text: s.icon, 'aria-hidden': 'true' }),
      el('span.copy', null, el('b', { text: s.name + 'の ぼうけん' }),
        el('small', { text: done ? 'しまに ' + s.deco.e + ' が あるよ　もういちど 5もん' : '5もん　しまに ' + s.deco.e + ' が かざれるよ' })),
      el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
  }
  /** the decorations of finished seasons, for the island to draw */
  const decorations = () => LIST.filter(s => Store.season(s.id) > 0).map(s => Object.assign({ id: s.id }, s.deco));

  /* ---------------- screens ---------------- */
  let node, titleEl, pipsEl, promptEl, hintEl, boardEl, choicesEl, listEl, endEl, playEl;
  let run = null, timers = [], instant = false;
  function later(fn, ms){
    if (instant){ if (UI.currentName() === 'season') fn(); return; }
    const id = setTimeout(() => { timers = timers.filter(x => x !== id); whenShown(() => { if (UI.currentName() === 'season') fn(); }); }, ms);
    timers.push(id);
  }
  function stop(){ timers.forEach(clearTimeout); timers = []; }

  function build(){
    if (node) return node;
    titleEl = el('h2', { text: 'きせつの ぼうけん' });
    pipsEl = el('div.pips.ss-pips');
    promptEl = el('div.ss-prompt', { role: 'status', 'aria-live': 'polite' });
    boardEl = el('div.ss-board');
    // grown to fill its room like a question's board, and re-fitted as it changes
    UI.watchFit(boardEl);
    choicesEl = el('div.ss-choices');
    listEl = el('div.ss-list', { hidden: true });
    endEl = el('div.ss-end', { hidden: true });
    // the same 💡 strip as the lessons, under the question instead of tacked onto it
    hintEl = el('div.feedback.hint.ss-hint', { hidden: true });
    playEl = el('div.ss-play', { hidden: true }, promptEl, hintEl, boardEl, choicesEl);
    /* ← in the middle of the questions asks first, as the lessons do */
    const backBtn = el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
      onclick(e){ Sound.sfx.tap(); if (backGuard.press(e, !!run && !!run.q && !playEl.hidden)) leave(); } }, '←');
    let hintWas = null;
    backGuard = UI.backAsk(backBtn, on => {
      if (on){ hintWas = hintText; showHint('おわりに する？ もういちど おしてね'); }
      else if (hintText === 'おわりに する？ もういちど おしてね') showHint(hintWas);
    });
    node = el('div#season', null,
      el('div.topbar', null,
        backBtn,
        titleEl, pipsEl, speakBtn(() => run && run.q ? run.q.say : 'きせつのぼうけんだよ。遊びたい季節を、選んでね。')),
      listEl, playEl, endEl);
    return UI.register('season', node);
  }
  function leave(){
    stop();
    const from = run && run.from;
    run = null;
    if (from === 'island') StickerWorld.open();
    else { Home.render(); UI.show('home', { replace: true }); }
  }

  /** every season, from the island: now, before (to play again) and later (with its month) */
  function openList(from){
    build(); stop(); run = { from: from || 'home' };
    titleEl.textContent = 'きせつの ぼうけん';
    clear(pipsEl);
    listEl.hidden = false; playEl.hidden = true; endEl.hidden = true;
    clear(listEl);
    const now = current();
    LIST.forEach(s => {
      const can = open(s), done = Store.season(s.id) > 0;
      listEl.append(el('button.ss-season' + (now === s ? '.now' : '') + (can ? '' : '.later'), {
        type: 'button', disabled: !can, dataset: { season: s.id },
        'aria-label': s.name + (can ? '' : '　' + monthOf(s) + 'から'),
        onclick(){ Sound.sfx.tap(); start(s.id, run.from); } },
        el('span.ss-season-icon', { text: can ? s.icon : '🔒' }),
        el('b', { text: s.name }),
        el('small', { text: now === s ? 'いま' : can ? (done ? 'しまに ' + s.deco.e + ' が あるよ' : 'あそべるよ') : monthOf(s) + 'から' })));
    });
    UI.show('season');
    Sound.say('季節の冒険だよ。遊びたい季節を、選んでね。', { delay: 140 });
  }

  function start(id, from){
    const s = byId[id];
    if (!s) return;
    build(); stop();
    run = { s, from: from || (run && run.from) || 'home', i: 0, q: null, wrong: 0, berry: false, first: Store.season(id) === 0 };
    titleEl.textContent = s.icon + ' ' + s.name + 'の ぼうけん';
    listEl.hidden = true; endEl.hidden = true; playEl.hidden = false;
    clear(pipsEl);
    for (let i = 0; i < N; i++) pipsEl.append(el('div.pip'));
    UI.show('season');
    ask();
  }

  function ask(){
    const s = run.s;
    run.wrong = 0;
    run.q = QUESTIONS[s.id][run.i]();
    $$('.pip', pipsEl).forEach((p, i) => { p.classList.toggle('now', i === run.i); p.classList.toggle('done', i < run.i); });
    promptEl.textContent = run.q.text;
    showHint(null);
    clear(boardEl); boardEl.append(run.q.board);
    clear(choicesEl);
    if (run.q.take) setupTake();
    else run.q.choices.forEach(v => choicesEl.append(el('button.btn.choice.ss-choice' + (run.q.pictures ? '.pic' : ''), {
      type: 'button', dataset: { v: String(v) }, text: String(v),
      onclick(e){ pick(v, e.currentTarget); } })));
    Sound.say(run.q.say, { delay: 160 });
  }

  /* 節分: the beans are taken one at a time into the ます, and one can be put back */
  function setupTake(){
    const { pile, box } = run.q.take;
    const tally = () => $$('.ss-bean', box).length;
    $$('.ss-bean', pile).forEach(b => b.addEventListener('click', () => {
      if (!run || !run.q || run.q.solved) return;
      (b.parentNode === pile ? box : pile).append(b);
      Sound.sfx.count(Math.max(0, tally() - 1));
      if (b.parentNode === box) Sound.say(numKana(tally()), { delay: 0, rate: 1.08 });
    }));
    choicesEl.append(el('button.btn.btn-accent.ss-done', { type: 'button', text: 'できた！',
      onclick(e){ if (!run || !run.q || run.q.solved) return; const n = tally(); if (n === run.q.ans) right(e.currentTarget); else miss(e.currentTarget, 'いま ' + n + 'こ だよ。', '今、' + koKana(n) + 'だよ。'); } }));
  }

  function pick(v, btn){
    if (!run || !run.q || run.q.solved) return;
    if (v === run.q.ans) return right(btn);
    miss(btn);
  }

  function right(btn){
    const q = run.q;
    q.solved = true;
    Sound.sfx.correct();
    if (btn) btn.classList.add('correct');
    const box = $('.ss-q', boardEl);
    if (box){ box.textContent = String(q.ans); box.classList.add('filled'); }
    $$('.ss-choice', choicesEl).forEach(b => { b.disabled = true; });
    if (q.eq) boardEl.append(el('div.eq.ss-eq', null, String(q.eq[0]), el('span.op', { text: q.eq[1] }), String(q.eq[2]),
      el('span.op', { text: '＝' }), el('span.box.filled', { text: String(q.ans) })));
    UI.bigMark('◯');
    Sound.say(typeof q.ans === 'number' ? 'そう！' + numKana(q.ans) + '！' : 'そう！', { delay: 60 });
    later(() => { run.i++; if (run.i < N) ask(); else finish(); }, 1400);
  }

  function miss(btn, text, say){
    run.wrong++;
    Sound.sfx.wrong();
    if (btn){
      btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
      // a shake, then back to plain, as in the lessons: a pink choice left behind
      // made the last white one the answer without counting
      later(() => btn.classList.remove('wrong'), 460);
    }
    const q = run.q;
    if (q.take){ showHint(text || q.hint[0]); Sound.say((say || '') + q.hint[1], { delay: 60 }); return; }
    showHint(q.hint[0]);
    if (run.wrong === 1){
      if (q.countables) makeCountable(q.countables(), q.countFrom || 0);
      if (q.pattern) q.pattern().forEach(n => { n.classList.remove('ss-unit'); void n.offsetWidth; n.classList.add('ss-unit'); });
    }
    /* after a few, the right one is pointed at — never pressed for the child */
    if (run.wrong >= 3){
      const b = $$('.ss-choice', choicesEl).find(x => x.dataset.v === String(q.ans));
      if (b){ b.classList.remove('ss-point'); void b.offsetWidth; b.classList.add('ss-point'); }
    }
    Sound.say(q.hint[1], { delay: 60 });
  }

  let hintText = null, backGuard = null;
  function showHint(text){
    hintText = text || null;
    clear(hintEl);
    hintEl.hidden = !text;
    if (text) hintEl.append(el('span.fbline', null, el('span.mk', { text: '💡', 'aria-hidden': 'true' }), el('span.fbtx', { text })));
  }

  /** the board becomes something to count with a finger, starting after `from` */
  function makeCountable(nodes, from){
    let n = from;
    nodes.forEach(x => {
      x.classList.add('ss-countable');
      x.addEventListener('click', () => {
        if (x.classList.contains('ss-counted')) return;
        n++;
        x.classList.add('ss-counted');
        x.append(el('span.ctag', { text: String(n) }));
        Sound.sfx.count(n - from - 1);
        Sound.say(numKana(n), { delay: 0, rate: 1.08 });
      });
    });
  }

  function finish(){
    const s = run.s;
    const firstTime = Store.season(s.id) === 0;
    Store.finishSeason(s.id);
    const berry = Store.earnBerry();
    Store.earnSugoroku();
    run.q = null;
    playEl.hidden = true; endEl.hidden = false;
    $$('.pip', pipsEl).forEach(p => { p.classList.remove('now'); p.classList.add('done'); });
    clear(endEl);
    endEl.append(...[
      el('div.ss-end-deco', { text: s.deco.e }),
      el('div.ss-end-title', { text: firstTime ? 'しまに ' + s.deco.name + 'を かざったよ！' : s.name + 'の ぼうけん、5もん できたね！' }),
      berry ? el('div.ss-end-news', { text: '🍓 きのみを 1こ もらったよ' }) : null,
      el('div.ss-end-actions', null,
        el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); run = null; StickerWorld.open(); } }, '🏡 しまを みる'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); start(s.id); } }, '🔄 もういちど'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); leave(); } }, run.from === 'island' ? '← しまに もどる' : '🏠 ホーム'))
    ].filter(Boolean));
    UI.confetti(40);
    Sound.sfx.finish();
    Sound.say((firstTime ? '島に、' + s.deco.name + 'を、飾ったよ！' : '五問、できたね！') + (berry ? '木の実を、一つもらったよ。' : ''), { delay: 300 });
  }

  return {
    LIST, current, open, homeCard, decorations, openList, start, build,
    /** today, on the same clock as the seasons (a test can fix it) */
    date: () => now(),
    get state(){ return run && run.s ? { id: run.s.id, i: run.i, wrong: run.wrong, ans: run.q ? run.q.ans : null,
      done: !endEl.hidden } : null; },
    _test: {
      at(dateText){ clock = dateText ? new Date(dateText).getTime() : null; },
      instant(on){ instant = !!on; },
      /** answer the current question rightly (by tapping, as a child would) */
      answer(){
        const q = run && run.q;
        if (!q) return false;
        if (q.take){
          const { pile, box } = q.take;
          while ($$('.ss-bean', box).length < q.ans) $('.ss-bean', pile).click();
          $('.ss-done', choicesEl).click();
          return true;
        }
        const b = $$('.ss-choice', choicesEl).find(x => x.dataset.v === String(q.ans));
        if (b) b.click();
        return !!b;
      },
      wrong(){
        const q = run && run.q;
        if (!q) return false;
        if (q.take){ $('.ss-done', choicesEl).click(); return true; }
        const b = $$('.ss-choice', choicesEl).find(x => x.dataset.v !== String(q.ans));
        if (b) b.click();
        return !!b;
      },
      stop
    }
  };
})();
