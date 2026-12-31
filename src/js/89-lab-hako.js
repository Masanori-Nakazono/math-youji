/* ===========================================================
   89 — はこ・つつ・ボール (solid shapes: かたちあそび)
   =========================================================== */
'use strict';

/* The first 図形 of the 1年生 is「ものの形を認めたり、形の特徴をとらえたりすること」:
   in the textbook unit かたちあそび children sort boxes, cans and balls, find which
   roll and which stack, and press a face onto paper to see its shape. The app had
   no solid at all. A screen is no substitute for real boxes — the home missions
   send the child to the kitchen for those — but here the *reason* comes with the
   result: the ball rolls because it is round everywhere, the can rolls only lying
   down, the box stays because it is flat; a face pressed down leaves まる or しかく.
   Virtual manipulatives did moderately better than other teaching in a
   meta-analysis (Moyer-Packenham & Westenskow 2013, ages not limited to five).

   Every question is checked by trying it: it is put on the slope, put on the
   tower, pressed onto the paper, or the おてほん is laid over the build. A wrong
   guess is followed by the same try, so the child sees what happens instead of
   being told. 3 だんかい: ころがる・つめる・なかま / かたちを うつそう /
   ふくろの なかは？・おなじに つもう. */
const LabHako = (() => {
  const INK = '#3a6fd8';
  const THINGS = {
    tissue: { kind: 'box', n: 'ティッシュの はこ', say: 'ティッシュの箱', w: 150, h: 60, D: 60, c: '#8ecae6' },
    snack: { kind: 'box', n: 'おかしの はこ', say: 'お菓子の箱', w: 96, h: 112, D: 40, c: '#ffb4a2' },
    dice: { kind: 'box', n: 'サイコロ', say: 'サイコロ', w: 80, h: 80, D: 56, c: '#fdfdf8', pips: true },
    block: { kind: 'box', n: 'つみき', say: '積み木', w: 80, h: 80, D: 56, c: '#f4a261' },
    juice: { kind: 'can', n: 'ジュースの かん', say: 'ジュースの缶', rx: 34, h: 100, c: '#e63946' },
    paper: { kind: 'can', n: 'トイレットペーパー', say: 'トイレットペーパー', rx: 44, h: 76, c: '#f7f7f2', hole: true },
    wrap: { kind: 'can', n: 'ラップの しん', say: 'ラップの芯', rx: 20, h: 140, c: '#d4a373' },
    ball: { kind: 'ball', n: 'ボール', say: 'ボール', r: 44, c: '#4cc9f0', stripe: true },
    orange: { kind: 'ball', n: 'みかん', say: 'みかん', r: 36, c: '#fb8500', leaf: true },
    melon: { kind: 'ball', n: 'すいか', say: 'すいか', r: 52, c: '#2a9d8f', lines: true },
    prism: { kind: 'prism', n: 'さんかくの つみき', say: '三角の積み木', w: 100, h: 80, D: 56, c: '#90be6d' }
  };
  const BY_KIND = k => Object.keys(THINGS).filter(id => THINGS[id].kind === k);
  const GROUPS = [
    { kind: 'box', label: '📦 はこの なかま', say: '箱の仲間' },
    { kind: 'can', label: '🥫 つつの なかま', say: '筒の仲間' },
    { kind: 'ball', label: '⚽ ボールの なかま', say: 'ボールの仲間' }
  ];
  const FEATURE = {
    box: 'たいらな ところばかり だね', can: 'たいらな ところと、まるい ところが あるね',
    ball: 'どこを さわっても まるいね', prism: 'たいらな ところばかり。さんかくの めんが あるね'
  };
  const FEATURE_SAY = {
    box: '平らなところ、ばかりだね。', can: '平らなところと、丸いところが、あるね。',
    ball: 'どこを触っても、丸いね。', prism: '平らなところばかり。三角の面が、あるね。'
  };
  const darker = c => 'color-mix(in srgb, ' + c + ' 72%, #000)';
  const lighter = c => 'color-mix(in srgb, ' + c + ' 70%, #fff)';
  const ST = { stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linejoin': 'round' };

  /* =============== drawing a solid ===============
     The origin is the middle of the front bottom edge; the solid stands above it
     (y < 0) and its depth goes up and to the right. `deco` is the part that turns
     when it rolls (the stripe on a ball, the mark on a can's end). `ink` colours
     the face that will be pressed onto the paper. */
  function draw(id, opts){
    const t = THINGS[id], o = opts || {}, ink = o.ink;
    const g = svg('g', { class: 'hk3' }), deco = svg('g');
    if (t.kind === 'box' || t.kind === 'prism'){
      const w = t.w, h = t.h, dx = t.D * .5, dy = -t.D * .4;
      if (t.kind === 'box'){
        g.append(svg('polygon', Object.assign({ points: `${-w / 2},${-h} ${-w / 2 + dx},${-h + dy} ${w / 2 + dx},${-h + dy} ${w / 2},${-h}`, fill: lighter(t.c) }, ST)),
          svg('polygon', Object.assign({ points: `${w / 2},${-h} ${w / 2 + dx},${-h + dy} ${w / 2 + dx},${dy} ${w / 2},0`, fill: darker(t.c) }, ST)),
          svg('rect', Object.assign({ x: -w / 2, y: -h, width: w, height: h, fill: ink ? INK : t.c, class: 'hk3-face' }, ST)));
        if (t.pips && !ink) [[0, -h / 2], [-w / 4, -h / 4], [w / 4, -3 * h / 4]].forEach(([x, y]) => g.append(svg('circle', { cx: x, cy: y, r: 6, fill: '#e63946' })));
        if (id === 'tissue' && !ink) g.append(svg('ellipse', { cx: dx / 2, cy: -h + dy / 2, rx: 34, ry: 6, fill: '#fff', stroke: 'var(--ink)', 'stroke-width': 2 }));
      } else {
        g.append(svg('polygon', Object.assign({ points: `${w / 2},0 0,${-h} ${dx},${-h + dy} ${w / 2 + dx},${dy}`, fill: darker(t.c) }, ST)),
          svg('polygon', Object.assign({ points: `${-w / 2},0 ${w / 2},0 0,${-h}`, fill: ink ? INK : t.c, class: 'hk3-face' }, ST)));
      }
    } else if (t.kind === 'can'){
      const rx = t.rx, ry = rx * .34, h = t.h;
      if (o.lying === 'end'){
        /* lying down, its end towards us: a wheel */
        const r = rx, L = h * .55, dx = L * .7, dy = -L * .5;
        /* its sides leave the front circle where they touch it, and the far end is the same
           circle: drawn as a square it had two corners, on the thing that rolls for having none */
        const k = r / Math.hypot(dx, dy), px = dy * k, py = -dx * k;
        g.append(svg('path', Object.assign({ d: `M${px},${-r + py} L${px + dx},${-r + py + dy} A${r} ${r} 0 0 1 ${-px + dx},${-r - py + dy} L${-px},${-r - py} Z`, fill: darker(t.c) }, ST)),
          svg('circle', Object.assign({ cx: 0, cy: -r, r, fill: t.c }, ST)));
        deco.append(svg('line', { x1: 0, y1: -r * 1.8, x2: 0, y2: -r * .2, stroke: 'var(--ink)', 'stroke-width': 3, opacity: .55 }),
          svg('circle', { cx: 0, cy: -r, r: t.hole ? r * .32 : r * .12, fill: t.hole ? '#d8cdb8' : 'var(--ink)', opacity: .7 }));
        g.append(deco);
      } else if (o.lying === 'side'){
        /* lying down, its long side towards us: rolled across the paper */
        const L = h, r = rx;
        g.append(svg('rect', Object.assign({ x: -L / 2, y: -2 * r, width: L, height: 2 * r, fill: ink ? INK : t.c, class: 'hk3-face' }, ST)),
          svg('ellipse', Object.assign({ cx: -L / 2, cy: -r, rx: r * .34, ry: r, fill: lighter(t.c) }, ST)));
      } else {
        g.append(svg('path', Object.assign({ d: `M${-rx},${-h} L${-rx},0 A${rx} ${ry} 0 0 0 ${rx},0 L${rx},${-h}`, fill: t.c }, ST)),
          svg('ellipse', Object.assign({ cx: 0, cy: -h, rx, ry, fill: ink ? INK : lighter(t.c), class: 'hk3-face' }, ST)));
        if (t.hole && !ink) g.append(svg('ellipse', { cx: 0, cy: -h, rx: rx * .34, ry: ry * .34, fill: '#d8cdb8', stroke: 'var(--ink)', 'stroke-width': 2 }));
        if (id === 'juice') g.append(svg('rect', { x: -rx, y: -h * .62, width: rx * 2, height: h * .24, fill: '#fff', opacity: .7 }));
      }
    } else {
      const r = t.r;
      g.append(svg('circle', Object.assign({ cx: 0, cy: -r, r, fill: ink ? INK : t.c }, ST)));
      if (t.stripe) deco.append(svg('path', { d: `M${-r},${-r} Q0 ${-r * 1.55} ${r},${-r}`, fill: 'none', stroke: '#fff', 'stroke-width': 8, opacity: .9 }),
        svg('path', { d: `M${-r * .3},${-r * 1.95} Q${r * .35} ${-r} ${-r * .3},${-r * .05}`, fill: 'none', stroke: '#ffd166', 'stroke-width': 7 }));
      if (t.lines) [-1.5, -.75, 0, .75, 1.5].forEach(k => deco.append(svg('path', { d: `M${k * r * .14},${-r * 1.97} Q${k * r * .55} ${-r} ${k * r * .14},${-r * .03}`, fill: 'none', stroke: '#1b5e55', 'stroke-width': 4 })));
      if (t.leaf) g.append(svg('ellipse', { cx: 8, cy: -2 * r + 2, rx: 10, ry: 5, fill: '#2a9d8f', stroke: 'var(--ink)', 'stroke-width': 2 }));
      g.append(deco);
      g.append(svg('ellipse', { cx: -r * .38, cy: -r * 1.42, rx: r * .22, ry: r * .13, fill: '#fff', opacity: .7 }));
    }
    return { g, deco };
  }
  /** a small picture of a thing, for a button */
  function icon(id, opts){
    const t = THINGS[id], o = opts || {};
    const d = draw(id, o);
    const H = t.kind === 'ball' ? t.r * 2 : o.lying === 'end' ? t.rx * 2.4 : o.lying === 'side' ? t.rx * 2 : t.h;
    const W = t.kind === 'ball' ? t.r * 2 : t.kind === 'can' ? (o.lying === 'side' ? t.h + 20 : t.rx * 2.6) : t.w + t.D * .5;
    const pad = 14, top = -H - (t.D ? t.D * .4 : t.kind === 'can' ? t.rx * .34 + 4 : 0) - pad;
    const s = svg('svg', { viewBox: `${-W / 2 - pad} ${top} ${W + pad * 2 + (t.D ? t.D * .3 : 0)} ${-top + pad}`, class: 'hk3-icon' }, d.g);
    return s;
  }
  const animate = (api, ms, fn, then) => {
    if (api.instant){ fn(1); if (then) then(); return; }
    const t0 = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - t0) / ms);
      fn(t);
      if (t < 1) api.later(tick, 30); else if (then) then();
    };
    tick();
  };
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  /* =============== だんかい1: does it roll? =============== */
  const A = [30, 110], B = [570, 300];
  const ANG = Math.atan2(B[1] - A[1], B[0] - A[0]);
  function rollQ(id, lying){
    const t = THINGS[id], rolls = t.kind === 'ball' || (t.kind === 'can' && lying);
    const R = t.kind === 'ball' ? t.r : t.kind === 'can' ? t.rx : 1;   // only what rolls turns
    const why = t.kind === 'ball' ? 'まるい ところが あるから ころがるね' : t.kind === 'can' && lying ? 'まるい ところが したに なると ころがるね'
      : t.kind === 'can' ? 'たいらな ところが したに あると とまるね' : 'たいらな ところばかりだから とまるね';
    const whySay = t.kind === 'ball' ? '丸いところがあるから、転がるね。' : t.kind === 'can' && lying ? '丸いところが下になると、転がるね。'
      : t.kind === 'can' ? '平らなところが下にあると、止まるね。' : '平らなところばかりだから、止まるね。';
    let api0, d, holder, note;
    const put = (tt, spin, wob) => {
      const x = A[0] + (B[0] - A[0]) * tt, y = A[1] + (B[1] - A[1]) * tt;
      holder.setAttribute('transform', `translate(${x} ${y}) rotate(${ANG * 180 / Math.PI + (wob || 0)})`);
      d.deco.setAttribute('transform', `rotate(${spin || 0} 0 ${-R})`);
    };
    function render(api){
      api0 = api;
      const s = svg('svg', { viewBox: '0 0 600 330', class: 'hk3-scene' },
        svg('polygon', { points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${A[0]},${B[1]}`, fill: '#e9d8b4', stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linejoin': 'round' }),
        svg('line', { x1: 0, y1: B[1], x2: 600, y2: B[1], stroke: 'var(--ink)', 'stroke-width': 3 }));
      d = draw(id, { lying: lying ? 'end' : null });
      holder = svg('g', null, d.g);
      s.append(holder);
      put(.16);
      note = el('div.hk3-note');
      api.stage.append(s, note);
      api.prompt(t.n + (t.kind === 'can' ? (lying ? '（よこ）' : '（たて）') : '') + 'を さかに おくと？',
        t.say + 'を、' + (t.kind === 'can' ? (lying ? '横にして、' : '立てて、') : '') + '坂に置くと、転がるかな。止まるかな。');
      api.pick([{ label: '🔄 ころがる' }, { label: '✋ とまる' }], rolls ? 0 : 1, {
        then(){ tryIt(() => api0.done(whySay)); },
        hint(n){ if (n >= 2) api0.helped(); tryIt(() => api0.hint(why + '。ほんとうは どっちだったかな', whySay + 'ほんとうは、どっちだったかな。')); }
      });
    }
    /** put it on the slope and let go; a newer try takes over from one still moving */
    let tries = 0;
    function tryIt(then){
      const mine = ++tries, live = () => mine === tries;
      note.textContent = '';
      put(.16);
      if (rolls){
        Sound.sfx.swoosh();
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]) * (.86 - .16);
        animate(api0, 1300, k => { if (!live()) return; const e = ease(k); put(.16 + (.86 - .16) * e, e * len / R * 180 / Math.PI); },
          () => { if (!live()) return; note.textContent = '🔄 ' + why; if (then) then(); });
      } else {
        animate(api0, 700, k => { if (live()) put(.16, 0, Math.sin(k * Math.PI * 4) * 2.5 * (1 - k)); },
          () => { if (!live()) return; note.textContent = '✋ ' + why; if (then) then(); });
      }
    }
    return { kind: 'roll', render, rolls, solve(){ Labs._test.choose(rolls ? 0 : 1); } };
  }

  /* =============== だんかい1: a tower =============== */
  function stackQ(){
    const base = 'tissue', tray = shuffle(['dice', 'juice', 'ball']);
    const GROUND = 365, X = 290;
    const tower = [base];
    let api0, s, towerG, trayEl, busy = false;
    const heightOf = id => { const t = THINGS[id]; return t.kind === 'ball' ? t.r * 2 : t.h; };
    function render(api){
      api0 = api;
      s = svg('svg', { viewBox: '0 0 600 380', class: 'hk3-scene tall' },
        svg('line', { x1: 0, y1: GROUND, x2: 600, y2: GROUND, stroke: 'var(--ink)', 'stroke-width': 3 }));
      towerG = svg('g');
      s.append(towerG);
      trayEl = el('div.hk3-tray');
      api.stage.append(el('div.hk3-stackwrap', null, s));
      api.controls.append(trayEl);
      drawTower(); drawTray();
      api.prompt('ぜんぶ つんで たかい とうを つくろう', 'ぜんぶ積んで、高い塔を作ろう。下のものを、タップすると、上に乗せるよ。塔の一番上を、タップすると、戻せるよ。');
    }
    function drawTower(){
      clear(towerG);
      let y = GROUND;
      tower.forEach((id, i) => {
        const d = draw(id);
        d.g.setAttribute('transform', `translate(${X} ${y})`);
        if (i === tower.length - 1 && i > 0){ d.g.classList.add('hk3-top'); d.g.addEventListener('click', takeBack);
          d.g.setAttribute('role', 'button'); d.g.setAttribute('tabindex', '0'); d.g.setAttribute('aria-label', THINGS[id].n + 'を もどす'); keyPress(d.g); }
        towerG.append(d.g);
        y -= heightOf(id);
      });
      return y;
    }
    function drawTray(){
      clear(trayEl);
      tray.forEach(id => trayEl.append(el('button.btn.hk3-traybtn', { type: 'button', dataset: { id }, 'aria-label': THINGS[id].n,
        onclick(){ Sound.sfx.tap(); add(id); } }, icon(id), el('span', { text: THINGS[id].n }))));
    }
    function takeBack(){
      if (busy || tower.length < 2 || !api0.playing) return;
      tray.push(tower.pop());
      Sound.sfx.tap();
      drawTower(); drawTray();
    }
    function add(id){
      if (busy || !api0.playing || !tray.includes(id)) return;
      const top = tower[tower.length - 1];
      tray.splice(tray.indexOf(id), 1);
      if (THINGS[top].kind === 'ball'){
        /* on a ball, nothing stays: it slides off and comes back */
        busy = true;
        const y = drawTower();
        const d = draw(id), g = d.g;
        towerG.append(g);
        Sound.sfx.swoosh();
        animate(api0, 900, k => g.setAttribute('transform', `translate(${X + k * 190} ${y + k * k * (GROUND - y)}) rotate(${k * 70})`), () => {
          busy = false;
          tray.push(id);
          drawTower(); drawTray();
          const n = api0.miss();
          // from the second time, the way out: the ball can be taken off again
          if (n < 2) api0.hint('まるい ボールの うえには のらないね。ボールは どこに おくと いいかな', 'まるいボールの上には、乗らないね。ボールは、どこに置くといいかな。');
          else { api0.helped(); pulse($('.hk3-top', towerG));
            api0.hint('ボールの うえには のらないね。ボールを タップすると もどせるよ', 'まるいボールの上には、乗らないね。塔の一番上を、タップすると、戻せるよ。'); }
        });
        return;
      }
      tower.push(id);
      Sound.sfx.place();
      drawTower(); drawTray();
      if (!tray.length) api0.done('高い塔が、できたね！ボールは、一番上だね。');
    }
    return { kind: 'stack', render, get tower(){ return tower.slice(); }, get tray(){ return tray.slice(); }, add, takeBack,
      solve(){ ['dice', 'juice', 'ball'].forEach(add); } };
  }
  const pulse = n => { if (!n) return; n.classList.remove('hk3-pulse'); void n.getBoundingClientRect(); n.classList.add('hk3-pulse'); };

  /* =============== だんかい1: which group? =============== */
  function sortQ(){
    const ids = ['box', 'can', 'ball'].map(k => pick(BY_KIND(k)));
    ids.push(pick(Object.keys(THINGS).filter(k => THINGS[k].kind !== 'prism' && !ids.includes(k))));
    shuffle(ids).forEach((v, j) => { ids[j] = v; });
    let api0, i = 0, holder, count;
    function render(api){
      api0 = api;
      holder = el('div.hk3-one');
      count = el('div.hk3-sortcount');
      api.stage.append(holder, count);
      show();
    }
    function show(){
      const id = ids[i], t = THINGS[id];
      clear(holder).append(icon(id), el('b', { text: t.n }));
      count.textContent = (i + 1) + ' / ' + ids.length;
      api0.prompt(t.n + 'は どの なかま？', t.say + 'は、どの仲間かな。');
      api0.pick(GROUPS.map(g => ({ label: g.label })), GROUPS.findIndex(g => g.kind === t.kind), {
        then(){ i++; if (i < ids.length) show(); else api0.done('みんな、仲間に分けられたね！'); },
        hint(n){ api0.hint(FEATURE[t.kind], FEATURE_SAY[t.kind]); if (n >= 2) api0.helped(); }
      });
    }
    return { kind: 'sort', render, ids, get i(){ return i; },
      solve(){ while (i < ids.length) Labs._test.choose(GROUPS.findIndex(g => g.kind === THINGS[ids[i]].kind)); } };
  }

  /* =============== だんかい2: press a face onto the paper =============== */
  const SHAPE_NAME = { maru: 'まる', shikaku: 'しかく', sankaku: 'さんかく', ten: 'ちいさな てん' };
  const SHAPE_SAY = { maru: '丸', shikaku: '四角', sankaku: '三角', ten: '小さな点' };
  /* a can rolled on the paper is seen from above, its length up and down; it rolls
     to the right and the print grows behind it: as long as the can is, and as wide
     as once round. Shrunk alike to fit the paper. */
  function rollSize(t){
    const k = Math.min(1, 110 / t.h);
    return { k, L: 2 * Math.PI * t.rx * k, H: t.h * k };
  }
  const rollPose = (t, x, y) => `translate(${x} ${y}) rotate(90) scale(${rollSize(t).k}) translate(0 ${t.rx})`;
  /** what the inked face prints: [shape, the print drawn true to size] */
  function printOf(id, roll){
    const t = THINGS[id];
    if (t.kind === 'ball') return ['ten', g => g.append(svg('circle', { cx: 0, cy: 0, r: 6, fill: INK }))];
    if (t.kind === 'can'){
      if (roll){ const { L, H } = rollSize(t);
        return ['shikaku', g => g.append(svg('rect', { x: -L / 2, y: -H / 2, width: L, height: H, fill: INK, opacity: .85 }))]; }
      return ['maru', g => g.append(svg('circle', { cx: 0, cy: 0, r: t.rx, fill: INK, opacity: .85 }))];
    }
    if (t.kind === 'prism') return ['sankaku', g => g.append(svg('polygon', { points: `${-t.w / 2},${t.h / 2} ${t.w / 2},${t.h / 2} 0,${-t.h / 2}`, fill: INK, opacity: .85 }))];
    const k = Math.min(1, 110 / t.h);
    return ['shikaku', g => g.append(svg('rect', { x: -t.w * k / 2, y: -t.h * k / 2, width: t.w * k, height: t.h * k, fill: INK, opacity: .85 }))];
  }
  function shapeIcon(kind, w, h){
    const s = svg('svg', { viewBox: '-50 -50 100 100', class: 'hk3-shapeicon' });
    if (kind === 'maru') s.append(svg('circle', { r: 34, fill: INK }));
    if (kind === 'ten') s.append(svg('circle', { r: 6, fill: INK }));
    if (kind === 'sankaku') s.append(svg('polygon', { points: '-38,32 38,32 0,-36', fill: INK }));
    if (kind === 'shikaku'){ const k = 72 / Math.max(w || 1, h || 1); const W = (w || 1) * k, H = (h || 1) * k; s.append(svg('rect', { x: -W / 2, y: -H / 2, width: W, height: H, fill: INK })); }
    return s;
  }
  const PAPER = { x: 50, y: 200, w: 500, h: 140 };
  function paperScene(){
    const s = svg('svg', { viewBox: '0 0 600 350', class: 'hk3-scene' },
      svg('rect', { x: PAPER.x, y: PAPER.y, width: PAPER.w, height: PAPER.h, rx: 6, fill: '#fff', stroke: 'var(--card-edge)', 'stroke-width': 3 }));
    const prints = svg('g'), hold = svg('g');
    s.append(prints, hold);
    return { s, prints, hold };
  }
  /** move a thing down onto the paper and leave its face there */
  function press(api, sc, id, roll, cx, then){
    /* a newer press takes over from one still moving */
    const mine = sc.seq = (sc.seq || 0) + 1, live = () => mine === sc.seq;
    const t = THINGS[id];
    const d = draw(id, { ink: true, lying: roll ? 'side' : null });
    clear(sc.hold).append(d.g);
    const midY = PAPER.y + PAPER.h / 2, from = [170, 150];
    const g = svg('g'); sc.prints.append(g);
    if (roll){
      const { L, H } = rollSize(t), x0 = cx - L / 2;
      animate(api, 1400, k => {
        if (!live()) return;
        const e = ease(k);
        d.g.setAttribute('transform', rollPose(t, x0 + e * L, midY));
        clear(g); g.append(svg('rect', { x: x0, y: midY - H / 2, width: e * L, height: H, fill: INK, opacity: .85 }));
      }, () => { if (!live()) return; clear(sc.hold); if (then) then(); });
      return;
    }
    const [, paint] = printOf(id, false);
    animate(api, 650, k => {
      if (!live()) return;
      const e = ease(k);
      /* the inked face's middle comes down onto the middle of the paper */
      const lift = t.kind === 'ball' ? t.r : t.kind === 'can' ? t.h : t.h / 2;
      d.g.setAttribute('transform', `translate(${from[0] + (cx - from[0]) * e} ${from[1] + (midY + lift - from[1]) * e})`);
    }, () => {
      if (!live()) return;
      g.setAttribute('transform', `translate(${cx} ${midY})`);
      paint(g);
      Sound.sfx.place();
      api.later(() => { if (!live()) return; clear(sc.hold); if (then) then(); }, api.instant ? 0 : 350);
    });
  }
  /** this inked face: what shape will it leave? */
  function stampQ(id, roll){
    const t = THINGS[id];
    const [shape] = printOf(id, roll);
    const others = sample(['maru', 'shikaku', 'sankaku', 'ten'].filter(k => k !== shape), 2);
    const choices = shuffle([shape].concat(others));
    let api0, sc, presses = 0;
    function render(api){
      api0 = api;
      sc = paperScene();
      const d = draw(id, { ink: true, lying: roll ? 'side' : null });
      d.g.setAttribute('transform', roll ? rollPose(t, 120, 100) : 'translate(170 150)');
      sc.hold.append(d.g);
      api.stage.append(sc.s);
      api.prompt(roll ? t.n + 'を かみの うえで ころがすと？' : 'あおい めんを かみに おすと どんな かたち？',
        roll ? t.say + 'に、インクをぬって、紙の上で転がすと、どんな形が写るかな。'
          : t.say + 'の、青い面に、インクをぬったよ。紙に押すと、どんな形が、写るかな。');
      /* a しかく is drawn the shape this face would leave; any other one, square */
      const dims = roll ? [rollSize(t).L, rollSize(t).H] : t.kind === 'box' ? [t.w, t.h] : [1, 1];
      api.pick(choices.map(k => ({ node: shapeIcon(k, ...(k === shape ? dims : [1, 1])), label: SHAPE_NAME[k] })), choices.indexOf(shape), {
        then(){ doPress(() => api0.done(SHAPE_SAY[shape] + 'が、写ったね！')); },
        hint(n){ if (n >= 2) api0.helped(); doPress(() => api0.hint('おして みたよ。' + SHAPE_NAME[shape] + 'が うつったね', '押してみたよ。' + SHAPE_SAY[shape] + 'が、写ったね。')); }
      });
    }
    function doPress(then){
      clear(sc.prints);
      presses++;
      press(api0, sc, id, roll, 300, then);
    }
    return { kind: 'stamp', render, shape, choices, solve(){ Labs._test.choose(choices.indexOf(shape)); } };
  }
  /** the print is on the paper: which thing made it? */
  function whichQ(not){                   // `not`: a shape already asked about
    const shapeOf = id => printOf(id, false)[0];
    const ans = pick(['dice', 'tissue', 'juice', 'prism', 'paper', 'snack'].filter(id => shapeOf(id) !== not));
    const pool = Object.keys(THINGS).filter(k => k !== ans && shapeOf(k) !== shapeOf(ans) && THINGS[k].kind !== 'ball');
    const choices = shuffle([ans].concat(sample(pool, 2)));
    let api0, sc;
    function render(api){
      api0 = api;
      sc = paperScene();
      const g = svg('g', { transform: `translate(300 ${PAPER.y + PAPER.h / 2})` });
      printOf(ans, false)[1](g);
      sc.prints.append(g);
      api.stage.append(sc.s);
      api.prompt('この かたちは どれを おして うつした？', 'この形は、どれを押して、写したのかな。');
      api.pick(choices.map(id => ({ node: icon(id, { ink: true }), label: THINGS[id].n, aria: THINGS[id].n })), choices.indexOf(ans), {
        then(){ press(api0, sc, ans, false, 300, () => api0.done('ぴったり、重なったね！')); },
        hint(n, v){
          if (n >= 2) api0.helped();
          // the last try is wiped first: a square printed over a triangle was neither
          Array.from(sc.prints.children).forEach(c => { if (c !== g) c.remove(); });
          /* the child's choice is pressed beside it: a different shape comes out */
          if (v != null && choices[v] !== ans) press(api0, sc, choices[v], false, 470, () => api0.hint(THINGS[choices[v]].n + 'だと ' + SHAPE_NAME[shapeOf(choices[v])] + 'が うつったね。かたちが ちがうね',
            THINGS[choices[v]].say + 'だと、' + SHAPE_SAY[shapeOf(choices[v])] + 'が、写ったね。形が、ちがうね。'));
        }
      });
    }
    return { kind: 'which', render, ans, shape: shapeOf(ans), choices, solve(){ Labs._test.choose(choices.indexOf(ans)); } };
  }

  /* =============== だんかい3: what is in the bag? =============== */
  const CLUES = {
    box: [['たいらな ところが あるよ', '平らなところが、あるよ。'], ['どう おいても ころがらないよ', 'どう置いても、転がらないよ。'], ['めんは ぜんぶ しかくだよ', '面は、全部、四角だよ。']],
    can: [['たいらな ところが あるよ', '平らなところが、あるよ。'], ['よこに すると ころがるよ', '横にすると、転がるよ。'], ['たいらな めんは まるが 2つ', '平らな面は、丸が二つ。']],
    ball: [['ころがるよ', '転がるよ。'], ['たいらな ところが ないよ', '平らなところが、ないよ。'], ['どこを さわっても まるいよ', 'どこを触っても、丸いよ。']],
    prism: [['たいらな ところが あるよ', '平らなところが、あるよ。'], ['ころがらないよ', '転がらないよ。'], ['さんかくの めんが あるよ', '三角の面が、あるよ。']]
  };
  const PICTURE = { box: 'dice', can: 'juice', ball: 'ball', prism: 'prism' };
  function bagQ(kind){
    const others = sample(['box', 'can', 'ball', 'prism'].filter(k => k !== kind), 2);
    const kinds = shuffle([kind].concat(others));
    let api0, shown = 0, list, bag, more;
    function render(api){
      api0 = api;
      bag = svg('svg', { viewBox: '0 0 200 200', class: 'hk3-bag' },
        svg('path', { d: 'M40 70 Q30 190 100 190 Q170 190 160 70 Z', fill: '#c9a26b', stroke: 'var(--ink)', 'stroke-width': 4, 'stroke-linejoin': 'round' }),
        svg('path', { d: 'M40 70 Q100 50 160 70', fill: 'none', stroke: 'var(--ink)', 'stroke-width': 4 }),
        svg('path', { d: 'M70 62 Q100 20 130 62', fill: 'none', stroke: '#8c6239', 'stroke-width': 7, 'stroke-linecap': 'round' }),
        svg('text', { x: 100, y: 150, 'text-anchor': 'middle', 'font-size': 64, 'font-weight': 800, fill: '#7a5532' }, '？'));
      list = el('ul.hk3-clues');
      api.stage.append(el('div.hk3-bagwrap', null, bag, list));
      more = el('button.btn.hk3-more', { type: 'button', onclick(){ Sound.sfx.tap(); next(); } }, '🔍 もう ひとつ きく');
      api.controls.append(more);
      const firstClue = next(true);
      api.prompt('ふくろの なかは どれ？', '袋の中に、何か入っているよ。手でさわった、ヒントを聞いて、どれか当てよう。' + firstClue);
      api.pick(kinds.map(k => ({ node: icon(PICTURE[k]), label: THINGS[PICTURE[k]].n })), kinds.indexOf(kind), {
        then(){ open(); },
        hint(n){ if (n >= 2) api0.helped(); next(); }
      });
    }
    function next(first){
      if (shown >= 3){ if (!first) api0.hint('ヒントは これで ぜんぶだよ', 'ヒントは、これで全部だよ。'); return ''; }
      const [t, say] = CLUES[kind][shown++];
      list.append(el('li', { text: '✋ ' + t }));
      if (shown >= 3) more.disabled = true;
      if (first) return say;
      api0.hint('✋ ' + t, say);
      return say;
    }
    function open(){
      clear(bag);
      bag.setAttribute('viewBox', '0 0 1 1');
      const big = icon(PICTURE[kind]);
      big.classList.add('hk3-out');
      bag.replaceWith(big);
      api0.done(THINGS[PICTURE[kind]].say + 'だったね！');
    }
    return { kind: 'bag', render, answer: kind, kinds, next, get shown(){ return shown; }, solve(){ Labs._test.choose(kinds.indexOf(kind)); } };
  }

  /* =============== だんかい3: build the same =============== */
  const U = 56, COLS = 4, ROWS = 4;
  const PIECES = {
    cube: { w: 1, n: 'しかくの つみき', c: '#f4a261' },
    brick: { w: 2, n: 'ながい つみき', c: '#ffd166' },
    can: { w: 1, n: 'つつ', c: '#e63946' },
    roof: { w: 1, n: 'さんかく', c: '#90be6d', pointed: true },
    ball: { w: 1, n: 'ボール', c: '#4cc9f0', round: true }
  };
  const BUILDS = {
    tou: { n: 'とう', p: [['cube', 1, 0], ['can', 1, 1], ['roof', 1, 2]], extra: 'ball' },
    balltou: { n: 'ボールの とう', p: [['cube', 1, 0], ['cube', 1, 1], ['ball', 1, 2]], extra: 'roof' },
    ouchi: { n: 'おうち', p: [['cube', 1, 0], ['cube', 2, 0], ['brick', 1, 1], ['roof', 1, 2], ['roof', 2, 2]], extra: 'ball' },
    roket: { n: 'ロケット', p: [['cube', 0, 0], ['can', 1, 0], ['cube', 2, 0], ['can', 1, 1], ['roof', 1, 2]], extra: 'ball' },
    kaidan: { n: 'かいだん', p: [['cube', 0, 0], ['cube', 1, 0], ['cube', 1, 1], ['cube', 2, 0], ['cube', 2, 1], ['cube', 2, 2]], extra: 'roof' }
  };
  function pieceSVG(kind, x, y, cls){
    const p = PIECES[kind], X = x * U, Y = (ROWS - 1 - y) * U, W = p.w * U;
    const g = svg('g', { class: 'hk3-piece' + (cls ? ' ' + cls : ''), 'data-kind': kind });
    const st = { stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linejoin': 'round' };
    if (kind === 'roof') g.append(svg('polygon', Object.assign({ points: `${X + 2},${Y + U - 2} ${X + W - 2},${Y + U - 2} ${X + W / 2},${Y + 4}`, fill: p.c }, st)));
    else if (kind === 'ball') g.append(svg('circle', Object.assign({ cx: X + U / 2, cy: Y + U / 2, r: U / 2 - 3, fill: p.c }, st)));
    else if (kind === 'can') g.append(svg('path', Object.assign({ d: `M${X + 6},${Y + 10} L${X + 6},${Y + U - 2} L${X + U - 6},${Y + U - 2} L${X + U - 6},${Y + 10}`, fill: p.c }, st)),
      svg('ellipse', Object.assign({ cx: X + U / 2, cy: Y + 10, rx: U / 2 - 6, ry: 7, fill: lighter(p.c) }, st)));
    else g.append(svg('rect', Object.assign({ x: X + 2, y: Y + 2, width: W - 4, height: U - 4, rx: 4, fill: p.c }, st)));
    return g;
  }
  function buildQ(bid){
    const plan = BUILDS[bid];
    const counts = {};
    plan.p.forEach(([k]) => { counts[k] = (counts[k] || 0) + 1; });
    counts[plan.extra] = (counts[plan.extra] || 0) + 1;
    const placed = [];
    let api0, board, ghostG, piecesG, trayEl, sel = null, busy = false;
    const heights = () => {
      const h = Array(COLS).fill(0), top = Array(COLS).fill(null);
      placed.forEach(([k, x, y]) => { for (let c = x; c < x + PIECES[k].w; c++) if (y + 1 > h[c]){ h[c] = y + 1; top[c] = k; } });
      return { h, top };
    };
    const left = k => counts[k] - placed.filter(p => p[0] === k).length;
    function render(api){
      api0 = api;
      const W = COLS * U, H = ROWS * U;
      board = svg('svg', { viewBox: `-6 -6 ${W + 12} ${H + 12}`, class: 'hk3-board' });
      for (let c = 0; c < COLS; c++) board.append(svg('rect', { x: c * U, y: 0, width: U, height: H, fill: c % 2 ? '#f6efe2' : '#fbf6ec', class: 'hk3-col', 'data-c': String(c) }));
      board.append(svg('line', { x1: -6, y1: H, x2: W + 6, y2: H, stroke: 'var(--ink)', 'stroke-width': 4 }));
      ghostG = svg('g', { 'pointer-events': 'none' });
      piecesG = svg('g', { 'pointer-events': 'none' });
      board.append(piecesG, ghostG);
      $$('.hk3-col', board).forEach(r => tappable(r, () => drop(Number(r.dataset.c))));
      const model = svg('svg', { viewBox: `-6 -6 ${W + 12} ${H + 12}`, class: 'hk3-model' },
        svg('line', { x1: -6, y1: H, x2: W + 6, y2: H, stroke: 'var(--ink)', 'stroke-width': 4 }),
        plan.p.map(([k, x, y]) => pieceSVG(k, x, y)));
      trayEl = el('div.hk3-tray');
      const undo = el('button.btn.hk3-undo', { type: 'button', onclick(){ Sound.sfx.tap(); if (!busy && placed.length){ placed.pop(); draw2(); } } }, '↩️ もどす');
      const check = el('button.btn.btn-accent.hk3-check', { type: 'button', onclick(){ if (UI.echo()) return; Sound.sfx.tap(); judge(); } }, '✋ できた！');
      api.stage.append(el('div.hk3-buildwrap', null, el('div.hk3-modelbox', null, el('span', { text: 'おてほん' }), model), board));
      api.controls.append(trayEl, undo, check);
      draw2();
      api.prompt('おてほんと おなじに つもう', 'お手本と、同じに積もう。下のつみきを選んで、置きたい列を、タップしてね。');
    }
    function draw2(){
      clear(piecesG);
      placed.forEach(([k, x, y]) => piecesG.append(pieceSVG(k, x, y)));
      clear(trayEl);
      Object.keys(counts).forEach(k => {
        const n = left(k);
        const ic = svg('svg', { viewBox: `-4 ${(ROWS - 1) * U - 4} ${PIECES[k].w * U + 8} ${U + 8}`, class: 'hk3-pieceicon' }, pieceSVG(k, 0, 0));
        trayEl.append(el('button.btn.hk3-pick' + (sel === k ? '.on' : ''), { type: 'button', dataset: { kind: k }, disabled: n ? null : true,
          'aria-label': PIECES[k].n + ' のこり ' + n,
          onclick(){ Sound.sfx.tap(); sel = k; api0.note(null); draw2(); } }, ic, el('b', { text: '×' + n })));
      });
      if (sel && !left(sel)) sel = null;
    }
    function drop(c){
      if (busy || !api0.playing || !Number.isInteger(c)) return;
      if (!sel || !left(sel)){ api0.note('さきに したの つみきを えらんでね', '先に、下のつみきを、選んでね。'); return; }
      const p = PIECES[sel], x = Math.min(c, COLS - p.w);
      const { h, top } = heights();
      const cols = []; for (let k = x; k < x + p.w; k++) cols.push(k);
      const y = Math.max.apply(null, cols.map(k => h[k]));
      const under = cols.map(k => h[k] === y && y > 0 ? top[k] : null);
      let why = null;
      if (y >= ROWS) why = ['もう うえに おけないよ', 'もう、上に、置けないよ。'];
      else if (p.w > 1 && cols.some(k => h[k] !== y)) why = ['ななめに なっちゃうね。したの たかさを そろえよう', 'ななめに、なっちゃうね。下の高さを、そろえよう。'];
      else if (under.some(k => k && PIECES[k].round)) why = ['まるい ボールの うえには のらないね', '丸いボールの上には、乗らないね。'];
      else if (under.some(k => k && PIECES[k].pointed)) why = ['とがった さんかくの うえには のらないね', 'とがった三角の上には、乗らないね。'];
      if (why){
        busy = true;
        const g = pieceSVG(sel, x, Math.min(y, ROWS - 1), 'hk3-fall');
        piecesG.append(g);
        Sound.sfx.wrong();
        api0.note(why[0], why[1]);
        api0.later(() => { busy = false; draw2(); }, 700);
        return;
      }
      placed.push([sel, x, y]);
      api0.note(null);
      Sound.sfx.place();
      draw2();
    }
    const norm = list => {
      if (!list.length) return '';
      const mx = Math.min.apply(null, list.map(p => p[1]));
      return list.map(([k, x, y]) => k + '@' + (x - mx) + ',' + y).sort().join(' ');
    };
    function judge(){
      if (busy || !api0.playing) return;
      if (norm(placed) === norm(plan.p)){ clear(ghostG); api0.done('お手本と、同じだね！' + plan.n + 'が、できたよ。'); return; }
      const n = api0.miss();
      /* the おてほん laid over the build: what is missing or extra shows */
      clear(ghostG);
      const mx = placed.length ? Math.min.apply(null, placed.map(p => p[1])) : Math.min.apply(null, plan.p.map(p => p[1]));
      const pmx = Math.min.apply(null, plan.p.map(p => p[1]));
      const wide = Math.max.apply(null, plan.p.map(p => p[1] + PIECES[p[0]].w)) - pmx;
      const sh = Math.max(0, Math.min(COLS - wide, mx)) - pmx;
      plan.p.forEach(([k, x, y]) => { const g = pieceSVG(k, x + sh, y, 'hk3-ghost'); ghostG.append(g); });
      api0.hint('おてほんを かさねて みたよ。てんせんの ところを くらべて みよう', 'お手本を、重ねてみたよ。点線のところを、くらべてみよう。');
      if (n >= 2){
        api0.helped();
        const need = plan.p.find(([k, x, y]) => !placed.some(p => p[0] === k && p[1] === x + sh && p[2] === y));
        if (need){ const b = $('.hk3-pick[data-kind="' + need[0] + '"]', trayEl); pulse(b); }
      }
    }
    return { kind: 'build', render, plan, get placed(){ return placed.slice(); },
      select(k){ sel = k; draw2(); }, drop, judge,
      solve(){
        placed.length = 0;
        plan.p.slice().sort((a, b) => a[2] - b[2]).forEach(([k, x]) => { sel = k; drop(x); });
        judge();
      } };
  }

  const steps = [
    { t: 'ころがる？ つめる？', d: 'さかに おく・つむ・なかまに わける', ico: '🛝', say: '転がる、積める',
      make(){
        /* the same can both ways round: lying it rolls, standing it stays */
        const can = pick(['juice', 'paper']);
        const first = shuffle([rollQ(pick(['ball', 'orange', 'melon'])), rollQ(pick(['dice', 'tissue', 'snack', 'block']))]);
        return [first[0], rollQ(can, true), stackQ(), chance(.5) ? rollQ(can, false) : first[1], sortQ()];
      } },
    { t: 'かたちを うつそう', d: 'めんを おすと どんな かたち？', ico: '🖐️', say: '形を写そう',
      make(){                            // しかく and まる in either order, and the two「どれを おした？」of different shapes
        const which = whichQ();
        return shuffle([stampQ(pick(['dice', 'tissue', 'block'])), stampQ(pick(['juice', 'paper']))]).concat(which,
          chance(.5) ? stampQ('prism') : stampQ(pick(['ball', 'orange'])), chance(.5) ? stampQ(pick(['juice', 'wrap']), true) : whichQ(which.shape));
      } },
    { t: 'ふくろの なかは？', d: 'さわった ヒントで あてる・おなじに つむ', ico: '👜', say: '袋の中は',
      make(){
        const k = shuffle(['box', 'can', 'ball', 'prism']);
        return [bagQ(k[0]), buildQ(pick(['tou', 'balltou'])), bagQ(k[1]), buildQ(pick(['ouchi', 'roket', 'kaidan'])), bagQ(k[2])];
      } }
  ];

  return {
    id: 'hako', world: 'mori', ico: '🧊', name: 'はこ・つつ・ボール',
    say: '箱、筒、ボール。転がしたり、積んだり、形を写したりしよう。段階を選んでね。',
    lead: 'はこ・つつ・ボールを ころがしたり、つんだり、かたちを うつしたり しよう',
    adult: 'おうちのかたへ：1年生の最初の図形「かたちあそび」（ものの形）です。転がる・積める・仲間分け、面を紙に写す、袋の中の形を手ざわりのヒントで当てる、お手本どおりに積む、を扱います。答えはどれも、坂に置く・積む・紙に押す・お手本を重ねる、で確かめられます。画面は実物の代わりにはならないので、おうちミッションで空き箱や缶を転がしてみてください。段階ごとにポケモンが1匹いて、その段階を1回最後まで終えると（ヒントを使っていても）仲間になります。5問中4問をヒントなしでできると「じぶんで できた」の印が付きます。星には入りません。',
    steps,
    _q: { rollQ, stackQ, sortQ, stampQ, whichQ, bagQ, buildQ, THINGS, BUILDS }
  };
})();
