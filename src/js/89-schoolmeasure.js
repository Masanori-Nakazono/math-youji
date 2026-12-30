/* ===========================================================
   89 — しょうがっこうの さんすう: ながさ and せいり boards
   =========================================================== */
'use strict';

/* The boards of units 5 and 6 (the shape of a question is in 89-schoolkit.js). Both units
   come to the same thing: put the ends in line, and what sticks out can be seen. A ribbon
   is moved to the starting line, a side that cannot be moved is copied on a tape, a pile
   of animals is stacked from the bottom.

   A length is a number of squares here, never a guess at what the screen shows, so which
   one is longer is worked out from the numbers. What a finger counts is counted by
   pressing the whole ribbon or the whole column: one press, one more square. */
const SchoolMeasure = (() => {
  const num = numKana, name = t => t.s || t.n;

  /** press `area` and the next of `cells` is counted, from `from` on */
  function counting(api, area, cells, o){
    if (area.dataset.counting) return;
    const opts = o || {}, from = opts.from || 0;
    let k = 0;
    area.dataset.counting = '1'; area.classList.add('sk-tap', 'sk-counts');
    area.setAttribute('aria-label', opts.aria || 'おして かぞえる');
    tappable(area, () => {
      if (api.locked || k >= cells.length) return;
      const c = cells[k++], n = from + k * (opts.step || 1);
      c.classList.add('counted'); if (opts.each) opts.each(c); Coach.tag(c, n);
      Sound.sfx.count(Math.min(k - 1, 10)); Sound.say(opts.step ? numKana(n) : countUpKana(n), { delay: 0, rate: 1.08 });
      if (k === cells.length && opts.then) opts.then();
    });
  }

  /* ---------------- ribbons ---------------- */
  const COLORS = [{ n: 'あか', s: '赤', cls: 'red' }, { n: 'あお', s: '青', cls: 'blue' }, { n: 'きいろ', s: '黄色', cls: 'yellow' }, { n: 'みどり', s: '緑', cls: 'green' }];
  const STUFF = ['リボン', 'テープ', 'ロープ'];
  const swatch = i => el('i.sk-swatch.' + COLORS[i].cls, { 'aria-hidden': 'true' });
  const cells = n => 'calc(var(--cell)*' + n + ')';
  /** a ribbon `len` squares long that starts `off` squares in; bent, it is as long but reaches less far */
  function ribbon(len, off, i, bent){
    const box = el('div.sk-ribbon.' + COLORS[i].cls + (bent ? '.bent' : ''), { style: { left: cells(off), width: cells(bent ? len * .6 : len) } });
    if (bent){
      /* a zigzag of equal strokes: each is one square of the ribbon, only leaning */
      const w = 10 * .6, h = Math.sqrt(100 - w * w), pts = range(0, len).map(k => (k * w).toFixed(1) + ',' + (k % 2 ? 1 : 1 + h).toFixed(1));
      box.append(svg('svg', { viewBox: '0 0 ' + len * w + ' 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
        svg('polyline', { points: pts.join(' '), fill: 'none', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })));
    }
    return box;
  }
  /** the lanes one under another, all from the same line; `names` to the left of them */
  function lanes(rows, o){
    const opts = o || {};
    return el('div.sk-lanes' + (opts.grid ? '.grid' : ''), { style: { '--cols': opts.cols || 12 } }, rows.map((r, i) => el('div.sk-lane', null,
      opts.names ? el('span.sk-lanename', { text: opts.names[i] }) : null,
      el('div.sk-track', null, ribbon(r.len, r.off || 0, r.color == null ? i : r.color, r.bent)))));
  }
  const tracks = root => $$('.sk-track', root);
  /** pulled straight and moved to the line */
  const straight = (track, r, i) => { clear(track); track.append(ribbon(r.len, 0, r.color == null ? i : r.color)); r.done = true; };
  /** a dotted line down from the end of the shortest: what is past it sticks out */
  const endLine = (root, at) => tracks(root).forEach(t => { const l = $('.sk-endline', t); if (l) l.style.left = cells(at); else t.append(el('i.sk-endline', { style: { left: cells(at) } })); });
  /** the tapes not yet put in line, put in line */
  const straightenRest = (box, rows) => tracks(box).forEach((t, i) => { if (!rows[i].done) straight(t, rows[i], i); });
  const RANK = { long: ['いちばん ながい', '一番長い'], short: ['いちばん みじかい', '一番短い'], second: ['2ばんめに ながい', '二番目に長い'] };
  /** which of them is longest (or shortest, or second). rows: [{ len, off, bent }].
      hand: the ends are put in line by the child first. things: names in place of colours */
  function longerQ(o){
    const { rank, hand, things } = o, two = o.rows.length === 2, stuff = o.stuff || (things ? 'テープ' : pick(STUFF));
    const order = o.rows.map((r, i) => i).sort((a, b) => o.rows[b].len - o.rows[a].len), right = order[rank === 'long' ? 0 : rank === 'short' ? order.length - 1 : 1];
    const uneven = o.rows.some(r => r.off || r.bent), word = two ? (rank === 'long' ? ['ながい', '長い'] : ['みじかい', '短い']) : RANK[rank];
    const label = i => things ? things[i].n : COLORS[i].n, said = i => things ? name(things[i]) : COLORS[i].s;
    const q = things ? [word[0] + 'のは どれ？', word[1] + 'のは、どれかな？'] : [word[0] + ' ' + stuff + 'は ' + (two ? 'どっち？' : 'どれ？'), word[1] + stuff + 'は、' + (two ? 'どっちかな？' : 'どれかな？')];
    let rows, box, asked;
    /* the line of the last hint: at the end of the second longest only the longest passes it,
       at the end of the shortest only the shortest does not */
    const min = Math.min(...o.rows.map(r => r.len)), edge = rank === 'short' ? min : o.rows[order[1]].len, todo = () => rows.findIndex(r => !r.done && (r.off || r.bent));
    const settle = () => straightenRest(box, rows);
    const move = [stuff + 'を おして、はしを そろえよう', stuff + 'を押すと、端がそろうよ。全部、そろえよう。'];
    return { key: 'long:' + rank + ':' + o.rows.map(r => r.len).join() + '/' + o.rows.map(r => (r.off || 0) + (r.bent ? 'z' : '')).join() + (hand ? 'h' : ''),
      text: hand ? move[0] : (o.lead ? o.lead[0] + ' ' : '') + q[0], say: hand ? move[1] : (o.lead ? o.lead[1] : '') + q[1],
      get hints(){ return hand && !asked ? [move, move] : [uneven ? ['はしを そろえて、まっすぐに したよ。くらべて みよう', '端をそろえて、まっすぐにしたよ。比べてみよう。'] : ['みぎの はしを みて みよう', '右の端を、見てみよう。'],
        rank === 'second' ? ['いちばん ながいのを みつけて、その つぎだよ', '一番長いのを見つけて、その次だよ。'] : rank === 'short' ? ['せんから はみだして いないのは どれ？', '線から、はみ出していないのは、どれかな？'] : ['せんから はみだして いるのは どれ？', '線から、はみ出しているのは、どれかな？']]; },
      right: said(right) + 'が、' + word[1] + 'ね。' + (uneven ? '端をそろえて、まっすぐにすると、よく分かるね。' : ''),
      render(api){
        asked = false; rows = o.rows.map(r => Object.assign({}, r));
        box = lanes(rows, { names: things ? things.map(t => t.e) : null }); api.stage.append(box);
        const ask = () => { asked = true; api.pick(rows.map((r, i) => ({ node: things ? el('span', { text: things[i].e }) : swatch(i), label: label(i), aria: label(i), say: said(i) + '。' })), right); };
        if (!hand){ ask(); return; }
        tracks(box).forEach((t, i) => { if (!rows[i].off && !rows[i].bent) return;
          t.classList.add('sk-tap', 'sk-go'); t.setAttribute('aria-label', label(i) + 'の はしを そろえる');
          tappable(t, () => { if (api.locked || rows[i].done) return;
            straight(t, rows[i], i); t.classList.remove('sk-go'); Sound.sfx.place();
            if (todo() < 0) api.later(() => { api.prompt(q[0], q[1]); ask(); }, 600); }); });
      },
      tool(api){ if (hand && !asked){ Coach.pulse(tracks(box).filter((t, i) => !rows[i].done && (rows[i].off || rows[i].bent))); return; }
        settle(); if (!uneven) endLine(box, min); },
      strong(){ if (hand && !asked) return; settle(); endLine(box, edge); },
      where(){ return tracks(box)[todo()]; }, solve(){ const i = todo(); if (i >= 0) tracks(box)[i].click(); },
      reveal(){ settle(); endLine(box, edge); } };
  }

  /* ---------------- which way of doing it is right ---------------- */
  const small = n => el('div.sk-way', null, n);
  const ruler = (len, at, cls) => el('div.sk-ruler', { style: { '--cols': len + 2, '--len': len } }, el('div.sk-track', null, ribbon(len, 0, 1)), el('div.sk-track.under', null, at.map(x => el('i.sk-unit' + (cls || ''), { style: { left: cells(x) } })),
    // where one block lies on the next: red with the last hint, as a gap is
    at.slice(1).map((x, i) => at[i] + 1 - x > .01 ? el('i.sk-lapped', { style: { left: cells(x), width: cells(at[i] + 1 - x) } }) : null)));
  const pile = (gap, lift) => el('div.sk-graph.tiny', null, el('div.sk-cols', null, [3, 4].map((n, i) => el('div.sk-col', { style: lift && i ? { paddingBottom: 'calc(var(--u)*1.7)' } : null }, el('div.sk-stack' + (gap && i ? '.spread' : ''), null, range(1, n - (gap && i ? 1 : 0)).map(() => el('span.sk-cell.on', { text: i ? '🐢' : '🐰' })))))));
  const WAYS = {
    compare: { q: ['ながさを ただしく くらべて いるのは どれ？', '長さを、正しく比べているのは、どれかな？'],
      h: [['ひだりの はしに せんを ひいたよ', '左の端に、線を引いたよ。見てみよう。'], ['はしが そろって、まっすぐなのは どれ？', '端がそろっていて、まっすぐなのは、どれかな？']], r: '端をそろえて、まっすぐにして、比べるんだね。',
      make: () => [lanes([{ len: 6 }, { len: 5 }], { cols: 8 }), lanes([{ len: 5 }, { len: 6, off: 2 }], { cols: 8 }), lanes([{ len: 5 }, { len: 7, bent: true }], { cols: 8 })] },
    units: { q: ['ブロックで ただしく はかって いるのは どれ？', 'ブロックで、正しく測っているのは、どれかな？'],
      h: [['ブロックと ブロックの あいだを みて みよう', 'ブロックと、ブロックの間を、見てみよう。'], ['すきまが なくて、かさなって いないのは どれ？', '隙間がなくて、重なっていないのは、どれかな？']], r: '隙間なく、重ねないで、並べるんだね。',
      make: () => [ruler(5, [0, 1, 2, 3, 4]), ruler(5, [0, 1.5, 3, 4]), ruler(5, [0, .6, 1.2, 1.9, 2.6, 3.3, 4], '.lap')] },
    graph: { q: ['おおい すくないが わかる ならべかたは どれ？', 'どちらが多いか、よく分かる並べ方は、どれかな？'],
      h: [['いちばん したを みて みよう', '一番下を、見てみよう。'], ['したが そろって、すきまが ないのは どれ？', '下がそろっていて、隙間がないのは、どれかな？']], r: '下からそろえて、同じ大きさで、並べるんだね。',
      make: () => [pile(), pile(false, true), pile(true)] }
  };
  /** three pictures, one of them done as it should be */
  function wayQ(kind){
    const W = WAYS[kind], order = shuffle([0, 1, 2]), right = order.indexOf(0);
    return { key: 'way:' + kind + order.join(''), text: W.q[0], say: W.q[1], hints: W.h, right: W.r,
      render(api){ api.stage.append(el('div.sk-asked', { text: kind === 'graph' ? '🐰 🐢' : kind === 'units' ? '📏' : '🎀', 'aria-hidden': 'true' })); const made = W.make(); api.pick(order.map((x, i) => ({ node: small(made[x]), aria: (i + 1) + 'ばんめの え' })), right); },
      tool(){ $$('#school .sk-way').forEach(n => n.classList.add('guide')); },
      strong(){ $$('#school .sk-way').forEach(n => n.classList.add('guide', 'more')); } };
  }

  /* ---------------- a tape for what cannot be moved ---------------- */
  const BOARDS = [{ n: 'つくえ', s: '机', cls: 'desk' }, { n: 'まど', s: '窓', cls: 'window' }, { n: 'こくばん', s: '黒板', cls: 'black' }];
  /** たて or よこ: the two sides of one thing copied on tapes. hand: the child copies them */
  function sidesQ(o){
    const { w, h, hand } = o, t = o.t || pick(BOARDS), right = h > w ? 0 : w > h ? 1 : 2;
    const q = [t.n + 'の たてと よこ、ながいのは どっち？', t.s + 'の、縦と横、長いのは、どっちかな？'], go = ['たてと よこを テープに うつそう', t.s + 'の、縦と横の長さを、テープに写そう。ボタンを押してね。'];
    let asked, tapes, put;
    const both = [['たて', '縦', h], ['よこ', '横', w]];
    const lay = i => { if (put[i]) return; put[i] = true; tapes.children[i].classList.remove('unlaid'); };
    return { key: 'sides:' + h + ',' + w + t.cls + (hand ? 'h' : ''), text: hand ? go[0] : q[0], say: hand ? go[1] : q[1],
      get hints(){ return hand && !asked ? [go, go] : [['テープに うつして、はしを そろえたよ', 'テープに写して、端をそろえたよ。比べてみよう。'], ['みぎの はしを みて みよう。はみだして いる？', '右の端を、見てみよう。はみ出しているのは、あるかな？']]; },
      right: right === 2 ? '縦も横も、同じ長さだね。' : both[right][1] + 'のほうが、長いね。',
      render(api){
        asked = false; put = [false, false];
        tapes = lanes([{ len: h }, { len: w }], { names: ['たて', 'よこ'], cols: 10 }); [...tapes.children].forEach(n => { n.classList.add('unlaid'); });
        const thing = el('div.sk-sides', null, el('b.v', { text: 'たて' }), el('b.h', { text: 'よこ' }), el('div.sk-board.' + t.cls, { style: { width: cells(w), height: cells(h) } }));
        const ask = () => { asked = true; api.pick(both.map(x => ({ label: x[0], say: x[1] + '。' })).concat({ label: 'おなじ', say: '同じ。' }), right); };
        api.stage.append(el('div.sk-measure', null, thing, tapes));
        if (!hand){ tapes.remove(); ask(); return; }
        const btns = el('div.sk-choose', null, both.map((x, i) => el('button.sk-opt', { type: 'button', text: x[0] + 'を うつす', dataset: { side: String(i) }, onclick(e){
          if (api.locked || put[i]) return;
          lay(i); e.currentTarget.classList.add('on'); Sound.sfx.place();
          if (put[0] && put[1]) api.later(() => { btns.remove(); api.prompt(q[0], q[1]); ask(); }, 700); } })));
        api.stage.append(btns);
      },
      tool(api){ if (hand && !asked){ Coach.pulse($$('.sk-opt:not(.on)', api.stage)); return; }
        if (!tapes.isConnected) $('.sk-measure', api.stage).append(tapes); [0, 1].forEach(lay); },
      strong(){ if (asked) endLine(tapes, Math.min(w, h)); },
      where(api){ return $('.sk-opt:not(.on)', api.stage); }, solve(api){ const b = $('.sk-opt:not(.on)', api.stage); if (b) b.click(); },
      reveal(api){ if (!tapes.isConnected) $('.sk-measure', api.stage).append(tapes); [0, 1].forEach(lay); endLine(tapes, Math.min(w, h)); } };
  }
  /** will it go through the door? two tapes, the ends not yet in line */
  function passQ(door, desk, off){
    const ok = desk < door, rows = [{ len: door, off: 0 }, { len: desk, off }];
    let box;
    const settle = () => straightenRest(box, rows);
    return { key: 'pass:' + door + ',' + desk + '/' + off, text: 'はばを テープに うつしたよ。つくえは ドアを とおれる？', say: 'ドアと、机の幅を、テープに写したよ。この机は、ドアを通れるかな？',
      hints: [['はしを そろえて くらべて みよう', '端をそろえたよ。比べてみよう。'], ['つくえの テープが はみだしたら とおれないよ', '机のテープが、はみ出したら、通れないよ。']],
      right: ok ? '机のほうが短いから、通れるね。' : '机のほうが長いから、通れないね。',
      render(api){ rows.forEach(r => { delete r.done; }); box = lanes(rows, { names: ['🚪 ドア', 'つくえ'] }); api.stage.append(box);
        api.pick([{ label: 'とおれる', say: '通れる。' }, { label: 'とおれない', say: '通れない。' }], ok ? 0 : 1); },
      tool: settle, strong(){ settle(); endLine(box, door); }, reveal(){ settle(); endLine(box, door); } };
  }

  /* ---------------- how many squares long ---------------- */
  const many = n => n <= 10 ? tsuKana(n) + 'ぶん' : num(n) + 'こぶん', manyText = n => n + (n < 10 ? 'つぶん' : 'こぶん');
  /** blocks to lay along a ribbon, from its start or from square `from` */
  function laying(api, track, r, from, then){
    let row = $('.sk-laid', track);
    if (!row){ row = el('div.sk-laid', { style: { left: cells(r.off + from) } }, range(from + 1, r.len).map(() => el('i.sk-unit'))); track.append(row); }
    counting(api, track, [...row.children], { aria: 'ブロックを ひとつ おく', each: c => c.classList.add('put'), then });
    return row;
  }
  /** one ribbon, how many squares: on squares already (grid), or blocks laid by hand */
  function unitsQ(o){
    const { len, off = 0, hand } = o, i = o.color == null ? ri(0, 1) : o.color, stuff = o.stuff || pick(STUFF), t = COLORS[i].n + 'い ' + stuff, ts = COLORS[i].s + 'い' + stuff;
    const q = [t + 'は ブロック なんこぶん？', ts + 'は、ブロック、なんこぶんかな？'], go = [stuff + 'を おして、ブロックを ならべよう', stuff + 'を押すと、ブロックが並ぶよ。端まで、並べよう。'];
    const row = { len, off, color: i };
    let box, asked;
    return { key: 'units:' + len + '/' + off + (hand ? 'h' : ''), text: hand ? go[0] : t + 'は ますの いくつぶん？', say: hand ? go[1] : ts + 'は、マスの、いくつぶんかな？',
      get hints(){ return hand && !asked ? [go, go] : hand ? [['ブロックを かぞえて みよう', 'ブロックを、数えてみよう。'], ['さいごの すうじを みて みよう', '最後の数字を、見てみよう。']]
        : [[stuff + 'を おして、ますを かぞえて みよう', stuff + 'を押して、マスを数えてみよう。'], ['はしから はしまで、ぜんぶ かぞえるよ', '端から端まで、全部、数えるよ。']]; },
      right: hand ? 'ブロック、' + koKana(len) + 'ぶんだね。' : 'マスの、' + many(len) + 'だね。',
      render(api){ asked = false; box = lanes([row], { grid: !hand, cols: hand ? len + 1 : 11 }); api.stage.append(box);
        if (!hand){ asked = true; api.ask(len); return; }
        const tr = tracks(box)[0]; tr.classList.add('sk-go');
        laying(api, tr, row, 0, () => { tr.classList.remove('sk-go'); api.later(() => { asked = true; api.prompt(q[0], q[1]); api.ask(len); }, 600); }); },
      tool(api){ const tr = tracks(box)[0]; if (hand) Coach.pulse(asked ? $$('.sk-unit', tr) : [tr]); else laying(api, tr, row, 0); },
      strong(api){ if (hand) return; laying(api, tracks(box)[0], row, 0); const u = $$('.sk-unit', box); u.forEach(x => x.classList.add('put')); if (len > 5) Coach.tag(u[4], 5); },
      where(){ return tracks(box)[0]; }, solve(){ if (!asked) tracks(box)[0].click(); } };
  }
  /** two ribbons on squares: how many squares longer. first: say which is longer before that.
      words: only the two numbers, the squares come out as help */
  function gapQ(o){
    const { a, b, offs = [0, 0], first, words } = o, L = [a, b], long = a > b ? 0 : 1, less = Math.min(a, b), d = Math.abs(a - b), stuff = o.stuff || pick(STUFF);
    const rows = L.map((len, i) => ({ len, off: offs[i], color: i })), C = COLORS;
    const q = [C[long].n + 'は ' + C[1 - long].n + 'より ますの いくつぶん ながい？', C[long].s + 'は、' + C[1 - long].s + 'より、マスの、いくつぶん長いかな？'];
    const lead = ['ながい ' + stuff + 'は どっち？', '長い' + stuff + 'は、どっちかな？'];
    const told = ['あかは ' + manyText(a) + '、あおは ' + manyText(b) + '。ちがいは いくつぶん？', '赤は、マスの、' + many(a) + '。青は、' + many(b) + '。違いは、いくつぶんかな？'];
    let box, chose;
    const settle = api => { if (!box.isConnected) api.stage.append(box); tracks(box).forEach((t, i) => { if (rows[i].off){ rows[i].off = 0; clear(t); t.append(ribbon(L[i], 0, i)); } }); };
    return { key: 'gap:' + a + ',' + b + '/' + offs.join() + (first ? 'f' : '') + (words ? 'w' : ''), text: words ? told[0] : first ? lead[0] : q[0], say: words ? told[1] : first ? lead[1] : q[1],
      get hints(){ return first && !chose ? [['はしを そろえたよ。くらべて みよう', '端をそろえたよ。比べてみよう。'], ['せんから はみだして いるのは どっち？', '線から、はみ出しているのは、どっちかな？']]
        : [['はみだした ところを おして かぞえて みよう', '長いほうを押して、はみ出したところを、数えてみよう。'], ['いろの ついた ますだけ かぞえるよ', '色のついたマスだけ、数えるよ。']]; },
      right: C[long].s + 'のほうが、' + many(d) + '、長いね。',
      render(api){
        chose = false; rows.forEach((r, i) => { r.off = offs[i]; }); box = lanes(rows, { grid: true, cols: 11 });
        if (words) api.stage.append(el('div.sk-cards', null, [0, 1].map(i => el('span.sk-word', null, swatch(i), el('span', { text: C[i].n }), el('span.sk-num', { text: String(L[i]) }))))); else api.stage.append(box);
        if (first) api.pick([0, 1].map(i => ({ node: swatch(i), label: C[i].n, aria: C[i].n, say: C[i].s + '。' })), long, { then(){ chose = true; api.prompt(q[0], q[1]); api.ask(d); } });
        else { chose = true; api.ask(d); }
      },
      tool(api){ settle(api); if (chose) laying(api, tracks(box)[long], rows[long], less); },
      strong(api){ settle(api); endLine(box, less); if (chose) $$('.sk-unit', box).forEach(x => x.classList.add('put')); },
      reveal(api){ settle(api); endLine(box, less); } };
  }

  /* ---------------- pictures stacked into a graph ---------------- */
  const PETS = [{ e: '🐰', n: 'うさぎ', counter: 'hiki' }, { e: '🐢', n: 'かめ', s: '亀', counter: 'hiki' }, { e: '🐹', n: 'ハムスター', counter: 'hiki' }, { e: '🐟', n: 'さかな', s: '魚', counter: 'hiki' }];
  const FEED = [{ e: '🥕', n: 'にんじん' }, { e: '🥬', n: 'キャベツ' }, { e: '🍎', n: 'りんご' }];
  const HOW = t => t.counter === 'hiki' ? 'なんびき' : 'なんこ';
  /** columns from the bottom up; `top` empty places are drawn above them */
  function graph(who, c, o){
    const opts = o || {}, top = opts.top || Math.max(...c);
    return el('div.sk-graph', null, opts.title ? el('b.sk-title', { text: opts.title }) : null, el('div.sk-cols', null, who.map((t, i) => el('div.sk-col', { dataset: { col: String(i) } },
      el('div.sk-stack', null, range(1, top).map(k => el('span.sk-cell' + (k <= c[i] ? '.on' : ''), { text: k <= c[i] ? t.e : '' }))),
      opts.base === false ? null : el('span.sk-base', { text: t.b || t.e, title: t.n })))));
  }
  const cols = root => $$('.sk-col', root), filled = col => $$('.sk-cell.on', col);
  const topTag = (col, n) => { const L = filled(col), at = L[L.length - 1] || $('.sk-cell', col); if (at) Coach.tag(at, n); };
  const animals = who => who.map(t => ({ node: el('span', { text: t.e }), label: t.n, aria: t.n, say: name(t) + '。' }));
  /** everything in one heap, in no order */
  const heap = (who, c) => shuffle(c.flatMap((n, i) => Array(n).fill(i)));
  const mixed = (list, who, tag) => el('div.sk-mixed', null, list.map(i => el((tag || 'span') + '.sk-pet', tag ? { type: 'button', dataset: { kind: String(i), repeat: 'pet' }, 'aria-label': who[i].n, text: who[i].e } : { dataset: { kind: String(i) }, text: who[i].e })));
  /** how many of one kind in the heap */
  function kindQ(c, k){
    const who = PETS.slice(0, c.length), t = who[k], list = heap(who, c);
    return { key: 'kind1:' + c.join() + '/' + k, text: t.n + 'は なんびき？', say: name(t) + 'は、なんびきかな？',
      hints: [[t.n + 'に しるしを つけたよ', name(t) + 'に、印をつけたよ。数えてみよう。'], ['なかまごとに ならべたよ。' + t.n + 'だけ かぞえるよ', '仲間ごとに、並べたよ。' + name(t) + 'だけ、数えるよ。']],
      right: name(t) + 'は、' + hikiKana(c[k]) + 'だね。',
      render(api){ api.stage.append(mixed(list, who)); api.ask(c[k]); },
      tool(api){ $$('.sk-pet', api.stage).forEach(n => n.classList.toggle('mark', n.dataset.kind === String(k))); },
      strong(api){ const m = $('.sk-mixed', api.stage); if (m) m.replaceWith(graph(who, c)); const col = cols(api.stage)[k]; counting(api, col, filled(col)); } };
  }
  const ASK = {
    most: ['いちばん おおいのは どれ？', '一番多いのは、どれかな？'], least: ['いちばん すくないのは どれ？', '一番少ないのは、どれかな？'] };
  const best = (c, ask) => c.indexOf(ask === 'most' ? Math.max(...c) : Math.min(...c));
  /** the heap stacked by hand, one press each: every one goes to the bottom of its own column */
  function stackQ(c){
    const who = PETS.slice(0, c.length), list = heap(who, c), right = best(c, 'most');
    let left, g, m;
    const go = ['どうぶつを おして、なかまごとに つもう', '動物を押すと、仲間のところに、下から積めるよ。全部、積もう。'];
    return { key: 'stack:' + c.join(), text: go[0], say: go[1],
      get hints(){ return left ? [go, go] : [['いちばん うえまで とどいて いるのは どれ？', '一番上まで届いているのは、どれかな？'], ['かずを かいたよ。くらべて みよう', '数を書いたよ。比べてみよう。']]; },
      right: name(who[right]) + 'が、一番多いね。下からそろえると、よく分かるね。',
      render(api){
        left = list.length; g = graph(who, c.map(() => 0), { top: Math.max(...c) }); m = mixed(list, who, 'button');
        [...m.children].forEach(b => b.addEventListener('click', () => {
          if (api.locked || b.classList.contains('gone')) return;
          const i = Number(b.dataset.kind), cell = $('.sk-cell:not(.on)', cols(g)[i]);
          b.classList.add('gone'); b.disabled = true; cell.classList.add('on'); cell.textContent = who[i].e; left--; Sound.sfx.place();
          if (!left) api.later(() => { m.remove(); api.prompt(ASK.most[0], ASK.most[1]); api.pick(animals(who), right); }, 600);
        }));
        api.stage.append(m, g);
      },
      tool(){ if (left) Coach.pulse([...m.children].filter(b => !b.disabled)); else Coach.pulse(cols(g).map(x => filled(x).pop())); },
      strong(){ if (!left) cols(g).forEach((x, i) => topTag(x, c[i])); },
      where(){ return [...m.children].find(b => !b.disabled); }, solve(){ const b = left && [...m.children].find(x => !x.disabled); if (b) b.click(); } };
  }
  /** a graph to read. ask: most, least, count (of k), same (as many as k), more (k than j) */
  function readQ(o){
    const { c, ask, k, j } = o, who = PETS.slice(0, c.length), t = who[k], u = who[j], pickOne = ask !== 'count' && ask !== 'more';
    const right = ask === 'same' ? c.findIndex((n, i) => i !== k && n === c[k]) : pickOne ? best(c, ask) : -1, ans = ask === 'count' ? c[k] : ask === 'more' ? c[k] - c[j] : null;
    const q = ASK[ask] || (ask === 'count' ? [t.n + 'は なんびき？', name(t) + 'は、なんびきかな？'] : ask === 'same' ? [t.n + 'と おなじ かずなのは どれ？', name(t) + 'と、同じ数なのは、どれかな？'] : [t.n + 'は ' + u.n + 'より なんびき おおい？', name(t) + 'は、' + name(u) + 'より、なんびき多いかな？']);
    return { key: 'read:' + ask + ':' + c.join() + (k == null ? '' : '/' + k) + (j == null ? '' : ',' + j), text: q[0], say: q[1],
      hints: ask === 'count' ? [[t.n + 'の れつを おして かぞえて みよう', name(t) + 'の列を押して、数えてみよう。'], ['ひかって いる れつだけ かぞえるよ', '光っている列だけ、数えるよ。']]
        : ask === 'more' ? [['はみだした ところを おして かぞえて みよう', name(t) + 'の列を押して、はみ出したところを、数えてみよう。'], ['ひかって いる ところだけ かぞえるよ', '光っているところだけ、数えるよ。']]
        : [ask === 'same' ? ['たかさが おなじ れつを さがそう', '高さが同じ列を、探そう。'] : ask === 'most' ? ['いちばん たかい れつを さがそう', '一番高い列を、探そう。'] : ['いちばん ひくい れつを さがそう', '一番低い列を、探そう。'], ['かずを かいたよ。くらべて みよう', '数を書いたよ。比べてみよう。']],
      right: ask === 'count' ? name(t) + 'は、' + hikiKana(ans) + 'だね。' : ask === 'more' ? name(t) + 'のほうが、' + hikiKana(ans) + '、多いね。' : ask === 'same' ? name(t) + 'と、' + name(who[right]) + 'は、同じ数だね。' : name(who[right]) + 'が、' + (ask === 'most' ? '一番多い' : '一番少ない') + 'ね。',
      render(api){ api.stage.append(graph(who, c)); if (pickOne) api.pick(animals(who), right); else api.ask(ans); },
      tool(api){ const x = cols(api.stage); if (ask === 'count') counting(api, x[k], filled(x[k])); else if (ask === 'more') counting(api, x[k], filled(x[k]).slice(c[j])); else Coach.pulse(x.map(y => filled(y).pop())); },
      strong(api){ const x = cols(api.stage); if (ask === 'count') Coach.glow(filled(x[k])); else if (ask === 'more'){ x[k].classList.add('part'); filled(x[k]).slice(c[j]).forEach(n => n.classList.add('over')); Coach.glow(filled(x[k]).slice(c[j])); } else x.forEach((y, i) => topTag(y, c[i])); } };
  }
  /** the graph made by the child: as many in each column as there are in the heap */
  function buildQ(c, tale){
    const who = PETS.slice(0, c.length), list = heap(who, c), top = Math.max(...c) + 1;
    let now, g, m;
    const draw = () => cols(g).forEach((x, i) => $$('.sk-cell', x).forEach((n, h) => { const on = h < now[i]; n.classList.toggle('on', on); n.textContent = on ? who[i].e : ''; }));
    const off = () => now.findIndex((n, i) => n !== c[i]), btn = (i, d) => $$('.sk-more', g).find(b => b.dataset.at === i + (d > 0 ? '+' : '-'));
    return { key: 'build:' + c.join(), text: (tale || ['', ''])[0] + 'どうぶつの かずだけ つんで グラフを つくろう', say: (tale || ['', ''])[1] + '動物の数を数えて、同じ数だけ積んで、グラフを作ろう。できたら、できたを押してね。',
      hints: [['なかまごとに ならべたよ。かぞえて みよう', '仲間ごとに、並べたよ。数えてみよう。'], () => { const i = Math.max(0, off()); return [who[i].n + 'の れつを みて みよう', name(who[i]) + 'の列を、もう一度、見てみよう。']; }],
      right: 'グラフが、できたね。一番多いのは、' + name(who[best(c, 'most')]) + 'だね。',
      render(api){
        now = c.map(() => 0); g = graph(who, now, { top }); g.classList.add('sk-build'); m = mixed(list, who);
        const change = (i, d) => { if (api.locked) return; api.note(null); const v = Math.max(0, Math.min(top, now[i] + d)); if (v === now[i]) return; now[i] = v; Sound.sfx.count(v); draw(); };
        cols(g).forEach((x, i) => x.append(el('div.sk-updown', null, [1, -1].map(d => el('button.sk-more', { type: 'button', text: d > 0 ? '＋' : '−', dataset: { at: i + (d > 0 ? '+' : '-'), repeat: 'col' + i }, 'aria-label': who[i].n + 'を ひとつ ' + (d > 0 ? 'つむ' : 'へらす'), onclick(){ change(i, d); } })))));
        api.stage.append(m, g);
        api.ready(() => { if (now.every(n => !n)){ api.note('＋を おして どうぶつを つんでね', 'プラスのボタンを押して、動物を積んでね。'); return null; } return off() < 0; });
      },
      tool(){ m.classList.add('sorted'); [...m.children].sort((x, y) => x.dataset.kind - y.dataset.kind).forEach(n => m.append(n)); m.style.setProperty('--n', String(Math.max(...c))); $$('.sk-pet', m).forEach(n => { n.style.gridRow = String(Number(n.dataset.kind) + 1); }); },
      strong(){ const i = off(); if (i >= 0) Coach.pulse($$('.sk-pet', m).filter(n => n.dataset.kind === String(i))); },
      where(api){ const i = off(); return i < 0 ? $('.sc-ready', api.controls) : btn(i, c[i] - now[i]); },
      solve(api){ const i = off(); if (i < 0) $('.sc-ready', api.controls).click(); else btn(i, c[i] - now[i]).click(); },
      fail(api){ if (off() < 0 || now.every(n => !n)) btn(0, now[0] ? -1 : 1).click(); if (off() < 0) btn(1, 1).click(); $('.sc-ready', api.controls).click(); } };
  }

  /* ---------------- two graphs ---------------- */
  const DAYS = [['げつようび', '月曜日'], ['かようび', '火曜日']];
  /** what the rabbits ate on two days. ask: when (k was more), gap (of k), most (on day d) */
  function twoQ(o){
    const { A, B, ask, k, d } = o, two = [A, B], t = FEED[k], top = Math.max(...A, ...B), ans = Math.abs(A[k] - B[k]), day = A[k] > B[k] ? 0 : 1;
    const right = ask === 'when' ? day : ask === 'most' ? best(two[d], 'most') : -1;
    const q = ask === 'when' ? [t.n + 'を おおく たべたのは どっちの ひ？', name(t) + 'を、多く食べたのは、どっちの日かな？'] : ask === 'gap' ? [t.n + 'の ちがいは なんこ？', '月曜日と火曜日の、' + name(t) + 'の違いは、なんこかな？'] : [DAYS[d][0] + 'に いちばん おおく たべたのは どれ？', DAYS[d][1] + 'に、一番多く食べたのは、どれかな？'];
    const both = api => $$('.sk-graph', api.stage).map(g => cols(g)[k]);
    return { key: 'two:' + ask + ':' + A.join() + '|' + B.join() + '/' + (ask === 'most' ? 'd' + d : k), text: 'うさぎの えさの グラフだよ。' + q[0], say: 'うさぎが食べた餌の、グラフだよ。' + q[1],
      hints: ask === 'most' ? [[DAYS[d][0] + 'の グラフだけ みるよ', DAYS[d][1] + 'の、グラフだけ、見るよ。'], ['かずを かいたよ。くらべて みよう', '数を書いたよ。比べてみよう。']]
        : [['2つの グラフの ' + t.n + 'を みて みよう', '二つのグラフの、' + name(t) + 'の列を、見てみよう。'], ['かずを かいたよ。くらべて みよう', '数を書いたよ。比べてみよう。']],
      right: ask === 'when' ? DAYS[day][1] + 'のほうが、多いね。' : ask === 'gap' ? '違いは、' + koKana(ans) + 'だね。' : name(FEED[right]) + 'が、一番多いね。',
      render(api){ api.stage.append(el('div.sk-two', null, two.map((c, i) => graph(FEED, c, { title: DAYS[i][0], top }))));
        if (ask === 'gap') api.ask(ans); else api.pick(ask === 'when' ? DAYS.map(x => ({ label: x[0], say: x[1] + '。' })) : animals(FEED), right); },
      tool(api){ if (ask === 'most') $$('.sk-graph', api.stage).forEach((g, i) => g.classList.toggle('dim', i !== d)); else both(api).forEach(x => x.classList.add('lit')); },
      strong(api){ if (ask === 'most') cols($$('.sk-graph', api.stage)[d]).forEach((x, i) => topTag(x, two[d][i])); else both(api).forEach((x, i) => topTag(x, two[i][k])); } };
  }
  /** the same things sorted in two ways: which graph tells it, and then what it tells */
  const TOYS = [['📘', '📕'], ['🔵', '🔴'], ['💙', '❤️']];
  function viewQ(n, byColor, k){
    /* n[kind] = [blue, red] */
    const kinds = [{ n: 'ほん', s: '本', b: '📖', e: '🟫' }, { n: 'ボール', b: '⚽', e: '🟫' }, { n: 'ハート', b: '🤍', e: '🟫' }], tones = [{ n: 'あおい もの', s: '青いもの', b: '🟦', e: '🟦' }, { n: 'あかい もの', s: '赤いもの', b: '🟥', e: '🟥' }];
    const byKind = n.map(x => x[0] + x[1]), byTone = [0, 1].map(i => n.reduce((s, x) => s + x[i], 0)), t = byColor ? tones[k] : kinds[k], ans = byColor ? byTone[k] : byKind[k], right = byColor ? 1 : 0;
    const names = [['なかまの グラフ', '仲間のグラフ'], ['いろの グラフ', '色のグラフ']], list = shuffle(n.flatMap((x, i) => [0, 1].flatMap(s => Array(x[s]).fill(TOYS[i][s]))));
    let chose;
    return { key: 'view:' + n.map(x => x.join('-')).join() + '/' + (byColor ? 'c' : 'k') + k, text: t.n + 'の かずが わかるのは どっちの グラフ？', say: '同じおもちゃを、二通りに整理したよ。' + name(t) + 'の数が分かるのは、どっちのグラフかな？',
      get hints(){ return chose ? [['その れつを おして かぞえて みよう', 'その列を押して、数えてみよう。'], ['ひかって いる れつだけ かぞえるよ', '光っている列だけ、数えるよ。']] : [['グラフの したの えを みて みよう', 'グラフの、下の絵を、見てみよう。'], [t.b + 'が ある グラフを さがそう', name(t) + 'の印がある、グラフを探そう。']]; },
      right: name(t) + 'は、' + koKana(ans) + 'だね。知りたいことに合うグラフを、見るんだね。',
      render(api){ chose = false; const top = Math.max(...byKind, ...byTone);
        api.stage.append(el('div.sk-mixed.few', null, list.map(e => el('span.sk-pet', { text: e }))), el('div.sk-two', null, graph(kinds, byKind, { title: names[0][0], top }), graph(tones, byTone, { title: names[1][0], top })));
        api.pick(names.map(x => ({ label: x[0], say: x[1] + '。' })), right, { then(){ chose = true; api.prompt(t.n + 'は いくつ？', name(t) + 'は、いくつかな？'); api.ask(ans); } }); },
      tool(api){ const g = $$('.sk-graph', api.stage); if (!chose) Coach.pulse($$('.sk-base', api.stage)); else { const x = cols(g[right])[k]; counting(api, x, filled(x)); } },
      strong(api){ const x = cols($$('.sk-graph', api.stage)[right])[k]; if (chose) Coach.glow(filled(x)); else Coach.pulse($('.sk-base', x)); } };
  }

  return { parts: { counting }, longerQ, wayQ, sidesQ, passQ, unitsQ, gapQ, kindQ, stackQ, readQ, buildQ, twoQ, viewQ };
})();
