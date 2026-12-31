/* ===========================================================
   89 — しょうがっこうの さんすう: the lessons
   =========================================================== */
'use strict';

/* One entry a lesson, in the order of the textbook's first half-year (東京書籍 小1 前期);
   the pictures and questions are our own. A lesson says what it stands on:
     warm(i)  — じゅんび, the two questions it needs answered first
     easy(i)  — one step below: after a miss in じゅんび, and for 「1だん おりる」
                (asked for up to three times in a run, so there are three or more of each and six in all)
     try()    — met before it is taught, always with something to move
     find()   — the same thing looked at again
     drill(i) — four, the help fading: seen and touched → pictures → covered → numbers
     use()    — the same thing at work in that place of the school
   `below` is the parent page's name for the step below. `known`: the first two laps
   covered it, so 「もう しってるよ！」 is offered. To change what a child is given when
   stuck, this table is the only place to look. */
const SchoolUnits = (() => {
  const K = SchoolKit;
  const some = (lo, hi) => { const n = ri(lo, hi); return [n, ri(1, n - 1)]; };
  const thing = () => pick(K.THINGS);
  /** b things for a children: one or two short, just enough, or one or two over */
  const near = a => a + pick([-2, -1, 0, 1, 2]);
  const split = (lo, hi, view) => { const [n, a] = some(lo, hi); return K.splitQ({ n, a, view }); };
  /** the hole anywhere in the run lo..hi */
  const run = (lo, len, down) => { const c = range(lo, lo + len - 1); if (down) c.reverse(); return K.seqQ(c, ri(1, len - 2)); };
  /** the hole in a short run, no further than 5 */
  const upTo5 = () => { const n = ri(4, 5); return run(ri(1, 6 - n), n); };
  /** the same, or counted down from 5 */
  const near5 = i => i && chance(.4) ? run(1, 5, true) : upTo5();
  /** the next number, after three read in turn: at the end, or with one more beyond it */
  const nextTo = i => chance(.4) ? K.seqQ(range(3 + i, 6 + i), 3) : run4(i ? ri(3, 5) : ri(1, 2));
  const run4 = lo => K.seqQ(range(lo, lo + 4), 3);
  /** eaten down to none; the number in front of 1; none beside some */
  const none = i => chance(i ? .2 : .6) ? K.zeroQ(ri(1, 3)) : i && chance(.4) ? K.seqQ(range(0, ri(3, 4)), 0) : K.bigQ(...shuffle([0, ri(1, 4)]), chance(.5));
  /** blocks laid along a ribbon by hand; or two ribbons, which is longer */
  const laid = i => { const [a, b] = lens(4, 9, 2); return chance(i ? .5 : .35) ? L.longerQ({ rank: pick(['long', 'short']), rows: [{ len: a }, { len: b }] }) : L.unitsQ({ len: ri(3 + i, 6 + i), hand: true }); };
  const line = (n, k, d, all) => K.lineQ({ n, k, d, all });
  /* ---- たしざん and ひきざん (89-schoolsums.js). A pair is [a, b] of a ＋ b or a − b;
     some(lo, hi) is already one to take from: out of lo〜hi, some but not all ---- */
  const S = SchoolSums, P = S.PLUS, M = S.MINUS, THREE = ['less', 'rest', 'diff'];
  const calc = (k, [a, b], view, o) => S.calcQ(Object.assign({ k, a, b, view }, o));
  const equation = (k, [a, b], view, o) => S.equationQ(Object.assign({ k, a, b, view }, o));
  const act = (k, [a, b], o) => S.actQ(Object.assign({ k, a, b }, o));
  /** ちがい: which there are more of has to be looked at, so the smaller comes first as often */
  const rev = () => ({ rev: chance(.5) });
  const which = (k, [a, b], view) => S.whichEqQ({ k, a, b, view, rev: k === 'diff' && chance(.5) });
  /** two that make lo〜hi together, neither of them 0 */
  const parts = (lo, hi) => { const [n, a] = some(lo, hi); return [a, n - a]; };
  /** the same but not a double: with 3 and 3 there is no seeing which number went where */
  const uneven = (lo, hi) => { let p; do p = parts(lo, hi); while (p[0] === p[1]); return p; };
  /** two rows, the second shorter by one to four */
  const apart = (lo, hi) => { const a = ri(lo, hi); return [a, a - ri(1, Math.min(4, a - 2))]; };
  /** the same two can also be added within 10: ＋ stands among the choices */
  const few = () => { const a = ri(5, 8); return [a, ri(2, Math.min(a - 2, 10 - a))]; };
  const lent = () => ({ t: pick(S.THINGS.lent) }), books = { t: S.THINGS.rest[0] };
  /* ---- ながさ and せいり (89-schoolmeasure.js), 10より おおきい かず (89-schooltens.js) ---- */
  const L = SchoolMeasure, D = SchoolTens;
  /** two lengths in lo〜hi, `far` or a little more apart, in either order */
  const lens = (lo, hi, far) => { const a = ri(lo, hi - far); return shuffle([a, Math.min(hi, a + far + ri(0, 1))]); };
  /** what is wide in a room, each told by one word */
  /** from the narrowest to the widest, as they are at home */
  const ROOM = [{ e: '🖼️', n: 'え', s: '絵' }, { e: '🚪', n: 'ドア' }, { e: '📺', n: 'テレビ' }, { e: '🛋️', n: 'ソファー' }, { e: '🛏️', n: 'ベッド' }];
  /** n columns of different heights, so that one is the most and one the least */
  const heights = (n, lo, hi) => shuffle(range(lo, hi)).slice(0, n);
  const kind = (lo, hi, n) => { const k = ri(0, (n || 3) - 1), c = range(1, n || 3).map(() => ri(2, 4)); c[k] = ri(lo, hi); return L.kindQ(c, k); };
  /** one column against a shorter one */
  const more = c => { const [k, j] = shuffle(range(0, c.length - 1)).slice(0, 2).sort((x, y) => c[y] - c[x]); return L.readQ({ c, ask: 'more', k, j }); };
  const two = ask => { const A = heights(3, 1, 6), k = ri(0, 2); let B; do B = heights(3, 1, 6); while (B[k] === A[k]); return L.twoQ({ A, B, ask, k, d: ri(0, 1) }); };
  /** 12〜19: turned round it is another number */
  const teen = () => ri(12, 19), big = () => pick(range(21, 39).filter(n => n % 10 > 1 && n % 11));

  /* ---- とけい (89-schooltime.js), 3つの かず (89-schoolthree.js), みずの かさ (89-schoolpour.js) ---- */
  const T = SchoolTime, R = SchoolThree, W = SchoolPour;
  const ride = (a, p, b, q, c) => ({ a, p, b, q, c });
  const upup = () => ride(ri(2, 4), P, ri(1, 3), P, ri(1, 3));
  const downdown = () => ride(ri(7, 10), M, ri(1, 3), M, ri(1, 3));
  const updown = () => ride(ri(4, 6), P, ri(2, 4), M, ri(1, 3)), downup = () => ride(ri(6, 9), M, ri(2, 4), P, ri(1, 3));
  /** the first two make ten: 8＋2＋3 */
  const viaTen = () => { const a = ri(5, 9); return ride(a, P, 10 - a, P, ri(2, 5)); };
  /** n waters of different heights, no two nearer than `gap` */
  const levels = (n, gap) => { let v; do v = shuffle(range(5, 13)).slice(0, n); while (v.some((x, i) => v.some((y, k) => k < i && Math.abs(x - y) < gap))); return v; };

  const list = [
    /* ---------- 1 きょうしつ「なかまづくりと かず」 ---------- */
    { unit: 0, title: 'たりるかな', say: '足りるかな', known: true, below: '1つずつ くばる',
      warm: i => { const a = i ? 4 : ri(3, 4); return K.giveQ({ a, b: a + pick(i ? [-2, -1, 1, 2] : [0, 1]), mode: 'try' }); },
      easy: i => { const a = ri(2 + i, 3 + i * 2); return K.giveQ({ a, b: a + pick(a > 2 ? [-2, -1, 0, 1, 2] : [-1, 0, 1, 2]), mode: 'try' }); },
      try: () => { const a = 5; return K.giveQ({ a, b: a + pick([-1, 1]), mode: 'try' }); },
      find: () => { const a = ri(3, 5); return K.giveQ({ a, b: a + pick([-2, -1, 1, 2]), mode: 'diff' }); },
      drill: i => { const a = ri(4, 6);
        return K.giveQ(i === 0 ? { a, b: near(a), mode: 'look' } : i === 1 ? { a, b: near(a), mode: 'look', scatter: true }
          : i === 2 ? { a, b: a + pick([-2, -1, 1, 2]), mode: 'diff', scatter: true } : { a: a + 1, b: near(a + 1), mode: 'num' }); },
      use: () => K.enoughQ(ri(5, 8), thing()) },
    { unit: 0, title: '1〜5を かぞえて かく', say: '一から五を、数えて書く', known: true, below: '3つまでを ゆびで さして かぞえる',
      warm: i => K.countQ({ n: ri(2 + i, 4 + i), layout: pick(['fives', 'dice']), max: 6 }),
      easy: i => K.countQ({ n: ri(1 + i, 3 + i * 2), layout: pick(['fives', 'scatter', 'dice', 'ring']), max: 5 }),
      try: () => K.makeQ(ri(3, 5)),
      find: () => K.sameQ(ri(2, 5)),
      drill: i => i === 0 ? K.countQ({ n: ri(2, 5), max: 6 }) : i === 1 ? K.countQ({ n: ri(3, 5), layout: 'scatter', max: 6 }) : i === 2 ? K.sameQ(ri(1, 5)) : K.makeQ(ri(2, 5)),
      use: () => K.writeQ({ n: ri(1, 5), max: 6, text: 'ロッカーの ふだに かずを かこう', say: 'ロッカーの札に、数を書こう。まず、いくつかな？' }) },
    { unit: 0, title: '6〜10を かぞえて かく', say: '六から十を、数えて書く', known: true, below: '5と あといくつ',
      warm: () => { const n = ri(6, 9); return K.splitQ({ n, a: 5, view: 'blocks' }); },
      easy: i => K.countQ({ n: ri(4 + i, 6 + i), layout: pick(['fives', 'scatter', 'ring']) }),
      try: () => K.makeQ(ri(6, 9)),
      find: () => K.sameQ(ri(6, 9)),
      drill: i => i === 0 ? K.countQ({ n: ri(6, 10) }) : i === 1 ? K.countQ({ n: ri(6, 9), layout: 'scatter' }) : i === 2 ? K.sameQ(ri(6, 10)) : K.makeQ(ri(6, 9)),
      use: () => K.writeQ({ n: ri(6, 10), text: 'たなの ふだに かずを かこう', say: '棚の札に、数を書こう。まず、いくつかな？' }) },
    { unit: 0, title: '6・7・8は いくつと いくつ', say: 'ろく、なな、はちは、いくつといくつ', known: true, below: '5は いくつと いくつ',
      warm: i => i ? split(5, 5, 'blocks') : split(3, 4, 'blocks'),
      easy: i => chance(i ? .5 : .35) ? K.countQ({ n: ri(3, 5), layout: pick(['dice', 'ring']), max: 5 }) : split(3 + i, 4 + i, 'blocks'),
      try: () => K.freeQ(ri(6, 7)),
      find: () => split(6, 8, 'blocks'),
      drill: i => split(6, 8, ['blocks', 'frame', 'cover', 'bond'][i]),
      use: () => { const [n, a] = some(6, 8);
        return K.splitQ({ n, a, view: 'cover', text: 'えんぴつが ' + honText(n) + '。あかい はこに ' + honText(a) + '。あおい はこには？',
          say: '鉛筆が、' + honKana(n) + 'あるよ。赤い箱に、' + honKana(a) + '入れたよ。残りは、青い箱。青い箱には、いくつ入っているかな？' }); } },
    { unit: 0, title: '9と 10、10を つくる', say: 'きゅうと、じゅう。じゅうを作る', known: true, below: '6・7・8の わけかた',
      warm: () => split(6, 8, 'cover'),
      easy: i => split(5 + i, 6 + i, 'blocks'),
      try: () => K.freeQ(ri(9, 10)),
      find: () => { const a = ri(3, 8); return K.splitQ({ n: 10, a, view: 'frame', text: a + 'と いくつで 10？', say: num10(a) }); },
      drill: i => i === 0 ? split(9, 9, 'frame') : i === 1 ? split(10, 10, 'cover') : i === 2 ? split(9, 9, 'bond') : split(10, 10, 'bond'),
      use: () => { const a = ri(4, 8); return K.splitQ({ n: 10, a, view: 'cover', text: 'クレヨンは 10ぽん。はこに ' + honText(a) + '。あと いくつ？',
        say: 'クレヨンは、全部で' + honKana(10) + '。箱に、' + honKana(a) + 'あるよ。あと、いくつ探せばいいかな？' }); } },
    { unit: 0, title: 'おおきさ・0・2つとび', say: '大きさと、れいと、二つ飛び', below: '1から 5までの ならび',
      warm: i => i ? run(ri(4, 6), 5) : run(ri(1, 3), 5),
      easy: near5,
      try: () => K.zeroQ(3),
      find: () => K.seqQ(range(0, 4), 0, { text: '1の まえの かずは？', say: '一の前の数は、なにかな？' }),
      drill: i => { const a = ri(0, 9), b = pick(range(0, 10).filter(x => x !== a && Math.abs(x - a) <= 4));
        return i === 0 ? K.bigQ(a, b, chance(.5)) : i === 1 ? run(ri(0, 2), 5, true) : i === 2 ? K.seqQ([2, 4, 6, 8, 10], ri(1, 4)) : K.seqQ(chance(.5) ? [10, 8, 6, 4, 2] : [0, 2, 4, 6, 8], ri(1, 4)); },
      use: () => { const p = ri(2, 5); return K.countQ({ n: p * 2, layout: 'pairs', thing: { e: '👟', n: 'くつ' }, text: 'くつは 2つずつ。ぜんぶで いくつ？', say: '靴が、二つずつ並んでいるよ。二つ飛びで数えると、全部で、いくつかな？' }); } },
    { unit: 0, title: '1ふえると 1へる', say: '一つ増えると、一つ減る', below: '6・7・8の わけかた',
      warm: i => split(i ? 10 : 6, i ? 10 : 7, 'cover'),
      easy: i => split(5 + i, 6 + i, 'blocks'),
      try: () => { const n = ri(6, 7); return K.hatchQ(n, ri(2, n - 2)); },
      find: () => K.changeQ(ri(6, 8), ri(2, 4)),
      drill: i => { const n = i ? 10 : ri(6, 8);
        return i === 0 ? K.eggQ(n, ri(2, n - 1)) : i === 1 ? K.tableQ(ri(6, 8), ri(1, 2), ri(1, 3)) : i === 2 ? K.tableQ(n, ri(2, 6), ri(1, 3)) : K.eggQ(n, ri(3, 9), true); },
      use: () => K.seatsQ(10, ri(4, 8)) },
    /* ---------- 2 げたばこ「なんばんめ」 ---------- */
    { unit: 1, title: 'まえから 3にん・3にんめ', say: '前から三人と、三人目', known: true, below: '2ばんめまでの じゅんばん',
      warm: i => i ? line(ri(4, 6), 1, pick(['まえ', 'うしろ'])) : run(ri(1, 5), 5),
      easy: i => i && chance(.3) ? line(ri(3, 5), 1, 'うしろ') : line(ri(3, 5 + i), ri(1, 2), 'まえ'),
      try: () => line(6, 3, 'まえ', true),
      find: () => K.saysQ(6, ri(2, 4), chance(.5)),
      drill: i => { const n = ri(6, 7), k = ri(3, n - 2);
        return i === 0 ? line(n, k, 'まえ', true) : i === 1 ? line(n, k, 'まえ') : i === 2 ? line(n, k, 'うしろ', chance(.5)) : line(n, k, pick(['ひだり', 'みぎ']), chance(.5)); },
      use: () => K.lineQ({ n: 7, k: ri(3, 5), d: pick(['ひだり', 'みぎ']), box: true }) },
    { unit: 1, title: 'おなじ ばしょを 2とおりで いう', say: '同じ場所を、二通りで言う', below: 'ひだり・みぎから なんばんめ',
      warm: i => K.shelfQ({ R: 2, C: 2 + i, r: ri(1, 2), c: 1, v: pick(['うえ', 'した']), h: pick(['ひだり', 'みぎ']) }),
      easy: i => line(ri(3 + i, 5), ri(2, 2 + i), pick(['ひだり', 'みぎ'])),
      try: () => K.otherQ(5, pick([2, 4]), 'まえ'),
      find: () => K.bothQ(6, pick([2, 3, 4, 5])),
      drill: i => { const n = 6 + (i & 1), k = pick(range(2, n - 1).filter(x => x * 2 !== n + 1));
        return i === 0 ? K.otherQ(n, k, 'まえ') : i === 1 ? K.otherQ(n, k, pick(['ひだり', 'みぎ', 'うしろ']))
          : K.shelfQ({ R: 3, C: i === 2 ? 4 : 5, r: ri(1, 3), c: ri(2, 4), v: i === 2 ? 'うえ' : 'した', h: i === 2 ? 'ひだり' : pick(['ひだり', 'みぎ']) }); },
      use: () => K.myBoxQ(3, 5) },
    /* ---------- 3 きゅうしょくしつ「あわせて いくつ ふえると いくつ」 ---------- */
    { unit: 2, title: 'あわせる → しきに する', say: '合わせて、式にする', known: true, below: '5までの かずの わけかた',
      warm: i => split(5 + i, 6 + i, 'cover'),
      easy: i => split(3 + i, 4 + i, 'blocks'),
      try: () => act('join', parts(4, 5)),
      find: () => equation('join', uneven(4, 6), 'pic'),
      drill: i => i === 0 ? equation('join', uneven(5, 7), 'pic') : i === 1 ? calc('join', parts(5, 7), 'pic') : i === 2 ? calc('join', parts(5, 8), 'cover') : calc('join', parts(5, 8), 'eq'),
      use: () => equation('join', uneven(5, 8), 'words') },
    { unit: 2, title: 'ふえる → しきに する', say: '増えると、いくつ。式にする', known: true, below: 'つぎの かず',
      warm: i => nextTo(i),
      easy: near5,
      try: () => act('more', [ri(3, 5), 2]),
      find: () => equation('more', [ri(4, 6), ri(1, 3)], 'pic'),
      drill: i => { const p = [ri(4, 6), ri(1, 3)]; return i === 0 ? equation('more', p, 'pic') : calc('more', p, ['', 'pic', 'cover', 'eq'][i]); },
      use: () => equation('more', [ri(4, 7), ri(1, 3)], 'words') },
    { unit: 2, title: '10までの たしざん', say: '答えが、十までのたし算', known: true, below: '5と いくつ',
      warm: i => { const n = ri(6, 9); return i ? split(10, 10, 'frame') : K.splitQ({ n, a: 5, view: 'frame' }); },
      easy: i => split(5 + i, 6 + i, 'blocks'),
      try: () => act('more', [5, ri(3, 4)]),
      find: () => { const a = ri(4, 8); return calc('join', [a, 10 - a], 'blocks'); },
      drill: i => i === 0 ? calc('join', parts(7, 10), 'blocks') : i === 1 ? calc('more', [ri(5, 7), ri(2, 3)], 'cover') : i === 2 ? calc('join', parts(6, 9), 'eq') : calc('join', parts(8, 10), 'eq'),
      use: () => equation('more', uneven(8, 10), 'words') },
    { unit: 2, title: 'たしざんカードの きまり', say: 'たし算カードの、決まり', below: '5までの たしざん',
      warm: () => S.sameAnsQ(P, ...parts(4, 6)),
      easy: i => calc('join', parts(3 + i, 4 + i), 'blocks'),
      try: () => S.gatherQ(P, ri(5, 6)),
      find: () => { const v = ri(6, 8); return S.ruleQ(P, v, ri(1, v - 4)); },
      drill: i => { const v = i ? ri(7, 10) : ri(6, 7);
        return i === 0 ? S.columnQ(P, v, ri(1, v - 4), 3) : i === 1 ? S.growQ(P, ri(2, 5), ri(1, 2)) : i === 2 ? S.sameAnsQ(P, ...parts(6, 9)) : S.columnQ(P, v, ri(1, v - 4), ri(1, 2)); },
      use: () => S.gatherQ(P, ri(8, 10)) },
    { unit: 2, title: '0の たしざん', say: 'れいの、たし算', known: true, below: '0は ひとつも ない',
      warm: i => chance(.35) ? K.bigQ(...shuffle([0, ri(5, 7)]), chance(.5)) : i ? K.seqQ(range(0, ri(3, 4)), 0) : K.zeroQ(ri(2, 3)),
      easy: none,
      try: () => act('join', [ri(3, 5), 0]),
      find: () => equation('join', [ri(2, 6), 0], 'pic'),
      drill: i => { const n = ri(3, 9), m = ri(3, 6); return i === 0 ? calc('join', [m, 0], 'pic') : i === 1 ? calc('join', [0, m], 'pic') : calc('join', i === 2 ? [n, 0] : [0, n], 'eq'); },
      use: () => { const n = ri(4, 9); return equation('join', chance(.5) ? [0, n] : [n, 0], 'words'); } },
    { unit: 2, title: 'たしざんの おはなし', say: 'たし算の、お話', below: 'えを みて たしざん',
      warm: i => which(i ? 'more' : 'join', uneven(4, 6), 'pic'),
      easy: i => calc(i ? 'more' : 'join', parts(3 + i, 5), 'pic'),
      try: () => S.makerQ(['more']),
      find: () => S.whichPicQ(P, ...uneven(5, 7)),
      drill: i => { const p = uneven(5, 8); return i === 0 ? S.whichPicQ(P, ...p) : i === 1 ? which('more', p, 'pic') : i === 2 ? which(pick(['join', 'more']), p, 'words') : S.whichStoryQ(P, ...p); },
      use: () => S.makerQ(['join', 'more']) },
    /* ---------- 4 としょしつ「のこりは いくつ ちがいは いくつ」 ---------- */
    { unit: 3, title: 'へる → しきに する', say: '減ると、いくつ。式にする', known: true, below: '5までの かずの わけかた',
      warm: i => split(5 + i, 6 + i, 'cover'),
      easy: i => split(3 + i, 4 + i, 'blocks'),
      try: () => act('less', [ri(4, 6), 2]),
      find: () => equation('less', some(5, 7), 'pic'),
      drill: i => i === 0 ? equation('less', some(5, 8), 'pic', lent()) : i === 1 ? calc('less', some(5, 8), 'pic') : i === 2 ? calc('less', some(5, 8), 'cover', lent()) : calc('less', some(5, 8), 'eq'),
      use: () => equation('less', some(6, 9), 'words', lent()) },
    { unit: 3, title: 'のこりの なかま', say: '残りの仲間は、いくつ', below: 'かくれた かずを あてる',
      warm: i => split(6 + i, 7 + i, 'cover'),
      easy: i => split(5 + i, 6 + i, 'blocks'),
      try: () => act('rest', [7, ri(2, 4)], books),
      find: () => equation('rest', some(6, 7), 'cover'),
      drill: i => i === 0 ? equation('rest', some(6, 8), 'cover') : i === 1 ? calc('rest', some(6, 8), 'pic') : i === 2 ? calc('rest', some(6, 9), 'cover') : calc('rest', some(6, 9), 'words'),
      use: () => equation('rest', some(7, 10), 'words', books) },
    { unit: 3, title: '10までの ひきざん', say: '十までのひき算', known: true, below: '10より ちいさい かずの わけかた',
      warm: i => i ? split(10, 10, 'cover') : split(9, 9, 'frame'),
      easy: i => split(6 + i, 7 + i, 'blocks'),
      try: () => act('less', [10, ri(2, 4)]),
      find: () => calc('less', [10, ri(3, 7)], 'blocks'),
      drill: i => i === 0 ? calc('less', some(7, 9), 'blocks') : i === 1 ? calc('less', some(8, 10), 'cover') : i === 2 ? calc('less', some(6, 9), 'eq') : calc('less', [10, ri(2, 8)], 'eq'),
      use: () => equation('less', some(8, 10), 'words') },
    { unit: 3, title: 'ひきざんカードの きまり', say: 'ひき算カードの、決まり', below: '5までの ひきざん',
      warm: i => { const v = ri(6, 8); return i ? calc('less', some(5, 7), 'eq') : S.columnQ(P, v, ri(1, v - 4), 3); },
      easy: i => calc('less', some(4 + i, 5 + i), 'blocks'),
      try: () => S.gatherQ(M, ri(2, 3)),
      find: () => S.ruleQ(M, ri(2, 5), 1),
      drill: i => i === 0 ? S.columnQ(M, ri(2, 5), ri(1, 2), ri(2, 3)) : i === 1 ? S.growQ(M, ri(7, 9), ri(1, 3)) : i === 2 ? S.sameAnsQ(M, ...some(5, 9)) : S.columnQ(M, ri(2, 5), ri(1, 2), ri(1, 2)),
      use: () => S.gatherQ(M, ri(4, 6)) },
    { unit: 3, title: '0の ひきざん', say: 'れいの、ひき算', below: '0は ひとつも ない',
      warm: i => { const n = ri(3, 7); return i ? calc('join', [0, n], 'eq') : calc('join', [n, 0], 'pic'); },
      easy: none,
      try: () => { const n = ri(3, 4); return act('less', [n, n]); },
      find: () => equation('less', [ri(3, 6), 0], 'pic'),
      drill: i => { const n = ri(3, 6), m = ri(4, 9); return i === 0 ? calc('less', [n, n], 'pic') : i === 1 ? calc('less', [n, 0], 'pic') : calc('less', i === 2 ? [m, m] : [m, 0], 'eq'); },
      use: () => { const n = ri(4, 9); return equation('less', [n, chance(.5) ? n : 0], 'words'); } },
    { unit: 3, title: 'ちがい → しきに する', say: '違いは、いくつ。式にする', below: '1つずつ くばって あまりを みる',
      warm: i => { const a = 3 + i; return K.giveQ({ a, b: a + ri(1, 2), mode: 'diff' }); },
      easy: i => { const a = ri(2 + i, 4 + i); return K.giveQ({ a, b: a + ri(1, 2), mode: 'try' }); },
      try: () => act('diff', apart(5, 6)),
      find: () => equation('diff', apart(5, 7), 'pic'),
      drill: i => i === 0 ? equation('diff', apart(6, 8), 'pic', rev()) : i === 1 ? calc('diff', apart(6, 8), 'pic', rev()) : i === 2 ? calc('diff', apart(6, 9), 'cover', rev()) : calc('diff', apart(6, 9), 'words', rev()),
      use: () => equation('diff', apart(7, 10), 'words', { rev: true }) },
    { unit: 3, title: 'どの おはなし？', say: 'どのお話かな', below: 'えを みて ひきざん',
      warm: i => i ? calc('diff', apart(5, 7), 'pic', rev()) : calc('less', some(5, 7), 'pic'),
      easy: i => calc('less', some(4 + i, 5 + i), i ? 'pic' : 'blocks'),
      try: () => act(pick(['rest', 'diff']), apart(6, 7)),
      find: () => S.whichKindQ(pick(THREE), ...apart(5, 7), 'pic'),
      drill: i => { const k = pick(THREE), a = ri(6, 9), p = [a, ri(2, a - 2)];
        return i === 0 ? S.whichKindQ(k, ...p, 'name') : i === 1 ? which(k, few(), 'words') : i === 2 ? equation(k, p, 'words', k === 'diff' ? rev() : null) : chance(.3) ? calc('join', parts(6, 9), 'words') : calc(k, p, 'words', k === 'diff' ? rev() : null); },
      use: () => S.makerQ(['less', 'diff']) },
    /* ---------- 5 ずこうしつ「どちらが ながい」 ---------- */
    { unit: 4, title: 'はしを そろえる', say: '端をそろえて、比べる', known: true, below: 'ながい・みじかい',
      warm: i => { const [a, b] = lens(5, 9, 2 + (i ? 0 : 1)); return L.longerQ({ rank: i ? 'short' : 'long', rows: [{ len: a }, { len: b }] }); },
      easy: i => { const [a, b] = lens(3, 10, 4); return L.longerQ({ rank: i ? 'short' : 'long', rows: [{ len: a }, { len: b }] }); },
      try: () => { const [a, b] = lens(5, 8, 1); return L.longerQ({ rank: 'long', hand: true, rows: [{ len: a, off: 1 + (a < b) * 2 }, { len: b, off: 2 + (b < a) * 2 }] }); },
      find: () => L.wayQ('compare'),
      drill: i => { const [a, b] = lens(5, 8, 1), c = pick(range(4, 9).filter(x => x !== a && x !== b)), flat = chance(.3);   // the bent one is not always the longer
        return i === 0 ? L.longerQ({ rank: 'long', rows: [{ len: a, off: a < b ? 3 : 0 }, { len: b, off: b < a ? 3 : 0 }] })
          : i === 1 ? L.longerQ({ rank: 'long', rows: shuffle([{ len: Math.max(a, b), bent: !flat }, { len: Math.min(a, b), bent: flat }]) })
          : i === 2 ? L.longerQ({ rank: 'short', rows: [a, b, c].map(len => ({ len, off: ri(0, 3) })) }) : L.longerQ({ rank: 'long', rows: [{ len: a, off: ri(0, 3) }, { len: b, off: ri(0, 3) }, { len: c, bent: c > 5 }] }); },
      use: () => { const [a, b] = lens(6, 9, 1); return L.longerQ({ rank: 'long', stuff: 'なわとび', lead: ['ながい なわとびを つかいたいな。', '長い縄跳びを、使いたいな。'], rows: [{ len: a, bent: true }, { len: b, bent: true }, { len: 5, off: 3 }] }); } },
    { unit: 4, title: 'テープに うつして くらべる', say: 'テープに写して、比べる', known: true, below: 'はしを そろえる',
      warm: i => { const [a, b] = lens(5, 9, 1); return L.longerQ({ rank: i ? 'short' : 'long', rows: [{ len: a, off: 2 * (a < b) }, { len: b, off: 2 * (b < a) }] }); },
      easy: i => { const [a, b] = lens(4, 9, 2); return L.longerQ({ rank: i ? 'short' : 'long', rows: [{ len: a }, { len: b }] }); },
      try: () => { const [h, w] = lens(5, 8, 1); return L.sidesQ({ h, w, hand: true }); },
      find: () => { const [h, w] = lens(5, 8, 1); return L.sidesQ({ h, w }); },
      drill: i => { const rows = shuffle(range(3, 9)).slice(0, 3 + (i > 1)), wider = rows.slice().sort((a, b) => a - b),
          out = chance(.5) ? ROOM[i === 2 ? 0 : 4] : null,   // or the picture is always the narrowest, the bed the widest
          own = shuffle(ROOM.filter(x => x !== out)).slice(0, rows.length).sort((a, b) => ROOM.indexOf(a) - ROOM.indexOf(b)), things = rows.map(len => own[wider.indexOf(len)]);
        if (i === 0){ const [h, w] = lens(4, 8, 1); return L.sidesQ(chance(.25) ? { h, w: h } : { h, w }); }
        return L.longerQ({ rank: ['', 'long', 'short', 'second'][i], things, rows: rows.map(len => ({ len, off: i === 1 ? 0 : ri(0, 2) })), lead: ['はばを テープに うつしたよ。', '幅を、テープに写したよ。'] }); },
      use: () => { const [a, b] = lens(6, 9, 1); return L.passQ(a, b, ri(1, 2)); } },
    { unit: 4, title: 'ますの いくつぶん', say: 'マスの、いくつぶん', below: 'すきまなく ならべて かぞえる',
      warm: i => i ? L.unitsQ({ len: ri(4, 6), off: 0 }) : calc('diff', apart(5, 6), 'pic', rev()),
      easy: laid,
      try: () => L.unitsQ({ len: ri(5, 7), hand: true }),
      find: () => L.wayQ('units'),
      drill: i => { const [a, b] = lens(3, 8, 2); return i === 0 ? L.unitsQ({ len: ri(5, 9), off: 0 }) : i === 1 ? L.unitsQ({ len: ri(4, 8), off: ri(1, 3) })
        : i === 2 ? L.gapQ({ a, b }) : L.gapQ({ a, b, words: true }); },
      use: () => { const [a, b] = lens(4, 8, 2); return L.gapQ({ a, b, offs: a > b ? [0, 2] : [2, 0], first: true }); } },
    /* ---------- 6 しいくごや「わかりやすく せいりしよう」 ---------- */
    { unit: 5, title: 'えグラフを つくる', say: '絵グラフを作る', below: 'なかまを みつけて かぞえる',
      warm: i => { if (!i) return kind(3, 5); const [a, b] = lens(5, 8, 1); return L.longerQ({ rank: 'long', rows: [{ len: a, off: 2 * (a < b) }, { len: b, off: 2 * (b < a) }] }); },
      easy: i => kind(1 + i, 3 + i, 2),
      try: () => L.stackQ(heights(3, 2, 4)),
      find: () => L.wayQ('graph'),
      drill: i => { const c = heights(3 + (i > 0), 1, 6); return i === 0 ? L.readQ({ c, ask: 'most' }) : i === 1 ? L.readQ({ c, ask: 'least' }) : i === 2 ? L.readQ({ c, ask: 'count', k: ri(0, 3) }) : L.buildQ(heights(3, 1, 4)); },
      use: () => L.buildQ(heights(3, 2, 5), ['しいくごやの かべに はるよ。', '飼育小屋の壁に、貼るよ。']) },
    { unit: 5, title: '2つの グラフを くらべる', say: '二つのグラフを、比べる', below: '1つの グラフを よむ',
      warm: i => { const c = heights(3, 2, 6); return i ? more(c) : L.readQ({ c, ask: 'most' }); },
      easy: i => L.readQ({ c: heights(3, 1, 4), ask: i ? 'count' : 'most', k: i ? ri(0, 2) : null }),
      try: () => two('when'),
      find: () => L.viewQ(shuffle([[2, 1], [1, 3], [2, 2]]), chance(.6), ri(0, 1)),
      drill: i => i === 0 ? more(heights(4, 2, 6)) : i === 1 ? two('most') : i === 2 ? two('when') : two('gap'),
      use: () => { const c = heights(3, 2, 6); c.splice(ri(0, 3), 0, pick(c)); return L.readQ({ c, ask: 'same', k: c.findIndex((n, i) => c.indexOf(n) !== c.lastIndexOf(n)) }); } },
    /* ---------- 7 こうてい「10より おおきい かず」 ---------- */
    { unit: 6, title: '10と いくつ', say: '十と、いくつ', known: true, below: '10を つくる',
      warm: i => split(10, 10, i ? 'cover' : 'frame'),
      easy: i => split(8 + i, 9 + i, 'blocks'),
      try: () => D.bundleQ({ n: ri(12, 16), by: 1 }),
      find: () => D.numeralQ(teen()),
      drill: i => i === 0 ? D.tensQ({ n: ri(12, 19), view: 'loose' }) : i === 1 ? D.tensQ({ n: ri(11, 20), view: 'words' }) : i === 2 ? D.partQ(ri(11, 19)) : D.readsQ(teen()),
      use: () => { const n = ri(11, 19); return D.placeQ({ n, show: true, text: 'ゼッケンに ブロックの かずを かこう', say: 'ゼッケンに、ブロックの数を書こう。数字のカードで、作ってね。' }); } },
    { unit: 6, title: '2ずつ・5ずつ・10ずつ', say: '二つずつ、五つずつ、十ずつ', below: '10までの 2つとび',
      warm: i => i ? K.seqQ([2, 4, 6, 8, 10], ri(1, 4)) : D.tensQ({ n: ri(12, 18), view: 'sticks' }),
      easy: i => chance(i ? .6 : .4) ? K.seqQ(i ? [0, 2, 4, 6, 8] : [2, 4, 6, 8, 10], ri(1, 4)) : K.countQ({ n: 2 * ri(2, 5), layout: 'pairs' }),
      try: () => D.bundleQ({ n: 2 * ri(6, 8), by: 2 }),
      find: () => D.groupQ({ n: 5 * ri(3, 4), by: 5 }),
      drill: i => i === 0 ? D.groupQ({ n: 2 * ri(6, 10), by: 2 }) : i === 1 ? D.groupQ({ n: 10 * ri(2, 4), by: 10 }) : i === 2 ? (chance(.5) ? D.rowQ([10, 12, 14, 16, 18], ri(1, 4)) : D.rowQ([5, 10, 15, 20, 25], ri(1, 4))) : D.rowQ(pick([[20, 18, 16, 14, 12], [25, 20, 15, 10, 5], [10, 20, 30, 40]]), ri(1, 3)),
      use: () => D.groupQ({ n: 5 * ri(2, 5) + ri(1, 4), by: 5, thing: { e: '🎾', n: 'ボール' } }) },
    { unit: 6, title: 'かずの せん', say: '数の線', below: '20までの ならび',
      warm: i => { const a = ri(10, 14), c = range(a, a + 4); return D.rowQ(i ? c.reverse() : c, ri(1, 3)); },
      easy: i => run(4 + i, 5),
      try: () => D.frogQ(ri(6, 9)),
      find: () => D.whereQ(ri(6, 9)),
      drill: i => { const a = ri(11, 19), b = pick(range(11, 20).filter(x => x !== a && Math.abs(x - a) <= 4)); return i === 0 ? D.whereQ(pick([11, 12, 13, 14, 16, 17, 18, 19])) : i === 1 ? D.frogQ(ri(12, 18)) : i === 2 ? D.biggerQ(a, b, chance(.5)) : D.hopQ(ri(12, 15), ri(2, 4)); },
      use: () => D.hopQ(ri(15, 19), -ri(2, 4), true) },
    { unit: 6, title: '10＋5、15−5', say: 'じゅう、たす、ご。じゅうご、ひく、ご', below: '10と いくつ',
      warm: i => i ? D.partQ(ri(12, 19)) : D.tensQ({ n: ri(12, 19), view: 'words' }),
      easy: i => D.tensQ({ n: ri(11 + i * 3, 13 + i * 3), view: 'sticks' }),
      try: () => D.sumQ({ a: 10, op: P, b: ri(3, 6), view: 'act' }),
      find: () => { const b = ri(3, 6); return D.sumQ({ a: 10 + b, op: M, b, view: 'act' }); },
      drill: i => { const b = ri(2, 9); return D.sumQ(i % 2 ? { a: 10 + b, op: M, b, view: i === 1 ? 'blocks' : 'eq' } : { a: 10, op: P, b, view: i ? 'eq' : 'blocks' }); },
      use: () => { const b = ri(2, 8); return D.sumQ(chance(.5) ? { a: 10, op: P, b, view: 'story' } : { a: 10 + b, op: M, b, view: 'story' }); } },
    { unit: 6, title: '12＋3、15−3', say: 'じゅうに、たす、さん。じゅうご、ひく、さん', known: true, below: '10までの たしざん・ひきざん',
      warm: i => i ? calc('less', some(5, 8), 'eq') : calc('join', parts(5, 8), 'eq'),
      easy: i => i ? calc('less', some(4, 6), 'blocks') : calc('join', parts(4, 6), 'blocks'),
      try: () => { const [a, b] = some(5, 7); return D.sumQ({ a: 10 + a, op: M, b, view: 'act' }); },
      find: () => { const [a, b] = parts(4, 8); return D.sumQ({ a: 10 + a, op: P, b, view: 'pair' }); },
      drill: i => { const p = parts(4, 9), m = some(4, 9); return i === 0 ? D.sumQ({ a: 10 + p[0], op: P, b: p[1], view: 'blocks' }) : i === 1 ? D.sumQ({ a: 10 + m[0], op: M, b: m[1], view: 'blocks' }) : i === 2 ? D.sumQ({ a: 10 + p[0], op: P, b: p[1], view: 'eq' }) : D.sumQ({ a: 10 + m[0], op: M, b: m[1], view: 'eq' }); },
      use: () => { const p = parts(4, 9), m = some(4, 9); return D.sumQ(chance(.5) ? { a: 10 + p[0], op: P, b: p[1], view: 'story' } : { a: 10 + m[0], op: M, b: m[1], view: 'story' }); } },
    { unit: 6, title: '20より おおきい かず', say: 'にじゅうより、大きい数', below: '10と いくつ',
      warm: i => i ? D.partQ(ri(12, 19)) : D.tensQ({ n: ri(12, 19), view: 'words' }),
      easy: i => D.tensQ({ n: ri(12 + i * 3, 14 + i * 3), view: 'sticks' }),
      try: () => D.bundleQ({ n: ri(21, 26), by: 5 }),
      find: () => D.numeralQ(big()),
      drill: i => i === 0 ? D.tensQ({ n: ri(21, 39), view: 'sticks' }) : i === 1 ? D.readsQ(big()) : i === 2 ? D.chartQ(21, pick(range(1, 18))) : D.placeQ({ n: ri(21, 40) }),
      use: () => D.classQ(ri(22, 39)) },
    /* ---------- 8 とけいだい「なんじ なんじはん」 ---------- */
    { unit: 7, title: 'がっこうの 1にちと とけい', say: '学校の、いちにちと、時計', known: true, below: 'みじかい はりを よむ',
      warm: i => i ? T.readQ(ri(1, 12), false) : T.shortQ(ri(1, 12)),
      easy: i => T.shortQ(ri(1 + i * 6, 6 + i * 6)),
      try: () => T.setQ(ri(1, 12), false),
      find: () => T.setQ(ri(1, 12), true),
      drill: i => i === 0 ? T.readQ(ri(1, 12), chance(.5)) : i === 1 ? T.readQ(ri(1, 12), true) : i === 2 ? T.whichQ(ri(1, 12), true) : T.dayQ(chance(.5)),
      use: () => T.setQ(...pick([[8, false, ['がっこうに つく じかんだよ。', '学校に着く、時間だよ。']], [12, true, ['きゅうしょくの じかんだよ。', '給食の時間だよ。']], [2, true, ['いえに かえる じかんだよ。', '家に帰る、時間だよ。']], [10, true, ['そとで あそぶ じかんだよ。', '外で遊ぶ、時間だよ。']]])) },
    /* ---------- 9 えんそくバス「3つの かずの けいさん」 ---------- */
    { unit: 8, title: 'のって、また のって', say: '乗って、また乗って', below: '2つの かずの たしざん',
      warm: i => calc('join', parts(5, 9), i ? 'eq' : 'pic'),
      easy: i => calc('join', parts(3 + i, 4 + i), 'blocks'),
      try: () => R.rideQ(upup()),
      find: () => R.linkQ(upup()),
      drill: i => i === 2 ? R.tellQ(upup()) : R.threeQ(Object.assign(upup(), { view: ['pic', 'cover', '', 'eq'][i] })),
      use: () => R.ownQ() },
    { unit: 8, title: 'おりて、また おりて', say: '降りて、また降りて', below: '2つの かずの ひきざん',
      warm: i => calc('less', some(5, 9), i ? 'eq' : 'pic'),
      easy: i => calc('less', some(3 + i, 5 + i), 'blocks'),
      try: () => R.rideQ(downdown()),
      find: () => R.linkQ(downdown()),
      drill: i => i === 2 ? R.tellQ(downdown()) : R.threeQ(Object.assign(downdown(), { view: ['pic', 'cover', '', 'eq'][i] })),
      use: () => R.threeQ(Object.assign(downdown(), { view: 'story', tale: 'food' })) },
    { unit: 8, title: 'のって、おりて・10を つくって', say: '乗って、降りて。十をつくって', below: '10の おともだちと、2つの かずの けいさん',
      warm: i => i ? split(10, 10, 'cover') : R.threeQ(Object.assign(upup(), { view: 'pic' })),
      easy: i => i ? split(10, 10, 'blocks') : calc('join', parts(4, 6), 'blocks'),
      try: () => R.rideQ(updown()),
      find: () => R.linkQ(viaTen()),
      drill: i => i === 0 ? R.threeQ(Object.assign(updown(), { view: 'pic' })) : i === 1 ? R.threeQ(Object.assign(viaTen(), { view: 'pic' })) : i === 2 ? R.tellQ(chance(.5) ? updown() : downup()) : R.threeQ(Object.assign(chance(.5) ? viaTen() : updown(), { view: 'eq' })),
      use: () => R.threeQ(Object.assign(chance(.5) ? downup() : updown(), { view: 'story', tale: 'food' })) },
    /* ---------- 10 みずのみば「どちらが おおい」 ---------- */
    { unit: 9, title: 'いれものが かわっても おなじ', say: '入れ物が変わっても、同じ', below: 'おなじ いれものの みずの たかさ',
      warm: i => i ? W.levelQ(levels(3, 2), true) : W.levelQ(levels(2, 3)),
      easy: i => W.levelQ(levels(2, 6), !!i),
      try: () => W.keepQ({ what: 'same', thin: true, hand: true }),
      find: () => W.keepQ({ what: 'same', thin: false }),
      drill: i => i === 0 ? W.keepQ({ what: pick(['more', 'less']), thin: chance(.5) }) : i === 1 ? W.wideQ(shuffle([10, 20])) : i === 2 ? W.keepQ({ what: pick(['same', 'more', 'less']), thin: chance(.5) }) : W.wideQ(shuffle([8, 14, 22]), chance(.5)),
      use: () => W.wideQ(shuffle(pick([[9, 18], [12, 22], [10, 16]])), false, ['のどが からからだよ。', '喉が、からからだよ。']) },
    { unit: 9, title: 'おなじ いれものに うつして くらべる', say: '同じ入れ物に移して、比べる', below: 'おなじ いれものの みずの たかさ',
      warm: i => { if (i) return W.levelQ(levels(2, 2)); const [a, b] = lens(5, 8, 1); return L.longerQ({ rank: 'long', rows: [{ len: a, off: 2 * (a < b) }, { len: b, off: 2 * (b < a) }] }); },
      easy: i => W.levelQ(levels(2, 5), !!i),
      try: () => W.pourQ({ levels: levels(2, 3), hand: true }),
      find: () => W.wayQ('pour'),
      drill: i => i === 1 ? W.directQ({ over: chance(.5), from: ri(0, 1) }) : i === 3 ? W.directQ({ over: chance(.5), from: ri(0, 1), words: true }) : W.pourQ({ levels: levels(i ? 3 : 2, 2) }),
      use: () => W.pourQ({ levels: levels(3, 2), hand: true }) },
    { unit: 9, title: 'コップ なんばいぶん', say: 'コップ、なんばいぶん', known: true, below: 'ますの いくつぶん',
      warm: i => i ? calc('diff', apart(5, 6), 'pic', rev()) : L.unitsQ({ len: ri(4, 6), off: 0 }),
      easy: laid,
      try: () => W.cupsQ({ n: ri(4, 7), hand: true }),
      find: () => W.wayQ('cups'),
      drill: i => { const [a, b] = lens(3, 9, 1); return i === 0 ? W.cupsQ({ n: ri(5, 10) }) : W.twoCupsQ({ a, b, ask: i === 1 ? 'more' : 'gap', words: i === 3 }); },
      use: () => { const [a, b] = lens(4, 9, 2); return W.twoCupsQ({ a, b, ask: chance(.5) ? 'more' : 'gap', words: true, lead: ['えんそくの すいとうだよ。', '遠足の、水筒だよ。'] }); } }
  ];
  function num10(a){ return numKana(a) + 'と、いくつで、十になるかな？'; }
  const lessons = list.map((l, id) => Object.assign({ id }, l));
  return { lessons };
})();
