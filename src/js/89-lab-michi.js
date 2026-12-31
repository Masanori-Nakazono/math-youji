/* ===========================================================
   89 — すすめ！ ポケモン (where things are, and walking a way)
   =========================================================== */
'use strict';

/* The 1年生 図形 includes saying where a thing is with 前後・左右・上下 words. The
   app's なんばんめ counts to a square of a grid —「うえから 2ばんめ」— but never
   says where a thing is *against another thing* (はこの うえ, つくえの した, 2ひきの
   あいだ, くまの みぎ), and nothing is ever moved to a place. Here the child moves
   their own Pokémon there, and かずぴょん says back where it now is, so a word that
   does not match the place is heard, not marked. Children who hear and use more
   spatial words do better on spatial tasks later (Pruden, Levine & Huttenlocher
   2011 — a correlation, not proof that talk is the cause).

   Then arrows: the child lays ⬆️⬇️⬅️➡️ cards and presses ▶; the Pokémon walks one
   square a card, counting, and stops at a rock or the edge — so a wrong card shows
   where it went wrong, and one card is changed and tried again. Lastly a laid way
   is read: where will it stop, and which of two ways is shorter.

   みぎ and ひだり are always the screen's, never the Pokémon's own: children name
   left and right on their own body at about seven, and on someone facing them at
   eight or nine (Rigal 1994, 1996). A hand at each edge of the picture says which
   side is which. */
const LabMichi = (() => {
  const ANIMALS = [
    { e: '🐰', n: 'うさぎ', say: 'うさぎ' }, { e: '🐻', n: 'くま', say: 'くま' }, { e: '🐱', n: 'ねこ', say: 'ねこ' },
    { e: '🐸', n: 'かえる', say: 'かえる' }, { e: '🐶', n: 'いぬ', say: 'いぬ' }, { e: '🐷', n: 'ぶた', say: 'ぶた' }
  ];
  const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  const ARROW = { u: '⬆️', d: '⬇️', l: '⬅️', r: '➡️' };
  const DIR_WORD = { u: 'うえ', d: 'した', l: 'ひだり', r: 'みぎ' };

  /** the child's own Pokémon to walk with: the companion, else one out of its ball */
  function hero(){
    const b = typeof Buddy !== 'undefined' ? Buddy.info() : null;
    if (b) return { img: b.image, name: b.name };
    if (typeof Store !== 'undefined'){
      const keys = Store.ownedStickerKeys().filter(k => Store.canBeBuddy(k));
      if (keys.length){ const r = PokemonStickers.owned(pick(keys)); if (r && r.image) return { img: r.image, name: r.name }; }
    }
    return { e: '🐥', name: 'ひよこ' };
  }
  const heroNode = (h, size) => h.img
    ? svg('image', { href: h.img, x: -size / 2, y: -size, width: size, height: size, preserveAspectRatio: 'xMidYMax meet' })
    : svg('text', { x: 0, y: -size * .12, 'text-anchor': 'middle', 'font-size': size * .82 }, h.e);
  const place = (g, x, y) => { g.style.transform = 'translate(' + x + 'px,' + y + 'px)'; };
  const pulse = n => { if (!n) return; n.classList.remove('mc-pulse'); void n.getBoundingClientRect(); n.classList.add('mc-pulse'); };

  /* =============== だんかい1: where is it? =============== */
  const GROUND = 250;
  /** a room: things, and the places a Pokémon can stand, each with its words */
  function roomScene(){
    return {
      draw(s){
        s.append(svg('g', { class: 'mc-ref', 'data-ref': 'box' },
          svg('rect', { x: 95, y: 170, width: 110, height: 80, rx: 6, fill: 'var(--c-orange)', stroke: 'var(--ink)', 'stroke-width': 3 }),
          svg('path', { d: 'M95 170 L120 150 L230 150 L205 170 Z', fill: '#ffd59a', stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linejoin': 'round' }),
          svg('path', { d: 'M205 170 L230 150 L230 230 L205 250 Z', fill: '#d9883a', stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linejoin': 'round' }),
          svg('text', { x: 150, y: 218, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 800, fill: '#2E2A3F' }, 'はこ')));
        s.append(svg('g', { class: 'mc-ref', 'data-ref': 'desk' },
          svg('rect', { x: 345, y: 148, width: 170, height: 22, rx: 4, fill: '#b98552', stroke: 'var(--ink)', 'stroke-width': 3 }),
          svg('rect', { x: 356, y: 170, width: 12, height: 80, fill: '#9c6b3c', stroke: 'var(--ink)', 'stroke-width': 2.5 }),
          svg('rect', { x: 492, y: 170, width: 12, height: 80, fill: '#9c6b3c', stroke: 'var(--ink)', 'stroke-width': 2.5 }),
          svg('text', { x: 430, y: 165, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800, fill: '#fff' }, 'つくえ')));
      },
      spots: [
        { x: 160, y: 150, tags: ['box-up'], d: 'はこの うえ', say: '箱の上', refs: ['box'] },
        { x: 42, y: GROUND, tags: ['box-next', 'box-left'], d: 'はこの ひだり', say: '箱の左', refs: ['box'] },
        { x: 290, y: GROUND, tags: ['box-next', 'box-right', 'desk-left'], d: 'はこの みぎ', say: '箱の右', refs: ['box'] },
        { x: 430, y: 148, tags: ['desk-up'], d: 'つくえの うえ', say: '机の上', refs: ['desk'] },
        { x: 430, y: GROUND, tags: ['desk-down'], d: 'つくえの した', say: '机の下', refs: ['desk'] },
        { x: 562, y: GROUND, tags: ['desk-right'], d: 'つくえの みぎ', say: '机の右', refs: ['desk'] }
      ],
      asks: [
        { tag: 'box-up', t: 'はこの うえ', say: '箱の上', refs: ['box'] },
        { tag: 'desk-down', t: 'つくえの した', say: '机の下', refs: ['desk'] },
        { tag: 'desk-up', t: 'つくえの うえ', say: '机の上', refs: ['desk'] },
        { tag: 'box-next', t: 'はこの となり', say: '箱の隣', refs: ['box'] }
      ]
    };
  }
  /** three friends in a row: between two, or on one side of one */
  function rowScene(){
    const a = sample(ANIMALS, 3), xs = [140, 300, 460], gaps = [40, 220, 380, 560];
    const name = i => a[i].n, sayN = i => a[i].say;
    const spots = gaps.map((x, j) => {
      const tags = [], refs = [];
      /* past the next one along is still to its みぎ: only the place right beside it was taken,
         and a child who put it at the far right of「くまの みぎ」 was told it was wrong */
      for (let i = 0; i < 3; i++) tags.push((i < j ? 'right-' : 'left-') + i);
      if (j > 0) refs.push('a' + (j - 1));
      if (j < 3) refs.push('a' + j);
      if (j > 0 && j < 3) tags.push('between-' + (j - 1));
      const d = j === 0 ? name(0) + 'の ひだり' : j === 3 ? name(2) + 'の みぎ' : name(j - 1) + 'と ' + name(j) + 'の あいだ';
      const say = j === 0 ? sayN(0) + 'の左' : j === 3 ? sayN(2) + 'の右' : sayN(j - 1) + 'と、' + sayN(j) + 'の間';
      return { x, y: GROUND, tags, d, say, refs };
    });
    const asks = [
      { tag: 'between-0', t: name(0) + 'と ' + name(1) + 'の あいだ', say: sayN(0) + 'と、' + sayN(1) + 'の間', refs: ['a0', 'a1'] },
      { tag: 'between-1', t: name(1) + 'と ' + name(2) + 'の あいだ', say: sayN(1) + 'と、' + sayN(2) + 'の間', refs: ['a1', 'a2'] },
      { tag: 'right-1', t: name(1) + 'の みぎ', say: sayN(1) + 'の右', lr: true, refs: ['a1'] },
      { tag: 'left-1', t: name(1) + 'の ひだり', say: sayN(1) + 'の左', lr: true, refs: ['a1'] },
      { tag: 'right-2', t: name(2) + 'の みぎ', say: sayN(2) + 'の右', lr: true, refs: ['a2'] },
      { tag: 'left-0', t: name(0) + 'の ひだり', say: sayN(0) + 'の左', lr: true, refs: ['a0'] }
    ];
    return {
      lr: true,
      draw(s){
        xs.forEach((x, i) => s.append(svg('g', { class: 'mc-ref', 'data-ref': 'a' + i },
          svg('text', { x, y: GROUND - 8, 'text-anchor': 'middle', 'font-size': 76 }, a[i].e),
          svg('text', { x, y: GROUND + 30, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800, fill: 'var(--ink-soft)' }, a[i].n))));
      },
      spots, asks
    };
  }

  /** move the Pokémon to the place the words say */
  function putQ(sceneKind, askIndex){
    const scene = sceneKind === 'row' ? rowScene() : roomScene();
    const ask = askIndex != null ? scene.asks[askIndex % scene.asks.length]
      : pick(sceneKind === 'row' ? scene.asks.filter(a => a.lr) : scene.asks);
    const okSpot = sp => sp.tags.includes(ask.tag);
    const h = hero();
    let api0, s, me, at = -1;
    function render(api){
      api0 = api;
      s = svg('svg', { viewBox: '0 0 600 290', class: 'mc-room' });
      s.append(svg('line', { x1: 0, y1: GROUND + 2, x2: 600, y2: GROUND + 2, stroke: 'var(--ink-faint)', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      scene.draw(s);
      scene.spots.forEach((sp, i) => {
        const c = svg('g', { class: 'mc-spot', 'data-i': String(i), role: 'button', 'aria-label': sp.d },
          svg('ellipse', { cx: sp.x, cy: sp.y - 36, rx: 38, ry: 40, fill: 'transparent', stroke: 'var(--accent)', 'stroke-width': 3, 'stroke-dasharray': '6 6' }));
        c.setAttribute('tabindex', '0'); keyPress(c);
        c.addEventListener('click', () => tap(i));
        s.append(c);
      });
      me = svg('g', { class: 'mc-hero' }, heroNode(h, 72));
      s.append(me);
      /* it waits up in the corner, on no place, until it is moved */
      place(me, 40, 96);
      s.append(svg('text', { x: 40, y: 118, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: 'var(--ink-soft)' }, 'ここから'));
      api.stage.append(el('div.mc-roomwrap', null, scene.lr ? lrHands() : null, s));
      api.prompt(h.name + 'を 「' + ask.t + '」に うごかそう',
        h.name + 'を、' + ask.say + 'に、動かそう。点線の丸を、タップしてね。');
    }
    function tap(i){
      if (!api0.playing || UI.echo()) return;
      const sp = scene.spots[i];
      at = i;
      place(me, sp.x, sp.y);
      Sound.sfx.place();
      if (okSpot(sp)){ api0.done(ask.say + '！ぴったりだね。'); return; }
      const n = api0.miss();
      api0.hint('いまは ' + sp.d + '。' + ask.t + 'に うごかそう', 'いまは、' + sp.say + 'に、いるね。' + ask.say + 'に、動かそう。', 300);
      if (n >= 2){ api0.helped(); ask.refs.forEach(r => pulse($('[data-ref="' + r + '"]', s))); }
      if (n >= 3) scene.spots.forEach((p, j) => { if (okSpot(p)) pulse($('.mc-spot[data-i="' + j + '"]', s)); });
    }
    return { kind: 'put', render, ask, get at(){ return at; }, tap,
      rightIndex: () => scene.spots.findIndex(okSpot),
      wrongIndex: () => scene.spots.findIndex(p => !okSpot(p)),
      solve(){ tap(scene.spots.findIndex(okSpot)); } };
  }
  /** the Pokémon is somewhere already: which words say where? */
  function whereQ(sceneKind){
    const scene = sceneKind === 'row' ? rowScene() : roomScene();
    const i = ri(0, scene.spots.length - 1), sp = scene.spots[i];
    /* what is at the desk is to the box's みぎ too: not a wrong answer to offer there */
    const others = sample(scene.spots.filter((p, j) => j !== i && !(p.tags.includes('box-right') && sp.x > p.x)), 2);
    const choices = shuffle([sp].concat(others));
    const h = hero();
    let s;
    function render(api){
      s = svg('svg', { viewBox: '0 0 600 290', class: 'mc-room' });
      s.append(svg('line', { x1: 0, y1: GROUND + 2, x2: 600, y2: GROUND + 2, stroke: 'var(--ink-faint)', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      scene.draw(s);
      const me = svg('g', { class: 'mc-hero' }, heroNode(h, 72));
      place(me, sp.x, sp.y);
      s.append(me);
      api.stage.append(el('div.mc-roomwrap', null, scene.lr ? lrHands() : null, s));
      api.prompt(h.name + 'は どこに いる？', h.name + 'は、どこに、いるかな。');
      api.pick(choices.map(c => ({ label: c.d, say: c.say + '。' })), choices.indexOf(sp), {
        right: sp.say + 'に、いるね！',
        hint(n){
          if (n === 1){ api.hint('まわりの ものを みて みよう', 'まわりのものを、見てみよう。'); sp.refs.forEach(r => pulse($('[data-ref="' + r + '"]', s))); }
          if (n === 2){
            api.helped(); pulse(me); sp.refs.forEach(r => pulse($('[data-ref="' + r + '"]', s)));
            api.hint('🔊を おして、ことばを ひとつずつ たしかめて みよう', 'スピーカーを押して、言葉を、一つずつ、確かめてみよう。');
          }
        }
      });
    }
    return { kind: 'where', render, right: () => choices.indexOf(sp), solve(){ Labs._test.choose(choices.indexOf(sp)); } };
  }
  /** which side of the picture is みぎ: a hand at each edge, from where the child sits */
  const lrHands = () => el('div.mc-lr', { 'aria-hidden': 'true' },
    el('span', { text: '👈 ひだり' }), el('span', { text: 'みぎ 👉' }));

  /* =============== the grid =============== */
  const CELL = 60;
  const keyOf = (x, y) => x + ',' + y;
  /** steps from every square to the goal, around the rocks */
  function distances(n, goal, rocks){
    const dist = {}, q = [goal];
    dist[keyOf(goal[0], goal[1])] = 0;
    while (q.length){
      const [x, y] = q.shift();
      Object.values(DIRS).forEach(([dx, dy]) => {
        const nx = x + dx, ny = y + dy, k = keyOf(nx, ny);
        if (nx < 0 || ny < 0 || nx >= n || ny >= n || rocks.has(k) || k in dist) return;
        dist[k] = dist[keyOf(x, y)] + 1; q.push([nx, ny]);
      });
    }
    return dist;
  }
  /** one shortest way, as directions */
  function shortest(n, start, goal, rocks){
    const dist = distances(n, goal, rocks), out = [];
    let [x, y] = start;
    while (dist[keyOf(x, y)] > 0){
      const d = ['r', 'u', 'l', 'd'].find(k => dist[keyOf(x + DIRS[k][0], y + DIRS[k][1])] === dist[keyOf(x, y)] - 1);
      out.push(d); x += DIRS[d][0]; y += DIRS[d][1];
    }
    return out;
  }
  /** a field of n×n with a start, a berry `lo`〜`hi` steps away, and `nr` rocks that matter */
  function makeField(n, lo, hi, nr){
    return until(() => {
      const start = [ri(0, n - 1), ri(0, n - 1)], goal = [ri(0, n - 1), ri(0, n - 1)];
      const rocks = new Set();
      while (rocks.size < nr){
        const r = [ri(0, n - 1), ri(0, n - 1)], k = keyOf(r[0], r[1]);
        if (k !== keyOf(start[0], start[1]) && k !== keyOf(goal[0], goal[1])) rocks.add(k);
      }
      const dist = distances(n, goal, rocks), d = dist[keyOf(start[0], start[1])];
      if (d == null || d < lo || d > hi) return undefined;
      const man = Math.abs(start[0] - goal[0]) + Math.abs(start[1] - goal[1]);
      if (nr && d === man && chance(.7)) return undefined;   // mostly, a rock is in the way
      return { n, start, goal, rocks };
    }, 2000) || { n, start: [0, n - 1], goal: [n - 1, n - 1], rocks: new Set() };
  }
  function gridSVG(f, h){
    const W = f.n * CELL;
    const s = svg('svg', { viewBox: `-4 -4 ${W + 8} ${W + 8}`, class: 'mc-grid' });
    for (let y = 0; y < f.n; y++) for (let x = 0; x < f.n; x++)
      s.append(svg('rect', { x: x * CELL + 2, y: y * CELL + 2, width: CELL - 4, height: CELL - 4, rx: 8, class: 'mc-cell', 'data-x': String(x), 'data-y': String(y),
        fill: (x + y) % 2 ? '#e7f4dc' : '#f2f9ea', stroke: 'var(--card-edge)', 'stroke-width': 1.5 }));
    f.rocks.forEach(k => { const [x, y] = k.split(',').map(Number); s.append(svg('text', { x: x * CELL + CELL / 2, y: y * CELL + CELL * .72, 'text-anchor': 'middle', 'font-size': 38, class: 'mc-rock' }, '🪨')); });
    if (f.goal) s.append(svg('text', { x: f.goal[0] * CELL + CELL / 2, y: f.goal[1] * CELL + CELL * .72, 'text-anchor': 'middle', 'font-size': 36, class: 'mc-goal' }, '🍓'));
    const trail = svg('g', { class: 'mc-trail' });
    const marks = svg('g', { class: 'mc-marks' });
    const me = svg('g', { class: 'mc-hero mc-walker' }, heroNode(h, 52));
    s.append(trail, marks, me);
    const at = (x, y) => place(me, x * CELL + CELL / 2, y * CELL + CELL - 4);
    at(f.start[0], f.start[1]);
    return { s, me, trail, marks, at };
  }
  /** the laid cards, with runs of the same arrow as one card: ➡️ 3 */
  function cardsOf(prog){
    const out = [];
    prog.forEach((d, i) => {
      const last = out[out.length - 1];
      if (last && last.d === d) { last.n++; last.to = i; } else out.push({ d, n: 1, from: i, to: i });
    });
    return out;
  }
  function drawStrip(strip, prog, opts){
    const o = opts || {};
    clear(strip);
    const cards = cardsOf(prog);
    if (!cards.length) strip.append(el('span.mc-empty', { text: o.empty || 'やじるしを ならべよう' }));
    cards.forEach((c, j) => strip.append(el('span.mc-card' + (o.bad === j ? '.bad' : ''), { dataset: { j: String(j) },
      'aria-label': DIR_WORD[c.d] + 'に ' + c.n },
      el('span.mc-arrow', { text: ARROW[c.d] }), el('b.mc-n', { text: String(c.n) }))));
  }
  /** walk a way, a square at a time; `done(result)` with result = 'goal' | 'bump' | 'end' */
  function walk(api, f, g, prog, done, opts){
    const o = opts || {};
    let [x, y] = f.start, i = 0;
    clear(g.trail);
    g.at(x, y);
    const step = () => {
      if (o.stopAt && keyOf(x, y) === keyOf(f.goal[0], f.goal[1])){ done('goal', [x, y], i); return; }
      if (i >= prog.length){ done('end', [x, y], i); return; }
      const [dx, dy] = DIRS[prog[i]], nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= f.n || ny >= f.n || f.rocks.has(keyOf(nx, ny))){
        g.me.classList.remove('bump'); void g.me.getBoundingClientRect(); g.me.classList.add('bump');
        Sound.sfx.wrong();
        done('bump', [x, y], i);
        return;
      }
      g.trail.append(svg('circle', { cx: x * CELL + CELL / 2, cy: y * CELL + CELL / 2, r: 7, fill: 'var(--accent)', opacity: .55 }));
      x = nx; y = ny; i++;
      g.at(x, y);
      Sound.sfx.count(Math.min(10, i - 1));
      api.later(step, o.fast ? 220 : 420);
    };
    api.later(step, 350);
  }

  /* =============== だんかい2: lay the arrows =============== */
  function arrowsQ(n, lo, hi, nr){
    const f = makeField(n, lo, hi, nr);
    const h = hero();
    let api0, g, strip, prog = [], busy = false, bad = null, back = 0;
    function render(api){
      api0 = api;
      g = gridSVG(f, h);
      strip = el('div.mc-strip');
      api.stage.append(el('div.mc-gridwrap', null, g.s), strip);
      const pad = el('div.mc-pad');
      ['l', 'u', 'd', 'r'].forEach(d => pad.append(el('button.btn.mc-dir', { type: 'button', dataset: { d }, 'aria-label': DIR_WORD[d],
        onclick(){ Sound.sfx.tap(); add(d); } }, ARROW[d])));
      pad.append(el('button.btn.mc-del', { type: 'button', 'aria-label': '1つ けす', onclick(){ Sound.sfx.tap(); del(); } }, '⌫'),
        el('button.btn.btn-accent.mc-go', { type: 'button', onclick(){ Sound.sfx.tap(); go(); } }, '▶ すすむ'));
      api.controls.append(pad);
      drawStrip(strip, prog);
      api.prompt('やじるしを ならべて 🍓まで いこう',
        h.name + 'を、木の実まで、歩かせよう。やじるしを押すと、カードが並ぶよ。並べたら、進むボタンを押してね。岩は、通れないよ。');
    }
    function add(d){
      if (busy || !api0.playing) return;
      if (prog.length >= 14){ api0.note('やじるしは 14まいまで。▶ で すすんで みよう', '矢印は、十四枚まで。進むボタンを、押してみよう。'); return; }
      api0.note(null); prog.push(d); bad = null; clear(g.marks); drawStrip(strip, prog); }
    function del(){ if (busy || !prog.length) return; api0.note(null); prog.pop(); bad = null; drawStrip(strip, prog); }
    function go(){
      if (busy || !api0.playing) return;
      if (!prog.length){ api0.note('やじるしを ならべてね', 'やじるしを、並べてね。'); return; }
      busy = true;
      const mine = ++back;
      walk(api0, f, g, prog, (res, pos, steps) => {
        busy = false;
        /* the steps it really walked: with cards to spare it stops at the berry, and
           saying the number of cards laid told the child a count that was not walked */
        if (res === 'goal'){ api0.done('木の実に、着いたね！' + poKana(steps) + 'だよ。'); return; }
        const n = api0.miss();
        /* one line: what happened and, from the second time, where to look. Two said one
           after the other, the second silenced the first before it had begun. */
        const bump = res === 'bump', more = n >= 2 ? markBad() : null;
        if (more) api0.helped();
        api0.hint((bump ? 'あっ、ぶつかっちゃった。' : 'ここで とまったよ。') + (more ? more[0] : bump ? 'どの カードを かえると いいかな' : 'きのみまで まだだね'),
          (bump ? 'あっ、ぶつかっちゃった。' : 'ここで、止まったよ。') + (more ? more[1] : bump ? 'どのカードを、変えるといいかな。' : '木の実まで、まだだね。'), 200);
        if (n >= 3) showWay();
        api0.later(() => { if (mine === back) g.at(f.start[0], f.start[1]); }, 1400);
      }, { stopAt: true });
    }
    /** the first card that does not bring it closer, marked → what to say of it */
    function markBad(){
      const dist = distances(f.n, f.goal, f.rocks);
      let [x, y] = f.start, at = prog.length;
      for (let i = 0; i < prog.length; i++){
        const nx = x + DIRS[prog[i]][0], ny = y + DIRS[prog[i]][1];
        if (dist[keyOf(nx, ny)] !== dist[keyOf(x, y)] - 1){ at = i; break; }
        x = nx; y = ny;
      }
      const cards = cardsOf(prog);
      bad = cards.findIndex(c => at >= c.from && at <= c.to);
      drawStrip(strip, prog, { bad: bad < 0 ? null : bad });
      return bad < 0 ? ['ここまでは いいよ。まだ たりないね', 'ここまでは、いいよ。まだ、足りないね。']
        : ['あかい カードから ちがうみたい', '赤いカードから、ちがうみたい。'];
    }
    function showWay(){
      clear(g.marks);
      let [x, y] = f.start;
      shortest(f.n, f.start, f.goal, f.rocks).forEach(d => {
        x += DIRS[d][0]; y += DIRS[d][1];
        g.marks.append(svg('circle', { cx: x * CELL + CELL / 2, cy: y * CELL + CELL / 2, r: 9, fill: 'none', stroke: 'var(--c-blue)', 'stroke-width': 3, 'stroke-dasharray': '3 3' }));
      });
    }
    return { kind: 'arrows', render, f, get prog(){ return prog.slice(); }, add, del, go,
      solve(){ prog = []; shortest(f.n, f.start, f.goal, f.rocks).forEach(add); go(); } };
  }

  /* =============== だんかい3: read a way =============== */
  /** the cards are laid: where will it stop? */
  function predictQ(){
    const n = 5;
    const plan = until(() => {
      const start = [ri(0, n - 1), ri(0, n - 1)], prog = [];
      let [x, y] = start;
      const cards = ri(2, 4);
      let last = null;
      for (let c = 0; c < cards; c++){
        const d = pick(Object.keys(DIRS).filter(k => k !== last)), len = ri(1, 3);
        for (let i = 0; i < len; i++){ x += DIRS[d][0]; y += DIRS[d][1]; prog.push(d); }
        last = d;
      }
      let px = start[0], py = start[1];
      const seen = new Set([keyOf(px, py)]);
      for (const d of prog){ px += DIRS[d][0]; py += DIRS[d][1]; if (px < 0 || py < 0 || px >= n || py >= n || seen.has(keyOf(px, py))) return undefined; seen.add(keyOf(px, py)); }
      if (prog.length < 3 || prog.length > 7) return undefined;
      return { start, prog, end: [x, y] };
    }, 3000) || { start: [0, 4], prog: ['r', 'r', 'u', 'u', 'u'], end: [2, 1] };
    const f = { n, start: plan.start, goal: null, rocks: new Set() };
    const h = hero();
    let api0, g, busy = false, guess = null, back = 0;
    function render(api){
      api0 = api;
      g = gridSVG(f, h);
      $$('.mc-cell', g.s).forEach(c => {
        const cx = Number(c.dataset.x), cy = Number(c.dataset.y);
        tappable(c, () => tap(cx, cy));
        c.setAttribute('aria-label', 'うえから ' + (cy + 1) + '、ひだりから ' + (cx + 1) + (cx === f.start[0] && cy === f.start[1] ? '　' + h.name + 'が いる マス' : ''));
      });
      const strip = el('div.mc-strip.read');
      drawStrip(strip, plan.prog);
      api.stage.append(el('div.mc-gridwrap', null, g.s), strip);
      api.prompt('この カードで すすむと どこに つく？（マスを タップ）', 'このカードの通りに進むと、どこに着くかな。着くところを、タップしてね。');
    }
    function tap(x, y){
      if (busy || !api0.playing) return;
      busy = true;
      /* the last walk's「back to the start」is for that walk only: left running, it
         pulled the next walk back to the start half way along */
      const mine = ++back;
      clear(g.marks);
      guess = [x, y];
      g.marks.append(svg('text', { x: x * CELL + CELL / 2, y: y * CELL + CELL * .5, 'text-anchor': 'middle', 'font-size': 30, class: 'mc-pin' }, '📍'));
      Sound.sfx.place();
      walk(api0, f, g, plan.prog, (res, pos) => {
        busy = false;
        if (pos[0] === x && pos[1] === y){ api0.done('ぴったり、当たり！'); return; }
        const n = api0.miss();
        api0.hint('ここに ついたね。もういちど タップしよう', 'ここに、着いたね。もう一度、タップしよう。', 200);
        if (n >= 2) api0.helped();
        if (n >= 3) pulse($('.mc-cell[data-x="' + plan.end[0] + '"][data-y="' + plan.end[1] + '"]', g.s));
        api0.later(() => { if (mine === back) g.at(f.start[0], f.start[1]); }, 1500);
      });
    }
    return { kind: 'predict', render, end: plan.end, prog: plan.prog, tap, solve(){ tap(plan.end[0], plan.end[1]); } };
  }
  /** two ways to the berry: which is fewer steps? */
  const WAYS = [
    { n: 5, start: [0, 2], goal: [4, 2], a: 'rrrr', b: 'uurrrrdd' },
    { n: 5, start: [0, 4], goal: [3, 1], a: 'uuurrr', b: 'rrrruuul' },
    { n: 5, start: [0, 4], goal: [2, 0], a: 'uuuurr', b: 'rrrruuuull' },
    { n: 5, start: [0, 0], goal: [3, 2], a: 'rrrdd', b: 'ddddrrruu' },
    // the shorter one with more corners, or going round too: a straight look is not enough
    { n: 5, start: [0, 4], goal: [3, 1], a: 'ururur', b: 'rrrruuul' },
    { n: 5, start: [0, 3], goal: [4, 3], a: 'urrrrd', b: 'uuurrrrddd' },
    { n: 5, start: [0, 1], goal: [3, 3], a: 'drrrd', b: 'urrrrdddl' },
    { n: 5, start: [0, 4], goal: [4, 2], a: 'rrruru', b: 'uuuurrrrdd' },
    { n: 5, start: [1, 4], goal: [1, 0], a: 'uuuu', b: 'luuuur' }
  ];
  function shortQ(not){                   // `not`: the ways already asked about
    const w = pick(WAYS.filter(x => x !== not)), flip = chance(.5);
    const fx = x => flip ? w.n - 1 - x : x, fd = d => flip ? ({ l: 'r', r: 'l' }[d] || d) : d;
    const f = { n: w.n, start: [fx(w.start[0]), w.start[1]], goal: [fx(w.goal[0]), w.goal[1]], rocks: new Set() };
    const routes = shuffle([w.a, w.b].map(r => r.split('').map(fd)));
    const right = routes[0].length < routes[1].length ? 0 : 1;
    const COLORS = ['var(--c-blue)', 'var(--c-orange)'];
    const h = hero();
    let api0, g;
    function routePath(r, k){
      let [x, y] = f.start;
      const off = k ? 6 : -6, pts = [[x, y]];
      r.forEach(d => { x += DIRS[d][0]; y += DIRS[d][1]; pts.push([x, y]); });
      return { pts, d: pts.map(([px, py], i) => (i ? 'L' : 'M') + (px * CELL + CELL / 2 + off) + ' ' + (py * CELL + CELL / 2 + off)).join(' ') };
    }
    function render(api){
      api0 = api;
      g = gridSVG(f, h);
      routes.forEach((r, k) => g.trail.append(svg('path', { d: routePath(r, k).d, fill: 'none', stroke: COLORS[k], 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .85 })));
      api.stage.append(el('div.mc-gridwrap', null, g.s));
      api.prompt('どっちの みちが ちかい？（すくない ほすう）', '青い道と、オレンジの道。木の実まで、歩く数が少ないのは、どっちかな。');
      api.pick([{ label: '🔵 あおの みち' }, { label: '🟠 オレンジの みち' }], right, {
        then(){ numberSteps(); api0.done('青は、' + poKana(routes[0].length) + '。オレンジは、' + poKana(routes[1].length) + '。' + (right ? 'オレンジ' : '青') + 'が、近いね！'); },
        hint(n){ if (n === 1){ api0.hint('あるく かずを かいたよ。かぞえて みよう', '歩く数を、書いたよ。数えてみよう。'); numberSteps(); } if (n === 2){ api0.helped(); api0.hint('さいごの すうじを くらべよう。ちいさい ほうが ちかいよ', '最後の数字を、くらべよう。小さいほうが、近いよ。'); } }
      });
    }
    function numberSteps(){
      clear(g.marks);
      routes.forEach((r, k) => routePath(r, k).pts.slice(1).forEach(([x, y], i) => {
        const cx = x * CELL + CELL / 2 + (k ? 14 : -14), cy = y * CELL + CELL / 2 + (k ? 14 : -14);
        g.marks.append(svg('circle', { cx, cy, r: 11, fill: COLORS[k], stroke: '#fff', 'stroke-width': 2 }),
          svg('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#fff' }, String(i + 1)));
      }));
    }
    return { kind: 'short', render, right, routes, way: w, solve(){ Labs._test.choose(right); } };
  }

  const steps = [
    { t: 'どこに いる？', d: 'うえ・した・となり・あいだ・みぎ・ひだり', ico: '📦', say: 'どこにいる',
      make(){
        const room = shuffle([0, 1, 2, 3]);
        return [putQ('room', room[0]), putQ('room', room[1]), putQ('row', chance(.5) ? 0 : 1), whereQ(chance(.5) ? 'room' : 'row'), putQ('row')];
      } },
    { t: 'やじるしで すすもう', d: 'カードを ならべて きのみまで', ico: '➡️', say: '矢印で進もう',
      make: () => [arrowsQ(4, 3, 3, 0), arrowsQ(4, 3, 5, 0), arrowsQ(5, 4, 6, 1), arrowsQ(5, 4, 7, 2), arrowsQ(5, 5, 8, 3)] },
    { t: 'みちを よもう', d: 'どこに つく？ どっちが ちかい？', ico: '🗺️', say: '道を読もう',
      make(){ const first = shortQ(); return [predictQ(), first, predictQ(), shortQ(first.way), predictQ()]; } }
  ];

  return {
    id: 'michi', world: 'umi', ico: '🧭', name: 'すすめ！ ポケモン',
    say: 'すすめ、ポケモン！上、下、隣、間。それから、やじるしで、ポケモンを歩かせるよ。段階を選んでね。',
    lead: 'ポケモンを 「はこの うえ」に おいたり、やじるしで あるかせたり しよう',
    adult: 'おうちのかたへ：1年生の「前後・左右・上下など方向や位置の言葉」を、ほかの物との関係（はこの うえ・2ひきの あいだ）で言う、矢印を並べて歩かせて直す、並んだ矢印から着く場所を読む、で扱います。「みぎ・ひだり」はいつも画面の（お子さんから見た）向きです。向かい合った人の左右は8〜9歳ごろまで難しいためです。段階ごとにポケモンが1匹いて、その段階を1回最後まで終えると（ヒントを使っていても）仲間になります。5問中4問をヒントなしでできると「じぶんで できた」の印が付きます。星には入りません。',
    steps,
    _q: { putQ, whereQ, arrowsQ, predictQ, shortQ, shortest, distances, cardsOf }
  };
})();
