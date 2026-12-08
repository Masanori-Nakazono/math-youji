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

   Nothing here is a record: no stars, no stickers, no facts, and today's question
   count is untouched. A finished game gives a berry (within the island's daily
   limit), and a game played with the companion as the child's piece counts a
   little towards their friendship. */
const Sugoroku = (() => {
  const PIPS = {
    1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]],
    4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
    6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]
  };
  /* Squares that do something. A jump is more counting on, a step back is counting
     back (the start of くり下がり); a Pokémon square is only a hello. None of them
     lands on another, so one move never sets off a chain. */
  const BOARDS = {
    20: { jump: [3, 12], back: [9, 17], poke: [6, 14] },
    30: { jump: [4, 13, 22], back: [8, 19, 27], poke: [6, 16, 25] }
  };
  const JUMP = 2, BACK = 1;
  const BUDDY_BOND = 2;                    // a game together, a little less than a berry
  const AUTO_STEP_MS = 620, AUTO_ROLL_MS = 900;

  let node, statusEl, boardEl, dieEl, rollBtn, playersEl, setupEl, playEl, endEl;
  let opts = { size: 20, rival: 'kazu' };
  let game = null, token = 0, timers = [];

  /* ---------------- pieces ---------------- */
  function childPiece(){
    const b = Buddy.info();
    return b ? { label: b.name, make: () => el('img.sg-piece-img', { src: b.image, alt: '', draggable: 'false' }), buddy: b.key }
             : { label: 'きみ', make: () => el('span.sg-piece-emoji', { text: '🧒' }) };
  }
  const RIVALS = {
    kazu: { label: 'かずぴょん', auto: true, make: () => mascotSVG('happy') },
    family: { label: 'おうちのひと', auto: false, make: () => el('span.sg-piece-emoji', { text: '🧑' }) }
  };

  /* ---------------- home ---------------- */
  /** the card on the home screen; not before the first adventure has found a start */
  function homeCard(){
    if (Store.round() === 1 && Diagnostic.shouldRun()) return null;
    return el('button.home-quest.adventure-card.sugoroku-card', { type: 'button',
      'aria-label': 'かずの すごろく',
      onclick(){ Sound.sfx.tap(); open(); } },
      el('span.icon', { text: '🎲', 'aria-hidden': 'true' }),
      el('span.copy', null, el('b', { text: 'かずの すごろく' }),
        el('small', { text: 'サイコロで すすもう　かずぴょんや おうちのひとと' })),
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

  /* ---------------- screen ---------------- */
  function build(){
    if (node) return node;
    statusEl = el('div.sg-status', { role: 'status', 'aria-live': 'polite' });
    boardEl = el('div.sg-board');
    dieEl = el('div.sg-die', { 'aria-hidden': 'true' });
    rollBtn = el('button.btn.btn-accent.sg-roll', { type: 'button', onclick(){ humanRoll(); } }, '🎲 サイコロを ふる');
    playersEl = el('div.sg-players');
    setupEl = el('div.sg-setup');
    endEl = el('div.sg-end', { hidden: true });
    playEl = el('div.sg-play', null, statusEl, el('div.sg-boardwrap', null, boardEl),
      el('div.sg-bottom', null, playersEl, el('div.sg-dice', null, dieEl, rollBtn)));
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
    if (game.phase === 'move') return p.label + 'の番。' + (p.auto ? '' : '光っているマスを、一つずつタップして進もう。');
    return p.label + 'の番だよ。' + (p.auto ? '' : 'サイコロを振ってね。');
  }

  function open(){
    build(); stop(); game = null;
    renderSetup();
    UI.show('sugoroku');
    Sound.say('すごろくだよ。サイコロを振って、出た数だけ進もう。だれと遊ぶ？', { delay: 160 });
  }

  function renderSetup(){
    clear(setupEl);
    setupEl.hidden = false; playEl.hidden = true; endEl.hidden = true;
    const me = childPiece();
    const choice = (group, value, label, icon, say) => el('button.btn.sg-option' + (opts[group] === value ? '.selected' : ''), {
      type: 'button', 'aria-pressed': String(opts[group] === value),
      onclick(){ Sound.sfx.tap(); opts[group] = value; renderSetup(); Sound.say(say, { delay: 60 }); }
    }, icon, el('span', { text: label }));
    setupEl.append(
      el('div.sg-me', null, el('span.sg-piece', null, me.make()),
        el('span', { text: me.buddy ? me.label + 'で すすむよ' : 'きみの コマ' })),
      el('div.sg-question', { text: 'だれと あそぶ？' }),
      el('div.sg-options', null,
        choice('rival', 'kazu', 'かずぴょん', el('span.sg-piece', null, RIVALS.kazu.make()), 'かずぴょんと、遊ぼう。'),
        choice('rival', 'family', 'おうちのひと', el('span.sg-piece', null, RIVALS.family.make()), 'おうちの人と、交代で遊ぼう。')),
      el('div.sg-question', { text: 'どの すごろく？' }),
      el('div.sg-options', null,
        choice('size', 20, '20まで', el('b.sg-size', { text: '1→20' }), '20までの、すごろく。'),
        choice('size', 30, '30まで（ながい）', el('b.sg-size', { text: '1→30' }), '30までの、長いすごろく。')),
      el('button.btn.btn-accent.sg-start-btn', { type: 'button',
        onclick(){ Sound.sfx.tap(); start(); } }, 'はじめる ▶'));
  }

  /* ---------------- the game ---------------- */
  function start(size, rival){
    stop();
    if (size) opts.size = size;
    if (rival) opts.rival = rival;
    const me = childPiece(), r = RIVALS[opts.rival] || RIVALS.kazu;
    game = {
      size: opts.size, marks: BOARDS[opts.size] || BOARDS[20],
      players: [
        { id: 'child', label: me.label === 'きみ' ? 'きみ' : me.label, auto: false, pos: 0, make: me.make, buddy: me.buddy || '' },
        { id: opts.rival, label: r.label, auto: r.auto, pos: 0, make: r.make }
      ],
      turn: 0, phase: 'roll', die: 0, left: 0, dir: 1, used: 0, finish: [], done: false, rewarded: null,
      hinted: false
    };
    setupEl.hidden = true; playEl.hidden = false; endEl.hidden = true;
    drawBoard(); drawPlayers(); drawDie(0);
    beginTurn(true);
  }

  function markOf(n){
    const m = game.marks;
    return m.jump.includes(n) ? 'jump' : m.back.includes(n) ? 'back' : m.poke.includes(n) ? 'poke' : '';
  }
  let pokeCache = {};
  /** a Pokémon the child already has, the same one on the same square all game */
  function pokeFor(n){
    if (pokeCache[n] !== undefined) return pokeCache[n];
    const owned = Store.ownedStickerKeys().filter(k => Store.canBeBuddy(k));
    const k = owned.length ? owned[(n * 7 + owned.length) % owned.length] : '';
    const r = k ? PokemonStickers.reward(k) : null;
    return (pokeCache[n] = r && r.image ? { name: r.name, image: r.image } : null);
  }

  function drawBoard(){
    pokeCache = {};
    clear(boardEl);
    boardEl.style.setProperty('--sg-rows', String(game.size / 10));
    boardEl.append(el('div.sg-startpad', { dataset: { n: '0' } }, el('span.sg-label', { text: 'スタート' }), el('span.sg-here')));
    const grid = el('div.sg-grid');
    for (let n = 1; n <= game.size; n++){
      const mark = markOf(n), goal = n === game.size;
      const poke = mark === 'poke' ? pokeFor(n) : null;
      const sq = el('button.sg-sq' + (mark ? '.' + mark : '') + (goal ? '.goal' : '') + (n % 5 === 0 ? '.five' : ''), {
        type: 'button', dataset: { n: String(n) },
        'aria-label': n + (goal ? '　ゴール' : mark === 'jump' ? '　2つ すすむ マス' : mark === 'back' ? '　1つ もどる マス' : ''),
        onclick(){ squareTapped(n); }
      },
        el('span.sg-num', { text: String(n) }),
        goal ? el('span.sg-mark', { text: '🏁', 'aria-hidden': 'true' })
        : mark === 'jump' ? el('span.sg-mark', { text: '⏩', 'aria-hidden': 'true' })
        : mark === 'back' ? el('span.sg-mark', { text: '⏪', 'aria-hidden': 'true' })
        : poke ? el('img.sg-poke', { src: poke.image, alt: '', draggable: 'false' })
        : mark === 'poke' ? el('span.sg-mark', { text: '⭐', 'aria-hidden': 'true' }) : null,
        el('span.sg-here'));
      grid.append(sq);
    }
    boardEl.append(grid);
    placePieces();
  }
  const cellOf = n => n === 0 ? $('.sg-startpad', boardEl) : $('.sg-sq[data-n="' + n + '"]', boardEl);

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
      el('span.sg-piece', null, p.make()),
      el('span.sg-pname', { text: p.label }),
      game.finish.includes(i) ? el('span.sg-rank', { text: (game.finish.indexOf(i) + 1) + 'ばん ゴール' }) : null)));
  }

  function drawDie(n, used){
    clear(dieEl);
    dieEl.classList.toggle('blank', !n);
    const spots = PIPS[n] || [];
    let k = 0;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++){
      const on = spots.some(p => p[0] === c && p[1] === r);
      const spent = on && k < (used || 0);
      if (on) k++;
      dieEl.append(el('span.fdot' + (on ? '.on' : '') + (spent ? '.spent' : '')));
    }
  }

  function setStatus(text){ statusEl.textContent = text; }

  function beginTurn(first){
    if (!game || game.done) return;
    const p = game.players[game.turn];
    game.phase = 'roll'; game.left = 0; game.used = 0; game.extra = null;
    placePieces(); drawPlayers();
    clearNext();
    rollBtn.disabled = p.auto;
    rollBtn.hidden = p.auto;
    setStatus(p.auto ? p.label + 'の ばん' : p.label + 'の ばん　サイコロを ふろう');
    const line = (first ? 'はじめよう！' : '') + p.label + 'の番。' + (p.auto ? '' : 'サイコロを振ってね。');
    Sound.say(line, { delay: 120 });
    if (p.auto) later(() => roll(), AUTO_ROLL_MS + (first ? 900 : 0));
  }

  let forced = null;            // test seam: the next roll
  function humanRoll(){
    if (!game || game.done || game.phase !== 'roll' || game.players[game.turn].auto) return;
    Sound.sfx.tap();
    roll();
  }
  function roll(){
    if (!game || game.phase !== 'roll') return;
    game.phase = 'rolling';
    rollBtn.disabled = true;
    const n = forced || 1 + Math.floor(Math.random() * 6);
    forced = null;
    let spins = 0;
    const spin = () => {
      if (!instant && spins++ < 6){ drawDie(1 + Math.floor(Math.random() * 6)); Sound.sfx.count(spins); later(spin, 70); return; }
      drawDie(n);
      dieEl.classList.remove('landed'); void dieEl.offsetWidth; dieEl.classList.add('landed');
      game.die = n; game.left = n; game.used = 0; game.dir = 1;
      game.phase = 'move';
      const p = game.players[game.turn];
      /* the die is not read out for the child: the dots are there to be seen */
      if (p.auto){ Sound.say(numKana(n) + '！', { delay: 40 }); later(autoStep, AUTO_STEP_MS + 300); }
      else { setStatus('ひかっている マスから 1つずつ タップ'); showNext(); }
    };
    later(spin, 40);
  }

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
    if (!game || game.done || game.phase !== 'move') return;
    const p = game.players[game.turn];
    if (p.auto) return;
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
    const p = game.players[game.turn];
    p.pos = Math.max(0, Math.min(game.size, p.pos + game.dir));
    game.left--; game.used++;
    Sound.sfx.place();
    Sound.say(numKana(p.pos), { delay: 0, rate: 1.08 });
    placePieces();
    const piece = $('.sg-piece.on-board.p' + game.turn, boardEl);
    if (piece) Buddy.hop(piece);
    if (game.extra) drawExtra(); else drawDie(game.die, game.used);
    if (p.pos >= game.size){ game.left = 0; return later(() => arrived(), 450); }
    if (game.left > 0){
      if (p.auto) later(autoStep, AUTO_STEP_MS); else showNext();
      return;
    }
    clearNext();
    later(() => landed(), 420);
  }

  /** the jump and the step back show their own little count instead of the die */
  function drawExtra(){
    clear(dieEl);
    dieEl.classList.remove('blank');
    const x = game.extra;
    dieEl.append(el('span.sg-extra', null, el('b', { text: x.dir > 0 ? '⏩' : '⏪' }),
      ...Array.from({ length: x.n }, (_, i) => el('span.fdot.on' + (i < game.used ? '.spent' : '')))));
  }

  function landed(){
    const p = game.players[game.turn];
    const mark = game.extra ? '' : markOf(p.pos);      // a jump's landing square does nothing more
    if (mark === 'jump' || mark === 'back'){
      const fwd = mark === 'jump';
      game.extra = { dir: fwd ? 1 : -1, n: fwd ? JUMP : BACK };
      game.dir = game.extra.dir; game.left = game.extra.n; game.used = 0;
      drawExtra();
      const say = fwd ? 'ジャンプのマス！あと二つ、進もう。' : 'おっと、一つ戻るよ。';
      setStatus(fwd ? '⏩ あと 2つ すすもう' : '⏪ 1つ もどろう');
      Sound.say(say, { delay: 60 });
      if (p.auto) later(autoStep, 1500); else showNext();
      return;
    }
    if (mark === 'poke'){
      const poke = pokeFor(p.pos), sq = cellOf(p.pos), img = sq && $('.sg-poke', sq);
      if (img) Buddy.hop(img);
      Sound.sfx.star(0);
      if (poke) Sound.say(poke.name + 'に、会えたね！', { delay: 60 });
      return later(nextTurn, 1500);
    }
    nextTurn();
  }

  function arrived(){
    const i = game.turn, p = game.players[i];
    clearNext();
    if (!game.finish.includes(i)) game.finish.push(i);
    Sound.sfx.finish();
    UI.confetti(20);
    /* The child always plays to the end. When かずぴょん is there first it waits at
       the goal and cheers; when the child is there first, かずぴょん's walk is not
       made to wait for. Two people at one iPad both finish. */
    const others = game.players.map((x, k) => k).filter(k => !game.finish.includes(k));
    if (!others.length || (i === 0 && others.every(k => game.players[k].auto))) return later(() => end(), 900);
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

  function end(){
    if (!game || game.done) return;
    game.done = true; game.phase = 'done';
    clearNext(); placePieces(); drawPlayers();
    rollBtn.hidden = true;
    const berry = Store.earnBerry();
    const child = game.players[0];
    const bond = child.buddy ? Buddy.addBond(child.buddy, BUDDY_BOND) : null;
    game.rewarded = { berry, bond: !!bond };
    clear(endEl); endEl.hidden = false;
    const first = game.players[game.finish[0]];
    // a plain DOM append writes a skipped null out as the word "null"
    endEl.append(...[
      el('div.sg-end-title', { text: 'ゴール！' }),
      el('div.sg-end-first', null, el('span.sg-piece', null, first.make()),
        el('span', { text: first.label + 'が いちばん' })),
      berry ? el('div.sg-end-news', { text: '🍓 きのみを 1こ もらったよ' }) : null,
      bond && bond.grew ? el('div.sg-end-news', { text: grewText(child.label, bond.hearts) }) : null,
      el('div.sg-end-actions', null,
        el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); start(); } }, '🔄 もういちど'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); game = null; renderSetup(); } }, '⚙️ えらびなおす'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); game = null; Home.render(); UI.show('home', { replace: true }); } }, '🏠 ホーム'))
    ].filter(Boolean));
    Sound.say('ゴール！楽しかったね。' + (berry ? '木の実を、一つもらったよ。' : ''), { delay: 300 });
    UI.confetti(36);
  }
  const grewText = (name, hearts) => Buddy.grewLine(name, hearts)[0];

  return {
    homeCard, open, build,
    get state(){ return game ? JSON.parse(JSON.stringify({ size: game.size, turn: game.turn, phase: game.phase,
      die: game.die, left: game.left, done: game.done, finish: game.finish, rewarded: game.rewarded,
      players: game.players.map(p => ({ id: p.id, pos: p.pos, auto: p.auto, label: p.label })) })) : null; },
    BOARDS,
    _test: {
      start, roll(n){ forced = n; humanRoll(); }, tap: squareTapped,
      /** the next die, for a human or for かずぴょん */
      force(n){ forced = n; },
      instant(on){ instant = !!on; },
      stop
    }
  };
})();
