/* ===========================================================
   09 — じぶんで かこう: a numeral written by the child, not traced
   ===========================================================
   すうじを なぞろう ended where the tracing ended. The line that appeared under the
   finger was the model's own, so a child had never once seen a numeral of theirs, and
   never had to know how it goes: the road was always there. Children who copied a letter
   after studying it and wrote it themselves learned its form better than those who only
   traced it, and the road was best taken away step by step.

   So the second time a numeral comes up in a sitting it is written on an empty card,
   with a small model to look at. What the child wrote stays as they wrote it. When it is
   not the numeral yet, nobody says ✕: the model is laid over their own line, where the
   difference can be seen; then the card has a dotted road to write along; and if that is
   still hard, the tracing they know comes back. Nothing here takes a star away — a hand
   that is not ready is not a mistake about numbers.

   `Writing.judge` is the eye that looks at the line. It is a kind one: big or small,
   leaning, wobbly, lifted halfway are all fine. It looks for the shape, which way it
   faces, and whether it was begun where a numeral is begun.
   =========================================================== */
'use strict';

const Writing = (() => {
  const H = 140, W = 100, N = 48;
  const NEAR = 14;                // how far off the model a line may lie, of 140 high, and still be it
  const SHAPE = 12;               // the same for the ink alone, whatever order it was drawn in
  const SMALL = 14;               // less than this from end to end is a tap, not a numeral
  const SAME_EITHER_WAY = [0, 1, 8];   // nothing to say about which way these face

  const lenOf = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i][0], pts[i][1], pts[i - 1][0], pts[i - 1][1]); return s; };
  const boxOf = pts => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  /** n points evenly along the ink, stroke after stroke (the jump between two is not ink) */
  function along(strokes, n){
    const total = strokes.reduce((s, st) => s + lenOf(st), 0), out = [];
    if (!total) return strokes.length ? Array.from({ length: n }, () => strokes[0][0].slice()) : [];
    let k = 0, done = 0;
    for (const st of strokes){
      for (let i = 1; i < st.length; i++){
        const [ax, ay] = st[i - 1], [bx, by] = st[i], d = dist(ax, ay, bx, by);
        while (k < n && k * total / (n - 1) <= done + d + 1e-6){
          const t = d ? Math.max(0, Math.min(1, (k * total / (n - 1) - done) / d)) : 0;
          out.push([ax + (bx - ax) * t, ay + (by - ay) * t]); k++;
        }
        done += d;
      }
    }
    const last = strokes[strokes.length - 1];
    while (out.length < n) out.push(last[last.length - 1].slice());
    return out;
  }
  /** how far the child's line is from a model, measured by `how` after it is moved and
      stretched onto it. One scale for the height; the width may be up to 1.6 times off it,
      as children's numerals are thin or fat, but the more it is the further off it counts:
      squeezed for nothing, a 7 was as good a 1 as a 1 */
  function apart(pts, m, how){
    const a = boxOf(pts), to = m.box, s = a.h > a.w * .35 ? to.h / a.h : Math.max(to.w, to.h) / Math.max(a.w, a.h, 1);
    const bar = to.w < to.h * .25 && a.w < a.h * .3;          // an upright 1 has no width to match
    const sx = bar ? s : Math.max(s / 1.6, Math.min(s * 1.6, to.w / Math.max(a.w, 1)));
    return how(pts.map(([x, y]) => [to.cx + (x - a.cx) * sx, to.cy + (y - a.cy) * s]), m.pts) + 10 * Math.abs(Math.log(sx / s));
  }
  /** the mean distance between two lines walked from their beginnings, at any pace */
  function walkBoth(a, b){
    const n = a.length, band = 11, INF = 1e9;
    let prev = new Array(n).fill(INF), steps = new Array(n).fill(1);
    for (let i = 0; i < n; i++){
      const row = new Array(n).fill(INF), cnt = new Array(n).fill(1);
      for (let j = Math.max(0, i - band); j <= Math.min(n - 1, i + band); j++){
        const d = dist(a[i][0], a[i][1], b[j][0], b[j][1]);
        if (!i && !j){ row[j] = d; cnt[j] = 1; continue; }
        let best = INF, c = 1;
        if (i && prev[j] < best){ best = prev[j]; c = steps[j]; }
        if (j && row[j - 1] < best){ best = row[j - 1]; c = cnt[j - 1]; }
        if (i && j && prev[j - 1] <= best){ best = prev[j - 1]; c = steps[j - 1]; }
        row[j] = best + d; cnt[j] = c + 1;
      }
      prev = row; steps = cnt;
    }
    return prev[n - 1] / steps[n - 1];
  }
  /** how far apart two drawings are as ink alone: no order, no direction */
  function inkApart(a, b){
    const one = (p, q) => p.reduce((s, [x, y]) => s + Math.min(...q.map(([u, v]) => dist(x, y, u, v))), 0) / p.length;
    return Math.max(one(a, b), one(b, a));
  }

  /* The ways a numeral is properly written. The model first; then the forms seen in
     schoolbooks and in grown-ups' hands: a plain bar for 1, 7 with its short first stroke,
     9 with a straight leg, 4 and 5 with straight corners. */
  const also = {
    1: [[[[52,16],[52,126]]]],
    4: [[[[60,16],[18,86],[88,86]], [[62,50],[62,126]]], [[[40,18],[20,80],[88,80]], [[62,30],[62,126]]]],
    5: [[[[32,22],[30,66],[56,58],[76,78],[72,108],[50,124],[24,114]], [[32,22],[78,22]]]],
    7: [[[[22,26],[22,46]], [[22,26],[80,26],[62,66],[44,126]]], [[[22,46],[22,26],[80,26],[62,66],[44,126]]], [[[22,26],[80,26],[40,126]]]],
    9: [[[[68,34],[52,20],[32,28],[28,48],[42,64],[60,58],[68,36],[68,80],[66,126]]]],
    3: [[[[24,30],[46,18],[70,30],[64,54],[44,66],[72,78],[78,102],[54,124],[24,112]]]],
    2: [[[[24,38],[46,18],[72,32],[68,58],[44,88],[22,120],[50,120],[82,120]]]]
  };
  let models = null;
  function build(){
    if (models) return models;
    models = {};
    const entry = (strokes, flip) => {
      const s = flip ? strokes.map(st => st.map(([x, y]) => [W - x, y])) : strokes;
      const pts = along(s, N);
      return { pts, box: boxOf(pts) };
    };
    for (const d in DIGIT_STROKES){
      const forms = [DIGIT_STROKES[d]].concat((also[d] || []).map(f => f.map(c => c.length > 3 && d !== '4' ? smooth(c, 10) : c)));
      models[d] = { right: forms.map(f => entry(f)), flipped: forms.map(f => entry(f, true)) };
    }
    return models;
  }
  const nearest = (pts, forms, how) => Math.min(...forms.map(m => apart(pts, m, how)));

  /** { ok } or { ok: false, why }: 'empty', 'small', 'mirror' (the other way round),
      'order' (the right shape, begun or turned the other way), 'shape' */
  function judge(d, strokes){
    const M = build(), ink = strokes.filter(s => s.length);
    if (!ink.length) return { ok: false, why: 'empty' };
    const box = boxOf([].concat(...ink));
    if (Math.max(box.w, box.h) < SMALL) return { ok: false, why: 'small' };
    // a spot left by a resting finger is not part of the numeral
    const big = ink.filter(s => lenOf(s) >= Math.max(box.w, box.h) * .07);
    const pts = along(big.length ? big : ink, N);
    const mine = nearest(pts, M[d].right, walkBoth);
    const turned = SAME_EITHER_WAY.includes(Number(d)) ? Infinity : nearest(pts, M[d].flipped, walkBoth);
    let other = Infinity;
    for (const k in M) if (k !== String(d)) other = Math.min(other, nearest(pts, M[k].right, walkBoth));
    /* between two it could be, it is the one that was asked for; but any numeral drawn thin
       is nearly a 1, so a 1 has to be the nearest */
    if (mine <= NEAR && mine <= other + (String(d) === '1' ? 0 : 2.5) && mine <= turned) return { ok: true, far: mine };
    const shape = nearest(pts, M[d].right, inkApart);
    const shapeTurned = SAME_EITHER_WAY.includes(Number(d)) ? Infinity : nearest(pts, M[d].flipped, inkApart);
    if (shapeTurned <= SHAPE && shapeTurned < shape * .8) return { ok: false, why: 'mirror', far: mine };
    let otherShape = Infinity;
    for (const k in M) if (k !== String(d)) otherShape = Math.min(otherShape, nearest(pts, M[k].right, inkApart));
    if (shape <= SHAPE && shape <= otherShape) return { ok: false, why: 'order', far: mine };
    return { ok: false, why: 'shape', far: mine };
  }

  /** the model laid over what the child wrote: as big as theirs, where theirs is */
  function over(d, strokes){
    const a = boxOf([].concat(...strokes)), m = boxOf([].concat(...DIGIT_STROKES[d]));
    const s = Math.max(.25, Math.min(1.5, Math.max(a.h / m.h, Math.min(1, a.w / Math.max(m.w, 1)))));
    return DIGIT_STROKES[d].map(st => st.map(([x, y]) => [a.cx + (x - m.cx) * s, a.cy + (y - m.cy) * s]));
  }

  /* ---------- kept in the child's record ----------
     A point is two characters, 64 steps each way over the card (about two hundredths of
     its height); a space between strokes. */
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const X0 = -40, XW = 180;
  function pack(strokes){
    const total = strokes.reduce((s, st) => s + lenOf(st), 0), gap = Math.max(3.4, total / 100);
    const at = (v, lo, size) => ABC[Math.max(0, Math.min(63, Math.round((v - lo) / size * 63)))];
    return strokes.filter(s => s.length).slice(0, 8).map(st => {
      const n = Math.max(2, Math.min(110, Math.round(lenOf(st) / gap) + 1));
      return along([st.length > 1 ? st : [st[0], st[0]]], n).map(([x, y]) => at(x, X0, XW) + at(y, 0, H)).join('');
    }).join(' ').slice(0, 400);
  }
  function unpack(text){
    return String(text || '').split(' ').filter(s => s.length > 1).map(s => {
      const out = [];
      for (let i = 0; i + 1 < s.length; i += 2) out.push([X0 + ABC.indexOf(s[i]) / 63 * XW, ABC.indexOf(s[i + 1]) / 63 * H]);
      // the steps of the grid rounded off again; the two ends stay where they are
      return out.map((p, k) => k && k < out.length - 1 ? [0, 1].map(j => (out[k - 1][j] + 2 * p[j] + out[k + 1][j]) / 4) : p);
    });
  }
  /** a small picture of a numeral: the child's own ink, or the model's */
  function picture(strokes, cls){
    const b = boxOf([].concat(...strokes)), m = 11, size = Math.max(b.h, b.w * 1.1, 40) + m * 2;
    return svg('svg', { viewBox: [b.cx - size * .42, b.cy - size / 2, size * .84, size].map(v => v.toFixed(1)).join(' '), class: cls || '', 'aria-hidden': 'true' },
      strokes.map(st => svg('path', { d: toPath(st), fill: 'none', 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })));
  }

  /* ---------- where they are kept ---------- */
  const ORDER = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const dayText = d => { const t = Store.dateOfDay(d); return (t.getMonth() + 1) + '/' + t.getDate(); };
  /** the numerals written so far, in the album: each in the child's own hand. Touched, the
      first one written and the latest stand side by side */
  function shelf(){
    const kept = Store.writing(), have = ORDER.filter(d => kept[d]);
    if (!have.length) return null;
    const two = el('div.write-two', { hidden: true }), cells = {};
    const show = d => {
      const [d0, a, d1, b] = kept[d], on = two.dataset.d === d && !two.hidden;
      ORDER.forEach(k => { if (cells[k]) cells[k].setAttribute('aria-pressed', String(k === d && !on)); });
      clear(two); two.hidden = on; two.dataset.d = d;
      if (on) return;
      const card = (name, day, ink) => el('figure.write-big', null, picture(unpack(ink), 'mine'),
        el('figcaption', null, el('b', { text: name }), ' ' + dayText(day)));
      two.append(card(d1 > d0 ? 'はじめて' : 'じぶんで', d0, a));
      if (d1 > d0) two.append(el('span.write-to', { text: '▶', 'aria-hidden': 'true' }), card('いま', d1, b));
      Sound.say(d === '0' ? '自分で、できたね。' : numKana(Number(d)) + '、書けたね。', { delay: 60 });
    };
    return el('section.write-shelf', { 'aria-label': 'じぶんで かいた すうじ' },
      el('div.growth-head', null, el('span', { text: '✏️', 'aria-hidden': 'true' }), el('b', { text: 'じぶんで かいた すうじ' }),
        el('small', { text: have.length + '／10' })),
      el('div.write-cells', null, ORDER.map(d => kept[d]
        ? (cells[d] = el('button.write-cell', { type: 'button', 'aria-label': 'じぶんで かいた ' + d, 'aria-pressed': 'false',
            onclick(){ Sound.sfx.tap(); show(d); } }, picture(unpack(kept[d][3]), 'mine')))
        : el('div.write-cell.none', { role: 'img', 'aria-label': d + ' は まだ' }, picture(DIGIT_STROKES[d])))),
      two);
  }

  return { judge, over, pack, unpack, picture, shelf, ORDER, dayText, _test: { along, boxOf } };
})();
