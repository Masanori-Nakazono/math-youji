/* ===========================================================
   89 — しょうがっこうの さんすう: the lessons
   =========================================================== */
'use strict';

/* One entry a lesson, in the order of the textbook's first half-year (東京書籍 小1 前期);
   the pictures and questions are our own. A lesson says what it stands on:
     warm(i)  — じゅんび, the two questions it needs answered first
     easy(i)  — one step below: after a miss in じゅんび, and for 「1だん おりる」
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
  const line = (n, k, d, all) => K.lineQ({ n, k, d, all });

  const list = [
    /* ---------- 1 きょうしつ「なかまづくりと かず」 ---------- */
    { unit: 0, title: 'たりるかな', say: '足りるかな', known: true, below: '1つずつ くばる',
      warm: i => { const a = 3 + i; return K.giveQ({ a, b: a + pick(i ? [-1, 1] : [0, 1]), mode: 'try' }); },
      easy: i => K.giveQ({ a: 2 + i, b: 2 + i + pick([0, 1]), mode: 'try' }),
      try: () => { const a = 5; return K.giveQ({ a, b: a + pick([-1, 1]), mode: 'try' }); },
      find: () => { const a = ri(3, 5); return K.giveQ({ a, b: a + pick([-2, -1, 1, 2]), mode: 'diff' }); },
      drill: i => { const a = ri(4, 6);
        return K.giveQ(i === 0 ? { a, b: near(a), mode: 'look' } : i === 1 ? { a, b: near(a), mode: 'look', scatter: true }
          : i === 2 ? { a, b: a + pick([-2, -1, 1, 2]), mode: 'diff', scatter: true } : { a: a + 1, b: near(a + 1), mode: 'num' }); },
      use: () => K.enoughQ(ri(5, 8), thing()) },
    { unit: 0, title: '1〜5を かぞえて かく', say: '一から五を、数えて書く', known: true, below: '3つまでを ゆびで さして かぞえる',
      warm: i => K.countQ({ n: ri(2 + i, 4 + i), max: 6 }),
      easy: i => K.countQ({ n: ri(1 + i, 2 + i), max: 5 }),
      try: () => K.makeQ(ri(3, 5)),
      find: () => K.sameQ(ri(2, 5)),
      drill: i => i === 0 ? K.countQ({ n: ri(2, 5), max: 6 }) : i === 1 ? K.countQ({ n: ri(3, 5), layout: 'scatter', max: 6 }) : i === 2 ? K.sameQ(ri(1, 5)) : K.makeQ(ri(2, 5)),
      use: () => K.writeQ({ n: ri(1, 5), max: 6, text: 'ロッカーの ふだに かずを かこう', say: 'ロッカーの札に、数を書こう。まず、いくつかな？' }) },
    { unit: 0, title: '6〜10を かぞえて かく', say: '六から十を、数えて書く', known: true, below: '5と あといくつ',
      warm: () => { const n = ri(6, 9); return K.splitQ({ n, a: 5, view: 'blocks' }); },
      easy: i => K.countQ({ n: ri(4 + i, 6 + i) }),
      try: () => K.makeQ(ri(6, 9)),
      find: () => K.sameQ(ri(6, 9)),
      drill: i => i === 0 ? K.countQ({ n: ri(6, 10) }) : i === 1 ? K.countQ({ n: ri(6, 9), layout: 'scatter' }) : i === 2 ? K.sameQ(ri(6, 10)) : K.makeQ(ri(6, 9)),
      use: () => K.writeQ({ n: ri(6, 10), text: 'たなの ふだに かずを かこう', say: '棚の札に、数を書こう。まず、いくつかな？' }) },
    { unit: 0, title: '6・7・8は いくつと いくつ', say: '六、七、八は、いくつといくつ', known: true, below: '5は いくつと いくつ',
      warm: () => split(5, 5, 'blocks'),
      easy: i => split(3 + i, 4 + i, 'blocks'),
      try: () => K.freeQ(ri(6, 7)),
      find: () => split(6, 8, 'blocks'),
      drill: i => split(6, 8, ['blocks', 'frame', 'cover', 'bond'][i]),
      use: () => { const [n, a] = some(6, 8);
        return K.splitQ({ n, a, view: 'cover', text: 'えんぴつが ' + honText(n) + '。あかい はこに ' + honText(a) + '。あおい はこには？',
          say: '鉛筆が、' + honKana(n) + 'あるよ。赤い箱に、' + honKana(a) + '入れたよ。残りは、青い箱。青い箱には、いくつ入っているかな？' }); } },
    { unit: 0, title: '9と 10、10を つくる', say: '九と十。十を作る', known: true, below: '6・7・8の わけかた',
      warm: () => split(6, 8, 'cover'),
      easy: i => split(5 + i, 6 + i, 'blocks'),
      try: () => K.freeQ(ri(9, 10)),
      find: () => { const a = ri(3, 8); return K.splitQ({ n: 10, a, view: 'frame', text: a + 'と いくつで 10？', say: num10(a) }); },
      drill: i => i === 0 ? split(9, 9, 'frame') : i === 1 ? split(10, 10, 'cover') : i === 2 ? split(9, 9, 'bond') : split(10, 10, 'bond'),
      use: () => { const a = ri(4, 8); return K.splitQ({ n: 10, a, view: 'cover', text: 'クレヨンは 10ぽん。はこに ' + honText(a) + '。あと いくつ？',
        say: 'クレヨンは、全部で' + honKana(10) + '。箱に、' + honKana(a) + 'あるよ。あと、いくつ探せばいいかな？' }); } },
    { unit: 0, title: 'おおきさ・0・2つとび', say: '大きさと、ゼロと、二つ飛び', below: '1から 5までの ならび',
      warm: i => i ? run(ri(4, 6), 5) : run(ri(1, 3), 5),
      easy: i => run(1 + i, 4),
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
      warm: i => i ? line(5, 1, pick(['まえ', 'うしろ'])) : run(ri(1, 5), 5),
      easy: i => line(3 + i, 1 + i, 'まえ'),
      try: () => line(6, 3, 'まえ', true),
      find: () => K.saysQ(6, ri(2, 4), chance(.5)),
      drill: i => { const n = ri(6, 7), k = ri(3, n - 2);
        return i === 0 ? line(n, k, 'まえ', true) : i === 1 ? line(n, k, 'まえ') : i === 2 ? line(n, k, 'うしろ', chance(.5)) : line(n, k, pick(['ひだり', 'みぎ']), chance(.5)); },
      use: () => K.lineQ({ n: 7, k: ri(3, 5), d: pick(['ひだり', 'みぎ']), box: true }) },
    { unit: 1, title: 'おなじ ばしょを 2とおりで いう', say: '同じ場所を、二通りで言う', below: 'ひだり・みぎから なんばんめ',
      warm: i => K.shelfQ({ R: 2, C: 2 + i, r: ri(1, 2), c: 1, v: pick(['うえ', 'した']), h: pick(['ひだり', 'みぎ']) }),
      easy: i => line(3 + i, 2 + i, pick(['ひだり', 'みぎ'])),
      try: () => K.otherQ(5, pick([2, 4]), 'まえ'),
      find: () => K.bothQ(6, pick([2, 3, 4, 5])),
      drill: i => { const n = 6 + (i & 1), k = pick(range(2, n - 1).filter(x => x * 2 !== n + 1));
        return i === 0 ? K.otherQ(n, k, 'まえ') : i === 1 ? K.otherQ(n, k, pick(['ひだり', 'みぎ', 'うしろ']))
          : K.shelfQ({ R: 3, C: i === 2 ? 4 : 5, r: ri(1, 3), c: ri(2, 4), v: i === 2 ? 'うえ' : 'した', h: i === 2 ? 'ひだり' : pick(['ひだり', 'みぎ']) }); },
      use: () => K.myBoxQ(3, 5) }
  ];
  function num10(a){ return numKana(a) + 'と、いくつで、十になるかな？'; }
  const lessons = list.map((l, id) => Object.assign({ id }, l));
  return { lessons };
})();
