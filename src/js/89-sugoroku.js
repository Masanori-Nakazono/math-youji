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

   おにごっこ (chase) is the 20 board with no goal. One of the child's own Pokémon
   is on a square, the child and かずぴょん (or the adult) are the catchers — on the
   same side — and a piece always moves towards the Pokémon: up the numbers when it
   is ahead, down them when it is behind. Stopping exactly on it catches it. How many
   squares are between is the whole game, so the difference of two numbers (求差, and
   「二つの順番の違い」 in the 1年生 guide) is met as「あと いくつで おいつく」, a wording
   first graders solve better than「どれだけ おおい」, by counting on (Fan 1993). The
   squares between carry a dot each to count; the number itself is not shown until a
   die has been tried. After both have moved the Pokémon runs one or two squares,
   never past a catcher, so it can be cornered at an end, where a roll that is too big
   is enough. Three caught, or ten turns each, ends it; the end adds up what the two
   caught together, and nobody has lost.

   くりひろい (collect) is the 30 board with one to five chestnuts on every square and
   no other marks. Two dice, one chosen, so the choice is how many to pick up, and a
   small roll can be the better one. What was picked up goes into a ten frame, and a
   full frame is put in a basket by the child — the 1年生 guide asks for tens the
   child makes, not tens already made — so a total is met as baskets of ten and loose ones:
   「10が 2つと 7で 27」. The end compares the two totals; who got there first is not said.

   みはりばん (the lookout) can be added to any of these but たからばこ, against かずぴょん. Its moves
   stop for the child to say whether they were counted right, and now and then they
   were not, in the two ways children miscount a move: the square it stands on counted
   as "one", or a square jumped. Every square it counted keeps its count on it, so the
   mistake can be found by looking. The child then taps where it should have stopped
   and says what went wrong: 4- and 5-year-olds got better at catching a puppet's
   miscounts only when they were also asked to explain (Muldoon et al. 2007). Nothing
   on the board happens until the move has been put right.

   かえりみち (the way home) is the 20 board walked the other way: both pieces start
   on 20 and count back, one square before the other, to 0 — home. Home has to be
   reached exactly; too many and the piece bounces back off it (the old rule of
   すごろく), at most three times. The numbers stay where they always are; only the
   direction turns round. Saying the number before another is much harder for young
   children than the one after (Sella & Lucangeli 2020), and it is how ひきざん
   counts; 0 is first met as what is left when things go one by one.

   Three ways to play are for thinking something out, where the others are for counting
   on (the research is in sugoroku-ideas-2026-12-14.md):

   かくれんぼ (hide) is the 20 board with somebody on it who cannot be seen. Two dice,
   and either of them forwards or back, so the child chooses which square to look at.
   A miss is answered「もっと おおきい かずだよ」, and the child puts grass over the side
   it cannot be on; when one square is left without grass, it is there, seen or not.
   Ruling out is something five-year-olds can nearly always do with a few places and
   three-year-olds often cannot (Mody & Carey 2016). Choosing any square without grass
   does about as well as choosing the best one, so no cleverer plan is needed.

   かわわたり (river) has water on the board, and three dice that are not the same:
   1–3 twice, 4–6 twice, and the usual one. The die is chosen before it is thrown, and
   touching one lights every square it could stop on, so "what could happen" is there
   to be read. The question asked is only ever「ぜったい」or「かも」: six-year-olds
   hardly use how likely a thing is when they choose (Lang & Betsch 2018). Water only
   means going back to the bank.

   たからばこ (treasure) has no dice: one car, moved one or two squares by each in turn,
   and whoever stops it on the chest opens it. There is a secret, and the app never
   tells it; a move can be taken back and tried the other way, and a flag can be left on
   a square. かずぴょん moves anyhow until the child has opened two more chests than
   it has, and then sees only a chest within reach — never further.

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

   The way of playing last started is kept (`sugoroku` in the saved data) and is what
   the setup shows next time: the gain from these boards comes with playing the same
   one again (Chatzaki et al. 2026), and the choices had gone back to the first board
   every time the app was opened.

   A game goes by itself unless「1つずつ タップ」(opts.slow) is on: after the die the
   child's piece walks its own way, still a square and a number at a time, and nothing is
   asked on the way — no guess of the square, no「あと いくつ」, no card for the adult,
   no chestnuts to put away or grass to lay by hand. The voice says how a thing is done
   the first time in a game, and after that only what happens. The owner asked for this
   (2026-12-27): the questions had made it slow going, and a game is to be played. With
   the switch on, everything above is as it was.

   How many games there are is limited, because it was played too much: three to begin
   with, one more for each lesson finished, and back up to three on a new day (more than
   three stays as it is). The count is in the Store; a game is taken off it when it is
   started, and the setup shows what is left. With none left the way on is a lesson.

   Nothing here is a record: no stars, no stickers, no facts, and today's question
   count is untouched. A finished game gives a berry (within the island's daily
   limit); a game played with the companion as the child's piece counts a little
   towards their friendship, and so does each Pokémon that came along. */
/* Where things are. It is one module because every way of playing shares one game, one
   board and one run of turns; the parts below are its「/* ------- 」headings, in order.
     setting up    pieces · how many games are left · home · timers · screen ·
                   みんなで · じぶんで つくる · the game · who waits where
     by the game   くりひろい · おにごっこ · the hundred board · ふたごの コマ · サイコロしらべ
     a turn        dice · cards · a card for the adult · a turn
     thinking      みはりばん · そうだん · squares that can be chosen · かくれんぼ ·
                   かわわたり · 10の えき · きまりの みち · なぞの はこ · たからばこ
     moving        moving, landing and the end of a game */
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
  const CHASE_SIZE = 20, CHASE_NEED = 3, CHASE_ROUNDS = 10;   // おにごっこ: the board, how many to catch, turns each
  const NO_MARKS = { jump: [], back: [], poke: [] };
  const NUT = '🌰', BAG = '🧺', NUT_MAX = 5, COLLECT_SIZE = 30;   // くりひろい
  const SLIP_CHANCE = .35;                 // みはりばん: how often かずぴょん miscounts
  const PLAYS = ['goal', 'chase', 'collect', 'hide', 'river', 'treasure', 'make'];
  const MADE_EACH = 4, MADE_SLOTS = 3;     // じぶんで つくる: of each thing on a board, and boards kept
  const HIDE_NEED = 2, HIDE_ROUNDS = 10, GRASS = '🌿';                 // かくれんぼ: how many to find, turns each
  /* かわわたり: the dice, each with its six faces always in sight */
  const KINDS = [
    { id: 'small', icon: '🐢', label: 'ちいさい', say: '小さいサイコロ', faces: [1, 1, 2, 2, 3, 3] },
    { id: 'big', icon: '🐇', label: 'おおきい', say: '大きいサイコロ', faces: [4, 4, 5, 5, 6, 6] },
    { id: 'usual', icon: '🎲', label: 'ふつう', say: '普通のサイコロ', faces: [1, 2, 3, 4, 5, 6] }
  ];
  /* なぞの はこ: the same three dice, one in each box, not to be seen until worked out */
  const BOXES = [{ name: 'あか', say: '赤' }, { name: 'あお', say: '青' }, { name: 'きいろ', say: '黄色' }];
  const BOX_ASKS = 3;                      // 「まだ わからない」 questions in a game, at most
  const CAR = '🚗', CHEST = '🎁', OPENED = '💎', FLAG = '🚩', SHARP = 2;   // たからばこ: from how far ahead かずぴょん sees the last move
  const MIN_SIDE = 56;                     // px: smaller than this, the hundred board goes five rows at a time
  const BUDDY_BOND = 2;                    // a game together, a little less than a berry
  const FOLLOW_BOND = 1;                   // a Pokémon that came along: one question's worth
  const AUTO_STEP_MS = 620, AUTO_ROLL_MS = 900, AUTO_THINK_MS = 1100;   // pauses around a move, while something is said
  const WALK_MS = 310, WALK_BRISK_MS = 260, FLEE_MS = 210;               // from one square to the next

  let tallyEl, twinEl, rankEl, diffBtn, makeEl, makeStatus, makeBoardEl, paletteEl, questEl, makeActs,
    boxqEl, stationEl, node, statusEl, tipEl, boardEl, dieEl, die2El, cardsEl, tenBtn, bothBtn, chaseEl, basketsEl, nutBtn, watchEl, mapEl, cluesEl, kindsEl, sureEl, chestEl, adviseEl, rollBtn, goBtn, stepBtn,
    playersEl, leftEl, setupEl, playEl, endEl;
  let opts = { size: 20, rival: 'kazu', dice: 'one', family: '', look: '', way: '', from: 1, play: 'goal', watch: false, ask: false, tally: false, boxes: false, pattern: false, patLv: 0, station: false, slow: false,
    crowd: { n: 3, kazu: false, pokes: [] },
    river: 20, cup: 10, lead: 0, flags: {} };
  let game = null, token = 0, timers = [];

  /** a lesson the child has met, or cleared */
  const begun = id => !!(Games.byId[id] && (Store.introduced(id, 0) || Store.stars(id, 0) > 0));
  /** the adding boards open with addition, like「もんだいを だそう」 */
  const sumReady = () => begun('add');
  /** 「ちがい」 (the difference of the two dice) opens with subtraction */
  const subReady = () => begun('sub');
  const toGoal = () => opts.play === 'goal';
  const homeWay = () => toGoal() && opts.way === 'home';
  /** the lookout is for a child who has begun on the order of numbers, against かずぴょん */
  const watchReady = () => sumReady() || begun('seq');
  const modeOf = () => !toGoal() ? opts.play : opts.size >= 50 ? 'sum' : opts.dice === 'card' ? 'card' : opts.dice === 'pick' ? 'pick'
    : opts.dice === 'twin' && twinOk() ? 'twin' : 'one';
  /** ふたごの コマ: the race up a 20 or 30 board, two at a table */
  const twinOk = () => opts.play === 'goal' && opts.size < 50 && opts.way !== 'home' && opts.rival !== 'crowd';
  /** the direction of travel: up the numbers, or (the way home) down them; in
      おにごっこ, towards the Pokémon from whoever's turn it is */
  const baseDir = () => !game ? 1
    : game.chase ? (game.runner && game.runner < game.players[game.turn].pos ? -1 : 1)
    : game.home ? -1 : 1;
  const hasGoal = () => !game.home && !game.chase && !game.hide;
  const goalPos = () => game.home ? 0 : game.hide ? -1 : game.size;
  /** the games where かずぴょん's turn is mostly the child waiting */
  const brisk = () => !game.slow || game.chase || game.collect || game.hide || game.river;
  /** the pause `slow` when the child does each step, `quick` when the game goes by itself */
  const pace = (slow, quick) => game.slow ? slow : quick;
  /** a line of how to play: every time when the child does each step, otherwise once a game */
  function howTo(key, line){
    if (!game.slow && game.told[key]) return '';
    game.told[key] = true;
    return line;
  }
  const sayIf = (line, o) => { if (line) Sound.say(line, o); };
  const rowOf = n => n <= 0 ? 0 : Math.floor((n - 1) / 10);
  /** お正月 now, on the seasons' calendar */
  const nyNow = () => typeof Seasons !== 'undefined' && Seasons.isLive('newyear');
  /** the New Year board: on by itself at お正月, unless the child chose the usual one */
  const nyOn = () => nyNow() && opts.look !== 'plain';
  const nyGreeting = () => {
    const d = typeof Seasons !== 'undefined' && Seasons.date ? Seasons.date() : new Date();
    return d.getMonth() === 0 ? { text: 'あけまして おめでとう！', say: 'あけまして、おめでとう！' }
      : { text: 'よい おとしを！', say: 'よいお年を！' };
  };

  /* ---------------- pieces ---------------- */
  const pokePiece = p => el('img.sg-piece-img', { src: p.image, alt: '', draggable: 'false' });
  function childPiece(){
    const b = Buddy.info();
    return b ? { label: b.name, make: () => pokePiece(b), buddy: b.key }
             : { label: 'きみ', make: () => el('span.sg-piece-emoji', { text: '🧒' }) };
  }
  /** one of the child's own Pokémon, as a picture */
  function pokeInfo(key){
    if (!key || !Store.canBeBuddy(key)) return null;
    const r = PokemonStickers.owned(key);
    return r && r.image ? { key, name: r.name, image: r.image } : null;
  }
  const familyPoke = () => pokeInfo(opts.family);
  const RIVALS = {
    kazu: { label: 'かずぴょん', auto: true, make: () => mascotSVG('happy') },
    family: { label: 'おうちのひと', auto: false, make: () => {
      const p = familyPoke();
      return p ? pokePiece(p) : el('span.sg-piece-emoji.adult', { text: '🧑' });
    } }
  };
  /** Pokémon the child could hand the adult: their own, the companion last */
  function ownPokemon(){
    const buddy = Store.buddy();
    const keys = Store.ownedStickerKeys().filter(k => Store.canBeBuddy(k));
    return keys.filter(k => k !== buddy).concat(keys.filter(k => k === buddy)).map(pokeInfo).filter(Boolean);
  }

  /* ---------------- how many games are left ---------------- */
  const KAI = ['', 'いっかい', 'にかい', 'さんかい', 'よんかい', 'ごかい', 'ろっかい', 'ななかい', 'はっかい', 'きゅうかい', 'じゅっかい'];
  const kaiKana = n => KAI[n] || (n % 10 ? numKana(n - n % 10) + KAI[n % 10] : numKana(n).replace(/う$/, 'っ') + 'かい');
  const leftText = () => 'あと ' + Store.sugorokuLeft() + 'かい';
  const leftSay = () => Store.sugorokuLeft() ? 'あと、' + kaiKana(Store.sugorokuLeft()) + '、遊べるよ。'
    : 'すごろくは、あとゼロかい。レッスンを一つすると、もう一回、遊べるよ。';
  /** the count, large, at the top of the setup: a die for each game left (up to five), and the number */
  function paintLeft(){
    const n = Store.sugorokuLeft();
    clear(leftEl);
    leftEl.classList.toggle('none', !n);
    leftEl.append(...[
      n ? el('span.sg-left-dice', { text: '🎲'.repeat(Math.min(5, n)), 'aria-hidden': 'true' }) : null,
      el('span.sg-left-text', null, 'あと ', el('b', { text: String(n) }), ' かい'),
      el('span.sg-left-note', { text: n ? 'レッスンを すると 1かい ふえるよ' : 'レッスンを 1つ すると 1かい あそべるよ' })
    ].filter(Boolean));
  }
  /** start a game if there is one left; otherwise back to the setup, which says what to do */
  function play(){
    if (Store.useSugoroku()) return start();
    stop(); game = null; renderSetup();
    Sound.say(leftSay(), { delay: 60 });
  }
  function goHome(){ stop(); game = null; endPrint(); returnHome(); }
  /* With no games left, the way on is a lesson: the one home recommends now, opened
     straight away, so the child does not have to find it on the home screen. With
     nothing to recommend it is home, as before. */
  const lessonGame = () => { const rec = Diagnostic.current(); return rec && Games.byId[rec.gameId] || null; };
  const lessonText = () => { const g = lessonGame(); return g ? '📚 ' + g.name + ' を しに いく ▶' : '📚 レッスンを しに いく ▶'; };
  function lessonGo(){
    Sound.sfx.tap();
    if (!lessonGame()) return goHome();
    stop(); game = null;
    Diagnostic.startRecommended();
  }

  /* ---------------- home ---------------- */
  /** the card on the home screen; not before the first adventure has found a start */
  function homeCard(){
    if (Store.round() === 1 && Diagnostic.shouldRun()) return null;
    return el('button.home-quest.adventure-card.sugoroku-card', { type: 'button',
      'aria-label': 'かずの すごろく　' + leftText(),
      onclick(){ Sound.sfx.tap(); open(); } },
      el('span.icon', { text: '🎲', 'aria-hidden': 'true' }),
      el('span.copy', null, el('b', { text: 'かずの すごろく' }),
        el('small', { text: nyNow() ? '🎍 おしょうがつの ばん'
          : 'かずぴょんや かぞくと' })),
      el('span.sg-left-chip' + (Store.sugorokuLeft() ? '' : '.none'), { text: leftText() }),
      el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
  }

  /* ---------------- timers that die with the game ---------------- */
  let instant = false;          // test seam: run the game's pauses at once
  /** `fn`, unless the game it was meant for is over or another screen is up */
  const ifStill = (t, fn) => () => { if (t === token && UI.currentName() === 'sugoroku') fn(); };
  function later(fn, ms){
    const t = token;
    if (instant){ if (UI.currentName() === 'sugoroku') fn(); return; }
    // hidden, the game waits: かずぴょん used to take its turn with nobody watching
    const id = setTimeout(() => {
      timers = timers.filter(x => x !== id);
      whenShown(ifStill(t, fn));
    }, ms);
    timers.push(id);
  }
  /** …and not before the line being said is over: the next one cuts it off, and what was
      cut was the reason (「小さいサイコロかも…でも、まだ」) — which a child who cannot
      read yet has only from the voice. With the voice off nothing is waited for. */
  function laterSaid(fn, ms){
    if (instant) return later(fn, ms);
    later(() => {
      const t = token;
      // hidden, the voice stops and the wait is over: then it waits to be seen, as `later` does
      Sound.afterSpeech(() => whenShown(ifStill(t, fn)));
    }, ms);
  }
  function stop(){ token++; timers.forEach(clearTimeout); timers = []; }
  /* a test's queued dice do not outlive the game they were meant for */
  function clearQueued(){ pairs.length = 0; forced = null; nowPair = null; forcedFlee = null; forcedSlip = null; forcedHide = []; forcedKind = ''; forcedTake = 0; forcedAsk = null; }

  /* ---------------- screen ---------------- */
  function build(){
    if (node) return node;
    statusEl = el('div.sg-status', { role: 'status', 'aria-live': 'polite' });
    tipEl = el('div.sg-tip', { hidden: true });
    boardEl = el('div.sg-board');
    // a tab stop (when it can be chosen) that Enter and Space press, as a finger does
    dieEl = keyPress(el('div.sg-die', { 'aria-hidden': 'true', onclick(){ dieTapped(0); } }));
    die2El = keyPress(el('div.sg-die.second', { 'aria-hidden': 'true', hidden: true, onclick(){ dieTapped(1); } }));
    cardsEl = el('div.sg-cards', { hidden: true, role: 'group', 'aria-label': 'カード' });
    twinEl = el('div.sg-twins', { hidden: true, role: 'group', 'aria-label': 'めの つかいかた' });
    tenBtn = el('button.btn.sg-ten-btn', { type: 'button', hidden: true, onclick(){ tenTapped(); } },
      el('b', { text: '🔟' }), el('span', { text: '2まいで 10' }));
    diffBtn = el('button.btn.sg-ten-btn.sg-diff-btn', { type: 'button', hidden: true, 'aria-label': '2つの ちがい', onclick(){ diffTapped(); } });
    bothBtn = el('button.btn.sg-ten-btn.sg-both-btn', { type: 'button', hidden: true, onclick(){ bothTapped(); } },
      el('b', { text: '🎲＋🎲' }), el('span', { text: '2つ あわせて' }));
    chaseEl = el('div.sg-chase', { hidden: true });
    basketsEl = el('div.sg-baskets', { hidden: true });
    nutBtn = el('button.btn.btn-accent.sg-nut-btn', { type: 'button', hidden: true, onclick(){ nutTapped(); } });
    watchEl = el('div.sg-watch', { hidden: true, role: 'group', 'aria-label': 'みはりばん' });
    cluesEl = el('div.sg-clues', { hidden: true });
    kindsEl = el('div.sg-kinds', { hidden: true, role: 'group', 'aria-label': 'サイコロを えらぶ' });
    sureEl = el('div.sg-watch.sg-sure', { hidden: true, role: 'group', 'aria-label': 'かわに おちること、ある？' });
    boxqEl = el('div.sg-watch.sg-boxq', { hidden: true, role: 'group', 'aria-label': 'はこの なかは どれ？' });
    stationEl = el('div.sg-watch.sg-station', { hidden: true, role: 'group', 'aria-label': 'えきまで あと いくつ' });
    chestEl = el('div.sg-watch.sg-chest', { hidden: true, role: 'group', 'aria-label': 'たからばこ' });
    adviseEl = el('div.sg-watch.sg-advise', { hidden: true, role: 'group', 'aria-label': 'かずぴょんの そうだん' });
    mapEl = el('div.sg-map', { hidden: true, 'aria-hidden': 'true' });
    rollBtn = el('button.btn.btn-accent.sg-roll', { type: 'button', onclick(){ humanRoll(); } }, '🎲 サイコロを ふる');
    goBtn = el('button.btn.btn-accent.sg-go', { type: 'button', hidden: true, onclick(){ humanGo(); } }, 'これで すすむ ▶');
    stepBtn = el('button.btn.sg-stepwise', { type: 'button', hidden: true, onclick(){ humanStepwise(); } }, '👣 1つずつ すすむ');
    playersEl = el('div.sg-players');
    rankEl = el('div.sg-rank-row', { hidden: true, role: 'img', 'aria-label': 'じゅんばん' });
    leftEl = el('div.sg-left', { hidden: true });
    setupEl = el('div.sg-setup');
    endEl = el('div.sg-end', { hidden: true });
    makeStatus = el('div.sg-status', { role: 'status', 'aria-live': 'polite' });
    makeBoardEl = el('div.sg-board.sg-made');
    paletteEl = el('div.sg-palette', { role: 'group', 'aria-label': 'おくもの' });
    questEl = el('div.sg-quests');
    makeActs = el('div.sg-make-acts');
    makeEl = el('div.sg-make', { hidden: true }, makeStatus, el('div.sg-boardwrap', null, makeBoardEl), paletteEl, questEl, makeActs);
    tallyEl = el('div.sg-tally', { hidden: true, role: 'img', 'aria-label': 'サイコロしらべ' });
    playEl = el('div.sg-play', null, statusEl, tipEl, el('div.sg-boardwrap', null, boardEl, tallyEl), rankEl, basketsEl, cluesEl,
      el('div.sg-bottom', null, playersEl, chaseEl, mapEl,
        el('div.sg-dice', null, dieEl, die2El, cardsEl, twinEl, kindsEl, tenBtn, bothBtn, diffBtn, rollBtn, goBtn, stepBtn, nutBtn, watchEl, sureEl, boxqEl, stationEl, chestEl, adviseEl)));
    node = el('div#sugoroku', null,
      el('div.topbar', null,
        backBtn = el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
          onclick(e){ backTapped(e); } }, '←'),
        el('h2', { text: 'かずの すごろく' }), leftEl, speakBtn(() => speech())),
      setupEl, playEl, makeEl, endEl);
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

  /* ← in the middle of a game asks first, as the question screens do: the game was
     taken off the day's count when it started, so a stray tap would cost one.
     On the setup, the end and the editor it goes straight home as before. */
  let backBtn = null, backArmed = false, backAt = -Infinity, backTimer = 0, backWas = '';
  function disarmBack(){
    clearTimeout(backTimer);
    if (backArmed && statusEl.textContent === BACK_ASK) statusEl.textContent = backWas;
    backArmed = false;
    if (backBtn){ backBtn.textContent = '←'; backBtn.setAttribute('aria-label', 'もどる'); backBtn.classList.remove('armed'); }
  }
  const BACK_ASK = 'おわりに する？ もういちど おしてね';
  const midGame = () => !!game && !game.done && !playEl.hidden;
  function backTapped(e){
    // the other half of a double tap is not the「もういちど」that was asked for
    if (midGame() && backArmed && UI.tooSoon(e, backAt)) return;
    Sound.sfx.tap();
    if (midGame() && !backArmed){
      backArmed = true; backAt = performance.now(); backWas = statusEl.textContent;
      backBtn.textContent = '🏠';
      backBtn.setAttribute('aria-label', 'もういちど おすと おわる');
      backBtn.classList.add('armed');
      statusEl.textContent = BACK_ASK;
      Sound.say('終わりにする？もう一度押してね。', { delay: 60 });
      backTimer = setTimeout(disarmBack, 2600);
      return;
    }
    disarmBack();
    Sound.hush();
    goHome();
  }

  function speech(){
    if (!game && makeEl && !makeEl.hidden) return made.finished ? 'できたね！遊ぶを押すと、このすごろくで、遊べるよ。'
      : 'すごろくを、作ろう。下から、置くものを選んで、マスを触ってね。置いたら、試しに遊んでみよう。できたら、できたを、押してね。';
    if (!game) return Store.sugorokuLeft() ? 'すごろくだよ。だれと遊ぶか、どのすごろくにするかを選んで、はじめるを押してね。' + leftSay() : leftSay();
    if (game.hide && !game.done && game.phase !== 'roll' && game.phase !== 'move'){ const t = hideSpeech(); if (t) return t; }
    if (game.river && !game.done && (game.phase === 'kind' || game.phase === 'sure' || game.phase === 'boxq')){ const t = riverSpeech(); if (t) return t; }
    if (game.phase === 'advise') return askSay();
    if (game.phase === 'fruit' && game.pat) return fruitSay();
    if (game.phase === 'station' && game.stationQ) return stationSay();
    if (game.treasure && !game.done) return chestSpeech();
    if (game.done) return game.hide ? 'かくれんぼ、おしまい。また遊ぼうね。' : game.treasure ? '宝探し、おしまい。また遊ぼうね。' : game.chase ? 'おにごっこ、おしまい。また遊ぼうね。' : game.home ? 'おうちに着いたね。また遊ぼうね。' : 'ゴール！また遊ぼうね。';
    const p = game.players[game.turn];
    if (game.phase === 'predict') return (p.auto ? 'ぼく、どこに止まるかな？' : p.label + 'は、どこに止まるかな？') + 'いま、' + (p.pos ? numKana(p.pos) : 'スタート') + 'にいるよ。止まると思うマスを、タップしてね。';
    if (game.phase === 'watch') return WATCH_ASK;
    if (game.phase === 'fix') return WATCH_FIX;
    if (game.phase === 'why') return WATCH_WHY;
    if (game.phase === 'gather' && !p.auto) return '拾ったくりを、枠に入れよう。';
    if (game.phase === 'wrap' && !p.auto) return '十個、そろったよ。かごに入れよう。';
    if (game.phase === 'choose' && game.twin) return p.label + 'の番。' + (p.auto ? '' : 'サイコロの目を、どっちのコマに使うか、選んでね。触ると、止まるマスが光るよ。');
    if (game.phase === 'choose') return p.label + 'の番。' + (p.auto ? '' : game.mode === 'card'
      ? 'どのカードで進むか、選んでね。カードを触ると、止まるマスが光るよ。'
      : game.chase && game.slow ? runnerName() + 'まで、あといくつかな？点のついたマスを数えて、サイコロを選んでね。ぴったり止まると、つかまえられるよ。'
      : game.collect ? 'どっちのサイコロだと、くりをたくさん拾えるかな？サイコロを触って、確かめてね。'
      : 'どっちのサイコロで進むか、選んでね。サイコロを触ると、止まるマスが光るよ。');
    if (game.phase === 'guess') return p.label + 'の番。' + (p.auto ? '' : '二つのサイコロを合わせた数だけ進むよ。止まるマスを、先にタップしてね。');
    if (game.phase === 'move') return p.label + 'の番。' + (p.auto || !game.slow ? '' : (game.home
      ? '光っているマスを、一つずつタップして、おうちへ帰ろう。' : '光っているマスを、一つずつタップして進もう。')
      + '止まるマスが分かったら、そのマスをタップしても、進めるよ。');
    return p.label + 'の番だよ。' + (p.auto ? '' : 'サイコロを振ってね。');
  }

  function open(){
    build(); stop(); game = null; disarmBack(); parked = {}; dropArmed = false;
    const last = Store.sugoroku();
    Object.assign(opts, last || { lead: 0, flags: {}, ask: false, station: false, slow: false });   // the way it was played last time
    if (opts.size >= 50 && !sumReady()) opts.size = 20;
    renderSetup();
    UI.show('sugoroku');
    fitSetup();
    Sound.say((nyOn() ? 'お正月の、' : '') + (Store.sugorokuLeft() ? 'すごろくだよ。だれと遊ぶ？' : leftSay()), { delay: 160 });
  }

  /* A choice that this way of playing does not have (みんなで in おにごっこ, コマ2つ on
     the way home) is shown as what the game will really be — 「おうちのひと」, 「1つ」 —
     instead of a row with nothing chosen, and comes back when the way that has it is
     chosen again, unless something else was picked meanwhile. */
  let parked = {};
  function settleChoices(){
    if (opts.rival === 'crowd' && !crowdOk()){ opts.rival = 'family'; parked.rival = 'crowd'; }
    else if (parked.rival === 'crowd' && opts.rival === 'family' && crowdOk()){ opts.rival = 'crowd'; delete parked.rival; }
    const diceShown = toGoal() && opts.size < 50;
    if (diceShown && opts.dice === 'twin' && !twinOk()){ opts.dice = 'one'; parked.dice = 'twin'; }
    else if (diceShown && parked.dice === 'twin' && opts.dice === 'one' && twinOk()){ opts.dice = 'twin'; delete parked.dice; }
  }
  /** the iPad woke on another day with the choices up:「あと 0かい」was yesterday's */
  let setupDay = null;
  function newDay(){
    if (UI.currentName() !== 'sugoroku' || !setupEl || setupEl.hidden || setupDay === Store.dayNumber()) return;
    renderSetup(); fitSetup();
  }
  function renderSetup(){
    setupDay = Store.dayNumber();
    settleChoices();
    clear(setupEl); paintLeft();
    setupEl.classList.toggle('spent', !Store.sugorokuLeft());
    leftEl.hidden = false; setupEl.hidden = false; playEl.hidden = true; endEl.hidden = true; makeEl.hidden = true;
    const me = childPiece();
    const option = (on, data, label, icon, say, pickIt) => el('button.btn.sg-option' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), dataset: data,
      onclick(){ Sound.sfx.tap(); pickIt(); renderSetup(); Sound.say(say, { delay: 60 }); }
    }, icon, el('span', { text: label }));
    const choice = (group, value, label, icon, say) => option(opts[group] === value, { group, value: String(value) },
      label, icon, say, () => { opts[group] = value; delete parked[group]; });
    /* a choice this way of playing does not have stays where it is, pale, and says why
       when touched, so the rows do not jump about from one way of playing to the next */
    const offChoice = (group, value, label, icon, why, say) => el('button.btn.sg-option.unavailable', {
      type: 'button', 'aria-disabled': 'true', dataset: { group, value: String(value) },
      onclick(e){
        Sound.sfx.tap(); Sound.say(say, { delay: 60 });
        // written under its row too, until something else is chosen
        $$('.sg-offnote', setupEl).forEach(x => x.remove());
        e.currentTarget.closest('.sg-options').after(el('div.sg-offnote', { role: 'status', text: why }));
        fitSetup();
      }
    }, icon, el('span', { text: label }));
    /* a board: its size, and whether it is the way home */
    const board = (size, way, label, icon, say) => option(opts.size === size && opts.way === way,
      { group: 'size', value: way ? way : String(size) }, label, icon, say, () => { opts.size = size; opts.way = way; });
    const sizes = [
      board(20, '', '20まで', el('b.sg-size', { text: '1→20' }), '20までの、すごろく。'),
      board(30, '', '30まで（ながい）', el('b.sg-size', { text: '1→30' }), '30までの、長いすごろく。'),
      board(20, 'home', 'かえりみち', el('b.sg-size.home', { text: '20→0' }),
        'かえりみちの、すごろく。')
    ];
    if (sumReady() && !crowdOn()){
      sizes.push(board(50, '', 'たしざん サイコロ', el('b.sg-size', { text: '1→50' }),
        '50までの、たしざんすごろく。'));
      sizes.push(board(100, '', '100まで', el('b.sg-size', { text: '1→100' }),
        '100までの、すごろく。'));
    }
    const goalGame = toGoal(), diceRow = goalGame && opts.size < 50;
    setupEl.classList.toggle('tight', (goalGame || opts.play === 'river' || opts.play === 'treasure' || opts.play === 'make')
      && (opts.rival === 'family' || crowdOn()));
    const way = (value, icon, label, say) => el('button.btn.sg-play-tab' + (opts.play === value ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(opts.play === value), dataset: { group: 'play', value },
      onclick(){ Sound.sfx.tap(); opts.play = value; renderSetup(); Sound.say(say, { delay: 60 }); }
    }, el('span', { text: icon, 'aria-hidden': 'true' }), el('span', { text: label }));
    setupEl.append(...[
      el('div.sg-play-tabs', { role: 'group', 'aria-label': 'あそびかた' },
        way('goal', '🏁', 'ゴールまで', 'ゴールまで進む、すごろく。'),
        way('chase', '🏃', 'おにごっこ', 'おにごっこの、すごろく。'),
        way('collect', NUT, 'くりひろい', 'くりひろいの、すごろく。'),
        way('hide', GRASS, 'かくれんぼ', 'かくれんぼの、すごろく。'),
        way('river', '🌊', 'かわわたり', '川渡りの、すごろく。'),
        way('treasure', CHEST, 'たからばこ', '宝箱の、すごろく。'),
        way('make', '✏️', 'つくる', '自分で作る、すごろく。')),
      el('div.sg-me', null, ...[el('span.sg-piece', null, me.make()),
        el('span', { text: me.buddy ? me.label + 'で すすむよ' : 'きみの コマ' }),
        nyNow() ? lookToggle() : null, tallyOk() ? tallyToggle() : null, opts.play !== 'treasure' ? slowToggle() : null].filter(Boolean)),
      el('div.sg-question', { text: 'だれと あそぶ？' }),
      el('div.sg-options', null,
        choice('rival', 'kazu', 'かずぴょん', el('span.sg-piece', null, RIVALS.kazu.make()), 'かずぴょんと、遊ぼう。'),
        choice('rival', 'family', 'おうちのひと', el('span.sg-piece', null, RIVALS.family.make()), 'おうちの人と、交代で遊ぼう。'),
        crowdOk() ? choice('rival', 'crowd', 'みんなで', el('span.sg-piece.sg-crowd-icon', { text: '👨‍👩‍👧' }),
          'みんなで、遊ぼう。')
          : offChoice('rival', 'crowd', 'みんなで', el('span.sg-piece.sg-crowd-icon', { text: '👨‍👩‍👧' }),
            /* on the race to the goal already: it is the long boards it cannot have */
            opts.play === 'goal' ? '「みんなで」は 「1→20」か 「1→30」で あそべるよ' : '「みんなで」は 🏁「ゴールまで」で あそべるよ',
            opts.play === 'goal' ? 'みんなでは、20までか、30までの、すごろくで、遊べるよ。' : 'みんなでは、ゴールまでの、すごろくで、遊べるよ。'),
        (opts.rival === 'kazu' && opts.play !== 'treasure') || crowdOn() ? askToggle() : null,
        opts.rival === 'kazu' && opts.play !== 'treasure' && watchReady() ? watchToggle() : null),
      opts.rival === 'family' ? familyPicker() : null,
      crowdOn() ? crowdPicker() : null,
      /* the one line about the way of playing: a child who cannot read it touches it and hears it */
      goalGame || opts.play === 'make' ? null : el('button.sg-chase-note', { type: 'button',
        onclick(){ Sound.sfx.tap(); Sound.say(NOTES[opts.play], { delay: 40 }); } },
        el('span.sg-note-ear', { text: '🔊', 'aria-hidden': 'true' }), el('span', { text: NOTES[opts.play] })),
      opts.play === 'river' ? el('div.sg-options', null,
        choice('river', 20, '20まで', el('b.sg-size', { text: '1→20' }), '20までの、川渡り。'),
        choice('river', 30, '30まで（ながい）', el('b.sg-size', { text: '1→30' }), '30までの、長い川渡り。'), boxesToggle()) : null,
      opts.play === 'make' ? el('div.sg-question', { text: 'どの すごろく？' }) : null,
      opts.play === 'make' ? madeChoices() : null,
      opts.play === 'make' && madePick() ? dropMadeBtn() : null,
      opts.play === 'make' ? el('div.sg-question', { text: finishedPick() ? 'サイコロは？' : 'ためす ときの サイコロは？' }) : null,
      opts.play === 'make' ? el('div.sg-options', null,
        choice('dice', 'one', '1つ', el('span.sg-dice-icon', { text: '🎲' }), 'サイコロ一つで、試そう。'),
        choice('dice', 'pick', '2つから えらぶ', el('span.sg-dice-icon', { text: '🎲🎲' }), 'サイコロを二つ振って、どっちで進むか選ぶよ。')) : null,
      opts.play === 'treasure' ? el('div.sg-question', { text: 'たからばこは どこ？' }) : null,
      opts.play === 'treasure' ? el('div.sg-options', null, ...CUPS.map(n =>
        choice('cup', n, n + 'の マス', el('b.sg-size', { text: CHEST + n }), '宝箱は、' + numKana(n) + 'のマス。'))) : null,
      !goalGame ? null : el('div.sg-question', { text: 'どの すごろく？' }),
      !goalGame ? null : el('div.sg-options' + (sizes.length > 3 ? '.many' : ''), null, ...sizes),
      goalGame && opts.size >= 50 && sumReady() && opts.slow ? el('div.sg-options', null, stationToggle()) : null,
      diceRow ? el('div.sg-question', { text: 'サイコロは？' }) : null,
      diceRow ? el('div.sg-options', null,
        choice('dice', 'one', '1つ', el('span.sg-dice-icon', { text: '🎲' }), 'サイコロ一つで、遊ぼう。'),
        choice('dice', 'pick', '2つから えらぶ', el('span.sg-dice-icon', { text: '🎲🎲' }),
          'サイコロを二つ振って、どっちで進むか選ぶよ。'),
        choice('dice', 'card', 'カード', el('span.sg-dice-icon', { text: '🃏' }),
          'ポケモンのカードで進むよ。'),
        opts.way !== 'home' && !crowdOn() ? choice('dice', 'twin', 'コマ2つ', el('span.sg-dice-icon', { text: '👯' }),
          'コマが二つになるよ。')
          : offChoice('dice', 'twin', 'コマ2つ', el('span.sg-dice-icon', { text: '👯' }),
            opts.way === 'home' ? '「コマ2つ」は 「かえりみち」では おやすみだよ' : '「コマ2つ」は 「みんなで」の ときは おやすみだよ',
            opts.way === 'home' ? 'コマ二つは、かえりみちでは、お休みだよ。' : 'コマ二つは、みんなでの時は、お休みだよ。'),
        patternOk() ? patternToggle() : null) : null,
      goalGame && opts.size === 100 ? el('div.sg-question', { text: 'どこから？' }) : null,
      goalGame && opts.size === 100 ? el('div.sg-options', null,
        choice('from', 1, '1から', el('b.sg-size', { text: '1→100' }), '1から、100まで。'),
        choice('from', 51, '51から（みじかい）', el('b.sg-size', { text: '51→100' }), '51から、100まで。')) : null,
      Store.sugorokuLeft() && finishedPick() ? madeStartRow()
        : Store.sugorokuLeft() ? el('button.btn.btn-accent.sg-start-btn', { type: 'button',
        onclick(){ Sound.sfx.tap(); Store.setSugoroku(opts); chests = { games: 0, by: [0, 0], behind: 0 };
          if (opts.play === 'make') return makeStart();
          play(); } }, opts.play !== 'make' ? 'はじめる ▶' : madePick() ? '✏️ つづきを つくる ▶' : '✏️ つくる ▶')
        : el('button.btn.btn-accent.sg-start-btn.sg-lesson-btn', { type: 'button',
          onclick(){ lessonGo(); } }, lessonText())
    ].filter(Boolean));
    fitSetup();
  }
  /* When everything does not fit on the screen (an iPad on its side with many ways to
     choose), the setup takes the closer spacing it has for an adult at the table, so
     「はじめる」 is not left below the edge. */
  function fitSetup(){
    if (setupEl.hidden || !setupEl.clientHeight || setupEl.classList.contains('tight')) return;
    if (setupEl.scrollHeight > setupEl.clientHeight + 1) setupEl.classList.add('tight');
  }

  const CUPS = [10, 11, 12];
  /* a button says its name and no more; how to play is here, for whoever touches the 🔊 */
  const NOTES = {
    chase: 'にげる ポケモンに ぴったり とまると、つかまえられるよ',
    collect: 'とまった マスの くりを ひろって、10こずつ かごに いれよう',
    hide: 'どこかの マスに かくれた なかまを、てがかりで みつけよう',
    river: 'サイコロを ふる まえに えらんで、かわを わたろう',
    treasure: 'かわりばんこに 1マスか 2マス。たからばこに ちょうど とめた ひとが あけられるよ',
    make: 'ジャンプ・もどる・ポケモンを じぶんで おいて、ためして、なおそう'
  };

  /** at お正月: the New Year board, or the usual one */
  function lookToggle(){
    const on = nyOn();
    return asSwitch(el('button.btn.sg-look' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), 'aria-label': 'おしょうがつの すごろく',
      onclick(){
        Sound.sfx.tap(); opts.look = on ? 'plain' : 'newyear'; renderSetup();
        Sound.say(on ? 'いつもの、すごろく。' : 'お正月の、すごろく！', { delay: 60 });
      }
    }, el('span', { text: NY.start, 'aria-hidden': 'true' }), el('span', { text: 'おしょうがつ' }),
      el('span.sg-look-check', { text: on ? '✓' : '', 'aria-hidden': 'true' })));
  }

  /* Every on/off on the setup is one kind of switch, set apart from the choices: a
     track with a knob that slides over when it is on, in one colour. The six had
     grown four looks (red, orange, purple, plain) and an empty ✓ when off, so a
     child could not tell a switch from one more board to choose. */
  function asSwitch(btn){
    btn.classList.add('sg-switch');
    btn.append(el('span.sg-knob', { 'aria-hidden': 'true' }, el('i')));
    return btn;
  }

  /** the child taps every square (and is asked things), or the piece goes by itself */
  function slowToggle(){
    const on = !!opts.slow;
    return asSwitch(el('button.btn.sg-slow-toggle' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), 'aria-label': '1つずつ タップ',
      onclick(){
        Sound.sfx.tap(); opts.slow = !on; renderSetup();
        Sound.say(on ? 'コマが、自分で進むよ。' : 'マスを、一つずつ、タップして進むよ。', { delay: 60 });
      }
    }, el('span', { text: '👣', 'aria-hidden': 'true' }), el('span', { text: '1つずつ タップ' }),
      el('span.sg-look-check', { text: on ? '✓' : '', 'aria-hidden': 'true' })));
  }

  /** きまりの みち: the fruit pattern, on two dice to choose from */
  function patternToggle(){
    const on = patternOn();
    return asSwitch(el('button.btn.sg-flag.sg-pattern-toggle' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), 'aria-label': 'きまりの みち',
      onclick(){
        Sound.sfx.tap(); opts.pattern = !on; if (!on) opts.dice = 'pick'; renderSetup();
        Sound.say(on ? 'いつもの、すごろく。' : 'きまりの道だよ。', { delay: 60 });
      }
    }, el('span', { text: '🍎', 'aria-hidden': 'true' }), el('span', { text: 'きまりの みち' }),
      el('span.sg-look-check', { text: on ? '✓' : '', 'aria-hidden': 'true' })));
  }

  /** なぞの はこ: かわわたり with the dice hidden in boxes */
  function boxesToggle(){
    const on = !!opts.boxes;
    return asSwitch(el('button.btn.sg-flag.sg-boxes-toggle' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), 'aria-label': 'なぞの はこ',
      onclick(){
        Sound.sfx.tap(); opts.boxes = !on; renderSetup();
        Sound.say(on ? 'サイコロは、いつもの、見えるサイコロ。' : 'なぞの箱だよ。', { delay: 60 });
      }
    }, el('span', { text: CHEST, 'aria-hidden': 'true' }), el('span', { text: 'はこに かくす' }),
      el('span.sg-look-check', { text: on ? '✓' : '', 'aria-hidden': 'true' })));
  }

  /** みはりばん: かずぴょん's counting is checked by the child */
  function watchToggle(){
    const on = !!opts.watch;
    return asSwitch(el('button.btn.sg-look.sg-watch-toggle' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), 'aria-label': 'かずぴょんの みはりばん',
      onclick(){
        Sound.sfx.tap(); opts.watch = !on; renderSetup();
        Sound.say(on ? 'みはりばんは、お休み。' : 'みはりばんだよ。', { delay: 60 });
      }
    }, el('span', { text: '🔍', 'aria-hidden': 'true' }), el('span', { text: 'みはりばん する' }),
      el('span.sg-look-check', { text: on ? '✓' : '', 'aria-hidden': 'true' })));
  }

  /** そうだん: on かずぴょん's turn, it asks the child which way to go, or where it will stop */
  function askToggle(){
    const on = opts.ask !== false;
    return asSwitch(el('button.btn.sg-ask-toggle' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), 'aria-label': 'かずぴょんと そうだん',
      onclick(){
        Sound.sfx.tap(); opts.ask = !on; renderSetup();
        Sound.say(on ? 'そうだんは、お休み。' : 'そうだんだよ。', { delay: 60 });
      }
    }, el('span', { text: '💬', 'aria-hidden': 'true' }), el('span', { text: 'そうだん する' }),
      el('span.sg-look-check', { text: on ? '✓' : '', 'aria-hidden': 'true' })));
  }

  /* ---------------- みんなで: three or four at one iPad ----------------
     The race to the goal (20, 30 or the way home; one die, two to choose from or cards)
     for the child and two or three others passed the iPad — おうちのひと, and かずぴょん
     if the child wants it in. Each adult's piece is one of the child's own Pokémon,
     different for each, and a tap on it changes it. A row under the board keeps
     everybody in order, 1ばん to 4ばん, after every move: with four, the order changes
     about thirteen times in a game (two: about twice), so「なんばんめ」— where first
     graders stumble — keeps coming up. Everybody plays to the goal, and the end shows
     all the places. On the others' turns (most of the game, three quarters with four)
     the child is asked now and then where they will stop: the そうだん of かずぴょん's
     turn, widened to everybody. Small groups at one board did as well as pairs in
     Ramani, Siegler & Hitti (2012). */
  const SEAT_FACES = ['🧑', '👩', '👴', '👵'];
  const crowdOk = () => (opts.play === 'goal' && opts.size < 50) || opts.play === 'make';
  const crowdOn = () => opts.rival === 'crowd' && crowdOk();
  function crowdConf(){
    const c = opts.crowd && typeof opts.crowd === 'object' ? opts.crowd : {};
    return { n: c.n === 4 ? 4 : 3, kazu: !!c.kazu, pokes: Array.isArray(c.pokes) ? c.pokes.slice(0, 3) : [] };
  }
  /** the adults' pieces: as chosen, or else one of the child's own Pokémon nobody has yet */
  function seatPokes(){
    const c = crowdConf(), adults = c.n - 1 - (c.kazu ? 1 : 0), own = ownPokemon().filter(p => p.key !== Store.buddy());
    const used = [], out = [];
    for (let i = 0; i < adults; i++){
      let key = c.pokes[i] && pokeInfo(c.pokes[i]) && !used.includes(c.pokes[i]) ? c.pokes[i] : '';
      if (!key){ const free = own.find(p => !used.includes(p.key) && !c.pokes.includes(p.key)) || own.find(p => !used.includes(p.key)); key = free ? free.key : ''; }
      if (key) used.push(key);
      out.push(key);
    }
    return out;
  }
  function crowdSeats(){
    const c = crowdConf(), keys = seatPokes();
    const seats = keys.map((key, i) => {
      const info = pokeInfo(key), face = SEAT_FACES[i % SEAT_FACES.length];
      return { id: 'family', seat: i, poke: key, auto: false,
        label: info ? info.name : 'おうちのひと' + (keys.length > 1 ? ' ' + ['ひとりめ', 'ふたりめ', 'さんにんめ'][i] : ''),
        make: () => info ? pokePiece(info) : el('span.sg-piece-emoji', { text: face }) };
    });
    if (c.kazu) seats.push({ id: 'kazu', label: RIVALS.kazu.label, auto: true, make: RIVALS.kazu.make });
    return seats;
  }
  function crowdPicker(){
    const c = crowdConf(), keys = seatPokes();
    const setC = patch => { opts.crowd = Object.assign(crowdConf(), patch); };
    const nBtn = n => el('button.btn.sg-crowd-n' + (c.n === n ? '.selected' : ''), { type: 'button', 'aria-pressed': String(c.n === n), dataset: { crowd: String(n) },
      onclick(){ Sound.sfx.tap(); setC({ n }); renderSetup(); Sound.say(n + 'にんで、遊ぼう。', { delay: 60 }); } }, n + 'にん');
    const kazuBtn = el('button.btn.sg-crowd-kazu' + (c.kazu ? '.selected' : ''), { type: 'button', 'aria-pressed': String(c.kazu),
      onclick(){ Sound.sfx.tap(); setC({ kazu: !c.kazu }); renderSetup(); Sound.say(c.kazu ? 'かずぴょんは、お休み。' : 'かずぴょんも、入るよ。', { delay: 60 }); } },
      el('span.sg-piece', null, RIVALS.kazu.make()), el('span', { text: 'かずぴょんも' }), el('span.sg-look-check', { text: c.kazu ? '✓' : '' }));
    /* a tap on a seat gives that adult the next of the child's Pokémon */
    const own = ownPokemon().filter(p => p.key !== Store.buddy());
    const seatBtn = (key, i) => {
      const info = pokeInfo(key);
      return el('button.sg-pick.sg-seat', { type: 'button', dataset: { seat: String(i) }, 'aria-label': (info ? info.name : 'おうちのひと') + '　かえる',
        onclick(){
          Sound.sfx.tap();
          if (!own.length) return;
          const others = keys.filter((k, j) => j !== i);
          let at = own.findIndex(p => p.key === key);
          for (let step = 1; step <= own.length; step++){
            const next = own[(at + step) % own.length];
            if (!others.includes(next.key)){ const pokes = keys.slice(); pokes[i] = next.key; setC({ pokes }); break; }
          }
          renderSetup();
          const now = pokeInfo(crowdConf().pokes[i]);
          if (now) Sound.say(now.name + '！', { delay: 60 });
        } }, info ? el('img', { src: info.image, alt: '', draggable: 'false', loading: 'lazy' }) : el('span.sg-piece-emoji', { text: SEAT_FACES[i % SEAT_FACES.length] }));
    };
    /* one row, so the setup still fits an iPad on its side */
    return el('div.sg-options.sg-crowd-row', null, nBtn(3), nBtn(4), kazuBtn,
      el('div.sg-picks.sg-seats', { role: 'group', 'aria-label': 'おうちのひとの コマ　さわると かわるよ' }, ...keys.map(seatBtn)));
  }
  /** the end: everybody in the order they got home */
  function podium(){
    return el('div.sg-podium', null, ...ranking().map(x => el('div.sg-podium-place' + (x.i === 0 ? '.me' : ''), null,
      el('b', { text: x.place + 'ばんめ' }), el('span.sg-piece', null, game.players[x.i].make()), el('span', { text: game.players[x.i].label }))));
  }

  /** the child hands the adult a piece: 🧑, or one of their own Pokémon */
  function familyPicker(){
    const row = el('div.sg-picks', { role: 'group', 'aria-label': 'おうちのひとの コマ' });
    const pickBtn = (value, inner, label, say) => el('button.sg-pick' + (opts.family === value ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(opts.family === value), 'aria-label': label, title: label,
      dataset: { family: value },
      onclick(){ Sound.sfx.tap(); opts.family = value; renderSetup(); Sound.say(say, { delay: 60 }); }
    }, inner);
    row.append(pickBtn('', el('span.sg-piece-emoji.adult', { text: '🧑' }), 'いつもの コマ', 'いつものコマだね。'));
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

  /* ---------------- じぶんで つくる: a board the child makes ----------------
     The child puts jumps (2 on), steps back (1 back) and their own Pokémon on a 20 or
     30 board, at most four of each, never on 1 or the goal. Each jump and step back
     carries an arrow to the square it sends a piece to, so what a placing does is
     there to be seen before anyone plays. 「ためしに あそぶ」 plays it as an ordinary
     game; at the end かずぴょん says what it noticed (stuck on steps back, a Pokémon
     nobody stopped on), and 「なおす」 goes back to the board. Three おだい ask for a
     placing with a reason, none with one answer. Boards are kept (three); making
     one takes one of the day's games, with its first try included, and printing it
     for the table takes nothing. 「できた」 keeps the board as finished (it was kept as it
     went, too, so nothing is lost by leaving): the tools step aside, and the board can
     be played at once, or later from the setup with 「あそぶ」 — a game like any other,
     with かずぴょん, the family or everybody. */
  const made = { board: null, slot: -1, tool: 'jump', poke: '', credit: 0, metTwo: false, wipe: false, finished: false };
  const blankBoard = size => ({ size, jump: [], back: [], pokes: {} });
  function madeMarks(b){
    return { jump: b.jump.slice(), back: b.back.slice(), poke: Object.keys(b.pokes).map(Number) };
  }
  const madeCount = b => b.jump.length + b.back.length + Object.keys(b.pokes).length;
  function madeName(b){
    const first = Object.keys(b.pokes).map(n => pokeInfo(b.pokes[n])).find(Boolean);
    return first ? first.name + 'の すごろく' : 'じぶんの すごろく';
  }
  /** the make tab's choices: the boards kept, and a new one of 20 or 30 */
  function madeChoices(){
    const boards = Store.sugorokuBoards();
    if (opts.slot === undefined || opts.slot >= boards.length) opts.slot = boards.length ? 0 : -1;
    const opt = (slot, size, label, icon, say) => el('button.btn.sg-option' + (opts.slot === slot && (slot >= 0 || opts.makeSize === size) ? '.selected' : ''), {
      type: 'button', dataset: { group: 'slot', value: slot >= 0 ? String(slot) : 'new' + size },
      'aria-pressed': String(opts.slot === slot && (slot >= 0 || opts.makeSize === size)),
      onclick(){ Sound.sfx.tap(); opts.slot = slot; dropArmed = false; if (slot < 0) opts.makeSize = size; renderSetup(); Sound.say(say, { delay: 60 }); }
    }, icon, el('span', { text: label }));
    const row = el('div.sg-options.many');
    boards.forEach((b, i) => row.append(b.done
      ? opt(i, b.size, madeName(b), el('b.sg-size.done', { text: '✅1→' + b.size }), madeName(b) + '。')
      : opt(i, b.size, madeName(b) + '（つくりかけ）', el('b.sg-size', { text: '✏️1→' + b.size }),
        madeName(b) + '。作りかけだよ。')));
    if (boards.length < MADE_SLOTS){
      if (!opts.makeSize) opts.makeSize = 20;
      row.append(opt(-1, 20, 'あたらしく（20）', el('b.sg-size', { text: '✨1→20' }), '新しい、20までのすごろくを作ろう。'),
        opt(-1, 30, 'あたらしく（30）', el('b.sg-size', { text: '✨1→30' }), '新しい、30までのすごろくを作ろう。'));
    }
    return row;
  }
  /* Three boards are kept, and with three the new one is not offered: the chosen board
     can be thrown away to make room. It is the child's own work, so the first tap only
     asks, out loud, and the second within a moment throws it away. */
  let dropArmed = false, dropTimer = 0, dropArmedAt = -Infinity;
  function dropMadeBtn(){
    const b = madePick();
    const btn = el('button.btn.sg-drop-made' + (dropArmed ? '.armed' : ''), { type: 'button',
      onclick(e){
        if (dropArmed && UI.tooSoon(e, dropArmedAt)) return;
        Sound.sfx.tap();
        if (!dropArmed){
          dropArmed = true; dropArmedAt = performance.now(); renderSetup();
          Sound.say(madeName(b) + 'を、すてる？すてるなら、もう一度押してね。', { delay: 60 });
          clearTimeout(dropTimer);
          dropTimer = setTimeout(() => { dropArmed = false; if (UI.currentName() === 'sugoroku' && !setupEl.hidden && !game) renderSetup(); }, 3000);
          return;
        }
        dropArmed = false; clearTimeout(dropTimer);
        Store.removeSugorokuBoard(opts.slot);
        opts.slot = undefined;
        renderSetup();
        Sound.say('すてたよ。新しく、作れるよ。', { delay: 60 });
      } }, dropArmed ? '🗑 もういちど おすと すてるよ' : '🗑 この すごろくを すてる');
    return el('div.sg-drop-row', null, btn);
  }
  /** the kept board chosen in the make tab, or null; finishedPick: only one 「できた」 was pressed on */
  function madePick(){
    if (opts.play !== 'make' || !(opts.slot >= 0)) return null;
    return Store.sugorokuBoards()[opts.slot] || null;
  }
  const finishedPick = () => { const b = madePick(); return b && b.done ? b : null; };
  /** a finished board in the setup: play it (a game), or mend it (a game, with one try in it) */
  function madeStartRow(){
    const go = fn => { Sound.sfx.tap(); Store.setSugoroku(opts); chests = { games: 0, by: [0, 0], behind: 0 }; fn(); };
    return el('div.sg-start-row', null,
      el('button.btn.btn-accent.sg-start-btn.sg-play-made', { type: 'button', onclick(){ go(() => playMade(opts.slot)); } }, '▶ あそぶ'),
      el('button.btn.sg-start-btn.sg-mend-made', { type: 'button', onclick(){ go(makeStart); } }, '✏️ なおす'));
  }
  /** 「つくる」 from the setup: it takes one of today's games, with one try of the board in it */
  function makeStart(){
    if (!Store.useSugoroku()){ renderSetup(); return Sound.say(leftSay(), { delay: 60 }); }
    const boards = Store.sugorokuBoards();
    made.slot = opts.slot >= 0 && opts.slot < boards.length ? opts.slot : -1;
    made.board = made.slot >= 0 ? boards[made.slot] : blankBoard(opts.makeSize === 30 ? 30 : 20);
    made.credit = 1; made.metTwo = false; made.tool = 'jump'; made.poke = '';
    openEditor(true);
  }
  function openEditor(first){
    build(); stop(); game = null;
    if (!made.board) return renderSetup();
    made.wipe = false; made.finished = false;
    leftEl.hidden = true; setupEl.hidden = true; playEl.hidden = true; endEl.hidden = true; makeEl.hidden = false;
    UI.show('sugoroku');
    paintEditor();
    setMakeStatus('マスを さわって おこう');
    Sound.say(first ? (madeCount(made.board) ? 'すごろくを、直そう。' : 'すごろくを、作ろう！')
      + '下から、置くものを選んで、マスを触ってね。置いたら、試しに遊んでみよう。' : 'どこを、直す？', { delay: 120 });
  }
  function setMakeStatus(t){ makeStatus.textContent = t; }
  /** what is on square n of the board being made: 'jump', 'back', a sticker key, or '' */
  function madeAt(b, n){
    return b.jump.includes(n) ? 'jump' : b.back.includes(n) ? 'back' : b.pokes[n] || '';
  }
  // no further than the goal, where the game stops too
  const madeTo = (kind, n) => kind === 'jump' ? Math.min(n + JUMP, made.board.size) : n - BACK;
  function nextStar(b){
    const on = Object.values(b.pokes);
    for (let i = 1; i <= MADE_EACH + 1; i++){ const k = i === 1 ? 'star' : 'star' + i; if (!on.includes(k)) return k; }
    return 'star';
  }
  function paintEditor(){
    const b = made.board;
    clear(makeBoardEl);
    makeBoardEl.style.setProperty('--sg-rows', String(b.size / 10));
    const grid = el('div.sg-grid');
    for (let n = 1; n <= b.size; n++){
      const what = madeAt(b, n), goal = n === b.size, poke = what && what !== 'jump' && what !== 'back' ? pokeInfo(what) : null;
      const sources = ['jump', 'back'].filter(k => b[k].some(x => madeTo(k, x) === n));
      grid.append(el('button.sg-sq' + (what === 'jump' || what === 'back' ? '.' + what : poke || what ? '.poke' : '') + (goal ? '.goal' : '')
        + (n % 5 === 0 ? '.five' : '') + (sources.length ? '.target' : ''), {
        type: 'button', dataset: { n: String(n) },
        'aria-label': n + (goal ? '　ゴール' : what === 'jump' ? '　2つ すすむ マス　' + madeTo('jump', n) + 'へ' : what === 'back' ? '　1つ もどる マス　' + madeTo('back', n) + 'へ'
          : poke ? '　' + poke.name : what ? '　なかま' : ''),
        onclick(){ editTapped(n); }
      },
        el('span.sg-num', { text: String(n) }),
        goal ? el('span.sg-mark', { text: '🏁', 'aria-hidden': 'true' })
          : what === 'jump' || what === 'back' ? el('span.sg-mark', { text: arrowOf(what === 'jump' ? 1 : -1), 'aria-hidden': 'true' })
          : poke ? pokeArt(poke, 'sg-poke') : what ? el('span.sg-poke.emoji', { text: '⭐', 'aria-hidden': 'true' }) : null,
        what === 'jump' || what === 'back' ? el('span.sg-to', { text: '→' + madeTo(what, n), 'aria-hidden': 'true' }) : null,
        el('span.sg-here')));
    }
    makeBoardEl.append(el('div.sg-startpad', null, el('span.sg-label', { text: 'スタート' }), el('span.sg-here')), grid);
    /* once 「できた」, the tools step aside and the board stands finished */
    makeEl.classList.toggle('finished', made.finished);
    paletteEl.hidden = made.finished; questEl.hidden = made.finished;
    paintPalette(); paintQuests(); paintMakeActs();
  }
  const TOOLS = [
    { id: 'jump', icon: '⏩', label: 'ジャンプ', note: '2 すすむ' },
    { id: 'back', icon: '⏪', label: 'もどる', note: '1 もどる' },
    { id: 'poke', icon: '🐾', label: 'ポケモン', note: '' },
    { id: 'erase', icon: '🧽', label: 'けす', note: '' }
  ];
  function toolLeft(id){
    const b = made.board;
    return id === 'poke' ? MADE_EACH - Object.keys(b.pokes).length : id === 'erase' ? 0 : MADE_EACH - b[id].length;
  }
  /** the Pokémon tool shows the one that will be put down (a paw print is lost on a dark screen) */
  function pokeToolIcon(){
    const p = pokeInfo(made.poke) || ownPokemon()[0];
    return p ? el('img.sg-tool-img', { src: p.image, alt: '', draggable: 'false' }) : el('b', { text: '⭐' });
  }
  function paintPalette(){
    clear(paletteEl);
    const own = ownPokemon();
    /* the Pokémon to put down: one not on the board yet, to begin with */
    if (!made.poke || !own.some(p => p.key === made.poke)) made.poke = (own.find(p => !Object.values(made.board.pokes).includes(p.key)) || own[0] || {}).key || '';
    const tools = el('div.sg-tools');
    TOOLS.forEach(t => tools.append(el('button.btn.sg-tool' + (made.tool === t.id ? '.selected' : ''), {
      type: 'button', dataset: { tool: t.id }, 'aria-pressed': String(made.tool === t.id),
      onclick(){
        Sound.sfx.tap(); made.tool = t.id; paintPalette();
        Sound.say(t.id === 'jump' ? 'ジャンプ。止まると、二つ進むよ。' : t.id === 'back' ? '戻るマス。止まると、一つ戻るよ。'
          : t.id === 'poke' ? 'ポケモン。ぴったり止まると、会えるよ。' : '消す。触ったマスのものが、消えるよ。', { delay: 40 });
      }
    }, t.id === 'poke' ? pokeToolIcon() : el('b', { text: t.icon }), el('span', { text: t.label }),
      t.id === 'erase' ? null : el('small', { text: (t.note ? t.note + '　' : '') + 'のこり ' + toolLeft(t.id) }))));
    paletteEl.append(tools);
    if (made.tool !== 'poke') return;
    /* which Pokémon: the child's own, the companion too */
    const row = el('div.sg-picks.sg-made-picks', { role: 'group', 'aria-label': 'おく ポケモン' });
    if (!own.length) row.append(el('span.sg-made-none', { text: 'シールの ポケモンが まだ いないので ⭐を おくよ' }));
    own.forEach(p => row.append(el('button.sg-pick' + (made.poke === p.key ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(made.poke === p.key), 'aria-label': p.name, title: p.name, dataset: { poke: p.key },
      onclick(){ Sound.sfx.tap(); made.poke = p.key; paintPalette(); Sound.say(p.name + '！', { delay: 40 }); }
    }, el('img', { src: p.image, alt: '', draggable: 'false', loading: 'lazy' }))));
    paletteEl.append(row);
  }
  /** a square touched in the editor: put the chosen thing there, or take it away */
  function editTapped(n){
    const b = made.board, tool = made.tool, here = madeAt(b, n), was = questState();
    made.wipe = false;
    if (made.finished){
      /* a square touched on the finished board: back to mending it */
      made.finished = false; paintEditor();
      setMakeStatus('なおそう。マスを さわってね');
      return Sound.say('直そう。置くものを選んで、マスを触ってね。', { delay: 40 });
    }
    if (n === 1 || n === b.size){
      Sound.sfx.wrong(); nudgeIn(makeBoardEl, n);
      setMakeStatus(n === 1 ? '1には おけないよ' : 'ゴールには おけないよ');
      return Sound.say(n === 1 ? 'いちのマスには、置けないよ。' : 'ゴールには、置けないよ。', { delay: 40 });
    }
    const takeAway = () => { b.jump = b.jump.filter(x => x !== n); b.back = b.back.filter(x => x !== n); delete b.pokes[n]; };
    if (tool === 'erase' || (tool === here) || (tool === 'poke' && here && here === made.poke)){
      if (!here){ setMakeStatus(n + 'には なにも ないよ'); return; }
      takeAway(); Sound.sfx.tap(); saveMade(); paintEditor();
      setMakeStatus(n + 'を けしたよ');
      return Sound.say(numKana(n) + 'を、消したよ。', { delay: 40 });
    }
    const kind = tool === 'poke' ? 'poke' : tool;
    if (toolLeft(kind) <= 0 && !(kind === 'poke' && Object.values(b.pokes).includes(made.poke))){
      Sound.sfx.wrong();
      const name = kind === 'jump' ? 'ジャンプ' : kind === 'back' ? 'もどる マス' : 'ポケモン';
      setMakeStatus(name + 'は ' + MADE_EACH + 'つまで。どれかを けしてね');
      return Sound.say(name + 'は、四つまでだよ。どれかを、消してね。', { delay: 40 });
    }
    takeAway();
    let said;
    if (kind === 'poke'){
      /* a Pokémon is on one square only: putting it again moves it. A child with no
         Pokémon yet puts stars, each one new (star, star2, …), up to the four */
      const key = made.poke || nextStar(b);
      Object.keys(b.pokes).forEach(x => { if (b.pokes[x] === key) delete b.pokes[x]; });
      b.pokes[n] = key;
      const info = pokeInfo(key), name = info ? info.name : 'なかま';
      said = { text: n + 'に ' + name, say: numKana(n) + 'に、' + name + '。' };
      const by = b.jump.find(x => x + JUMP === n);
      if (by) said = { text: n + 'に ' + name + '　' + by + 'の ジャンプで とどくね！', say: numKana(n) + 'に、' + name + '。' + numKana(by) + 'のジャンプで、届くね！' };
    } else {
      b[kind].push(n); b[kind].sort((x, y) => x - y);
      const to = madeTo(kind, n), there = madeAt(b, to);
      const pokeThere = there && there !== 'jump' && there !== 'back';
      said = { text: n + 'に ' + (kind === 'jump' ? '⏩　' + (to === b.size ? 'ゴール' : to) + 'まで とぶよ' : '⏪　' + to + 'に もどるよ'),
        say: numKana(n) + 'に、' + (kind === 'jump' ? 'ジャンプ。' + (to === b.size ? 'ゴール' : numKana(to)) + 'まで飛ぶよ。' : '戻るマス。' + numKana(to) + 'に戻るよ。') };
      if (pokeThere && kind === 'jump'){ said.text += '　ポケモンに とどくね！'; said.say += 'ポケモンに、届くね！'; }
      else if (there === 'jump' || there === 'back'){
        /* the square a jump lands on does nothing more, as on every board */
        said.text += (kind === 'back' ? '　もどった' : '　とんだ') + ' さきの ' + arrowOf(there === 'jump' ? 1 : -1) + 'は なにも おこらないよ';
        said.say += (kind === 'back' ? '戻った' : '飛んだ') + '先のマスは、何も起こらないよ。';
      }
    }
    Sound.sfx.place();
    saveMade(); paintEditor();
    const sq = $('.sg-sq[data-n="' + n + '"]', makeBoardEl);
    if (sq) Buddy.hop(sq);
    if (kind !== 'poke'){ const t = $('.sg-sq[data-n="' + madeTo(kind, n) + '"]', makeBoardEl); if (t) t.classList.add('land'); }
    setMakeStatus(said.text);
    const done = [...questState()].some((c, i) => c === '1' && was[i] === '0');
    Sound.say(said.say + (done ? 'おだい、できたね！' : ''), { delay: 40 });
  }
  function nudgeIn(root, n){
    const sq = $('.sg-sq[data-n="' + n + '"]', root);
    if (!sq) return;
    sq.classList.remove('nudge'); void sq.offsetWidth; sq.classList.add('nudge');
    setTimeout(() => sq.classList.remove('nudge'), 450);
  }
  function saveMade(){
    const at = Store.setSugorokuBoard(made.slot, made.board);
    if (at >= 0){ made.slot = at; opts.slot = at; }
  }
  /* ---- おだい: placings with a reason, any number of right answers ---- */
  const QUESTS = [
    { id: 'jump', text: 'ジャンプで ポケモンの ところに とぶ ように おいてみよう', say: 'ジャンプで、ポケモンのところに、飛ぶように、置いてみよう。',
      done: b => b.jump.some(j => { const t = madeAt(b, j + JUMP); return t && t !== 'jump' && t !== 'back'; }) },
    { id: 'near', text: 'スタートから サイコロ 1かいで いける ところに ポケモンを 2ひき', say: 'スタートから、サイコロ一回で行けるところに、ポケモンを、二匹置こう。',
      done: b => Object.keys(b.pokes).map(Number).filter(n => n <= 6).length >= 2 },
    { id: 'meet', text: 'ためしに あそんで、ポケモンに 2ひき あえる すごろくに しよう', say: '試しに遊んで、ポケモンに二匹会える、すごろくにしよう。',
      done: () => made.metTwo }
  ];
  function questState(){ return QUESTS.map(q => q.done(made.board) ? '1' : '0').join(''); }
  function paintQuests(){
    clear(questEl);
    QUESTS.forEach(q => {
      const ok = q.done(made.board);
      questEl.append(el('div.sg-quest' + (ok ? '.done' : ''), { dataset: { quest: q.id }, role: 'button', tabindex: '0',
        onclick(){ Sound.sfx.tap(); Sound.say(q.say + (ok ? 'できてるね！' : ''), { delay: 40 }); } },
        el('b', { text: ok ? '✓' : 'おだい' }), el('span', { text: q.text }), el('span.sg-questsay', { text: '🔊', 'aria-hidden': 'true' })));
    });
  }
  function paintMakeActs(){
    clear(makeActs);
    if (made.finished){
      makeActs.append(
        el('button.btn.btn-accent.sg-play-made-btn', { type: 'button', onclick(){ Sound.sfx.tap(); tryMade(); } }, '▶ あそぶ'),
        el('button.btn.sg-more-btn', { type: 'button', onclick(){ Sound.sfx.tap(); mendMore(); } }, '✏️ もっと なおす'),
        el('button.btn.sg-print-btn', { type: 'button', onclick(){ Sound.sfx.tap(); printMade(); } }, '🖨️ かみに いんさつ'),
        el('button.btn.sg-made-back-btn', { type: 'button', onclick(){ Sound.sfx.tap(); leaveMade(); } }, '⚙️ えらびなおす'));
      return;
    }
    makeActs.append(
      el('button.btn.btn-accent.sg-done-btn', { type: 'button', onclick(){ Sound.sfx.tap(); finishMade(); } }, '✅ できた！'),
      el('button.btn.sg-try-btn', { type: 'button', onclick(){ Sound.sfx.tap(); tryMade(); } }, '▶ ためしに あそぶ'),
      el('button.btn.sg-print-btn', { type: 'button', onclick(){ Sound.sfx.tap(); printMade(); } }, '🖨️ かみに いんさつ'),
      el('button.btn.sg-wipe-btn' + (made.wipe ? '.armed' : ''), { type: 'button', onclick(e){
        if (made.wipe && UI.tooSoon(e, made.wipeAt || -Infinity)) return;
        Sound.sfx.tap(); wipeMade(); } },
        made.wipe ? 'ほんとうに ぜんぶ けす？' : '🧹 ぜんぶ けす'));
  }
  /** 「できた」: the board is kept as finished, and can be played now or from the setup */
  function finishMade(){
    made.wipe = false;
    if (!madeCount(made.board)){
      Sound.sfx.wrong(); paintMakeActs();
      setMakeStatus('まだ なにも おいてないよ。ジャンプや ポケモンを おいてね');
      return Sound.say('まだ、何も置いてないよ。ジャンプや、ポケモンを、置いてね。', { delay: 40 });
    }
    made.board.done = true;
    saveMade();
    if (made.slot < 0){
      /* nowhere to keep it (the three places are taken): say so, and leave it as it is */
      delete made.board.done; Sound.sfx.wrong(); paintMakeActs();
      setMakeStatus('もう しまう ところが ないよ');
      return Sound.say('もう、しまうところが、ないよ。', { delay: 40 });
    }
    made.finished = true;
    paintEditor();
    const name = madeName(made.board);
    setMakeStatus('🎉 できた！「' + name + '」を しまったよ');
    Sound.sfx.star(1);
    UI.confetti(30);
    Sound.say('できたね！' + name + 'を、しまっておいたよ。さっそく、遊んでみよう。すごろくの、つくるから、いつでも遊べるよ。', { delay: 120 });
  }
  function mendMore(){
    made.finished = false; paintEditor();
    setMakeStatus('マスを さわって なおそう');
    Sound.say('どこを、直す？', { delay: 40 });
  }
  /** back to the setup, with this board chosen in the make tab */
  function leaveMade(){
    opts.play = 'make';
    if (made.slot >= 0) opts.slot = made.slot;
    made.finished = false;
    renderSetup();
    Sound.say('どれで、遊ぶ？', { delay: 60 });
  }
  /** a finished board from the setup: a game of it straight away, as any other game */
  function playMade(slot){
    const boards = Store.sugorokuBoards();
    if (!boards[slot]) return renderSetup();
    made.slot = slot; made.board = boards[slot]; made.credit = 0; made.metTwo = false;
    made.tool = 'jump'; made.poke = ''; made.finished = false;
    opts.play = 'make'; opts.slot = slot;
    play();
  }

  /** everything off the board, after a second tap */
  function wipeMade(){
    if (!made.wipe){
      made.wipe = true; made.wipeAt = performance.now(); paintMakeActs();
      setMakeStatus('もう いちど おすと、ぜんぶ きえるよ');
      return Sound.say('もう一度押すと、全部消えるよ。', { delay: 40 });
    }
    made.board = blankBoard(made.board.size);
    made.wipe = false;
    saveMade(); paintEditor();
    setMakeStatus('まっさらに なったよ');
    Sound.say('まっさらになったよ。', { delay: 40 });
  }
  /** play the board: the first try is part of making it; after that a try is a game */
  function tryMade(){
    if (made.credit > 0) made.credit--;
    else if (!Store.useSugoroku()){
      setMakeStatus('きょうの すごろくは おしまい。レッスンを すると もう 1かい');
      return Sound.say(leftSay(), { delay: 40 });
    }
    opts.play = 'make';
    start();
  }
  /** what かずぴょん noticed about the board in the game just played */
  function madeLines(){
    const g = game, b = g.made, out = [];
    const total = madeCount(b);
    if (!total) return [{ text: 'なにも おいてない すごろくだったね。ジャンプや ポケモンを おいてみよう', say: '何も置いてない、すごろくだったね。ジャンプや、ポケモンを、置いてみよう。' }];
    if (g.hits.back >= 3) out.push({ text: '⏪に ' + g.hits.back + 'かい とまったね。なかなか すすめない すごろくだ！', say: '戻るマスに、' + kaiKana(g.hits.back) + '止まったね。なかなか進めない、すごろくだ！' });
    else if (g.hits.jump >= 3) out.push({ text: '⏩で ' + g.hits.jump + 'かい とんだね。はやく すすめる すごろくだ！', say: 'ジャンプで、' + kaiKana(g.hits.jump) + '飛んだね。早く進める、すごろくだ！' });
    const squares = Object.keys(b.pokes).map(Number);
    const missed = squares.filter(n => !g.metAt[n]);
    if (squares.length && !missed.length) out.push({ text: 'ポケモン ぜんぶに あえたね！', say: 'ポケモン、全部に会えたね！' });
    else if (missed.length){
      const p = g.pokes[missed[0]], name = p && p.name || 'なかま';
      out.push({ text: missed[0] + 'の ' + name + 'には だれも とまれなかったね。どこに おいたら とまりやすいかな？',
        say: numKana(missed[0]) + 'の、' + name + 'には、誰も止まれなかったね。どこに置いたら、止まりやすいかな？' });
    }
    return out.slice(0, 2);
  }
  function madeTalk(){
    const g = game;
    /* the third おだい: the child met two on their own board */
    const mine = Object.keys(g.metAt).filter(n => g.metAt[n].includes(0)).length;
    if (mine >= 2) made.metTwo = true;
    return el('div.sg-made-talk', null, el('span.sg-piece', null, mascotSVG('happy')),
      el('div', null, ...madeLines().map(l => el('div.sg-end-news', { text: l.text }))));
  }

  /** the page prints as itself again (after printing, or on leaving the sugoroku) */
  function endPrint(){ document.body.classList.remove('sg-printing'); }
  /* ---- on paper: the board, big, with the rules for whoever is at the table ---- */
  function printMade(){
    const b = made.board;
    let sheet = document.getElementById('sg-print');
    if (sheet) sheet.remove();
    const cells = [];
    for (let n = 1; n <= b.size; n++){
      const what = madeAt(b, n), poke = what && what !== 'jump' && what !== 'back' ? pokeInfo(what) : null;
      cells.push(el('div.sgp-sq' + (n === b.size ? '.goal' : '') + (what === 'jump' ? '.jump' : what === 'back' ? '.back' : ''), null,
        el('b', { text: String(n) }),
        n === b.size ? el('span.sgp-mark', { text: 'ゴール' })
          : what === 'jump' ? el('span.sgp-mark', { text: '⏩ 2 すすむ' })
          : what === 'back' ? el('span.sgp-mark', { text: '⏪ 1 もどる' })
          : poke ? el('img', { src: poke.image, alt: '' }) : what ? el('span.sgp-mark', { text: '⭐' }) : null));
    }
    sheet = el('div#sg-print', { 'aria-hidden': 'true' },
      el('h1', { text: madeName(b) }),
      el('div.sgp-board', null, el('div.sgp-sq.start', null, el('b', { text: 'スタート' })), el('div.sgp-grid', null, ...cells)),
      el('div.sgp-rules', null,
        el('b', { text: 'あそびかた' }),
        el('p', { text: 'サイコロを ふって、でた かずだけ すすみます（いま いる マスの つぎから かぞえます）。' }),
        el('p', { text: '⏩ に とまったら 2つ すすむ。⏪ に とまったら 1つ もどる。とんだ さきの マスでは なにも おこりません（ポケモンには あえるよ）。' }),
        el('p', { text: 'ポケモンに ぴったり とまったら なかまに なります。ゴールに ついた じゅんに 1ばん、2ばん…。コマは おはじきや ボタンで。' }),
        el('p.sgp-adult', { text: 'おうちのかたへ：すすむ まえに「どこに とまると おもう？」「ゴールまで あと いくつ？」と きいてみてください。' })));
    document.body.append(sheet);
    document.body.classList.add('sg-printing');
    window.addEventListener('afterprint', endPrint, { once: true });
    setMakeStatus('いんさつの がめんを ひらくよ');
    Sound.say('紙に、印刷しよう。おうちの人と、遊べるよ。', { delay: 40 });
    if (typeof window.print === 'function') later(() => { try{ window.print(); } catch (e){ /* printing is not offered here */ } }, 300);
  }

  /* ---------------- the game ---------------- */
  /** `more` (tests, and the setup's own choices): { way: '' | 'home', from: 1 | 51, play: one of PLAYS,
      watch: true | false, slow: true | false, river: 20 | 30, cup: 10 | 11 | 12 } */
  function start(size, rival, dice, family, more){
    stop();
    if (size) opts.size = size;
    if (size) opts.slow = more && more.slow !== undefined ? !!more.slow : true;   // tests: step by step unless told otherwise
    if (rival) opts.rival = rival;
    if (dice) opts.dice = dice;
    if (family !== undefined) opts.family = family || '';
    if (more){
      if (more.way !== undefined) opts.way = more.way || '';
      if (more.from !== undefined) opts.from = more.from === 51 ? 51 : 1;
      opts.play = PLAYS.includes(more.play) ? more.play : 'goal';
      if (more.river) opts.river = more.river === 30 ? 30 : 20;
      if (more.cup) opts.cup = CUPS.includes(more.cup) ? more.cup : 10;
      opts.watch = !!more.watch;
      opts.ask = !!more.ask;
      opts.tally = !!more.tally;
      opts.boxes = !!more.boxes;
      opts.pattern = !!more.pattern;
      if (more.patLv !== undefined) opts.patLv = [0, 1, 2].includes(more.patLv) ? more.patLv : 0;
      opts.station = !!more.station;
    } else if (size){
      opts.way = '';                      // a board asked for by its size alone is the usual way up
      opts.play = 'goal'; opts.watch = false; opts.ask = false; opts.tally = false; opts.boxes = false; opts.pattern = false; opts.station = false;
    }
    if (opts.size >= 50 && !sumReady()) opts.size = 20;
    if (homeWay()) opts.size = 20;
    if (opts.play === 'make' && !made.board) opts.play = 'goal';      // nothing made yet: the usual board
    if (opts.rival === 'crowd' && !crowdOk()) opts.rival = 'family';  // only the race to the goal is for everybody
    const crowd = opts.rival === 'crowd';
    const me = childPiece(), r = RIVALS[crowd ? 'family' : opts.rival] || RIVALS.kazu;
    const making = opts.play === 'make';
    const mode = making ? (opts.dice === 'pick' ? 'pick' : 'one') : modeOf();
    const home = homeWay() && mode !== 'sum', chase = mode === 'chase', collect = mode === 'collect';
    const hide = mode === 'hide', river = mode === 'river', treasure = mode === 'treasure', own = !toGoal() && !making;
    // these have a board of their own, and leave the other game's as it was chosen
    const boardSize = making ? made.board.size : chase || hide ? CHASE_SIZE : collect ? COLLECT_SIZE : river ? opts.river : treasure ? opts.cup : opts.size;
    const at = own ? 0 : home ? opts.size : opts.size === 100 && opts.from === 51 ? 50 : 0;
    const pat = !making && mode === 'pick' && patternOn() ? makePattern() : null;
    game = {
      size: boardSize, mode, home, chase, collect, hide, river, treasure, startAt: at, ny: nyOn() && !making,
      marks: making ? madeMarks(made.board) : own || pat ? NO_MARKS : BOARDS[boardSize] || BOARDS[20], pat,
      made: making ? JSON.parse(JSON.stringify(made.board)) : null, hits: { jump: 0, back: 0 }, metAt: {},
      players: [
        { id: 'child', label: me.label === 'きみ' ? 'きみ' : me.label, auto: false, pos: at, make: me.make, buddy: me.buddy || '', parade: [], bounces: 0, bags: 0, loose: 0 }
      ].concat(crowd ? crowdSeats().map(x => Object.assign({ pos: at, parade: [], bounces: 0, bags: 0, loose: 0 }, x))
        : [{ id: opts.rival, label: r.label, auto: r.auto, pos: at, make: r.make, parade: [], bounces: 0, bags: 0, loose: 0 }]),
      tally: opts.tally && mode !== 'card' && !treasure ? [0, 0, 0, 0, 0, 0] : null, tallyQ: null,
      slow: !!opts.slow, told: {}, chosenAt: 0,
      station: mode === 'sum' && !!opts.slow && !!opts.station, stationQ: null, stationUsed: 0, stationTick: 0,
      crowd, ranked: '', twin: mode === 'twin', twinOpts: [], twinQueue: [], twinDone: [],
      turn: 0, phase: 'roll', die: 0, dice: [], chosen: -1, left: 0, dir: home ? -1 : 1, used: 0, finish: [], done: false, rewarded: null,
      hinted: false, misses: 0, pokes: {}, tips: 0, follow: [], paged: false, top: 0, deck: [], discard: [],
      runner: 0, waiting: [], caught: 0, round: 1, fresh: false,
      nuts: {}, pending: 0, watching: !!opts.watch && r.auto && !crowd && mode !== 'twin' && !treasure && watchReady(), watch: null, sinceSlip: 1,
      hidden: 0, hider: null, grass: {}, clues: [], aim: 0,
      water: [], kind: '', asked: false, askIn: 0,
      boxes: river && !!opts.boxes, inBox: shuffle(KINDS.map(k => k.id)), boxObs: [[], [], []], boxOpen: [false, false, false],
      box: -1, boxQ: null, boxAsks: 0, boxAskIn: 0,
      car: 0, moves: [], flagging: false, counted: false, winner: -1,
      asking: opts.ask !== false && (r.auto || crowd) && !treasure, askedNow: false, askTick: 0, guessAt: null
    };
    if (game.twin) seatTwins();
    placePokemon();
    if (mode === 'card') dealCards();
    // 「はじめる」goes away under the focus of somebody using keys: on to the heading
    const at0 = document.activeElement, lost = !!at0 && [setupEl, endEl, makeEl, twinEl].some(x => x.contains(at0));
    leftEl.hidden = true; setupEl.hidden = true; playEl.hidden = false; endEl.hidden = true; makeEl.hidden = true;
    twinEl.hidden = true;
    dieEl.hidden = mode === 'card' || river || treasure;
    die2El.hidden = mode === 'one' || mode === 'card' || river || treasure;
    cardsEl.hidden = mode !== 'card';
    tenBtn.hidden = true; bothBtn.hidden = true; diffBtn.hidden = true;
    chaseEl.hidden = !chase && !hide;
    cluesEl.hidden = !hide; kindsEl.hidden = true; sureEl.hidden = true; boxqEl.hidden = true; stationEl.hidden = true; chestEl.hidden = true;
    basketsEl.hidden = !collect; nutBtn.hidden = true; watchEl.hidden = true;
    playEl.classList.toggle('two-dice', mode !== 'one');
    playEl.classList.toggle('cards', mode === 'card');
    playEl.classList.toggle('chase', chase);
    playEl.classList.toggle('collect', collect);
    playEl.classList.toggle('hide', hide);
    playEl.classList.toggle('river', river);
    playEl.classList.toggle('boxes', game.boxes);
    playEl.classList.toggle('pattern', !!pat);
    playEl.classList.toggle('treasure', treasure);
    playEl.classList.toggle('ny', game.ny);
    playEl.classList.toggle('crowd', crowd);
    playEl.classList.toggle('twin', mode === 'twin');
    playEl.classList.toggle('tally', !!game.tally);
    tallyEl.hidden = !game.tally;
    if (game.tally) drawTally(tallyEl, false);
    boardEl.classList.toggle('crowd', crowd);
    rankEl.hidden = !crowd;
    drawBoard(); drawPlayers(); paintDice();
    const head = lost && $('h1, h2', node);
    if (head){ head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true }); }
    if (treasure) return askOrder();
    beginTurn(true);
  }

  /* ---------------- who waits where ---------------- */
  function placePokemon(){
    const g = game, m = g.marks;
    if (g.made){
      /* the child's own placing; one no longer theirs is a stand-in */
      const stand = shuffle(STAND_INS.slice());
      Object.keys(g.made.pokes).forEach(n => { g.pokes[n] = pokeInfo(g.made.pokes[n]) || { key: '', name: '', emoji: stand.shift() || '⭐' }; });
      return;
    }
    if (g.mode === 'one'){
      m.poke.forEach(n => { g.pokes[n] = pokeFor(n); });
      return;
    }
    if (g.chase) return placeRunners();
    if (g.pat) return;                         // the fruit is what there is to stop on
    if (g.collect) return scatterNuts();
    if (g.hide) return placeHiders();
    if (g.treasure) return;
    if (g.river) layWater();
    const busy = new Set([1, g.size, g.startAt].concat(g.water, m.jump, m.back, m.slide || [], m.ladder || []));
    const pool = notPieces(playing());
    const stand = shuffle(STAND_INS.slice());
    const take = p => {                        // …and no two alike on the board
      for (let i = pool.length - 1; i >= 0; i--) if (pool[i].name === p.name) pool.splice(i, 1);
      return p;
    };
    const next = place => {
      if (place){
        /* the Pokémon the child put in this place on their island, first */
        const w = Store.stickerWorld();
        const here = pool.filter(p => { const at = w.items[p.key]; return at && StickerWorld.placeAt(w.background, at.x, at.y) === place; });
        if (here.length) return take(pick(here));
      }
      if (pool.length) return take(pool[0]);
      return { key: '', name: '', emoji: stand.shift() || '⭐' };
    };
    if (g.mode === 'sum'){
      const rows = g.size / 10;
      for (let row = rowOf(g.startAt + 1); row < rows; row++){
        const free = range(row * 10 + 1, row * 10 + 10).filter(n => !busy.has(n) && !(g.station && n % 10 === 0));
        g.pokes[pick(free)] = next(placeOfRow(row));
      }
    } else {
      const count = g.size >= 30 ? (g.river ? 5 : 4) : 3;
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

  /* ---------------- くりひろい: chestnuts, a ten frame and baskets ---------------- */
  /** one to five on every square but the goal, no two neighbours the same: a choice of
      dice is nearly always a choice of how many */
  function scatterNuts(){
    const g = game;
    for (let n = 1; n < g.size; n++) g.nuts[n] = pick(range(1, NUT_MAX).filter(k => k !== g.nuts[n - 1]));
  }
  const nutsOf = p => p.bags * 10 + p.loose;
  const nutRow = (k, cls) => el('span.' + cls, { 'aria-hidden': 'true' }, ...Array.from({ length: k }, () => el('span.sg-nut', { text: NUT })));
  function totalLine(p){
    return p.bags && p.loose ? '10が ' + p.bags + 'つと ' + p.loose + 'で ' + nutsOf(p) + 'こ'
      : p.bags ? '10が ' + p.bags + 'つで ' + nutsOf(p) + 'こ' : p.loose + 'こ';
  }
  function totalKana(p){
    return p.bags && p.loose ? 'じゅうが、' + tsuKana(p.bags) + 'と、' + numKana(p.loose) + 'で、' + numKana(nutsOf(p)) + '。'
      : p.bags ? 'じゅうが、' + tsuKana(p.bags) + 'で、' + numKana(nutsOf(p)) + '。' : koKana(p.loose) + '。';
  }
  /** what one player has: baskets of ten, and a ten frame of loose ones */
  function basketOf(p, pending){
    const frame = el('span.sg-nutframe', null, ...Array.from({ length: 10 }, (_, i) =>
      el('span.sg-nutcell' + (i < p.loose ? '.on' : ''), { text: i < p.loose ? NUT : '' })));
    return [el('span.sg-piece', null, p.make()),
      p.bags ? el('span.sg-bags', null, ...Array.from({ length: p.bags }, () => el('span.sg-bag', null, BAG, el('small', { text: '10' })))) : null,
      frame, pending ? nutRow(pending, 'sg-nuthand') : null].filter(Boolean);
  }
  function drawBaskets(){
    const g = game;
    if (!g || !g.collect) return;
    clear(basketsEl);
    g.players.forEach((p, i) => basketsEl.append(el('div.sg-basket' + (i === g.turn && !g.done ? '.now' : ''), {
      role: 'img', 'aria-label': p.label + '　かご ' + p.bags + '　ばら ' + p.loose + 'こ' }, ...basketOf(p, i === g.turn ? g.pending : 0))));
  }
  /** stopped on a square: its chestnuts are picked up, and go into the frame */
  function gather(){
    const g = game, p = g.players[g.turn], k = g.nuts[p.pos] || 0;
    if (!k){
      setStatus('ここの くりは もう ないよ');
      Sound.say('ここのくりは、もうないよ。', { delay: 60 });
      return laterSaid(nextTurn, p.auto ? 1000 : pace(1700, 700));
    }
    const self = p.auto || !g.slow;             // the chestnuts go into the frame by themselves
    g.nutWaits = !self;                         // … or wait for the button, which is out only then
    g.nuts[p.pos] = 0; g.pending = k; g.phase = 'gather';
    redrawSquare(p.pos); drawBaskets(); showButtons();
    Sound.sfx.star(0);
    setStatus(self ? p.label + 'は ' + k + 'こ ひろったよ' : k + 'こ ひろった！ わくに いれよう');
    if (self){ Sound.say(koKana(k) + '、拾ったよ。', { delay: 40 }); later(fillFrame, 350); }
    else Sound.say(koKana(k) + '、拾ったね。枠に入れよう。', { delay: 60 });
  }
  function nutTapped(){
    const g = game;
    /* pressed while the step was about to run by itself, it ran twice: a chestnut more
       than were picked up, and かずぴょん's turn passed over */
    if (!g || g.done || g.players[g.turn].auto || !g.nutWaits) return;
    g.nutWaits = false;
    if (g.phase === 'gather'){ Sound.sfx.tap(); fillFrame(); }
    else if (g.phase === 'wrap') wrapTen();
  }
  /** one at a time, saying how many are in the frame now; a full frame waits to go in a basket */
  function fillFrame(){
    const g = game, p = g.players[g.turn];
    if (p.loose === 10){
      g.phase = 'wrap'; g.nutWaits = !p.auto && g.slow; showButtons();
      setStatus('10こ そろった！' + (g.nutWaits ? ' かごに いれよう' : ''));
      if (!g.nutWaits) return later(wrapTen, 350);
      return Sound.say('十個、そろった！かごに入れよう。', { delay: 260 });
    }
    if (!g.pending) return gathered();
    g.phase = 'filling'; showButtons();
    p.loose++; g.pending--;
    drawBaskets();
    Sound.sfx.place();
    if (!p.auto && g.slow) Sound.say(countUpKana(p.loose), { delay: 0, rate: 1.1 });
    later(fillFrame, p.auto ? 170 : pace(520, 170));
  }
  function wrapTen(){
    const g = game, p = g.players[g.turn];
    g.phase = 'filling'; showButtons();
    p.bags++; p.loose = 0;
    drawBaskets();
    const bag = $('.sg-basket.now .sg-bag:last-child', basketsEl);
    if (bag) Buddy.hop(bag);
    Sound.sfx.star(1);
    setStatus('10が ' + p.bags + 'つ！');
    if (!p.auto && g.slow) Sound.say('じゅうが、' + tsuKana(p.bags) + '！', { delay: 40 });
    later(fillFrame, p.auto ? 350 : pace(1200, 350));
  }
  function gathered(){
    const g = game, p = g.players[g.turn];
    setStatus((p.auto ? p.label + 'は ' : '') + totalLine(p));
    if (!p.auto && g.slow) Sound.say(totalKana(p), { delay: 60 });
    laterSaid(nextTurn, p.auto ? 650 : pace(1800, 650));
  }

  /* ---------------- おにごっこ: the Pokémon being chased ---------------- */
  /** who to catch, or to find: the child's own, not the companion or the adult's piece */
  function friendsFor(count){
    const taken = [Store.buddy(), game.players[1].id === 'family' ? opts.family : ''];
    const own = notPieces(taken).filter((p, i, all) => all.findIndex(x => x.name === p.name) === i);
    const stand = shuffle(STAND_INS.slice()).map(e => ({ key: '', name: '', emoji: e }));
    return own.concat(stand).slice(0, count);
  }
  function placeRunners(){
    game.waiting = friendsFor(CHASE_NEED);
    nextRunner();
  }
  /** the next one comes out, at least three squares from either catcher */
  function nextRunner(){
    const g = game, poke = g.waiting.shift();
    g.runner = 0;
    if (!poke) return;
    g.runner = pick(range(2, g.size - 1).filter(n => g.players.every(p => Math.abs(p.pos - n) >= 3)));
    g.pokes[g.runner] = poke;
  }
  const runnerName = () => { const p = game.pokes[game.runner]; return p && p.name || 'なかま'; };
  const masuKana = n => n <= 10 ? tsuKana(n) : numKana(n) + 'マス';
  const gapOf = p => game.runner ? Math.abs(game.runner - p.pos) : 0;
  /** where it runs to: one or two squares on, not past a catcher, and only if that is
      further off; 0 when there is nowhere to go */
  function fleeTo(){
    const g = game, near = n => Math.min(...g.players.map(p => Math.abs(p.pos - n)));
    const reach = k => [g.runner - k, g.runner + k].filter(n => n >= 1 && n <= g.size && near(n) > near(g.runner)
      && !g.players.some(p => p.pos >= Math.min(n, g.runner) && p.pos <= Math.max(n, g.runner)));
    for (let k = 1 + Math.floor(Math.random() * 2); k > 0; k--){
      const to = reach(k).sort((a, b) => near(b) - near(a));
      if (to.length) return to[0];
    }
    return 0;
  }
  /** both catchers have moved: the Pokémon runs, or finds it cannot */
  function flee(then){
    const g = game, name = runnerName(), from = g.runner, to = forcedFlee !== null ? forcedFlee : fleeTo();
    forcedFlee = null;
    g.phase = 'flee';
    clearNext(); clearPath(); clearGap(); showButtons(); tipEl.hidden = true;
    if (!to || to === from){
      setStatus(name + 'は にげられない！ チャンス！');
      Sound.say(name + 'は、逃げられない！チャンスだよ。', { delay: 60 });
      return laterSaid(then, pace(2000, 600));
    }
    const n = Math.abs(to - from), d = Math.sign(to - from);
    setStatus(name + 'が ' + n + 'マス にげた！');
    Sound.say(name + 'が、' + tsuKana(n) + '、逃げた！', { delay: 60 });
    const hop = () => {
      moveRunner(g.runner + d);
      const img = $('.sg-poke', cellOf(g.runner));
      if (img) Buddy.hop(img);
      Sound.sfx.place();
      if (g.runner === to) laterSaid(then, pace(900, 300)); else later(hop, FLEE_MS);
    };
    later(hop, 350);
  }
  function moveRunner(n){
    const g = game, was = g.runner;
    if (n === was) return;
    g.pokes[n] = g.pokes[was]; g.pokes[was] = null;
    g.runner = n;
    redrawSquare(was); redrawSquare(n);
  }
  /** a dot on every square from the next one to the Pokémon: how far, to be counted */
  function clearGap(){ $$('.sg-gapdot', boardEl).forEach(x => x.remove()); }
  function showGap(){
    const g = game;
    clearGap();
    if (!g || !g.chase || !g.runner) return;
    const p = g.players[g.turn], d = baseDir();
    for (let k = 1; k <= gapOf(p); k++){
      const sq = cellOf(p.pos + d * k);
      if (sq) sq.append(el('span.sg-gapdot', { 'aria-hidden': 'true' }));
    }
  }
  /** a place for each one to catch, and how many turns are left */
  function drawChase(){
    const g = game;
    if (!g || (!g.chase && !g.hide)) return;
    const need = g.hide ? HIDE_NEED : CHASE_NEED;
    clear(chaseEl).append(
      el('span.sg-balls', { role: 'img', 'aria-label': hikiText(need) + 'の うち ' + hikiText(g.caught) + (g.hide ? ' みつけた' : ' つかまえた') },
        ...Array.from({ length: need }, (_, i) => el('span.sg-ball' + (i < g.caught ? '.got' : ''), { text: i < g.caught ? '✓' : '' }))),
      el('span.sg-left', { text: 'あと ' + ((g.hide ? HIDE_ROUNDS : CHASE_ROUNDS) - g.round + 1) + 'かい' }));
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
  /** the stickers that are pieces in this game */
  const playing = () => [Store.buddy()].concat(game.players.map(p => p.poke), game.players.map(p => p.twinKey),
    game.players.some(p => p.id === 'family') ? opts.family : '').filter(Boolean);
  /** the child's own, shuffled, without the Pokémon that are pieces: by name, not by
      sticker — the same one comes on more than one sticker, and which is mine? */
  function notPieces(keys){
    const names = keys.filter(Boolean).map(k => PokemonStickers.owned(k).name);
    return shuffle(ownPokemon().filter(p => !names.includes(p.name)));
  }
  /** a Pokémon the child already has, the same one on the same square all game */
  function pokeFor(n){
    // never the picture of a piece in this game: which one is mine?
    const names = playing().map(k => PokemonStickers.owned(k).name);
    const owned = Store.ownedStickerKeys().filter(k => Store.canBeBuddy(k) && !names.includes(PokemonStickers.owned(k).name));
    const k = owned.length ? owned[(n * 7 + owned.length) % owned.length] : '';
    const r = k ? PokemonStickers.owned(k) : null;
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
    const mark = markOf(n), goal = n === game.size && hasGoal(), poke = game.pokes[n];
    if (game.treasure) return chestMark(n);
    if (game.water.includes(n)) return el('span.sg-mark.sg-wave', { text: '🌊', 'aria-hidden': 'true' });
    if (game.pat && n >= 1 && n < game.size) return fruitMark(n);
    if (isStation(n) && !game.pokes[n]) return el('span.sg-mark.sg-station-mark', { text: '🚉', 'aria-hidden': 'true' });
    if (game.grass[n]) return el('span.sg-mark.sg-grass', { text: GRASS, 'aria-hidden': 'true' });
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
    if (game.nuts[n]) return nutRow(game.nuts[n], 'sg-nuts');
    return mark === 'poke' && !joins() ? el('span.sg-mark', { text: '⭐', 'aria-hidden': 'true' }) : null;
  }
  function squareLabel(n){
    const mark = markOf(n), poke = game.pokes[n];
    if (game.home && n === game.size) return n + '　スタート';
    if (game.treasure) return n + (n === game.size ? '　たからばこ' : '') + (flagsNow().includes(n) ? '　はた' : '');
    if (game.water.includes(n)) return n + '　かわ';
    if (game.grass[n]) return n + '　くさ';
    return n + (n === game.size && hasGoal() ? '　ゴール' + (game.ny ? '　はつひので' : '')
      : mark === 'jump' ? (game.ny ? '　たこあげ' : game.home ? '　ちかみち' : '') + '　2つ すすむ マス'
      : mark === 'back' ? (game.ny ? '　こま' : game.home ? '　わすれもの' : '') + '　1つ もどる マス'
      : mark === 'slide' ? '　すべりだい　10 すすむ' : mark === 'ladder' ? '　はしご　10 もどる'
      : poke && poke.name ? '　' + poke.name + 'が いる'
      : game.nuts[n] ? '　くり ' + game.nuts[n] + 'こ'
      : game.pat && n >= 1 ? fruitLabel(n) : isStation(n) ? '　えき' : '');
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
    boardEl.style.setProperty('--sg-rows', String(Math.ceil(g.size / 10)));
    boardEl.classList.toggle('sum', g.mode === 'sum');
    boardEl.classList.toggle('hundred', g.size === 100);
    boardEl.classList.toggle('home', !!g.home);
    boardEl.classList.toggle('ny', !!g.ny);
    boardEl.classList.remove('paged');
    const grid = el('div.sg-grid');
    for (let n = 1; n <= g.size; n++){
      const mark = markOf(n), goal = n === g.size && hasGoal();
      const row = g.mode === 'sum' ? placeOfRow(rowOf(n)) : '';
      const sq = el('button.sg-sq' + (mark ? '.' + mark : '') + (goal ? '.goal' : '') + (n % 5 === 0 ? '.five' : '')
        + (row ? '.row-' + row : '') + (g.home && n === g.size ? '.homestart' : '') + (g.water.includes(n) ? '.water' : ''), {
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
    $$('.sg-poke, .sg-mark, .sg-nuts', sq).forEach(x => x.remove());
    sq.classList.toggle('poke', markOf(n) === 'poke');
    sq.classList.toggle('grass', !!game.grass[n]);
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
    if (game.pat) revealNear();
    if (game.treasure) return placeCar();
    drawRank();                       // みんなで: the order moves with the pieces
    game.players.forEach((p, i) => {
      if (game.twin){
        /* both of them, the one moving now marked */
        [0, 1].forEach(k => {
          const at = pieceAt(p, k), cell = cellOf(at);
          if (!cell) return;
          $('.sg-here', cell).append(el('span.sg-piece.on-board.p' + i + (k ? '.second' : '') + (i === game.turn && !game.done && p.piece === k && game.phase === 'move' ? '.now' : ''),
            { 'aria-label': twinName(p, k) + ' ' + (at || 'スタート') }, (k ? p.make2 : p.make)()));
        });
        return;
      }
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

  /** who is ahead: those home first in the order they got there, then the rest by how far on;
      level pieces share a place */
  function ranking(){
    const g = game, out = g.finish.map(i => ({ i, place: 0 }));
    const rest = g.players.map((p, i) => i).filter(i => !g.finish.includes(i))
      .sort((a, b) => (g.players[b].pos - g.players[a].pos) * (g.home ? -1 : 1));
    rest.forEach(i => out.push({ i, place: 0 }));
    out.forEach((x, k) => {
      const prev = out[k - 1], p = g.players[x.i];
      x.place = prev && !g.finish.includes(x.i) && !g.finish.includes(prev.i) && g.players[prev.i].pos === p.pos ? prev.place : k + 1;
    });
    return out;
  }
  const placeOf = i => (ranking().find(x => x.i === i) || { place: 0 }).place;
  function drawRank(){
    const g = game;
    if (!g || !g.crowd) return;
    clear(rankEl).append(...ranking().map(x => el('span.sg-rank-chip' + (x.i === 0 ? '.me' : '') + (x.i === g.turn && !g.done ? '.now' : ''), null,
      el('b', { text: x.place + 'ばん' }), el('span.sg-piece', null, g.players[x.i].make()))));
    rankEl.setAttribute('aria-label', 'じゅんばん　' + ranking().map(x => x.place + 'ばん ' + g.players[x.i].label).join('　'));
  }
  function drawPlayers(){
    drawRank();
    clear(playersEl);
    game.players.forEach((p, i) => playersEl.append(el('div.sg-player' + (i === game.turn && !game.done ? '.now' : ''), null,
      ...[
        el('span.sg-piece', null, p.make()),
        game.twin ? el('span.sg-piece.second', null, p.make2()) : null,
        el('span.sg-pname', { text: p.label }),
        p.parade.length ? el('span.sg-parade', { 'aria-label': hikiText(p.parade.length) + ' ついてきた' },
          ...p.parade.map(x => pokeArt(x, 'sg-follower'))) : null,
        game.finish.includes(i) ? el('span.sg-rank', { text: game.river ? 'ゴール' : (game.finish.indexOf(i) + 1) + (game.home ? 'ばんに おうち' : 'ばん ゴール') }) : null
      ].filter(Boolean))));
  }

  /* ---------------- ふたごの コマ: two pieces each, and the dice shared out ----------------
     Each player has two pieces (the child: the piece they always have, and one more of
     their own Pokémon). Two dice are rolled and the child decides how to use them: one
     die each way round, or — once addition has begun — both added for one piece. Every
     way is a card; touching it lights where each piece would stop. Then each share is
     walked as usual, a square at a time. A piece home stays there; the player is home
     when both are. In about six turns out of ten the sharing makes a difference; the
     game is no longer than with one piece. Kamii modified Sorry!, a game of several
     pieces each, for kindergartners to think with (Kamii 2003); there is no sending
     anybody back here. */
  const TWIN_STAND = ['🐣', '🐿️', '🦔'];
  const pieceAt = (p, k) => p.piece === k ? p.pos : p.pos2;
  function twinName(p, k){ return k ? p.label2 : p.label; }
  /** the second piece of each: for the child one more of their own Pokémon, for かずぴょん a rabbit */
  function seatTwins(){
    const g = game, used = [Store.buddy(), opts.family].filter(Boolean).map(k => PokemonStickers.owned(k).name);
    const own = ownPokemon().filter((x, i, all) => !used.includes(x.name) && all.findIndex(y => y.name === x.name) === i);
    g.players.forEach((p, i) => {
      p.pos2 = p.pos; p.piece = 0;
      const info = p.auto ? null : own.shift();
      p.label2 = info ? info.name : p.auto ? 'うさぎ' : 'もう1つ';
      p.make2 = info ? () => pokePiece(info)
        : () => el('span.sg-piece-emoji', { text: p.auto ? '🐇' : TWIN_STAND[i % TWIN_STAND.length] });
      p.twinKey = info ? info.key : '';
    });
  }
  /** make piece k the one p.pos means */
  function activate(p, k){
    if (p.piece === k) return;
    const t = p.pos; p.pos = p.pos2; p.pos2 = t; p.piece = k;
  }
  /** the ways to use the two dice now */
  function twinOptions(){
    const g = game, p = g.players[g.turn], [a, b] = g.dice, out = [];
    const free = [0, 1].filter(k => pieceAt(p, k) < g.size);
    if (free.length === 2){
      out.push({ id: 'ab', moves: [{ k: 0, n: a, d: 0 }, { k: 1, n: b, d: 1 }] });
      if (a !== b) out.push({ id: 'ba', moves: [{ k: 0, n: b, d: 1 }, { k: 1, n: a, d: 0 }] });
      if (sumReady()) free.forEach(k => out.push({ id: 's' + k, moves: [{ k, n: a + b, d: 'both' }] }));
    } else {
      const k = free[0];
      out.push({ id: 'a', moves: [{ k, n: a, d: 0 }] });
      if (a !== b) out.push({ id: 'b', moves: [{ k, n: b, d: 1 }] });
      if (sumReady()) out.push({ id: 's' + k, moves: [{ k, n: a + b, d: 'both' }] });
    }
    return out;
  }
  /** where one share leaves its piece, and what is there */
  function shareOf(p, m){
    const g = game, land = Math.min(g.size, pieceAt(p, m.k) + m.n), poke = g.pokes[land], mark = markOf(land), name = twinName(p, m.k);
    return { land, score: land >= g.size ? 6 : poke ? 5 : mark === 'jump' ? 4 : mark === 'back' ? 1 : 3,
      what: name + 'は ' + (land >= g.size ? 'ゴール' : poke ? (poke.name || 'なかま') + 'の ところ' : mark === 'jump' ? 'ジャンプ' : mark === 'back' ? 'もどる マス' : land),
      say: name + 'は、' + (land >= g.size ? 'ゴール' : poke ? (poke.name || 'なかま') + 'のところ' : mark === 'jump' ? 'ジャンプ' : mark === 'back' ? '戻るマス' : numKana(land)) };
  }
  function rolledTwin(){
    const g = game, p = g.players[g.turn];
    g.phase = 'choose'; g.chosen = -1; g.twinOpts = twinOptions(); g.twinDone = []; g.twinNow = null;
    paintDice(); showButtons(); showTip();
    if (p.auto){
      if (wantsAsk(matters())) return askAdvice(numKana(g.dice[0]) + 'と、' + numKana(g.dice[1]) + '！');
      Sound.say(numKana(g.dice[0]) + 'と、' + numKana(g.dice[1]) + '！', { delay: 40 });
      const id = autoTwin();
      return later(() => { previewTwin(id, true); later(() => commitTwin(id), pace(AUTO_THINK_MS, 650)); }, pace(700, 450));
    }
    setStatus('どの コマに どの めを つかう？ カードを さわってね');
    sayIf(howTo('twin', g.twinOpts.length > 1 ? 'どっちのコマに、どの目を使う？カードを触ると、止まるマスが光るよ。' : 'カードを触って、進もう。'), { delay: 80 });
  }
  /** かずぴょん: the best way more often than not */
  function autoTwin(){
    const g = game, p = g.players[g.turn], scored = g.twinOpts.map(o => ({ o, s: o.moves.reduce((t, m) => t + shareOf(p, m).score, 0) }));
    const best = Math.max(...scored.map(x => x.s));
    return (Math.random() < .6 ? pick(scored.filter(x => x.s === best)) : pick(scored)).o.id;
  }
  function twinTapped(id){
    const g = game;
    if (!g || g.done || !g.twin || !(g.phase === 'advise' || (g.phase === 'choose' && !g.players[g.turn].auto))) return;
    if (!g.twinOpts.some(o => o.id === id)) return;
    if (again(id)) return humanGo();
    Sound.sfx.tap();
    previewTwin(id);
  }
  /** light both shares: the squares each passes over, and where each stops */
  function previewTwin(id, quiet){
    const g = game, p = g.players[g.turn], o = g.twinOpts.find(x => x.id === id);
    if (!o) return;
    g.chosen = id; g.chosenAt = performance.now();
    clearPath();
    $$('.land2', boardEl).forEach(x => x.classList.remove('land2'));
    o.moves.forEach((m, j) => {
      const from = pieceAt(p, m.k), land = Math.min(g.size, from + m.n);
      for (let x = from + 1; x < land; x++) light(x, 'path');
      light(land, j ? 'land2' : 'land');
    });
    paintDice(); showButtons();
    const parts = o.moves.map(m => shareOf(p, m));
    if (!p.auto || g.phase === 'advise') setStatus(parts.map(x => x.what).join('　') + '　これで いい？');
    if (!quiet) Sound.say(parts.map(x => x.say).join('。') + '。', { delay: 40, rate: 1.05 });
  }
  function commitTwin(id){
    const g = game, o = g.twinOpts.find(x => x.id === id);
    if (!g || !o || (g.phase !== 'choose')) return;
    g.chosen = id;
    g.twinQueue = o.moves.slice();
    $$('.land2', boardEl).forEach(x => x.classList.remove('land2'));
    clearPath();
    runShare();
  }
  /** the next share: its piece walks its number, a square at a time */
  function runShare(){
    const g = game, p = g.players[g.turn], m = g.twinQueue.shift();
    if (g.twinNow) g.twinDone.push(g.twinNow.d);
    activate(p, m.k);
    g.twinNow = m; g.extra = null;
    g.die = m.n; g.left = m.n; g.used = 0; g.dir = 1; g.walking = false; g.walkTo = 0;
    g.phase = 'move';
    placePieces(); paintDice(); showButtons(); showTip();
    const name = twinName(p, m.k);
    if (p.auto){ Sound.say(name + '、' + numKana(m.n) + '！', { delay: 40 }); return autoGo(pace(AUTO_STEP_MS, 400)); }
    if (!g.slow){ setStatus(name + 'が ' + m.n + ' すすむよ'); return selfWalk(300); }
    setStatus(name + 'を ' + m.n + ' すすめよう　ひかっている マスから 1つずつ タップ');
    Sound.say(name + 'を、' + tsuKana(m.n) + '、進めよう。', { delay: 60 });
    showNext();
  }
  /** one piece home, the other still on its way */
  function pieceHome(){
    const g = game, p = g.players[g.turn];
    Sound.sfx.star(1);
    const name = twinName(p, p.piece);
    setStatus(name + ' ゴール！ あと 1つ');
    Sound.say(name + '、ゴール！' + (g.slow ? 'あと、ひとつ。' : ''), { delay: 60 });
    laterSaid(nextTurn, pace(1300, 500));
  }
  function paintTwins(){
    const g = game, p = g.players[g.turn];
    clear(twinEl);
    if (!g.twin || g.done || !(g.phase === 'choose' || g.phase === 'advise') || !g.twinOpts.length) return;
    const live = g.phase === 'advise' || !p.auto;
    g.twinOpts.forEach(o => twinEl.append(el('button.sg-twin-opt' + (g.chosen === o.id ? '.chosen' : '') + (live ? '.pickable' : ''), {
      type: 'button', dataset: { twin: o.id }, disabled: !live, 'aria-pressed': String(g.chosen === o.id),
      'aria-label': o.moves.map(m => twinName(p, m.k) + ' ' + m.n).join('、'), onclick(){ twinTapped(o.id); }
    }, ...o.moves.map(m => el('span.sg-twin-move', null, el('span.sg-piece', null, (m.k ? p.make2 : p.make)()),
      m.d === 'both' ? el('b', { text: g.dice[0] + '+' + g.dice[1] }) : miniDie(m.n))))));
  }

  /* ---------------- サイコロしらべ: a picture graph of what the dice did ----------------
     Can be added to any way of playing that has dice. Every die that lands — anybody's
     — puts a block on its own column beside the board, one square to one block, so the
     columns' ends line up (what the 1年生 data lessons insist on). At the end the graph
     is shown big and the child is asked which number came up most and how many more the
     tallest column has than the shortest; a wrong answer draws a line across at the
     touched height, or lights the blocks that have no partner. It is never asked what
     will come next: young children expect streaks to go on, older ones expect them to
     stop, and both are wrong. The graph lasts the one game. First graders can collect,
     show and talk about data of their own (English 2012). */
  const tallyOk = () => opts.play !== 'treasure' && !(toGoal() && opts.dice === 'card' && opts.size < 50);
  function tallyToggle(){
    const on = !!opts.tally;
    return asSwitch(el('button.btn.sg-tally-toggle' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), 'aria-label': 'サイコロしらべ',
      onclick(){
        Sound.sfx.tap(); opts.tally = !on; renderSetup();
        Sound.say(on ? 'サイコロしらべは、お休み。' : 'サイコロしらべだよ。', { delay: 60 });
      }
    }, el('span', { text: '📊', 'aria-hidden': 'true' }), el('span', { text: 'サイコロしらべ' }),
      el('span.sg-look-check', { text: on ? '✓' : '', 'aria-hidden': 'true' })));
  }
  const tallyCount = () => !!game && !!game.tally && game.tally.some(Boolean);
  let tallyNew = -1;
  function addTally(faces){
    const g = game;
    if (!g || !g.tally) return;
    faces.forEach(f => { if (f >= 1 && f <= 6) g.tally[f - 1]++; });
    tallyNew = faces.length === 1 ? faces[0] - 1 : -1;
    drawTally(tallyEl, false);
  }
  /** six columns of blocks, the die face under each; `big` for the end */
  function drawTally(box, big, mark){
    const g = game, t = g.tally, top = Math.max(10, ...t);
    clear(box);
    box.style.setProperty('--tmax', String(top));
    box.classList.toggle('big', !!big);
    t.forEach((k, i) => {
      const col = el('div.sg-tcol', null, ...Array.from({ length: k }, (_, j) => el('span.sg-tblock'
        + (!big && j === k - 1 && (tallyNew === i || tallyNew === -1 && g.dice.includes(i + 1)) ? '.pop' : '')
        + (mark && mark.extra && mark.extra.includes(i) && j >= mark.low ? '.extra' : ''))));
      if (mark && mark.line !== undefined) col.append(el('span.sg-tline', { style: 'bottom: calc(' + mark.line + ' / var(--tmax) * 100%)' }));
      box.append(el(big ? 'button.sg-tstack' : 'div.sg-tstack', big ? { type: 'button', dataset: { face: String(i + 1) },
        'aria-label': (i + 1) + 'の め ' + k + 'かい', onclick(){ tallyTapped(i + 1); } } : null,
        el('span.sg-tnum', { text: String(k) }), col, miniDie(i + 1)));
    });
    box.setAttribute('aria-label', 'サイコロしらべ　' + t.map((k, i) => (i + 1) + 'が ' + k).join('　'));
  }
  /** the questions after the game: which came most, then how many more than the fewest */
  function tallyEnd(){
    const g = game, t = g.tally, most = Math.max(...t), least = Math.min(...t);
    g.tallyQ = { step: 'most', misses: 0 };
    const box = el('div.sg-tally.big');
    const ask = el('div.sg-tally-ask');
    const answers = el('div.sg-tally-answers');
    const section = el('div.sg-tally-end', null, el('div.sg-end-news', { text: '📊 サイコロしらべ　' + t.reduce((a, b) => a + b, 0) + 'かい ふったよ' }), box, ask, answers);
    const say = (text, spoken) => { ask.textContent = text; Sound.say(spoken, { delay: 60 }); };
    drawTally(box, true);
    // said at the end of what end() says: on its own here, that speech cut it off
    ask.textContent = 'いちばん たくさん でた めは どれ？ さわってね';
    tallyTapped = face => {
      const q = g.tallyQ;
      if (!q || q.step !== 'most' || UI.echo()) return;
      const k = t[face - 1];
      if (k !== most){
        q.misses++;
        Sound.sfx.wrong();
        /* a line across at the height touched: taller columns stand out above it */
        drawTally(box, true, { line: k });
        return say(face + 'は ' + k + 'かい。せんより たかい めは ある？', numKana(face) + 'は、' + kaiKana(k) + '。線より、高い目は、あるかな？');
      }
      Sound.sfx.correct();
      const tops = t.map((x, i) => x === most ? i + 1 : 0).filter(Boolean);
      drawTally(box, true);
      const same = tops.length > 1 ? '　' + tops.join('と ') + 'が おなじ たかさ' : '';
      if (most === least){ q.step = 'done'; return say('そうだね！ ' + face + 'は ' + most + 'かい。ぜんぶ おなじ たかさだね', 'そうだね！全部、同じ高さだね。'); }
      q.step = 'diff';
      const right = most - least;
      say('そうだね！ ' + face + 'は ' + most + 'かい' + same + '。いちばん すくない めと、いくつ ちがう？',
        'そうだね！' + numKana(face) + 'は、' + kaiKana(most) + '。' + (tops.length > 1 ? '同じ高さの目も、あるね。' : '') + 'いちばん少ない目と、いくつ、ちがう？');
      // the right one anywhere of the three (it was always in the same place)
      const choices = shuffle(shuffle(Array.from(new Set([right, right + 1, Math.max(0, right - 1), right + 2])).filter(x => x !== right).slice(0, 2)).concat(right));
      clear(answers).append(...choices.map(n => el('button.btn.sg-judge.sg-tally-n', { type: 'button', dataset: { n: String(n) }, onclick(){ diffAnswered(n); } }, String(n))));
      function diffAnswered(n){
        if (q.step !== 'diff' || UI.echo()) return;
        if (n !== right){
          q.misses++;
          Sound.sfx.wrong();
          /* the blocks of the tallest columns above the shortest have no partner: those are the difference */
          drawTally(box, true, { extra: t.map((x, i) => x === most ? i : -1).filter(i => i >= 0), low: least });
          return say('ひかっている ブロックを かぞえて みよう', '光っているブロックを、数えてみよう。');
        }
        q.step = 'done';
        Sound.sfx.correct();
        clear(answers);
        drawTally(box, true, { extra: t.map((x, i) => x === most ? i : -1).filter(i => i >= 0), low: least });
        say('そうだね！ ' + most + 'と ' + least + 'で、' + right + ' ちがうね', 'そうだね！' + numKana(most) + 'と、' + numKana(least) + 'で、' + numKana(right) + '、ちがうね。');
      }
    };
    return section;
  }
  let tallyTapped = () => {};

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
  /** two dice, of which the child chooses one (in おにごっこ, or both together) */
  const choosesDie = () => !!game && (game.mode === 'pick' || game.mode === 'chase' || game.mode === 'collect');
  /** what each die shows now: rolled, chosen, or partly walked */
  function paintDice(){
    const g = game, d = g.dice;
    if (g.extra){ if (g.mode === 'card') dieEl.hidden = false; return drawExtra(); }
    if (g.mode === 'card') return paintCards();
    if (g.treasure) return;
    if (g.river){ dieEl.hidden = !g.die; return paintDie(dieEl, g.die, g.used); }
    if (g.mode === 'one') return paintDie(dieEl, g.die, g.used);
    if (!d.length){ paintDie(dieEl, 0); paintDie(die2El, 0); return; }
    if (g.twin){
      /* the die being walked loses a dot a square; one already walked is spent */
      const cur = g.phase === 'move' && g.twinNow ? g.twinNow.d : null;
      [dieEl, die2El].forEach((box, i) => {
        const done = g.twinDone.includes(i) || (g.twinDone.includes('both'));
        const used = done ? d[i] : cur === i ? g.used : cur === 'both' ? (i === 0 ? Math.min(g.used, d[0]) : Math.max(0, g.used - d[0])) : 0;
        paintDie(box, d[i], used, cur === i || cur === 'both' ? 'chosen' : '');
      });
      return paintTwins();
    }
    if (g.hide){
      const viaDiff = g.chosen === 'diff';
      [dieEl, die2El].forEach((box, i) => paintDie(box, d[i], g.chosen === i && g.phase !== 'choose' ? g.used : 0,
        g.chosen === i || viaDiff ? 'chosen' : g.chosen !== -1 && g.phase !== 'choose' ? 'unused' : ''));
      return;
    }
    if (choosesDie()){
      const live = g.phase === 'advise' || (g.phase === 'choose' && !g.players[g.turn].auto), both = g.chosen === 'both' || g.chosen === 'diff';
      const usedOf = i => g.phase === 'choose' || g.chosen === 'diff' ? 0 : both ? (i ? Math.max(0, g.used - d[0]) : Math.min(g.used, d[0])) : g.chosen === i ? g.used : 0;
      [dieEl, die2El].forEach((box, i) => paintDie(box, d[i], usedOf(i),
        (g.chosen === i || both ? 'chosen' : g.chosen !== -1 && g.phase !== 'choose' ? 'unused' : '') + (live ? ' pickable' : '')));
      if (g.chosen === 'diff' && !diffBtn.hidden) paintDiff();      // its spare dots go out one per square
      return;
    }
    /* adding: the bigger die is walked first, then the smaller one */
    const big = d[0] >= d[1] ? 0 : 1, small = 1 - big;
    const spent = g.phase === 'guess' && g.stationUsed ? g.stationUsed : g.used;
    const usedBig = Math.min(spent, d[big]), usedSmall = Math.max(0, spent - d[big]);
    paintDie(big === 0 ? dieEl : die2El, d[big], usedBig, 'big');
    paintDie(small === 0 ? dieEl : die2El, d[small], usedSmall, '');
  }
  function syncDieRoles(){
    const pickable = choosesDie() && (game.phase === 'advise' || (game.phase === 'choose' && !game.players[game.turn].auto));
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
    const human = (!p.auto || g.phase === 'advise') && !g.done, choosing = g.phase === 'choose' || g.phase === 'advise';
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
  /** a card can be touched by the child on their own turn, or for かずぴょん when it asks */
  const cardsLive = g => g.phase === 'advise' || (g.phase === 'choose' && !g.players[g.turn].auto);
  /** the choice already lit, touched again (not the other half of a double tap): that is「これで すすむ」 */
  function again(id){
    const g = game;
    return !g.slow && g.phase === 'choose' && !g.players[g.turn].auto && g.chosen === id && performance.now() - g.chosenAt > 400;
  }
  function cardTapped(i){
    const g = game;
    if (!g || g.done || g.mode !== 'card' || !cardsLive(g)) return;
    const p = g.players[g.turn];
    if (!p.hand[i]) return;
    if (again(i)) return humanGo();
    Sound.sfx.tap();
    preview(i);
  }
  function tenTapped(){
    const g = game;
    if (!g || g.done || g.mode !== 'card' || !cardsLive(g)) return;
    if (!tenPairOf(g.players[g.turn].hand)) return;
    if (again('ten')) return humanGo();
    Sound.sfx.tap();
    preview('ten');
  }

  function setStatus(text){ statusEl.textContent = text; }
  function showButtons(){
    const g = game, p = g && g.players[g.turn], human = g && !g.done && p && !p.auto;
    rollBtn.hidden = !human || g.phase === 'choose' || g.phase === 'guess' || g.phase === 'predict' || g.phase === 'fruit' || g.phase === 'station' || (g && g.mode === 'card') || g.treasure
      || (g.hide && ['grass', 'covering', 'point', 'told'].includes(g.phase)) || (g.river && (g.phase === 'sure' || g.phase === 'boxq'));
    rollBtn.disabled = !(human && (g.phase === 'roll' || (g.phase === 'kind' && g.kind)));
    paintKinds(); paintSure(); paintBoxQ(); paintStation(); paintChest();
    goBtn.hidden = !(human && g.phase === 'choose');
    twinEl.hidden = !(g && g.twin && !g.done && (g.phase === 'choose' || g.phase === 'advise'));
    goBtn.disabled = !(g && g.chosen !== -1);
    stepBtn.hidden = !(human && g.phase === 'guess');
    const nuts = human && g.collect && g.nutWaits && (g.phase === 'gather' || g.phase === 'wrap');
    nutBtn.hidden = !nuts;
    if (nuts) nutBtn.textContent = g.phase === 'wrap' ? BAG + ' かごに いれる' : NUT + ' わくに いれる';
    rollBtn.hidden = rollBtn.hidden || !!(human && g.collect && ['gather', 'filling', 'wrap'].includes(g.phase));
    paintWatch(); paintAdvise();
    bothBtn.hidden = !(g && !g.done && g.chase && sumReady() && ((human && g.phase === 'choose') || g.phase === 'advise'));
    bothBtn.classList.toggle('chosen', !!g && g.chosen === 'both');
    const diffLive = !!g && !g.done && hasDiff() && ((human && g.phase === 'choose') || g.phase === 'advise'
      || (g.chosen === 'diff' && g.phase === 'move' && !g.hide));
    diffBtn.hidden = !diffLive;
    if (diffLive){
      paintDiff();
      const on = g.chosen === 'diff' || (g.hide && g.aim && reachOf()[g.aim] === 'diff');
      diffBtn.classList.toggle('chosen', on);
      diffBtn.setAttribute('aria-pressed', String(on));
      diffBtn.disabled = g.phase === 'move';
    }
    bothBtn.setAttribute('aria-pressed', String(!!g && g.chosen === 'both'));
    syncDieRoles();
  }

  /* ---------------- a card for the adult ---------------- */
  /* On the adult's own turn only, and never read out: it is for the adult to ask,
     not for the app to say. One per turn, not the same one twice running. */
  function tipFor(){
    const g = game, me = g.players[0], them = g.players[g.turn];
    const out = [];
    if (g.chase){
      if (g.phase === 'choose') return hasDiff() ? '『' + runnerName() + 'まで あと いくつ？ ちがいで いける？』と きいてみて'
        : '『' + runnerName() + 'まで あと いくつ？ どの サイコロが いい？』と きいてみて';
      if (g.tipText) return g.tipText;
      if (gapOf(me) !== gapOf(them)) out.push('『どっちが ' + runnerName() + 'に ちかい？ いくつ ちがう？』と きいてみて');
      out.push('『なんの めが でたら つかまえられる？』と きいてから サイコロを ふって みて');
      return (g.tipText = out[g.tips++ % out.length]);
    }
    if (g.hide){
      if (g.phase === 'choose') return '『どの マスを しらべると よさそう？ なんで？』と きいてみて';
      if (g.phase === 'grass') return '『どっちに いないって わかる？ なんで？』と きいてみて';
      if (g.tipText) return g.tipText;
      if (g.clues.length) out.push('『いるかも しれない マスは どこから どこまで？』と きいてみて');
      out.push('『どの めが でたら うれしい？』と きいてから サイコロを ふって みて');
      return (g.tipText = out[g.tips++ % out.length]);
    }
    if (g.boxes){
      if (g.phase === 'boxq') return '『どうして そう おもう？ でた めを みて みよう』と きいてみて（こたえは いわずに）';
      if (g.phase === 'kind') return '『この はこの なかは どれだと おもう？ それとも まだ わからない？』と きいてみて';
    }
    if (g.river){
      if (g.phase === 'kind') return g.kind ? '『この サイコロだと ぜったい とまらない マスは どれ？』と きいてみて'
        : '『どの サイコロが いい？ なんで？』と きいてみて';
      return '『つぎの かわまで あと いくつ？』と きいてみて';
    }
    if (g.treasure) return g.phase === 'after' ? '『どこに とめたのが よかったのかな？』と きいてみて（こたえは いわずに）'
      : '『ここに とめたら、つぎの ひとは どこに いける？』と きいてみて';
    if (g.collect){
      if (g.phase === 'choose') return '『どっちの サイコロだと くりを おおく ひろえる？』と きいてみて';
      if (g.tipText) return g.tipText;
      if (them.loose) out.push('『10こに なるまで あと いくつ？』と きいてみて');
      if (nutsOf(me) !== nutsOf(them)) out.push('『いま どっちが おおい？ いくつ ちがう？』と きいてみて');
      out.push('『くりが いちばん おおい マスは どれ？』と きいてみて');
      return (g.tipText = out[g.tips++ % out.length]);
    }
    if (g.pat && g.phase === 'fruit') return '『もようの ひとまとまりは どこから どこまで？』と きいてみて';
    if (g.pat && g.phase === 'choose') return '『' + wanted()[0] + 'は いくつ おきに ある？』と きいてみて';
    if (g.twin && g.phase === 'choose') return '『どっちの コマに どの めを つかう？ なんで？』と きいてみて';
    if (g.mode === 'pick' && g.phase === 'choose')
      return hasDiff() ? '『' + g.dice[0] + 'と ' + g.dice[1] + 'の ちがいは いくつ？ どれで いく？』と きいてみて'
        : '『どっちの サイコロが いい？ なんで？』と きいてみて';
    if (g.mode === 'card' && g.phase === 'choose')
      return '『どの カードに する？ ポケモンは なんびき？』と きいてみて';
    if (g.phase === 'station' && g.stationQ)
      return '『' + g.stationQ.s + 'まで あと いくつ？』の あとで、『' + (10 - g.stationQ.need) + 'と いくつで 10？』と きいてみて';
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
    if (g.crowd) out.push('『いま なんばんめ？ まえから かぞえて みて』と きいてみて', '『' + g.players[0].label + 'の まえに いるのは だれ？』と きいてみて');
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
    const on = !!(g && g.slow && !g.done && p && p.id === 'family' && !p.auto) && g.phase !== 'order' && g.phase !== 'predict';
    tipEl.hidden = !on;
    if (!on) return;
    clear(tipEl).append(el('b', { text: 'おうちのかたへ' }), el('span', { text: tipFor() }));
  }

  /* ---------------- a turn ---------------- */
  function beginTurn(first){
    if (!game || game.done) return;
    const g = game, p = g.players[g.turn];
    g.phase = 'roll'; g.left = 0; g.used = 0; g.extra = null; g.dice = []; g.chosen = -1; g.die = 0; g.tenPair = null;
    g.pending = 0; g.watch = null; g.aim = 0; g.kind = ''; g.asked = false; g.box = -1; g.boxQ = null; g.stationQ = null; g.stationUsed = 0;
    g.misses = 0; g.tipText = null; g.walking = false; g.walkTo = 0; g.dir = baseDir();
    g.askedNow = false; g.guessAt = null; g.twinNow = null; g.twinDone = []; g.twinQueue = [];
    if (g.mode === 'card'){ refillHand(p); g.phase = 'choose'; }
    if (g.river) g.phase = 'kind';
    applyWindow();
    placePieces(); drawPlayers(); drawChase(); drawBaskets(); drawClues();
    clearNext(); clearPath(); clearReach(); clearCounts(); showGap();
    paintDice(); showButtons(); showTip();
    const hello = g.chase ? (first ? 'おにごっこだよ。' + g.players[1].label + 'と一緒に、' + runnerName() + 'を追いかけよう。ぴったり止まると、つかまえられるよ。'
        : g.fresh ? '今度は、' + runnerName() + 'が出てきたよ。' : '')
      : g.hide ? (first ? 'かくれんぼだよ。' + hiderName() + 'が、どこかのマスに隠れたよ。' : g.fresh ? '今度は、' + hiderName() + 'が、隠れたよ。' : '')
      : first && g.collect ? 'くりひろいだよ。止まったマスのくりを、拾えるよ。' : first ? 'はじめよう！' + (g.home ? 'おうちへ帰るよ。数を、一つずつ戻ろう。' : '') : '';
    const rank = g.rankSay || '';
    g.rankSay = '';
    if (g.river) return beginRiver(first);
    if (g.mode === 'card'){
      setStatus(p.auto ? p.label + 'の ばん' : p.label + 'の ばん　どの カードで すすむ？');
      sayIf(rank + hello + turnSay(p, 'card', 'どのカードで進む？カードを触ると、止まるマスが光るよ。'), { delay: 120 });
      if (p.auto) later(() => autoCard(), pace(AUTO_ROLL_MS, 450) + (first ? 900 : 0));
      return;
    }
    g.fresh = false;
    setStatus(p.auto ? p.label + 'の ばん' : p.label + 'の ばん　サイコロを ふろう');
    sayIf(rank + hello + turnSay(p, 'roll', 'サイコロを振ってね。'), { delay: 120 });
    /* only if it is still this player's turn when the pause is over */
    const turnNow = g.turn;
    if (p.auto) (rank ? laterSaid : later)(() => { if (game === g && g.turn === turnNow) roll(); }, (!g.slow ? 450 : brisk() ? 650 : AUTO_ROLL_MS) + (first ? 900 : 0));
  }

  /** whose turn it is; かずぴょん's is seen, and only said when the game is taken step by step */
  const turnSay = (p, key, how) => p.auto ? (game.slow ? p.label + 'の番。' : '') : p.label + 'の番。' + howTo(key, how);

  let forcedFlee = null;                    // test seam: where the Pokémon runs to next (0: nowhere)
  let forced = null, nowPair = null;        // test seams: the roll being made now
  const pairs = [];                         // test seam: later rolls, in order
  function humanRoll(){
    if (game && game.river) return riverRoll();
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
      addTally(result);
      [dieEl, die2El].forEach(b => { b.classList.remove('landed'); });
      if (game.mode === 'one') rolledOne();
      else if (game.twin) rolledTwin();
      else if (game.hide) rolledHide();
      else if (choosesDie()) rolledPick();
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
    if (p.auto){
      if (wantsAsk(predictTurn())) return askPredict(numKana(n) + '！');
      Sound.say(numKana(n) + '！', { delay: 40 }); autoGo(pace(AUTO_STEP_MS + 300, 550));
    }
    else if (g.crowd && g.turn !== 0 && !g.river && wantsAsk(predictTurn())) askPredict('');
    else walkOrTap(550);
  }
  /** the child's move: the piece walks it by itself, or they tap each square of it */
  function walkOrTap(ms){
    if (!game.slow){ setStatus(game.players[game.turn].label + 'が ' + game.left + ' すすむよ'); return selfWalk(ms); }
    setStatus('ひかっている マスから 1つずつ タップ'); showNext();
  }
  /** all the way to the end of the move, a square and a number at a time */
  function selfWalk(ms, said){
    const g = game, path = pathLeft();
    g.walking = true; g.walkTo = 0;
    clearNext(); clearPath();
    if (path.length) light(path[path.length - 1], 'land');
    (said ? laterSaid : later)(autoStep, ms);
  }

  /* ---- where a move goes ---- */
  /** おにごっこ: straight on, and no further than the end of the board */
  function chasePath(pos, d, n){
    const out = [];
    for (let k = 0; k < n && pos + d >= 1 && pos + d <= game.size; k++){ pos += d; out.push(pos); }
    return out;
  }
  /** the squares a move of n steps passes over, in order (bouncing off home) */
  function pathOf(p, n){
    const g = game, out = [];
    if (g.chase) return chasePath(p.pos, baseDir(), n);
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
  /** the dice choices of a two-dice turn */
  function diceIds(){
    const g = game, ids = [0, 1];
    if (g.chase && sumReady()) ids.push('both');
    if (hasDiff()) ids.push('diff');
    return ids;
  }
  /* ---- 「ちがい」: the difference of the two dice, a way to move of its own ----
     In おにごっこ, かくれんぼ and 「2つから えらぶ」, once subtraction has begun. It is
     offered only when it is a different number from both dice (6 and 3 make 3, which
     is already there). The dots of the two dice are paired off one by one, and the ones
     left over are the move — the difference seen as what has no partner, the way
     first graders answer「how many birds get no worm」 far better than「how many more」
     (Hudson 1983). */
  const diffOf = () => game && game.dice.length === 2 ? Math.abs(game.dice[0] - game.dice[1]) : 0;
  function hasDiff(){
    const g = game, k = diffOf();
    return !!g && subReady() && (g.chase || g.hide || g.mode === 'pick') && k > 0 && !g.dice.includes(k);
  }
  /** how far a choice would take the player: a die, a card, or two cards that make 10 */
  function choiceValue(i){
    const g = game, p = g.players[g.turn];
    if (g.mode === 'card') return i === 'ten' ? 10 : (p.hand[i] ? p.hand[i].n : 0);
    return i === 'both' ? g.dice[0] + g.dice[1] : i === 'diff' ? diffOf() : g.dice[i];
  }

  /* ---- two dice, one chosen ---- */
  function rolledPick(){
    const g = game, p = g.players[g.turn];
    g.phase = 'choose'; g.chosen = -1;
    paintDice(); showButtons(); showTip();
    if (p.auto){
      if (wantsAsk(matters())) return askAdvice(numKana(g.dice[0]) + 'と、' + numKana(g.dice[1]) + '！');
      Sound.say(numKana(g.dice[0]) + 'と、' + numKana(g.dice[1]) + '！', { delay: 40 });
      const i = autoChoice(adviceIds());
      /* in おにごっこ the partner is brisk: its turn is time the child spends waiting */
      const quick = brisk();
      later(() => { autoPreview(i); later(() => commit(i), quick ? 650 : AUTO_THINK_MS); }, quick ? 450 : 700);
      return;
    }
    if (g.chase && g.slow){
      setStatus(runnerName() + 'まで あと いくつ？ どの サイコロに する？');
      Sound.say(runnerName() + 'まで、あといくつ？サイコロを触って、確かめてね。', { delay: 80 });
      return;
    }
    if (g.collect){
      setStatus('どっちの サイコロだと くりを おおく ひろえる？');
      sayIf(howTo('pick', 'どっちのサイコロだと、くりをたくさん拾えるかな？'), { delay: 80 });
      return;
    }
    if (g.pat && hiddenWanted().length) return askFruit();
    setStatus('どっちの サイコロで すすむ？ さわって みてね');
    sayIf(howTo('pick', 'どっちで進む？サイコロを触ると、止まるマスが光るよ。'), { delay: 80 });
  }
  /** かずぴょん likes a Pokémon square (and, on the way home, landing on 0), but not every time */
  function autoChoice(ids){
    const g = game, lands = ids.map(id => landOf(choiceValue(id)));
    if (g.chase){
      /* a partner, not a rival: it does not always see the best die, which leaves the
         child something to catch */
      const off = lands.map(n => Math.abs(n - g.runner)), best = off.indexOf(Math.min(...off));
      return Math.random() < (off[best] ? .6 : .7) ? ids[best] : pick(ids);
    }
    const among = test => ids.filter((id, k) => test(lands[k]));
    if (g.collect){
      const k = lands.map(n => g.nuts[n] || 0), best = k.indexOf(Math.max(...k));
      return Math.random() < .5 ? ids[best] : pick(ids);
    }
    if (g.home){
      const exact = ids.filter(id => { const p = g.players[g.turn], path = pathOf(p, choiceValue(id));
        return path.length && path[path.length - 1] === 0 && !path.slice(0, -1).includes(0); });
      if (exact.length && Math.random() < .9) return exact[0];
    }
    if (g.pat){
      const fruit = among(n => isTarget(n) && g.pat.eaten[n] === undefined);
      if (fruit.length && fruit.length < ids.length && Math.random() < .65) return pick(fruit);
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
    if (wantsAsk(matters())) return askAdvice('');
    const ids = p.hand.map((c, i) => c ? i : -1).filter(i => i >= 0);
    if (tenPairOf(p.hand) && Math.random() < .5) ids.push('ten');
    const id = autoChoice(ids);
    Sound.say(id === 'ten' ? '二枚で、十！' : 'カードの、' + numKana(choiceValue(id)) + '！', { delay: 40 });
    later(() => { autoPreview(id); later(() => commit(id), pace(AUTO_THINK_MS, 650)); }, pace(700, 450));
  }
  /** かずぴょん's choice, lit on the board — but not where it ends when the child is the lookout */
  function autoPreview(i){
    const g = game;
    if (!g.watching) return preview(i, true);
    g.chosen = i;
    g.tenPair = i === 'ten' ? tenPairOf(g.players[g.turn].hand || []) : null;
    paintDice();
  }
  function dieTapped(i){
    const g = game;
    if (g && !g.done && g.phase === 'roll') return humanRoll();      // 「サイコロを ふろう」: the die is a die
    if (!g || g.done || !choosesDie() || !(g.phase === 'advise' || (g.phase === 'choose' && !g.players[g.turn].auto))) return;
    if (again(i)) return humanGo();
    Sound.sfx.tap();
    preview(i);
  }
  function bothTapped(){
    if (game && game.chase && sumReady()) dieTapped('both');
  }
  function diffTapped(){
    const g = game;
    if (!g || !hasDiff()) return;
    if (g.hide){
      if (!(g.phase === 'advise' || (g.phase === 'choose' && !g.players[g.turn].auto))) return;
      /* in かくれんぼ the difference can go either way: the square without grass, or else forwards */
      const at = g.players[g.turn].pos, k = diffOf(), ways = [at + k, at - k].filter(n => n >= 1 && n <= g.size);
      const n = ways.find(x => !g.grass[x]) || ways[0];
      if (n === undefined) return;
      Sound.sfx.tap();
      aimAt(n, true);
      setStatus(g.dice[0] + 'と ' + g.dice[1] + 'の ちがいは ' + k + '　' + n + 'を しらべるよ' + (g.grass[n] ? '（くさの マス）' : '') + '　これで いい？');
      return Sound.say(numKana(g.dice[0]) + 'と、' + numKana(g.dice[1]) + 'の、ちがいは、' + numKana(k) + '。' + numKana(n) + '。'
        + (g.grass[n] ? '草のマスだよ。' : ''), { delay: 40, rate: 1.05 });
    }
    dieTapped('diff');
  }
  /** the two dice's dots, paired off; the ones without a partner are the move (spent as it is walked) */
  function paintDiff(){
    const g = game, d = g.dice, big = Math.max(d[0], d[1]), small = Math.min(d[0], d[1]);
    const moving = g.chosen === 'diff' && g.phase === 'move' && !g.hide;
    const row = (n, top) => el('span.sg-diff-row', null, ...Array.from({ length: n }, (_, i) =>
      el('span.sg-diff-dot' + (i < small ? '.pair' : top ? '.extra' : '') + (top && i >= small && moving && i - small < g.used ? '.spent' : ''))));
    clear(diffBtn).append(el('b', { text: '🎲−🎲' }),
      el('span.sg-diff-dots', { 'aria-hidden': 'true' }, row(big, true), row(small, false)),
      el('span', { text: 'ちがい' }));
  }
  function clearPath(){ $$('.path, .land', boardEl).forEach(x => x.classList.remove('path', 'land')); }
  /** light the squares a choice would cover and the one it would stop on */
  function preview(i, quiet){
    const g = game, p = g.players[g.turn];
    g.chosen = i; g.chosenAt = performance.now();
    g.tenPair = i === 'ten' ? tenPairOf(p.hand || []) : null;
    const path = pathOf(p, choiceValue(i)), land = path.length ? path[path.length - 1] : p.pos;
    clearPath();
    path.slice(0, -1).forEach(n => { const sq = cellOf(n); if (sq) sq.classList.add('path'); });
    const sq = cellOf(land);
    if (sq) sq.classList.add('land');
    paintDice(); showButtons();
    /* the difference is said before where it goes: 「ろくと、にの、ちがいは、よん。」 */
    const pre = i === 'diff' ? { text: g.dice[0] + 'と ' + g.dice[1] + 'の ちがいは ' + diffOf() + '　',
      say: numKana(g.dice[0]) + 'と、' + numKana(g.dice[1]) + 'の、ちがいは、' + numKana(diffOf()) + '。' } : { text: '', say: '' };
    if (g.chase) return previewChase(land, quiet, pre);
    if (g.collect && land !== goalPos()) return previewNuts(land, quiet, pre);
    const poke = g.pokes[land], mark = markOf(land);
    const bounced = g.home && path.slice(0, -1).includes(0);
    const atGoal = land === goalPos() && !bounced;
    const fruit = g.pat && !atGoal && g.pat.seen[land] && isTarget(land) && g.pat.eaten[land] === undefined;
    const what = atGoal ? (g.home ? 'おうち！ ぴったり' : 'ゴール！') : bounced ? 'おうちで はねかえる'
      : fruit ? wanted()[0] + 'の マス！'
      : poke ? (poke.name ? poke.name + 'の ところ！' : 'なかまの ところ！')
      : mark === 'jump' ? (g.ny ? 'たこあげの マス' : g.home ? 'ちかみちの マス' : 'ジャンプの マス')
      : mark === 'back' ? (g.ny ? 'こまの マス' : g.home ? 'わすれものの マス' : 'もどる マス') : '';
    if (!p.auto || g.phase === 'advise') setStatus(pre.text + land + 'に とまるよ' + (what ? '　' + what : '') + '　これで いい？');
    if (!quiet) Sound.say(pre.say + numKana(land) + '。' + (atGoal ? (g.home ? 'おうちに、ぴったりだよ。' : 'ゴールだよ。')
      : bounced ? 'おうちで、はね返るよ。'
      : fruit ? wanted()[1] + 'のマスだよ。'
      : poke && poke.name ? poke.name + 'のところだよ。'
      : mark === 'back' ? (g.ny ? 'こまのマス。' : g.home ? 'わすれもののマス。' : '戻るマスだよ。')
      : mark === 'jump' ? (g.ny ? '凧揚げのマス。' : g.home ? 'ちかみちのマス。' : 'ジャンプのマスだよ。') : ''), { delay: 40, rate: 1.05 });
  }
  function previewNuts(land, quiet, pre){
    const g = game, k = g.nuts[land] || 0;
    pre = pre || { text: '', say: '' };
    if (!g.players[g.turn].auto || g.phase === 'advise') setStatus(pre.text + land + 'に とまるよ　' + (k ? 'くりが ' + k + 'こ' : 'くりは もう ないよ') + '　これで いい？');
    if (!quiet) Sound.say(pre.say + numKana(land) + '。' + (k ? 'くりが、' + koKana(k) + '。' : 'くりは、もうないよ。'), { delay: 40, rate: 1.05 });
  }
  /** where a choice leaves the catcher: on the Pokémon, short of it, or past it */
  function previewChase(land, quiet, pre){
    const g = game, p = g.players[g.turn], name = runnerName(), off = Math.abs(g.runner - land);
    const past = (g.runner - land) * baseDir() < 0;
    pre = pre || { text: '', say: '' };
    if (!p.auto || g.phase === 'advise') setStatus(pre.text + land + 'に とまるよ　' + (!off ? name + 'に ぴったり！' : past ? off + 'マス とおりすぎるよ' : g.slow ? 'まだ あと ' + off : '') + '　これで いい？');
    if (!quiet) Sound.say(pre.say + numKana(land) + '。' + (!off ? name + 'に、ぴったり！' : !g.slow ? '' : past ? masuKana(off) + '、通り過ぎるよ。' : 'まだ、あと、' + masuKana(off) + '。'), { delay: 40, rate: 1.05 });
  }
  function humanGo(){
    const g = game;
    if (!g || g.phase !== 'choose' || g.chosen === -1 || g.players[g.turn].auto) return;
    Sound.sfx.tap();
    if (g.twin) return commitTwin(g.chosen);
    if (g.hide) return searchGo();
    commit(g.chosen);
  }
  function commit(i){
    const g = game;
    if (!g || g.phase !== 'choose') return;
    const p = g.players[g.turn];
    g.chosen = i; g.die = choiceValue(i); g.left = g.die; g.used = 0; g.dir = baseDir();
    if (g.mode === 'card') p.played = i === 'ten' ? (tenPairOf(p.hand) || []).slice() : [i];
    g.phase = 'move';
    clearPath(); clearGap(); paintDice(); showButtons(); showTip();
    if (p.auto) autoGo(pace(AUTO_STEP_MS, 300));
    else walkOrTap(150);
  }

  /* ---- two dice, added ---- */
  function rolledSum(){
    const g = game, p = g.players[g.turn], total = g.dice[0] + g.dice[1];
    g.die = total; g.left = total;
    if (p.auto){
      g.phase = 'move';
      if (wantsAsk(predictTurn())) return askPredict(numKana(g.dice[0]) + 'と、' + numKana(g.dice[1]) + '！');
      paintDice(); showButtons();
      Sound.say((g.slow ? numKana(g.dice[0]) + 'と' + numKana(g.dice[1]) + 'で、' : '') + numKana(total) + '！', { delay: 40 });
      autoGo(pace(AUTO_STEP_MS + 500, 550), true);
      return;
    }
    if (!g.slow){
      g.phase = 'move';
      paintDice(); showButtons();
      setStatus(g.dice[0] + 'と ' + g.dice[1] + 'で ' + total);
      Sound.say(numKana(total) + '！', { delay: 40 });
      return selfWalk(550, true);
    }
    const c = crossing();
    if (c) return askStation(c);
    g.phase = 'guess';
    paintDice(); showButtons(); showTip();
    setStatus('とまる マスは どこかな？ さきに タップ！');
    Sound.say('二つのサイコロで、どこに止まるかな？止まるマスを、タップしてね。', { delay: 80 });
  }
  function guessTapped(n){
    const g = game, p = g.players[g.turn], target = landOf(g.die);
    if (UI.echo()) return;
    if (n <= p.pos){ Sound.sfx.wrong(); Sound.say('今いるマスより、先だよ。', { delay: 40 }); return; }
    if (n === target){
      Sound.sfx.correct();
      g.phase = 'move'; g.walking = true;
      showButtons(); showTip();
      setStatus(n + '！ あたり');
      Sound.say(numKana(n) + '！当たり！', { delay: 0 });
      return laterSaid(autoStep, AUTO_STEP_MS);
    }
    g.misses++;
    Sound.sfx.wrong();
    const sq = cellOf(n);
    if (sq){ sq.classList.remove('nudge'); void sq.offsetWidth; sq.classList.add('nudge'); }
    if (g.stationUsed) return stationFirst(true);
    biggerFirst(true);
  }
  function humanStepwise(){
    const g = game;
    if (!g || g.phase !== 'guess' || g.players[g.turn].auto) return;
    Sound.sfx.tap();
    if (g.stationUsed) return stationFirst(false);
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
    Sound.say((missed ? 'おしい！' : '') + '大きいサイコロの、' + numKana(big) + 'から進むよ。そのあと、' + tsuKana(small) + '、数えよう。', { delay: 40 });
    laterSaid(autoStep, 1300);           // the whole of「大きい数から」, not its first fifth
  }

  /* ---------------- みはりばん: かずぴょん counts, the child checks ---------------- */
  const WATCH_ASK = 'かずぴょんの数え方、合ってるかな？マスの小さい数字を、見てみてね。';
  const WATCH_FIX = 'どこに止まればよかったかな？正しいマスを、タップして教えてあげてね。';
  const WATCH_WHY = 'どうして、ちがったのかな？';
  const WHYS = [
    { kind: 'here', text: 'いまいる マスも かぞえた', say: '今いるマスも、数えちゃった。' },
    { kind: 'skip', text: '1マス とばした', say: '一マス、飛ばしちゃった。' }
  ];
  let forcedSlip = null;                    // test seam: 'here', 'skip' or 'none' for かずぴょん's next move
  /** かずぴょん's move: plain, or counted out loud in front of the lookout */
  /** `said`: what was just said is a line to be heard out, not only a number called */
  function autoGo(ms, said){
    const g = game, p = g.players[g.turn], path = pathLeft(), n = g.left;
    /* a move that ends at the goal, at an edge or back off home is left alone */
    const plain = !g.watching || g.askedNow || n < 2 || path.length !== n || p.pos < 1
      || path.some(x => x === goalPos() && !g.chase) || path.some((x, i) => x !== p.pos + g.dir * (i + 1));
    const wait = said ? laterSaid : later;
    if (plain) return wait(autoStep, ms);
    const beyond = p.pos + g.dir * (n + 1);
    const canSkip = beyond >= 1 && beyond <= g.size && (g.chase || beyond !== goalPos());
    let kind = '';
    if (forcedSlip !== null) kind = forcedSlip === 'none' ? '' : forcedSlip;
    else if (g.sinceSlip > 0 && (g.sinceSlip > 3 || Math.random() < SLIP_CHANCE)) kind = canSkip && Math.random() < .4 ? 'skip' : 'here';
    if (kind === 'skip' && !canSkip) kind = 'here';
    forcedSlip = null;
    g.sinceSlip = kind ? 0 : g.sinceSlip + 1;
    const gap = 1 + Math.floor(Math.random() * (n - 1));      // where a square is jumped: never the first
    const seq = kind === 'here' ? [p.pos].concat(path.slice(0, -1))
      : kind === 'skip' ? path.slice(0, gap).concat(path.slice(gap).map(x => x + g.dir)) : path.slice();
    g.watch = { kind, path, seq, from: p.pos, misses: 0, asked: 0 };
    setStatus('みはりばん！ かずぴょんの かぞえかたを みてね');
    wait(() => watchStep(0), ms);
  }
  function clearCounts(){
    $$('.sg-count, .sg-guessmark', boardEl).forEach(x => x.remove());
    $$('.from, .guess', boardEl).forEach(x => x.classList.remove('from', 'guess'));
  }
  /** the count a square was given, left on it */
  function putCount(n, k, right){
    const sq = cellOf(n);
    if (sq) sq.append(el('span.sg-count' + (right ? '.right' : ''), { text: String(k), 'aria-hidden': 'true' }));
  }
  function watchStep(i){
    const g = game, w = g.watch, p = g.players[g.turn];
    if (!i){ const sq = cellOf(w.from); if (sq) sq.classList.add('from'); }
    p.pos = w.seq[i]; g.used = i + 1;
    putCount(p.pos, i + 1);
    Sound.sfx.place();
    Sound.say(countUpKana(i + 1), { delay: 0, rate: 1.08 });
    placePieces(); paintDice();
    const piece = $('.sg-piece.on-board.p' + g.turn, boardEl);
    if (piece) Buddy.hop(piece);
    if (i < w.seq.length - 1) return later(() => watchStep(i + 1), WALK_MS);
    later(askWatch, 250);
  }
  function askWatch(){
    const g = game;
    g.phase = 'watch'; g.used = 0;            // the die shows all its dots again, to check against
    paintDice(); showButtons();
    setStatus('かずぴょんの かぞえかた、あってる？');
    Sound.say(WATCH_ASK, { delay: 60 });
  }
  /** an answer in words only: a 🔊 beside it, for a child who does not read yet */
  const withHear = (btn, say) => el('div.sg-hear', null, btn,
    el('button.choice-hear', { type: 'button', 'aria-label': 'この こたえを きく',
      onclick(){ Sound.sfx.tap(); Sound.say(say, { delay: 0 }); } }, '🔊'));
  function paintWatch(){
    const g = game, on = !!g && !g.done && !!g.watch && (g.phase === 'watch' || g.phase === 'why');
    watchEl.hidden = !on;
    clear(watchEl);
    if (!on) return;
    if (g.phase === 'watch') watchEl.append(
      el('button.btn.sg-judge', { type: 'button', dataset: { judge: 'ok' }, onclick(){ judge(true); } }, '◯ あってる'),
      el('button.btn.sg-judge', { type: 'button', dataset: { judge: 'wait' }, onclick(){ judge(false); } }, '✋ まって！'));
    else WHYS.forEach(y => watchEl.append(withHear(el('button.btn.sg-judge.why', { type: 'button', dataset: { why: y.kind },
      onclick(){ explain(y); } }, y.text), y.say)));
  }
  function judge(ok){
    const g = game, w = g && g.watch;
    if (!w || g.phase !== 'watch') return;
    Sound.sfx.tap();
    if (!w.kind){
      if (ok){
        g.phase = 'checked'; showButtons();
        Sound.sfx.correct();
        setStatus('あってるね！ みはりばん ありがとう');
        Sound.say('合ってるね。ありがとう！', { delay: 40 });
        return laterSaid(watchDone, 950);
      }
      /* stopped for nothing: no harm done, it is counted again together */
      g.phase = 'checked'; showButtons();
      setStatus('いっしょに かぞえて みよう');
      Sound.say('一緒に、数えてみよう。', { delay: 40 });
      return laterSaid(() => recount(0, () => {
        setStatus('あってたね！ たしかめて くれて ありがとう');
        Sound.say('合ってたね。確かめてくれて、ありがとう！', { delay: 200 });
        laterSaid(watchDone, 1900);
      }), 1100);
    }
    g.phase = 'fix'; showButtons();
    if (ok){
      setStatus('あれ？ ちがうみたい… どこに とまれば よかった？');
      Sound.say('あれ？なんだか、ちがうみたい。' + WATCH_FIX, { delay: 40 });
    } else {
      Sound.sfx.correct();
      setStatus('よく きづいたね！ どこに とまれば よかった？');
      Sound.say('よく気づいたね！' + WATCH_FIX, { delay: 40 });
    }
  }
  /** the right squares, numbered one by one */
  function recount(i, then){
    const w = game.watch;
    if (!i) $$('.sg-count', boardEl).forEach(x => x.remove());
    if (i >= w.path.length) return then();
    putCount(w.path[i], i + 1, true);
    Sound.sfx.place();
    Sound.say(countUpKana(i + 1), { delay: 0, rate: 1.08 });
    later(() => recount(i + 1, then), AUTO_STEP_MS);
  }
  /** the child says where it should have stopped */
  function fixTapped(n){
    const g = game, w = g.watch, p = g.players[g.turn], right = w.path[w.path.length - 1];
    if (n === right){
      Sound.sfx.correct();
      clearPath();
      g.phase = 'why';
      p.pos = right;
      placePieces();
      const piece = $('.sg-piece.on-board.p' + g.turn, boardEl);
      if (piece) Buddy.hop(piece);
      if (w.misses >= 2){                     // the right counts were shown: put its own back, to be explained
        $$('.sg-count', boardEl).forEach(x => x.remove());
        w.seq.forEach((x, i) => putCount(x, i + 1));
      }
      showButtons();
      setStatus(right + '！ そうだね。どうして ちがったのかな？');
      Sound.say(numKana(right) + '！そうだね。' + WATCH_WHY, { delay: 40 });
      return;
    }
    if (UI.echo()) return;
    w.misses++;
    Sound.sfx.wrong();
    const sq = cellOf(n);
    if (sq){ sq.classList.remove('nudge'); void sq.offsetWidth; sq.classList.add('nudge'); later(() => sq.classList.remove('nudge'), 450); }
    if (w.misses === 1){
      setStatus('👣の マスの つぎから 1、2… と かぞえて みよう');
      Sound.say('足あとのマスの、次から、いち、に、と数えてみよう。', { delay: 40 });
      return;
    }
    /* counted out for the child on the board; the tap is still theirs */
    g.phase = 'checked';
    setStatus('いっしょに かぞえて みよう');
    Sound.say('一緒に、数えてみよう。', { delay: 40 });
    laterSaid(() => recount(0, () => {
      g.phase = 'fix';
      const end = cellOf(right);
      if (end) end.classList.add('land');
      setStatus('ひかっている マスを タップしてね');
      Sound.say('ここだね。光っているマスを、タップしてね。', { delay: 200 });
    }), 1100);
  }
  function explain(y){
    const g = game, w = g && g.watch;
    if (!w || g.phase !== 'why' || UI.echo()) return;
    if (y.kind !== w.kind){
      Sound.sfx.wrong();
      const btn = $('[data-why="' + y.kind + '"]', watchEl);
      if (btn){ btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong'); }
      setStatus(w.kind === 'here' ? '👣の マスに 「1」が ついているよ。よく みてね' : 'すうじの ない マスが あるよ。よく みてね');
      Sound.say(w.kind === 'here' ? '足あとのマスに、いち、がついているよ。よく見てね。' : '数字のないマスが、あるよ。よく見てね。', { delay: 40 });
      return;
    }
    g.phase = 'checked'; showButtons();
    Sound.sfx.star(1);
    setStatus('そっか！ おしえて くれて ありがとう！');
    Sound.say(y.say + 'そっか！教えてくれて、ありがとう！', { delay: 40 });
    laterSaid(watchDone, 2200);
  }
  /** put right, or right all along: now the square does what it does */
  function watchDone(){
    const g = game, w = g.watch, p = g.players[g.turn];
    p.pos = w.path[w.path.length - 1];
    g.watch = null; g.phase = 'move'; g.left = 0; g.used = g.die;
    clearCounts(); clearPath(); placePieces(); paintDice(); showButtons();
    landed();
  }

  /* ---------------- そうだん: かずぴょん's turn, thought out together ----------------
     On its own turn かずぴょん asks the child: which die (card, square, kind of die) it
     should take — only when the choices really differ — or, with one die or the dice
     added, where it will stop, every other turn. Either way the child works it out
     from where かずぴょん stands, not from their own piece. Whatever the child says is
     what it does; it says what that choice does in a few words, and a choice that is
     worse for it is taken with a laugh (a child who chooses badly on purpose has had
     to see which is worse). 「まかせる」 lets it decide alone. One question a turn: a
     turn it asked on is counted plainly, without the lookout's slips. */
  let forcedAsk = null;                     // test seam: ask (true) or not (false) at かずぴょん's next chance
  function wantsAsk(meaningful){
    const g = game;
    if (!g.asking || g.askedNow || g.done) return false;
    if (forcedAsk !== null){ const v = forcedAsk; forcedAsk = null; return v; }
    return !!meaningful;
  }
  /** the turns with one die, or the dice added: every other one */
  function predictTurn(){ return game.askTick++ % 2 === 0; }
  /** what かずぴょん could choose now */
  function adviceIds(){
    const g = game, p = g.players[g.turn];
    if (g.twin) return g.twinOpts.map(o => o.id);
    if (g.river) return KINDS.map(k => k.id);
    if (g.hide) return Object.keys(reachOf()).map(Number);
    if (g.mode === 'card'){
      const ids = p.hand.map((c, i) => c ? i : -1).filter(i => i >= 0);
      if (tenPairOf(p.hand)) ids.push('ten');
      return ids;
    }
    return diceIds();
  }
  /** a choice, as かずぴょん sees it: how good for it, and what it would be in words */
  /* `what`/`say`: the choice in a few words; `alt`/`altSay`: how it is put when it was the
     better one and the child chose the other (a noun phrase, ending「も あったよ」) */
  function optionOf(id){
    const g = game, p = g.players[g.turn];
    if (g.twin){
      const o = g.twinOpts.find(x => x.id === id) || g.twinOpts[0], parts = o.moves.map(m => shareOf(p, m));
      return { id, score: parts.reduce((t, x) => t + x.score, 0),
        what: parts.map(x => x.what).filter(Boolean).join('、'), say: parts.map(x => x.say).filter(Boolean).join('、'),
        alt: 'ほかの わけかたも あったよ', altSay: 'ほかの分け方も、あったよ' };
    }
    if (g.river){
      const wet = wetFaces(id), k = kindOf(id);
      return { id, score: 6 - wet, what: k.icon + (wet === 6 ? 'は ぜったい かわ' : wet ? 'は かわに おちるかも' : 'は かわに おちない'),
        say: k.say + (wet === 6 ? 'は、絶対、川' : wet ? 'は、川に落ちるかも' : 'は、川に落ちない'),
        alt: k.icon + (wet ? 'なら おちないかも' : 'なら ぜったい おちない') + 'よ', altSay: k.say + (wet ? 'なら、落ちないかも' : 'なら、絶対、落ちない') + 'よ' };
    }
    if (g.hide){
      const grass = !!g.grass[id];
      return { id, land: id, score: grass ? 1 : 2, what: id + (grass ? 'は くさの マス' : ''), say: numKana(id) + (grass ? '、草のマス' : ''),
        alt: 'くさの ない マスも あったよ', altSay: '草のないマスも、あったよ' };
    }
    const land = landOf(choiceValue(id));
    if (g.chase){
      const off = Math.abs(g.runner - land), past = (g.runner - land) * baseDir() < 0, name = runnerName();
      return { id, land, score: !off ? 5 : past ? 1 : 3,
        what: !off ? name + 'に ぴったり' : past ? off + 'マス とおりすぎ' : name + 'まで あと ' + off,
        say: !off ? name + 'に、ぴったり' : past ? masuKana(off) + '、通り過ぎ' : name + 'まで、あと、' + masuKana(off),
        alt: (!off ? name + 'に ぴったりの' : 'とおりすぎない') + ' ほうも あったよ', altSay: (!off ? name + 'に、ぴったりの' : '通り過ぎない') + 'ほうも、あったよ' };
    }
    if (g.collect){
      const k = land === goalPos() ? 0 : g.nuts[land] || 0;
      return { id, land, score: k, what: k ? 'くり ' + k + 'こ' : 'くり なし', say: k ? 'くりが、' + koKana(k) : 'くりは、なし',
        alt: 'くりが ' + k + 'この ほうも あったよ', altSay: 'くりが、' + koKana(k) + 'のほうも、あったよ' };
    }
    const path = pathOf(p, choiceValue(id)), bounced = g.home && path.slice(0, -1).includes(0);
    const atGoal = land === goalPos() && !bounced, poke = g.pokes[land], mark = markOf(land);
    const name = poke && (poke.name || 'なかま');
    if (g.pat && !atGoal){
      const fruit = isTarget(land) && g.pat.eaten[land] === undefined, f = wanted(), shown = g.pat.seen[land];
      return { id, land, score: fruit ? 5 : 3, what: fruit && shown ? f[0] + 'の マス' : '', say: fruit && shown ? f[1] + 'のマス' : '',
        alt: f[0] + 'に とまる ほうも あったよ', altSay: f[1] + 'に止まるほうも、あったよ' };
    }
    return { id, land,
      score: atGoal ? 6 : poke ? 5 : mark === 'jump' ? 4 : mark === 'back' ? 1 : bounced ? 2 : 3,
      what: atGoal ? (g.home ? 'おうちに ぴったり' : 'ゴール') : poke ? name + 'の ところ' : mark === 'jump' ? 'ジャンプの マス'
        : mark === 'back' ? 'もどる マス' : bounced ? 'おうちで はねかえる' : '',
      say: atGoal ? (g.home ? 'おうちに、ぴったり' : 'ゴール') : poke ? name + 'のところ' : mark === 'jump' ? 'ジャンプのマス'
        : mark === 'back' ? '戻るマス' : bounced ? 'おうちで、はね返る' : '',
      alt: (atGoal ? (g.home ? 'おうちに ぴったりの ほう' : 'ゴール') : poke ? name + 'の ところ' : mark === 'jump' ? 'ジャンプの マス'
        : bounced ? 'はねかえる ほう' : 'もどらない ほう') + 'も あったよ',
      altSay: (atGoal ? (g.home ? 'おうちに、ぴったりのほう' : 'ゴール') : poke ? name + 'のところ' : mark === 'jump' ? 'ジャンプのマス'
        : bounced ? 'はね返るほう' : '戻らないほう') + 'も、あったよ' };
  }
  /** whether choosing makes any difference this turn */
  function matters(){
    const scores = adviceIds().map(optionOf).map(o => o.score);
    return scores.length > 1 && Math.max(...scores) > Math.min(...scores);
  }
  const askWord = () => game.river ? 'どの サイコロに しよう？' : game.hide ? 'どこを しらべようか？'
    : game.mode === 'card' ? 'どの カードに しよう？' : 'どっちに したら いい？';
  const askSay = () => game.river ? 'ねえ、ぼく、どのサイコロにしよう？触ると、止まるかもしれないマスが、光るよ。'
    : game.hide ? 'ねえ、どこを調べようか？光っているマスを、触ってね。'
    : game.mode === 'card' ? 'ねえ、ぼく、どのカードにしよう？触ると、止まるマスが光るよ。'
    : 'ねえ、ぼく、どっちにしたらいい？触ると、止まるマスが光るよ。';
  /** かずぴょん asks which way: the choices are the child's to touch */
  function askAdvice(said){
    const g = game, p = g.players[g.turn];
    g.phase = 'advise'; g.askedNow = true; g.chosen = -1; g.aim = 0;
    if (g.river) g.kind = '';
    clearPath();
    if (g.river) clearReach();
    paintDice(); showButtons();
    setStatus(p.label + '「' + askWord() + '」');
    Sound.say((said || '') + askSay(), { delay: 40 });
  }
  /** かずぴょん asks where it will stop: one die, or two added */
  function askPredict(said){
    const g = game, p = g.players[g.turn];
    g.phase = 'predict'; g.askedNow = true; g.guessAt = null;
    paintDice(); showButtons(); showTip();
    if (!p.auto){
      /* an adult's turn at みんなで: the child says first, then the adult walks it */
      setStatus(p.label + 'は どこに とまるかな？　' + g.players[0].label + 'が あててね');
      return Sound.say(p.label + 'は、どこに止まるかな？' + g.players[0].label + 'が、止まると思うマスを、タップしてね。', { delay: 40 });
    }
    setStatus(p.label + '「ぼく、どこに とまるかな？」　マスを タップ');
    Sound.say((said || '') + 'ねえ、ぼく、どこに止まるかな？止まると思うマスを、タップしてね。', { delay: 40 });
  }
  function predictTapped(n){
    const g = game, p = g.players[g.turn];
    const back = g.home && pathLeft().slice(-1)[0] === p.pos;       // off home and back to where it stands
    if (UI.echo()) return;
    if ((n === p.pos && !back) || (!g.home && (n - p.pos) * g.dir < 0)){
      Sound.sfx.wrong(); nudge(n);
      Sound.say(n === p.pos ? '今いるのは、そのマスだよ。どこまで進むかな？' : 'ぼくは、先に進むよ。', { delay: 40 });
      return;
    }
    Sound.sfx.tap();
    g.guessAt = n; g.phase = 'move';
    const sq = cellOf(n);
    if (sq){ sq.classList.add('guess'); sq.append(el('span.sg-guessmark', { text: '👆', 'aria-hidden': 'true' })); }
    showButtons(); showTip();
    if (!p.auto){
      setStatus(n + 'かな？　' + p.label + 'の ばん　ひかっている マスから 1つずつ タップ');
      Sound.say(numKana(n) + 'だね。' + p.label + '、どうぞ！', { delay: 40 });
      return showNext();
    }
    setStatus(n + 'かな？ みててね');
    Sound.say(numKana(n) + 'だね。見ててね！', { delay: 40 });
    autoGo(AUTO_STEP_MS + 300, true);
  }
  /** the move is over: was it where the child said? The count stays on every square */
  function settleGuess(then){
    const g = game, p = g.players[g.turn], n = g.guessAt;
    if (n == null || g.extra) return then();
    g.guessAt = null;
    if (p.pos === n){
      Sound.sfx.correct();
      setStatus(n + '！ あたり！');
      Sound.say(numKana(n) + '！当たり！' + (p.auto ? '' : game.players[0].label + '、') + 'よく分かったね。', { delay: 40 });
    } else {
      setStatus('おしい！ ' + p.pos + 'だったね　マスの かずを みてね');
      Sound.say('おしい！' + numKana(p.pos) + 'だったね。マスのかずを、見てみてね。', { delay: 40 });
    }
    laterSaid(then, p.pos === n ? 1300 : 2200);
  }
  /** the child chose for かずぴょん: off it goes that way */
  function adviseGo(){
    const g = game;
    if (!g || g.done || g.phase !== 'advise') return;
    const id = g.river ? g.kind : g.hide ? g.aim : g.chosen;
    if (g.river || g.hide ? !id : id === -1) return;
    Sound.sfx.tap();
    afterAdvice(id, true);
  }
  /** 「まかせる」: かずぴょん decides, or just counts */
  function trustTapped(){
    const g = game;
    if (!g || g.done || (g.phase !== 'advise' && g.phase !== 'predict')) return;
    Sound.sfx.tap();
    if (g.phase === 'predict'){
      const p = g.players[g.turn];
      g.phase = 'move'; showButtons();
      if (!p.auto){ setStatus(p.label + 'の ばん　ひかっている マスから 1つずつ タップ'); return showNext(); }
      setStatus(p.label + 'の ばん　みててね');
      Sound.say('じゃあ、見ててね。', { delay: 40 });
      return autoGo(AUTO_STEP_MS + 300, true);
    }
    afterAdvice(ownChoice(), false);
  }
  /** what かずぴょん would have taken by itself */
  function ownChoice(){
    const g = game, ids = adviceIds();
    if (g.river){
      const wet = Math.min(...KINDS.map(k => wetFaces(k.id)));
      return pick(Math.random() < .6 ? KINDS.filter(k => wetFaces(k.id) === wet) : KINDS).id;
    }
    if (g.hide){ const open = ids.filter(n => !g.grass[n]); return pick(open.length && Math.random() < .6 ? open : ids); }
    if (g.twin) return autoTwin();
    return autoChoice(ids);
  }
  function afterAdvice(id, advised){
    const g = game, p = g.players[g.turn];
    const all = adviceIds().map(optionOf), o = optionOf(id);
    const best = Math.max(...all.map(x => x.score)), worst = Math.min(...all.map(x => x.score));
    let text, say;
    if (!advised){ text = 'じゃあ、ぼくが きめるね' + (o.what ? '。' + o.what + '！' : '！'); say = 'じゃあ、ぼくが決めるね。' + (o.say ? o.say + '！' : ''); }
    else if (best === worst){ text = 'わかった！' + (o.what ? ' ' + o.what : ''); say = 'わかった！' + (o.say ? o.say + '。' : ''); }
    else if (o.score === best){ text = 'そうだね！ ' + (o.what ? o.what + '！ ' : '') + 'ありがとう'; say = 'そうだね！' + (o.say ? o.say + '！' : '') + 'ありがとう！'; }
    else {
      /* the better one is said too: what was given up is the thing to notice */
      const top = all.find(x => x.score === best);
      text = 'えっ、' + (o.what ? o.what + '？' : 'そっち？') + ' ' + top.alt + '。……まあ いいか！';
      say = 'えっ、' + (o.say ? o.say + '？' : 'そっち？') + top.altSay + '。……まあ、いいか！行ってみる！';
    }
    g.advice = { id, advised, best: o.score === best, differ: best !== worst };
    setStatus(p.label + '「' + text + '」');
    Sound.say(say, { delay: 40 });
    if (g.river){
      g.kind = id; g.phase = 'kind';
      showMaybe(); showButtons();
      return laterSaid(throwKind, 1500);
    }
    if (g.hide){
      g.phase = 'choose';
      clearReach(); aimAt(id, true); showButtons();
      return laterSaid(searchGo, 1400);
    }
    g.phase = 'choose';
    if (g.twin){ previewTwin(id, true); showButtons(); return laterSaid(() => commitTwin(id), 1400); }
    preview(id, true); showButtons();
    laterSaid(() => commit(id), 1400);
  }
  function paintAdvise(){
    const g = game, on = !!g && !g.done && (g.phase === 'advise' || g.phase === 'predict');
    adviseEl.hidden = !on;
    clear(adviseEl);
    if (!on) return;
    if (g.phase === 'advise'){
      const picked = g.river ? !!g.kind : g.hide ? !!g.aim : g.chosen !== -1;   // (twins: an option id)
      adviseEl.append(el('button.btn.btn-accent.sg-judge.sg-advise-go', { type: 'button', disabled: !picked, dataset: { advise: 'go' },
        onclick(){ adviseGo(); } }, 'これに して ▶'));
    }
    adviseEl.append(el('button.btn.sg-judge.sg-advise-trust', { type: 'button', dataset: { advise: 'trust' }, onclick(){ trustTapped(); } },
      g.phase === 'predict' ? '👀 みてるだけ' : '🙏 まかせる'));
  }

  /* ---------------- squares that can be chosen, or might be stopped on ---------------- */
  function clearReach(){ $$('.reach, .maybe, .wet', boardEl).forEach(x => x.classList.remove('reach', 'maybe', 'wet')); }
  function light(n, ...cls){ const sq = cellOf(n); if (sq) sq.classList.add(...cls); }
  function nudge(n){
    const sq = cellOf(n);
    if (!sq) return;
    sq.classList.remove('nudge'); void sq.offsetWidth; sq.classList.add('nudge');
    setTimeout(() => sq.classList.remove('nudge'), 450);
  }

  /* ---------------- かくれんぼ: somebody on the board who cannot be seen ---------------- */
  let forcedHide = [];                      // test seam: where the next ones hide
  const hiderName = () => game.hider && game.hider.name || 'なかま';
  const clueText = c => c.n + 'より ' + (c.up ? 'おおきい' : 'ちいさい');
  /** the squares it may still be on, going by the grass */
  const openSquares = () => range(1, game.size).filter(n => !game.grass[n]);
  function placeHiders(){
    game.waiting = friendsFor(HIDE_NEED);
    nextHider();
  }
  /** the next one hides: anywhere, but not right beside somebody already looking */
  function nextHider(){
    const g = game;
    g.hider = g.waiting.shift() || null;
    g.grass = {}; g.clues = [];
    g.hidden = !g.hider ? 0 : forcedHide.length ? forcedHide.shift()
      : pick(range(1, g.size).filter(n => g.players.every(p => !p.pos || Math.abs(p.pos - n) > 2)));
  }
  /** who is being looked for, and everything they have called out so far */
  function drawClues(){
    const g = game;
    if (!g || !g.hide) return;
    const who = el('span.sg-hider', null, g.hider ? pokeArt(g.hider, 'sg-follower') : null, el('span', { text: 'どこかな？' }));
    clear(cluesEl).append(who, ...g.clues.map((c, i) =>
      el('span.sg-clue' + (i === g.clues.length - 1 ? '.new' : ''), { text: clueText(c) })));
  }
  /** square → which die goes there, forwards or back */
  function reachOf(){
    const g = game, at = g.players[g.turn].pos, out = {};
    const ways = g.dice.map((k, i) => [k, i]).concat(hasDiff() ? [[diffOf(), 'diff']] : []);
    ways.forEach(([k, i]) => [1, -1].forEach(s => {
      const n = at + s * k;
      if (n >= 1 && n <= g.size && out[n] === undefined) out[n] = i;
    }));
    return out;
  }
  function rolledHide(){
    const g = game, p = g.players[g.turn], reach = reachOf(), squares = Object.keys(reach).map(Number);
    g.phase = 'choose'; g.chosen = -1; g.aim = 0;
    paintDice(); showButtons(); showTip();
    if (!p.auto || !g.watching) squares.forEach(n => light(n, 'reach'));
    if (p.auto){
      if (wantsAsk(matters())){ squares.forEach(n => light(n, 'reach')); return askAdvice(''); }
      /* it keeps to squares without grass more often than not, and never works out the best one */
      const open = squares.filter(n => !g.grass[n]);
      const n = pick(open.length && Math.random() < .6 ? open : squares);
      later(() => {
        if (g.watching){ g.aim = n; g.chosen = reach[n]; paintDice(); } else aimAt(n, true);
        later(searchGo, 650);
      }, 450);
      return;
    }
    setStatus('どの マスを しらべる？ ひかっている マスを さわってね');
    sayIf(howTo('hide', 'どのマスを、調べる？光っているマスを、触ってね。'), { delay: 80 });
  }
  function reachTapped(n){
    if (reachOf()[n] === undefined){
      if (UI.echo()) return;
      Sound.sfx.wrong(); nudge(n);
      Sound.say('光っているマスから、選んでね。', { delay: 40 });
      return;
    }
    if (!game.slow && game.phase === 'choose' && game.aim === n && performance.now() - game.chosenAt > 400) return humanGo();
    Sound.sfx.tap();
    aimAt(n);
  }
  function aimAt(n, quiet){
    const g = game, at = g.players[g.turn].pos, d = Math.sign(n - at);
    g.aim = n; g.chosen = reachOf()[n]; g.chosenAt = performance.now();
    clearPath();
    for (let x = at + d; x !== n; x += d) light(x, 'path');
    light(n, 'land');
    paintDice(); showButtons();
    if (quiet) return;
    setStatus(g.grass[n] ? n + 'は くさの マスだよ　これで いい？' : n + 'を しらべるよ　これで いい？');
    Sound.say(numKana(n) + '。' + (g.grass[n] ? '草のマスだよ。' : ''), { delay: 40, rate: 1.05 });
  }
  /** off to the chosen square, one number at a time */
  function searchGo(){
    const g = game, p = g.players[g.turn];
    if (g.phase !== 'choose' || !g.aim) return;
    g.die = Math.abs(g.aim - p.pos); g.left = g.die; g.used = 0; g.dir = Math.sign(g.aim - p.pos);
    g.phase = 'move';
    clearPath(); clearReach(); paintDice(); showButtons(); showTip();
    if (p.auto) return autoGo(pace(AUTO_STEP_MS, 300));
    g.walking = true; g.walkTo = 0;
    light(g.aim, 'land');
    setStatus(g.aim + 'を しらべに いくよ');
    later(autoStep, 350);
  }
  /** nobody here: which way they are is called out. The squares that rules out are
      all those on the other side, and this one */
  function searched(){
    const g = game, p = g.players[g.turn], n = p.pos;
    if (n === g.hidden) return foundAt(n, g.turn);
    const c = { n, up: g.hidden > n, who: g.turn };
    const known = !!g.grass[n];
    if (!known){ g.clues.push(c); drawClues(); }      // heard under grass, it adds nothing to what is kept
    g.misses = 0; g.phase = 'told'; showButtons();
    const heard = '「' + clueText(c) + ' かずだよ」';
    const call = numKana(n) + 'より、もっと' + (c.up ? '大きい' : '小さい') + '数だよ！';
    if (known){
      setStatus(heard + '　くさの マスには いなかったね');
      Sound.say(call + (g.slow ? '草のマスには、いなかったね。' : ''), { delay: 60 });
      return laterSaid(nextTurn, pace(p.auto ? 1700 : 2400, 700));
    }
    if (p.auto || !g.slow){                       // the grass goes down by itself
      setStatus(heard);
      Sound.say(call, { delay: 60 });
      return (g.slow ? later : laterSaid)(() => {
        const side = ruledOut(c);
        setStatus('だから ' + (side.length > 1 ? Math.min(...side) + 'から ' + Math.max(...side) : n) + 'には いないね');
        cover(c);
      }, pace(1500, 700));
    }
    g.phase = 'grass'; showButtons(); showTip();
    setStatus(heard + '　いない マスを さわって くさを かぶせよう');
    Sound.say(call + 'いないマスを触って、草をかぶせよう。', { delay: 60 });
  }
  /** what a clue rules out, starting from the square it was heard on */
  const ruledOut = c => c.up ? range(1, c.n).reverse() : range(c.n, game.size);
  const lastClue = () => game.clues[game.clues.length - 1];
  function grassTapped(n){
    const g = game, c = lastClue(), side = ruledOut(c);
    if (UI.echo()) return;
    if (side.includes(n)){ Sound.sfx.tap(); return cover(c); }
    if (g.grass[n]){
      Sound.say('そこは、もう草だよ。', { delay: 40 });
      setStatus('そこは もう くさだよ　「' + clueText(c) + ' かずだよ」');
      return;
    }
    /* no grass goes down, so nothing has to be undone: the clue is held up against
       the square that was touched, and after that the other side is lit */
    g.misses++;
    Sound.sfx.wrong(); nudge(n);
    setStatus(n + 'は ' + clueText(c) + 'ね。まだ いるかも！ いないのは どっちかな？');
    Sound.say(numKana(n) + 'は、' + numKana(c.n) + 'より、' + (c.up ? '大きい' : '小さい') + 'ね。まだ、いるかもしれないよ。'
      + (g.misses > 1 ? '光っているマスには、いないね。触ってみよう。' : 'いないのは、どっちかな？'), { delay: 40 });
    if (g.misses > 1) side.filter(x => !g.grass[x]).forEach(x => light(x, 'reach'));
  }
  /** grass over everything the clue rules out, square by square */
  function cover(c){
    const g = game, todo = ruledOut(c).filter(n => !g.grass[n]);
    g.phase = 'covering';
    clearReach(); showButtons(); tipEl.hidden = true;
    const next = i => {
      if (i >= todo.length) return later(covered, 350);
      g.grass[todo[i]] = true;
      redrawSquare(todo[i]);
      if (i % 2 === 0) Sound.sfx.place();
      later(() => next(i + 1), 60);
    };
    next(0);
  }
  function covered(){
    const g = game, open = openSquares();
    if (open.length === 1){
      /* worked out, not stumbled on: this one is the child's, whoever heard the last clue */
      g.phase = 'point'; showButtons();
      setStatus('くさの ない マスは 1つだけ！ どこに いるかな？ さわってね');
      Sound.say('草のないマスは、一つだけ！どこにいるか、分かったかな？触ってね。', { delay: 60 });
      return;
    }
    const p = g.players[g.turn];
    g.phase = 'told'; showButtons();
    if (!p.auto && g.slow){
      setStatus('くさの ない ' + open.length + 'マスの どこかに いるよ');
      Sound.say('草のないマスの、どこかにいるよ。', { delay: 60 });
    }
    laterSaid(nextTurn, pace(p.auto ? 1100 : 1900, 500));
  }
  function pointTapped(n){
    const g = game, open = openSquares();
    if (n !== open[0]){
      if (UI.echo()) return;
      Sound.sfx.wrong(); nudge(n);
      Sound.say('そこは、草のマスだよ。草のないマスは、どこかな？', { delay: 40 });
      return;
    }
    Sound.sfx.correct();
    foundAt(n, g.players[g.turn].auto ? 0 : g.turn);
  }
  /** out it comes; then it goes along with whoever found it */
  function foundAt(n, who){
    const g = game;
    g.phase = 'told'; g.grass[n] = false; g.hidden = 0;
    g.pokes[n] = g.hider;
    redrawSquare(n); showButtons(); clearPath();
    const img = $('.sg-poke', cellOf(n));
    if (img) Buddy.hop(img);
    setStatus('ここに いた！');
    later(() => follow(n, who), 900);
  }
  function nextSeeker(){
    const g = game;
    if (g.caught >= HIDE_NEED) return end();
    if (g.turn === 1 && g.round >= HIDE_ROUNDS){
      if (!g.hidden) return end();
      const n = g.hidden;
      g.phase = 'told'; g.grass[n] = false; g.pokes[n] = g.hider; g.hidden = 0;
      redrawSquare(n); showButtons();
      setStatus(hiderName() + 'は ' + n + 'に かくれて いたよ！');
      Sound.say(hiderName() + 'は、' + numKana(n) + 'に隠れていたよ！', { delay: 60 });
      return laterSaid(end, 1200);
    }
    if (!g.hidden){
      nextHider(); g.fresh = true;
      range(1, g.size).forEach(redrawSquare);
    }
    if (g.turn === 1) g.round++;
    g.turn = 1 - g.turn;
    beginTurn(false);
  }
  function hideSpeech(){
    const g = game, human = !g.players[g.turn].auto;
    if (g.phase === 'choose' && human) return 'どのマスを、調べる？光っているマスを、触ってね。草のないマスに、いるかもしれないよ。';
    if (g.phase === 'grass'){ const c = lastClue();
      return numKana(c.n) + 'より、もっと' + (c.up ? '大きい' : '小さい') + '数だよ。いないマスを触って、草をかぶせよう。'; }
    if (g.phase === 'point') return '草のないマスは、一つだけ！どこにいるか、触ってね。';
    return '';
  }

  /* ---------------- かわわたり: which die, before it is thrown ---------------- */
  let forcedKind = '';                      // test seam: the die かずぴょん takes next
  const kindOf = id => KINDS.find(k => k.id === id);
  /** two or more rivers of two or three squares, with dry land enough between them that
      from any square some die can get across */
  function layWater(){
    const g = game;
    let s = pick(range(3, 5));
    while (s < g.size - 4){
      const w = pick([2, 3, 3]);
      g.water.push(...range(s, s + w - 1));
      s += w + pick(range(3, 5));
    }
  }
  const landsOf = id => Array.from(new Set(kindOf(id).faces)).map(landOf);
  /** of the six faces, how many end in the water */
  const wetFaces = id => kindOf(id).faces.filter(f => game.water.includes(landOf(f))).length;
  function beginRiver(first){
    const g = game, p = g.players[g.turn];
    const hello = first ? '川渡りだよ。川に落ちないように、サイコロを選ぼう。' : '';
    if (g.boxes) return beginBoxes(first, hello);
    if (p.auto){
      setStatus(p.label + 'の ばん');
      sayIf(hello + turnSay(p), { delay: 120 });
      return later(() => {
        if (wantsAsk(matters())) return askAdvice('');
        const wet = Math.min(...KINDS.map(k => wetFaces(k.id)));
        const dry = KINDS.filter(k => wetFaces(k.id) === wet);
        g.kind = forcedKind || pick(Math.random() < .6 ? dry : KINDS).id;
        forcedKind = '';
        showMaybe(); showButtons();
        Sound.say(kindOf(g.kind).say + '！', { delay: 40 });
        later(throwKind, 850);
      }, 650 + (first ? 1800 : 0));
    }
    const again = p.fell >= 2 && p.fellAt === p.pos;   // twice into the same water: another die is worth a try
    setStatus(p.label + 'の ばん　' + (again ? 'ちがう サイコロも さわって みる？' : 'どの サイコロに する？ さわって みてね'));
    Sound.say(hello + (again && g.slow ? p.label + 'の番。ちがうサイコロも、触ってみる？' : turnSay(p, 'river', 'どのサイコロにする？触ると、止まるかもしれないマスが、光るよ。')), { delay: 120 });
  }
  /** light every square this die could stop on: all of them, not the likeliest */
  function showMaybe(){
    const g = game;
    clearReach();
    if (g.boxes && !g.boxOpen[g.box]) return;           // still a secret: what it could do is not shown
    if (g.kind) landsOf(g.kind).forEach(n => g.water.includes(n) ? light(n, 'maybe', 'wet') : light(n, 'maybe'));
  }
  function kindTapped(id){
    const g = game;
    if (!g || g.done || !g.river || !kindOf(id) || !(g.phase === 'advise' || (g.phase === 'kind' && !g.players[g.turn].auto))) return;
    Sound.sfx.tap();
    g.kind = id;
    showMaybe(); showButtons(); showTip();
    setStatus(kindOf(id).icon + ' ひかっている マスの どこかに とまるよ　これに する？');
    Sound.say(kindOf(id).say + '。' + howTo('kind', '光っているマスの、どこかに止まるよ。'), { delay: 40 });
  }
  /** now and then, and always when every face ends in the water, the child is asked
      what could happen before throwing */
  function needsAsking(){
    const g = game;
    if (g.turn !== 0 || !g.slow) return false;
    if (g.boxes && !g.boxOpen[g.box]) return false;
    if (wetFaces(g.kind) === 6) return g.asked !== g.kind;
    return !g.asked && g.askIn <= 0 && KINDS.some(k => wetFaces(k.id) > 0);
  }
  function riverRoll(){
    const g = game;
    if (!g || g.done || g.phase !== 'kind' || !g.kind || g.players[g.turn].auto) return;
    Sound.sfx.tap();
    if (needsAsking()){
      g.phase = 'sure'; g.misses = 0;
      showButtons();
      setStatus('この サイコロで、かわに おちること ある？');
      Sound.say(SURE_ASK, { delay: 60 });
      return;
    }
    if (!g.asked) g.askIn--;
    throwKind();
  }
  const SURE_ASK = 'このサイコロで、川に落ちること、あるかな？';
  const SURES = [['no', 'ぜったい おちない', '絶対、落ちない。'], ['maybe', 'おちるかも', '落ちるかも。'], ['yes', 'ぜったい おちる', '絶対、落ちる。']];
  function sureTapped(v){
    const g = game;
    if (!g || !g.river || g.phase !== 'sure' || UI.echo()) return;
    const wet = wetFaces(g.kind), right = !wet ? 'no' : wet === 6 ? 'yes' : 'maybe';
    if (v !== right){
      g.misses++;
      Sound.sfx.wrong();
      const btn = $('[data-sure="' + v + '"]', sureEl);
      if (btn){ btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong'); }
      const all = landsOf(g.kind), inWater = all.filter(n => g.water.includes(n));
      const told = g.misses > 1;
      setStatus(told ? 'ひかっている マス: ' + all.join('・') + '　かわ: ' + (inWater.join('・') || 'なし')
        : 'ひかっている マスを みて みよう。かわは ある？ かわじゃ ない マスは？');
      Sound.say(told ? '光っているのは、' + all.map(numKana).join('、') + '。' + (inWater.length ? 'そのうち川は、' + inWater.map(numKana).join('、') + 'だよ。' : '川は、一つもないね。')
        : '光っているマスを、見てみよう。川のマスは、あるかな？川じゃないマスは、あるかな？', { delay: 40 });
      return;
    }
    Sound.sfx.correct();
    g.asked = g.kind; g.askIn = 1; g.phase = 'kind';
    showButtons(); showTip();
    setStatus(right === 'no' ? 'そうだね！ ぜったい おちないね' : right === 'maybe' ? 'そうだね！ おちるかも。ふる？ ほかのも さわれるよ'
      : 'そうだね！ ぜんぶ かわだね。ちがう サイコロも さわって みる？');
    Sound.say('そうだね！' + (right === 'no' ? '絶対、落ちないね。' : right === 'maybe' ? '落ちるかもしれないし、落ちないかもしれないね。'
      : '全部、川だね。ちがうサイコロも、触ってみる？'), { delay: 40 });
  }
  function throwKind(){
    const g = game;
    if (g.phase !== 'kind') return;
    const k = kindOf(g.kind), n = forced && (!g.boxes || k.faces.includes(forced)) ? forced : pick(k.faces);
    forced = null;
    g.phase = 'rolling';
    g.blind = g.boxes && !g.boxOpen[g.box];
    g.certain = !g.blind && wetFaces(g.kind) === 6;
    showButtons();
    dieEl.hidden = false;
    let spins = 0;
    const spin = () => {
      /* a die in a box spins through every face, so the spinning tells nothing */
      if (!instant && spins++ < 6){ paintDie(dieEl, g.blind ? d6() : pick(k.faces)); Sound.sfx.count(spins); later(spin, 70); return; }
      g.dice = [n]; g.die = n; g.used = 0; g.dir = 1;
      if (g.boxes){ g.boxObs[g.box].push(n); paintKinds(); }
      addTally([n]);
      clearReach();
      rolledOne();
      dieEl.classList.remove('landed'); void dieEl.offsetWidth; dieEl.classList.add('landed');
    };
    later(spin, 40);
  }
  /** into the water: back to the bank on this side, and nothing else */
  function splash(){
    const g = game, p = g.players[g.turn];
    let bank = p.pos;
    while (g.water.includes(bank)) bank--;
    p.fell = p.fellAt === bank ? (p.fell || 0) + 1 : 1;
    p.fellAt = bank;
    const sq = cellOf(p.pos);
    if (sq){ sq.classList.remove('splash'); void sq.offsetWidth; sq.classList.add('splash'); }
    g.phase = 'told'; showButtons();
    Sound.sfx.place();
    setStatus('ざぶーん！ ' + (p.auto || g.blind || !g.slow ? '' : g.certain ? 'ぜんぶ かわだったね。' : '「おちるかも」だったね。') + 'きしに もどるよ');
    Sound.say('ざぶーん！' + (!g.slow ? '' : p.auto ? '岸に戻るよ。' : g.blind ? '岸に戻ろう。' : g.certain ? '全部、川だったね。岸に戻ろう。' : '落ちるかも、だったね。岸に戻ろう。'), { delay: 60 });
    later(() => {
      p.pos = bank;
      if (sq) sq.classList.remove('splash');
      placePieces();
      Sound.sfx.place();
      laterSaid(nextTurn, pace(800, 400));
    }, pace(p.auto ? 1100 : 1700, 900));
  }
  const miniDie = n => el('span.sg-mini', null, ...range(0, 8).map(i =>
    el('i' + (PIPS[n].some(p => p[0] === i % 3 && p[1] === Math.floor(i / 3)) ? '.on' : ''))));
  function paintKinds(){
    const g = game, on = !!g && !!g.river && !g.done && (g.boxes || g.phase === 'kind' || g.phase === 'sure' || g.phase === 'advise');
    kindsEl.hidden = !on;
    clear(kindsEl);
    if (!on) return;
    const live = g.phase === 'advise' || (g.phase === 'kind' && !g.players[g.turn].auto);
    if (g.boxes) return paintBoxes(live);
    KINDS.forEach(k => kindsEl.append(el('button.sg-kind' + (g.kind === k.id ? '.chosen' : '') + (live ? '.pickable' : ''), {
      type: 'button', dataset: { kind: k.id }, disabled: !live, 'aria-pressed': String(g.kind === k.id),
      'aria-label': k.label + ' サイコロ　' + k.faces.join('・'), onclick(){ kindTapped(k.id); }
    }, el('span.sg-kind-name', { text: k.icon + ' ' + k.label }), el('span.sg-kind-faces', { 'aria-hidden': 'true' }, ...k.faces.map(miniDie)))));
  }
  function paintSure(){
    const on = !!game && !!game.river && !game.done && game.phase === 'sure';
    sureEl.hidden = !on;
    /* kept as they are while the question stands, so the one touched can shake */
    if (!on) return void clear(sureEl);
    if (sureEl.firstChild) return;
    SURES.forEach(([v, text, say]) => sureEl.append(withHear(el('button.btn.sg-judge', { type: 'button', dataset: { sure: v },
      onclick(){ sureTapped(v); } }, text), say)));
  }
  function riverSpeech(){
    const g = game;
    if (g.phase === 'sure') return SURE_ASK;
    if (g.phase === 'boxq') return boxAsk(g.boxQ.b).say;
    if (g.boxes && !g.players[g.turn].auto && !(g.kind && g.boxOpen[g.box]))
      return g.players[g.turn].label + 'の番。' + (g.kind ? BOXES[g.box].say + 'の箱だね。なにが出るかな？振ってみよう。'
        : 'どの箱にする？振ると、出た目が、箱の下にたまるよ。あてるを押すと、箱の中身を、あてられるよ。');
    return g.players[g.turn].auto ? '' : g.players[g.turn].label + 'の番。' + (g.kind ? kindOf(g.kind).say + 'だと、光っているマスの、どこかに止まるよ。これでいいかな？'
      : 'どのサイコロにする？触ると、止まるかもしれないマスが、光るよ。');
  }

  /* ---------------- 10の えき: the end of each row of ten, on the adding boards ----------------
     The boards of 50 and 100 are rows of ten, so the end of a row (10, 20, 30…) is a
     station. On a turn of the child's whose two dice go past the next one (about four
     turns in ten on the 50 board), one question comes before「どこに とまる？」:
     「つぎの えきまで あと いくつ？」, with the rest of the row lit to be counted. The answer
     is a partner of ten (8 and 2), used where it is needed rather than asked as a sum;
     then the dots that get to the station go pale, and the rest are counted on from it.
     A miss of the square walks to the station first, the make-ten way of adding, which
     is not asked for as a calculation (bridging ten is hard for young children). On the
     20 and 30 boards a row is passed about once a game, so they have no stations; the
     hundred board passes one about nine times, so only every other one is asked. */
  const stationOn = () => !!game && !!game.station;
  const isStation = n => stationOn() && n % 10 === 0 && n > 0 && n < game.size;
  function crossing(){
    const g = game, p = g.players[g.turn], s = (Math.floor(p.pos / 10) + 1) * 10, need = s - p.pos;
    if (!(stationOn() && p.pos % 10 !== 0 && s < g.size && g.die > need)) return null;
    /* the hundred board passes a station about nine times a game: every other one is asked */
    return g.size === 100 && g.stationTick++ % 2 ? null : { s, need };
  }
  function askStation(c){
    const g = game, p = g.players[g.turn];
    g.phase = 'station'; g.stationQ = { s: c.s, need: c.need, misses: 0 };
    clearReach();
    range(p.pos + 1, c.s).forEach(n => light(n, 'maybe'));
    paintDice(); showButtons(); showTip();
    setStatus('🚉 ' + c.s + 'まで あと いくつ？');
    Sound.say('次の駅、' + numKana(c.s) + 'まで、あと、いくつ？光っているマスを、数えてもいいよ。', { delay: 80 });
  }
  const stationSay = () => '次の駅、' + numKana(game.stationQ.s) + 'まで、あと、いくつ？光っているマスを、数えてもいいよ。';
  function stationTapped(k){
    const g = game, q = g.stationQ;
    if (!g || g.phase !== 'station' || !q || UI.echo()) return;
    if (k !== q.need){
      q.misses++;
      Sound.sfx.wrong();
      const btn = $('[data-st="' + k + '"]', stationEl);
      if (btn){ btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong'); }
      if (q.misses < 2){
        setStatus('ひかっている マスを かぞえて みよう');
        return Sound.say('光っているマスを、数えてみよう。', { delay: 40 });
      }
    } else Sound.sfx.correct();
    const told = k !== q.need ? numKana(q.s) + 'までは、あと、' + numKana(q.need) + 'だよ。' : 'そうだね！' + numKana(q.s) + 'まで、' + numKana(q.need) + '。';
    g.stationUsed = q.need; g.phase = 'guess';
    clearReach();
    paintDice(); showButtons(); showTip();
    setStatus('🚉 ' + q.s + 'まで ' + q.need + '。のこりを かぞえて、とまる マスを タップ');
    Sound.say(told + '薄くなった点で、駅に着くよ。残りの点を数えて、止まるマスを、タップしてね。', { delay: 40 });
  }
  /** after the station, a miss (`missed`) or 「1つずつ すすむ」: walked to it, and the rest counted on from there */
  function stationFirst(missed){
    const g = game, q = g.stationQ;
    g.phase = 'move'; g.walking = true; g.walkTo = q.need;
    showButtons(); showTip();
    setStatus('🚉 ' + q.s + 'まで すすむよ　そこから のこりを かぞえよう');
    Sound.say((missed ? 'おしい！' : '') + 'まず、駅の、' + numKana(q.s) + 'まで、進むよ。そこから、残りを、数えよう。', { delay: 40 });
    laterSaid(autoStep, 1300);
  }
  function paintStation(){
    const g = game, on = !!g && !g.done && g.phase === 'station';
    stationEl.hidden = !on;
    if (!on) return void clear(stationEl);
    if (stationEl.firstChild) return;
    range(1, 9).forEach(k => stationEl.append(el('button.btn.sg-judge.sg-st-n', { type: 'button', dataset: { st: String(k) },
      onclick(){ stationTapped(k); } }, String(k))));
  }
  function stationToggle(){
    const on = opts.station !== false;
    return asSwitch(el('button.btn.sg-flag.sg-station-toggle' + (on ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(on), 'aria-label': '10の えき',
      onclick(){
        Sound.sfx.tap(); opts.station = !on; renderSetup();
        Sound.say(on ? '駅は、お休み。' : '十の駅だよ。', { delay: 60 });
      }
    }, el('span', { text: '🚉', 'aria-hidden': 'true' }), el('span', { text: '10の えき' }),
      el('span.sg-look-check', { text: on ? '✓' : '', 'aria-hidden': 'true' })));
  }

  /* ---------------- きまりの みち: a repeating pattern along the board ----------------
     On the race up 20 or 30 with two dice to choose from, every square but the goal
     has a fruit, in a pattern that repeats: 🍎🍊 (AB) first, then 🍎🍎🍊 or 🍎🍊🍊, then
     🍎🍊🍇 — the order of the lesson「きまり さがし」. The child's Pokémon likes one fruit,
     the one that comes once in each repeat. Only the squares near the pieces show their
     fruit; further on there is cloud over the fruit and never over the number (a board
     without its numbers taught nothing, Siegler 2009). When a die could reach a hidden
     one, the child is asked where it is first: tapping a cloud uncovers it, and a wrong
     one is shown with the pattern's repeats marked off. At the end the squares of that
     fruit are read out — 2, 4, 6… or 3, 6, 9… — the pattern turned into counting in
     twos or threes. Patterning at four predicts mathematics at eleven
     (Rittle-Johnson et al. 2017); taught alone to kindergartners it grew patterning
     but not arithmetic (Pasnak et al. 2019), so here it is joined to the numbers. */
  const FRUITS = [['🍎', 'りんご'], ['🍊', 'みかん'], ['🍇', 'ぶどう'], ['🍓', 'いちご'], ['🍌', 'バナナ']];
  const PAT_UNITS = [[['AB', 'B']], [['AAB', 'B'], ['ABB', 'A']], [['ABC', 'C']]];
  const RED_FRUIT = ['🍎', '🍓'];
  const PAT_NEAR = 3;                       // squares ahead of a piece whose fruit can be seen
  const patternOk = () => toGoal() && opts.size < 50 && opts.way !== 'home' && opts.rival !== 'crowd';
  const patternOn = () => patternOk() && !!opts.pattern && opts.dice === 'pick';
  function makePattern(){
    const lv = [0, 1, 2].includes(opts.patLv) ? opts.patLv : 0;
    const [unit, target] = pick(PAT_UNITS[lv]), letters = Array.from(new Set(unit.split('')));
    const fruits = {};
    /* never the two red ones together: 🍎 and 🍓 are hard to tell apart on a small square */
    let set = shuffle(FRUITS).slice(0, letters.length);
    for (let k = 0; k < 20 && set.filter(f => RED_FRUIT.includes(f[0])).length > 1; k++) set = shuffle(FRUITS).slice(0, letters.length);
    set.forEach((f, i) => { fruits[letters[i]] = f; });
    return { lv, unit, target, fruits, seen: {}, eaten: {}, right: 0, wrong: 0, asked: 0, q: null };
  }
  const fruitOf = n => { const t = game.pat; return n >= 1 && n < game.size ? t.fruits[t.unit[(n - 1) % t.unit.length]] : null; };
  const isTarget = n => !!game.pat && n >= 1 && n < game.size && game.pat.unit[(n - 1) % game.pat.unit.length] === game.pat.target;
  const wanted = () => game.pat.fruits[game.pat.target];
  /** the fruit of the squares near every piece (and, at the start, two whole repeats) */
  function revealNear(){
    const g = game, t = g.pat;
    if (!t) return;
    const fresh = [];
    const open = n => { if (n >= 1 && n < g.size && !t.seen[n]){ t.seen[n] = true; fresh.push(n); } };
    if (!Object.keys(t.seen).length) range(1, t.unit.length * 2).forEach(open);
    g.players.forEach(p => range(p.pos + 1, p.pos + PAT_NEAR).forEach(open));
    if (g.done) range(1, g.size - 1).forEach(open);
    fresh.forEach(redrawSquare);
  }
  function fruitMark(n){
    const g = game, t = g.pat;
    if (t.eaten[n] !== undefined) return el('span.sg-mark.sg-fruit.eaten', { text: '✨', 'aria-hidden': 'true' });
    if (!t.seen[n]) return el('span.sg-mark.sg-cloud', { text: '☁️', 'aria-hidden': 'true' });
    return el('span.sg-mark.sg-fruit' + (isTarget(n) ? '.want' : ''), { text: fruitOf(n)[0], 'aria-hidden': 'true' });
  }
  const fruitLabel = n => game.pat.eaten[n] !== undefined ? '　たべた' : game.pat.seen[n] ? '　' + fruitOf(n)[1] : '　くも';
  /** hidden squares of the liked fruit a die could reach now */
  function hiddenWanted(){
    const g = game, p = g.players[g.turn], t = g.pat;
    return range(p.pos + 1, Math.min(g.size - 1, p.pos + 6)).filter(n => !t.seen[n] && isTarget(n));
  }
  /** before choosing a die: where is the next one, under the cloud? */
  function askFruit(){
    const g = game, t = g.pat;
    g.phase = 'fruit'; t.q = { misses: 0 }; t.asked++;
    showButtons(); showTip(); markRepeats(false);
    const f = wanted();
    setStatus(f[0] + ' は どこかな？ くもの マスを タップ');
    Sound.say(f[1] + 'は、どこかな？雲のマスを、タップしてね。', { delay: 80 });
  }
  const fruitSay = () => wanted()[1] + 'は、どこかな？雲のマスを、タップしてね。';
  function fruitTapped(n){
    const g = game, t = g.pat;
    if (!t || g.phase !== 'fruit' || !t.q || t.q.done || UI.echo()) return;     // answered: the pause before choosing counts nothing
    if (t.seen[n] || n < 1 || n >= g.size){ nudge(n); Sound.sfx.wrong(); Sound.say('雲のかかったマスを、触ってね。', { delay: 40 }); return; }
    const f = wanted();
    t.seen[n] = true; redrawSquare(n);
    if (isTarget(n)){
      t.right++; t.q.done = true;
      Sound.sfx.correct();
      setStatus(n + 'は ' + f[0] + '！ あたり');
      Sound.say('あたり！' + numKana(n) + 'は、' + f[1] + '！', { delay: 0 });
      return laterSaid(toChoose, 1300);
    }
    t.wrong++; t.q.misses++;
    Sound.sfx.wrong(); nudge(n);
    markRepeats(true);
    if (t.q.misses < 2){
      setStatus(n + 'は ' + fruitOf(n)[0] + '　もようの ひとまとまりを みてね');
      return Sound.say(numKana(n) + 'は、' + fruitOf(n)[1] + 'だったね。模様の、ひとまとまりを、見てみてね。', { delay: 40 });
    }
    /* The second time the group of the pattern it is in lights up, and the third time
       the square itself — but it stays under its cloud, and the tap is the child's:
       the answer is found, never shown. */
    const at = hiddenWanted()[0];
    if (!at){ t.q.done = true; setStatus('もようを みてね'); return later(toChoose, 1800); }
    clearReach();
    if (t.q.misses === 2){
      const from = at - ((at - 1) % t.unit.length);
      range(from, from + t.unit.length - 1).forEach(k => { if (!t.seen[k]) light(k, 'maybe'); });
      setStatus('ひかった ところが ひとまとまり　' + f[0] + ' は どこ？');
      return Sound.say('光ったところが、模様の、ひとまとまりだよ。' + f[1] + 'は、どこかな？', { delay: 40 });
    }
    light(at, 'maybe');
    setStatus('ひかった くもを タップして みよう');
    Sound.say('光っている雲を、タップしてみよう。', { delay: 40 });
  }
  /** the pattern's repeats marked off on the squares that can be seen */
  function markRepeats(on){
    const g = game, t = g.pat;
    $$('.sg-sq.repeat', boardEl).forEach(x => x.classList.remove('repeat'));
    if (!on) return;
    range(1, g.size - 1).forEach(n => { if (t.seen[n] && (n - 1) % t.unit.length === 0){ const sq = cellOf(n); if (sq) sq.classList.add('repeat'); } });
  }
  function toChoose(){
    const g = game;
    if (!g || g.done || g.phase !== 'fruit') return;
    g.pat.q = null; g.phase = 'choose';
    markRepeats(false); clearReach();
    showButtons(); showTip();
    setStatus('どっちの サイコロで すすむ？ さわって みてね');
    sayIf(howTo('pick', 'どっちで進む？サイコロを触ると、止まるマスが光るよ。'), { delay: 80 });
  }
  /** stopping on the liked fruit: the Pokémon eats it */
  function ateFruit(){
    const g = game, p = g.players[g.turn], t = g.pat;
    if (!t || !isTarget(p.pos) || t.eaten[p.pos] !== undefined) return false;
    t.eaten[p.pos] = g.turn; p.fed = (p.fed || 0) + 1;
    t.seen[p.pos] = true; redrawSquare(p.pos);
    const piece = $('.sg-piece.on-board.p' + g.turn, boardEl);
    if (piece) Buddy.hop(piece);
    Sound.sfx.star(0);
    const f = wanted();
    setStatus(f[0] + ' もぐもぐ！');
    Sound.say(f[1] + '、もぐもぐ！おいしいね。', { delay: 60 });
    laterSaid(nextTurn, 1500);
    return true;
  }
  /** the end: the liked fruit's squares, read out as a count in twos or threes */
  function patternEnd(){
    const g = game, t = g.pat, f = wanted(), ns = range(1, g.size - 1).filter(isTarget), step = t.unit.length;
    return el('div.sg-end-pattern', null,
      el('div.sg-end-unit', { text: 'もよう: ' + t.unit.split('').map(c => t.fruits[c][0]).join('') + ' の くりかえし' }),
      el('div.sg-end-steps', null, el('b', { text: f[0] + ' の マス' }), ...ns.map(n => el('span.sg-end-step', { text: String(n) }))),
      el('div.sg-end-compare', { text: step + 'つずつ！ ' + g.players.map(p => p.label + ' ' + (p.fed || 0) + 'こ').join('　') }));
  }
  const patternEndSay = () => {
    const g = game, t = g.pat, f = wanted(), ns = range(1, g.size - 1).filter(isTarget);
    return f[1] + 'のマスは、' + ns.slice(0, 5).map(numKana).join('、') + '。' + tsuKana(t.unit.length) + 'ずつ、だね。';
  };
  /** a game with two found and at most one missed moves the next game's pattern on */
  function patternLevelUp(){
    const t = game.pat;
    if (t.lv >= 2 || t.right < 2 || t.wrong > 1) return false;
    opts.patLv = t.lv + 1; Store.setSugoroku(opts);
    return true;
  }

  /* ---------------- なぞの はこ: the dice of かわわたり, hidden in three boxes ----------------
     The same three dice — 🐢 1–3, 🐇 4–6, 🎲 1–6 — one in each box, and which is which
     is not to be seen. Every throw is kept under its box, the other player's too, and
     from those the child works out what is inside: a 5 cannot come out of 🐢, a 1 and
     a 5 from the same box can only be 🎲, and once two boxes are known so is the third.
     Asked「どれ？」, the answer is either the one die all of it allows (and the box opens)
     or「まだ わからない」: a 2 is 🐢 or 🎲, and saying 🐢 is the jump four- and
     five-year-olds make most (Fay & Klahr 1996). Three boxes, never two: with two,
     🐢 against 🐇 could never be told apart for certain. Once a box is open it is the
     usual die, lit squares and「ぜったい／かも」 and all. (sugoroku-ideas-2026-12-16.md) */
  const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  /** the ways the three dice could be in the boxes, by what has come out of each */
  function boxWays(){
    const g = game, ids = KINDS.map(k => k.id);
    return PERMS.map(p => p.map(i => ids[i]))
      .filter(w => w.every((id, b) => g.boxObs[b].every(f => kindOf(id).faces.includes(f))));
  }
  /** what box b could still hold, in the order the dice are always shown */
  const boxCands = b => { const ways = boxWays(); return KINDS.map(k => k.id).filter(id => ways.some(w => w[b] === id)); };
  const seenOf = b => Array.from(new Set(game.boxObs[b])).sort((x, y) => x - y);
  const kindsText = ids => ids.map(id => kindOf(id).icon).join('か ');
  const kindsSay = ids => ids.map(id => kindOf(id).say).join('か、');
  /** why box b cannot hold the die `id` */
  function whyNot(b, id){
    const k = kindOf(id), f = seenOf(b).find(x => !k.faces.includes(x));
    if (f) return { text: f + 'が でたから ' + k.icon + 'じゃ ない', say: numKana(f) + 'が出たから、' + k.say + 'じゃないね。' };
    const at = [0, 1, 2].find(j => j !== b && boxCands(j).length === 1 && boxCands(j)[0] === id);
    return at !== undefined ? { text: k.icon + 'は ' + BOXES[at].name + 'の はこ', say: k.say + 'は、' + BOXES[at].say + 'の箱だね。' }
      : { text: k.icon + 'は ほかの はこ', say: k.say + 'は、ほかの箱に入っているね。' };
  }
  /** why box b can only hold `id` */
  function whyYes(b, id){
    const others = KINDS.map(k => k.id).filter(x => x !== id).map(x => whyNot(b, x));
    return { text: others.map(o => o.text).join('、'), say: others.map(o => o.say).join('') };
  }
  /** what it could still be, and why it is not known yet */
  function whyMaybe(b, cands){
    const seen = seenOf(b);
    return { text: (seen.length ? seen.join('と ') + 'が でたから ' : '') + kindsText(cands) + '。まだ わからない',
      say: (seen.length ? seen.map(numKana).join('と、') + 'が出たから、' : '') + kindsSay(cands) + '。まだ、わからないね。' };
  }
  function beginBoxes(first, hello){
    const g = game, p = g.players[g.turn];
    hello = first ? 'なぞの箱だよ。三つの箱に、サイコロが一つずつ、隠れているよ。出た目を見て、中身を見抜こう。' : hello;
    paintKinds();
    if (p.auto){
      setStatus(p.label + 'の ばん');
      sayIf(hello + turnSay(p), { delay: 120 });
      return later(() => {
        const b = autoBox();
        g.box = b; g.kind = g.inBox[b];
        showMaybe(); showButtons();
        setStatus(p.label + '「' + BOXES[b].name + 'の はこに する！」');
        Sound.say(BOXES[b].say + 'の箱にする！', { delay: 40 });
        later(throwKind, 950);
      }, 650 + (first ? 2600 : 0));
    }
    if (g.boxAskIn > 0) g.boxAskIn--;
    const b = boxToAsk();
    if (b >= 0) return askBox(b, hello);
    boxPrompt(hello);
  }
  function boxPrompt(said){
    const g = game, p = g.players[g.turn];
    const again = p.fell >= 2 && p.fellAt === p.pos;
    setStatus(p.label + 'の ばん　' + (again ? 'ちがう はこも ためして みる？' : 'どの はこに する？'));
    Sound.say((said || '') + p.label + 'の番。' + (again ? 'ちがう箱も、試してみる？' : 'どの箱にする？'), { delay: 120 });
  }
  /** かずぴょん: an open box that keeps it dry if there is one, otherwise any */
  function autoBox(){
    const g = game;
    if (forcedKind){ const b = g.inBox.indexOf(forcedKind); forcedKind = ''; if (b >= 0) return b; }
    const open = [0, 1, 2].filter(b => g.boxOpen[b]);
    if (open.length && Math.random() < .6){
      const wet = Math.min(...open.map(b => wetFaces(g.inBox[b])));
      if (wet < 6) return pick(open.filter(b => wetFaces(g.inBox[b]) === wet));
    }
    return pick([0, 1, 2]);
  }
  function boxTapped(b){
    const g = game;
    if (!g || g.done || !g.boxes || g.phase !== 'kind' || g.players[g.turn].auto || ![0, 1, 2].includes(b)) return;
    Sound.sfx.tap();
    g.box = b; g.kind = g.inBox[b];
    showMaybe(); showButtons(); showTip();
    if (g.boxOpen[b]){
      const k = kindOf(g.kind);
      setStatus(k.icon + ' ひかっている マスの どこかに とまるよ　これに する？');
      return Sound.say(BOXES[b].say + 'の箱は、' + k.say + '。光っているマスの、どこかに止まるよ。', { delay: 40 });
    }
    setStatus(BOXES[b].name + 'の はこ　なにが でるかな？');
    Sound.say(BOXES[b].say + 'の箱。なにが出るかな？', { delay: 40 });
  }
  /** at the start of the child's turn: a box worked out but not named yet, and now and then one not yet known */
  function boxToAsk(){
    const g = game;
    const shut = [0, 1, 2].filter(b => !g.boxOpen[b] && (g.boxObs[b].length || boxCands(b).length === 1));
    const sure = shut.filter(b => boxCands(b).length === 1);
    if (sure.length) return sure[0];
    if (g.boxAsks >= BOX_ASKS || g.boxAskIn > 0) return -1;
    const open = shut.filter(b => g.boxObs[b].length).sort((x, y) => g.boxObs[y].length - g.boxObs[x].length);
    return open.length ? open[0] : -1;
  }
  const boxAsk = b => ({ text: BOXES[b].name + 'の はこの なかは どれかな？ でた めを みてね',
    say: BOXES[b].say + 'の箱の中は、どれかな？出た目を、見てね。' });
  function askBox(b, said){
    const g = game;
    g.phase = 'boxq'; g.boxQ = { b, misses: 0 }; g.box = -1; g.kind = '';
    clearReach(); showButtons(); showTip();
    setStatus(boxAsk(b).text);
    Sound.say((said || '') + boxAsk(b).say, { delay: 120 });
  }
  /** the answer: one of the dice, or 'unknown' */
  function boxAnswer(v){
    const g = game;
    if (!g || !g.boxes || g.phase !== 'boxq') return;
    const b = g.boxQ.b, cands = boxCands(b), sure = cands.length === 1;
    if (v === 'unknown'){
      if (!sure){
        g.boxAsks++; g.boxAskIn = 1;
        Sound.sfx.correct();
        const m = whyMaybe(b, cands);
        return closeBoxQ('そうだね！ ' + m.text, 'そうだね！' + m.say + 'もっと振って、確かめよう。');
      }
      return boxMiss(b, null, { text: 'もう わかるよ', say: 'もう、わかるよ。' });
    }
    if (!kindOf(v)) return;
    if (sure && cands[0] === v){
      g.boxOpen[b] = true;
      Sound.sfx.correct();
      const y = whyYes(b, v), k = kindOf(v);
      return closeBoxQ('あたり！ ' + BOXES[b].name + 'は ' + k.icon + '（' + y.text + '）',
        'あたり！' + BOXES[b].say + 'の箱は、' + k.say + '！' + y.say);
    }
    if (cands.includes(v)){
      /* not wrong, but not known: the one jump worth catching */
      g.boxAsks++; g.boxAskIn = 1;
      Sound.sfx.tap();
      const k = kindOf(v), m = whyMaybe(b, cands);
      return closeBoxQ(k.icon + 'かも。でも ' + m.text, k.say + 'かも、しれないね。でも、' + m.say + 'もっと振って、確かめよう。');
    }
    boxMiss(b, v, whyNot(b, v));
  }
  function boxMiss(b, v, why){
    if (UI.echo()) return;
    const g = game, cands = boxCands(b), q = g.boxQ;
    q.misses++;
    Sound.sfx.wrong();
    const btn = $('[data-boxa="' + (v || 'unknown') + '"]', boxqEl);
    if (btn){ btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong'); }
    if (q.misses < 2){
      setStatus(why.text + '　でた めを よく みてね');
      return Sound.say(why.say + '出た目を、よく見てね。', { delay: 40 });
    }
    /* the second time, the answer and how it was known */
    if (cands.length === 1){
      g.boxOpen[b] = true;
      const y = whyYes(b, cands[0]), k = kindOf(cands[0]);
      return closeBoxQ(BOXES[b].name + 'は ' + k.icon + '（' + y.text + '）', 'こたえは、' + k.say + '。' + y.say);
    }
    g.boxAsks++; g.boxAskIn = 1;
    const m = whyMaybe(b, cands);
    closeBoxQ('こたえは「まだ わからない」　' + m.text, 'こたえは、まだ、わからない。' + m.say);
  }
  function closeBoxQ(text, say){
    const g = game;
    g.phase = 'kind'; g.boxQ = null;
    showButtons(); showTip();
    setStatus(text);
    Sound.say(say, { delay: 40 });
    laterSaid(() => { if (game === g && g.phase === 'kind' && !g.kind && g.box < 0) boxPrompt(''); }, 2600);
  }
  const BOX_ANSWERS = () => KINDS.map(k => k.id).concat('unknown');
  function paintBoxes(live){
    const g = game;
    [0, 1, 2].forEach(b => {
      const open = g.boxOpen[b], k = kindOf(g.inBox[b]), seen = g.boxObs[b].slice().sort((x, y) => x - y);
      kindsEl.append(el('div.sg-boxcell', null, ...[
        el('button.sg-kind.sg-box.c' + b + (g.box === b ? '.chosen' : '') + (live ? '.pickable' : '') + (open ? '.open' : '')
          + (g.phase === 'boxq' && g.boxQ && g.boxQ.b === b ? '.asked' : ''), {
          type: 'button', dataset: { box: String(b) }, disabled: !live, 'aria-pressed': String(g.box === b),
          'aria-label': BOXES[b].name + 'の はこ' + (open ? '　' + k.label + ' サイコロ' : '') + (seen.length ? '　でた め ' + seen.join('・') : '　まだ ふって いない'),
          onclick(){ boxTapped(b); }
        }, el('span.sg-kind-name', { text: (open ? k.icon : CHEST) + ' ' + BOXES[b].name }),
          open ? el('span.sg-kind-faces', { 'aria-hidden': 'true' }, ...k.faces.map(miniDie))
            : el('span.sg-box-q', { text: '？', 'aria-hidden': 'true' }),
          el('span.sg-box-seen', { 'aria-hidden': 'true' }, ...(seen.length ? seen.slice(-12).map(miniDie) : [el('small', { text: 'でた め' })]))),
        live && !open ? el('button.btn.sg-box-guess', { type: 'button', dataset: { guess: String(b) },
          onclick(){ if (game && game.phase === 'kind' && !game.players[game.turn].auto){ Sound.sfx.tap(); askBox(b, ''); } } }, '🏷️ あてる') : null
      ].filter(Boolean)));
    });
  }
  function paintBoxQ(){
    const g = game, on = !!g && !!g.boxes && !g.done && g.phase === 'boxq';
    boxqEl.hidden = !on;
    if (!on){ delete boxqEl.dataset.b; return void clear(boxqEl); }
    if (boxqEl.firstChild && boxqEl.dataset.b === String(g.boxQ.b)) return;   // kept, so the one touched can shake
    clear(boxqEl); boxqEl.dataset.b = String(g.boxQ.b);
    BOX_ANSWERS().forEach(v => {
      const k = kindOf(v);
      boxqEl.append(el('button.btn.sg-judge.sg-box-answer', { type: 'button', dataset: { boxa: v }, onclick(){ boxAnswer(v); } },
        ...(k ? [el('span', { text: k.icon + ' ' + k.label }), el('span.sg-kind-faces', { 'aria-hidden': 'true' }, ...k.faces.map(miniDie))]
          : [el('span', { text: '❓ まだ わからない' })])));
    });
  }
  /** the end: every box opened, and what came out of it */
  function boxesEnd(){
    const g = game;
    return el('div.sg-end-boxes', null, ...[0, 1, 2].map(b => {
      const k = kindOf(g.inBox[b]);
      return el('div.sg-end-box.c' + b + (g.boxOpen[b] ? '.found' : ''), null,
        el('b', { text: BOXES[b].name + ' ＝ ' + k.icon + ' ' + k.label }),
        el('span.sg-box-seen', { 'aria-hidden': 'true' }, ...g.boxObs[b].slice().sort((x, y) => x - y).slice(-12).map(miniDie)),
        el('small', { text: g.boxOpen[b] ? '🔎 みぬいた！' : 'ひみつ だった' }));
    }));
  }

  /* ---------------- たからばこ: one car, one or two squares, whoever stops on the chest ---------------- */
  let forcedTake = 0;                       // test seam: かずぴょん's next move
  let chests = { games: 0, by: [0, 0], behind: 0 };      // since the setup was last shown
  const flagsNow = () => opts.flags && opts.flags[game.size] || [];
  const human = i => !game.players[i].auto;
  function placeCar(){
    const cell = cellOf(game.car);
    if (cell) $('.sg-here', cell).append(el('span.sg-piece.on-board.sg-car.now', { 'aria-label': 'くるま ' + (game.car || 'スタート') },
      el('span.sg-piece-emoji', { text: CAR })));
  }
  /** the chest, a flag the child left, and who has stopped here in this game */
  function chestMark(n){
    const g = game, stop = g.moves.find(m => m.from + m.n === n);
    const parts = [
      n === g.size ? el('span.sg-chest-art', { text: g.winner >= 0 ? OPENED : CHEST }) : null,
      flagsNow().includes(n) ? el('span.sg-chestflag', { text: FLAG }) : null,
      stop && n !== g.size ? el('span.sg-trail.p' + stop.who, null, g.players[stop.who].make()) : null
    ].filter(Boolean);
    return parts.length ? el('span.sg-mark.sg-chestmark', { 'aria-hidden': 'true' }, ...parts) : null;
  }
  function askOrder(){
    const g = game;
    g.phase = 'order';
    placePieces(); drawPlayers(); showButtons(); tipEl.hidden = true;
    setStatus('くるまを うごかすのは、だれが さき？');
    Sound.say((chests.games ? '' : '宝探しだよ。一つの車を、代わりばんこに、一マスか二マス進めるよ。宝箱に、ちょうど止めた人が、開けられるよ。')
      + 'だれが、先に動かす？', { delay: 120 });
  }
  function orderTapped(i){
    const g = game;
    if (!g || !g.treasure || g.phase !== 'order') return;
    Sound.sfx.tap();
    g.turn = i;
    beginTake();
  }
  function beginTake(back){
    const g = game, p = g.players[g.turn];
    g.phase = 'take'; g.tipText = null;
    placePieces(); drawPlayers(); clearReach(); showButtons(); showTip();
    if (p.auto){
      setStatus(p.label + 'の ばん');
      return later(() => {
        const rest = g.size - g.car;
        const k = forcedTake || (opts.lead >= SHARP && rest <= 2 ? rest : pick(rest > 1 ? [1, 2] : [1]));
        forcedTake = 0;
        take(Math.min(k, rest));
      }, 650);
    }
    [1, 2].forEach(k => { if (g.car + k <= g.size) light(g.car + k, 'reach'); });
    setStatus(p.label + 'の ばん　' + (back ? 'ここから もういちど！ ' : '') + (g.size - g.car > 1 ? '1マス？ 2マス？' : 'あと 1マス！'));
    /* what can be done is said once in the three chests; the lit squares and the buttons show it every time */
    const how = !chests.told && g.size - g.car > 1;
    if (how) chests.told = true;
    Sound.say(back ? 'ここから、もう一度考えよう。' : p.label + 'の番。' + (how ? '一マス？二マス？' : ''), { delay: 60 });
  }
  function takeTapped(k){
    const g = game;
    if (!g || !g.treasure || g.phase !== 'take' || g.players[g.turn].auto || g.car + k > g.size) return;
    Sound.sfx.tap();
    take(k);
  }
  function take(k){
    const g = game;
    if (g.phase !== 'take') return;
    g.phase = 'moving'; g.flagging = false;
    g.moves.push({ who: g.turn, from: g.car, n: k });
    const to = g.car + k;
    clearReach(); showButtons();
    const roll = () => {
      g.car++;
      placePieces();
      Sound.sfx.place();
      Sound.say(countUpKana(g.car), { delay: 0, rate: 1.08 });
      const car = $('.sg-piece.sg-car', boardEl);
      if (car) Buddy.hop(car);
      if (g.car < to) return later(roll, WALK_MS + 100);
      later(() => {
        redrawSquare(to); placePieces();
        if (to === g.size) return opened();
        g.turn = 1 - g.turn;
        beginTake();
      }, 550);
    };
    later(roll, 200);
  }
  function opened(){
    const g = game, w = g.turn, p = g.players[w];
    g.phase = 'after'; g.winner = w;
    redrawSquare(g.size); placePieces();
    if (!g.counted){                        // a game taken back and won again is still one game
      g.counted = true;
      chests.games++; chests.by[w]++;
      chests.behind = w === 0 ? 0 : chests.behind + 1;
      if (g.players[1].auto){
        opts.lead = Math.max(0, Math.min(SHARP + 1, opts.lead + (w === 0 ? 1 : -1)));
        Store.setSugoroku(opts);
      }
    }
    showButtons(); showTip();
    if (p.auto){
      Sound.sfx.star(0);
      setStatus(p.label + 'が たからばこを あけたよ　' + (canUndo() ? 'さっきに もどして ためして みる？' : ''));
      const how = canUndo() && !chests.toldBack;
      if (how) chests.toldBack = true;
      Sound.say(p.label + 'が、宝箱を開けたよ。' + (how ? 'さっきに戻して、ちがうほうも、試してみる？' : ''), { delay: 60 });
      return;
    }
    Sound.sfx.finish();
    UI.confetti(24);
    setStatus('ちょうど ' + g.size + '！ ' + p.label + 'が たからばこを あけたよ！');
    Sound.say('ちょうど、' + numKana(g.size) + '！' + p.label + 'が、宝箱を開けたよ！', { delay: 60 });
  }
  /** back to the last time a person chose: かずぴょん's answer is taken back with it */
  const lastChoice = () => { const m = game.moves; for (let i = m.length - 1; i >= 0; i--) if (human(m[i].who)) return i; return -1; };
  const canUndo = () => lastChoice() >= 0;
  function undoTapped(){
    const g = game;
    if (!g || !g.treasure || !(g.phase === 'after' || (g.phase === 'take' && human(g.turn))) || !canUndo()) return;
    Sound.sfx.tap();
    const at = lastChoice(), m = g.moves[at], gone = g.moves.splice(at).map(x => x.from + x.n);
    g.car = m.from; g.turn = m.who; g.winner = -1; g.flagging = false;
    gone.forEach(redrawSquare);
    beginTake(true);
  }
  function flagTapped(){
    const g = game;
    if (!g || !g.treasure || !(g.phase === 'after' || (g.phase === 'take' && human(g.turn)))) return;
    Sound.sfx.tap();
    g.flagging = !g.flagging;
    showButtons();
    if (!g.flagging) return setStatus(g.phase === 'take' ? g.players[g.turn].label + 'の ばん　' + (g.size - g.car > 1 ? '1マス？ 2マス？' : 'あと 1マス！') : 'また たからさがしを する？');
    setStatus('だいじだと おもう マスに はたを たてよう');
    Sound.say('大事だと思うマスを触って、旗を立てよう。', { delay: 40 });
  }
  function chestTapped(n){
    const g = game;
    if (g.flagging && n < g.size){
      const now = flagsNow();
      opts.flags = Object.assign({}, opts.flags, { [g.size]: now.includes(n) ? now.filter(x => x !== n) : now.concat(n) });
      Store.setSugoroku(opts);
      Sound.sfx.place();
      redrawSquare(n);
      return;
    }
    if (g.phase !== 'take' || !human(g.turn)) return;
    if (n === g.car + 1 || n === g.car + 2) return takeTapped(n - g.car);
    if (UI.echo()) return;
    Sound.sfx.wrong(); nudge(n);
    Sound.say('進めるのは、一マスか、二マスだよ。', { delay: 40 });
  }
  function againTapped(){
    if (!game || !game.treasure || game.phase !== 'after') return;
    Sound.sfx.tap();
    if (chestsDone()) return play();      // the next three chests are another game
    start();
  }
  /** three chests have been opened, which is one game (as in end()) */
  function chestsDone(){ return chests.games > 0 && chests.games % 3 === 0; }
  function overTapped(){
    if (!game || !game.treasure || game.phase !== 'after') return;
    Sound.sfx.tap();
    end();
  }
  function paintChest(){
    const g = game, mine = !!g && !!g.treasure && !g.done && (g.phase === 'order' || g.phase === 'after' || (g.phase === 'take' && human(g.turn)));
    chestEl.hidden = !mine;
    clear(chestEl);
    if (!mine) return;
    const btn = (id, text, go, cls) => el('button.btn.sg-judge' + (cls || ''), { type: 'button', dataset: { chest: id }, onclick: go }, text);
    if (g.phase === 'order')
      return void g.players.forEach((p, i) => chestEl.append(btn('order' + i, p.label + 'が さき', () => orderTapped(i))));
    if (g.phase === 'take')
      [1, 2].forEach(k => { if (g.car + k <= g.size) chestEl.append(btn('take' + k, k + 'マス', () => takeTapped(k), '.btn-accent')); });
    else if (!chestsDone() || Store.sugorokuLeft()) chestEl.append(btn('again', '🔄 もういちど', againTapped, '.btn-accent'));
    if (canUndo()) chestEl.append(btn('undo', '↩️ さっきに もどす', undoTapped));
    const flag = btn('flag', FLAG + ' はた', flagTapped, g.flagging ? '.chosen' : '');
    flag.setAttribute('aria-pressed', String(g.flagging));
    chestEl.append(flag);
    if (g.phase === 'after') chestEl.append(btn('over', 'おしまい', overTapped));
  }
  function chestSummary(){
    return el('div.sg-end-parades', null, el('div.sg-end-chests', { text: OPENED.repeat(Math.min(10, chests.games)), 'aria-hidden': 'true' }),
      el('div.sg-end-compare', { text: 'たからばこを ' + chests.games + 'こ あけたね' }));
  }
  function chestSpeech(){
    const g = game, p = g.players[g.turn];
    if (g.phase === 'order') return 'だれが先に、車を動かすか、選んでね。';
    if (g.phase === 'after') return 'もう一度遊ぶか、さっきに戻して、ちがうほうを試すか、選んでね。';
    return p.label + 'の番。' + (p.auto ? '' : '一マスか二マス、進めるよ。' + numKana(g.size) + 'の宝箱に、ちょうど止めた人が、開けられるよ。');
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

  /** where the choice being looked at would stop (コマ2つ lights two squares, and has its cards) */
  const landing = () => game.chosen === -1 || game.twin ? -1 : landOf(choiceValue(game.chosen));

  function squareTapped(n){
    if (!game || game.done) return;
    const p = game.players[game.turn];
    if (game.treasure) return chestTapped(n);
    if (game.phase === 'fix') return fixTapped(n);
    if (game.phase === 'point') return pointTapped(n);
    if (game.phase === 'predict') return predictTapped(n);
    if (game.phase === 'advise' && game.hide) return reachTapped(n);
    if (p.auto) return;
    if (game.phase === 'guess') return guessTapped(n);
    if (game.phase === 'fruit') return fruitTapped(n);
    if (game.hide && game.phase === 'choose') return reachTapped(n);
    /* the square lit as where the choice stops: touching it goes there */
    if (game.phase === 'choose'){ if (n === landing() && again(game.chosen)) humanGo(); return; }
    if (game.phase === 'grass') return grassTapped(n);
    /* nothing left to walk: the piece has stopped and its square is about to act, so a
       tap in that pause (a child counting on in rhythm taps once more) does nothing */
    if (game.phase !== 'move' || game.walking || game.left <= 0) return;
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
        Sound.say(game.dir > 0 ? '今いるマスの、となりから進むよ。光っているマスだよ。' : game.chase ? '数を、一つずつ戻るよ。光っているマスだよ。' : '一つ、戻るよ。光っているマスだよ。', { delay: 60 });
      }
      return;
    }
    step();
  }

  /** the squares still to walk in this move, in order, from where the piece is now
     (bouncing off home as step() does) */
  function pathLeft(){
    const g = game, p = g.players[g.turn], out = [];
    if (g.chase) return chasePath(p.pos, g.dir, g.left);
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
    const g = game;
    if (!g || g.done || g.left <= 0) return;     // the move is over: never one square more
    const p = g.players[g.turn];
    p.pos = Math.max(0, Math.min(g.size, p.pos + g.dir));
    g.left--; g.used++;
    Sound.sfx.place();
    /* on the hundred board each ten is said as tens: 「さんじゅう。じゅうが、みっつ」 */
    const tens = g.slow && g.size === 100 && p.pos > 0 && p.pos % 10 === 0;
    /* 「じゅういち」takes twice as long to say as a walked square lasts, and only its
       「じゅ」was heard. Past ten a walk waits for the word — and かずぴょん's long ones
       on the big boards say the tens and where it stops, so nobody waits ten seconds. */
    const word = g.slow ? !(p.auto && !g.extra && p.pos > 10 && g.used + g.left > 6 && g.left > 0 && !tens)
      : p.pos <= 10 || g.left === 0;          // going by itself: past ten, where it stops
    if (word) Sound.say((g.dir > 0 ? countUpKana : numKana)(p.pos) + (tens ? '。じゅうが、' + tsuKana(p.pos / 10) : ''), { delay: 0, rate: 1.08 });
    placePieces();
    const piece = $('.sg-piece.on-board.p' + g.turn, boardEl);
    if (piece) Buddy.hop(piece);
    if (tens && p.pos < 100){ const t = $('.sg-tens[data-row="' + (p.pos / 10) + '"]', boardEl); if (t) Buddy.hop(t); }
    paintDice();
    if (g.guessAt != null && !g.extra) putCount(p.pos, g.used);               // そうだん: each square keeps its count
    if (g.chase && p.pos === (g.dir > 0 ? g.size : 1)) g.left = 0;        // the end of the board
    if (hasGoal() && p.pos >= g.size){ g.left = 0; g.walking = false; g.walkTo = 0; clearPath();
      return laterSaid(() => settleGuess(g.twin && pieceAt(p, 1 - p.piece) < g.size ? pieceHome : arrived), pace(450, 300)); }
    if (g.home && p.pos === 0){
      if (g.left <= 0 || p.bounces >= HOME_BOUNCES){ g.left = 0; g.walking = false; g.walkTo = 0; clearNext(); clearPath(); return laterSaid(() => settleGuess(arrived), 450); }
      /* too many: home is reached exactly, so the piece bounces back off it */
      p.bounces++;
      g.dir = 1;
      setStatus('おうちを とおりすぎちゃう！ ' + (g.slow ? 'はねかえって あと ' + g.left : 'はねかえるよ'));
      Sound.say(g.slow ? 'おっと、ぴったりじゃないね。はね返って、あと、' + masuKana(g.left) + '。' : 'おっと、はね返るよ。', { delay: 300 });
      /* a walk to home itself stops there; the bounce is tapped on as before */
      if (g.walking && g.walkTo && g.used >= g.walkTo){ g.walking = false; g.walkTo = 0; clearPath(); showNext(); return; }
      if (p.auto || g.walking) laterSaid(autoStep, pace(AUTO_STEP_MS + 900, 600)); else showNext();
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
      if (p.auto || g.walking) (word && p.pos > 10 ? laterSaid : later)(autoStep, p.auto && brisk() ? WALK_BRISK_MS : WALK_MS); else showNext();
      return;
    }
    g.walking = false; g.walkTo = 0;
    clearNext(); clearPath();
    laterSaid(() => settleGuess(landed), pace(420, 280));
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
      g.hits[mark]++;
      g.extra = { dir: markDir(mark), n: fwd ? JUMP : BACK };
      g.dir = g.extra.dir; g.left = g.extra.n; g.used = 0;
      drawExtra();
      const arrow = arrowOf(g.extra.dir);
      if (!g.slow){
        setStatus(g.ny ? (fwd ? NY.jump + ' たこあげ！ 2つ すすむよ' : NY.back + ' こまが くるっ！ 1つ もどるよ')
          : g.home ? (fwd ? arrow + ' ちかみち！ 2つ すすむよ' : arrow + ' わすれもの！ 1つ もどるよ')
          : fwd ? '⏩ ジャンプ！ 2つ すすむよ' : '⏪ 1つ もどるよ');
        Sound.say(g.ny ? (fwd ? '凧揚げ！' : 'こまが、くるっと回ったよ。') : g.home ? (fwd ? 'ちかみち！' : 'わすれもの！')
          : fwd ? 'ジャンプ！' : '一つ戻るよ。', { delay: 60 });
        return selfWalk(400, true);
      }
      const say = g.ny ? (fwd ? '凧揚げ！凧が飛んだよ。あと二つ、' + (g.home ? '帰ろう。' : '進もう。')
          : 'こまが、くるっと回ったよ。' + (g.home ? '一つ、離れるよ。' : '一つ戻ろう。'))
        : g.home ? (fwd ? 'ちかみち！あと二つ、帰ろう。' : 'わすれもの！一つ、取りに行こう。')
        : fwd ? 'ジャンプのマス！あと二つ、進もう。' : 'おっと、一つ戻るよ。';
      setStatus(g.ny ? (fwd ? NY.jump + ' たこあげ！ あと 2つ ' + (g.home ? 'かえろう' : 'すすもう')
          : NY.back + ' こまが くるっ！ 1つ ' + (g.home ? 'はなれるよ' : 'もどろう'))
        : g.home ? (fwd ? arrow + ' ちかみち！ あと 2つ' : arrow + ' わすれもの！ 1つ とりに いこう')
        : fwd ? '⏩ あと 2つ すすもう' : '⏪ 1つ もどろう');
      Sound.say(say, { delay: 60 });
      if (p.auto) laterSaid(autoStep, 1500); else showNext();
      return;
    }
    if (mark === 'slide' || mark === 'ladder') return tenMove(mark === 'slide' ? TEN : -TEN);
    if (g.collect) return gather();
    if (g.hide) return searched();
    if (g.river && g.water.includes(p.pos)) return splash();
    if (g.pat && !g.extra && ateFruit()) return;
    const poke = g.pokes[p.pos];
    if (poke && joins()) return follow(p.pos);
    if (g.chase){
      const off = gapOf(p), past = (g.runner - p.pos) * g.dir < 0;
      setStatus(past ? off + 'マス とおりすぎた！ つぎは ぎゃくむきだね' : g.slow ? 'あと ' + off + 'で おいつく！' : p.label + 'は ' + p.pos);
      if (!g.slow) return later(nextTurn, 500);
      if (p.auto) Sound.say(past ? 'おっと！' : 'あと、' + numKana(off) + '。', { delay: 60 });
      else Sound.say(past ? 'おっと、' + masuKana(off) + '、通り過ぎたね。' : 'あと、' + masuKana(off) + 'で、追いつくよ。', { delay: 60 });
      return laterSaid(nextTurn, p.auto ? 1000 : 1900);
    }
    /* on the child's own board, a ⏩ set two before a Pokémon was set there to reach it */
    if ((mark === 'poke' && !g.extra) || (g.made && g.extra && poke)){
      g.metAt[p.pos] = (g.metAt[p.pos] || []).concat(g.turn);
      const sq = cellOf(p.pos), img = sq && $('.sg-poke', sq);
      if (img) Buddy.hop(img);
      Sound.sfx.star(0);
      if (poke) Sound.say(poke.name + 'に、会えたね！', { delay: 60 });
      return laterSaid(nextTurn, pace(1500, 500));
    }
    nextTurn();
  }

  /** a slide goes down one row, a ladder up one: the same column, ten more or less */
  function tenMove(by){
    const g = game, p = g.players[g.turn], from = p.pos;
    const to = Math.max(1, Math.min(g.size, from + by));
    setStatus((by > 0 ? '⬇️ すべりだい！ ' : '⬆️ はしご！ ') + from + ' → ' + to);
    Sound.say(g.slow ? (by > 0 ? 'すべり台！十、進むよ。' : 'はしごで、十、戻るよ。') : by > 0 ? 'すべり台！' : 'はしご！', { delay: 40 });
    const fromSq = cellOf(from);
    if (fromSq){ fromSq.classList.remove('tenfrom'); void fromSq.offsetWidth; fromSq.classList.add('tenfrom'); }
    laterSaid(() => {
      p.pos = to;
      placePieces();
      const piece = $('.sg-piece.on-board.p' + g.turn, boardEl);
      if (piece) Buddy.hop(piece);
      Sound.sfx.place();
      Sound.say((g.slow ? numKana(from) + '、' : '') + numKana(to) + '！', { delay: 0 });
      g.tenDone = true;
      laterSaid(landed, pace(900, 350));
    }, pace(900, 450));
  }

  /** stopping exactly on a Pokémon: it follows that player from now on (`who`: in
      かくれんぼ, whoever worked out where it was) */
  function follow(n, who){
    const g = game, i = who === undefined ? g.turn : who, p = g.players[i], poke = g.pokes[n];
    g.pokes[n] = null;
    g.metAt[n] = (g.metAt[n] || []).concat(i);
    if (g.chase || g.hide) g.caught++;
    if (g.chase) g.runner = 0;
    p.parade.push(poke);
    redrawSquare(n);
    drawPlayers(); drawChase();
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
    if (g.chase){
      UI.confetti(12);
      setStatus(p.label + 'が ' + name + 'を つかまえた！');
      Sound.say(name + 'を、つかまえた！' + hikiKana(g.caught) + 'めだよ。', { delay: 60 });
      return laterSaid(nextTurn, pace(2600, 900));
    }
    if (g.hide){
      UI.confetti(12);
      setStatus(p.label + 'が ' + name + 'を みつけた！');
      Sound.say(name + 'を、見つけた！' + hikiKana(g.caught) + 'めだよ。', { delay: 60 });
      return laterSaid(nextTurn, pace(2400, 900));
    }
    setStatus((poke.name || 'なかま') + 'が ついてきた！');
    Sound.say(i === 0 ? name + 'が、仲間になったよ！' : name + 'が、' + p.label + 'に、ついていったよ。', { delay: 60 });
    laterSaid(nextTurn, pace(1600, 500));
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
    /* みんなで: everybody gets a place, かずぴょん too */
    if (!others.length || (!g.crowd && i === 0 && others.every(k => g.players[k].auto))) return later(() => end(), 900);
    const waiting = p.auto && g.slow;
    Sound.say(g.home ? p.label + '、おうちに着いた！' + (waiting ? 'おうちで待ってるよ。がんばれ！' : '')
      : p.label + '、ゴール！' + (waiting ? 'ゴールで待ってるよ。がんばれ！' : ''), { delay: 80 });
    setStatus(p.label + (g.home ? ' おうちに ついた！' : ' ゴール！'));
    laterSaid(nextTurn, pace(1700, 500));
  }

  function nextTurn(){
    if (!game || game.done) return;
    game.extra = null;
    if (game.twin && game.twinQueue.length) return runShare();
    if (game.crowd && game.turn === 0 && !game.finish.includes(0)){
      const now = placeOf(0);
      if (String(now) !== game.ranked){ game.ranked = String(now); game.rankSay = 'いま、' + banmeKana(now) + '！'; }
    }
    if (game.chase) return nextChaser();
    if (game.hide) return nextSeeker();
    game.dir = baseDir();
    const n = game.players.length;
    for (let k = 1; k <= n; k++){
      const t = (game.turn + k) % n;
      if (!game.finish.includes(t)){ game.turn = t; return beginTurn(false); }
    }
    end();
  }

  /** おにごっこ: the other catcher; after both, the Pokémon runs and a new round starts */
  function nextChaser(){
    const g = game;
    if (g.caught >= CHASE_NEED || (g.turn === 1 && g.round >= CHASE_ROUNDS)) return end();
    const came = !g.runner;
    if (came){ nextRunner(); redrawSquare(g.runner); g.fresh = true; }
    if (g.turn === 0){ g.turn = 1; return beginTurn(false); }
    const next = () => { g.round++; g.turn = 0; beginTurn(false); };
    /* one that has only just come out stays where it is, to be looked at */
    if (came) next(); else flee(next);
  }

  /** who brought how many: the counting, and then the comparing */
  function paradeSummary(){
    const g = game;
    if (!joins() || !g.players.some(p => p.parade.length)) return null;
    const rows = g.players.map(p => el('div.sg-end-parade', null,
      el('span.sg-piece', null, p.make()),
      el('span.sg-parade.big', null, ...(p.parade.length ? p.parade.map(x => pokeArt(x, 'sg-follower')) : [el('span.none', { text: '—' })])),
      el('b', { text: hikiText(p.parade.length) })));
    if (g.players.length > 2){
      const most = Math.max(...g.players.map(p => p.parade.length));
      const tops = g.players.filter(p => p.parade.length === most);
      return el('div.sg-end-parades', null, ...rows, el('div.sg-end-compare', { text: tops.length === g.players.length ? 'みんな おなじ かずだね'
        : tops.map(p => p.label).join('と ') + 'が いちばん おおい（' + hikiText(most) + '）' }));
    }
    const [a, b] = g.players.map(p => p.parade.length);
    const diff = Math.abs(a - b);
    if (g.chase || g.hide) return el('div.sg-end-parades', null, ...rows, el('div.sg-end-compare', { text: 'あわせて ' + hikiText(a + b) }));
    const line = a === b ? 'おなじ かずだね' : (a > b ? g.players[0].label : g.players[1].label) + 'が ' + hikiText(diff) + ' おおい';
    return el('div.sg-end-parades', null, ...rows, el('div.sg-end-compare', { text: line }));
  }

  /** what each picked up, as tens and loose ones, and then the comparing */
  function nutSummary(){
    const g = game, [a, b] = g.players.map(nutsOf), diff = Math.abs(a - b);
    return el('div.sg-end-parades', null,
      ...g.players.map(p => el('div.sg-end-parade.nuts', null, ...basketOf(p, 0), el('b', { text: totalLine(p) }))),
      el('div.sg-end-compare', { text: a === b ? 'おなじ かずだね' : (a > b ? g.players[0].label : g.players[1].label) + 'が ' + diff + 'こ おおい' }));
  }

  function end(){
    if (!game || game.done) return;
    game.done = true; game.phase = 'done';
    clearNext(); clearPath(); placePieces(); drawPlayers();
    showButtons(); tipEl.hidden = true;
    if (game.mode === 'card') paintCards();
    clearGap(); clearReach();
    setStatus(game.chase || game.hide || game.treasure ? 'おしまい！' : game.home ? 'おうちに ついた！' : 'ゴール！');
    /* the two-dice games end on who came along, which needs the room the board had */
    drawBaskets();
    if (joins() || tallyCount()) playEl.hidden = true;
    /* a chest takes a minute, so three of them are one game */
    const whole = !game.treasure || chests.games >= 3;
    const berry = whole && Store.earnBerry();
    const child = game.players[0];
    const bond = whole && child.buddy ? Buddy.addBond(child.buddy, BUDDY_BOND) : null;
    const grewFollower = game.follow.filter(f => f.grew).pop();
    game.rewarded = { berry, bond: !!bond, followers: game.follow.length };
    const patUp = !!game.pat && patternLevelUp();
    if (game.pat) revealNear();
    clear(endEl); endEl.hidden = false; endEl.scrollTop = 0;
    const first = game.players[game.finish[0]], caught = game.caught;
    const chaseTitle = caught >= CHASE_NEED ? 'ぜんぶ つかまえた！' : caught ? hikiText(caught) + ' つかまえた！' : 'おにごっこ おしまい！';
    const hideTitle = caught >= HIDE_NEED ? 'ぜんぶ みつけた！' : caught ? hikiText(caught) + ' みつけた！' : 'かくれんぼ おしまい！';
    const hello = game.ny ? nyGreeting() : null;
    // a plain DOM append writes a skipped null out as the word "null"
    endEl.append(...[
      el('div.sg-end-title', { text: game.chase ? chaseTitle : game.hide ? hideTitle : game.treasure ? CHEST + ' たからさがし おしまい！' : game.home ? '🏠 おうちに ついた！' : 'ゴール！' }),
      game.size === 100 ? el('div.sg-end-news.tens', { text: '🔟 10が 10こで 100！' }) : null,
      hello ? el('div.sg-end-ny', { text: NY.goal + ' ' + hello.text + ' ' + NY.start }) : null,
      game.crowd ? podium()
        : !first || game.collect || game.river ? null : el('div.sg-end-first', null, el('span.sg-piece', null, first.make()),
        el('span', { text: first.label + 'が いちばん' })),
      game.chase && !caught ? el('div.sg-end-news', { text: 'ポケモンは にげるのが じょうずだったね' }) : null,
      game.hide && !caught ? el('div.sg-end-news', { text: 'なかまは かくれるのが じょうずだったね' }) : null,
      game.pat ? patternEnd() : game.treasure ? chestSummary() : game.collect ? nutSummary() : paradeSummary(),
      game.pat && patUp ? el('div.sg-end-news', { text: '🍎 つぎは もっと むずかしい もようだよ' }) : null,
      game.made ? madeTalk() : null,
      game.boxes ? boxesEnd() : null,
      tallyCount() ? tallyEnd() : null,
      berry ? el('div.sg-end-news', { text: '🍓 きのみを 1こ もらったよ' }) : null,
      bond && bond.grew ? el('div.sg-end-news', { text: grewText(child.label, bond.hearts) }) : null,
      grewFollower ? el('div.sg-end-news', { text: grewText(grewFollower.name, grewFollower.hearts) }) : null,
      el('div.sg-end-actions', null,
        Store.sugorokuLeft() ? el('button.btn.btn-accent.sg-again-btn', { type: 'button', onclick(){ Sound.sfx.tap(); play(); } }, '🔄 もういちど（' + leftText() + '）')
          : el('button.btn.btn-accent.sg-lesson-btn', { type: 'button', onclick(){ lessonGo(); } },
            el('span', { text: lessonText() }), el('small', { text: 'レッスンを すると もう 1かい' })),
        game.made ? el('button.btn.sg-mend-btn', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); game = null; openEditor(); } }, '✏️ なおす') : null,
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); game = null; renderSetup(); } }, '⚙️ えらびなおす'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); game = null; returnHome(); } }, '🏠 ホーム'))
    ].filter(Boolean));
    const tallyAsk = tallyCount() ? 'いちばん、たくさん出た目は、どれ？触ってね。' : '';
    if (game.chase){
      const [a, b] = game.players.map(p => p.parade.length);
      Sound.say((caught ? (a && b ? hikiKana(a) + 'と、' + hikiKana(b) + '。合わせて、' : '') + hikiKana(caught) + '、つかまえたね！'
        : 'おにごっこ、おしまい。ポケモンは、逃げるのが上手だったね。')
        + (hello ? hello.say : '') + '楽しかったね。' + (berry ? '木の実を、一つもらったよ。' : '') + tallyAsk, { delay: 300 });
      UI.confetti(36);
      return;
    }
    if (game.hide){
      Sound.say((caught ? hikiKana(caught) + '、見つけたね！' : 'かくれんぼ、おしまい。仲間は、隠れるのが上手だったね。')
        + (hello ? hello.say : '') + '楽しかったね。' + (berry ? '木の実を、一つもらったよ。' : '') + tallyAsk, { delay: 300 });
      UI.confetti(36);
      return;
    }
    if (game.treasure){
      Sound.say('宝探し、おしまい！宝箱を、' + tsuKana(chests.games) + '、開けたね。' + (hello ? hello.say : '') + '楽しかったね。'
        + (berry ? '木の実を、一つもらったよ。' : '') + tallyAsk, { delay: 300 });
      chests = { games: 0, by: [0, 0], behind: 0 };
      UI.confetti(36);
      return;
    }
    if (game.collect){
      Sound.say('ゴール！' + child.label + 'のくりは、' + totalKana(child) + game.players[1].label + 'は、' + totalKana(game.players[1])
        + (hello ? '初日の出だよ。' + hello.say : '') + '楽しかったね。' + (berry ? '木の実を、一つもらったよ。' : '') + tallyAsk, { delay: 300 });
      UI.confetti(36);
      return;
    }
    const brought = (joins() && child.parade.length
      ? hikiKana(child.parade.length) + (game.home ? '、一緒に帰ってきたね。' : '、連れてきたね。') : '')
      + (game.made ? madeLines().map(l => l.say).join('') : '');
    const places = game.crowd ? ranking().map(x => banmeKana(x.place) + 'は、' + game.players[x.i].label + '。').join('') : '';
    const fruitLine = game.pat ? patternEndSay() + (patUp ? '次は、もっと難しい模様だよ。' : '') : '';
    const inside = game.boxes ? '箱の中は、' + [0, 1, 2].map(b => BOXES[b].say + 'が、' + kindOf(game.inBox[b]).say).join('、') + '。' : '';
    Sound.say((game.home ? 'おうちに着いたね！' : 'ゴール！') + places + inside + fruitLine + (game.size === 100 ? '十が、十こで、百！' : '')
      + (hello ? '初日の出だよ。' + hello.say : '') + '楽しかったね。' + brought + (berry ? '木の実を、一つもらったよ。' : '') + tallyAsk, { delay: 300 });
    UI.confetti(36);
  }
  const grewText = (name, hearts) => Buddy.grewLine(name, hearts)[0];

  return { newDay,
    homeCard, open, build,
    get state(){ return game ? JSON.parse(JSON.stringify({ size: game.size, mode: game.mode, home: !!game.home, ny: !!game.ny,
      chase: !!game.chase, runner: game.runner, caught: game.caught, round: game.round, asking: game.asking, askedNow: game.askedNow, guessAt: game.guessAt, advice: game.advice || null,
      hidden: game.hidden, grass: Object.keys(game.grass).filter(n => game.grass[n]).map(Number), clues: game.clues, aim: game.aim,
      water: game.water, kind: game.kind, asked: game.asked,
      station: !!game.station, stationQ: game.stationQ ? [game.stationQ.s, game.stationQ.need] : null, stationUsed: game.stationUsed,
      pat: game.pat ? { unit: game.pat.unit, target: game.pat.target, lv: game.pat.lv, right: game.pat.right, wrong: game.pat.wrong,
        seen: Object.keys(game.pat.seen).map(Number), eaten: Object.keys(game.pat.eaten).map(Number), fed: game.players.map(p => p.fed || 0) } : null,
      boxes: game.boxes ? { inBox: game.inBox, obs: game.boxObs, open: game.boxOpen, box: game.box, q: game.boxQ ? game.boxQ.b : -1,
        cands: [0, 1, 2].map(boxCands), asks: game.boxAsks } : null,
      car: game.car, moves: game.moves, flagging: game.flagging, winner: game.winner, chests,
      nuts: game.nuts, pending: game.pending, watching: game.watching, watch: game.watch,
      turn: game.turn, phase: game.phase, paged: !!game.paged, top: game.top,
      die: game.die, dice: game.dice, chosen: game.chosen, left: game.left, done: game.done, finish: game.finish, rewarded: game.rewarded,
      pokes: Object.keys(game.pokes).filter(n => game.pokes[n]).map(Number),
      crowd: !!game.crowd, ranking: game.crowd ? ranking().map(x => x.place + ':' + x.i) : null,
      tally: game.tally ? game.tally.slice() : null, tallyQ: game.tallyQ ? game.tallyQ.step : null,
      twin: !!game.twin, twinOpts: game.twin ? game.twinOpts.map(o => o.id) : null,
      players: game.players.map(p => ({ id: p.id, pos: p.pos, pos2: p.pos2, piece: p.piece, auto: p.auto, label: p.label, bounces: p.bounces, bags: p.bags, loose: p.loose,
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
      /** おにごっこ: both dice together; put the Pokémon on a square; where it runs next (0: it cannot) */
      both: bothTapped, diff: diffTapped, twin: twinTapped,
      /** ふたごの コマ: put piece k of player i on a square */
      twinAt(i, k, pos){ if (!game || !game.twin) return; const p = game.players[i]; if (p.piece === k) p.pos = pos; else p.pos2 = pos; placePieces(); },
      /** サイコロしらべ: answer the questions at the end (a face, then a number) */
      tallyFace(face){ tallyTapped(face); }, tallyN(n){ const b = $('.sg-tally-n[data-n="' + n + '"]', endEl); if (b) b.click(); },
      runner(n){ if (!game || !game.runner) return; moveRunner(n); showGap(); },
      fleeTo(n){ forcedFlee = n; },
      /** くりひろい: how many are on a square, and what a player has; the frame and the basket */
      nut(n, k){ if (!game) return; game.nuts[n] = k; redrawSquare(n); },
      has(i, total){ if (!game) return; game.players[i].bags = Math.floor(total / 10); game.players[i].loose = total % 10; drawBaskets(); },
      nuts: nutTapped,
      /** かくれんぼ: where the one being looked for is, and where the next ones will hide */
      hideAt(n){ if (game && game.hide) game.hidden = n; }, hideNext(...ns){ forcedHide = ns; },
      /** かわわたり: where the water is, which die is touched, かずぴょん's next choice, and the answers */
      water(ns){ if (!game) return; game.water = ns; ns.forEach(n => { game.pokes[n] = null; }); drawBoard(); },
      kind: kindTapped, kazuKind(id){ forcedKind = id; }, sure: sureTapped,
      /** なぞの はこ: what is in each box, touching one, asking about one, and the answer */
      boxesAre(ids){ if (!game || !game.boxes) return; game.inBox = ids.slice(); paintKinds(); }, box: boxTapped,
      /** きまりの みち: the pattern (and which letter is liked), and the child's tap on a cloud */
      patternIs(unit, target){ if (!game || !game.pat) return; game.pat.unit = unit; game.pat.target = target;
        const letters = Array.from(new Set(unit.split(''))); game.pat.fruits = {}; letters.forEach((c, i) => { game.pat.fruits[c] = FRUITS[i]; });
        game.pat.seen = {}; drawBoard(); },
      fruit: fruitTapped,
      /** 10の えき: the child's answer to「あと いくつ？」 */
      station: stationTapped,
      askBox(b){ if (game && game.boxes && game.phase === 'kind' && !game.players[game.turn].auto) askBox(b, ''); }, boxAnswer,
      /** たからばこ: who goes first, a move of one or two, かずぴょん's next move, taking one back, flags */
      order: orderTapped, take: takeTapped, kazuTakes(k){ forcedTake = k; }, undo: undoTapped, flag: flagTapped, again: againTapped, over: overTapped,
      lead(n){ opts.lead = n; },
      /** じぶんで つくる: open the editor on a board (no game is taken), touch a tool or a square, try it */
      make(board, slot){ made.board = board || blankBoard(20); made.slot = slot === undefined ? -1 : slot; made.credit = 1; made.metTwo = false; made.tool = 'jump'; made.poke = ''; openEditor(true); },
      tool(id, key){ made.tool = id; if (key) made.poke = key; paintPalette(); }, edit: editTapped, tryMade, wipe: wipeMade, printMade, finish: finishMade, playMade,
      get made(){ return JSON.parse(JSON.stringify({ board: made.board, slot: made.slot, credit: made.credit, metTwo: made.metTwo, finished: made.finished, quests: made.board ? questState() : '' })); },
      /** そうだん: whether かずぴょん asks at its next chance (null: its own way), and the child's answers */
      ask(v){ forcedAsk = v === undefined ? null : v; }, predict: predictTapped, advise: adviseGo, trust: trustTapped,
      /** みはりばん: how かずぴょん counts its next move, and the child's answers */
      slip(kind){ forcedSlip = kind; }, judge,
      why(kind){ explain(WHYS.find(y => y.kind === kind)); },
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
