/* ===========================================================
   89 — いろいたで かたちづくり (turning and fitting 色板)
   =========================================================== */
'use strict';

/* かたち L3「かたちづくり」 hands the child pieces already the right way round and
   draws each piece's outline in the hole: it is matching. The 1年生「かたちづくり」
   is the step after: the same right-angled 色板 again and again, turned until it
   fits, into a shape with no lines drawn in — the child finds where the lines go.
   Composing shapes develops from trial and error toward placing by sides and
   corners and then by units of several pieces (Clements, Wilson & Sarama 2004),
   and teaching along that path worked in a randomised trial (Clements et al. 2019).

   Every square of the board is four quarter-triangles (N, E, S, W, meeting at its
   centre). A 色板 covers two neighbouring quarters of one square; the shape is a
   set of quarters. So any way of tiling the shape is right — not just the one it
   was drawn from — and a piece that would stick out or lie on another is simply
   not taken: it shows red where it would have gone, and goes back.

   だんかい1 keeps the lines and only asks for turning; だんかい2 takes the lines
   away; だんかい3 moves one piece to turn one shape into another, then counts the
   pieces (the same 広さ said as a number, as in はかる). */
const LabIroita = (() => {
  const C = 12;
  const ORDER = ['tl', 'tr', 'br', 'bl'];           // a quarter turn clockwise each
  const QUARTERS = { tl: ['N', 'W'], tr: ['N', 'E'], br: ['E', 'S'], bl: ['S', 'W'] };
  const PIECE_COLORS = ['var(--c-red)', 'var(--c-blue)', 'var(--c-orange)', 'var(--c-green)'];

  /* the shapes, as one way of tiling them: [x, y, which corner is the right angle] */
  const SHAPES = {
    shikaku: { name: 'しかく', say: '四角', p: [[0, 0, 'tl'], [0, 0, 'br']] },
    yama: { name: 'やま', say: '山', p: [[0, 0, 'br'], [1, 0, 'bl']] },
    heikou: { name: 'ななめの しかく', say: '斜めの四角', p: [[0, 0, 'br'], [1, 0, 'tl']] },
    naga: { name: 'ながしかく', say: '長四角', p: [[0, 0, 'tl'], [0, 0, 'br'], [1, 0, 'tl'], [1, 0, 'br']] },
    oosan: { name: 'おおきな さんかく', say: '大きな三角', p: [[0, 0, 'bl'], [0, 1, 'tl'], [0, 1, 'br'], [1, 1, 'bl']] },
    hishi: { name: 'ひしがた', say: 'ひし形', p: [[0, 0, 'br'], [1, 0, 'bl'], [0, 1, 'tr'], [1, 1, 'tl']] },
    ouchi: { name: 'おうち', say: 'おうち', p: [[0, 0, 'br'], [1, 0, 'bl'], [0, 1, 'tl'], [0, 1, 'br'], [1, 1, 'tl'], [1, 1, 'br']] },
    yotto: { name: 'ヨット', say: 'ヨット', p: [[1, 0, 'bl'], [0, 1, 'tr'], [1, 1, 'tl'], [1, 1, 'br'], [2, 1, 'tl']] },
    sakana: { name: 'さかな', say: '魚', p: [[0, 0, 'br'], [1, 0, 'bl'], [0, 1, 'tr'], [1, 1, 'tl'], [2, 0, 'br'], [2, 1, 'tr']] },
    kaidan: { name: 'かいだん', say: '階段', p: [[0, 0, 'bl'], [0, 1, 'tl'], [0, 1, 'br'], [1, 1, 'bl'], [1, 1, 'tr']] }
  };

  const qkey = (x, y, q) => x + ',' + y + ',' + q;
  const quartersOf = ([x, y, o]) => QUARTERS[o].map(q => qkey(x, y, q));
  const covers = pieces => { const s = new Set(); pieces.forEach(p => quartersOf(p).forEach(k => s.add(k))); return s; };
  /** the same shape wherever it sits on the board */
  function norm(set){
    const xs = [], ys = [];
    set.forEach(k => { const [x, y] = k.split(','); xs.push(+x); ys.push(+y); });
    const mx = Math.min.apply(null, xs), my = Math.min.apply(null, ys);
    return Array.from(set).map(k => { const [x, y, q] = k.split(','); return (x - mx) + ',' + (y - my) + ',' + q; }).sort().join(' ');
  }
  function corners(x, y){
    const X = x * C, Y = y * C;
    return { tl: [X, Y], tr: [X + C, Y], br: [X + C, Y + C], bl: [X, Y + C], c: [X + C / 2, Y + C / 2] };
  }
  function piecePoints([x, y, o]){
    const k = corners(x, y);
    const tri = { tl: [k.tl, k.tr, k.bl], tr: [k.tl, k.tr, k.br], br: [k.tr, k.br, k.bl], bl: [k.tl, k.br, k.bl] }[o];
    return tri.map(p => p.join(',')).join(' ');
  }
  function quarterPoints(key){
    const [x, y, q] = key.split(','), k = corners(+x, +y);
    const tri = { N: [k.tl, k.tr, k.c], E: [k.tr, k.br, k.c], S: [k.br, k.bl, k.c], W: [k.bl, k.tl, k.c] }[q];
    return tri.map(p => p.join(',')).join(' ');
  }
  const turn = o => ORDER[(ORDER.indexOf(o) + 1) % 4];
  /** the three sides of a 色板, each as the pair of grid points it joins */
  function edgesOf([x, y, o]){
    const k = { tl: [x, y], tr: [x + 1, y], br: [x + 1, y + 1], bl: [x, y + 1] };
    const tri = { tl: ['tl', 'tr', 'bl'], tr: ['tl', 'tr', 'br'], br: ['tr', 'br', 'bl'], bl: ['tl', 'br', 'bl'] }[o].map(n => k[n].join(','));
    return [[tri[0], tri[1]], [tri[1], tri[2]], [tri[0], tri[2]]].map(e => e.slice().sort().join('-'));
  }
  const bounds = pieces => {
    const xs = pieces.map(p => p[0]), ys = pieces.map(p => p[1]);
    return { x0: Math.min.apply(null, xs), y0: Math.min.apply(null, ys), x1: Math.max.apply(null, xs), y1: Math.max.apply(null, ys) };
  };

  /** a small picture of one 色板, for the tray */
  function pieceIcon(o, color){
    return svg('svg', { viewBox: `-1 -1 ${C + 2} ${C + 2}`, class: 'ir-icon' },
      svg('polygon', { points: piecePoints([0, 0, o]), fill: color, stroke: 'var(--ink)', 'stroke-width': .7, 'stroke-linejoin': 'round' }));
  }

  /* =============== one puzzle ===============
     mode 'lines'  — the shape with each piece's outline drawn in
     mode 'shadow' — the shape alone
     mode 'move'   — the pieces already down as another shape; move one to make
                     the おてほん, then say how many pieces */
  function puzzle(shapeId, mode){
    const shape = SHAPES[shapeId];
    const solution = shape.p.map(p => p.slice());
    const target = covers(solution);
    let placed = [], tray = [], sel = 0, rejects = 0, s, boardG, ghostG, redG, lineG, trayEl, api0, finished = false;
    let start = null, goalNorm = norm(target), view;

    if (mode === 'move'){
      start = moveOne(solution);
      placed = start.map((p, i) => ({ p: p.slice(), color: PIECE_COLORS[i % 2] }));
      const b = bounds(start.concat(solution));
      view = { x0: b.x0 - 1, y0: b.y0 - 1, x1: b.x1 + 1, y1: b.y1 + 1 };
    } else {
      tray = shuffle(solution).map((p, i) => {
        let o = pick(ORDER);
        if (mode === 'lines' && o === p[2]) o = turn(o);   // never handed over the right way round
        return { o, color: PIECE_COLORS[i % 2] };
      });
      const b = bounds(solution);
      view = { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 };
    }

    function render(api){
      api0 = api;
      const vw = (view.x1 - view.x0 + 1) * C, vh = (view.y1 - view.y0 + 1) * C;
      s = svg('svg', { viewBox: `${view.x0 * C - 2} ${view.y0 * C - 2} ${vw + 4} ${vh + 4}`, class: 'ir-board' + (mode === 'move' ? ' ir-free' : '') });
      const bg = svg('rect', { x: view.x0 * C - 2, y: view.y0 * C - 2, width: vw + 4, height: vh + 4, fill: 'transparent', class: 'ir-bg' });
      s.append(bg);
      if (mode === 'move'){
        for (let x = view.x0; x <= view.x1; x++) for (let y = view.y0; y <= view.y1; y++)
          s.append(svg('rect', { x: x * C + .4, y: y * C + .4, width: C - .8, height: C - .8, rx: 1, fill: 'none', stroke: 'var(--card-edge)', 'stroke-width': .35, 'pointer-events': 'none' }));
      } else {
        s.append(silhouette('var(--ink-faint)', .55, 'ir-shadow'));
      }
      lineG = svg('g', { 'pointer-events': 'none' });
      boardG = svg('g'); ghostG = svg('g', { 'pointer-events': 'none' }); redG = svg('g', { 'pointer-events': 'none' });
      s.append(lineG, boardG, ghostG, redG);
      if (mode === 'lines') drawLines(solution);
      bg.addEventListener('click', e => tapBoard(e));
      trayEl = el('div.ir-tray');
      const parts = [s];
      if (mode === 'move') parts.unshift(el('div.ir-goal', null, el('span', { text: 'おてほん' }), goalPicture()));
      api.stage.append(el('div.ir-wrap', null, ...parts), trayEl);
      if (mode === 'move') api.controls.append(el('button.btn.ir-reset', { type: 'button',
        onclick(){ Sound.sfx.tap(); placed = start.map((p, i) => ({ p: p.slice(), color: PIECE_COLORS[i % 2] })); tray = []; draw(); } }, '↩️ もとに もどす'));
      draw();
      if (mode === 'lines') api.prompt('いろいたを まわして ' + shape.name + 'に はめよう',
        'したの色板をタップすると、くるっと回るよ。向きを合わせて、' + shape.say + 'の形に、はめよう。');
      else if (mode === 'shadow') api.prompt('いろいたで ' + shape.name + 'を つくろう（' + solution.length + 'まい）',
        '色板、' + numKana(solution.length) + 'まいで、' + shape.say + 'を作ろう。線はないよ。どこに置けるかな。');
      else api.prompt('1まい うごかして おてほんの ' + shape.name + 'に しよう',
        '色板を一枚だけ動かして、お手本の' + shape.say + 'にしよう。置いてある色板をタップすると、取れるよ。');
    }
    /* one flat shape: the quarters are solid and the group is see-through, so the
       joins between them do not show — a line drawn in would give the answer away */
    function silhouette(color, opacity, cls){
      const g = svg('g', { opacity, class: cls, 'pointer-events': 'none' });
      target.forEach(k => g.append(svg('polygon', { points: quarterPoints(k), fill: color, stroke: color, 'stroke-width': .5, 'stroke-linejoin': 'round' })));
      return g;
    }
    function goalPicture(){
      const b = bounds(solution);
      const g = svg('svg', { viewBox: `${b.x0 * C - 1} ${b.y0 * C - 1} ${(b.x1 - b.x0 + 1) * C + 2} ${(b.y1 - b.y0 + 1) * C + 2}`, class: 'ir-goalpic' });
      g.append(silhouette('var(--c-purple)', .75, 'ir-goalshape'));
      return g;
    }
    function drawLines(pieces){
      clear(lineG);
      pieces.forEach(p => lineG.append(svg('polygon', { points: piecePoints(p), fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': .6, 'stroke-dasharray': '1.6 1.1', 'stroke-linejoin': 'round', class: 'ir-line' })));
    }
    function draw(){
      clear(boardG);
      placed.forEach((pc, i) => {
        const poly = svg('polygon', { points: piecePoints(pc.p), fill: pc.color, stroke: 'var(--ink)', 'stroke-width': .6, 'stroke-linejoin': 'round', class: 'ir-piece', 'data-i': String(i) });
        poly.addEventListener('click', e => { e.stopPropagation(); lift(i); });
        poly.setAttribute('role', 'button'); poly.setAttribute('tabindex', '0'); poly.setAttribute('aria-label', 'おいた いろいたを とる');
        keyPress(poly);
        boardG.append(poly);
      });
      clear(trayEl);
      if (sel >= tray.length) sel = Math.max(0, tray.length - 1);
      tray.forEach((t, i) => trayEl.append(el('button.btn.ir-trayp' + (i === sel ? '.selected' : ''), {
        type: 'button', dataset: Object.assign({ i: String(i), o: t.o }, i === sel ? { repeat: 'turn' + i } : {}), 'aria-label': 'いろいた' + (i === sel ? '　もういちど タップで まわる' : ''),
        onclick(){
          if (i === sel){ t.o = turn(t.o); Sound.sfx.tap(); }
          else { sel = i; Sound.sfx.tap(); }
          draw();
        } }, pieceIcon(t.o, t.color))));
      if (tray.length) trayEl.append(el('span.ir-trayhint', { text: 'えらんだ いろいたを もういちど タップすると まわるよ' }));
    }
    function cellAt(e){
      const pt = s.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const m = s.getScreenCTM();
      const p = m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
      return [Math.floor(p.x / C), Math.floor(p.y / C)];
    }
    function tapBoard(e){
      if (finished || UI.echo()) return;
      const [x, y] = cellAt(e);
      put(x, y);
    }
    /** the chosen 色板 into square (x, y), as it is turned now */
    function put(x, y){
      if (finished) return false;
      const t = tray[sel];
      if (!t){ mode === 'move' ? api0.note('おいてある いろいたを タップすると とれるよ', '置いてある色板をタップすると、取れるよ。')
        : api0.note('したの いろいたを えらんでね', '下の色板を選んでね。'); return false; }
      api0.note(null);
      const p = [x, y, t.o];
      const mine = quartersOf(p), taken = covers(placed.map(z => z.p));
      const inView = x >= view.x0 && x <= view.x1 && y >= view.y0 && y <= view.y1;
      const fits = inView && mine.every(k => !taken.has(k) && (mode === 'move' || target.has(k)));
      if (!fits){ reject(p, inView && mine.some(k => taken.has(k))); return false; }
      placed.push({ p, color: t.color });
      tray.splice(sel, 1);
      Sound.sfx.place();
      clear(ghostG);
      draw();
      check();
      return true;
    }
    function lift(i){
      if (finished) return;
      api0.note(null);               // it said to do just this
      const pc = placed.splice(i, 1)[0];
      tray.push({ o: pc.p[2], color: pc.color });
      sel = tray.length - 1;
      Sound.sfx.tap();
      draw();
    }
    /* where it would have gone, in red, for a moment; the hints come from the second */
    function reject(p, onTop){
      rejects++;
      redG.append(svg('polygon', { points: piecePoints(p), fill: 'var(--c-red)', opacity: .45, stroke: 'var(--c-red)', 'stroke-width': .6, class: 'ir-reject' }));
      api0.later(() => clear(redG), 800);
      if (rejects < 2){ Sound.sfx.wrong();
        onTop ? api0.hint('ほかの いろいたと かさなっちゃうね', 'ほかの色板と、重なっちゃうね。')
          : api0.hint('はみだしちゃうね。まわして みよう', 'はみ出しちゃうね。回してみよう。'); return; }
      const n = api0.miss();
      hint(n);
    }
    /* a 色板 that still fits: one from the drawing if it is free, otherwise any
       that fits the part still empty (the child may have tiled it another way) */
    function nextPiece(){
      const taken = covers(placed.map(z => z.p));
      const free = q => target.has(q) && !taken.has(q);
      const drawn = solution.find(p => quartersOf(p).every(free));
      if (drawn) return drawn;
      for (const k of target){
        if (taken.has(k)) continue;
        const [x, y] = k.split(',').map(Number);
        const o = ORDER.find(o => quartersOf([x, y, o]).every(free));
        if (o) return [x, y, o];
      }
      return null;
    }
    function hint(n){
      if (n === 1){ api0.hint('とがった ところの むきを よく みてね', 'とがったところの向きを、よく見てね。'); return; }
      if (mode === 'move'){ api0.helped(); showWant(); api0.hint('ひかって いる ところに おいて みよう', '光っているところに、置いてみよう。'); return; }
      const one = nextPiece();
      if (!one){ if (n === 2) api0.hint('おいた いろいたを ひとつ とって みよう', '置いた色板を、一つ取ってみよう。'); return; }
      if (n === 2){
        api0.helped();
        if (mode === 'shadow'){ lineG.append(svg('polygon', { points: piecePoints(one), fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': .7, 'stroke-dasharray': '1.6 1.1', 'stroke-linejoin': 'round', class: 'ir-line' })); api0.hint('せんを 1ぽん かいたよ。ここに はまる むきを さがそう', '線を一本、描いたよ。ここに、はまる向きを探そう。'); }
        else { ghostG.append(svg('polygon', { points: piecePoints(one), fill: 'var(--good)', opacity: .35, class: 'ir-ghost' })); api0.hint('この むきで ここに おいて みよう', 'この向きで、ここに置いてみよう。'); }
      } else if (n === 4){
        clear(ghostG);
        ghostG.append(svg('polygon', { points: piecePoints(one), fill: 'var(--good)', opacity: .35, class: 'ir-ghost' }));
        api0.hint('この むきで ここに おいて みよう', 'この向きで、ここに置いてみよう。');
      } else if (n === 6 && mode === 'shadow'){
        drawLines(solution);
        api0.hint('せんを ぜんぶ かいたよ', '線を、全部描いたよ。');
      }
    }
    function check(){
      const have = covers(placed.map(z => z.p));
      const good = mode === 'move' ? !tray.length && norm(have) === goalNorm
        : have.size === target.size && Array.from(target).every(k => have.has(k));
      if (good){ finish(); return; }
      if (mode === 'move' && !tray.length){
        const n = api0.miss();
        api0.hint('おてほんと くらべて みよう。ちがう ところは どこかな', 'お手本と、比べてみよう。違うところは、どこかな。');
        if (n >= 2){
          api0.helped();
          showWant();
        }
      }
    }
    /** where the おてほん has a piece and the board has none */
    function showWant(){
      const have = covers(placed.map(z => z.p));
      const want = solution.find(p => !quartersOf(p).every(k => have.has(k)));
      clear(ghostG);
      if (want) ghostG.append(svg('polygon', { points: piecePoints(want), fill: 'var(--good)', opacity: .35, class: 'ir-ghost' }));
    }
    function finish(){
      finished = true;
      // the shape is what is counted now: put back to the start, it could not be mended any more
      const again = $('.ir-reset', api0.controls);
      if (again) again.remove();
      clear(ghostG);
      if (mode !== 'move'){ api0.done(shape.say + 'が、できた！'); return; }
      Sound.sfx.correct();
      api0.prompt(shape.name + 'が できた！ いろいたは なんまい？', shape.say + 'が、できたね。色板は、何枚、使ったかな。');
      api0.ask(solution.length, {
        label: 'いろいた なんまい？', max: 10,
        right: '色板、' + numKana(solution.length) + 'まい！',
        hint(n){ if (n <= 2) api0.hint('いろいたを ひとつずつ かぞえよう', '色板を、一つずつ数えよう。'); if (n === 1) number(); }
      });
    }
    function number(){
      placed.forEach((pc, i) => {
        const [x, y, o] = pc.p, k = corners(x, y);
        const at = { tl: [k.tl[0] + C * .3, k.tl[1] + C * .38], tr: [k.tr[0] - C * .3, k.tr[1] + C * .38], br: [k.br[0] - C * .3, k.br[1] - C * .18], bl: [k.bl[0] + C * .3, k.bl[1] - C * .18] }[o];
        boardG.append(svg('text', { x: at[0], y: at[1], 'text-anchor': 'middle', 'font-size': 4.2, 'font-weight': 800, fill: 'var(--card)', 'pointer-events': 'none' }, String(i + 1)));
      });
    }

    return { kind: mode, render, shape: shapeId,
      get placed(){ return placed.map(z => z.p.slice()); },
      get tray(){ return tray.map(t => t.o); },
      select(i){ sel = i; draw(); }, rotate(){ if (tray[sel]){ tray[sel].o = turn(tray[sel].o); draw(); } },
      put, lift,
      /** the way a child would: pick up what is not in the おてほん, put the pieces where it has them */
      solve(api){
        if (mode === 'move'){
          const have = () => covers(placed.map(z => z.p));
          // take up every piece that is not part of the solution, then lay the missing ones
          for (let i = placed.length - 1; i >= 0; i--){
            const p = placed[i].p;
            if (!solution.some(q => q[0] === p[0] && q[1] === p[1] && QUARTERS[q[2]].every(x => QUARTERS[p[2]].includes(x)))) lift(i);
          }
          solution.filter(p => !quartersOf(p).every(k => have().has(k))).forEach(p => {
            sel = 0; tray[0].o = p[2]; put(p[0], p[1]);
          });
          if (finished) Labs._test.key(solution.length);
          return;
        }
        solution.forEach(p => {
          if (finished || quartersOf(p).every(k => covers(placed.map(z => z.p)).has(k))) return;
          sel = 0; tray[0].o = p[2]; put(p[0], p[1]);
        });
        void api;
      } };
  }

  /* だんかい3's start: the おてほん with one piece moved to somewhere next to the rest */
  function moveOne(solution){
    for (let guard = 0; guard < 200; guard++){
      const i = ri(0, solution.length - 1);
      const rest = solution.filter((_, j) => j !== i);
      const taken = covers(rest);
      const sides = new Set();
      rest.forEach(p => edgesOf(p).forEach(e => sides.add(e)));
      const opts = [];
      const b = bounds(solution);
      for (let x = b.x0 - 1; x <= b.x1 + 1; x++) for (let y = b.y0 - 1; y <= b.y1 + 1; y++) ORDER.forEach(o => {
        const p = [x, y, o], q = quartersOf(p);
        if (q.some(k => taken.has(k))) return;
        // a whole side against the rest, not just a corner
        if (!edgesOf(p).some(e => sides.has(e))) return;
        const out = covers(rest.concat([p]));
        if (norm(out) === norm(covers(solution))) return;   // that would already be the おてほん
        opts.push(p);
      });
      if (opts.length) return rest.concat([pick(opts)]);
    }
    return solution.slice(1).concat([[solution[0][0] + 3, solution[0][1], solution[0][2]]]);
  }

  const steps = [
    { t: 'まわして はめよう', d: 'せんの ある かたちに はめる', ico: '🔄', say: '回してはめよう',
      make: () => shuffle(['shikaku', 'yama', 'heikou']).concat(shuffle(['naga', 'oosan'])).map(id => puzzle(id, 'lines')) },
    { t: 'かげ だけ', d: 'せんの ない かたちを つくる', ico: '🌓', say: '影だけ',
      make: () => [pick(['shikaku', 'yama', 'heikou']), 'oosan', pick(['hishi', 'naga']), pick(['ouchi', 'yotto']), pick(['sakana', 'kaidan'])].map(id => puzzle(id, 'shadow')) },
    { t: '1まい うごかすと？', d: 'かたちを かえて、なんまいか かぞえる', ico: '✨', say: '一枚動かすと',
      make: () => shuffle(['oosan', 'hishi', 'naga', 'ouchi', 'yotto', 'sakana', 'kaidan']).slice(0, 5).map(id => puzzle(id, 'move')) }
  ];

  return {
    id: 'iroita', world: 'mori', ico: '🔶', name: 'いろいたで かたちづくり',
    say: '色板で、形づくり。三角の色板を、回して、いろいろな形を作るよ。段階を選んでね。',
    lead: 'さんかくの いろいたを まわして、いろいろな かたちを つくるよ',
    adult: 'おうちのかたへ：1年生の「かたちづくり」で使う直角二等辺三角形の色板です。向きを変える・線のない形の中の線を見つける・1枚動かして形を変える、を練習します。段階ごとにポケモンが1匹いて、その段階を1回最後まで終えると（ヒントを使っていても）仲間になります。5問中4問をヒントなしでできると「じぶんで できた」の印が付きます。星には入りません。',
    steps, SHAPES,
    _q: { puzzle, moveOne, covers, norm }
  };
})();
