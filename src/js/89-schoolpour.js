/* ===========================================================
   89 — しょうがっこうの さんすう: どちらが おおい
   =========================================================== */
'use strict';

/* The boards of unit 10 (the shape of a question is in 89-schoolkit.js). It is ながさ over
   again with water: pour both into the same glass and the tops can be compared, as ends
   were; pour into small cups and the cups can be counted, as blocks were.

   The jars are drawn flat, and what is in one is its area: `w` wide and filled to `l`.
   So the same water really does stand higher in a narrower jar, whoever draws it. */
const SchoolPour = (() => {
  const { countOnce, card } = SchoolKit.parts;
  const num = numKana;
  const WHO = [{ n: 'あか', s: '赤', cls: 'red' }, { n: 'あお', s: '青', cls: 'blue' }, { n: 'きいろ', s: '黄色', cls: 'yellow' }];
  const haiText = n => n + (n === 3 ? 'ばい' : [1, 6, 8, 10].includes(n) ? 'ぱい' : 'はい');
  const which = n => n > 2 ? 'どれ' : 'どっち';
  const swatch = c => el('span.sk-swatch.' + c.cls);
  const top = (L, f) => L.indexOf(f(...L));

  /* ---------------- jars and cups ---------------- */
  /** a jar w wide and h high with water to l; mark: a dashed line where it stood before */
  function jar(o){
    const { w, h, l } = o, g = [];
    if (l > 0) g.push(svg('rect', { class: 'water', x: 2, y: 2 + h - l, width: w, height: l }));
    if (o.mark) g.push(svg('line', { class: 'mark', x1: 0, x2: w + 4, y1: 2 + h - o.mark, y2: 2 + h - o.mark }));
    g.push(svg('path', { class: 'glass', d: `M2 1.2 V${h + 2} H${w + 2} V1.2` }));
    return svg('svg', { viewBox: `0 0 ${w + 4} ${h + 4}`, class: 'sk-jar ' + (o.cls || ''), style: `--w:${w + 4};--h:${h + 4}`, 'aria-hidden': 'true' }, g);
  }
  /** jars side by side on one table, each with its colour's name under it */
  const table = (jars, names) => el('div.sk-bench', null, jars.map((j, i) => el('div.sk-jarbox', null, j, names === false ? null : el('small', { text: WHO[i].n }))));
  const GLASS = { w: 14, h: 20 }, cup = (l, who) => jar({ w: 5, h: 6, l: l == null ? 5 : l, cls: 'cup' + (who ? ' ' + who.cls : '') });
  const glasses = (levels, o) => levels.map((l, i) => jar(Object.assign({ l, cls: WHO[i].cls }, GLASS, o)));
  /** water that would stand at `l` in the glass, in a jar w wide */
  const inJar = (l, w, i, o) => jar(Object.assign({ w, h: Math.round(l * GLASS.w / w) + 4, l: l * GLASS.w / w, cls: WHO[i].cls }, o));
  const cups = (n, cls, who) => el('div.sk-cups' + (cls || ''), null, range(1, n).map(() => el('span.sk-cup', null, cup(null, who))));
  const choose = (api, n, right, o) => api.pick(range(0, n - 1).map(i => ({ node: swatch(WHO[i]), label: WHO[i].n, say: WHO[i].s + '。' })), right, o);
  const bigger = (i, small) => WHO[i].s + 'のほうが、' + (small ? '少ないね。' : '多いね。');
  /** the same water in glasses all alike, under what is asked */
  function pourAll(api, levels){ if ($('.sk-same', api.stage)) return; const t = table(glasses(levels)); t.classList.add('sk-same'); api.stage.append(t); }

  /* ---------------- which has more ---------------- */
  /** the same glass: only the tops to compare */
  function levelQ(levels, small){
    const n = levels.length, right = top(levels, small ? Math.min : Math.max), w = small ? ['すくない', '少ない'] : ['おおい', '多い'], first = n > 2 ? ['いちばん ', '一番'] : ['', ''];
    return { key: 'level:' + (small ? 's' : 'm') + levels.join(), text: 'おなじ いれものだよ。みずが ' + first[0] + w[0] + 'のは ' + which(n) + '？', say: '同じ入れ物だよ。水が、' + first[1] + w[1] + 'のは、' + which(n) + 'かな？',
      hints: [['みずの たかさを くらべて みよう', '水の高さを、比べてみよう。'], ['てんせんより うえまで あるのは ' + which(n) + '？', '点線より、上まであるのは、' + which(n) + 'かな？']],
      right: n > 2 ? WHO[right].s + 'が、一番' + w[1] + 'ね。' : bigger(right, small),
      render(api){ api.stage.append(table(glasses(levels))); choose(api, n, right); },
      tool(api){ Coach.pulse($$('.sk-jar', api.stage)); },
      strong(api){ const by = levels.slice().sort((x, y) => x - y); $('.sk-bench', api.stage).replaceWith(table(glasses(levels, { mark: small ? by[1] : by[by.length - 2] }))); if (small) api.later(() => api.hint('てんせんまで とどかないのは ' + which(n) + '？', '点線まで、届かないのは、' + which(n) + 'かな？'), 0); } };
  }
  /** all to the same height in jars of different widths: the wide one holds more */
  function wideQ(widths, small, lead){
    const n = widths.length, right = top(widths, small ? Math.min : Math.max), L = 11, w = small ? ['すくない', '少ない'] : ['おおい', '多い'], first = n > 2 ? ['いちばん ', '一番'] : ['', ''];
    return { key: 'wide:' + (small ? 's' : 'm') + widths.join(), text: (lead ? lead[0] : '') + 'みずの たかさは おなじだよ。' + first[0] + w[0] + 'のは ' + which(n) + '？', say: (lead ? lead[1] : '') + '水の高さは、同じだよ。' + first[1] + w[1] + 'のは、' + which(n) + 'かな？',
      hints: [['いれものの ふとさを くらべて みよう', '入れ物の太さを、比べてみよう。'], ['おなじ いれものに うつしたよ。くらべて みよう', '同じ入れ物に、移したよ。比べてみよう。']],
      right: small ? '高さが同じ時は、細いほうが、少ないね。' : '高さが同じ時は、太いほうが、多いね。',
      render(api){ api.stage.append(table(widths.map((x, i) => jar({ w: x, h: 15, l: L, cls: WHO[i].cls })))); choose(api, n, right); },
      tool(api){ Coach.pulse($$('.sk-jar', api.stage)); }, strong(api){ pourAll(api, widths.map(x => x * L / GLASS.w)); } };
  }
  /** jars of different shapes, poured into glasses all alike. hand: each poured by a press */
  function pourQ(o){
    const { levels, hand } = o, n = levels.length, right = top(levels, Math.max), most = n > 2 ? ['いちばん おおいのは どれ？', '一番多いのは、どれかな？'] : ['おおいのは どっち？', '多いのは、どっちかな？'];
    /* the one with the least stands in the narrowest jar, so its water is the highest */
    const by = levels.slice().sort((x, y) => x - y), widths = levels.map(l => [8, n > 2 ? 14 : 22, 22][by.indexOf(l)]);
    const go = ['いれものを おして、おなじ コップに うつそう', '入れ物を押して、同じコップに、水を移そう。'], lead = o.lead || ['おなじ コップに うつしたよ。', '同じコップに、移したよ。'];
    let done, from, to;
    return { key: 'pour:' + levels.join() + (hand ? 'h' : ''), text: hand ? go[0] : lead[0] + most[0], say: hand ? go[1] : lead[1] + most[1],
      get hints(){ return done < n ? [go, go] : [['コップの みずの たかさを くらべて みよう', 'コップの、水の高さを、比べてみよう。'], ['てんせんより うえまで あるのは ' + which(n) + '？', '点線より、上まであるのは、' + which(n) + 'かな？']]; },
      right: '同じコップに移すと、よく分かるね。' + (n > 2 ? WHO[right].s + 'が、一番多いね。' : bigger(right)),
      render(api){
        done = 0; from = []; to = [];
        const pair = i => { const box = el('div.sk-pour', { 'aria-label': WHO[i].n + 'の みずを うつす' }), pour = quick => {
          from[i] = true; done++; box.classList.remove('sk-tap', 'sk-go'); clear(box); box.append(inJar(0, widths[i], i, { h: Math.round(levels[i] * GLASS.w / widths[i]) + 4 }));
          to[i].replaceWith(to[i] = jar(Object.assign({ l: levels[i], cls: WHO[i].cls }, GLASS)));
          if (quick) return; Sound.sfx.place();
          if (done === n) api.later(() => { api.prompt(most[0], most[1]); choose(api, n, right); }, 700); };
          box.append(inJar(levels[i], widths[i], i)); to[i] = jar(Object.assign({ l: 0, cls: WHO[i].cls }, GLASS));
          if (hand){ box.classList.add('sk-tap', 'sk-go'); tappable(box, () => { if (!api.locked && !from[i]) pour(); }); }
          const lane = el('div.sk-pourlane', null, box, el('span.sk-arrow', { text: '⬇️', 'aria-hidden': 'true' }), to[i], el('small', { text: WHO[i].n }));
          if (!hand) pour(true);
          return lane; };
        api.stage.append(el('div.sk-pours', null, range(0, n - 1).map(pair)));
        if (!hand) choose(api, n, right);
      },
      tool(api){ Coach.pulse(done < n ? $$('.sk-go', api.stage) : to); },
      strong(){ if (done < n) return; to.forEach((x, i) => x.replaceWith(to[i] = jar(Object.assign({ l: levels[i], cls: WHO[i].cls, mark: by[n - 2] }, GLASS)))); },
      where(api){ return $('.sk-go', api.stage); }, solve(api){ $('.sk-go', api.stage).click(); } };
  }
  /** a full jar poured into the other one: it runs over, or there is still room */
  function directQ(o){
    const { over, from, words } = o, A = WHO[from], B = WHO[1 - from], right = over ? from : 1 - from;
    return { key: 'direct:' + (over ? 'over' : 'room') + from + (words ? 'w' : ''), text: A.n + 'に いっぱいの みずを ' + B.n + 'に うつしたら、' + (over ? 'あふれたよ。' : 'まだ はいるよ。') + 'おおく はいるのは どっち？',
      say: A.s + 'に、いっぱいの水を、' + B.s + 'に移したら、' + (over ? 'あふれたよ。' : 'まだ、入るよ。') + '多く入るのは、どっちかな？',
      hints: [over ? ['ぜんぶは はいらなかったね', '全部は、入らなかったね。'] : ['ぜんぶ はいって、まだ すきまが あるね', '全部入って、まだ、隙間があるね。'],
        over ? [B.n + 'は ' + A.n + 'より ちいさいね', B.s + 'は、' + A.s + 'より、小さいね。多く入るのは、どっちかな？'] : [B.n + 'は ' + A.n + 'より おおきいね', B.s + 'は、' + A.s + 'より、大きいね。多く入るのは、どっちかな？']],
      right: A.s + 'の水を移したら、' + (over ? 'あふれたから、' : 'まだ入るから、') + WHO[right].s + 'のほうが、多く入るね。',
      render(api){ if (words) api.stage.append(el('div.sk-asked', { text: '🚰', 'aria-hidden': 'true' })); else this.draw(api); choose(api, 2, right); },
      draw(api){ const a = jar({ w: over ? 18 : 12, h: over ? 14 : 15, l: 0, cls: A.cls }), b = jar({ w: over ? 11 : 20, h: over ? 17 : 14, l: over ? 17 : 9, cls: B.cls });
        const box = (n, w, spill) => el('div.sk-jarbox' + (spill ? '.spill' : ''), null, n, el('small', { text: w.n }));
        api.stage.append(el('div.sk-bench.sk-direct', null, box(a, A), el('span.sk-arrow', { text: '➡️', 'aria-hidden': 'true' }), box(b, B, over))); },
      tool(api){ if (!$('.sk-direct', api.stage)) this.draw(api); Coach.pulse([$$('.sk-jar', api.stage)[1]]); },
      strong(api){ if ($('.sk-full', api.stage)) return; const t = table([0, 1].map(i => { const big = i === right; return jar({ w: big ? 18 : 11, h: 14, l: 14, cls: WHO[i].cls }); })); t.classList.add('sk-full'); api.stage.append(t); } };
  }
  /** the same water in another jar: the height changes, how much there is does not.
      what: 'same', 'more' (a cupful added) or 'less' (some of it spilt). hand: poured by a press */
  function keepQ(o){
    const { what, thin, hand } = o, l = 8, w = thin ? 8 : 24, factor = { same: 1, more: 1.35, less: .65 }[what], right = ['more', 'less', 'same'].indexOf(what);
    const go = ['いれものを おして、みずを うつそう', '入れ物を押して、水を移そう。'], into = thin ? ['ほそい', '細い'] : ['ふとい', '太い'];
    const ask = [into[0] + ' いれものに ぜんぶ うつしたよ。' + { same: '', more: 'そのあと 1ぱい たしたよ。', less: 'でも、すこし こぼれたよ。' }[what] + 'みずは どうなった？',
      into[1] + '入れ物に、' + { same: '全部、移したよ。', more: '全部、移したよ。そのあと、いっぱい分、足したよ。', less: '移したけど、少し、こぼれたよ。' }[what] + '水は、どうなったかな？'];
    if (what === 'less') ask[0] = into[0] + ' いれものに うつしたけど、すこし こぼれたよ。みずは どうなった？';
    let moved, row;
    const second = () => jar({ w, h: Math.round(l * GLASS.w / w * 1.35) + 3, l: l * factor * GLASS.w / w, cls: 'blue' });
    return { key: 'keep:' + what + (thin ? 't' : 'w') + (hand ? 'h' : ''), text: hand ? go[0] : ask[0], say: hand ? go[1] : ask[1],
      get hints(){ return !moved ? [go, go] : [what === 'same' ? ['みずを たしたり、こぼしたり したかな？', '水を足したり、こぼしたり、したかな？'] : what === 'more' ? ['1ぱい たしたね。ふえた？ へった？', 'いっぱい分、足したね。増えたかな？減ったかな？'] : ['すこし こぼれたね。ふえた？ へった？', '少し、こぼれたね。増えたかな？減ったかな？'],
        ['もとの いれものに もどしたよ。てんせんは はじめの たかさ', '元の入れ物に、戻したよ。点線は、初めの高さだよ。比べてみよう。']]; },
      right: { same: '入れ物が変わっても、水の量は、同じだね。', more: '足したから、増えたね。', less: 'こぼれたから、減ったね。' }[what],
      render(api){
        moved = !hand;
        const first = el('div.sk-pour', { 'aria-label': 'みずを うつす' }, jar(Object.assign({ l, cls: 'blue' }, GLASS))), empty = jar({ w, h: Math.round(l * GLASS.w / w * 1.35) + 3, l: 0, cls: 'blue' });
        const show = () => { clear(first); first.append(jar(Object.assign({ l: 0, mark: l, cls: 'blue' }, GLASS))); row.lastChild.replaceWith(second()); };
        const pads = () => api.pick([['ふえた', '増えた。'], ['へった', '減った。'], ['おなじ', '同じ。']].map(([label, say]) => ({ label, say })), right);
        row = el('div.sk-bench.sk-direct', null, first, el('span.sk-arrow', { text: '➡️', 'aria-hidden': 'true' }), empty);
        api.stage.append(row);
        if (!hand){ show(); pads(); return; }
        first.classList.add('sk-tap', 'sk-go');
        tappable(first, () => { if (api.locked || moved) return; moved = true; first.classList.remove('sk-tap', 'sk-go'); Sound.sfx.place(); show(); api.later(() => { api.prompt(ask[0], ask[1]); pads(); }, 700); });
      },
      tool(api){ if (!moved) Coach.pulse([$('.sk-go', api.stage)]); else Coach.pulse([row.lastChild]); },
      strong(api){ if (!moved || $('.sk-back', api.stage)) return; api.stage.append(el('div.sk-bench.sk-back', null, jar(Object.assign({ l: l * factor, mark: l, cls: 'blue' }, GLASS)))); },
      where(api){ return $('.sk-go', api.stage); }, solve(api){ $('.sk-go', api.stage).click(); } };
  }
  /** the way to do it: 'pour' into the same glass, on one table; 'cups' all alike and full */
  function wayQ(what){
    const pour = what === 'pour', small = (w, h, l, i) => jar({ w, h, l, cls: WHO[i].cls }), row = (...n) => el('span.sk-pourway', null, n);
    const lift = n => el('span.sk-lift', null, n), c = (w, h, l) => jar({ w, h, l, cls: 'cup' });
    const ways = pour ? [['おなじ コップに うつした', row(small(10, 15, 11, 0), small(10, 15, 7, 1))], ['ちがう コップに うつした', row(small(6, 15, 12, 0), small(16, 15, 5, 1))], ['だいの うえに のせた', row(small(10, 15, 8, 0), lift(small(10, 15, 8, 1)))]]
      : [['おなじ コップに いっぱい', row(...[1, 2, 3, 4].map(() => c(5, 7, 6)))], ['おおきさが ちがう コップ', row(c(3, 5, 4), c(8, 11, 10), c(5, 7, 6), c(3, 5, 4))], ['いっぱいに なって いない コップ', row(c(5, 7, 6), c(5, 7, 2), c(5, 7, 4), c(5, 7, 1))]];
    const all = shuffle(ways), right = all.indexOf(ways[0]);
    return { key: 'pourway:' + what, text: pour ? 'みずの おおさを ただしく くらべて いるのは どれ？' : 'コップで ただしく はかって いるのは どれ？', say: pour ? '水の多さを、正しく比べているのは、どれかな？' : 'コップで、正しく測っているのは、どれかな？',
      hints: pour ? [['コップの かたちは おなじかな？', 'コップの形は、同じかな？見てみよう。'], ['おなじ コップで、したも そろって いるのは どれ？', '同じコップで、下もそろっているのは、どれかな？']]
        : [['コップの おおきさは おなじかな？', 'コップの大きさは、同じかな？見てみよう。'], ['おなじ おおきさで、みんな いっぱいなのは どれ？', '同じ大きさで、みんな、いっぱいなのは、どれかな？']],
      right: pour ? '同じコップに移して、比べるんだね。' : '同じコップに、いっぱいずつ入れて、数えるんだね。',
      render(api){ api.stage.append(el('div.sk-asked', { text: pour ? '🚰' : '🥤', 'aria-hidden': 'true' })); api.pick(all.map(([aria, node]) => ({ node, aria })), right); },
      tool(){ Coach.pulse($$('#school .lab-choice .sk-jar')); }, strong(){ $$('#school .sk-pourway').forEach(n => n.classList.add('guide')); } };
  }

  /* ---------------- so many cupfuls ---------------- */
  /** hand: a press fills one cup, until the bottle is empty */
  function cupsQ(o){
    const { n, hand } = o, go = ['すいとうを おして、コップに いれよう', '水筒を押して、コップに入れよう。空っぽになるまで、入れてね。'], ask = ['すいとうの みずは コップ なんばいぶん？', '水筒の水は、コップ、なんばいぶんかな？'];
    let left, box, bottle;
    return { key: 'cups:' + n + (hand ? 'h' : ''), text: hand ? go[0] : ask[0], say: hand ? go[1] : ask[1],
      get hints(){ return left ? [go, go] : [['コップを さわって かぞえて みよう', 'コップを触って、数えてみよう。'], n > 5 ? ['1れつで 5はい。つづきを かぞえよう', '一列で、ごはいだよ。続きを数えよう。'] : ['ひかって いる コップを かぞえよう', '光っているコップを、数えよう。']]; },
      right: 'コップ、' + haiKana(n) + 'ぶんだね。',
      render(api){
        left = hand ? n : 0; box = cups(n - left);
        const draw = () => { clear(bottle); bottle.append(jar({ w: 11, h: 22, l: left * 20 / n, cls: 'red' })); };
        bottle = el('div.sk-pour', { 'aria-label': 'コップに いれる' }); draw();
        api.stage.append(el('div.sk-bench.sk-direct', null, bottle, el('span.sk-arrow', { text: '➡️', 'aria-hidden': 'true' }), box));
        if (!hand){ api.ask(n); return; }
        bottle.classList.add('sk-tap', 'sk-go');
        tappable(bottle, () => { if (api.locked || !left) return; left--; const k = n - left; draw(); box.append(el('span.sk-cup', null, cup())); Sound.sfx.count(k - 1); Sound.say(haiKana(k), { delay: 0, rate: 1.08 });
          if (!left){ bottle.classList.remove('sk-tap', 'sk-go'); api.later(() => { api.prompt(ask[0], ask[1]); api.ask(n); }, 700); } });
      },
      tool(api){ if (left) Coach.pulse([bottle]); else countOnce(api, $$('.sk-cup', box)); },
      strong(){ if (left) return; const L = $$('.sk-cup', box); if (n > 5) Coach.tag(L[4], 5); Coach.glow(n > 5 ? L.slice(5) : L); },
      where(){ return bottle; }, solve(){ if (left) bottle.click(); } };
  }
  /** two rows of cups. ask: 'more' (which) or 'gap' (by how many); words: told, not shown */
  function twoCupsQ(o){
    const { a, b, words } = o, gap = o.ask === 'gap', hi = a > b ? 0 : 1, d = Math.abs(a - b), L = [a, b];
    const told = WHO[0].n + 'は コップ ' + haiText(a) + '、' + WHO[1].n + 'は ' + haiText(b) + '。', toldSay = '赤は、コップ、' + haiKana(a) + '。青は、' + haiKana(b) + '。';
    const q = gap ? ['ちがいは なんばいぶん？', '違いは、なんばいぶんかな？'] : ['おおいのは どっち？', '多いのは、どっちかな？'];
    const lead = o.lead || ['', ''];
    const draw = api => api.stage.append(el('div.sk-cuprows', null, L.map((n, i) => el('div', null, el('small', { text: WHO[i].n }), cups(n, '.inrow', WHO[i])))));
    return { key: (gap ? 'cupsgap:' : 'cupsmore:') + a + ',' + b + (words ? 'w' : ''), text: lead[0] + (words ? told : '') + q[0], say: lead[1] + (words ? toldSay : '') + q[1],
      hints: [['コップを 1つずつ くらべて みよう', 'コップを、一つずつ、比べてみよう。'], gap ? ['ひかって いる コップだけ かぞえるよ', '光っているコップだけ、数えるよ。'] : ['コップが あまったのは どっち？', 'コップが余ったのは、どっちかな？']],
      right: gap ? '違いは、' + haiKana(d) + 'ぶんだね。' : bigger(hi),
      render(api){ if (words) api.stage.append(el('div.sk-cards', null, L.map((n, i) => el('span.sk-word', null, swatch(WHO[i]), el('span', { text: WHO[i].n }), card(n))))); else draw(api);
        if (gap) api.ask(d); else choose(api, 2, hi); },
      tool(api){ if (!$('.sk-cuprows', api.stage)) draw(api); $('.sk-cuprows', api.stage).classList.add('ruled'); },
      strong(api){ Coach[gap ? 'glow' : 'pulse']($$('.sk-cup', $$('.sk-cuprows > div', api.stage)[hi]).slice(Math.min(a, b))); } };
  }

  return { levelQ, wideQ, pourQ, directQ, keepQ, wayQ, cupsQ, twoCupsQ };
})();
