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

   Three ways to play, chosen before the game (the first is the original one):
     one  — one die, count on;
     pick — two dice, and the child chooses which one to move by. Touching a die
            lights the squares it would cover and the square it would stop on, so a
            child who cannot yet work out "7 and 3" can still see it and decide.
            Their own Pokémon wait on the board, somewhere new each game; stopping
            exactly on one makes it follow along. The choice is the arithmetic
            (where do I land? how many do I need to reach it?), not a quiz put in
            front of the move (Habgood & Ainsworth 2011; Cordova & Lepper 1996);
     sum  — after addition has started: a 50-square board, both dice added, and the
            child taps where they will land before moving. A miss is not a loss:
            the piece walks the bigger die's dots, and the child counts on the
            rest one square at a time (bigger number first — the min strategy).
            Slides go straight down a row (+10), ladders straight up (−10). Each
            row is one of the island's places, and the Pokémon the child put there
            on the island wait in that row.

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
    /* the adding board: slides go down a row (+10), ladders up a row (−10); no
       square they reach is itself a slide or a ladder */
    50: { slide: [3, 16, 22, 35], ladder: [19, 28, 44], jump: [], back: [], poke: [] }
  };
  /* the adding board's rows, top to bottom, are the island's places */
  const ROW_PLACES = ['sky', 'mountain', 'forest', 'water', 'grass'];
  const PLACE_ICON = { sky: '☁️', mountain: '⛰️', forest: '🌳', water: '💧', grass: '🌼' };
  /* friends for a child who has no Pokémon yet; they follow, but have no hearts */
  const STAND_INS = ['🐣', '🐰', '🐿️', '🦔', '🐢'];
  /* the New Year board's pictures; what each square does is unchanged */
  const NY = { jump: '🪁', back: '🌀', goal: '🌅', start: '🎍' };
  const JUMP = 2, BACK = 1, TEN = 10;
  const BUDDY_BOND = 2;                    // a game together, a little less than a berry
  const FOLLOW_BOND = 1;                   // a Pokémon that came along: one question's worth
  const AUTO_STEP_MS = 620, AUTO_ROLL_MS = 900, AUTO_THINK_MS = 1100;

  let node, statusEl, tipEl, boardEl, dieEl, die2El, rollBtn, goBtn, stepBtn, playersEl, setupEl, playEl, endEl;
  let opts = { size: 20, rival: 'kazu', dice: 'one', family: '', look: '' };
  let game = null, token = 0, timers = [];

  /** the adding board opens with addition, like「もんだいを だそう」 */
  const sumReady = () => !!(Games.byId.add && (Store.introduced('add', 0) || Store.stars('add', 0) > 0));
  const modeOf = () => opts.size === 50 ? 'sum' : opts.dice === 'pick' ? 'pick' : 'one';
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
    rollBtn = el('button.btn.btn-accent.sg-roll', { type: 'button', onclick(){ humanRoll(); } }, '🎲 サイコロを ふる');
    goBtn = el('button.btn.btn-accent.sg-go', { type: 'button', hidden: true, onclick(){ humanGo(); } }, 'これで すすむ ▶');
    stepBtn = el('button.btn.sg-stepwise', { type: 'button', hidden: true, onclick(){ humanStepwise(); } }, '👣 1つずつ すすむ');
    playersEl = el('div.sg-players');
    setupEl = el('div.sg-setup');
    endEl = el('div.sg-end', { hidden: true });
    playEl = el('div.sg-play', null, statusEl, tipEl, el('div.sg-boardwrap', null, boardEl),
      el('div.sg-bottom', null, playersEl, el('div.sg-dice', null, dieEl, die2El, rollBtn, goBtn, stepBtn)));
    node = el('div#sugoroku', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
          onclick(){ Sound.sfx.tap(); stop(); game = null; Home.render(); UI.show('home', { replace: true }); } }, '←'),
        el('h2', { text: 'かずの すごろく' }), speakBtn(() => speech())),
      setupEl, playEl, endEl);
    return UI.register('sugoroku', node);
  }

  function speech(){
    if (!game) return 'すごろくだよ。だれと遊ぶか、どのすごろくにするかを選んで、はじめるを押してね。';
    if (game.done) return 'ゴール！また遊ぼうね。';
    const p = game.players[game.turn];
    if (game.phase === 'choose') return p.label + 'の番。' + (p.auto ? '' : 'どっちのサイコロで進むか、選んでね。サイコロを触ると、止まるマスが光るよ。');
    if (game.phase === 'guess') return p.label + 'の番。' + (p.auto ? '' : '二つのサイコロを合わせた数だけ進むよ。止まるマスを、先にタップしてね。');
    if (game.phase === 'move') return p.label + 'の番。' + (p.auto ? '' : '光っているマスを、一つずつタップして進もう。');
    return p.label + 'の番だよ。' + (p.auto ? '' : 'サイコロを振ってね。');
  }

  function open(){
    build(); stop(); game = null;
    if (opts.size === 50 && !sumReady()) opts.size = 20;
    renderSetup();
    UI.show('sugoroku');
    Sound.say((nyOn() ? 'お正月の、' : '') + 'すごろくだよ。サイコロを振って、出た数だけ進もう。だれと遊ぶ？', { delay: 160 });
  }

  function renderSetup(){
    clear(setupEl);
    setupEl.hidden = false; playEl.hidden = true; endEl.hidden = true;
    const me = childPiece();
    const choice = (group, value, label, icon, say) => el('button.btn.sg-option' + (opts[group] === value ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(opts[group] === value), dataset: { group, value: String(value) },
      onclick(){ Sound.sfx.tap(); opts[group] = value; renderSetup(); Sound.say(say, { delay: 60 }); }
    }, icon, el('span', { text: label }));
    const sizes = [
      choice('size', 20, '20まで', el('b.sg-size', { text: '1→20' }), '20までの、すごろく。'),
      choice('size', 30, '30まで（ながい）', el('b.sg-size', { text: '1→30' }), '30までの、長いすごろく。')
    ];
    if (sumReady()) sizes.push(choice('size', 50, 'たしざん サイコロ', el('b.sg-size', { text: '1→50' }),
      '50までの、たしざんすごろく。サイコロ二つを、合わせた数だけ進むよ。'));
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
      el('div.sg-options', null, ...sizes),
      opts.size !== 50 ? el('div.sg-question', { text: 'サイコロは？' }) : null,
      opts.size !== 50 ? el('div.sg-options', null,
        choice('dice', 'one', '1つ', el('span.sg-dice-icon', { text: '🎲' }), 'サイコロ一つで、遊ぼう。'),
        choice('dice', 'pick', '2つから えらぶ', el('span.sg-dice-icon', { text: '🎲🎲' }),
          'サイコロを二つ振って、どっちで進むか選ぶよ。ポケモンに、ぴったり止まると、ついてくるよ。')) : null,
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
  function start(size, rival, dice, family){
    stop();
    if (size) opts.size = size;
    if (rival) opts.rival = rival;
    if (dice) opts.dice = dice;
    if (family !== undefined) opts.family = family || '';
    if (opts.size === 50 && !sumReady()) opts.size = 20;
    const me = childPiece(), r = RIVALS[opts.rival] || RIVALS.kazu;
    const mode = modeOf();
    game = {
      size: opts.size, mode, marks: BOARDS[opts.size] || BOARDS[20], ny: nyOn(),
      players: [
        { id: 'child', label: me.label === 'きみ' ? 'きみ' : me.label, auto: false, pos: 0, make: me.make, buddy: me.buddy || '', parade: [] },
        { id: opts.rival, label: r.label, auto: r.auto, pos: 0, make: r.make, parade: [] }
      ],
      turn: 0, phase: 'roll', die: 0, dice: [], chosen: -1, left: 0, dir: 1, used: 0, finish: [], done: false, rewarded: null,
      hinted: false, misses: 0, pokes: {}, tips: 0, follow: []
    };
    placePokemon();
    setupEl.hidden = true; playEl.hidden = false; endEl.hidden = true;
    die2El.hidden = mode === 'one';
    playEl.classList.toggle('two-dice', mode !== 'one');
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
    const busy = new Set([1, g.size].concat(m.jump, m.back, m.slide || [], m.ladder || []));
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
      ROW_PLACES.forEach((place, row) => {
        const free = range(row * 10 + 1, row * 10 + 10).filter(n => !busy.has(n));
        g.pokes[pick(free)] = next(place);
      });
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

  function squareMark(n){
    const mark = markOf(n), goal = n === game.size, poke = game.pokes[n];
    if (goal) return el('span.sg-mark', { text: game.ny ? NY.goal : '🏁', 'aria-hidden': 'true' });
    /* on the New Year board the picture comes first and the arrow, which says what
       the square does, stays underneath it */
    if (game.ny && (mark === 'jump' || mark === 'back'))
      return el('span.sg-mark.ten.ny', { 'aria-hidden': 'true' }, NY[mark], el('small', { text: mark === 'jump' ? '⏩' : '⏪' }));
    if (mark === 'jump') return el('span.sg-mark', { text: '⏩', 'aria-hidden': 'true' });
    if (mark === 'back') return el('span.sg-mark', { text: '⏪', 'aria-hidden': 'true' });
    if (mark === 'slide') return el('span.sg-mark.ten', { 'aria-hidden': 'true' }, '⬇️', el('small', { text: '+10' }));
    if (mark === 'ladder') return el('span.sg-mark.ten', { 'aria-hidden': 'true' }, '⬆️', el('small', { text: '−10' }));
    if (poke) return pokeArt(poke, 'sg-poke');
    return mark === 'poke' && !joins() ? el('span.sg-mark', { text: '⭐', 'aria-hidden': 'true' }) : null;
  }
  function squareLabel(n){
    const mark = markOf(n), poke = game.pokes[n];
    return n + (n === game.size ? '　ゴール' + (game.ny ? '　はつひので' : '')
      : mark === 'jump' ? (game.ny ? '　たこあげ' : '') + '　2つ すすむ マス'
      : mark === 'back' ? (game.ny ? '　こま' : '') + '　1つ もどる マス'
      : mark === 'slide' ? '　すべりだい　10 すすむ' : mark === 'ladder' ? '　はしご　10 もどる'
      : poke && poke.name ? '　' + poke.name + 'が いる' : '');
  }

  function drawBoard(){
    clear(boardEl);
    boardEl.style.setProperty('--sg-rows', String(game.size / 10));
    boardEl.classList.toggle('sum', game.mode === 'sum');
    boardEl.classList.toggle('ny', !!game.ny);
    boardEl.append(el('div.sg-startpad', { dataset: { n: '0' } }, ...[el('span.sg-label', { text: 'スタート' }),
      game.ny ? el('span.sg-ny-deco', { text: NY.start, 'aria-hidden': 'true' }) : null, el('span.sg-here')].filter(Boolean)));
    const grid = el('div.sg-grid');
    for (let n = 1; n <= game.size; n++){
      const mark = markOf(n), goal = n === game.size;
      const row = game.mode === 'sum' ? ROW_PLACES[Math.floor((n - 1) / 10)] : '';
      const sq = el('button.sg-sq' + (mark ? '.' + mark : '') + (goal ? '.goal' : '') + (n % 5 === 0 ? '.five' : '')
        + (row ? '.row-' + row : ''), {
        type: 'button', dataset: { n: String(n) }, 'aria-label': squareLabel(n),
        onclick(){ squareTapped(n); }
      },
        el('span.sg-num', { text: String(n) }),
        row && n % 10 === 1 ? el('span.sg-place', { text: PLACE_ICON[row], 'aria-hidden': 'true' }) : null,
        squareMark(n),
        el('span.sg-here'));
      grid.append(sq);
    }
    boardEl.append(grid);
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

  function placePieces(){
    $$('.sg-piece.on-board', boardEl).forEach(x => x.remove());
    game.players.forEach((p, i) => {
      const cell = cellOf(p.pos);
      if (!cell) return;
      $('.sg-here', cell).append(el('span.sg-piece.on-board.p' + i + (i === game.turn && !game.done ? '.now' : ''),
        { 'aria-label': p.label + ' ' + (p.pos || 'スタート') }, p.make()));
    });
  }

  function drawPlayers(){
    clear(playersEl);
    game.players.forEach((p, i) => playersEl.append(el('div.sg-player' + (i === game.turn && !game.done ? '.now' : ''), null,
      ...[
        el('span.sg-piece', null, p.make()),
        el('span.sg-pname', { text: p.label }),
        p.parade.length ? el('span.sg-parade', { 'aria-label': p.parade.length + 'ひき ついてきた' },
          ...p.parade.map(x => pokeArt(x, 'sg-follower'))) : null,
        game.finish.includes(i) ? el('span.sg-rank', { text: (game.finish.indexOf(i) + 1) + 'ばん ゴール' }) : null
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
    if (g.extra) return drawExtra();
    if (g.mode === 'one') return paintDie(dieEl, g.die, g.used);
    if (!d.length){ paintDie(dieEl, 0); paintDie(die2El, 0); return; }
    if (g.mode === 'pick'){
      const live = g.phase === 'choose' && !g.players[g.turn].auto;
      [dieEl, die2El].forEach((box, i) => paintDie(box, d[i],
        g.chosen === i && g.phase !== 'choose' ? g.used : 0,
        (g.chosen === i ? 'chosen' : g.chosen >= 0 && g.phase !== 'choose' ? 'unused' : '') + (live ? ' pickable' : '')));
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

  function setStatus(text){ statusEl.textContent = text; }
  function showButtons(){
    const g = game, p = g && g.players[g.turn], human = g && !g.done && p && !p.auto;
    rollBtn.hidden = !human || g.phase === 'choose' || g.phase === 'guess';
    rollBtn.disabled = !(human && g.phase === 'roll');
    goBtn.hidden = !(human && g.phase === 'choose');
    goBtn.disabled = !(g && g.chosen >= 0);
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
    if (g.mode === 'sum' && g.phase === 'guess' && g.dice.length)
      return '『' + g.dice[0] + 'と ' + g.dice[1] + 'で いくつ？ どうやって かぞえた？』と きいてみて';
    if (g.tipText) return g.tipText;
    out.push('サイコロを ふったら、すすむ まえに『どこに とまると おもう？』と きいてみて');
    if (them.pos > 0) out.push('『おうちのひとは いま なんばん？』と きいてみて', '『ゴールまで あと いくつ？』と きいてみて');
    if (me.pos !== them.pos && me.pos > 0 && them.pos > 0)
      out.push('『どっちが さきに いる？ いくつ ちがう？』と きいてみて');
    const cand = Object.keys(g.pokes).filter(n => g.pokes[n] && g.pokes[n].name);
    if (cand.length) out.push('『' + g.pokes[cand[0]].name + 'まで あと いくつ？』と きいてみて');
    if (g.size === 50) out.push('『つぎの だんの はじめは なんばん？』と きいてみて');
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
    const p = game.players[game.turn];
    game.phase = 'roll'; game.left = 0; game.used = 0; game.extra = null; game.dice = []; game.chosen = -1; game.die = 0;
    game.misses = 0; game.tipText = null; game.walking = false; game.walkTo = 0;
    placePieces(); drawPlayers();
    clearNext(); clearPath();
    paintDice(); showButtons(); showTip();
    setStatus(p.auto ? p.label + 'の ばん' : p.label + 'の ばん　サイコロを ふろう');
    const line = (first ? 'はじめよう！' : '') + p.label + 'の番。' + (p.auto ? '' : 'サイコロを振ってね。');
    Sound.say(line, { delay: 120 });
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
      game.dice = result; game.die = result[0]; game.used = 0; game.dir = 1;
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

  /* ---- two dice, one chosen ---- */
  const landOf = n => Math.min(game.size, game.players[game.turn].pos + n);
  function rolledPick(){
    const g = game, p = g.players[g.turn];
    g.phase = 'choose'; g.chosen = -1;
    paintDice(); showButtons(); showTip();
    if (p.auto){
      Sound.say(numKana(g.dice[0]) + 'と、' + numKana(g.dice[1]) + '！', { delay: 40 });
      const i = kazuChooses();
      later(() => { preview(i, true); later(() => commit(i), AUTO_THINK_MS); }, 700);
      return;
    }
    setStatus('どっちの サイコロで すすむ？ さわって みてね');
    Sound.say('どっちで進む？サイコロを触ると、止まるマスが光るよ。', { delay: 80 });
  }
  /** かずぴょん likes a Pokémon square, but not every time */
  function kazuChooses(){
    const g = game, lands = g.dice.map(landOf);
    const good = [0, 1].filter(i => g.pokes[lands[i]]);
    if (good.length === 1 && Math.random() < .65) return good[0];
    const bad = [0, 1].filter(i => markOf(lands[i]) === 'back');
    if (bad.length === 1 && Math.random() < .6) return 1 - bad[0];
    return g.dice[0] === g.dice[1] ? 0 : Math.random() < .5 ? 0 : 1;
  }
  function dieTapped(i){
    const g = game;
    if (!g || g.done || g.mode !== 'pick' || g.phase !== 'choose' || g.players[g.turn].auto) return;
    Sound.sfx.tap();
    preview(i);
  }
  function clearPath(){ $$('.sg-sq.path, .sg-sq.land', boardEl).forEach(x => x.classList.remove('path', 'land')); }
  /** light the squares a die would cover and the one it would stop on */
  function preview(i, quiet){
    const g = game, p = g.players[g.turn], land = landOf(g.dice[i]);
    g.chosen = i;
    clearPath();
    for (let n = p.pos + 1; n < land; n++){ const sq = cellOf(n); if (sq) sq.classList.add('path'); }
    const sq = cellOf(land);
    if (sq) sq.classList.add('land');
    paintDice(); showButtons();
    const poke = g.pokes[land], mark = markOf(land);
    const what = land === g.size ? 'ゴール！' : poke ? (poke.name ? poke.name + 'の ところ！' : 'なかまの ところ！')
      : mark === 'jump' ? (g.ny ? 'たこあげの マス' : 'ジャンプの マス') : mark === 'back' ? (g.ny ? 'こまの マス' : 'もどる マス') : '';
    if (!p.auto) setStatus(land + 'に とまるよ' + (what ? '　' + what : '') + '　これで いい？');
    if (!quiet) Sound.say(numKana(land) + '。' + (poke && poke.name ? poke.name + 'のところだよ。' : land === g.size ? 'ゴールだよ。'
      : mark === 'back' ? (g.ny ? 'こまのマス。一つ戻るよ。' : '戻るマスだよ。')
      : mark === 'jump' ? (g.ny ? '凧揚げのマス。二つ進むよ。' : 'ジャンプのマスだよ。') : ''), { delay: 40, rate: 1.05 });
  }
  function humanGo(){
    const g = game;
    if (!g || g.phase !== 'choose' || g.chosen < 0 || g.players[g.turn].auto) return;
    Sound.sfx.tap();
    commit(g.chosen);
  }
  function commit(i){
    const g = game;
    if (!g || g.phase !== 'choose') return;
    g.chosen = i; g.die = g.dice[i]; g.left = g.die; g.used = 0; g.dir = 1;
    g.phase = 'move';
    clearPath(); paintDice(); showButtons(); showTip();
    if (g.players[g.turn].auto) later(autoStep, AUTO_STEP_MS);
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
  function clearNext(){ $$('.sg-sq.next', boardEl).forEach(x => x.classList.remove('next')); }
  function nextSquare(){
    const p = game.players[game.turn];
    return p.pos + game.dir;
  }
  function showNext(){
    clearNext();
    const n = nextSquare(), sq = n >= 1 ? cellOf(n) : null;
    if (sq && sq.classList.contains('sg-sq')) sq.classList.add('next');
  }

  function squareTapped(n){
    if (!game || game.done) return;
    const p = game.players[game.turn];
    if (p.auto) return;
    if (game.phase === 'guess') return guessTapped(n);
    if (game.phase !== 'move' || game.walking) return;
    if (n !== nextSquare()){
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
    Sound.say(numKana(p.pos), { delay: 0, rate: 1.08 });
    placePieces();
    const piece = $('.sg-piece.on-board.p' + g.turn, boardEl);
    if (piece) Buddy.hop(piece);
    paintDice();
    if (p.pos >= g.size){ g.left = 0; g.walking = false; return later(() => arrived(), 450); }
    if (g.left > 0){
      /* the walked-for-you part of an adding turn ends at the bigger die */
      if (g.walking && g.walkTo && g.used >= g.walkTo){
        g.walking = false; g.walkTo = 0;
        setStatus('ここから 1つずつ タップ');
        showNext();
        return;
      }
      if (p.auto || g.walking) later(autoStep, AUTO_STEP_MS); else showNext();
      return;
    }
    g.walking = false; g.walkTo = 0;
    clearNext();
    later(() => landed(), 420);
  }

  /** the jump and the step back show their own little count instead of the die */
  function drawExtra(){
    clear(dieEl);
    dieEl.className = 'sg-die';
    die2El.className = 'sg-die second blank';
    clear(die2El);
    const x = game.extra;
    dieEl.append(el('span.sg-extra', null, el('b', { text: game.ny ? NY[x.dir > 0 ? 'jump' : 'back'] : x.dir > 0 ? '⏩' : '⏪' }),
      ...Array.from({ length: x.n }, (_, i) => el('span.fdot.on' + (i < game.used ? '.spent' : '')))));
  }

  function landed(){
    const g = game, p = g.players[g.turn];
    const afterTen = g.tenDone;
    g.tenDone = false;
    const mark = g.extra || afterTen ? '' : markOf(p.pos);      // a jump's landing square does nothing more
    if (mark === 'jump' || mark === 'back'){
      const fwd = mark === 'jump';
      g.extra = { dir: fwd ? 1 : -1, n: fwd ? JUMP : BACK };
      g.dir = g.extra.dir; g.left = g.extra.n; g.used = 0;
      drawExtra();
      const say = g.ny ? (fwd ? '凧揚げ！凧が飛んだよ。あと二つ、進もう。' : 'こまが、くるっと回ったよ。一つ戻ろう。')
        : fwd ? 'ジャンプのマス！あと二つ、進もう。' : 'おっと、一つ戻るよ。';
      setStatus(g.ny ? (fwd ? NY.jump + ' たこあげ！ あと 2つ すすもう' : NY.back + ' こまが くるっ！ 1つ もどろう')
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
    Sound.say(p.label + '、ゴール！' + (waiting ? 'ゴールで待ってるよ。がんばれ！' : ''), { delay: 80 });
    setStatus(p.label + ' ゴール！');
    later(nextTurn, 1700);
  }

  function nextTurn(){
    if (!game || game.done) return;
    game.extra = null; game.dir = 1;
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
    setStatus('ゴール！');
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
      el('div.sg-end-title', { text: 'ゴール！' }),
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
    const brought = joins() && child.parade.length ? hikiKana(child.parade.length) + '、連れてきたね。' : '';
    Sound.say('ゴール！' + (hello ? '初日の出だよ。' + hello.say : '') + '楽しかったね。' + brought + (berry ? '木の実を、一つもらったよ。' : ''), { delay: 300 });
    UI.confetti(36);
  }
  const grewText = (name, hearts) => Buddy.grewLine(name, hearts)[0];

  return {
    homeCard, open, build,
    get state(){ return game ? JSON.parse(JSON.stringify({ size: game.size, mode: game.mode, ny: !!game.ny, turn: game.turn, phase: game.phase,
      die: game.die, dice: game.dice, chosen: game.chosen, left: game.left, done: game.done, finish: game.finish, rewarded: game.rewarded,
      pokes: Object.keys(game.pokes).filter(n => game.pokes[n]).map(Number),
      players: game.players.map(p => ({ id: p.id, pos: p.pos, auto: p.auto, label: p.label, parade: p.parade.map(x => x.key || x.emoji) })) })) : null; },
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
