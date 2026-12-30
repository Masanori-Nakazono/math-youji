/* ===========================================================
   89 — しょうがっこうの さんすう: 10より おおきい かず
   =========================================================== */
'use strict';

/* The boards of unit 7 (the shape of a question is in 89-schoolkit.js). One idea holds all
   of it: ten blocks become one stick, and a number past ten is sticks and loose ones. The
   sticks are the same wherever a child is stuck — reading, writing, adding — and the line
   of numbers, which starts at 0, is the other picture of the same thing.

   The mistakes to be ready for are 103 for 13, and 31 for 13: they stand among the
   choices, so that a right answer means the places have been seen. */
const SchoolTens = (() => {
  const { counting } = SchoolMeasure.parts, { card, face, kids, emptyPlate, THINGS } = SchoolKit.parts;
  const num = numKana, PLUS = SchoolSums.PLUS, MINUS = SchoolSums.MINUS;
  const T = n => Math.floor(n / 10), O = n => n % 10;
  /** 「10と 3」, 「10が 2つと 3」 */
  const partsText = n => (T(n) === 1 ? '10' : '10が ' + T(n) + 'つ') + (O(n) ? 'と ' + O(n) : '');
  const partsSay = n => (T(n) === 1 ? '十' : '十が、' + tsuKana(T(n))) + (O(n) ? 'と、' + num(O(n)) : '');

  /** the same on cards */
  const partsCards = n => el('div.sk-cards', null, el('span.sk-word', null, el('span', { text: '10が' }), card(T(n)), 'つ'), O(n) ? el('span.sk-word', null, el('span', { text: 'ばらが' }), card(O(n))) : null);

  /* ---------------- sticks and loose ones ---------------- */
  const stick = () => el('span.sk-stick', null, range(1, 10).map(() => el('i')));
  const unit = cls => el('span.sk-block.' + (cls || 'a'));
  const loose = (n, cls) => el('div.sk-loose', null, range(1, n).map(() => unit(cls)));
  /** n as sticks and loose blocks; `more` others in blue beside them */
  function tens(n, more){
    return el('div.sk-tens', null, el('div.sk-sticks', null, range(1, T(n)).map(stick)), O(n) || !more ? loose(O(n)) : null, more ? loose(more, 'b') : null);
  }
  const sticks = root => $$('.sk-stick', root), ones = root => $$('.sk-loose .sk-block', root);
  /** each stick says how many it brings it to: 10, 20 … */
  const tagSticks = root => sticks(root).forEach((s, i) => Coach.tag(s, (i + 1) * 10));
  /** ten, and on from there by hand: every press counts one more loose block */
  function countOn(api, root, n){
    /* 20, 30, 40: nothing to count on with, so the sticks themselves are counted, ten at a time */
    const bars = $('.sk-sticks', root);
    if (!O(n) && bars){ counting(api, bars, sticks(root), { step: 10, aria: '10の ぼうを かぞえる' }); return; }
    tagSticks(root);
    const box = $('.sk-loose', root);
    if (O(n) && box) counting(api, box, ones(root), { from: T(n) * 10, aria: 'ばらの ブロックを かぞえる' });
  }
  /** six keys: the answer, its neighbours, and what comes of mixing up the places */
  function keysNear(n){
    const swap = O(n) * 10 + T(n), all = [n, n + 1, n - 1, swap >= 10 ? swap : n + 2, n + 10, n - 10, n + 2, n - 2, n + 3, n - 3].filter(x => x >= (n > 10 ? 10 : 1) && x <= 49);
    return [...new Set(all)].slice(0, 6).sort((a, b) => a - b);
  }
  const askBig = (api, n, o) => api.ask(n, Object.assign(n <= 20 ? { min: 10, max: 20 } : { keys: keysNear(n) }, o));

  const NO_LOOSE = ['ばらは ひとつも ないね。10、20 と、10こずつ かぞえて みよう', 'ばらは、一つもないね。じゅう、にじゅう、と、十こずつ数えてみよう。'];
  const HINT = n => [!O(n) ? NO_LOOSE : ['ぼうは ' + T(n) * 10 + '。その つぎから かぞえて みよう', '棒は、' + num(T(n) * 10) + '。ばらのブロックを押して、続きを数えてみよう。'],
    [partsText(n) + 'だね', partsSay(n) + 'だね。合わせて、いくつかな？']];
  /** how many. view: 'sticks', 'loose' (things not grouped yet), 'words' (10と 3で いくつ) */
  function tensQ(o){
    const { n, view } = o, thing = o.thing || pick(THINGS);
    return { key: 'tens:' + n + view, text: view === 'words' ? partsText(n) + 'で いくつ？' : view === 'loose' ? thing.n + 'は いくつ？' : 'ブロックは いくつ？',
      say: view === 'words' ? partsSay(n) + 'で、いくつかな？' : (view === 'loose' ? thing.s || thing.n : 'ブロック') + 'は、いくつかな？',
      hints: view === 'loose' && O(n) ? [['10こずつ まとめたよ。ぼうは ' + T(n) * 10, '十こずつ、棒にまとめたよ。ばらのブロックを押して、続きを数えてみよう。'], HINT(n)[1]] : HINT(n), right: partsSay(n) + 'で、' + num(n) + 'だね。',
      render(api){ api.stage.append(view === 'words' ? partsCards(n)
        : view === 'loose' ? el('div.sk-heap', null, range(1, n).map(() => el('span.sk-thing', { text: thing.e }))) : tens(n)); askBig(api, n); },
      tool(api){ if (view !== 'sticks' && !$('.sk-tens', api.stage)){ const h = $('.sk-heap', api.stage); if (h) h.replaceWith(tens(n)); else api.stage.append(tens(n)); } countOn(api, api.stage, n); },
      strong(api){ tagSticks(api.stage); Coach.pulse(ones(api.stage)); } };
  }
  /** the ten taken away in thought: 13は 10と いくつ */
  function partQ(n){
    const lead = T(n) === 1 ? '10' : String(T(n) * 10);
    return { key: 'part:' + n, text: n + 'は ' + lead + 'と いくつ？', say: num(n) + 'は、' + num(T(n) * 10) + 'と、いくつかな？',
      hints: [['ブロックに したよ。ばらは いくつ？', 'ブロックにしたよ。ばらのブロックは、いくつかな？'], ['ひかって いる ブロックだけ かぞえるよ', '光っているブロックだけ、数えるよ。']],
      right: num(n) + 'は、' + num(T(n) * 10) + 'と、' + num(O(n)) + 'だね。',
      render(api){ api.stage.append(card(n, 'big')); api.ask(O(n)); },
      tool(api){ if ($('.sk-tens', api.stage)) return; api.stage.append(tens(n)); tagSticks(api.stage); counting(api, $('.sk-loose', api.stage), ones(api.stage)); },
      strong(api){ Coach.glow(ones(api.stage)); } };
  }
  /** gathered by hand. by 1 or 5: a ten fills up and becomes a stick; by 2: two to a plate */
  function bundleQ(o){
    const { n, by } = o, thing = by === 2 ? pick(THINGS) : null, name = thing ? thing.s || thing.n : 'ブロック', what = thing ? thing.n : 'ブロック';
    const go = by === 2 ? [what + 'を おして、2こずつ わけよう', name + 'を押すと、二こずつ、分けられるよ。全部、分けよう。'] : [what + 'を おして、10の ぼうを つくろう', 'ブロックを押すと、棒に入るよ。十こそろうと、じゅうの棒になるよ。'];
    const goal = by === 2 ? n : T(n) * 10, tail = by === 2 ? [what + 'は ぜんぶで いくつ？', '全部で、いくつかな？二つ飛びで、数えてみよう。'] : ['ブロックは ぜんぶで いくつ？', 'ブロックは、全部で、いくつかな？'];
    let moved, heap, out, done;
    const plates = () => $$('.sk-pairbox', out);
    return { key: 'bundle:' + n + ',' + by, text: go[0], say: go[1],
      get hints(){ return !done ? [go, go] : by === 2 ? [['2、4、6 と、2つずつ かぞえて みよう', 'に、よん、ろく、と、二つずつ数えてみよう。'], ['さいごの まえまで すうじを かいたよ', '最後の前まで、数字を書いたよ。続きは、いくつかな？']] : HINT(n); },
      right: by === 2 ? '二こずつだと、早く数えられるね。' + num(n) + 'だね。' : partsSay(n) + 'で、' + num(n) + 'だね。',
      render(api){
        moved = 0; done = false; heap = el('div.sk-heap.sk-go', { 'aria-label': what + 'を まとめる' }, range(1, n).map(() => by === 2 ? el('span.sk-thing', { text: thing.e }) : unit()));
        out = el('div.' + (by === 2 ? 'sk-things.pairs' : 'sk-tens'), null, by === 2 ? null : el('div.sk-sticks'));
        heap.classList.add('sk-tap');
        tappable(heap, () => {
          if (api.locked || moved >= goal) return;
          for (let k = 0; k < by; k++) heap.lastChild.remove();
          moved += by; Sound.sfx.count(Math.min(moved / by - 1, 10));
          if (by === 2) out.append(el('div.sk-pairbox', null, [0, 1].map(() => el('span.sk-thing', { text: thing.e }))));
          else { let s = $('.sk-stick.part', out);
            if (!s){ s = stick(); s.classList.add('part'); $('.sk-sticks', out).append(s); }
            [...s.children].slice(0, (moved - 1) % 10 + 1).forEach(x => x.classList.add('in'));
            if (moved % 10 === 0){ s.classList.remove('part'); Sound.sfx.place(); } }
          Sound.say(by === 1 ? countUpKana(moved) : num(moved), { delay: 0, rate: 1.08 });
          if (moved === goal) api.later(() => { done = true; heap.remove(); if (by !== 2){ out.remove(); out = tens(n); api.stage.append(out); }
            api.prompt(tail[0], tail[1]); askBig(api, n); }, 700);
        });
        api.stage.append(heap, out);
      },
      tool(api){ if (!done) Coach.pulse([heap]); else if (by === 2) Coach.pulse(plates()); else countOn(api, api.stage, n); },
      strong(api){ if (!done) return; if (by === 2) plates().slice(0, -1).forEach((p, i) => Coach.tag(p, i * 2 + 2)); else Coach.pulse(ones(api.stage)); },
      where(){ return heap; }, solve(){ if (!done) heap.click(); } };
  }

  /* ---------------- reading and writing ---------------- */
  /** the number as sticks of ten and loose ones, once, under the question */
  const showTens = (api, n) => { if (!$('.sk-tens', api.stage)) api.stage.append(tens(n)); };
  /** which numeral it is: 103 and 31 are what 13 gets written as */
  function numeralQ(n){
    const wrong = [Number(String(T(n) * 10) + O(n)), O(n) * 10 + T(n)], all = shuffle([n, ...wrong]), right = all.indexOf(n);
    return { key: 'numeral:' + n, text: partsText(n) + 'を すうじで かくと どれ？', say: partsSay(n) + 'を、数字で書くと、どれかな？',
      hints: [['ぼうは 10の まとまり。ばらは 1つずつだよ', '棒は、十のまとまり。ばらは、一つずつだよ。'], ['ひだりに ぼうの かず、みぎに ばらの かずを かくよ', '左に、棒の数。右に、ばらの数を書くよ。']],
      right: partsSay(n) + 'で、' + num(n) + 'だね。',
      render(api){ api.stage.append(partsCards(n)); api.pick(all.map(v => ({ node: card(v), aria: String(v) })), right); },
      tool(api){ showTens(api, n); },
      strong(api){ if (!$('.sk-places', api.stage)) api.stage.append(places(n)); } };
  }
  /** the two places named, a number over each */
  const places = n => el('div.sk-places', null, [['ぼう', T(n)], ['ばら', O(n)]].map(([t, v]) => el('span', null, el('small', { text: t }), el('b', { text: String(v) }))));
  /** how a number is read: じゅうよん or よんじゅう */
  function readsQ(n){
    const alt = O(n) > 1 ? O(n) * 10 + T(n) : O(n) === 1 ? n + 1 : n + 2, third = [n + 1, n - 1, n + 10].find(x => x !== alt && x >= 10), all = shuffle([n, alt, third]), right = all.indexOf(n);
    return { key: 'reads:' + n, text: n + 'の よみかたは どれ？', say: 'この数字の、読み方は、どれかな？スピーカーを押すと、聞けるよ。',
      hints: [['ひだりの すうじは 10の ぼうの かずだよ', '左の数字は、じゅうの棒の数だよ。'], [partsText(n) + 'だね', partsSay(n) + 'だね。']], right: num(n) + '、だね。',
      render(api){ api.stage.append(card(n, 'big')); api.pick(all.map(v => ({ label: num(v), say: num(v) + '。' })), right); },
      tool(api){ showTens(api, n); }, strong(api){ tagSticks(api.stage); } };
  }
  /** the number made of two digit cards. The number is heard, or shown as blocks — never as digits */
  function placeQ(o){
    const { n, show } = o, digits = [...new Set([T(n), O(n), 0, 1].concat(shuffle(range(2, 9))))].slice(0, 6).sort((a, b) => a - b), want = [T(n), O(n)];
    let put, slots;
    const paint = () => slots.forEach((s, i) => { s.textContent = put[i] === null ? '' : String(put[i]); s.classList.toggle('filled', put[i] !== null); });
    const cardOf = (api, v) => $$('.sk-cardbtn', api.stage).find(x => x.dataset.card === String(v)), wrongAt = () => put.findIndex((v, i) => v !== null && v !== want[i]);
    return { key: 'place:' + n + (show ? 's' : ''), text: o.text || (show ? 'ブロックの かずを カードで つくろう' : '「' + num(n) + '」を カードで つくろう'), say: (o.say || (show ? 'ブロックの数を、数字のカードで作ろう。' : num(n) + '。この数を、数字のカードで作ろう。')) + 'できたら、できたを押してね。',
      hints: [['ひだりに 10の ぼうの かずを いれよう', '左に、じゅうの棒の数を、入れてみよう。'], O(n) ? ['みぎに ばらの かずを いれよう', '右に、ばらの数を、入れてみよう。'] : ['ばらは ひとつも ないね。ひとつも ない ことを あらわす すうじが あるよ', 'ばらは、一つもないね。一つもないことを表す、数字があるよ。']], right: num(n) + '、できたね。',
      render(api){
        put = [null, null];
        slots = [0, 1].map(i => el('button.sk-cardslot', { type: 'button', 'aria-label': i ? 'みぎの すうじ' : 'ひだりの すうじ', onclick(){ if (api.locked || put[i] === null) return; put[i] = null; Sound.sfx.tap(); paint(); } }));
        if (show) api.stage.append(tens(n));
        api.stage.append(el('div.sk-eq.sk-slots2', null, slots), el('div.sk-hand', null, digits.map(v => el('button.sk-cardbtn', { type: 'button', dataset: { card: String(v), repeat: 'card' }, text: String(v), onclick(){
          if (api.locked || UI.echo(250)) return; api.note(null); const i = put.indexOf(null);
          if (i < 0){ api.note('うえの カードを おすと、もどせるよ', '上のカードを押すと、戻せるよ。'); return; }
          put[i] = v; Sound.sfx.place(); paint(); } }))));
        api.ready(() => { if (put.includes(null)){ api.note('2つの ますに カードを いれてね', '二つのマスに、カードを入れてね。'); return null; } return wrongAt() < 0; });
      },
      tool(api){ if (!$('.sk-tens', api.stage)) api.stage.prepend(tens(n)); else tagSticks(api.stage); Coach.pulse(sticks(api.stage)); },
      strong(api){ if (put[0] !== want[0]){ put[0] = want[0]; paint(); } if (O(n)) Coach.pulse(ones(api.stage)); else emptyPlate(cardOf(api, 0)); },
      where(api){ const w = wrongAt(), i = put.indexOf(null); return w >= 0 ? slots[w] : i < 0 ? $('.sc-ready', api.controls) : cardOf(api, want[i]); },
      solve(api){ const w = wrongAt(); if (w >= 0) slots[w].click(); else if (put.includes(null)) cardOf(api, want[put.indexOf(null)]).click(); else $('.sc-ready', api.controls).click(); },
      fail(api){ slots.forEach((s, i) => { if (put[i] !== null) s.click(); }); const v = digits.find(x => x !== want[1]); cardOf(api, want[0]).click(); cardOf(api, v).click(); $('.sc-ready', api.controls).click(); } };
  }

  /* ---------------- by twos, fives and tens ---------------- */
  const TWOS = { 2: ['2、4、6 と、2つずつ かぞえて みよう', 'に、よん、ろく、と、二つずつ数えてみよう。'], 5: ['5、10 と、5こずつ かぞえて みよう', 'ご、じゅう、じゅうご、と、五こずつ数えてみよう。'], 10: ['10、20 と、10こずつ かぞえて みよう', 'じゅう、にじゅう、と、十こずつ数えてみよう。'] };
  const steps = (n, by) => [...new Set([n, n - by, n + by, n + 1, n - 1, n + 2 * by].filter(x => x > 0))].slice(0, 6).sort((a, b) => a - b);
  /** things already in groups of `by`, perhaps a few over */
  function groupQ(o){
    const { n, by } = o, thing = o.thing || pick(THINGS), g = Math.floor(n / by), over = n % by, said = thing.s || thing.n;
    return { key: 'group:' + n + ',' + by, text: thing.n + 'が ' + by + 'こずつ。' + (over ? 'ばらも あるよ。' : '') + 'ぜんぶで いくつ？', say: said + 'が、' + koKana(by) + 'ずつ、まとまっているよ。' + (over ? 'ばらもあるよ。' : '') + '全部で、いくつかな？',
      hints: [TWOS[by], ['とちゅうまで すうじを かいたよ。つづきは？', '途中まで、数字を書いたよ。続きは、いくつかな？']], right: koKana(by) + 'ずつ数えて、' + num(n) + 'だね。',
      render(api){ api.stage.append(el('div.sk-groups.by' + by, null, range(1, g).map(() => el('div.sk-group', null, range(1, by).map(() => el('span.sk-thing', { text: thing.e })))), over ? el('div.sk-group.over', null, range(1, over).map(() => el('span.sk-thing', { text: thing.e }))) : null)); api.ask(n, { keys: steps(n, by) }); },
      tool(api){ const L = $$('.sk-group:not(.over)', api.stage); Coach.tag(L[0], by); Coach.pulse(L); },
      strong(api){ const L = $$('.sk-group:not(.over)', api.stage); (over ? L : L.slice(0, -1)).forEach((x, i) => Coach.tag(x, (i + 1) * by)); Coach.pulse([$('.sk-group.over', api.stage) || L[L.length - 1]]); } };
  }
  /** a row that goes up (or down) by the same each time, one of them missing */
  function rowQ(cells, hole){
    const d = cells[1] - cells[0], by = Math.abs(d), ans = cells[hole], pairs = range(1, cells.length - 1).filter(i => i !== hole && i - 1 !== hole);
    const heard = cells.map((v, i) => i === hole ? 'なに' : num(v)).join('、');
    return { key: 'row:' + cells.join() + '/' + hole, text: '□に はいる かずは？', say: '四角に入る数は、なにかな？',
      hints: [['となりの かずは いくつ ちがう？', '隣の数とは、いくつ違うかな？見てみよう。'], ['じゅんばんに よんで みよう', '順番に、読んでみよう。' + heard + '。']], right: num(ans) + 'だね。',
      render(api){ api.stage.append(el('div.sk-line.sk-jumps', null, cells.map((v, i) => el('div.sk-step' + (i === hole ? '.hole' : ''), null, el('span.sk-tile' + (i === hole ? '.q' : ''), { text: i === hole ? '□' : String(v) })))));
        api.ask(ans, { keys: by === 1 ? keysNear(ans) : steps(ans, by) }); },
      tool(api){ const L = $$('.sk-step', api.stage); pairs.forEach(i => { if (!$('.sk-gap', L[i])) L[i].append(el('small.sk-gap', { text: (d > 0 ? '＋' : '−') + by })); }); },
      strong(api){ Coach.pulse($$('.sk-step:not(.hole) .sk-tile', api.stage)); },
      reveal(api){ const t = $('.sk-tile.q', api.stage); if (t) t.textContent = String(ans); } };
  }

  /* ---------------- the line of numbers ---------------- */
  /** 0〜20 (or lo〜hi) with a mark every one and a number every five; at: where the frog is */
  function numline(lo, hi, at, all){
    const w = 100 / (hi - lo + 1), x = v => ((v - lo + .5) * w).toFixed(2) + '%';
    return el('div.sk-numline', null, el('i.sk-axis', { style: { left: x(lo), right: (w / 2).toFixed(2) + '%' } }), range(lo, hi).map(v => el('span.sk-mark' + (v % 5 ? '' : '.five'), { style: { left: x(v) }, dataset: { at: String(v) } }, el('i'), v % 5 === 0 || all ? el('b', { text: String(v) }) : null)),
      at == null ? null : el('span.sk-frog', { style: { left: x(at) }, text: '🐸' }));
  }
  const markAt = (root, v) => $$('.sk-mark', root).find(m => m.dataset.at === String(v));
  /** a hop drawn over the line: from one number to another */
  function hop(root, lo, hi, a, b){ if ($('.sk-hop', root)) return; const w = 100 / (hi - lo + 1), l = Math.min(a, b); $('.sk-numline', root).append(el('span.sk-hop' + (b < a ? '.back' : ''), { style: { left: ((l - lo + .5) * w) + '%', width: Math.abs(b - a) * w + '%' } })); }
  const LINE = k => [[(k - k % 5) + 'から じゅんに かぞえて みよう', num(k - k % 5) + 'から、順に、数えてみよう。'], ['めもりに すうじを かいたよ', '目盛りに、数字を書いたよ。見てみよう。']];
  const writeMarks = (root, but) => $$('.sk-mark', root).forEach(m => { if (!$('b', m) && m.dataset.at !== String(but)) m.append(el('b.soft', { text: m.dataset.at })); });
  /** where is the frog */
  function whereQ(k){
    return { key: 'where:' + k, text: 'かえるは いくつの ところに いる？', say: '数の線は、れいから始まるよ。かえるは、いくつのところにいるかな？', hints: LINE(k), right: num(k) + 'のところだね。',
      render(api){ api.stage.append(numline(0, 20, k)); api.ask(k, k >= 10 ? { min: 10, max: 20 } : null); },
      tool(api){ const from = k - k % 5; Coach.pulse(range(from, k).map(v => markAt(api.stage, v))); }, strong(api){ writeMarks(api.stage, k); } };
  }
  /** take the frog there: hops of 1 and of 10 */
  function frogQ(goal, from){
    let at, line;
    const start = from || 0, draw = () => { const f = $('.sk-frog', line); f.style.left = markAt(line, at).style.left; };
    const moves = [[-10, '10 もどる', '⏪'], [-1, '1 もどる', '◀'], [1, '1 すすむ', '▶'], [10, '10 すすむ', '⏩']], need = () => { const d = goal - at; return Math.abs(d) >= 10 ? Math.sign(d) * 10 : Math.sign(d); };
    return { key: 'frog:' + goal + ',' + start, text: 'かえるを ' + goal + 'まで すすめよう', say: 'かえるを、' + num(goal) + 'まで進めよう。ボタンを押すと、跳ぶよ。着いたら、できたを押してね。',
      hints: [['めもりに すうじを かいたよ', '目盛りに、数字を書いたよ。見てみよう。'], () => ['いま ' + at + '。' + goal + 'まで いこう', 'いま、' + num(at) + 'だよ。' + num(goal) + 'まで行こう。']], right: num(goal) + 'に、着いたね。',
      render(api){ at = start; line = numline(0, 20, at);
        api.stage.append(line, el('div.sk-choose.sk-hops', null, moves.map(([d, t, ico]) => el('button.sk-opt', { type: 'button', dataset: { d: String(d), repeat: 'hop' + d }, 'aria-label': t, onclick(){
          if (api.locked) return; api.note(null); const v = at + d; if (v < 0 || v > 20){ api.note('せんの そとには いけないよ', '線の外には、行けないよ。'); return; } at = v; Sound.sfx.count(Math.min(10, Math.abs(d))); draw(); } }, el('span', { text: ico, 'aria-hidden': 'true' }), el('small', { text: t })))));
        api.ready(() => { if (at === start){ api.note('ボタンを おして かえるを うごかしてね', 'ボタンを押して、かえるを動かしてね。'); return null; } return at === goal; }); },
      tool(){ writeMarks(line); }, strong(){ Coach.pulse([markAt(line, goal)]); },
      where(api){ const d = need(); return d ? $$('.sk-hops .sk-opt', api.stage).find(b => b.dataset.d === String(d)) : $('.sc-ready', api.controls); },
      solve(api){ const d = need(); if (d) $$('.sk-hops .sk-opt', api.stage).find(b => b.dataset.d === String(d)).click(); else $('.sc-ready', api.controls).click(); },
      fail(api){ const press = d => $$('.sk-hops .sk-opt', api.stage).find(b => b.dataset.d === String(d)).click(); if (at === start) press(at < 20 ? 1 : -1); if (at === goal) press(at < 20 ? 1 : -1); if (at === start) press(at < 20 ? 1 : -1); $('.sc-ready', api.controls).click(); } };
  }
  /** 13より 3 おおきい かず, or a move on a board of squares (tale) */
  function hopQ(n, d, tale){
    const to = n + d, big = d > 0, k = Math.abs(d);
    return { key: 'hop:' + n + ',' + d, text: tale ? 'いま ' + n + 'の ますに いるよ。' + k + 'つ ' + (big ? 'すすむ' : 'もどる') + 'と いくつ？' : n + 'より ' + k + ' ' + (big ? 'おおきい' : 'ちいさい') + ' かずは？',
      say: tale ? 'すごろくで、いま、' + num(n) + 'のマスにいるよ。' + tsuKana(k) + '、' + (big ? '進む' : '戻る') + 'と、いくつのマスかな？' : num(n) + 'より、' + num(k) + '、' + (big ? '大きい' : '小さい') + '数は、いくつかな？',
      hints: [['かずの せんで ' + n + 'から ' + (big ? 'みぎ' : 'ひだり') + 'へ ' + k + 'つ', '数の線で、' + num(n) + 'から、' + (big ? '右' : '左') + 'へ、' + tsuKana(k) + '、動いてみよう。'], ['めもりに すうじを かいたよ', '目盛りに、数字を書いたよ。見てみよう。']], right: num(to) + 'だね。',
      render(api){ api.stage.append(tale ? el('div.sk-asked', { text: '🎲', 'aria-hidden': 'true' }) : card(n, 'big')); api.ask(to, { min: 10, max: 20 }); },
      tool(api){ if (!$('.sk-numline', api.stage)) api.stage.append(numline(0, 20, n)); }, strong(api){ hop(api.stage, 0, 20, n, to); writeMarks(api.stage, to); } };
  }
  /** two numbers past ten: the one further right on the line is the bigger */
  function biggerQ(a, b, small){
    const right = (a > b) !== !!small ? 0 : 1, w = small ? ['ちいさい', '小さい'] : ['おおきい', '大きい'];
    return { key: 'bigger:' + a + ',' + b + (small ? 's' : ''), text: w[0] + ' かずは どっち？', say: w[1] + '数は、どっちかな？',
      hints: [['ブロックに したよ。くらべて みよう', 'ブロックにしたよ。比べてみよう。'], T(a) === T(b) ? ['ぼうは おなじ。ばらを くらべよう', '棒の数は、同じだね。ばらの数を、比べてみよう。'] : ['ぼうの かずを くらべよう', '棒の数を、比べてみよう。']], right: num([a, b][right]) + 'のほうが、' + w[1] + 'ね。',
      render(api){ api.stage.append(el('div.sk-versus', null, [a, b].map((v, i) => el('div.sk-vs', null, tappable(card(v, 'big'), () => $$('#school .lab-pad .lab-choice')[i].click()))))); api.pick([a, b].map(v => ({ node: card(v), aria: String(v) })), right); },
      tool(api){ $$('.sk-vs', api.stage).forEach((n, i) => { if (!$('.sk-tens', n)) n.append(tens([a, b][i])); }); },
      strong(api){ Coach.pulse(T(a) === T(b) ? $$('.sk-loose', api.stage) : $$('.sk-sticks', api.stage)); } };
  }
  /** rows of ten with one number missing: what is over it, under it and beside it tells */
  function chartQ(from, hole){
    const cells = range(from, from + 19), ans = from + hole;
    return { key: 'chart:' + from + '/' + hole, text: 'かずの ひょうだよ。□は いくつ？', say: '数のひょうだよ。四角に入る数は、いくつかな？',
      hints: [['よこに よんで みよう。1ずつ ふえるよ', '横に、読んでみよう。右に行くと、一つずつ、増えるよ。'], ['たてに みて みよう。10ずつ ふえるよ', '縦に、見てみよう。下に行くと、十ずつ、増えるよ。']], right: num(ans) + 'だね。',
      render(api){ api.stage.append(el('div.sk-chart', null, cells.map((v, i) => el('span' + (i === hole ? '.q' : ''), { text: i === hole ? '□' : String(v) })))); api.ask(ans, { keys: keysNear(ans) }); },
      tool(api){ const L = $$('.sk-chart span', api.stage), r = T(hole) * 10; L.forEach((n, i) => n.classList.toggle('lane', i >= r && i < r + 10)); },
      strong(api){ $$('.sk-chart span', api.stage).forEach((n, i) => n.classList.toggle('lane', i % 10 === hole % 10)); },
      reveal(api){ const n = $('.sk-chart .q', api.stage); if (n) n.textContent = String(ans); } };
  }
  /** the class in rows of ten */
  function classQ(n){
    const who = kids(Math.min(n, 10));
    return { key: 'class:' + n, text: '10にんで 1れつ。クラスは なんにん？', say: '十人で、一列だよ。クラスは、全部で、何人かな？',
      hints: [['1れつで 10にん。れつを かぞえて みよう', '一列で、十人だよ。列を、数えてみよう。'], [partsText(n) + 'だね', partsSay(n) + 'だね。全部で、何人かな？']], right: ninKana(n) + 'だね。',
      render(api){ api.stage.append(el('div.sk-class', null, range(0, Math.ceil(n / 10) - 1).map(r => el('div.sk-classrow', null, range(0, Math.min(10, n - r * 10) - 1).map(i => face(who[(i * 3 + r) % who.length])))))); api.ask(n, { keys: keysNear(n) }); },
      tool(api){ Coach.tag($('.sk-classrow', api.stage), 10); }, strong(api){ $$('.sk-classrow', api.stage).slice(0, T(n)).forEach((r, i) => Coach.tag(r, (i + 1) * 10)); if (O(n)) Coach.pulse([$$('.sk-classrow', api.stage)[T(n)]]); } };
  }

  /* ---------------- 10＋5, 12＋3, 15−3 ---------------- */
  const eqText = (a, op, b) => a + op + b, eqSay = (a, op, b) => num(a) + (op === PLUS ? '、たす、' : '、ひく、') + num(b);
  const eqRow = (a, op, b, ans) => el('div.sk-eq', null, card(a), el('span.sk-op', { text: op }), card(b), el('span.sk-op', { text: '＝' }), el('span.sk-num.ans' + (ans == null ? '.q' : ''), { text: ans == null ? '□' : String(ans) }));
  /** a ten kept as it is, only the loose ones change. view: 'blocks', 'eq', 'story', 'pair'
      (the small sum it rests on written over it), 'act' (moved by hand first) */
  function sumQ(o){
    const { a, op, b, view } = o, plus = op === PLUS, ans = plus ? a + b : a - b, act = view === 'act', small = O(a);
    const ask = [eqText(a, op, b) + 'は いくつ？', eqSay(a, op, b) + 'は、いくつかな？'];
    const tale = plus ? ['こうていに ' + a + 'にん いるよ。' + ninText(b) + ' きたよ。みんなで なんにん？', '校庭に、' + ninKana(a) + 'いるよ。' + ninKana(b) + '、来たよ。みんなで、何人かな？']
      : ['こうていに ' + a + 'にん いるよ。' + ninText(b) + ' かえったよ。のこりは なんにん？', '校庭に、' + ninKana(a) + 'いるよ。' + ninKana(b) + '、帰ったよ。残りは、何人かな？'];
    const go = plus ? ['あおい ブロックを おして、' + a + 'に ' + b + 'を たそう', '青いブロックを押して、' + num(a) + 'に、' + num(b) + 'を、たそう。'] : ['ばらの ブロックを おして、' + b + 'こ とろう', num(a) + 'から、' + koKana(b) + '、取ろう。ばらのブロックを押してね。'];
    const q = view === 'story' ? tale : ask;
    let board, moved;
    const kept = () => $$('.sk-loose .sk-block:not(.hole)', board), takeOff = x => { x.classList.remove('a'); x.classList.add('hole'); };
    const lay = api => { if (board && board.isConnected) return; board = plus ? tens(a, b) : tens(a); api.stage.append(board); if (!plus) ones(board).slice(-b).forEach(takeOff); };
    return { key: 'sum:' + (plus ? 'p' : 'm') + a + ',' + b + view, text: act ? go[0] : q[0], say: act ? go[1] : q[1],
      get hints(){ return act && !moved ? [go, go] : [['10の ぼうは そのまま。ばらだけ かぞえよう', 'じゅうの棒は、そのまま。ばらのブロックだけ、数えてみよう。'],
        plus ? (small ? ['ばらは ' + small + 'と ' + b + '。いくつに なる？', 'ばらは、' + num(small) + 'と、' + num(b) + '。いくつになるかな？'] : ['10と ' + b + 'だね', '十と、' + num(b) + 'だね。いくつかな？'])
          : ans % 10 ? ['ばらは ' + small + 'から ' + b + ' とったよ。いくつ のこる？', 'ばらは、' + num(small) + 'から、' + num(b) + '、取ったよ。いくつ残っているかな？'] : ['ばらは ひとつも ないね', 'ばらは、一つもないね。残っているのは、棒だけだよ。']]; },
      right: eqSay(a, op, b) + 'は、' + num(ans) + 'だね。',
      render(api){
        moved = false; board = null;
        if (view === 'story') api.stage.append(el('div.sk-asked', { text: '🚩 🧒', 'aria-hidden': 'true' }));
        if (view === 'pair') api.stage.append(eqRow(small, op, b, plus ? small + b : small - b));
        if (act){
          board = plus ? tens(a, b) : tens(a); api.stage.append(board);
          const L = $$('.sk-loose', board), box = L[L.length - 1]; let k = 0;
          box.classList.add('sk-tap', 'sk-counts', 'sk-go'); box.setAttribute('aria-label', plus ? 'あおい ブロックを たす' : 'ばらの ブロックを とる');
          if (plus) box.classList.add('away');
          tappable(box, () => { if (api.locked || moved || k >= b) return;
            if (plus){ k = b; box.classList.remove('away'); Sound.sfx.place(); } else { const x = kept().pop(); takeOff(x); k++; Sound.sfx.count(k - 1); Sound.say(countUpKana(k), { delay: 0, rate: 1.08 }); }
            if (k === b){ box.classList.remove('sk-go'); api.later(() => { moved = true; api.prompt(ask[0], ask[1]); api.stage.prepend(eqRow(a, op, b)); api.ask(ans, { min: 10, max: 20 }); }, 700); } });
          return;
        }
        if (view !== 'story') api.stage.append(eqRow(a, op, b));
        if (view === 'blocks') lay(api);
        api.ask(ans, { min: 10, max: 20 });
      },
      tool(api){ if (act && !moved){ Coach.pulse($$('.sk-go', api.stage)); return; } lay(api); tagSticks(board); Coach.pulse(kept()); },
      strong(api){ if (act && !moved) return; lay(api); kept().forEach((x, i) => Coach.tag(x, i + 1)); },
      where(api){ return $('.sk-go', api.stage); }, solve(api){ if (!moved) $('.sk-go', api.stage).click(); },
      reveal(api){ const n = $$('.sk-eq .ans', api.stage).pop(); if (n && view !== 'story') { n.textContent = String(ans); n.classList.remove('q'); } else if (view === 'story') api.stage.append(eqRow(a, op, b, ans)); } };
  }

  return { PLUS, MINUS, tensQ, partQ, bundleQ, numeralQ, readsQ, placeQ, groupQ, rowQ, whereQ, frogQ, hopQ, biggerQ, chartQ, classQ, sumQ };
})();
