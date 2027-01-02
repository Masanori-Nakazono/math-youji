/* ===========================================================
   08 — さっきの しき: one sum helps with the next
   ===========================================================
   At the levels asked in numbers alone the eight questions were eight separate facts:
   after 5＋3 came 2＋6. That one more makes one more, and that 3＋5 is 5＋3, was never on
   the screen to be seen. Here two or three of the eight follow from the one just
   answered — one number moved by one, or the two numbers changed about — and the sum
   the child has just finished stays above the new one.

   Nobody says what to notice. At a mistake, or with 👀, the earlier sum has its dots
   beside it as the new one has; once the answer is in, what moved is marked on both
   sides of the ＝. Sums put in an order like this, rather than at random, helped children
   see how they hang together (Canobi, 2009).

   Only in a level being played: a check on another day, きょうの れんしゅう and とっくん ask
   their own questions with nothing above them. When the numbers were changed about, the
   answer can be read off the earlier sum, so a right answer there is not written down as
   a fact known by heart (05-engine.js, `seen`).
   =========================================================== */
'use strict';

const Kin = (() => {
  /* how each kind is written in an item key, and how many of a level's questions follow on.
     `a` is the whole for a split, the first number for a sum. */
  const KINDS = {
    '+':   { most: 3, re: /^sum:(\d+)\+(\d+)$/ },
    '-':   { most: 2, re: /^(?:rest|diff):(\d+)-(\d+)$/ },
    'dec': { most: 3, re: /^dec:(\d+)-(\d+)$/ },
    'ten': { most: 3, re: /^ten:(\d+)$/ }
  };
  const answer = (kind, a, b) => kind === '+' ? a + b : a - b;
  const keyOf = (kind, a, b) => kind === '+' ? 'sum:' + a + '+' + b : kind === '-' ? 'rest:' + a + '-' + b
    : kind === 'dec' ? 'dec:' + a + '-' + b : 'ten:' + b;
  const inside = (kind, a, b, max) => kind === '+' ? a >= 1 && b >= 1 && a + b <= max
    : kind === '-' ? a >= 2 && a <= max && b >= 1 && b <= a
    : b >= 1 && b < a;

  /** the numbers of the question just answered, when this one is to follow from it */
  function lead(api, kind){
    const past = api.past, last = past && past[past.length - 1];
    if (!last || last.how || past.filter(x => x && x.how).length >= KINDS[kind].most) return null;
    const m = KINDS[kind].re.exec(last.key);
    return m ? (kind === 'ten' ? [10, +m[1]] : [+m[1], +m[2]]) : null;
  }

  /** every question one step from a, b that has not been asked in this sitting */
  function near(api, kind, a, b, max){
    const out = [], split = kind === 'dec' || kind === 'ten';
    const add = (how, x, y) => { if (inside(kind, x, y, max) && !api.answered(keyOf(kind, x, y))) out.push({ how, a: x, b: y }); };
    add('b+', a, b + 1); add('b-', a, b - 1);
    if (!split){ add('a+', a + 1, b); add('a-', a - 1, b); }
    const other = kind === '+' ? [b, a] : [a, a - b];
    if (other[0] !== a || other[1] !== b) add('swap', other[0], other[1]);
    // 7−3 then 7−4 is both at once, and neither can be seen for the other
    const swap = out.find(x => x.how === 'swap');
    return swap && out.some(x => x !== swap && x.a === swap.a && x.b === swap.b)
      ? out.filter(x => x.a !== swap.a || x.b !== swap.b) : out;
  }

  /** The question to ask because of the last one, or null for one of its own.
      No step is used twice in a sitting, and changing about comes once. */
  function next(api, kind, max){
    const from = lead(api, kind);
    if (!from) return null;
    const used = api.past.filter(x => x && x.how).map(x => x.how);
    const all = near(api, kind, from[0], from[1], max).filter(x => !used.includes(x.how));
    if (!all.length) return null;
    const swaps = all.filter(x => x.how === 'swap'), steps = all.filter(x => x.how !== 'swap');
    const turn = !steps.length || (swaps.length && (used.length || chance(.35)));
    return Object.assign(pick(turn ? swaps : steps),
      { kind, from: { a: from[0], b: from[1] }, first: !used.length, seen: !!turn });
  }

  /* ---------------- the earlier one, above the new one ---------------- */
  const num = (cls, v) => el('span.' + cls, { text: String(v) });
  const op = t => el('span.kop', { text: t });
  function sentence(kind, a, b){
    const c = answer(kind, a, b);
    return kind === 'dec' ? [num('kw', a), op('は'), num('kb', b), op('と'), num('kc', c)]
      : kind === 'ten' ? [num('kb', b), op('と'), num('kc', c), op('で'), num('kw', a)]
      : [num('ka', a), op(kind === '+' ? '＋' : '−'), num('kb', b), op('＝'), num('kc', c)];
  }
  /** its dots, in the colours and places the ten-frame under the new one has them */
  function dots(k){
    const { a, b } = k.from, d = el('span.kin-dots', { 'aria-hidden': 'true' });
    // changed about, each part keeps the colour it has in the new one
    const two = k.how === 'swap' && k.kind !== '-' ? ['q', 'p'] : ['p', 'q'];
    const all = k.kind === '+' ? a + b : a, one = k.kind === '+' ? a : k.kind === '-' ? a - b : b;
    for (let i = 0; i < 10; i++){
      const cls = i >= all ? '' : '.' + two[i < one ? 0 : 1] + (k.kind === '-' && i >= one ? '.gone' : '');
      d.append(el('i' + cls));
    }
    return d;
  }

  /** Put the earlier sum on the board. Returns what the question needs later:
      `picture()` for a mistake or 👀, `settle(now)` once the answer is in, where `now`
      holds the new question's own nodes { a, b, c }. */
  function show(api, k){
    api.kin(k);
    const { a, b } = k.from, parts = sentence(k.kind, a, b);
    const row = el('div.kin-eq', null, parts);
    const node = el('div.kin.k-' + (k.kind === '+' ? 'add' : k.kind === '-' ? 'sub' : k.kind),
      { role: 'img', 'aria-label': 'さっきは ' + parts.map(p => p.textContent).join(' ') },
      el('span.kin-tab', { text: 'さっき' }), row);
    api.field.append(node);
    let drawn = false;
    const color = () => node.classList.add(k.how === 'swap' && k.kind !== '-' ? 'about' : 'same');
    return {
      node,
      picture(){ if (drawn) return; drawn = true; color(); row.append(dots(k)); },
      settle(now){
        color();
        const mark = (n, d) => {
          if (!n) return;
          n.classList.add('kin-moved');
          n.dataset.kin = d > 0 ? '1 ふえた' : d < 0 ? '1 へった' : 'おなじ';
        };
        if (k.how !== 'swap'){
          if (k.a !== a) mark(now.a, k.a - a);
          if (k.b !== b) mark(now.b, k.b - b);
          mark(now.c, answer(k.kind, k.a, k.b) - answer(k.kind, a, b));
        } else if (k.kind === '+') mark(now.c, 0);
        node.classList.add('settled');
      }
    };
  }

  /** the question's own help, with the earlier sum's dots brought out as well */
  function coach(shown, c){
    if (!shown) return c;
    return Object.assign({}, c, {
      text: 'さっきと ちがう ところは？ ' + c.text,
      say: '違うところは、どこかな。' + c.say,
      tool(){ shown.picture(); c.tool(); }
    });
  }
  /** 「くらべてみよう」 before the first of them in a sitting: the sum above is there for that */
  const spoken = (k, say) => (k && k.first ? '比べてみよう。' : '') + say;

  return { next, show, coach, spoken, lead, near };
})();
