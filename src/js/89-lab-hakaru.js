/* ===========================================================
   89 — はかって くらべよう (measuring with a unit)
   =========================================================== */
'use strict';

/* おおきさ くらべ asks which is longer or holds more by looking. 1年生 then asks
   for the other half of measuring: carrying a length over on a tape when the two
   cannot be put side by side (間接比較), and saying a length as so many of one unit
   (任意単位 — 「つみき 5こぶん」), for 長さ, 広さ and かさ.

   Laying units end to end without gaps or overlaps is what young children find
   hard (Van den Heuvel-Panhuizen et al. 2011, 308 kindergartners; Kamii & Clark
   1997), so here the child lays the blocks, a gap or an overlap turns red, and
   nothing snaps the row together for them beyond a small magnet for a finger.
   For 広さ the first move is to put one sheet on the other (4〜6歳 judge areas
   better when they can superimpose, Yuzawa et al. 2000); when that does not
   decide it, the squares are counted. かさ is poured into the same small cup. */
const LabHakaru = (() => {
  const U = 10;                                  // one unit, in SVG units
  const COLORS = ['var(--c-red)', 'var(--c-blue)', 'var(--c-green)', 'var(--c-purple)', 'var(--c-orange)'];

  function svgPoint(s, e){
    const pt = s.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const m = s.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  }
  /** one of the child's Pokémon for the picture, or null */
  function mon(){
    const t = typeof ownPokemonThing === 'function' ? ownPokemonThing() : null;
    return t && t.img ? t : null;
  }
  const flash = n => { if (!n) return; n.classList.remove('hk-flash'); void n.getBoundingClientRect(); n.classList.add('hk-flash'); };

  /* ================= だんかい1: うつして くらべよう =================
     A post standing up and a ribbon lying down, about the same length. They
     cannot be moved. Tapping one lays a tape along it and cuts it there; tapping
     the other carries the tape over, and the end that sticks out (or the part of
     the ribbon left uncovered) shows which is longer. */
  function tapeQ(){
    let a, b;
    do { a = ri(32, 54); b = a + (chance(.5) ? 1 : -1) * ri(4, 7); } while (b < 30 || b > 60);
    const V = { id: 'v', len: a, x: 16, y0: 66, color: COLORS[1], name: 'たての ぼう', say: '縦の棒' };
    const H = { id: 'h', len: b, x0: 36, y: 60, color: COLORS[0], name: 'よこの ぼう', say: '横の棒' };
    const right = a > b ? 0 : 1;
    let tape = null, s, tapeG;

    function render(api){
      s = svg('svg', { viewBox: '0 0 110 72', class: 'hk-svg hk-tape' });
      tapeG = svg('g');
      const post = svg('g', { class: 'hk-obj', 'data-obj': 'v' },
        svg('rect', { x: V.x - 9, y: V.y0 - V.len - 4, width: 20, height: V.len + 8, fill: 'transparent' }),
        svg('rect', { x: V.x, y: V.y0 - V.len, width: 5, height: V.len, rx: 1.2, fill: V.color }));
      const lie = svg('g', { class: 'hk-obj', 'data-obj': 'h' },
        svg('rect', { x: H.x0 - 4, y: H.y - 9, width: H.len + 8, height: 20, fill: 'transparent' }),
        svg('rect', { x: H.x0, y: H.y, width: H.len, height: 5, rx: 1.2, fill: H.color }));
      s.append(svg('rect', { x: 0, y: 66, width: 110, height: 6, fill: 'var(--card-edge)', opacity: .5 }), post, lie, tapeG);
      tappable(post, () => lay(V, api)); post.setAttribute('aria-label', 'たての ぼう');
      tappable(lie, () => lay(H, api)); lie.setAttribute('aria-label', 'よこの ぼう');
      api.stage.append(s, el('div.hk-note', { text: 'ぼうを タップすると テープを あてるよ' }));
      api.prompt('たての ぼうと よこの ぼう、どっちが ながい？',
        '縦の棒と、横の棒、どっちが長い？動かせないから、棒をタップして、テープで比べよう。');
      api.pick([
        { node: svg('svg', { viewBox: '0 0 20 40', class: 'hk-pickicon' }, svg('rect', { x: 8, y: 2, width: 5, height: 36, rx: 1.2, fill: V.color })), label: 'たて' },
        { node: svg('svg', { viewBox: '0 0 40 20', class: 'hk-pickicon' }, svg('rect', { x: 2, y: 8, width: 36, height: 5, rx: 1.2, fill: H.color })), label: 'よこ' }
      ], right, {
        right: (right === 0 ? '縦の棒' : '横の棒') + 'のほうが、長いね！',
        hint(n){
          if (n === 1){ api.hint('テープで くらべよう。ぼうを タップしてね', 'テープで比べよう。棒をタップしてね。'); $$('.hk-obj', s).forEach(flash); }
          if (n === 2){ api.helped();
            /* the one the tape is cut from first, then the other: what is said is what the
               other one shows. Always たて first, a tape cut from よこ said the opposite. */
            const first = tape && tape.from === 'h' ? H : V, then = first === V ? H : V;
            first.len > then.len ? api.hint('テープを あてて みるね。はみだしたら、その ぼうの ほうが みじかいよ', 'テープを、当ててみるね。はみ出したら、その棒のほうが、短いよ。')
            : api.hint('テープを あてて みるね。たりなかったら、その ぼうの ほうが ながいよ', 'テープを、当ててみるね。足りなかったら、その棒のほうが、長いよ。'); lay(first, api, true); api.later(() => lay(then, api, true), 900); }
        }
      });
    }
    /* the tape is cut to the first one it touched; laid on the other it shows
       what sticks out or what is left over */
    function lay(o, api, quiet){
      if (!tape) tape = { len: o.len, from: o.id };
      clear(tapeG);
      const over = tape.len - o.len;
      if (o.id === 'v'){
        /* from the ground up, as the tape is laid along the horizontal one from its
           left end: it used to be drawn from the top of the tape, so it stood off the
           ground by what stuck out, ends no longer together, and looked as short as
           the post. The part over the top is red. */
        const top = V.y0 - tape.len, fit = Math.min(tape.len, o.len);
        tapeG.append(svg('rect', { x: V.x + 7, y: V.y0 - fit, width: 4, height: fit, fill: 'var(--star)', opacity: .9 }));
        if (over > 0) tapeG.append(svg('rect', { x: V.x + 7, y: top, width: 4, height: over, fill: 'var(--c-red)', class: 'hk-over' }));
        if (over < 0) tapeG.append(svg('rect', { x: V.x - 1, y: V.y0 - o.len, width: 7, height: -over, fill: 'none', stroke: 'var(--c-orange)', 'stroke-width': 1.2, 'stroke-dasharray': '2 1.4', class: 'hk-short' }));
      } else {
        tapeG.append(svg('rect', { x: H.x0, y: H.y - 6, width: Math.min(tape.len, o.len), height: 4, fill: 'var(--star)', opacity: .9 }));
        if (over > 0) tapeG.append(svg('rect', { x: H.x0 + o.len, y: H.y - 6, width: over, height: 4, fill: 'var(--c-red)', class: 'hk-over' }));
        if (over < 0) tapeG.append(svg('rect', { x: H.x0 + tape.len, y: H.y - 1, width: -over, height: 7, fill: 'none', stroke: 'var(--c-orange)', 'stroke-width': 1.2, 'stroke-dasharray': '2 1.4', class: 'hk-short' }));
      }
      Sound.sfx.place();
      const note = $('.hk-note', api.stage);
      if (o.id === tape.from){
        note.textContent = '✂️ ' + o.name + 'の ながさに テープを きったよ。もう ひとつに あてよう';
        if (!quiet) api.say('テープを、' + o.say + 'の長さに切ったよ。もう一つの棒に、当ててみよう。');
      } else if (over > 0){
        note.textContent = 'テープが はみだした！ ' + o.name + 'の ほうが みじかい';
        if (!quiet) api.say('テープがはみ出したね。' + o.say + 'のほうが短いよ。');
      } else {
        note.textContent = 'テープが たりない！ ' + o.name + 'の ほうが ながい';
        if (!quiet) api.say('テープが足りないね。' + o.say + 'のほうが長いよ。');
      }
    }
    return { kind: 'tape', render, right,
      solve(api){ lay(V, api, true); lay(H, api, true); Labs._test.choose(right); } };
  }

  /* ================= だんかい2: いくつぶん？ =================
     A ribbon L units long. Blocks come off the pile at the bottom: drag one to the
     ribbon, or tap the pile to put the next one at the end of the row. Gaps and
     overlaps turn red; the count is the answer. */
  function unitsQ(len, ball){
    const L = len, X0 = 10, ROW = 18, W = (L + 3) * U;
    const thing = mon();
    const blocks = [];                           // x positions, in SVG units
    let s, blockG, markG, ticksG, numbered = false;

    function render(api){
      s = svg('svg', { viewBox: `0 0 ${W} 64`, class: 'hk-svg hk-units' });
      blockG = svg('g'); markG = svg('g'); ticksG = svg('g');
      const pile = svg('g', { class: 'hk-pile', role: 'button', tabindex: '0', 'aria-label': (ball ? 'ボール' : 'つみき') + 'を ひとつ ならべる' });
      keyPress(pile);
      for (let i = 2; i >= 0; i--) pile.append(unitShape(X0 + i * 2.2, 46 - i * 1.4, true));
      pile.append(svg('text', { x: X0 + 16, y: 53, 'font-size': 3.6, 'font-weight': 800, fill: 'var(--ink-soft)' }, ball ? '← ボール' : '← つみき'));
      s.append(
        svg('rect', { x: X0, y: ROW + U, width: L * U, height: 4, rx: 1, fill: COLORS[(L + (ball ? 1 : 0)) % COLORS.length] }),
        svg('line', { x1: X0, y1: ROW - 3, x2: X0, y2: ROW + U + 7, stroke: 'var(--ink)', 'stroke-width': .6 }),
        svg('line', { x1: X0 + L * U, y1: ROW - 3, x2: X0 + L * U, y2: ROW + U + 7, stroke: 'var(--ink)', 'stroke-width': .6 }),
        ticksG, markG, blockG, pile);
      s.style.touchAction = 'none';
      pile.addEventListener('pointerdown', e => grab(e, null));
      pile.addEventListener('click', e => { if (!dragged) append(); dragged = false; e.preventDefault(); });
      const who = thing ? el('img.hk-mon', { src: thing.img, alt: '', draggable: 'false' }) : null;
      api.stage.append(el('div.hk-row', null, who, s), el('div.hk-note', { text: ball
        ? 'ボールを ひっぱって リボンの うえに ならべよう（やまを タップしても でるよ）'
        : 'つみきを ひっぱって リボンの うえに ならべよう（やまを タップしても でるよ）' }));
      const unit = ball ? 'ボール' : 'つみき', name = thing ? 'ポケモンの リボン' : 'この リボン';
      api.prompt(name + 'は ' + unit + ' いくつぶん？',
        (thing ? 'ポケモンのリボンは、' : 'このリボンは、') + unit + '、いくつ分の長さかな。端から、すきまなく並べてみよう。');
      api.ask(L, {
        label: unit + ' いくつぶん？',
        right: unit + '、' + koKana(L) + '分！',
        hint(n){
          if (n === 1){
            if (!blocks.length){
              api.hint('まず ' + unit + 'を リボンの うえに ならべて みよう', 'まず、' + unit + 'を、リボンの上に、並べてみよう。');
              flash($('.hk-pile', s));
            }
            else if (!laidRight()){ draw(true);
              if (!$('.hk-gap', markG) && $('.hk-past', markG)) api.hint('リボンから はみだした ' + unit + 'が あるよ。そとに だして みよう', 'リボンから、はみ出した、' + unit + 'があるよ。外に、出してみよう。');
              else if (!markG.childNodes.length) api.hint('リボンの おわりまで ならべよう', 'リボンの終わりまで、並べよう。'); else api.hint('すきまや かさなりが あかく なって いるよ。はしから ぴったり ならべよう', 'すきまや、重なりが、赤くなっているよ。端から、ぴったり並べよう。'); }
            else { number(); api.hint('ならべた ' + unit + 'を ひとつずつ かぞえよう', '並べた' + unit + 'を、一つずつ数えよう。'); }
          }
          if (n === 2){ api.helped(); showTicks(); api.hint('リボンに ' + unit + ' ひとつぶんずつ せんを ひいたよ', 'リボンに、' + unit + '一つ分ずつ、線を引いたよ。'); }
        }
      });
    }
    function unitShape(x, y, inPile){
      return ball
        ? svg('circle', { cx: x + U / 2, cy: y + U / 2, r: U / 2 - .3, fill: inPile ? 'var(--card)' : 'color-mix(in srgb, var(--c-red) 40%, var(--card))', stroke: 'var(--ink)', 'stroke-width': .6 })
        : svg('rect', { x: x + .2, y: y + .2, width: U - .4, height: U - .4, rx: 1, fill: inPile ? 'var(--card)' : 'color-mix(in srgb, var(--c-orange) 55%, var(--card))', stroke: 'var(--ink)', 'stroke-width': .6 });
    }
    /* ---- dragging ---- */
    let dragged = false, holding = false;
    function grab(e, index){
      e.preventDefault();
      // one finger carries: a palm on the glass used to move the block, or let it go
      if (holding) return;
      holding = true;
      const finger = e.pointerId;
      dragged = false;
      const p0 = svgPoint(s, e);
      const startX = index == null ? p0.x - U / 2 : blocks[index];
      const off = p0.x - startX;
      const ghost = svg('g', { class: 'hk-ghost' }, unitShape(0, 0, false));
      ghost.setAttribute('transform', `translate(${startX} ${index == null ? p0.y - U / 2 : ROW})`);
      if (index != null){ blocks.splice(index, 1); draw(); }
      s.append(ghost);
      const move = ev => {
        if (ev.pointerId !== finger) return;
        const p = svgPoint(s, ev);
        if (Math.abs(p.x - p0.x) + Math.abs(p.y - p0.y) > 2) dragged = true;
        ghost.setAttribute('transform', `translate(${p.x - off} ${p.y - U / 2})`);
      };
      const up = ev => {
        if (ev.pointerId !== finger) return;
        holding = false;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        ghost.remove();
        const p = svgPoint(s, ev);
        if (!dragged && index != null){ blocks.push(startX); draw(); return; }
        if (!dragged) return;                          // a tap on the pile: the click puts one at the end
        if (p.y > ROW - 12 && p.y < ROW + U + 12){ drop(p.x - off); Sound.sfx.place(); }
        else draw();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    }
    /* a small magnet, for a finger: within a quarter of a block it touches the
       ribbon's start or the next block. Anything wider stays a gap. */
    function drop(x){
      const M = U * .28;
      let snapped = null;
      [X0].concat(blocks.map(b => b + U), blocks.map(b => b - U)).forEach(t => {
        if (Math.abs(x - t) < M && (snapped == null || Math.abs(x - t) < Math.abs(x - snapped))) snapped = t;
      });
      blocks.push(clamp(snapped == null ? x : snapped, 0, (L + 2) * U));
      numbered = false;
      draw();
    }
    function append(){
      const end = blocks.length ? Math.max.apply(null, blocks) + U : X0;
      if (end > (L + 2) * U) return;
      blocks.push(end);
      numbered = false;
      Sound.sfx.place();
      draw();
    }
    function sorted(){ return blocks.slice().sort((p, q) => p - q); }
    function laidRight(){
      const b = sorted();
      if (b.length !== L) return false;
      return b.every((x, i) => Math.abs(x - (X0 + i * U)) < .5);
    }
    /** the row, with every gap and overlap (and what hangs past the end) in red */
    function draw(loud){
      clear(blockG); clear(markG);
      const b = sorted();
      b.forEach((x, i) => {
        const g = svg('g', { class: 'hk-unit', 'data-i': String(i) }, unitShape(x, ROW, false));
        if (numbered) g.append(svg('text', { x: x + U / 2, y: ROW + U / 2 + 2, 'text-anchor': 'middle', 'font-size': 5, 'font-weight': 800 }, String(i + 1)));
        g.addEventListener('pointerdown', e => grab(e, blocks.indexOf(x)));
        blockG.append(g);
      });
      const red = (x, w) => markG.append(svg('rect', { x, y: ROW - 1.5, width: Math.max(w, .8), height: U + 3, fill: 'var(--c-red)', opacity: loud ? .55 : .35, class: 'hk-gap' }));
      let at = X0;
      b.forEach(x => {
        if (x > at + .5) red(at, x - at);                    // a gap before this one
        else if (x < at - .5) red(x, at - x);                // an overlap with the last
        at = Math.max(at, x + U);
      });
      if (b.length && b[0] < X0 - .5) red(b[0], X0 - b[0]);  // started before the ribbon
      if (at > X0 + L * U + .5) markG.append(svg('rect', { x: X0 + L * U, y: ROW - 1.5, width: at - X0 - L * U, height: U + 3, fill: 'none', stroke: 'var(--c-red)', 'stroke-width': .8, 'stroke-dasharray': '1.6 1.2', class: 'hk-past' }));
    }
    function number(){ numbered = true; draw(); }
    function showTicks(){
      clear(ticksG);
      for (let i = 0; i <= L; i++) ticksG.append(svg('line', { x1: X0 + i * U, y1: ROW - 2, x2: X0 + i * U, y2: ROW + U + 4, stroke: 'var(--ink-faint)', 'stroke-width': .5, 'stroke-dasharray': '1.2 1' }));
    }
    return { kind: ball ? 'balls' : 'blocks', render, len: L,
      get blocks(){ return sorted(); },
      lay(xs){ blocks.length = 0; xs.forEach(x => blocks.push(x)); draw(); },
      tapPile(){ append(); },
      drop(x){ drop(x); },
      solve(api){ blocks.length = 0; for (let i = 0; i < L; i++) blocks.push(X0 + i * U); draw(); Labs._test.key(L); void api; } };
  }

  /* ================= だんかい3: ひろさ と かさ ================= */
  /* -- 広さ: put one sheet on the other. A sheet can be turned. -- */
  function overlapQ(){
    const w = ri(3, 5), h = ri(2, 4);
    let p, q;
    do { p = ri(2, w); q = ri(2, h); } while (p === w && q === h);
    const turned = chance(.5) && p !== q && q <= 5 && p <= 4;
    const big = { w, h }, small = turned ? { w: q, h: p } : { w: p, h: q };
    const movingBig = chance(.4);
    const fixed = movingBig ? small : big, moving = movingBig ? big : small;
    fixed.color = COLORS[1]; moving.color = COLORS[4];
    const right = movingBig ? 1 : 0;                      // 0 = あお (fixed), 1 = オレンジ (moving)
    const C = 9, FX = 8, FY = 8;
    let s, mv, pos = { x: 62, y: 10 }, rot = false, holding = false;
    function render(api){
      s = svg('svg', { viewBox: '0 0 110 60', class: 'hk-svg hk-sheets' });
      s.style.touchAction = 'none';
      s.append(svg('rect', { x: FX, y: FY, width: fixed.w * C, height: fixed.h * C, rx: 1, fill: fixed.color, opacity: .8, class: 'hk-sheet-fixed' }));
      mv = svg('g', { class: 'hk-sheet' });
      paint();
      s.append(mv);
      mv.addEventListener('pointerdown', e => drag(e, api));
      api.stage.append(s, el('div.hk-note', { text: 'オレンジの シートを ひっぱって、あおに かさねよう' }));
      api.controls.append(el('button.btn.hk-turn', { type: 'button', onclick(){ Sound.sfx.tap(); rot = !rot; paint(); } }, '🔄 まわす'));
      api.prompt('あおと オレンジ、どっちが ひろい？', '青のシートと、オレンジのシート、どっちが広い？重ねてみよう。まわしてもいいよ。');
      api.pick([{ node: chip(fixed.color), label: 'あお' }, { node: chip(moving.color), label: 'オレンジ' }], right, {
        right: (right ? 'オレンジ' : '青') + 'のほうが、広いね！',
        hint(n){
          if (n === 1){ api.hint('はしを そろえて かさねて みよう。はみだした ほうが ひろいよ', 'はしをそろえて、重ねてみよう。はみ出したほうが、広いよ。'); flash(mv); }
          if (n === 2){ api.helped(); fit(); api.hint('かさねたよ。はみだしたのは どっちかな', '重ねたよ。はみ出したのは、どっちかな。'); }
        }
      });
    }
    const dims = () => rot ? { w: moving.h, h: moving.w } : { w: moving.w, h: moving.h };
    function paint(){
      clear(mv);
      const d = dims();
      mv.append(svg('rect', { x: 0, y: 0, width: d.w * C, height: d.h * C, rx: 1, fill: moving.color, opacity: .65, stroke: 'var(--ink)', 'stroke-width': .5 }));
      mv.setAttribute('transform', `translate(${pos.x} ${pos.y})`);
    }
    function drag(e){
      e.preventDefault();
      if (holding) return;
      holding = true;
      const finger = e.pointerId;
      const p0 = svgPoint(s, e), o = { x: p0.x - pos.x, y: p0.y - pos.y };
      const move = ev => { if (ev.pointerId !== finger) return; const p = svgPoint(s, ev); pos = { x: p.x - o.x, y: p.y - o.y }; paint(); };
      const up = ev => {
        if (ev.pointerId !== finger) return;
        holding = false;
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        // corner to corner, when it is close: putting the ends together is the method
        if (Math.abs(pos.x - FX) < 5 && Math.abs(pos.y - FY) < 5){ pos = { x: FX, y: FY }; paint(); Sound.sfx.place(); }
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    }
    /** the hint: turned so it fits if it can, corner on corner */
    function fit(){
      const a = { w: moving.w, h: moving.h }, b = { w: moving.h, h: moving.w };
      const inside = d => (d.w <= fixed.w && d.h <= fixed.h) || (d.w >= fixed.w && d.h >= fixed.h);
      rot = !inside(a) && inside(b);
      pos = { x: FX, y: FY }; paint();
    }
    return { kind: 'overlap', render, right, solve(){ fit(); Labs._test.choose(right); } };
  }
  const chip = c => svg('svg', { viewBox: '0 0 20 20', class: 'hk-pickicon' }, svg('rect', { x: 2, y: 2, width: 16, height: 16, rx: 2, fill: c }));

  /* -- 広さ: when putting one on the other does not decide it, count the squares -- */
  /* In half of them the longer sheet is the wider one, in half it is not: with six of eight,
     「ながい ほう」 was right three times in four and nothing had to be counted. In none does one
     sheet fit inside the other, so putting them together never settles it. */
  const GRID_PAIRS = [[[2, 6], [3, 3]], [[2, 5], [3, 3]], [[1, 7], [2, 3]], [[1, 6], [2, 2]],
    [[2, 4], [3, 3]], [[1, 7], [2, 4]], [[1, 6], [2, 4]], [[1, 7], [3, 3]]];
  function gridQ(){
    const [a, b] = shuffle(pick(GRID_PAIRS)).map(s => chance(.5) ? s : [s[1], s[0]]);
    const A = { w: a[0], h: a[1], color: COLORS[2] }, B = { w: b[0], h: b[1], color: COLORS[3] };
    const right = A.w * A.h > B.w * B.h ? 0 : 1;
    const C = 7, XS = [4, 57];
    /* each sheet counted from 1 on its own, as じんとり counts each side: one count
       running on from green into purple read「むらさきは 17」 */
    let s;
    const counts = { a: 0, b: 0 };
    function render(api){
      s = svg('svg', { viewBox: '0 0 110 62', class: 'hk-svg hk-grid' });
      [[A, XS[0]], [B, XS[1]]].forEach(([S, x0]) => {
        const g = svg('g', { 'data-sheet': S === A ? 'a' : 'b' });
        for (let r = 0; r < S.h; r++) for (let c = 0; c < S.w; c++){
          const cell = svg('rect', { x: x0 + c * C, y: 6 + r * C, width: C, height: C, fill: S.color, opacity: .75, stroke: 'var(--card)', 'stroke-width': .7, class: 'hk-sq' });
          g.append(cell);
          tappable(cell, () => count(cell, x0 + c * C, 6 + r * C, S === A ? 'a' : 'b'));
        }
        s.append(g);
      });
      api.stage.append(s, el('div.hk-note', { text: 'かさねても きめられない ときは、ますを タップして かぞえよう' }));
      api.prompt('みどりと むらさき、どっちが ひろい？', '緑と、紫、どっちが広い？重ねても決められないときは、ますを数えよう。');
      api.pick([{ node: chip(A.color), label: 'みどり' }, { node: chip(B.color), label: 'むらさき' }], right, {
        right: '緑は、ます、' + koKana(A.w * A.h) + '。紫は、' + koKana(B.w * B.h) + '。' + (right ? '紫' : '緑') + 'のほうが、広いね！',
        hint(k){
          if (k === 1) api.hint('ますを ひとつずつ タップして かぞえよう', 'ますを、一つずつタップして、数えよう。');
          if (k === 2){ api.helped(); labels(); api.hint('ますの かずを かいたよ。おおいのは どっちかな', 'ますの数を、書いたよ。多いのは、どっちかな。'); }
        }
      });
    }
    function count(cell, x, y, sheet){
      if (cell.classList.contains('hk-counted')) return;
      const n = ++counts[sheet];
      cell.classList.add('hk-counted');
      s.append(svg('text', { x: x + C / 2, y: y + C / 2 + 1.8, 'text-anchor': 'middle', 'font-size': 4.5, 'font-weight': 800, fill: 'var(--card)', 'pointer-events': 'none' }, String(n)));
      Sound.sfx.count(Math.min(10, n - 1));
      Sound.say(countUpKana(n), { delay: 0, rate: 1.08 });
    }
    function labels(){
      [[A, XS[0]], [B, XS[1]]].forEach(([S, x0]) => s.append(svg('text', { x: x0 + S.w * C / 2, y: 6 + S.h * C + 7, 'text-anchor': 'middle', 'font-size': 6, 'font-weight': 800, fill: 'var(--ink)', class: 'hk-total' }, S.w * S.h + 'ます')));
    }
    return { kind: 'grid', render, right, solve(){ Labs._test.choose(right); } };
  }

  /* -- かさ: pour both into the same cup. The tall bottle is mostly not the one with more. -- */
  function pourQ(){
    let a = ri(3, 7), b;
    do { b = ri(3, 7); } while (Math.abs(a - b) < 1 || Math.abs(a - b) > 3);
    /* mostly the bottle with less water is the taller one, so the eye says the wrong thing —
       but not always: when it always was,「せの ひくい ほう」 was right every time, unpoured.
       Each is drawn as wide as its water needs at that height. */
    const tallIs = (a < b) === chance(.65) ? 0 : 1;
    const bottles = [0, 1].map(i => {
      const cups = i === 0 ? a : b, h = i === tallIs ? 40 : 26;
      return { cups, w: 2 + 105 * cups / (h - 2), h, color: i === 0 ? COLORS[1] : COLORS[2], poured: 0, name: i === 0 ? 'あお' : 'みどり', say: i === 0 ? '青' : '緑' };
    });
    const right = a > b ? 0 : 1;
    let s, cupRows = [], waters = [], quiet = false;
    function render(api){
      s = svg('svg', { viewBox: '0 0 110 70', class: 'hk-svg hk-pour' });
      bottles.forEach((B, i) => {
        const cx = i === 0 ? 27 : 83, x = cx - B.w / 2, y = 46 - B.h;
        s.append(svg('rect', { x, y, width: B.w, height: B.h, rx: 3, fill: 'var(--card)', stroke: 'var(--ink)', 'stroke-width': .8 }));
        const water = svg('rect', { x: x + 1, y: y + 1, width: B.w - 2, height: B.h - 2, rx: 2, fill: B.color, opacity: .75 });
        waters.push({ node: water, x, y, h: B.h });
        s.append(water);
        const row = svg('g', { class: 'hk-cups', 'data-b': String(i) });
        cupRows.push(row);
        s.append(row);
      });
      api.stage.append(s);
      bottles.forEach((B, i) => api.controls.append(el('button.btn.hk-pourbtn', { type: 'button', dataset: { b: String(i) },
        onclick(e){ Sound.sfx.tap(); e.currentTarget.disabled = true; pour(i, api); } }, '💧 ' + B.name + 'を そそぐ')));
      api.prompt('あおと みどり、みずが おおいのは どっち？', '青と緑、水が多いのは、どっち？同じコップに注いで、比べよう。');
      api.pick([{ node: chip(bottles[0].color), label: 'あお' }, { node: chip(bottles[1].color), label: 'みどり' }], right, {
        right: '青は、コップ、' + haiKana(a) + '。緑は、' + haiKana(b) + '。' + (right ? '緑' : '青') + 'のほうが、多いね！',
        hint(n){
          if (n === 1){ api.hint('せが たかい ほうが おおいとは かぎらないよ。おなじ コップに そそいで みよう', '背が高いほうが、多いとは限らないよ。同じコップに注いでみよう。'); $$('.hk-pourbtn', api.controls).forEach(flash); }
          if (n === 2){
            api.helped(); quiet = true;            // one line when both are done, not one cutting the other
            api.hint('おなじ コップに そそいだよ。コップが おおいのは どっちかな', '同じコップに、注いだよ。コップが多いのは、どっちかな。',
              Math.max(...bottles.map(B => B.cups - B.poured)) * 380 + 250);
            [0, 1].forEach(i => { const b = $(`.hk-pourbtn[data-b="${i}"]`, api.controls); if (b && !b.disabled){ b.disabled = true; pour(i, api); } }); }
        }
      });
    }
    /** one cup at a time, the bottle going down as the row of cups grows */
    function pour(i, api){
      const B = bottles[i], W = waters[i], row = cupRows[i];
      const cx = i === 0 ? 27 : 83;
      const step = () => {
        if (B.poured >= B.cups){
          // answered while it was pouring: the line that says why is not cut off by this one
          // both at once: one line when the second is done, not one line cutting the other off
          const O = bottles[1 - i], line = Z => Z.say + 'は、コップ、' + haiKana(Z.cups) + '分。';
          B.done = true;                 // not「the last cup is out」: one cup apart, both were, and both spoke
          if (O.poured && !O.done) return;
          if (!quiet && api.playing) api.say(O.poured ? line(bottles[0]) + line(bottles[1]) : line(B), 0);
          return;
        }
        B.poured++;
        const k = B.poured - 1, col = k % 4, line = Math.floor(k / 4);
        const x = cx - 16 + col * 8.4, y = 52 + line * 9;
        row.append(svg('g', { class: 'hk-cup' },
          svg('path', { d: `M${x} ${y} L${x + 6} ${y} L${x + 5.2} ${y + 7} L${x + .8} ${y + 7} Z`, fill: B.color, opacity: .8, stroke: 'var(--ink)', 'stroke-width': .4 })));
        const left = 1 - B.poured / B.cups, hh = (W.h - 2) * left;
        W.node.setAttribute('y', String(W.y + 1 + (W.h - 2) - hh));
        W.node.setAttribute('height', String(Math.max(0, hh)));
        Sound.sfx.count(Math.min(10, k));
        api.later(step, 380);
      };
      step();
    }
    return { kind: 'pour', render, right,
      solve(api){ [0, 1].forEach(i => { if (!bottles[i].poured) pour(i, api); }); Labs._test.choose(right); } };
  }

  /* -- the trap: counted in different units, the bigger number is not the longer -- */
  function trapQ(){
    let a, b;
    do { a = ri(2, 4); b = ri(3, 7); } while (2 * a === b || 2 * a > 9 || Math.abs(2 * a - b) > 2);
    const A = { units: a, unit: 2, len: 2 * a, color: COLORS[0], name: 'あか', say: '赤' };
    const B = { units: b, unit: 1, len: b, color: COLORS[1], name: 'あお', say: '青' };
    const right = A.len > B.len ? 0 : 1;
    const UU = 9;
    let s, redoneG;
    function render(api){
      s = svg('svg', { viewBox: '0 0 110 56', class: 'hk-svg hk-trap' });
      redoneG = svg('g');
      const row = (R, y, x0) => {
        s.append(svg('rect', { x: x0, y: y + UU, width: R.len * UU, height: 3, fill: R.color }));
        for (let i = 0; i < R.units; i++){
          s.append(svg('rect', { x: x0 + i * R.unit * UU + .3, y, width: R.unit * UU - .6, height: UU - .6, rx: 1,
            fill: R.unit === 2 ? 'color-mix(in srgb, var(--c-purple) 45%, var(--card))' : 'color-mix(in srgb, var(--c-orange) 55%, var(--card))', stroke: 'var(--ink)', 'stroke-width': .5, class: 'hk-u' + R.unit }));
          s.append(svg('text', { x: x0 + i * R.unit * UU + R.unit * UU / 2, y: y + UU / 2 + 1.6, 'text-anchor': 'middle', 'font-size': 4.6, 'font-weight': 800 }, String(i + 1)));
        }
        s.append(svg('text', { x: x0 + R.len * UU + 3, y: y + UU, 'font-size': 5.5, 'font-weight': 800, fill: R.color }, R.units + 'こぶん'));
      };
      row(A, 4, 8); row(B, 30, 20);
      s.append(redoneG);
      api.stage.append(s, el('div.hk-note', { text: 'あかは おおきい つみき、あおは ちいさい つみきで はかったよ' }));
      api.prompt('あかは ' + a + 'こぶん、あおは ' + b + 'こぶん。ながいのは どっち？',
        '赤のリボンは、積み木、' + koKana(a) + '分。青のリボンは、' + koKana(b) + '分。長いのは、どっち？');
      api.pick([{ node: chip(A.color), label: 'あか' }, { node: chip(B.color), label: 'あお' }], right, {
        right: '赤は、小さい積み木なら、' + koKana(A.len) + '分。' + (right ? '青' : '赤') + 'のほうが、長いね！',
        hint(n){
          if (n === 1){ api.hint('つみきの おおきさが ちがうよ。かずだけでは くらべられないね', '積み木の大きさが、違うよ。数だけでは、比べられないね。'); $$('.hk-u2', s).forEach(flash); }
          if (n === 2){ api.helped(); redo(); api.hint('ちいさい つみきで はかりなおしたよ。かずを くらべて みよう', '小さい積み木で、測りなおしたよ。数を、くらべてみよう。'); }
        }
      });
    }
    /** the red one measured again in the small blocks */
    function redo(){
      clear(redoneG);
      for (let i = 0; i < A.len; i++) redoneG.append(svg('rect', { x: 8 + i * UU + .3, y: 4 + UU + 3.5, width: UU - .6, height: 4, rx: .8, fill: 'color-mix(in srgb, var(--c-orange) 55%, var(--card))', stroke: 'var(--ink)', 'stroke-width': .4 }));
      redoneG.append(svg('text', { x: 8, y: 4 + UU + 13, 'font-size': 5, 'font-weight': 800, fill: 'var(--ink)' }, 'ちいさい つみきなら ' + A.len + 'こぶん'));
    }
    return { kind: 'trap', render, right, solve(){ Labs._test.choose(right); } };
  }

  /* -- じんとり: take turns colouring squares; then whose is wider? -- */
  function jintoriQ(){
    const COLS = 5, ROWS = 4, C = 10;
    const owner = Array(COLS * ROWS).fill(0);   // 0 empty, 1 the child, 2 かずぴょん
    let turn = 1, left = 0, s, die, api0, over = false;
    function render(api){
      api0 = api;
      s = svg('svg', { viewBox: `0 0 ${COLS * C + 4} ${ROWS * C + 4}`, class: 'hk-svg hk-jin' });
      for (let i = 0; i < owner.length; i++){
        const r = svg('rect', { x: 2 + (i % COLS) * C, y: 2 + Math.floor(i / COLS) * C, width: C - .8, height: C - .8, rx: 1.4,
          fill: 'var(--card)', stroke: 'var(--card-edge)', 'stroke-width': .6, 'data-i': String(i), class: 'hk-jcell' });
        tappable(r, () => take(i));
        s.append(r);
      }
      die = el('div.hk-die');
      api.stage.append(el('div.hk-jinwrap', null, s, die));
      api.prompt('じんとり！ サイコロの かずだけ ますを ぬろう', 'じんとりだよ。サイコロの数だけ、ますを塗ろう。最後に、どっちが広いか比べるよ。');
      roll();
    }
    const empty = () => owner.map((o, i) => o ? -1 : i).filter(i => i >= 0);
    function roll(){
      if (!empty().length){ end(); return; }
      left = Math.min(ri(1, 3), empty().length);
      clear(die);
      die.append(el('span.hk-who', { text: turn === 1 ? 'きみの ばん' : 'かずぴょんの ばん' }), dieFace(left),
        el('span.hk-left', { text: turn === 1 ? 'あと ' + left + 'ます' : '' }));
      if (turn === 2) api0.later(kazu, 700);
    }
    function dieFace(n){
      const f = el('span.hk-dieface');
      for (let i = 0; i < n; i++) f.append(el('span.hk-pip'));
      f.setAttribute('aria-label', 'サイコロ ' + n);
      return f;
    }
    function paint(i){
      const r = $(`.hk-jcell[data-i="${i}"]`, s);
      if (r){ r.setAttribute('fill', owner[i] === 1 ? 'var(--c-orange)' : 'var(--c-blue)'); r.classList.add('taken', 'by' + owner[i]); }
    }
    function take(i){
      if (over || turn !== 1 || owner[i] || left <= 0) return;
      owner[i] = 1; paint(i); left--;
      Sound.sfx.place();
      const l = $('.hk-left', die);
      if (l) l.textContent = left ? 'あと ' + left + 'ます' : '';
      if (left <= 0){ turn = 2; api0.later(roll, 400); }
    }
    /* かずぴょん grows its own patch: a square beside one it has, if there is one */
    function kazu(){
      if (over) return;
      for (let k = 0; k < left; k++){
        const free = empty();
        if (!free.length) break;
        const beside = free.filter(i => owner.some((o, j) => o === 2 && (Math.abs(j - i) === COLS || (Math.abs(j - i) === 1 && Math.floor(j / COLS) === Math.floor(i / COLS)))));
        const i = beside.length ? pick(beside) : pick(free);
        owner[i] = 2; paint(i);
      }
      Sound.sfx.place();
      left = 0; turn = 1;
      api0.later(roll, 500);
    }
    function end(){
      over = true;
      clear(die);
      const mine = owner.filter(o => o === 1).length, his = owner.length - mine;
      const right = mine > his ? 0 : mine < his ? 1 : 2;
      $$('.hk-jcell', s).forEach(r => tappable(r, () => countCell(r)));
      api0.prompt('ぜんぶ ぬれた！ ひろいのは どっち？', '全部塗れたね。広いのは、どっち？ますを数えて比べよう。');
      api0.pick([{ node: chip('var(--c-orange)'), label: 'きみ' }, { node: chip('var(--c-blue)'), label: 'かずぴょん' }, { label: 'おなじ' }], right, {
        right: 'きみは、' + numWith(mine, 'ます') + '。かずぴょんは、' + numWith(his, 'ます') + '。' + (right === 2 ? '同じ広さだね！' : (right ? 'かずぴょん' : 'きみ') + 'のほうが、広いね！'),
        hint(n){
          if (n === 1) api0.hint('ますを ひとつずつ タップして かぞえよう', 'ますを、一つずつタップして、数えよう。');
          if (n === 2){ api0.helped(); clear(die); die.append(el('span.hk-who', { text: 'きみ ' + mine + 'ます　かずぴょん ' + his + 'ます' })); api0.hint('ますの かずを かいたよ。おおいのは どっちかな', 'ますの数を、書いたよ。多いのは、どっちかな。'); }
        }
      });
      jin.right = right;
    }
    const counted = { 1: 0, 2: 0 };
    function countCell(r){
      if (r.classList.contains('hk-counted')) return;
      const who = r.classList.contains('by1') ? 1 : 2;
      counted[who]++;
      r.classList.add('hk-counted');
      const x = +r.getAttribute('x'), y = +r.getAttribute('y');
      s.append(svg('text', { x: x + C / 2 - .4, y: y + C / 2 + 1.6, 'text-anchor': 'middle', 'font-size': 4.6, 'font-weight': 800, fill: 'var(--card)', 'pointer-events': 'none' }, String(counted[who])));
      Sound.say(countUpKana(counted[who]), { delay: 0, rate: 1.08 });
    }
    const jin = { kind: 'jintori', render, right: null,
      get owner(){ return owner.slice(); }, get turn(){ return turn; }, get left(){ return left; }, get over(){ return over; },
      take,
      solve(){
        let guard = 0;
        while (!over && guard++ < 200){
          if (turn === 1 && left > 0) take(empty()[0]);
          else break;
        }
        if (over) Labs._test.choose(jin.right);
      } };
    return jin;
  }

  /* ================= the three だんかい ================= */
  const steps = [
    { t: 'うつして くらべよう', d: 'テープに ながさを うつす', ico: '✂️', say: 'うつして比べよう',
      // never the same answer five times over
      make: () => { const qs = [tapeQ(), tapeQ(), tapeQ(), tapeQ()], last = tapeQ();
        return qs.concat(qs.some(q => q.right !== qs[0].right) ? last : until(() => { const q = tapeQ(); return q.right !== qs[0].right ? q : undefined; }, 200) || last); } },
    { t: 'いくつぶん？', d: 'つみきを すきまなく ならべる', ico: '🧱', say: 'いくつ分',
      make(){
        const lens = shuffle([3, 4, 5, 6, 7, 8]).slice(0, 5);
        return lens.map((L, i) => unitsQ(L, i >= 3));
      } },
    { t: 'ひろさ と かさ', d: 'かさねる・ますを かぞえる・そそぐ', ico: '💧', say: '広さとかさ',
      make: () => [overlapQ(), gridQ(), pourQ(), trapQ(), jintoriQ()] }
  ];

  return {
    id: 'hakaru', world: 'umi', ico: '📐', name: 'はかって くらべよう',
    say: 'はかって比べよう。テープや、積み木や、コップで、長さや広さを比べるよ。段階を選んでね。',
    lead: 'テープ・つみき・コップを つかって、ながさや ひろさを くらべるよ',
    adult: 'おうちのかたへ：1年生の「長さ・広さ・かさ」で使う、テープで写して比べる（間接比較）と「◯こ分」（任意単位）の練習です。段階ごとにポケモンが1匹いて、その段階を1回最後まで終えると（ヒントを使っていても）仲間になります。5問中4問をヒントなしでできると「じぶんで できた」の印が付きます。星には入りません。',
    steps,
    _q: { tapeQ, unitsQ, overlapQ, gridQ, pourQ, trapQ, jintoriQ }
  };
})();
