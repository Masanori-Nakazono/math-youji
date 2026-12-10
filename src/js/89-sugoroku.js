/* ===========================================================
   89 — かずの すごろく (a number board game)
   =========================================================== */
'use strict';

/* Everything else in the app is a question with an answer. This is a game: a row
   of numbered squares, a die, and somebody to play with — かずぴょん, or an adult
   passing the iPad back and forth. Who gets to the end first is the die's doing,
   so it cannot be heard as a verdict on the child.

   The number work is the moving. Linear boards with numbered squares are what
   improved young children's number sense in Siegler & Ramani's studies, and
   children who moved by counting on from the square they stood on ("6, 7, 8")
   gained about twice as much as children who counted "1, 2, 3" (Laski & Siegler,
   2014). So the child moves their own piece one square at a time, starting with
   the square after the one they are on; each square says its number, and one dot
   on the die goes out per step. The die shows the same dot shapes as「ぱっと みて
   いくつ」. The rows are tens, like a hundred chart, so 11–20 sit under 1–10.

   Ways to play, chosen before the game (the first is the original one):
     one  — one die, count on;
     pick — two dice, and the child chooses which one to move by. Touching a die
            lights the squares it would cover and the square it would stop on, so a
            child who cannot yet work out "7 and 3" can still see it and decide.
            Their own Pokémon wait on the board, somewhere new each game; stopping
            exactly on one makes it follow along. The choice is the arithmetic
            (where do I land? how many do I need to reach it?), not a quiz put in
            front of the move (Habgood & Ainsworth 2011; Cordova & Lepper 1996);
     card — the same, but the child holds three cards instead of rolling: each
            card shows 1–10 of one of their own Pokémon, five to a row like a ten
            frame, with the numeral under them. Counting the Pokémon is the move,
            and two cards that make 10 can be played together for ten squares
            (「10の おともだち」 on the board);
     sum  — after addition has started: a 50-square board, both dice added, and the
            child taps where they will land before moving. A miss is not a loss:
            the piece walks the bigger die's dots, and the child counts on the
            rest one square at a time (bigger number first — the min strategy).
            Slides go straight down a row (+10), ladders straight up (−10). Each
            row is one of the island's places, and the Pokémon the child put there
            on the island wait in that row. The 100-square board is the same game
            on a whole hundred chart — the 0–100 board of Laski & Siegler (2014) —
            with a column of ten-rods beside the rows and "10が みっつ" said at each
            ten; it can start from 51 for a shorter game. Where ten rows would make
            the squares too small for a finger (an iPad held sideways), five rows
            are shown at a time around whoever is moving, with a small map of all
            hundred.

   かえりみち (the way home) is the 20 board walked the other way: both pieces start
   on 20 and count back, one square before the other, to 0 — home. Home has to be
   reached exactly; too many and the piece bounces back off it (the old rule of
   すごろく), at most three times. The numbers stay where they always are; only the
   direction turns round. Saying the number before another is much harder for young
   children than the one after (Sella & Lucangeli 2020), and it is how ひきざん
   counts; 0 is first met as what is left when things go one by one.

   With an adult at the iPad, the child picks the adult's piece from their own
   Pokémon, and on the adult's turn a small card for the adult (not read aloud)
   suggests a question to ask: playing a number game together, with an adult who
   asks, is the version of this game with the clearest evidence (Ribner et al.
   2022; Eason et al. 2021).

   At お正月 (12/26–1/15, the calendar of きせつの ぼうけん) the board is a New
   Year one, as Japanese families have long played すごろく at New Year: red and
   white squares, a kite that flies two ahead, a spinning top that goes round and
   one back, and the first sunrise at the goal. Only the pictures and words
   change — every square does what it always does — and the child can turn it
   back to the usual board.

   Nothing here is a record: no stars, no stickers, no facts, and today's question
   count is untouched. A finished game gives a berry (within the island's daily
   limit); a game played with the companion as the child's piece counts a little
   towards their friendship, and so does each Pokémon that came along. */
const Sugoroku = (() => {
  const PIPS = {
    1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]],
    4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
    6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]
  };
  /* Squares that do something. A jump is more counting on, a step back is counting
     back (the start of くり下がり); a Pokémon square is only a hello in the one-die
     game. None of them lands on another, so one move never sets off a chain. */
  const BOARDS = {
    20: { jump: [3, 12], back: [9, 17], poke: [6, 14] },
    30: { jump: [4, 13, 22], back: [8, 19, 27], poke: [6, 16, 25] },
    /* the adding boards: slides go down a row (+10), ladders up a row (−10); no
       square they reach is itself a slide or a ladder, and 50 (where the short
       hundred game starts) is neither */
    50: { slide: [3, 16, 22, 35], ladder: [19, 28, 44], jump: [], back: [], poke: [] },
    100: { slide: [3, 16, 25, 37, 42, 58, 64, 73, 86], ladder: [19, 28, 34, 49, 55, 69, 78, 91, 97],
      jump: [], back: [], poke: [] }
  };
  /* the adding boards' rows, top to bottom, are the island's places (two rows each
     on the hundred board) */
  const ROW_PLACES = ['sky', 'mountain', 'forest', 'water', 'grass'];
  const PLACE_ICON = { sky: '☁️', mountain: '⛰️', forest: '🌳', water: '💧', grass: '🌼' };
  /* friends for a child who has no Pokémon yet; they follow, but have no hearts */
  const STAND_INS = ['🐣', '🐰', '🐿️', '🦔', '🐢'];
  /* the New Year board's pictures; what each square does is unchanged */
  const NY = { jump: '🪁', back: '🌀', goal: '🌅', start: '🎍' };
  const JUMP = 2, BACK = 1, TEN = 10;
  const HOME_BOUNCES = 3;                  // after this many, the way home stops at 0
  const HAND = 3;                          // cards held
  const MIN_SIDE = 56;                     // px: smaller than this, the hundred board goes five rows at a time
  const BUDDY_BOND = 2;                    // a game together, a little less than a berry
  const FOLLOW_BOND = 1;                   // a Pokémon that came along: one question's worth
  const AUTO_STEP_MS = 620, AUTO_ROLL_MS = 900, AUTO_THINK_MS = 1100;

  let node, statusEl, tipEl, boardEl, dieEl, die2El, cardsEl, tenBtn, mapEl, rollBtn, goBtn, stepBtn,
    playersEl, setupEl, playEl, endEl;
  let opts = { size: 20, rival: 'kazu', dice: 'one', family: '', look: '', way: '', from: 1 };
  let game = null, token = 0, timers = [];

  /** the adding boards open with addition, like「もんだいを だそう」 */
  const sumReady = () => !!(Games.byId.add && (Store.introduced('add', 0) || Store.stars('add', 0) > 0));
  const homeWay = () => opts.way === 'home';
  const modeOf = () => opts.size >= 50 ? 'sum' : opts.dice === 'card' ? 'card' : opts.dice === 'pick' ? 'pick' : 'one';
  /** the direction of travel: up the numbers, or (the way home) down them */
  const baseDir = () => game && game.home ? -1 : 1;
  const goalPos = () => game.home ? 0 : game.size;
  const rowOf = n => n <= 0 ? 0 : Math.floor((n - 1) / 10);
  /** お正月 now, on the seasons' calendar */
  const nyNow = () => { const s = typeof Seasons !== 'undefined' && Seasons.current(); return !!s && s.id === 'newyear'; };
  /** the New Year board: on by itself at お正月, unless the child chose the usual one */
  const nyOn = () => nyNow() && opts.look !== 'plain';
  const nyGreeting = () => {
    const d = typeof Seasons !== 'undefined' && Seasons.date ? Seasons.date() : new Date();
    return d.getMonth() === 0 ? { text: 'あけまして おめでとう！', say: 'あけまして、おめでとう！' }
      : { text: 'よい おとしを！', say: 'よいお年を！' };
  };

  /* ---------------- pieces ---------------- */
  function childPiece(){
    const b = Buddy.info();
    return b ? { label: b.name, make: () => el('img.sg-piece-img', { src: b.image, alt: '', draggable: 'false' }), buddy: b.key }
             : { label: 'きみ', make: () => el('span.sg-piece-emoji', { text: '🧒' }) };
  }
  /** one of the child's own Pokémon, as a picture */
  function pokeInfo(key){
    if (!key || !Store.canBeBuddy(key)) return null;
    const r = PokemonStickers.reward(key);
    return r && r.image ? { key, name: r.name, image: r.image } : null;
  }
  const familyPoke = () => pokeInfo(opts.family);
  const RIVALS = {
    kazu: { label: 'かずぴょん', auto: true, make: () => mascotSVG('happy') },
    family: { label: 'おうちのひと', auto: false, make: () => {
      const p = familyPoke();
      return p ? el('img.sg-piece-img', { src: p.image, alt: '', draggable: 'false' }) : el('span.sg-piece-emoji', { text: '🧑' });
    } }
  };
  /** Pokémon the child could hand the adult: their own, the companion last */
  function ownPokemon(){
    const buddy = Store.buddy();
    const keys = Store.ownedStickerKeys().filter(k => Store.canBeBuddy(k));
    return keys.filter(k => k !== buddy).concat(keys.filter(k => k === buddy)).map(pokeInfo).filter(Boolean);
  }

  /* ---------------- home ---------------- */
  /** the card on the home screen; not before the first adventure has found a start */
  function homeCard(){
    if (Store.round() === 1 && Diagnostic.shouldRun()) return null;
    return el('button.home-quest.adventure-card.sugoroku-card', { type: 'button',
      'aria-label': 'かずの すごろく',
      onclick(){ Sound.sfx.tap(); open(); } },
      el('span.icon', { text: '🎲', 'aria-hidden': 'true' }),
      el('span.copy', null, el('b', { text: 'かずの すごろく' }),
        el('small', { text: nyNow() ? '🎍 おしょうがつの すごろく　かずぴょんや おうちのひとと'
          : 'サイコロで すすもう　かずぴょんや おうちのひとと' })),
      el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
  }

  /* ---------------- timers that die with the game ---------------- */
  let instant = false;          // test seam: run the game's pauses at once
  function later(fn, ms){
    const t = token;
    if (instant){ if (UI.currentName() === 'sugoroku') fn(); return; }
    const id = setTimeout(() => {
      timers = timers.filter(x => x !== id);
      if (t === token && UI.currentName() === 'sugoroku') fn();
    }, ms);
    timers.push(id);
  }
  function stop(){ token++; timers.forEach(clearTimeout); timers = []; }
  /* a test's queued dice do not outlive the game they were meant for */
  function clearQueued(){ pairs.length = 0; forced = null; nowPair = null; }

  /* ---------------- screen ---------------- */
  function build(){
    if (node) return node;
    statusEl = el('div.sg-status', { role: 'status', 'aria-live': 'polite' });
    tipEl = el('div.sg-tip', { hidden: true });
    boardEl = el('div.sg-board');
    dieEl = el('div.sg-die', { 'aria-hidden': 'true', onclick(){ dieTapped(0); } });
    die2El = el('div.sg-die.second', { 'aria-hidden': 'true', hidden: true, onclick(){ dieTapped(1); } });
    cardsEl = el('div.sg-cards', { hidden: true, role: 'group', 'aria-label': 'カード' });
    tenBtn = el('button.btn.sg-ten-btn', { type: 'button', hidden: true, onclick(){ tenTapped(); } },
      el('b', { text: '🔟' }), el('span', { text: '2まいで 10' }));
    mapEl = el('div.sg-map', { hidden: true, 'aria-hidden': 'true' });
    rollBtn = el('button.btn.btn-accent.sg-roll', { type: 'button', onclick(){ humanRoll(); } }, '🎲 サイコロを ふる');
    goBtn = el('button.btn.btn-accent.sg-go', { type: 'button', hidden: true, onclick(){ humanGo(); } }, 'これで すすむ ▶');
    stepBtn = el('button.btn.sg-stepwise', { type: 'button', hidden: true, onclick(){ humanStepwise(); } }, '👣 1つずつ すすむ');
    playersEl = el('div.sg-players');
    setupEl = el('div.sg-setup');
    endEl = el('div.sg-end', { hidden: true });
    playEl = el('div.sg-play', null, statusEl, tipEl, el('div.sg-boardwrap', null, boardEl),
      el('div.sg-bottom', null, playersEl, mapEl,
        el('div.sg-dice', null, dieEl, die2El, cardsEl, tenBtn, rollBtn, goBtn, stepBtn)));
    node = el('div#sugoroku', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
          onclick(){ Sound.sfx.tap(); stop(); game = null; Home.render(); UI.show('home', { replace: true }); } }, '←'),
        el('h2', { text: 'かずの すごろく' }), speakBtn(() => speech())),
      setupEl, playEl, endEl);
    /* the hundred board is shown whole or five rows at a time, by the room there is */
    let resizing = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(resizing);
      resizing = requestAnimationFrame(() => {
        if (game && game.size === 100 && !game.done && !playEl.hidden && pagedBy === null){ measurePaged(); applyWindow(); }
      });
    });
    return UI.register('sugoroku', node);
  }

  function speech(){
    if (!game) return 'すごろくだよ。だれと遊ぶか、どのすごろくにするかを選んで、はじめるを押してね。';
    if (game.done) return game.home ? 'おうちに着いたね。また遊ぼうね。' : 'ゴール！また遊ぼうね。';
    const p = game.players[game.turn];
    if (game.phase === 'choose') return p.label + 'の番。' + (p.auto ? '' : game.mode === 'card'
      ? 'どのカードで進むか、選んでね。カードを触ると、止まるマスが光るよ。'
      : 'どっちのサイコロで進むか、選んでね。サイコロを触ると、止まるマスが光るよ。');
    if (game.phase === 'guess') return p.label + 'の番。' + (p.auto ? '' : '二つのサイコロを合わせた数だけ進むよ。止まるマスを、先にタップしてね。');
    if (game.phase === 'move') return p.label + 'の番。' + (p.auto ? '' : (game.home
      ? '光っているマスを、一つずつタップして、おうちへ帰ろう。' : '光っているマスを、一つずつタップして進もう。')
      + '止まるマスが分かったら、そのマスをタップしても、進めるよ。');
    return p.label + 'の番だよ。' + (p.auto ? '' : 'サイコロを振ってね。');
  }

  function open(){
    build(); stop(); game = null;
    if (opts.size >= 50 && !sumReady()) opts.size = 20;
    renderSetup();
    UI.show('sugoroku');
    Sound.say((nyOn() ? 'お正月の、' : '') + 'すごろくだよ。サイコロを振って、出た数だけ進もう。だれと遊ぶ？', { delay: 160 });
  }

  function renderSetup(){
    clear(setupEl);
    setupEl.hidden = false; playEl.hidden = true; endEl.hidden = true;
    const me = childPiece();
    const option = (on, data, label, icon, say, pickIt) => el('button.btn.sg-option' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), dataset: data,
      onclick(){ Sound.sfx.tap(); pickIt(); renderSetup(); Sound.say(say, { delay: 60 }); }
    }, icon, el('span', { text: label }));
    const choice = (group, value, label, icon, say) => option(opts[group] === value, { group, value: String(value) },
      label, icon, say, () => { opts[group] = value; });
    /* a board: its size, and whether it is the way home */
    const board = (size, way, label, icon, say) => option(opts.size === size && opts.way === way,
      { group: 'size', value: way ? way : String(size) }, label, icon, say, () => { opts.size = size; opts.way = way; });
    const sizes = [
      board(20, '', '20まで', el('b.sg-size', { text: '1→20' }), '20までの、すごろく。'),
      board(30, '', '30まで（ながい）', el('b.sg-size', { text: '1→30' }), '30までの、長いすごろく。'),
      board(20, 'home', 'かえりみち', el('b.sg-size.home', { text: '20→0' }),
        'かえりみちの、すごろく。20から、一つずつ戻って、0のおうちへ帰るよ。')
    ];
    if (sumReady()){
      sizes.push(board(50, '', 'たしざん サイコロ', el('b.sg-size', { text: '1→50' }),
        '50までの、たしざんすごろく。サイコロ二つを、合わせた数だけ進むよ。'));
      sizes.push(board(100, '', '100まで', el('b.sg-size', { text: '1→100' }),
        '100までの、すごろく。サイコロ二つを合わせて、100を目指そう。'));
    }
    const diceRow = opts.size < 50;
    setupEl.append(...[
      el('div.sg-me', null, ...[el('span.sg-piece', null, me.make()),
        el('span', { text: me.buddy ? me.label + 'で すすむよ' : 'きみの コマ' }),
        nyNow() ? lookToggle() : null].filter(Boolean)),
      el('div.sg-question', { text: 'だれと あそぶ？' }),
      el('div.sg-options', null,
        choice('rival', 'kazu', 'かずぴょん', el('span.sg-piece', null, RIVALS.kazu.make()), 'かずぴょんと、遊ぼう。'),
        choice('rival', 'family', 'おうちのひと', el('span.sg-piece', null, RIVALS.family.make()), 'おうちの人と、交代で遊ぼう。')),
      opts.rival === 'family' ? familyPicker() : null,
      el('div.sg-question', { text: 'どの すごろく？' }),
      el('div.sg-options' + (sizes.length > 3 ? '.many' : ''), null, ...sizes),
      diceRow ? el('div.sg-question', { text: 'サイコロは？' }) : null,
      diceRow ? el('div.sg-options', null,
        choice('dice', 'one', '1つ', el('span.sg-dice-icon', { text: '🎲' }), 'サイコロ一つで、遊ぼう。'),
        choice('dice', 'pick', '2つから えらぶ', el('span.sg-dice-icon', { text: '🎲🎲' }),
          'サイコロを二つ振って、どっちで進むか選ぶよ。ポケモンに、ぴったり止まると、ついてくるよ。'),
        choice('dice', 'card', 'カード', el('span.sg-dice-icon', { text: '🃏' }),
          'ポケモンのカードで進むよ。カードのポケモンを数えて、その数だけ進もう。')) : null,
      opts.size === 100 ? el('div.sg-question', { text: 'どこから？' }) : null,
      opts.size === 100 ? el('div.sg-options', null,
        choice('from', 1, '1から', el('b.sg-size', { text: '1→100' }), '1から、100まで。'),
        choice('from', 51, '51から（みじかい）', el('b.sg-size', { text: '51→100' }), '51から、100まで。短いすごろくだよ。')) : null,
      el('button.btn.btn-accent.sg-start-btn', { type: 'button',
        onclick(){ Sound.sfx.tap(); start(); } }, 'はじめる ▶')
    ].filter(Boolean));
  }

  /** at お正月: the New Year board, or the usual one */
  function lookToggle(){
    const on = nyOn();
    return el('button.btn.sg-look' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), 'aria-label': 'おしょうがつの すごろく',
      onclick(){
        Sound.sfx.tap(); opts.look = on ? 'plain' : 'newyear'; renderSetup();
        Sound.say(on ? 'いつもの、すごろく。' : 'お正月の、すごろく！凧が飛んで、ゴールは初日の出だよ。', { delay: 60 });
      }
    }, el('span', { text: NY.start, 'aria-hidden': 'true' }), el('span', { text: 'おしょうがつ' }),
      el('span.sg-look-check', { text: on ? '✓' : '', 'aria-hidden': 'true' }));
  }

  /** the child hands the adult a piece: 🧑, or one of their own Pokémon */
  function familyPicker(){
    const row = el('div.sg-picks', { role: 'group', 'aria-label': 'おうちのひとの コマ' });
    const pickBtn = (value, inner, label, say) => el('button.sg-pick' + (opts.family === value ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(opts.family === value), 'aria-label': label, title: label,
      dataset: { family: value },
      onclick(){ Sound.sfx.tap(); opts.family = value; renderSetup(); Sound.say(say, { delay: 60 }); }
    }, inner);
    row.append(pickBtn('', el('span.sg-piece-emoji', { text: '🧑' }), 'いつもの コマ', 'いつものコマだね。'));
    ownPokemon().forEach(p => row.append(pickBtn(p.key,
      el('img', { src: p.image, alt: '', draggable: 'false', loading: 'lazy' }), p.name, 'おうちの人は、' + p.name + '！')));
    /* the row is drawn again after each pick: keep the picked one in view */
    requestAnimationFrame(() => {
      const sel = $('.sg-pick.selected', row);
      if (sel && row.isConnected) row.scrollLeft = Math.max(0, sel.offsetLeft - (row.clientWidth - sel.offsetWidth) / 2);
    });
    return el('div.sg-family', null,
      el('div.sg-question.small', { text: 'おうちのひとの コマを えらんであげよう' }), row);
  }

  /* ---------------- the game ---------------- */
  /** `more` (tests, and the setup's own choices): { way: '' | 'home', from: 1 | 51 } */
  function start(size, rival, dice, family, more){
    stop();
    if (size) opts.size = size;
    if (rival) opts.rival = rival;
    if (dice) opts.dice = dice;
    if (family !== undefined) opts.family = family || '';
    if (more){
      if (more.way !== undefined) opts.way = more.way || '';
      if (more.from !== undefined) opts.from = more.from === 51 ? 51 : 1;
    } else if (size){
      opts.way = '';                      // a board asked for by its size alone is the usual way up
    }
    if (opts.size >= 50 && !sumReady()) opts.size = 20;
    if (homeWay()) opts.size = 20;
    const me = childPiece(), r = RIVALS[opts.rival] || RIVALS.kazu;
    const mode = modeOf();
    const home = homeWay() && mode !== 'sum';
    const at = home ? opts.size : opts.size === 100 && opts.from === 51 ? 50 : 0;
    game = {
      size: opts.size, mode, home, startAt: at, marks: BOARDS[opts.size] || BOARDS[20], ny: nyOn(),
      players: [
        { id: 'child', label: me.label === 'きみ' ? 'きみ' : me.label, auto: false, pos: at, make: me.make, buddy: me.buddy || '', parade: [], bounces: 0 },
        { id: opts.rival, label: r.label, auto: r.auto, pos: at, make: r.make, parade: [], bounces: 0 }
      ],
      turn: 0, phase: 'roll', die: 0, dice: [], chosen: -1, left: 0, dir: home ? -1 : 1, used: 0, finish: [], done: false, rewarded: null,
      hinted: false, misses: 0, pokes: {}, tips: 0, follow: [], paged: false, top: 0, deck: [], discard: []
    };
    placePokemon();
    if (mode === 'card') dealCards();
    setupEl.hidden = true; playEl.hidden = false; endEl.hidden = true;
    dieEl.hidden = mode === 'card';
    die2El.hidden = mode === 'one' || mode === 'card';
    cardsEl.hidden = mode !== 'card';
    tenBtn.hidden = true;
    playEl.classList.toggle('two-dice', mode !== 'one');
    playEl.classList.toggle('cards', mode === 'card');
    playEl.classList.toggle('ny', game.ny);
    drawBoard(); drawPlayers(); paintDice();
    beginTurn(true);
  }

  /* ---------------- who waits where ---------------- */
  function placePokemon(){
    const g = game, m = g.marks;
    if (g.mode === 'one'){
      m.poke.forEach(n => { g.pokes[n] = pokeFor(n); });
      return;
    }
    const busy = new Set([1, g.size, g.startAt].concat(m.jump, m.back, m.slide || [], m.ladder || []));
    const buddy = Store.buddy();
    const pool = shuffle(ownPokemon().filter(p => p.key !== buddy));
    const stand = shuffle(STAND_INS.slice());
    const next = place => {
      if (place){
        /* the Pokémon the child put in this place on their island, first */
        const w = Store.stickerWorld();
        const here = pool.filter(p => { const at = w.items[p.key]; return at && StickerWorld.placeAt(w.background, at.x, at.y) === place; });
        if (here.length){ const p = pick(here); pool.splice(pool.indexOf(p), 1); return p; }
      }
      if (pool.length) return pool.shift();
      return { key: '', name: '', emoji: stand.shift() || '⭐' };
    };
    if (g.mode === 'sum'){
      const rows = g.size / 10;
      for (let row = rowOf(g.startAt + 1); row < rows; row++){
        const free = range(row * 10 + 1, row * 10 + 10).filter(n => !busy.has(n));
        g.pokes[pick(free)] = next(placeOfRow(row));
      }
    } else {
      const count = g.size >= 30 ? 4 : 3;
      const free = shuffle(range(2, g.size - 1).filter(n => !busy.has(n)));
      /* spread out: no two right next to each other */
      const chosen = [];
      for (const n of free){
        if (chosen.length >= count) break;
        if (chosen.every(c => Math.abs(c - n) > 1)) chosen.push(n);
      }
      chosen.forEach(n => { g.pokes[n] = next(null); });
    }
  }
  /** the island place a row of an adding board belongs to */
  const placeOfRow = row => ROW_PLACES[Math.floor(row * ROW_PLACES.length / (game.size / 10))];

  function markOf(n){
    const m = game.marks;
    if (m.jump.includes(n)) return 'jump';
    if (m.back.includes(n)) return 'back';
    if (m.slide && m.slide.includes(n)) return 'slide';
    if (m.ladder && m.ladder.includes(n)) return 'ladder';
    if (game.mode === 'one') return m.poke.includes(n) ? 'poke' : '';
    return game.pokes[n] ? 'poke' : '';
  }
  const joins = () => game.mode !== 'one';
  /** a Pokémon the child already has, the same one on the same square all game */
  function pokeFor(n){
    const owned = Store.ownedStickerKeys().filter(k => Store.canBeBuddy(k));
    const k = owned.length ? owned[(n * 7 + owned.length) % owned.length] : '';
    const r = k ? PokemonStickers.reward(k) : null;
    return r && r.image ? { key: k, name: r.name, image: r.image } : null;
  }
  const pokeArt = (p, cls) => p.image ? el('img.' + cls, { src: p.image, alt: '', draggable: 'false' })
    : el('span.' + cls + '.emoji', { text: p.emoji || '⭐', 'aria-hidden': 'true' });

  /* The arrow on a square says which way the numbers go: ⏩ to bigger ones, ⏪ to
     smaller. On the way home a jump goes on towards 0 (⏪) and a step back goes
     away from it (⏩). */
  const arrowOf = numberDir => numberDir > 0 ? '⏩' : '⏪';
  const markDir = mark => mark === 'jump' ? baseDir() : -baseDir();
  function squareMark(n){
    const mark = markOf(n), goal = n === game.size && !game.home, poke = game.pokes[n];
    if (goal) return el('span.sg-mark', { text: game.ny ? NY.goal : '🏁', 'aria-hidden': 'true' });
    if (game.home && n === game.size) return el('span.sg-mark', { text: '🚩', 'aria-hidden': 'true' });
    /* on the New Year board the picture comes first and the arrow, which says what
       the square does, stays underneath it */
    if (game.ny && (mark === 'jump' || mark === 'back'))
      return el('span.sg-mark.ten.ny', { 'aria-hidden': 'true' }, NY[mark], el('small', { text: arrowOf(markDir(mark)) }));
    if (mark === 'jump' || mark === 'back') return el('span.sg-mark', { text: arrowOf(markDir(mark)), 'aria-hidden': 'true' });
    if (mark === 'slide') return el('span.sg-mark.ten', { 'aria-hidden': 'true' }, '⬇️', el('small', { text: '+10' }));
    if (mark === 'ladder') return el('span.sg-mark.ten', { 'aria-hidden': 'true' }, '⬆️', el('small', { text: '−10' }));
    if (poke) return pokeArt(poke, 'sg-poke');
    return mark === 'poke' && !joins() ? el('span.sg-mark', { text: '⭐', 'aria-hidden': 'true' }) : null;
  }
  function squareLabel(n){
    const mark = markOf(n), poke = game.pokes[n];
    if (game.home && n === game.size) return n + '　スタート';
    return n + (n === game.size && !game.home ? '　ゴール' + (game.ny ? '　はつひので' : '')
      : mark === 'jump' ? (game.ny ? '　たこあげ' : game.home ? '　ちかみち' : '') + '　2つ すすむ マス'
      : mark === 'back' ? (game.ny ? '　こま' : game.home ? '　わすれもの' : '') + '　1つ もどる マス'
      : mark === 'slide' ? '　すべりだい　10 すすむ' : mark === 'ladder' ? '　はしご　10 もどる'
      : poke && poke.name ? '　' + poke.name + 'が いる' : '');
  }

  function startPad(){
    const g = game;
    if (g.home){
      /* the way home: 0 is home, and it is a square to step on like the others */
      return el('button.sg-startpad.home', { type: 'button', dataset: { n: '0', row: '0' }, 'aria-label': '0　おうち',
        onclick(){ squareTapped(0); } },
        el('span.sg-label.zero', { text: '0 おうち' }),
        el('span.sg-ny-deco', { text: '🏠', 'aria-hidden': 'true' }), el('span.sg-here'));
    }
    return el('div.sg-startpad', { dataset: { n: '0', row: '0' } }, ...[el('span.sg-label', { text: 'スタート' }),
      g.ny ? el('span.sg-ny-deco', { text: NY.start, 'aria-hidden': 'true' }) : null, el('span.sg-here')].filter(Boolean));
  }
  /** beside each row of the hundred board: how many tens came before it */
  function tensCell(k){
    return el('div.sg-tens', { dataset: { row: String(k) }, role: 'img', 'aria-label': '10が ' + k + 'つ　' + (k * 10) },
      el('span.sg-rods', null, ...Array.from({ length: k }, () => el('span.sg-rod'))),
      el('span.sg-tens-num', { text: String(k * 10), 'aria-hidden': 'true' }));
  }

  function drawBoard(){
    const g = game;
    clear(boardEl);
    boardEl.style.setProperty('--sg-rows', String(g.size / 10));
    boardEl.classList.toggle('sum', g.mode === 'sum');
    boardEl.classList.toggle('hundred', g.size === 100);
    boardEl.classList.toggle('home', !!g.home);
    boardEl.classList.toggle('ny', !!g.ny);
    boardEl.classList.remove('paged');
    const grid = el('div.sg-grid');
    for (let n = 1; n <= g.size; n++){
      const mark = markOf(n), goal = n === g.size && !g.home;
      const row = g.mode === 'sum' ? placeOfRow(rowOf(n)) : '';
      const sq = el('button.sg-sq' + (mark ? '.' + mark : '') + (goal ? '.goal' : '') + (n % 5 === 0 ? '.five' : '')
        + (row ? '.row-' + row : '') + (g.home && n === g.size ? '.homestart' : ''), {
        type: 'button', dataset: { n: String(n) }, 'aria-label': squareLabel(n),
        onclick(){ squareTapped(n); }
      },
        el('span.sg-num', { text: String(n) }),
        row && n % 10 === 1 ? el('span.sg-place', { text: PLACE_ICON[row], 'aria-hidden': 'true' }) : null,
        squareMark(n),
        el('span.sg-here'));
      grid.append(sq);
    }
    if (g.size === 100){
      const lead = el('div.sg-lead', null, startPad());
      for (let k = 1; k < 10; k++) lead.append(tensCell(k));
      boardEl.append(lead, grid);
    } else {
      boardEl.append(startPad(), grid);
    }
    if (g.size === 100) measurePaged();
    applyWindow();
    placePieces();
  }
  const cellOf = n => n === 0 ? $('.sg-startpad', boardEl) : $('.sg-sq[data-n="' + n + '"]', boardEl);
  /** a square whose Pokémon has gone along with someone */
  function redrawSquare(n){
    const sq = cellOf(n);
    if (!sq || !sq.classList.contains('sg-sq')) return;
    $$('.sg-poke, .sg-mark', sq).forEach(x => x.remove());
    sq.classList.toggle('poke', markOf(n) === 'poke');
    const mark = squareMark(n);
    if (mark) sq.insertBefore(mark, $('.sg-here', sq));
    sq.setAttribute('aria-label', squareLabel(n));
  }

  /* ---------------- the hundred board, five rows at a time ---------------- */
  let pagedBy = null;            // test seam: force five rows at a time (true) or the whole board (false)
  function measurePaged(){
    const g = game;
    if (pagedBy !== null){ g.paged = pagedBy; return; }
    boardEl.classList.remove('paged');
    boardEl.style.setProperty('--sg-rows', '10');
    $$('.off', boardEl).forEach(x => x.classList.remove('off'));
    const sq = $('.sg-sq', boardEl), w = sq ? sq.getBoundingClientRect().width : 0;
    g.paged = w > 0 && w < MIN_SIDE;
  }
  /** show the five rows around whoever is moving (from the row before theirs) */
  function applyWindow(){
    const g = game;
    if (!g || g.size !== 100 || !g.paged){
      if (g && g.size === 100){ boardEl.style.setProperty('--sg-rows', '10'); $$('.off', boardEl).forEach(x => x.classList.remove('off')); }
      boardEl.classList.remove('paged');
      mapEl.hidden = true;
      return;
    }
    const p = g.players[g.turn];
    const top = Math.max(0, Math.min(5, rowOf(p.pos) - 1));
    g.top = top;
    boardEl.classList.add('paged');
    boardEl.style.setProperty('--sg-rows', '5');
    $$('.sg-sq', boardEl).forEach(sq => { const r = rowOf(Number(sq.dataset.n)); sq.classList.toggle('off', r < top || r > top + 4); });
    $$('.sg-lead > *', boardEl).forEach(c => { const r = Number(c.dataset.row); c.classList.toggle('off', r < top || r > top + 4); });
    mapEl.hidden = false;
    drawMap();
  }
  /** all hundred squares, small: the rows on show, and where each piece is */
  function drawMap(){
    const g = game;
    if (!g || !g.paged || mapEl.hidden) return;
    clear(mapEl);
    for (let n = 1; n <= 100; n++){
      const r = rowOf(n), who = g.players.map((p, i) => p.pos === n ? '.p' + i : '').join('');
      mapEl.append(el('span' + (r >= g.top && r <= g.top + 4 ? '.win' : '') + who));
    }
  }

  function placePieces(){
    $$('.sg-piece.on-board', boardEl).forEach(x => x.remove());
    game.players.forEach((p, i) => {
      const cell = cellOf(p.pos);
      if (!cell) return;
      $('.sg-here', cell).append(el('span.sg-piece.on-board.p' + i + (i === game.turn && !game.done ? '.now' : ''),
        { 'aria-label': p.label + ' ' + (p.pos || (game.home ? 'おうち' : 'スタート')) }, p.make()));
    });
    if (game.size === 100){
      const reached = game.players[0].pos;
      $$('.sg-tens', boardEl).forEach(c => c.classList.toggle('got', reached >= Number(c.dataset.row) * 10));
      drawMap();
    }
  }

  function drawPlayers(){
    clear(playersEl);
    game.players.forEach((p, i) => playersEl.append(el('div.sg-player' + (i === game.turn && !game.done ? '.now' : ''), null,
      ...[
        el('span.sg-piece', null, p.make()),
        el('span.sg-pname', { text: p.label }),
        p.parade.length ? el('span.sg-parade', { 'aria-label': p.parade.length + 'ひき ついてきた' },
          ...p.parade.map(x => pokeArt(x, 'sg-follower'))) : null,
        game.finish.includes(i) ? el('span.sg-rank', { text: (game.finish.indexOf(i) + 1) + (game.home ? 'ばんに おうち' : 'ばん ゴール') }) : null
      ].filter(Boolean))));
  }

  /* ---------------- dice ---------------- */
  function paintDie(box, n, used, cls){
    clear(box);
    box.className = 'sg-die' + (box === die2El ? ' second' : '') + (cls ? ' ' + cls : '');
    box.classList.toggle('blank', !n);
    const spots = PIPS[n] || [];
    let k = 0;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++){
      const on = spots.some(p => p[0] === c && p[1] === r);
      const spent = on && k < (used || 0);
      if (on) k++;
      box.append(el('span.fdot' + (on ? '.on' : '') + (spent ? '.spent' : '')));
    }
  }
  /** what each die shows now: rolled, chosen, or partly walked */
  function paintDice(){
    const g = game, d = g.dice;
    if (g.extra){ if (g.mode === 'card') dieEl.hidden = false; return drawExtra(); }
    if (g.mode === 'card') return paintCards();
    if (g.mode === 'one') return paintDie(dieEl, g.die, g.used);
    if (!d.length){ paintDie(dieEl, 0); paintDie(die2El, 0); return; }
    if (g.mode === 'pick'){
      const live = g.phase === 'choose' && !g.players[g.turn].auto;
      [dieEl, die2El].forEach((box, i) => paintDie(box, d[i],
        g.chosen === i && g.phase !== 'choose' ? g.used : 0,
        (g.chosen === i ? 'chosen' : g.chosen !== -1 && g.phase !== 'choose' ? 'unused' : '') + (live ? ' pickable' : '')));
      return;
    }
    /* adding: the bigger die is walked first, then the smaller one */
    const big = d[0] >= d[1] ? 0 : 1, small = 1 - big;
    const usedBig = Math.min(g.used, d[big]), usedSmall = Math.max(0, g.used - d[big]);
    paintDie(big === 0 ? dieEl : die2El, d[big], usedBig, 'big');
    paintDie(small === 0 ? dieEl : die2El, d[small], usedSmall, '');
  }
  function syncDieRoles(){
    const pickable = game && game.mode === 'pick' && game.phase === 'choose' && !game.players[game.turn].auto;
    [dieEl, die2El].forEach((box, i) => {
      if (pickable){ box.setAttribute('role', 'button'); box.setAttribute('tabindex', '0');
        box.setAttribute('aria-label', 'サイコロ ' + game.dice[i]); box.removeAttribute('aria-hidden'); }
      else { box.removeAttribute('role'); box.removeAttribute('tabindex'); box.removeAttribute('aria-label'); box.setAttribute('aria-hidden', 'true'); }
    });
  }

  /* ---------------- cards ---------------- */
  /* Thirty cards, 1–10 three times over, each showing one of the child's own
     Pokémon that many times. Drawn from the top; the used ones are shuffled back
     in when the pile runs out. */
  function dealCards(){
    const g = game;
    const pool = shuffle(ownPokemon());
    const friends = pool.length ? pool : shuffle(STAND_INS.slice()).map(e => ({ key: '', name: '', emoji: e }));
    const values = shuffle([].concat(...[0, 1, 2].map(() => range(1, 10))));
    g.deck = values.map((n, i) => ({ n, poke: friends[i % friends.length] }));
    g.discard = [];
    g.players.forEach(p => { p.hand = []; for (let i = 0; i < HAND; i++) p.hand.push(drawCard()); p.played = null; });
  }
  function drawCard(){
    const g = game;
    if (!g.deck.length){ g.deck = shuffle(g.discard); g.discard = []; }
    return g.deck.shift() || { n: 1, poke: { key: '', name: '', emoji: '⭐' } };
  }
  /** the cards played last turn go, and new ones are drawn in their place */
  function refillHand(p){
    if (!p.played) return;
    p.played.forEach(i => { if (p.hand[i]) game.discard.push(p.hand[i]); p.hand[i] = drawCard(); });
    p.played = null;
  }
  /** two cards in the hand that make 10, or null */
  function tenPairOf(hand){
    for (let i = 0; i < hand.length; i++) for (let j = i + 1; j < hand.length; j++)
      if (hand[i] && hand[j] && hand[i].n + hand[j].n === 10) return [i, j];
    return null;
  }
  /** a card's face: its Pokémon five to a row, like a ten frame, and its numeral */
  function cardFace(c, spent){
    const frame = el('span.sg-card-frame');
    for (let k = 0; k < 10; k++){
      const cell = el('span.sg-card-cell');
      if (k < c.n){
        const art = pokeArt(c.poke, 'sg-card-art');
        if (k < spent) art.classList.add('spent');
        cell.append(art);
      }
      frame.append(cell);
    }
    return [frame, el('b.sg-card-num', { text: String(c.n) })];
  }
  function paintCards(){
    const g = game, p = g.players[g.turn];
    dieEl.hidden = true; die2El.hidden = true;
    clear(cardsEl);
    if (!p.hand) return;
    const human = !p.auto && !g.done, choosing = g.phase === 'choose';
    const chosen = g.chosen === 'ten' ? (g.tenPair || []) : g.chosen !== -1 ? [g.chosen] : [];
    let usedLeft = g.phase === 'move' ? g.used : 0;
    p.hand.forEach((c, i) => {
      if (!c) return;
      const on = chosen.includes(i);
      const face = human || (on && g.phase !== 'roll');
      let spent = 0;
      if (on && g.phase === 'move'){ spent = Math.min(c.n, usedLeft); usedLeft -= spent; }
      const name = c.poke.name ? c.poke.name + 'が ' + hikiText(c.n) : c.n;
      cardsEl.append(el('button.sg-card' + (face ? '' : '.back') + (on ? '.chosen' : '')
        + (!on && chosen.length && !choosing ? '.unused' : '') + (human && choosing ? '.pickable' : ''), {
        type: 'button', dataset: { i: String(i), n: String(c.n) }, disabled: !(human && choosing),
        'aria-label': face ? 'カード ' + name : 'カード', 'aria-pressed': String(on),
        onclick(){ cardTapped(i); }
      }, ...(face ? cardFace(c, spent) : [el('span.sg-card-backface', { text: '🃏', 'aria-hidden': 'true' })])));
    });
    const pair = tenPairOf(p.hand);
    tenBtn.hidden = !(human && choosing && pair);
    tenBtn.classList.toggle('chosen', g.chosen === 'ten');
    tenBtn.setAttribute('aria-pressed', String(g.chosen === 'ten'));
  }
  function cardTapped(i){
    const g = game;
    if (!g || g.done || g.mode !== 'card' || g.phase !== 'choose' || g.players[g.turn].auto) return;
    const p = g.players[g.turn];
    if (!p.hand[i]) return;
    Sound.sfx.tap();
    preview(i);
  }
  function tenTapped(){
    const g = game;
    if (!g || g.done || g.mode !== 'card' || g.phase !== 'choose' || g.players[g.turn].auto) return;
    if (!tenPairOf(g.players[g.turn].hand)) return;
    Sound.sfx.tap();
    preview('ten');
  }

  function setStatus(text){ statusEl.textContent = text; }
  function showButtons(){
    const g = game, p = g && g.players[g.turn], human = g && !g.done && p && !p.auto;
    rollBtn.hidden = !human || g.phase === 'choose' || g.phase === 'guess' || (g && g.mode === 'card');
    rollBtn.disabled = !(human && g.phase === 'roll');
    goBtn.hidden = !(human && g.phase === 'choose');
    goBtn.disabled = !(g && g.chosen !== -1);
    stepBtn.hidden = !(human && g.phase === 'guess');
    syncDieRoles();
  }

  /* ---------------- a card for the adult ---------------- */
  /* On the adult's own turn only, and never read out: it is for the adult to ask,
     not for the app to say. One per turn, not the same one twice running. */
  function tipFor(){
    const g = game, me = g.players[0], them = g.players[g.turn];
    const out = [];
    if (g.mode === 'pick' && g.phase === 'choose')
      return '『どっちの サイコロが いい？ なんで？』と きいてみて';
    if (g.mode === 'card' && g.phase === 'choose')
      return '『どの カードに する？ ポケモンは なんびき？』と きいてみて';
    if (g.mode === 'sum' && g.phase === 'guess' && g.dice.length)
      return '『' + g.dice[0] + 'と ' + g.dice[1] + 'で いくつ？ どうやって かぞえた？』と きいてみて';
    if (g.tipText) return g.tipText;
    if (g.home){
      out.push('『おうちまで あと いくつ？』と きいてみて');
      if (them.pos < g.size) out.push('『いま なんばん？ 1つ まえの かずは？』と きいてみて');
      if (me.pos !== them.pos) out.push('『どっちが おうちに ちかい？ いくつ ちがう？』と きいてみて');
      return (g.tipText = out[g.tips++ % out.length]);
    }
    out.push('サイコロを ふったら、すすむ まえに『どこに とまると おもう？』と きいてみて');
    if (them.pos > 0) out.push('『おうちのひとは いま なんばん？』と きいてみて', '『ゴールまで あと いくつ？』と きいてみて');
    if (me.pos !== them.pos && me.pos > 0 && them.pos > 0)
      out.push('『どっちが さきに いる？ いくつ ちがう？』と きいてみて');
    const cand = Object.keys(g.pokes).filter(n => g.pokes[n] && g.pokes[n].name);
    if (cand.length) out.push('『' + g.pokes[cand[0]].name + 'まで あと いくつ？』と きいてみて');
    if (g.size >= 50) out.push('『つぎの だんの はじめは なんばん？』と きいてみて');
    if (g.size === 100) out.push('『10が いくつで ' + Math.min(90, (rowOf(them.pos) + 1) * 10) + '？』と きいてみて');
    return (g.tipText = out[g.tips++ % out.length]);
  }
  function showTip(){
    const g = game, p = g && g.players[g.turn];
    const on = !!(g && !g.done && p && p.id === 'family' && !p.auto);
    tipEl.hidden = !on;
    if (!on) return;
    clear(tipEl).append(el('b', { text: 'おうちのかたへ' }), el('span', { text: tipFor() }));
  }

  /* ---------------- a turn ---------------- */
  function beginTurn(first){
    if (!game || game.done) return;
    const g = game, p = g.players[g.turn];
    g.phase = 'roll'; g.left = 0; g.used = 0; g.extra = null; g.dice = []; g.chosen = -1; g.die = 0; g.tenPair = null;
    g.misses = 0; g.tipText = null; g.walking = false; g.walkTo = 0; g.dir = baseDir();
    if (g.mode === 'card'){ refillHand(p); g.phase = 'choose'; }
    applyWindow();
    placePieces(); drawPlayers();
    clearNext(); clearPath();
    paintDice(); showButtons(); showTip();
    const hello = first ? 'はじめよう！' + (g.home ? 'おうちへ帰るよ。数を、一つずつ戻ろう。' : '') : '';
    if (g.mode === 'card'){
      setStatus(p.auto ? p.label + 'の ばん' : p.label + 'の ばん　どの カードで すすむ？');
      Sound.say(hello + p.label + 'の番。' + (p.auto ? '' : 'どのカードで進む？カードを触ると、止まるマスが光るよ。'), { delay: 120 });
      if (p.auto) later(() => autoCard(), AUTO_ROLL_MS + (first ? 900 : 0));
      return;
    }
    setStatus(p.auto ? p.label + 'の ばん' : p.label + 'の ばん　サイコロを ふろう');
    Sound.say(hello + p.label + 'の番。' + (p.auto ? '' : 'サイコロを振ってね。'), { delay: 120 });
    if (p.auto) later(() => roll(), AUTO_ROLL_MS + (first ? 900 : 0));
  }

  let forced = null, nowPair = null;        // test seams: the roll being made now
  const pairs = [];                         // test seam: later rolls, in order
  function humanRoll(){
    if (!game || game.done || game.phase !== 'roll' || game.players[game.turn].auto) return;
    Sound.sfx.tap();
    roll();
  }
  const d6 = () => 1 + Math.floor(Math.random() * 6);
  function roll(){
    if (!game || game.phase !== 'roll') return;
    game.phase = 'rolling';
    showButtons();
    const two = game.mode !== 'one';
    const pair = nowPair || pairs.shift() || (forced ? [forced, forced] : null);
    const result = two ? (pair ? pair.slice(0, 2) : [d6(), d6()]) : [forced || d6()];
    forced = null; nowPair = null;
    let spins = 0;
    const spin = () => {
      if (!instant && spins++ < 6){
        paintDie(dieEl, d6()); if (two) paintDie(die2El, d6());
        Sound.sfx.count(spins); later(spin, 70); return;
      }
      game.dice = result; game.die = result[0]; game.used = 0; game.dir = baseDir();
      [dieEl, die2El].forEach(b => { b.classList.remove('landed'); });
      if (game.mode === 'one') rolledOne();
      else if (game.mode === 'pick') rolledPick();
      else rolledSum();
      [dieEl, two ? die2El : null].forEach(b => { if (b){ void b.offsetWidth; b.classList.add('landed'); } });
    };
    later(spin, 40);
  }

  function rolledOne(){
    const g = game, n = g.dice[0], p = g.players[g.turn];
    g.left = n; g.phase = 'move';
    paintDice(); showButtons();
    /* the die is not read out for the child: the dots are there to be seen */
    if (p.auto){ Sound.say(numKana(n) + '！', { delay: 40 }); later(autoStep, AUTO_STEP_MS + 300); }
    else { setStatus('ひかっている マスから 1つずつ タップ'); showNext(); }
  }

  /* ---- where a move goes ---- */
  /** the squares a move of n steps passes over, in order (bouncing off home) */
  function pathOf(p, n){
    const g = game, out = [];
    let pos = p.pos, d = baseDir(), b = p.bounces || 0;
    for (let i = 0; i < n; i++){
      pos += d;
      out.push(pos);
      if (!g.home && pos >= g.size) break;
      if (g.home && pos === 0){
        if (i === n - 1 || b >= HOME_BOUNCES) break;
        b++; d = 1;
      }
    }
    return out;
  }
  const landOf = n => { const p = game.players[game.turn], path = pathOf(p, n); return path.length ? path[path.length - 1] : p.pos; };
  /** how far a choice would take the player: a die, a card, or two cards that make 10 */
  function choiceValue(i){
    const g = game, p = g.players[g.turn];
    if (g.mode === 'card') return i === 'ten' ? 10 : (p.hand[i] ? p.hand[i].n : 0);
    return g.dice[i];
  }

  /* ---- two dice, one chosen ---- */
  function rolledPick(){
    const g = game, p = g.players[g.turn];
    g.phase = 'choose'; g.chosen = -1;
    paintDice(); showButtons(); showTip();
    if (p.auto){
      Sound.say(numKana(g.dice[0]) + 'と、' + numKana(g.dice[1]) + '！', { delay: 40 });
      const i = autoChoice([0, 1]);
      later(() => { preview(i, true); later(() => commit(i), AUTO_THINK_MS); }, 700);
      return;
    }
    setStatus('どっちの サイコロで すすむ？ さわって みてね');
    Sound.say('どっちで進む？サイコロを触ると、止まるマスが光るよ。', { delay: 80 });
  }
  /** かずぴょん likes a Pokémon square (and, on the way home, landing on 0), but not every time */
  function autoChoice(ids){
    const g = game, lands = ids.map(id => landOf(choiceValue(id)));
    const among = test => ids.filter((id, k) => test(lands[k]));
    if (g.home){
      const exact = ids.filter(id => { const p = g.players[g.turn], path = pathOf(p, choiceValue(id));
        return path.length && path[path.length - 1] === 0 && !path.slice(0, -1).includes(0); });
      if (exact.length && Math.random() < .9) return exact[0];
    }
    const good = among(n => g.pokes[n]);
    if (good.length && good.length < ids.length && Math.random() < .65) return pick(good);
    const ok = among(n => markOf(n) !== 'back');
    if (ok.length && ok.length < ids.length && Math.random() < .6) return pick(ok);
    if (g.mode === 'pick' && g.dice[0] === g.dice[1]) return 0;
    return pick(ids);
  }
  function autoCard(){
    const g = game;
    if (!g || g.done || g.mode !== 'card' || g.phase !== 'choose') return;
    const p = g.players[g.turn];
    const ids = p.hand.map((c, i) => c ? i : -1).filter(i => i >= 0);
    if (tenPairOf(p.hand) && Math.random() < .5) ids.push('ten');
    const id = autoChoice(ids);
    Sound.say(id === 'ten' ? '二枚で、十！' : 'カードの、' + numKana(choiceValue(id)) + '！', { delay: 40 });
    later(() => { preview(id, true); later(() => commit(id), AUTO_THINK_MS); }, 700);
  }
  function dieTapped(i){
    const g = game;
    if (!g || g.done || g.mode !== 'pick' || g.phase !== 'choose' || g.players[g.turn].auto) return;
    Sound.sfx.tap();
    preview(i);
  }
  function clearPath(){ $$('.path, .land', boardEl).forEach(x => x.classList.remove('path', 'land')); }
  /** light the squares a choice would cover and the one it would stop on */
  function preview(i, quiet){
    const g = game, p = g.players[g.turn];
    g.chosen = i;
    g.tenPair = i === 'ten' ? tenPairOf(p.hand || []) : null;
    const path = pathOf(p, choiceValue(i)), land = path.length ? path[path.length - 1] : p.pos;
    clearPath();
    path.slice(0, -1).forEach(n => { const sq = cellOf(n); if (sq) sq.classList.add('path'); });
    const sq = cellOf(land);
    if (sq) sq.classList.add('land');
    paintDice(); showButtons();
    const poke = g.pokes[land], mark = markOf(land);
    const bounced = g.home && path.slice(0, -1).includes(0);
    const atGoal = land === goalPos() && !bounced;
    const what = atGoal ? (g.home ? 'おうち！ ぴったり' : 'ゴール！') : bounced ? 'おうちで はねかえる'
      : poke ? (poke.name ? poke.name + 'の ところ！' : 'なかまの ところ！')
      : mark === 'jump' ? (g.ny ? 'たこあげの マス' : g.home ? 'ちかみちの マス' : 'ジャンプの マス')
      : mark === 'back' ? (g.ny ? 'こまの マス' : g.home ? 'わすれものの マス' : 'もどる マス') : '';
    if (!p.auto) setStatus(land + 'に とまるよ' + (what ? '　' + what : '') + '　これで いい？');
    if (!quiet) Sound.say(numKana(land) + '。' + (atGoal ? (g.home ? 'おうちに、ぴったりだよ。' : 'ゴールだよ。')
      : bounced ? 'おうちで、はね返るよ。'
      : poke && poke.name ? poke.name + 'のところだよ。'
      : mark === 'back' ? (g.ny ? 'こまのマス。' : g.home ? 'わすれもののマス。' : '戻るマスだよ。')
      : mark === 'jump' ? (g.ny ? '凧揚げのマス。' : g.home ? 'ちかみちのマス。' : 'ジャンプのマスだよ。') : ''), { delay: 40, rate: 1.05 });
  }
  function humanGo(){
    const g = game;
    if (!g || g.phase !== 'choose' || g.chosen === -1 || g.players[g.turn].auto) return;
    Sound.sfx.tap();
    commit(g.chosen);
  }
  function commit(i){
    const g = game;
    if (!g || g.phase !== 'choose') return;
    const p = g.players[g.turn];
    g.chosen = i; g.die = choiceValue(i); g.left = g.die; g.used = 0; g.dir = baseDir();
    if (g.mode === 'card') p.played = i === 'ten' ? (tenPairOf(p.hand) || []).slice() : [i];
    g.phase = 'move';
    clearPath(); paintDice(); showButtons(); showTip();
    if (p.auto) later(autoStep, AUTO_STEP_MS);
    else { setStatus('ひかっている マスから 1つずつ タップ'); showNext(); }
  }

  /* ---- two dice, added ---- */
  function rolledSum(){
    const g = game, p = g.players[g.turn], total = g.dice[0] + g.dice[1];
    g.die = total; g.left = total;
    if (p.auto){
      g.phase = 'move';
      paintDice(); showButtons();
      Sound.say(numKana(g.dice[0]) + 'と' + numKana(g.dice[1]) + 'で、' + numKana(total) + '！', { delay: 40 });
      later(autoStep, AUTO_STEP_MS + 500);
      return;
    }
    g.phase = 'guess';
    paintDice(); showButtons(); showTip();
    setStatus('とまる マスは どこかな？ さきに タップ！');
    Sound.say('二つのサイコロで、どこに止まるかな？止まるマスを、タップしてね。', { delay: 80 });
  }
  function guessTapped(n){
    const g = game, p = g.players[g.turn], target = landOf(g.die);
    if (n <= p.pos){ Sound.sfx.wrong(); Sound.say('今いるマスより、先だよ。', { delay: 40 }); return; }
    if (n === target){
      Sound.sfx.correct();
      g.phase = 'move'; g.walking = true;
      showButtons(); showTip();
      setStatus(n + '！ あたり');
      Sound.say(numKana(n) + '！当たり！', { delay: 0 });
      return later(autoStep, AUTO_STEP_MS);
    }
    g.misses++;
    Sound.sfx.wrong();
    const sq = cellOf(n);
    if (sq){ sq.classList.remove('nudge'); void sq.offsetWidth; sq.classList.add('nudge'); }
    biggerFirst(true);
  }
  function humanStepwise(){
    const g = game;
    if (!g || g.phase !== 'guess' || g.players[g.turn].auto) return;
    Sound.sfx.tap();
    biggerFirst(false);
  }
  /* The bigger die is walked for the child, number by number; the rest they count
     on themselves from where it stopped. Seeing「5, 6, 7, 8, 9」and then tapping
     「10, 11, 12」is the start-from-the-bigger-number way of adding. */
  function biggerFirst(missed){
    const g = game, big = Math.max(g.dice[0], g.dice[1]), small = Math.min(g.dice[0], g.dice[1]);
    g.phase = 'move'; g.walking = true; g.walkTo = big;
    showButtons(); showTip();
    setStatus('おおきい サイコロの ' + big + ' から すすむよ');
    Sound.say((missed ? 'おしい！' : '') + '大きいサイコロの、' + numKana(big) + 'から進むよ。そのあと、' + numKana(small) + 'つ数えよう。', { delay: 40 });
    later(autoStep, 1300);
  }

  /* ---------------- moving ---------------- */
  function clearNext(){ $$('.next', boardEl).forEach(x => x.classList.remove('next')); }
  function nextSquare(){
    const p = game.players[game.turn];
    return p.pos + game.dir;
  }
  function showNext(){
    clearNext();
    const n = nextSquare(), sq = n >= 1 || (n === 0 && game.home) ? cellOf(n) : null;
    if (sq && (sq.classList.contains('sg-sq') || game.home)) sq.classList.add('next');
  }

  function squareTapped(n){
    if (!game || game.done) return;
    const p = game.players[game.turn];
    if (p.auto) return;
    if (game.phase === 'guess') return guessTapped(n);
    if (game.phase !== 'move' || game.walking) return;
    if (n !== nextSquare()){
      /* a square further along this move: the piece walks there by itself, still
         one square and one number at a time */
      const ahead = pathLeft().indexOf(n);
      if (ahead > 0) return walkAhead(n, ahead + 1);
      Sound.sfx.wrong();
      const want = nextSquare();
      const sq = cellOf(want);
      if (sq){ sq.classList.remove('nudge'); void sq.offsetWidth; sq.classList.add('nudge'); }
      if (!game.hinted){
        game.hinted = true;
        Sound.say(game.dir > 0 ? '今いるマスの、となりから進むよ。光っているマスだよ。' : '一つ、戻るよ。光っているマスだよ。', { delay: 60 });
      }
      return;
    }
    step();
  }

  /** the squares still to walk in this move, in order, from where the piece is now
     (bouncing off home as step() does) */
  function pathLeft(){
    const g = game, p = g.players[g.turn], out = [];
    let pos = p.pos, d = g.dir, b = p.bounces || 0;
    for (let k = g.left; k > 0; k--){
      pos = Math.max(0, Math.min(g.size, pos + d));
      out.push(pos);
      if (!g.home && pos >= g.size) break;
      if (g.home && pos === 0){
        if (k === 1 || b >= HOME_BOUNCES) break;
        b++; d = 1;
      }
    }
    return out;
  }
  /* The child tapped where they will stop (or a square on the way): the piece walks
     there square by square, each one saying its number, and the dots go out one at
     a time — the same counting on, only shown to them instead of tapped. Short of
     the end of the move, they go on from there by tapping as before. */
  function walkAhead(n, k){
    const g = game;
    Sound.sfx.tap();
    g.walking = true; g.walkTo = g.used + k;
    clearNext(); clearPath();
    const sq = cellOf(n);
    if (sq) sq.classList.add('land');
    setStatus(n + 'まで すすむよ');
    step();
  }

  function autoStep(){
    if (!game || game.phase !== 'move') return;
    step();
  }

  /** one square along: the piece moves, the square says its number, one dot goes out */
  function step(){
    const g = game, p = g.players[g.turn];
    p.pos = Math.max(0, Math.min(g.size, p.pos + g.dir));
    g.left--; g.used++;
    Sound.sfx.place();
    /* on the hundred board each ten is said as tens: 「さんじゅう。じゅうが、みっつ」 */
    const tens = g.size === 100 && p.pos > 0 && p.pos % 10 === 0;
    Sound.say(numKana(p.pos) + (tens ? '。じゅうが、' + tsuKana(p.pos / 10) : ''), { delay: 0, rate: 1.08 });
    placePieces();
    const piece = $('.sg-piece.on-board.p' + g.turn, boardEl);
    if (piece) Buddy.hop(piece);
    if (tens && p.pos < 100){ const t = $('.sg-tens[data-row="' + (p.pos / 10) + '"]', boardEl); if (t) Buddy.hop(t); }
    paintDice();
    if (!g.home && p.pos >= g.size){ g.left = 0; g.walking = false; g.walkTo = 0; clearPath(); return later(() => arrived(), 450); }
    if (g.home && p.pos === 0){
      if (g.left <= 0 || p.bounces >= HOME_BOUNCES){ g.left = 0; g.walking = false; g.walkTo = 0; clearNext(); clearPath(); return later(() => arrived(), 450); }
      /* too many: home is reached exactly, so the piece bounces back off it */
      p.bounces++;
      g.dir = 1;
      setStatus('おうちを とおりすぎちゃう！ はねかえって あと ' + g.left);
      Sound.say('おっと、ぴったりじゃないね。はね返って、あと' + numKana(g.left) + '。', { delay: 300 });
      /* a walk to home itself stops there; the bounce is tapped on as before */
      if (g.walking && g.walkTo && g.used >= g.walkTo){ g.walking = false; g.walkTo = 0; clearPath(); showNext(); return; }
      if (p.auto || g.walking) later(autoStep, AUTO_STEP_MS + 900); else showNext();
      return;
    }
    if (g.left > 0){
      /* the walked-for-you part of an adding turn ends at the bigger die, and a walk
         to a tapped square ends there */
      if (g.walking && g.walkTo && g.used >= g.walkTo){
        g.walking = false; g.walkTo = 0;
        clearPath();
        setStatus('ここから 1つずつ タップ');
        showNext();
        return;
      }
      if (p.auto || g.walking) later(autoStep, AUTO_STEP_MS); else showNext();
      return;
    }
    g.walking = false; g.walkTo = 0;
    clearNext(); clearPath();
    later(() => landed(), 420);
  }

  /** the jump and the step back show their own little count instead of the die */
  function drawExtra(){
    clear(dieEl);
    dieEl.className = 'sg-die';
    die2El.className = 'sg-die second blank';
    clear(die2El);
    const x = game.extra, along = x.dir === baseDir();
    dieEl.append(el('span.sg-extra', null, el('b', { text: game.ny ? NY[along ? 'jump' : 'back'] : arrowOf(x.dir) }),
      ...Array.from({ length: x.n }, (_, i) => el('span.fdot.on' + (i < game.used ? '.spent' : '')))));
  }

  function landed(){
    const g = game, p = g.players[g.turn];
    const afterTen = g.tenDone;
    g.tenDone = false;
    const mark = g.extra || afterTen ? '' : markOf(p.pos);      // a jump's landing square does nothing more
    if (mark === 'jump' || mark === 'back'){
      const fwd = mark === 'jump';
      g.extra = { dir: markDir(mark), n: fwd ? JUMP : BACK };
      g.dir = g.extra.dir; g.left = g.extra.n; g.used = 0;
      drawExtra();
      const arrow = arrowOf(g.extra.dir);
      const say = g.ny ? (fwd ? '凧揚げ！凧が飛んだよ。あと二つ、' + (g.home ? '帰ろう。' : '進もう。')
          : 'こまが、くるっと回ったよ。' + (g.home ? '一つ、離れるよ。' : '一つ戻ろう。'))
        : g.home ? (fwd ? 'ちかみち！あと二つ、帰ろう。' : 'わすれもの！一つ、取りに行こう。')
        : fwd ? 'ジャンプのマス！あと二つ、進もう。' : 'おっと、一つ戻るよ。';
      setStatus(g.ny ? (fwd ? NY.jump + ' たこあげ！ あと 2つ ' + (g.home ? 'かえろう' : 'すすもう')
          : NY.back + ' こまが くるっ！ 1つ ' + (g.home ? 'はなれるよ' : 'もどろう'))
        : g.home ? (fwd ? arrow + ' ちかみち！ あと 2つ' : arrow + ' わすれもの！ 1つ とりに いこう')
        : fwd ? '⏩ あと 2つ すすもう' : '⏪ 1つ もどろう');
      Sound.say(say, { delay: 60 });
      if (p.auto) later(autoStep, 1500); else showNext();
      return;
    }
    if (mark === 'slide' || mark === 'ladder') return tenMove(mark === 'slide' ? TEN : -TEN);
    const poke = g.pokes[p.pos];
    if (poke && joins()) return follow(p.pos);
    if (mark === 'poke' && !g.extra){
      const sq = cellOf(p.pos), img = sq && $('.sg-poke', sq);
      if (img) Buddy.hop(img);
      Sound.sfx.star(0);
      if (poke) Sound.say(poke.name + 'に、会えたね！', { delay: 60 });
      return later(nextTurn, 1500);
    }
    nextTurn();
  }

  /** a slide goes down one row, a ladder up one: the same column, ten more or less */
  function tenMove(by){
    const g = game, p = g.players[g.turn], from = p.pos;
    const to = Math.max(1, Math.min(g.size, from + by));
    setStatus((by > 0 ? '⬇️ すべりだい！ ' : '⬆️ はしご！ ') + from + ' → ' + to);
    Sound.say(by > 0 ? 'すべり台！十、進むよ。' : 'はしごで、十、戻るよ。', { delay: 40 });
    const fromSq = cellOf(from);
    if (fromSq){ fromSq.classList.remove('tenfrom'); void fromSq.offsetWidth; fromSq.classList.add('tenfrom'); }
    later(() => {
      p.pos = to;
      placePieces();
      const piece = $('.sg-piece.on-board.p' + g.turn, boardEl);
      if (piece) Buddy.hop(piece);
      Sound.sfx.place();
      Sound.say(numKana(from) + '、' + numKana(to) + '！', { delay: 0 });
      g.tenDone = true;
      later(landed, 900);
    }, 900);
  }

  /** stopping exactly on a Pokémon: it follows that player from now on */
  function follow(n){
    const g = game, i = g.turn, p = g.players[i], poke = g.pokes[n];
    g.pokes[n] = null;
    p.parade.push(poke);
    redrawSquare(n);
    drawPlayers();
    Sound.sfx.star(1);
    const piece = $('.sg-piece.on-board.p' + i, boardEl);
    if (piece) Buddy.hop(piece);
    let grew = null;
    if (i === 0 && poke.key){
      grew = Buddy.addBond(poke.key, FOLLOW_BOND);
      g.follow.push({ key: poke.key, name: poke.name, grew: grew.grew, hearts: grew.hearts });
      if (piece) Buddy.floatHeart(piece);
    }
    const name = poke.name || 'なかま';
    setStatus((poke.name || 'なかま') + 'が ついてきた！');
    Sound.say(i === 0 ? name + 'が、仲間になったよ！' : name + 'が、' + p.label + 'に、ついていったよ。', { delay: 60 });
    later(nextTurn, 1600);
  }

  function arrived(){
    const g = game, i = g.turn, p = g.players[i];
    clearNext();
    if (!g.finish.includes(i)) g.finish.push(i);
    Sound.sfx.finish();
    UI.confetti(20);
    /* The child always plays to the end. When かずぴょん is there first it waits at
       the goal and cheers; when the child is there first, かずぴょん's walk is not
       made to wait for. Two people at one iPad both finish. */
    const others = g.players.map((x, k) => k).filter(k => !g.finish.includes(k));
    if (!others.length || (i === 0 && others.every(k => g.players[k].auto))) return later(() => end(), 900);
    const waiting = p.auto;
    Sound.say(g.home ? p.label + '、おうちに着いた！' + (waiting ? 'おうちで待ってるよ。がんばれ！' : '')
      : p.label + '、ゴール！' + (waiting ? 'ゴールで待ってるよ。がんばれ！' : ''), { delay: 80 });
    setStatus(p.label + (g.home ? ' おうちに ついた！' : ' ゴール！'));
    later(nextTurn, 1700);
  }

  function nextTurn(){
    if (!game || game.done) return;
    game.extra = null; game.dir = baseDir();
    const n = game.players.length;
    for (let k = 1; k <= n; k++){
      const t = (game.turn + k) % n;
      if (!game.finish.includes(t)){ game.turn = t; return beginTurn(false); }
    }
    end();
  }

  const hikiText = n => n + (COUNTERS.hiki.end[n] || 'ひき');
  const hikiKana = n => COUNTERS.hiki.say[n] || numKana(n) + 'ひき';
  /** who brought how many: the counting, and then the comparing */
  function paradeSummary(){
    const g = game;
    if (!joins() || !g.players.some(p => p.parade.length)) return null;
    const rows = g.players.map(p => el('div.sg-end-parade', null,
      el('span.sg-piece', null, p.make()),
      el('span.sg-parade.big', null, ...(p.parade.length ? p.parade.map(x => pokeArt(x, 'sg-follower')) : [el('span.none', { text: '—' })])),
      el('b', { text: hikiText(p.parade.length) })));
    const [a, b] = g.players.map(p => p.parade.length);
    const diff = Math.abs(a - b);
    const line = a === b ? 'おなじ かずだね' : (a > b ? g.players[0].label : g.players[1].label) + 'が ' + hikiText(diff) + ' おおい';
    return el('div.sg-end-parades', null, ...rows, el('div.sg-end-compare', { text: line }));
  }

  function end(){
    if (!game || game.done) return;
    game.done = true; game.phase = 'done';
    clearNext(); clearPath(); placePieces(); drawPlayers();
    showButtons(); tipEl.hidden = true;
    if (game.mode === 'card') paintCards();
    setStatus(game.home ? 'おうちに ついた！' : 'ゴール！');
    /* the two-dice games end on who came along, which needs the room the board had */
    if (joins()) playEl.hidden = true;
    const berry = Store.earnBerry();
    const child = game.players[0];
    const bond = child.buddy ? Buddy.addBond(child.buddy, BUDDY_BOND) : null;
    const grewFollower = game.follow.filter(f => f.grew).pop();
    game.rewarded = { berry, bond: !!bond, followers: game.follow.length };
    clear(endEl); endEl.hidden = false;
    const first = game.players[game.finish[0]];
    const hello = game.ny ? nyGreeting() : null;
    // a plain DOM append writes a skipped null out as the word "null"
    endEl.append(...[
      el('div.sg-end-title', { text: game.home ? '🏠 おうちに ついた！' : 'ゴール！' }),
      game.size === 100 ? el('div.sg-end-news.tens', { text: '🔟 10が 10こで 100！' }) : null,
      hello ? el('div.sg-end-ny', { text: NY.goal + ' ' + hello.text + ' ' + NY.start }) : null,
      el('div.sg-end-first', null, el('span.sg-piece', null, first.make()),
        el('span', { text: first.label + 'が いちばん' })),
      paradeSummary(),
      berry ? el('div.sg-end-news', { text: '🍓 きのみを 1こ もらったよ' }) : null,
      bond && bond.grew ? el('div.sg-end-news', { text: grewText(child.label, bond.hearts) }) : null,
      grewFollower ? el('div.sg-end-news', { text: grewText(grewFollower.name, grewFollower.hearts) }) : null,
      el('div.sg-end-actions', null,
        el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); start(); } }, '🔄 もういちど'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); game = null; renderSetup(); } }, '⚙️ えらびなおす'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); game = null; Home.render(); UI.show('home', { replace: true }); } }, '🏠 ホーム'))
    ].filter(Boolean));
    const brought = joins() && child.parade.length
      ? hikiKana(child.parade.length) + (game.home ? '、一緒に帰ってきたね。' : '、連れてきたね。') : '';
    Sound.say((game.home ? 'おうちに着いたね！' : 'ゴール！') + (game.size === 100 ? '十が、十こで、百！' : '')
      + (hello ? '初日の出だよ。' + hello.say : '') + '楽しかったね。' + brought + (berry ? '木の実を、一つもらったよ。' : ''), { delay: 300 });
    UI.confetti(36);
  }
  const grewText = (name, hearts) => Buddy.grewLine(name, hearts)[0];

  return {
    homeCard, open, build,
    get state(){ return game ? JSON.parse(JSON.stringify({ size: game.size, mode: game.mode, home: !!game.home, ny: !!game.ny,
      turn: game.turn, phase: game.phase, paged: !!game.paged, top: game.top,
      die: game.die, dice: game.dice, chosen: game.chosen, left: game.left, done: game.done, finish: game.finish, rewarded: game.rewarded,
      pokes: Object.keys(game.pokes).filter(n => game.pokes[n]).map(Number),
      players: game.players.map(p => ({ id: p.id, pos: p.pos, auto: p.auto, label: p.label, bounces: p.bounces,
        hand: p.hand ? p.hand.map(c => c ? c.n : 0) : null,
        parade: p.parade.map(x => x.key || x.emoji) })) })) : null; },
    get options(){ return Object.assign({}, opts); },
    BOARDS,
    _test: {
      start, roll(n){ forced = n; humanRoll(); }, tap: squareTapped,
      /** the next die, for a human or for かずぴょん */
      force(n){ forced = n; },
      /** two dice for a roll still to come (かずぴょん's, say), in order */
      pair(a, b){ pairs.push([a, b]); },
      /** the child (or adult) rolls these two now */
      rollPair(a, b){ nowPair = [a, b]; humanRoll(); nowPair = null; },
      choose: dieTapped, go: humanGo, stepwise: humanStepwise,
      /** cards: tap one, or the 10 made of two */
      card: cardTapped, ten: tenTapped,
      /** set the hand of whoever's turn it is (its Pokémon stay), and the cards to be drawn next */
      hand(values){ if (!game) return; const p = game.players[game.turn];
        values.forEach((n, i) => { p.hand[i] = { n, poke: (p.hand[i] || game.deck[0] || { poke: { key: '', name: '', emoji: '⭐' } }).poke }; });
        paintDice(); showButtons(); },
      deck(values){ if (!game) return; const friend = (game.deck[0] || game.players[0].hand[0]).poke;
        game.deck = values.map(n => ({ n, poke: friend })).concat(game.deck); },
      /** the hundred board: five rows at a time (true), whole (false), or by the room there is (null) */
      paged(v){ pagedBy = v === undefined ? null : v; if (game && game.size === 100){ measurePaged(); applyWindow(); placePieces(); } },
      /** move a piece to a square at the start of a turn, for a test that needs it somewhere */
      at(i, pos){ if (!game) return; game.players[i].pos = pos; applyWindow(); placePieces(); },
      /** put a friend on a square, for a test that needs one in a known place */
      putPoke(n, key){ if (!game) return; game.pokes[n] = key ? pokeInfo(key) : { key: '', name: '', emoji: '🐣' }; redrawSquare(n); },
      clearPokes(){ if (!game) return; Object.keys(game.pokes).forEach(n => { game.pokes[n] = null; redrawSquare(Number(n)); }); },
      instant(on){ instant = !!on; },
      /** '' (New Year board at お正月), 'plain' or 'newyear' */
      look(v){ opts.look = v || ''; },
      stop(){ stop(); clearQueued(); }
    }
  };
})();
