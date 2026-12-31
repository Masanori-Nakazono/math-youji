/* ===========================================================
   89 — きせつの ぼうけん (adventures for the time of year)
   =========================================================== */
'use strict';

/* The app is used every day, and nothing in it knew what time of year it was. The
   year of a five-year-old in Japan — and in Fukuoka, with 山笠, どんたく and 放生会 —
   is made of days with numbers already in them: presents in a sack of ten, a bean for
   every oni, seven 山笠 in a row, dumplings for the moon.

   An event is on from about a week before its day to a week after (88-calendar.js).
   While it is on, the home screen says so, until when, and what comes next. Its
   adventure is five questions in the event's pictures, the same mathematics as the
   levels (counting, あと いくつで 10, ＋ and −, pairing up what is left over, 10と いくつ,
   patterns, order). Finishing them the first time puts the event's decoration on the
   island for good.

   The limited stickers: finishing the five questions while the event is on gives one
   of its three, one a day. They are given for finishing, not for being right first
   time. Afterwards the questions can still be played, but not for the stickers — those
   come round again next year, and the screens say when; none says「いましか ない」.
   No stars, facts or today's count are written: only the season (for the island), the
   stickers with their day, and a berry within the daily limit. */
const Seasons = (() => {
  const C = EventCalendar, LIST = C.LIST, byId = C.byId;
  const N = 5;

  /* ---------------- today, on the calendar ---------------- */
  let clock = null;                   // test seam: a fixed date
  const now = () => clock ? new Date(clock) : new Date();
  const today = () => { const t = now(); return C.dayOf(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
  const isLive = id => !!byId[id] && !!C.live(byId[id], today());
  /** the event on today that ends first, or null */
  function current(){
    const o = C.allLive(today())[0];
    return o ? byId[o.id] : null;
  }
  /** can today still bring one of this turn's stickers? */
  const canWin = (o, t) => Store.eventStickers(o.id, o.year).length < 3 && !Store.eventGivenOn(o.id, o.year, t);
  /** the first event on today with a sticker still to be had today */
  function waiting(){
    const t = today(), o = C.allLive(t).find(x => canWin(x, t));
    return o ? byId[o.id] : null;
  }
  /** its questions can be played once it has begun this school year, or since the app was first
      used (then they never close again), or once finished */
  function open(s){
    if (Store.season(s.id) > 0) return true;
    const t = today(), o = C.latest(s, t), p = C.partsOf(t);
    return !!o && (o.start >= C.dayOf(p.m >= 4 ? p.y : p.y - 1, 4, 1) || o.end >= Store.firstDay());
  }
  /** today being an event's own day, or the last one it is on, with its sticker still to be had:
      worth saying before anything else on the home screen. A festival of many days is said on its first and last */
  function special(){
    const t = today(), can = C.allLive(t).filter(o => canWin(o, t));
    const own = can.find(o => C.dayName(o, t) && (o.last - o.first <= 1 || t === o.first || t === o.last));
    if (own){
      const n = C.dayName(own, t);
      return { id: own.id, /* two short lines, whatever the font */ text: 'きょうは ' + n + '！', say: '今日は、' + n + 'だよ！イベントで、遊ぼう。限定シールが、もらえるよ。' };
    }
    const end = can.find(o => o.end === t), s = end && byId[end.id];
    return s ? { id: s.id, text: 'きょうまで！ ' + s.name + 'の イベント', say: s.name + 'のイベントは、今日が最後の日だよ。限定シールが、もらえるよ。' } : null;
  }
  /** 「きょうは こどもの ひ！」, on the card */
  const dayChip = (o, t) => { const n = C.dayName(o, t); return n ? el('small.ev-today', { text: '🎉 きょうは ' + n + '！' }) : null; };
  const iconOf = s => FestivalArt.node(s.icon);
  /** three small marks: this turn's stickers, won or not */
  function tally(o){
    const have = Store.eventStickers(o.id, o.year);
    return el('span.ev-tally', { role: 'img', 'aria-label': 'げんてい シール ' + have.length + '／3' },
      [0, 1, 2].map(i => el('span.ev-dot' + (have.indexOf(i) >= 0 ? '.on' : ''), { 'aria-hidden': 'true' })));
  }

  /* ---------------- questions ----------------
     Each season is five questions made from a handful of kinds. A kind draws the
     board, says what it is asking, gives the answer and the choices, and knows
     which pictures a child counts when it goes wrong. */
  const r = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const numberChoices = (ans, lo, hi) => shuffle([ans].concat(distractors(ans, 2, lo, hi, 2)));

  function rowsOf(n, e, cls){
    // fives, the way the whole app shows quantity
    const wrap = el('div.ss-rows');
    for (let i = 0; i < n; i += 5){
      const row = el('div.ss-row');
      for (let k = i; k < Math.min(n, i + 5); k++) row.append(pic('span.ss-item' + (cls ? '.' + cls : ''), e));
      wrap.append(row);
    }
    return wrap;
  }
  function frameOf(filled, e, size){
    const f = el('div.ss-frame');
    for (let i = 0; i < (size || 10); i++)
      f.append(el('span.ss-cell' + (i < filled ? '.full' : '.empty'), null, i < filled ? pic('span.ss-item', e) : null));
    return f;
  }

  const KINDS = {
    /** how many — in rows of five */
    count(o){
      const n = r(o.lo, o.hi);
      const board = rowsOf(n, o.e);
      return { board, text: o.text, say: o.say, ans: n, choices: numberChoices(n, 1, Math.max(12, n + 3)),
               countables: () => $$('.ss-item', board), hint: ['ひとつずつ タップして かぞえよう', '一つずつタップして、数えよう。'] };
    },
    /** a frame of ten with some in it: how many more */
    make10(o){
      const k = r(o.lo, o.hi), ans = 10 - k;
      const board = frameOf(k, o.e);
      return { board, text: o.text(k), say: o.say(k), ans, choices: numberChoices(ans, 0, 10),
               countables: () => $$('.ss-cell.empty', board), hint: ['あいている ところを かぞえよう', '空いているところを、数えよう。'] };
    },
    /** two groups that come together */
    add(o){
      const a = r(o.a[0], o.a[1]), b = r(o.b[0], o.b[1]);
      const board = el('div.ss-groups', null, rowsOf(a, o.e1 || o.e), el('span.ss-plus', { text: '＋' }), rowsOf(b, o.e2 || o.e, 'b'));
      return { board, text: o.text(a, b), say: o.say(a, b), ans: a + b, eq: [a, '＋', b], choices: numberChoices(a + b, 1, Math.max(12, a + b + 3)),
               countables: () => $$('.ss-item', board), hint: ['ぜんぶ タップして かぞえよう', '全部タップして、数えよう。'] };
    },
    /** some go: what is left */
    sub(o){
      const a = r(o.a[0], o.a[1]), b = r(o.b[0], Math.min(o.b[1], a - 1));
      const board = rowsOf(a, o.e);
      $$('.ss-item', board).slice(a - b).forEach(x => x.classList.add('gone'));
      return { board, text: o.text(a, b), say: o.say(a, b), ans: a - b, eq: [a, '−', b], choices: numberChoices(a - b, 0, Math.max(10, a - b + 2)),
               countables: () => $$('.ss-item:not(.gone)', board), hint: ['うすいのは もう ない ぶん。のこりを かぞえよう', '薄いのは、もうない分。残りを、数えよう。'] };
    },
    /** one each: how many are over */
    pair(o){
      const b = r(o.b[0], o.b[1]), a = b + r(1, o.d || 3);
      /* the ones left over are not marked until they are asked about: lit from the
         start, they could be counted without pairing anything */
      const board = el('div.ss-pairs', { style: { '--pn': String(a) } });
      const top = el('div.ss-pairrow'), bot = el('div.ss-pairrow');
      for (let i = 0; i < a; i++) top.append(pic('span.ss-item' + (i >= b ? '.over' : ''), o.eTop));
      for (let i = 0; i < b; i++) bot.append(pic('span.ss-item.b', o.eBot));
      board.append(top, bot);
      return { board, text: o.text, say: o.say, ans: a - b, choices: numberChoices(a - b, 0, 8),
               show: () => board.classList.add('shown'),
               countables: () => $$('.ss-item.over', board), hint: ['ペアに ならない ぶんを かぞえよう', '上と下をペアにして、ペアにならない分を、数えよう。'] };
    },
    /** a box of ten and some more */
    teen(o){
      const k = r(o.lo, o.hi);
      // the box of ten on top and the loose ones under it, the way 20までの かず lays out a teen
      const board = el('div.ss-groups.teen', null, frameOf(10, o.e), rowsOf(k, o.e, 'b'));
      return { board, text: o.text(k), say: o.say(k), ans: 10 + k, choices: numberChoices(10 + k, 10, 20),
               countables: () => $$('.ss-groups > .ss-rows .ss-item', board), countFrom: 10,
               hint: ['はこは 10。そこから かぞえよう', '箱は、十。十から、続けて数えよう。'] };
    },
    /** the two dice of a すごろく */
    dice(o){
      const a = r(1, 5), b = r(1, 5);
      const board = el('div.ss-groups', null, dieNode(a), el('span.ss-plus', { text: '＋' }), dieNode(b, true));
      return { board, text: o.text, say: o.say, ans: a + b, eq: [a, '＋', b], choices: numberChoices(a + b, 2, 11),
               countables: () => $$('.fdot.on', board), hint: ['てんを ぜんぶ かぞえよう', '点を、全部数えよう。'] };
    },
    /** what comes next */
    pattern(o){
      /* where the row stops is drawn: cut at five every time, the answer was the same
         one on every day of the event. Two pictures: 4–6; three: 5–7 — always enough to
         see the group come round again */
      const unit = o.unit, len = r(unit.length + 2, unit.length + 4);
      const seq = Array.from({ length: len }, (_, i) => unit[i % unit.length]);
      const ans = unit[len % unit.length];
      const board = el('div.ss-train', null, ...seq.map(e => pic('span.ss-item', e)), el('span.ss-q.box', { text: '?' }));
      const others = o.pool.filter(e => e !== ans);
      // words that say the row out loud (「しゃもじ、て、しゃもじ、て」) are for a row that stops there
      const w = o.at && o.at !== len ? { text: 'ならびかたを みて。つぎは どれ？', say: '並び方を、よく見て。次は、どれ？' } : o;
      return { board, text: w.text, say: w.say, ans, choices: shuffle([ans].concat(others.slice(0, 2))), pictures: true,
               pattern: () => { const x = $$('.ss-item', board), n = unit.length; return [x.slice(0, n), x.slice(n, 2 * n)]; },
               hint: ['おなじ ならびが くりかえして いるよ', '同じ並びが、繰り返しているよ。よく見てね。'] };
    },
    /** the Nth one */
    ordinal(o){
      const items = shuffle(o.items.slice()).slice(0, 5), n = r(2, 4), ans = items[n - 1];
      const board = el('div.ss-line' + (o.down ? '.down' : ''), null,
        ...items.map(e => pic('span.ss-item.ss-step', e)));
      // the one counted from the other end is always there to be chosen
      const far = items[items.length - n];
      const others = shuffle(items.filter(e => e !== ans)).sort((x, y) => (y === far) - (x === far)).slice(0, 2);
      return { board, text: o.text(n), say: o.say(n), ans, choices: shuffle([ans].concat(others)), pictures: true,
               countables: () => $$('.ss-item', board), hint: [o.down ? 'うえから じゅんばんに かぞえよう' : 'ひだりから じゅんばんに かぞえよう',
                 o.down ? '上から、順番に数えよう。' : '左から、順番に数えよう。'] };
    },
    /** take this many out of a pile */
    take(o){
      const pile = el('div.ss-pile'), box = el('div.ss-box', null, el('span.ss-boxlabel', { text: o.boxLabel }));
      for (let i = 0; i < 10; i++) pile.append(pic('button.ss-item.ss-bean', o.e, { type: 'button', 'aria-label': o.item || 'まめ' }));
      const board = el('div.ss-take', null, pile, box);
      return { board, text: o.text, say: o.say, ans: o.n, take: { pile, box, count: o.count || (n => n + 'こ'), countSay: o.countSay || koKana }, hint: o.hint || ['いれた まめを かぞえて みよう', '入れた豆を、数えてみよう。'] };
    }
  };

  function dieNode(n, second){
    const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]],
      4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]] };
    const g = el('div.dice.ss-die');
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++){
      const on = PIPS[n].some(p => p[0] === x && p[1] === y);
      g.append(el('span.fdot' + (on ? (second ? '.on.b' : '.on') : '')));
    }
    return g;
  }

  const k = (kind, o) => () => KINDS[kind](o);
  const QUESTIONS = {
    xmas: [
      k('count', { e: '🎁', lo: 6, hi: 9, text: 'プレゼントは いくつ？', say: 'プレゼントは、いくつ？' }),
      k('make10', { e: '🎁', lo: 6, hi: 9, text: n => 'ふくろに 10こ はいるよ。いま ' + n + 'こ。あと いくつ？',
        say: n => '袋に、十個入るよ。今、' + koKana(n) + '。あと、いくつ？' }),
      k('pattern', { unit: ['🔴', '⭐'], pool: ['🔴', '⭐', '🔔'], text: 'かざりの つぎは どれ？', say: '飾りの、次は、どれ？' }),
      k('add', { e: '🍓', a: [2, 5], b: [1, 4], text: (a, b) => 'ケーキに いちごが ' + a + 'こ。あと ' + b + 'こ のせたよ。ぜんぶで？',
        say: (a, b) => 'ケーキに、いちごが' + koKana(a) + '。あと、' + koKana(b) + '、のせたよ。全部で、いくつ？' }),
      k('pair', { eTop: '🎁', eBot: '🧦', b: [3, 5], text: 'くつしたに 1つずつ いれたよ。プレゼントは いくつ あまる？',
        say: '靴下に、一つずつ入れたよ。プレゼントは、いくつ余る？' })
    ],
    newyear: [
      k('dice', { text: 'すごろくの サイコロ。ぜんぶで いくつ？', say: 'すごろくのサイコロ。全部で、いくつ？' }),
      k('count', { e: '🪁', lo: 5, hi: 9, text: 'たこは いくつ？', say: '凧は、いくつ？' }),
      k('sub', { e: 'art:dango', a: [5, 9], b: [1, 4], text: (a, b) => 'おだんごが ' + a + 'こ。' + b + 'こ たべたよ。のこりは？',
        say: (a, b) => 'お団子が、' + koKana(a) + '。' + koKana(b) + '、食べたよ。残りは、いくつ？' }),
      k('teen', { e: '🍊', lo: 1, hi: 6, text: n => 'みかん 10この はこと ' + n + 'こ。ぜんぶで？',
        say: n => 'みかん十個の箱と、' + koKana(n) + '。全部で、いくつ？' }),
      k('ordinal', { items: ['🪁', '🍊', '🎍', '🐉', '⛩️', '🎴'], text: n => 'ひだりから ' + n + 'ばんめは どれ？',
        say: n => '左から、' + banmeKana(n) + 'は、どれ？' })
    ],
    setsubun: [
      k('take', { e: 'art:mame', n: 6, boxLabel: 'ます', text: 'まめを 6こ ますに いれよう', say: '豆を、六個、ますに入れよう。入れたら、できたを押してね。' }),
      k('pair', { eTop: 'art:mame', eBot: '👹', b: [2, 4], text: 'おにに まめを 1こずつ。まめは いくつ あまる？',
        say: '鬼に、豆を一つずつ。豆は、いくつ余る？' }),
      k('sub', { e: 'art:mame', a: [6, 9], b: [2, 4], text: (a, b) => 'まめが ' + a + 'こ。' + b + 'こ なげたよ。のこりは？',
        say: (a, b) => '豆が、' + koKana(a) + '。' + koKana(b) + '、投げたよ。残りは、いくつ？' }),
      k('count', { e: '👹', lo: 5, hi: 10, text: 'おには なんびき？', say: '鬼は、何匹？' }),
      k('add', { e: '🐟', a: [2, 5], b: [2, 4], text: (a, b) => 'いわしが ' + hikiText(a) + 'と ' + hikiText(b) + '。ぜんぶで？',
        say: (a, b) => 'いわしが、' + hikiKana(a) + 'と、' + hikiKana(b) + '。全部で、何匹？' })
    ],
    hina: [
      k('ordinal', { down: true, items: ['🎎', '🏮', '🌸', '🍡', '🍑', '🍵'], text: n => 'ひなだんの うえから ' + n + 'ばんめは どれ？',
        say: n => 'ひな壇の、上から' + banmeKana(n) + 'は、どれ？' }),
      k('pattern', { unit: ['🌸', '⬜', '🟩'], pool: ['🌸', '⬜', '🟩'], text: 'ひしもちの いろ。つぎは どれ？', say: 'ひし餅の色。次は、どれ？' }),
      k('make10', { e: '🌸', lo: 5, hi: 9, text: n => 'ももの はなが ' + n + 'こ さいたよ。あと いくつで 10こ？',
        say: n => '桃の花が、' + koKana(n) + '咲いたよ。あと、いくつで十個？' }),
      k('add', { e1: '🌸', e2: '🌼', a: [2, 5], b: [2, 4], text: (a, b) => 'ピンクの はなが ' + a + 'こ、きいろが ' + b + 'こ。ぜんぶで？',
        say: (a, b) => 'ピンクの花が' + koKana(a) + '、黄色が' + koKana(b) + '。全部で、いくつ？' }),
      k('count', { e: '🍑', lo: 6, hi: 10, text: 'ももは いくつ？', say: '桃は、いくつ？' })
    ],
    school: [
      k('pair', { eTop: '📕', eBot: '🎒', b: [2, 4], text: 'ランドセルに 1さつずつ。きょうかしょは いくつ あまる？',
        say: 'ランドセルに、一冊ずつ。教科書は、いくつ余る？' }),
      k('teen', { e: '✏️', lo: 1, hi: 8, text: n => 'えんぴつ 10ぽんの はこと ' + honText(n) + '。ぜんぶで？',
        say: n => '鉛筆十本の箱と、' + honKana(n) + '。全部で、何本？' }),
      k('ordinal', { items: ['🐰', '🐻', '🐱', '🐶', '🐼', '🐸'], text: n => 'ならんでるよ。ひだりから ' + n + 'ばんめは どれ？',
        say: n => '並んでるよ。左から、' + banmeKana(n) + 'は、どれ？' }),
      k('sub', { e: '🍙', a: [5, 9], b: [1, 4], text: (a, b) => 'おにぎりが ' + a + 'こ。' + b + 'こ たべたよ。のこりは？',
        say: (a, b) => 'おにぎりが、' + koKana(a) + '。' + koKana(b) + '、食べたよ。残りは、いくつ？' }),
      k('count', { e: '🌷', lo: 7, hi: 10, text: 'にゅうがくしきの チューリップは いくつ？', say: '入学式の、チューリップは、いくつ？' })
    ],

    /* the year from here on. The child is in 1ねんせい by April, so from どんたく on some
       of the numbers go past ten; every one can still be counted on the board. */
    valentine: [
      k('make10', { e: '🍫', lo: 5, hi: 9, text: n => 'はこに 10こ はいるよ。いま ' + n + 'こ。あと いくつ？',
        say: n => 'チョコの箱に、十個入るよ。今、' + koKana(n) + '。あと、いくつ？' }),
      k('count', { e: '💝', lo: 6, hi: 10, text: 'プレゼントは いくつ？', say: 'プレゼントは、いくつ？' }),
      k('pair', { eTop: '🍫', eBot: '🧒', b: [3, 5], text: 'ひとりに 1こずつ。チョコは いくつ あまる？', say: '一人に、一つずつ。チョコは、いくつ余る？' }),
      k('add', { e: '🍪', a: [3, 6], b: [2, 4], text: (a, b) => 'クッキーが ' + a + 'こ。あと ' + b + 'こ やいたよ。ぜんぶで？',
        say: (a, b) => 'クッキーが、' + koKana(a) + '。あと、' + koKana(b) + '、焼いたよ。全部で、いくつ？' }),
      k('pattern', { unit: ['💗', '💛', '💙'], pool: ['💗', '💛', '💙'], text: 'ハートの かざり。つぎは どれ？', say: 'ハートの飾り。次は、どれ？' })
    ],
    ohanami: [
      k('count', { e: '🌸', lo: 7, hi: 10, text: 'さくらは いくつ？', say: '桜は、いくつ？' }),
      k('sub', { e: 'art:dango', a: [6, 10], b: [2, 4], text: (a, b) => 'おだんごが ' + a + 'こ。' + b + 'こ たべたよ。のこりは？',
        say: (a, b) => 'お団子が、' + koKana(a) + '。' + koKana(b) + '、食べたよ。残りは、いくつ？' }),
      k('pattern', { unit: ['🌸', '🌸', '🍃'], pool: ['🌸', '🍃', '🌼'], text: 'ならびかたを みて。つぎは どれ？', say: '並び方を、よく見て。次は、どれ？' }),
      k('pair', { eTop: '🍱', eBot: '🧒', b: [3, 5], text: 'ひとりに 1つずつ。おべんとうは いくつ あまる？', say: '一人に、一つずつ。お弁当は、いくつ余る？' }),
      k('add', { e1: '🐦', e2: '🦋', a: [3, 6], b: [2, 4], text: (a, b) => 'とりが ' + waText(a) + '、ちょうが ' + hikiText(b) + '。ぜんぶで？',
        say: (a, b) => '鳥が、' + waKana(a) + '、ちょうちょが、' + hikiKana(b) + '。全部で、何匹？' })
    ],
    dontaku: [
      k('pair', { eTop: 'art:shamoji', eBot: '🧒', b: [3, 5], text: 'ひとりに 1くみずつ。しゃもじは いくつ あまる？', say: '一人に、ひとくみずつ。しゃもじは、いくつ余る？' }),
      k('count', { e: '🌺', lo: 8, hi: 13, text: 'はなの くるまの かざり。はなは いくつ？', say: '花の車の、飾りだよ。花は、いくつ？' }),
      k('ordinal', { items: ['🥁', '🎺', '🎏', '🐴', '🎌', '🌺'], text: n => 'パレードだよ。ひだりから ' + n + 'ばんめは どれ？',
        say: n => 'パレードだよ。左から、' + banmeKana(n) + 'は、どれ？' }),
      k('add', { e1: '💃', e2: '🕺', a: [4, 7], b: [3, 6], text: (a, b) => a + 'にんで おどって いるよ。' + b + 'にん きたよ。ぜんぶで？',
        say: (a, b) => a + 'にんで、踊っているよ。' + b + 'にん、来たよ。全部で、何人？' }),
      k('pattern', { at: 4, unit: ['art:shamoji', '👏'], pool: ['art:shamoji', '👏', '🥁'], text: 'しゃもじ、て、しゃもじ、て…。つぎは どれ？', say: 'しゃもじ、手、しゃもじ、手。次は、どれ？' })
    ],
    kodomo: [
      k('ordinal', { down: true, items: ['🎏', '🐟', '🐠', '🐡', '🐳', '🎐'], text: n => 'うえから ' + n + 'ばんめは どれ？', say: n => '上から、' + banmeKana(n) + 'は、どれ？' }),
      k('make10', { e: 'art:koi', lo: 4, hi: 9, text: n => 'こいのぼりが ' + hikiText(n) + '。あと いくつで 10ぴき？',
        say: n => '鯉のぼりが、' + hikiKana(n) + '。あと、いくつで、じゅっぴき？' }),
      k('sub', { e: 'art:kashiwa', a: [8, 12], b: [2, 5], text: (a, b) => 'かしわもちが ' + a + 'こ。' + b + 'こ たべたよ。のこりは？',
        say: (a, b) => 'かしわ餅が、' + koKana(a) + '。' + koKana(b) + '、食べたよ。残りは、いくつ？' }),
      k('pattern', { unit: ['art:aka', 'art:ao', 'art:kuro'], pool: ['art:aka', 'art:ao', 'art:kuro'], text: 'こいのぼりの いろ。つぎは どれ？', say: '鯉のぼりの色。次は、どれ？' }),
      k('count', { e: 'art:koi', lo: 8, hi: 13, text: 'こいのぼりは なんびき？', say: '鯉のぼりは、何匹？' })
    ],
    haha: [
      k('make10', { e: '🌹', lo: 4, hi: 9, text: n => 'はなを 10ぽん あげたいな。いま ' + honText(n) + '。あと いくつ？',
        say: n => '花を十本、あげたいな。今、' + honKana(n) + '。あと、いくつ？' }),
      k('add', { e1: '🌹', e2: '🌷', a: [4, 7], b: [3, 6], text: (a, b) => 'ばらが ' + honText(a) + '、チューリップが ' + honText(b) + '。ぜんぶで？',
        say: (a, b) => 'バラが、' + honKana(a) + '、チューリップが、' + honKana(b) + '。全部で、何本？' }),
      k('teen', { e: '💌', lo: 1, hi: 6, text: n => 'てがみ 10まいの はこと ' + n + 'まい。ぜんぶで？', say: n => '手紙、10まいの箱と、' + numKana(n) + 'まい。全部で、何枚？' }),
      k('pattern', { unit: ['🌹', '🌷', '🌷'], pool: ['🌹', '🌷', '🌼'], text: 'はなの ならび。つぎは どれ？', say: '花の並び。次は、どれ？' }),
      k('count', { e: '🍓', lo: 9, hi: 13, text: 'ケーキの いちごは いくつ？', say: 'ケーキの、いちごは、いくつ？' })
    ],
    toki: [
      k('ordinal', { items: ['art:toki1', 'art:toki3', 'art:toki6', 'art:toki9', 'art:toki12'], text: n => 'ひだりから ' + n + 'ばんめの とけいは どれ？', say: n => '左から、' + banmeKana(n) + 'の時計は、どれ？' }),
      k('pattern', { unit: ['art:toki12', 'art:toki3', 'art:toki6'], pool: ['art:toki12', 'art:toki3', 'art:toki6'], text: 'とけいの ならび。つぎは どれ？', say: '時計の並び。次は、どれ？' }),
      k('count', { e: '⏰', lo: 8, hi: 12, text: 'めざましどけいは いくつ？', say: '目覚まし時計は、いくつ？' }),
      k('sub', { e: '⏰', a: [8, 12], b: [2, 5], text: (a, b) => 'とけいが ' + a + 'こ なって いるよ。' + b + 'こ とめたよ。のこりは？',
        say: (a, b) => '時計が、' + koKana(a) + '、鳴っているよ。' + koKana(b) + '、止めたよ。残りは、いくつ？' }),
      k('make10', { e: '⚙️', lo: 3, hi: 8, text: n => 'はぐるまを 10こ つかうよ。いま ' + n + 'こ。あと いくつ？',
        say: n => '歯車を、十個使うよ。今、' + koKana(n) + '。あと、いくつ？' })
    ],
    chichi: [
      k('pattern', { unit: ['👔', '👞'], pool: ['👔', '👞', '🎩'], text: 'ならびかたを みて。つぎは どれ？', say: '並び方を、よく見て。次は、どれ？' }),
      k('add', { e: '🌻', a: [5, 8], b: [2, 5], text: (a, b) => 'ひまわりが ' + honText(a) + '。' + honText(b) + ' ふえたよ。ぜんぶで？',
        say: (a, b) => 'ひまわりが、' + honKana(a) + '。' + honKana(b) + '、増えたよ。全部で、何本？' }),
      k('pair', { eTop: '🥤', eBot: '🍿', b: [3, 5], text: 'ジュースと ポップコーンを 1つずつ。ジュースは いくつ あまる？', say: 'ジュースと、ポップコーンを、一つずつ。ジュースは、いくつ余る？' }),
      k('teen', { e: '⭐', lo: 2, hi: 8, text: n => 'ありがとうの ほし。10こと ' + n + 'こで いくつ？', say: n => 'ありがとうの星。十個と、' + koKana(n) + 'で、いくつ？' }),
      k('count', { e: '👔', lo: 8, hi: 12, text: 'シャツは いくつ？', say: 'シャツは、いくつ？' })
    ],
    yamakasa: [
      k('count', { e: 'art:yama', lo: 7, hi: 7, text: 'おまつりの やまが ならんだよ。やまは いくつ？', say: 'お祭りの、山が、並んだよ。山は、いくつ？' }),
      k('add', { e: 'art:happi', a: [5, 8], b: [3, 6], text: (a, b) => a + 'にんで やまを かつぐよ。' + b + 'にん てつだいに きたよ。ぜんぶで？',
        say: (a, b) => a + 'にんで、山を担ぐよ。手伝いの人が、' + b + 'にん、来たよ。全部で、何人？' }),
      k('make10', { e: '🪣', lo: 3, hi: 8, text: n => 'みずの バケツを 10こ ならべるよ。いま ' + n + 'こ。あと いくつ？',
        say: n => '山にかける、水のバケツを、十個並べるよ。今、' + koKana(n) + '。あと、いくつ？' }),
      k('pattern', { unit: ['art:yama', 'art:happi', 'art:happi'], pool: ['art:yama', 'art:happi', '🪣'], text: 'オイサ、オイサ！ ならびの つぎは どれ？', say: 'オイサ、オイサ！並びの、次は、どれ？' }),
      k('sub', { e: '🍙', a: [9, 13], b: [3, 5], text: (a, b) => 'おにぎりが ' + a + 'こ。' + b + 'こ たべたよ。のこりは？',
        say: (a, b) => 'おにぎりが、' + koKana(a) + '。' + koKana(b) + '、食べたよ。残りは、いくつ？' })
    ],
    tanabata: [
      k('count', { e: '⭐', lo: 9, hi: 14, text: 'ほしは いくつ？', say: '星は、いくつ？' }),
      k('make10', { e: '🎋', lo: 3, hi: 8, text: n => 'ささを 10ぽん かざるよ。いま ' + honText(n) + '。あと いくつ？', say: n => '笹を、十本飾るよ。今、' + honKana(n) + '。あと、いくつ？' }),
      k('pattern', { unit: ['🟥', '🟨', '🟦'], pool: ['🟥', '🟨', '🟦'], text: 'たんざくの いろ。つぎは どれ？', say: '短冊の色。次は、どれ？' }),
      k('add', { e1: '⭐', e2: '🌟', a: [5, 8], b: [3, 6], text: (a, b) => 'ほしが ' + a + 'こ。ひかる ほしが ' + b + 'こ。ぜんぶで？',
        say: (a, b) => '星が、' + koKana(a) + '。光る星が、' + koKana(b) + '。全部で、いくつ？' }),
      k('ordinal', { items: ['⭐', '🌙', '🎋', '☁️', '🌠', '👘'], text: n => 'よぞらだよ。ひだりから ' + n + 'ばんめは どれ？', say: n => '夜空だよ。左から、' + banmeKana(n) + 'は、どれ？' })
    ],
    natsu: [
      k('take', { e: 'art:kingyo', n: 7, boxLabel: 'おわん', item: 'きんぎょ', count: hikiText, countSay: hikiKana, text: 'きんぎょを 7ひき すくおう', say: '金魚を、ななひき、お椀にすくおう。すくったら、できたを押してね。',
        hint: ['すくった きんぎょを かぞえて みよう', 'すくった金魚を、数えてみよう。'] }),
      k('count', { e: '🎆', lo: 8, hi: 12, text: 'はなびは いくつ あがった？', say: '花火は、いくつ上がった？' }),
      k('sub', { e: '🍧', a: [9, 13], b: [3, 5], text: (a, b) => 'かきごおりが ' + a + 'こ。' + b + 'こ うれたよ。のこりは？',
        say: (a, b) => 'かき氷が、' + koKana(a) + '。' + koKana(b) + '、売れたよ。残りは、いくつ？' }),
      k('ordinal', { items: ['🍧', '🐙', '🍎', '🌽', '🎯', '🍌'], text: n => 'よみせだよ。ひだりから ' + n + 'ばんめは どれ？', say: n => '夜店だよ。左から、' + banmeKana(n) + 'の店は、どれ？' }),
      k('teen', { e: '🏮', lo: 2, hi: 9, text: n => 'ちょうちん 10こと ' + n + 'こ。ぜんぶで？', say: n => 'ちょうちんが、十個と、' + koKana(n) + '。全部で、いくつ？' })
    ],
    obon: [
      k('sub', { e: '🍉', a: [9, 13], b: [3, 6], text: (a, b) => 'すいかが ' + a + 'こ。' + b + 'こ たべたよ。のこりは？',
        say: (a, b) => 'すいかが、' + koKana(a) + '。' + koKana(b) + '、食べたよ。残りは、いくつ？' }),
      k('count', { e: '🏮', lo: 9, hi: 14, text: 'ちょうちんは いくつ？', say: 'ちょうちんは、いくつ？' }),
      k('add', { e1: '🍆', e2: 'art:kyuri', a: [4, 7], b: [3, 6], text: (a, b) => 'なすが ' + a + 'こ、きゅうりが ' + b + 'こ。ぜんぶで？',
        say: (a, b) => 'ナスが、' + koKana(a) + '、きゅうりが、' + koKana(b) + '。全部で、いくつ？' }),
      k('pattern', { unit: ['🏮', '🌻', '🌻'], pool: ['🏮', '🌻', '🍉'], text: 'かざりの ならび。つぎは どれ？', say: '飾りの並び。次は、どれ？' }),
      k('pair', { eTop: 'art:dango', eBot: '🍵', b: [4, 6], text: 'おちゃと おだんごを 1つずつ。おだんごは いくつ あまる？', say: 'お茶と、お団子を、一つずつ。お団子は、いくつ余る？' })
    ],
    houjouya: [
      k('sub', { e: '🐟', a: [8, 12], b: [3, 5], text: (a, b) => 'さかなが ' + hikiText(a) + '。' + hikiText(b) + ' かわに にがしたよ。のこりは？',
        say: (a, b) => '魚が、' + hikiKana(a) + '。' + hikiKana(b) + '、川に逃がしたよ。残りは、何匹？' }),
      k('make10', { e: 'art:ohajiki', lo: 3, hi: 8, text: n => 'おはじきを 10こ ならべるよ。いま ' + n + 'こ。あと いくつ？',
        say: n => 'おはじきを、十個並べるよ。今、' + koKana(n) + '。あと、いくつ？' }),
      k('count', { e: 'art:chanpon', lo: 8, hi: 12, text: 'ガラスの ちゃんぽんは いくつ？', say: 'ガラスの、ちゃんぽんは、いくつ？' }),
      k('ordinal', { items: ['🍡', '🐙', '🍎', '🎯', 'art:chanpon', 'art:ohajiki'], text: n => 'おみせが ならんで いるよ。ひだりから ' + n + 'ばんめは どれ？',
        say: n => 'お店が、並んでいるよ。左から、' + banmeKana(n) + 'は、どれ？' }),
      k('add', { e1: '🕊️', e2: '🐢', a: [5, 8], b: [3, 6], text: (a, b) => 'はとが ' + waText(a) + '、かめが ' + hikiText(b) + '。ぜんぶで？',
        say: (a, b) => 'はとが、' + waKana(a) + '、かめが、' + hikiKana(b) + '。全部で、何匹？' })
    ],
    tsukimi: [
      k('count', { e: 'art:dango', lo: 15, hi: 15, text: 'じゅうごやの おだんごは いくつ？', say: 'じゅうごやの、お団子は、いくつ？' }),
      k('make10', { e: '🌾', lo: 2, hi: 8, text: n => 'すすきを 10ぽん かざるよ。いま ' + honText(n) + '。あと いくつ？', say: n => 'すすきを、十本飾るよ。今、' + honKana(n) + '。あと、いくつ？' }),
      k('pattern', { unit: ['🌑', '🌓', '🌕'], pool: ['🌑', '🌓', '🌕'], text: 'つきの かたち。つぎは どれ？', say: '月の形。次は、どれ？' }),
      k('add', { e: '🐇', a: [5, 8], b: [3, 6], text: (a, b) => 'うさぎが ' + hikiText(a) + '。' + hikiText(b) + ' きたよ。ぜんぶで？',
        say: (a, b) => 'うさぎが、' + hikiKana(a) + '。' + hikiKana(b) + '、来たよ。全部で、何匹？' }),
      k('pair', { eTop: 'art:dango', eBot: '🐇', b: [4, 6], text: 'うさぎに 1こずつ。おだんごは いくつ あまる？', say: 'うさぎに、一つずつ。お団子は、いくつ余る？' })
    ],
    keirou: [
      k('teen', { e: '💌', lo: 2, hi: 9, text: n => 'てがみを 10まいと ' + n + 'まい かいたよ。ぜんぶで？', say: n => '手紙を、10まいと、' + numKana(n) + 'まい、書いたよ。全部で、何枚？' }),
      k('pair', { eTop: '🍵', eBot: 'art:dango', b: [4, 6], text: 'おちゃと おだんごを 1つずつ。おちゃは いくつ あまる？', say: 'お茶と、お団子を、一つずつ。お茶は、いくつ余る？' }),
      k('count', { e: '💐', lo: 9, hi: 14, text: 'はなたばは いくつ？', say: '花束は、いくつ？' }),
      k('add', { e1: '👴', e2: '👵', a: [4, 7], b: [4, 6], text: (a, b) => 'おじいちゃんが ' + a + 'にん、おばあちゃんが ' + b + 'にん。ぜんぶで？',
        say: (a, b) => 'おじいちゃんが、' + a + 'にん、おばあちゃんが、' + b + 'にん。全部で、何人？' }),
      k('pattern', { unit: ['💜', '💛', '💛'], pool: ['💜', '💛', '🍵'], text: 'かざりの ならび。つぎは どれ？', say: '飾りの並び。次は、どれ？' })
    ],
    undokai: [
      k('ordinal', { items: ['🐰', '🐻', '🐱', '🐶', '🐼', '🐸'], text: n => 'かけっこの じゅんばん。ひだりから ' + n + 'ばんめは どれ？', say: n => 'かけっこの順番だよ。左から、' + banmeKana(n) + 'は、どれ？' }),
      k('add', { e1: 'art:aka', e2: 'art:shiro', a: [6, 9], b: [3, 6], text: (a, b) => 'あかい たまが ' + a + 'こ、しろい たまが ' + b + 'こ。ぜんぶで？',
        say: (a, b) => '赤い玉が、' + koKana(a) + '、白い玉が、' + koKana(b) + '。全部で、いくつ？' }),
      k('pair', { eTop: 'art:aka', eBot: 'art:shiro', b: [4, 7], text: 'たまいれ。あかは しろより いくつ おおい？', say: '玉入れだよ。赤は、白より、いくつ多い？' }),
      k('sub', { e: '🏃', a: [10, 14], b: [3, 6], text: (a, b) => a + 'にん はしって いるよ。' + b + 'にん ゴールしたよ。のこりは？',
        say: (a, b) => a + 'にん、走っているよ。' + b + 'にん、ゴールしたよ。残りは、何人？' }),
      k('teen', { e: '🏅', lo: 3, hi: 9, text: n => 'メダルが 10こと ' + n + 'こ。ぜんぶで？', say: n => 'メダルが、十個と、' + koKana(n) + '。全部で、いくつ？' })
    ],
    halloween: [
      k('make10', { e: '🍬', lo: 2, hi: 8, text: n => 'おかしを 10こ あつめるよ。いま ' + n + 'こ。あと いくつ？', say: n => 'お菓子を、十個集めるよ。今、' + koKana(n) + '。あと、いくつ？' }),
      k('count', { e: '🎃', lo: 10, hi: 15, text: 'かぼちゃは いくつ？', say: 'かぼちゃは、いくつ？' }),
      k('pattern', { unit: ['🎃', '👻', '🦇'], pool: ['🎃', '👻', '🦇'], text: 'かざりの つぎは どれ？', say: '飾りの、次は、どれ？' }),
      k('pair', { eTop: '🍬', eBot: '👻', b: [4, 7], text: 'おばけに 1こずつ。おかしは いくつ あまる？', say: 'お化けに、一つずつ。お菓子は、いくつ余る？' }),
      k('sub', { e: '🍭', a: [10, 14], b: [3, 6], text: (a, b) => 'おかしが ' + a + 'こ。' + b + 'こ あげたよ。のこりは？',
        say: (a, b) => 'お菓子が、' + koKana(a) + '。' + koKana(b) + '、あげたよ。残りは、いくつ？' })
    ],
    shichigosan: [
      k('add', { e: '🍬', a: [7, 7], b: [5, 5], text: (a, b) => '7さいの こに ' + a + 'こ、5さいの こに ' + b + 'こ。あめは ぜんぶで？',
        say: (a, b) => 'ななさいの子に、' + koKana(a) + '、ごさいの子に、' + koKana(b) + '。あめは、全部で、いくつ？' }),
      k('count', { e: '👘', lo: 9, hi: 14, text: 'はれぎは いくつ？', say: 'はれぎは、いくつ？' }),
      k('teen', { e: '🍬', lo: 3, hi: 9, text: n => 'あめが 10こと ' + n + 'こ。ぜんぶで？', say: n => 'あめが、十個と、' + koKana(n) + '。全部で、いくつ？' }),
      k('pattern', { unit: ['🍁', '🍁', '🌾'], pool: ['🍁', '🌾', '🌰'], text: 'あきの ならび。つぎは どれ？', say: '秋の並び。次は、どれ？' }),
      k('sub', { e: '🌰', a: [10, 14], b: [3, 6], text: (a, b) => 'くりが ' + a + 'こ。' + b + 'こ たべたよ。のこりは？',
        say: (a, b) => '栗が、' + koKana(a) + '。' + koKana(b) + '、食べたよ。残りは、いくつ？' })
    ]
  };

  /* ---------------- home and island ---------------- */
  /** what one event on today has to say on its card */
  function newsOf(o, t){
    const have = Store.eventStickers(o.id, o.year).length;
    return have >= 3 ? 'げんてい シール 3まい そろったよ！'
      : Store.eventGivenOn(o.id, o.year, t) ? (o.end > t ? 'きょうの シール ゲット！ また あした' : 'きょうの シール ゲット！')
      : o.end === t ? 'さいごの ひ！ 5もんで シール 1まい'
      : '5もんで げんてい シール 1まい';
  }
  /** what is on, until when, and what comes next — always there, whatever the day */
  function homeCard(){
    const t = today(), on = C.allLive(t), up = C.upcoming(t);
    const box = el('section.home-quest.event-panel-home', { 'aria-label': 'きせつの イベント' });
    if (on.length) box.append(el('div.event-live' + (on.length === 3 ? '.three' : ''), { style: { '--n': String(on.length === 3 ? 3 : Math.min(on.length, 2)) } }, on.map(o => {
      const s = byId[o.id];
      const dn = C.dayName(o, t);
      return el('button.adventure-card.season-card' + (dn ? '.its-day' : ''), { type: 'button', dataset: { season: s.id }, style: { '--ev-a': s.c[0] },
        'aria-label': s.name + 'の ぼうけん。' + (dn ? 'きょうは ' + dn + '。' : '') + C.text(o.end) + 'まで。' + C.leftText(o, t) + '。' + newsOf(o, t),
        // left on the screen past midnight, a card may be for an event that is over
        onclick(){ Sound.sfx.tap(); if (today() !== t && !isLive(s.id)) Home.render(); else start(s.id); } },
        el('span.icon', { 'aria-hidden': 'true' }, iconOf(s)),
        el('span.copy', null, el('b', { text: s.name + 'の ぼうけん' }), dayChip(o, t),
          el('small.ev-until', null, C.text(o.end) + 'まで', el('span.ev-left' + (o.end - t <= 2 ? '.soon' : ''), { text: C.leftText(o, t) })),
          el('small', { text: newsOf(o, t) })),
        tally(o), el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
    })));
    if (up){
      const s = byId[up.id];
      box.append(el('button.event-next', { type: 'button', dataset: { next: s.id },
        'aria-label': 'つぎの イベントは ' + s.name + '。' + C.text(up.start) + 'から。カレンダーを みる',
        onclick(){ Sound.sfx.tap(); openList('home'); } },
        el('span.ev-cal', { text: '🗓️', 'aria-hidden': 'true' }),
        el('span.ev-next-text', null, 'つぎは ', el('span.ev-mini', { 'aria-hidden': 'true' }, iconOf(s)), el('b', { text: s.name }),
          ' ', el('span.ev-date', { text: C.text(up.start) + 'から' }), el('span.ev-left', { text: C.untilText(up, t) })),
        el('span.arrow', { text: '▶', 'aria-hidden': 'true' })));
    }
    return box;
  }
  /** the same, for 🔊 on the home screen */
  function homeSpeech(){
    const t = today(), on = C.allLive(t), up = C.upcoming(t);
    return on.map(o => (C.dayName(o, t) ? '今日は、' + C.dayName(o, t) + 'だよ！' : '') + '今、' + byId[o.id].name + 'のイベントだよ。' + C.leftSay(o, t)).join('')
      + (up ? '次のイベントは、' + byId[up.id].name + '。' + C.text(up.start) + 'からだよ。' : '');
  }
  /** the decorations of finished seasons, for the island to draw */
  const decorations = () => LIST.filter(s => Store.season(s.id) > 0).map(s => Object.assign({ id: s.id }, s.deco));

  /* ---------------- screens ---------------- */
  let node, titleEl, pipsEl, promptEl, hintEl, boardEl, choicesEl, listEl, endEl, playEl;
  let run = null, timers = [], instant = false;
  function later(fn, ms){
    if (instant){ if (UI.currentName() === 'season') fn(); return; }
    const id = setTimeout(() => { timers = timers.filter(x => x !== id); whenShown(() => { if (UI.currentName() === 'season') fn(); }); }, ms);
    timers.push(id);
  }
  function stop(){ timers.forEach(clearTimeout); timers = []; }

  function build(){
    if (node) return node;
    titleEl = el('h2', { text: 'きせつの イベント' });
    pipsEl = el('div.pips.ss-pips');
    promptEl = el('div.ss-prompt', { role: 'status', 'aria-live': 'polite' });
    boardEl = el('div.ss-board');
    // grown to fill its room like a question's board, and re-fitted as it changes
    UI.watchFit(boardEl);
    choicesEl = el('div.ss-choices');
    listEl = el('div.ss-list', { hidden: true });
    endEl = el('div.ss-end', { hidden: true });
    // the same 💡 strip as the lessons, under the question instead of tacked onto it
    hintEl = el('div.feedback.hint.ss-hint', { hidden: true });
    playEl = el('div.ss-play', { hidden: true }, promptEl, hintEl, boardEl, choicesEl);
    /* ← in the middle of the questions asks first, as the lessons do */
    const backBtn = el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
      onclick(e){ Sound.sfx.tap(); if (backGuard.press(e, !!run && !!run.q && !playEl.hidden)) leave(); } }, '←');
    let hintWas = null, sayWas = '';
    backGuard = UI.backAsk(backBtn, on => {
      if (on){ hintWas = hintText; sayWas = hintSay; showHint('おわりに する？ もういちど おしてね'); }
      else if (hintText === 'おわりに する？ もういちど おしてね') showHint(hintWas, sayWas);
    });
    node = el('div#season', null,
      el('div.topbar', null,
        backBtn,
        titleEl, pipsEl, speakBtn(() => run && run.q ? run.q.say + (hintText && !run.q.solved ? hintSay : '') : run && run.endSay ? run.endSay : listSpeech())),
      listEl, playEl, endEl);
    return UI.register('season', node);
  }
  function leave(){
    stop();
    const from = run && run.from;
    run = null;
    if (from === 'island') StickerWorld.open();
    else { returnHome(); }
  }

  const listSpeech = () => '季節のイベントだよ。' + homeSpeech() + '遊びたいイベントを、選んでね。';
  /** the iPad woke, or a card was pressed, on another day than the list was drawn: draw it again */
  let listDay = null;
  function newDay(){
    if (UI.currentName() !== 'season' || !listEl || listEl.hidden || listDay === today()) return false;
    openList(run && run.from);
    return true;
  }
  /** the year's events: what is on (and until when), the next one, then the rest in order */
  function openList(from){
    build(); stop(); run = { from: from || 'home' };
    titleEl.textContent = '🗓️ きせつの イベント';
    clear(pipsEl);
    listEl.hidden = false; playEl.hidden = true; endEl.hidden = true;
    clear(listEl); listEl.scrollTop = 0;
    const t = listDay = today(), on = C.allLive(t);
    const later = LIST.filter(s => !on.some(o => o.id === s.id)).map(s => C.next(s, t)).sort((a, b) => a.start - b.start || a.end - b.end);
    const card = (o, kind) => {
      const s = byId[o.id], can = kind === 'now' || open(s), have = Store.eventStickers(o.id, o.year).length;
      return el('button.ss-season' + (kind === 'now' ? '.now' : '') + (kind === 'next' ? '.next' : '') + (can ? '' : '.later'), {
        type: 'button', disabled: !can, dataset: { season: s.id }, style: { '--ev-a': s.c[0] },
        'aria-label': s.name + '。' + s.about + '。' + (kind === 'now' ? C.text(o.end) + 'まで。' + C.leftText(o, t) + '。げんてい シール ' + have + 'まい' : C.text(o.start) + 'から')
          + (can && kind !== 'now' ? '。もんだいは いま あそべるよ' : ''),
        onclick(){ Sound.sfx.tap(); if (!newDay()) start(s.id, run.from); } },
        s.place ? el('span.ev-place', { text: s.place }) : null,
        el('span.ss-season-icon', { 'aria-hidden': 'true' }, iconOf(s)),
        el('b', { text: s.name }), kind === 'now' ? dayChip(o, t) : null,
        el('span.ev-day', { text: C.span(o.first, o.last) }),
        el('span.ev-about', { text: s.about }),
        kind === 'now' ? el('small.ev-until', null, C.text(o.end) + 'まで', el('span.ev-left' + (o.end - t <= 2 ? '.soon' : ''), { text: C.leftText(o, t) }))
          : el('small.ev-until', null, 'イベントは ' + C.text(o.start) + 'から', kind === 'next' ? el('span.ev-left', { text: C.untilText(o, t) }) : null),
        kind === 'now' ? tally(o) : can ? el('small.ev-play', { text: '▶ もんだいは あそべるよ' }) : null);
    };
    if (on.length) listEl.append(el('h3.ev-head', { text: '🎉 いま やって いるよ' }), ...on.map(o => card(o, 'now')));
    if (later.length) listEl.append(el('h3.ev-head', { text: '⏭️ つぎの イベント' }), card(later[0], 'next'));
    if (later.length > 1) listEl.append(el('h3.ev-head', { text: '🗓️ その あと' }), ...later.slice(1).map(o => card(o, 'after')));
    UI.show('season');
    Sound.say(listSpeech(), { delay: 140 });
  }

  function start(id, from){
    const s = byId[id];
    if (!s) return;
    build(); stop();
    /* whether it is on, and which day it is, are settled here: five questions begun
       on the last evening still give their sticker after midnight */
    const day = today();
    run = { s, from: from || (run && run.from) || 'home', i: 0, q: null, wrong: 0, berry: false, first: Store.season(id) === 0,
      day, turn: C.live(s, day) };
    clear(titleEl); titleEl.append(el('span.ev-title-icon', { 'aria-hidden': 'true' }, iconOf(s)), ' ' + s.name + 'の ぼうけん');
    listEl.hidden = true; endEl.hidden = true; playEl.hidden = false;
    clear(pipsEl);
    for (let i = 0; i < N; i++) pipsEl.append(el('div.pip'));
    UI.show('season');
    ask();
  }

  /** a question whose answer is not the one it had last time round: an event is played on
      three days and more. Some numbers are the event's own (7 山笠, 15 おだんご) and stay */
  const lastAns = {};
  function draw(id, i){
    const key = id + i;
    let q = QUESTIONS[id][i]();
    for (let n = 0; n < 60 && q.ans === lastAns[key] && !q.take; n++) q = QUESTIONS[id][i]();
    lastAns[key] = q.ans;
    return q;
  }
  function ask(){
    const s = run.s;
    run.wrong = 0;
    run.q = draw(s.id, run.i);
    $$('.pip', pipsEl).forEach((p, i) => { p.classList.toggle('now', i === run.i); p.classList.toggle('done', i < run.i); });
    promptEl.textContent = run.q.text;
    showHint(null);
    clear(boardEl); boardEl.append(run.q.board);
    clear(choicesEl);
    if (run.q.take) setupTake();
    else run.q.choices.forEach(v => choicesEl.append(el('button.btn.choice.ss-choice' + (run.q.pictures ? '.pic' : ''), {
      type: 'button', dataset: { v: String(v) }, 'aria-label': FestivalArt.nameOf(v),
      onclick(e){ pick(v, e.currentTarget); } }, FestivalArt.node(v))));
    Sound.say(run.q.say, { delay: 160 });
  }

  /* 節分: the beans are taken one at a time into the ます, and one can be put back */
  function setupTake(){
    const { pile, box, count, countSay } = run.q.take;
    const tally = () => $$('.ss-bean', box).length;
    $$('.ss-bean', pile).forEach(b => b.addEventListener('click', () => {
      if (!run || !run.q || run.q.solved) return;
      (b.parentNode === pile ? box : pile).append(b);
      // 「いま 4こ だよ」was true of the ます before this one moved
      showHint(null);
      Sound.sfx.count(Math.max(0, tally() - 1));
      if (b.parentNode === box) Sound.say(countUpKana(tally()), { delay: 0, rate: 1.08 });
    }));
    choicesEl.append(el('button.btn.btn-accent.ss-done', { type: 'button', text: 'できた！',
      onclick(e){ if (!run || !run.q || run.q.solved || UI.echo()) return; const n = tally(); if (n === run.q.ans) right(e.currentTarget); else miss(e.currentTarget, 'いま ' + count(n) + ' だよ。', '今、' + countSay(n) + 'だよ。'); } }));
  }

  function pick(v, btn){
    if (!run || !run.q || run.q.solved || UI.echo()) return;
    if (v === run.q.ans) return right(btn);
    miss(btn);
  }

  function right(btn){
    const q = run.q;
    q.solved = true;
    if (q.show) q.show();
    Sound.sfx.correct();
    if (btn) btn.classList.add('correct');
    const box = $('.ss-q', boardEl);
    if (box){ clear(box); box.append(FestivalArt.node(q.ans)); box.classList.add('filled'); }
    $$('.ss-choice', choicesEl).forEach(b => { b.disabled = true; });
    if (q.eq) boardEl.append(el('div.eq.ss-eq', null, String(q.eq[0]), el('span.op', { text: q.eq[1] }), String(q.eq[2]),
      el('span.op', { text: '＝' }), el('span.box.filled', { text: String(q.ans) })));
    UI.bigMark('◯');
    Sound.say(typeof q.ans === 'number' ? 'そう！' + numKana(q.ans) + '！' : 'そう！', { delay: 60 });
    later(() => { run.i++; if (run.i < N) ask(); else finish(); }, 1400);
  }

  function miss(btn, text, say){
    run.wrong++;
    Sound.sfx.wrong();
    if (btn){
      btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
      // a shake, then back to plain, as in the lessons: a pink choice left behind
      // made the last white one the answer without counting
      later(() => btn.classList.remove('wrong'), 460);
    }
    const q = run.q;
    if (q.take){ showHint(text || q.hint[0], (say || '') + q.hint[1]); Sound.say((say || '') + q.hint[1], { delay: 60 }); return; }
    showHint(q.hint[0], q.hint[1]);
    if (run.wrong === 1){
      if (q.show) q.show();
      if (q.countables) makeCountable(q.countables(), q.countFrom || 0);
      if (q.pattern) q.pattern().forEach((group, i) => group.forEach(n => n.classList.add('ss-unit', i ? 'again' : 'once')));
    }
    /* after a few, the right one is pointed at — never pressed for the child */
    if (run.wrong >= 3){
      const b = $$('.ss-choice', choicesEl).find(x => x.dataset.v === String(q.ans));
      if (b){ b.classList.remove('ss-point'); void b.offsetWidth; b.classList.add('ss-point'); }
    }
    Sound.say(q.hint[1], { delay: 60 });
  }

  // hintSay: how the line on show is said — 🔊 reads the question and then the hint, as the book does
  let hintText = null, hintSay = '', backGuard = null;
  function showHint(text, say){
    hintText = text || null; hintSay = text && say || '';
    paintHint(hintEl, text);
  }

  /** the board becomes something to count with a finger, starting after `from` */
  function makeCountable(nodes, from){
    let n = from;
    nodes.forEach(x => {
      x.classList.add('ss-countable');
      x.addEventListener('click', () => {
        if (x.classList.contains('ss-counted')) return;
        n++;
        x.classList.add('ss-counted');
        x.append(el('span.ctag', { text: String(n) }));
        Sound.sfx.count(n - from - 1);
        Sound.say(countUpKana(n), { delay: 0, rate: 1.08 });
      });
    });
  }

  function finish(){
    const s = run.s;
    const firstTime = Store.season(s.id) === 0;
    Store.finishSeason(s.id);
    const berry = Store.earnBerry();
    Store.earnSugoroku();
    run.q = null;
    playEl.hidden = true; endEl.hidden = false;
    $$('.pip', pipsEl).forEach(p => { p.classList.remove('now'); p.classList.add('done'); });
    /* the limited sticker: for finishing, one a day, while the event is on */
    /* 「もういちど」begun last night with that day's sticker already won, and finished this
       morning, is today's: it was refused as yesterday's. So is one begun the evening before
       the event opened. */
    const nowDay = today();
    if (nowDay > run.day && (!run.turn || (nowDay <= run.turn.end && Store.eventGivenOn(s.id, run.turn.year, run.day)))){
      run.turn = run.turn || C.live(s, nowDay); run.day = nowDay;
    }
    const o = run.turn, key = o ? Store.giveEventSticker(s.id, o.year, run.day) : '';
    const mon = key ? PokemonStickers.reward(key) : null, have = o ? Store.eventStickers(s.id, o.year).length : 0;
    const more = o && o.end > run.day;
    const next = C.next(s, run.day);
    let news, newsSay;
    if (key && have === 3){ news = 'げんてい シールが 3まい そろったよ！'; newsSay = '限定シールが、3まい、そろったよ！'; }
    else if (key && more && o.end - run.day < 3 - have){            // fewer days than stickers: only the next one is promised
      news = 'また あした あそぶと もう 1まい もらえるよ　' + C.text(o.end) + 'まで';
      newsSay = 'また明日遊ぶと、もう一まい、もらえるよ。';
    }
    else if (key && more){ news = 'また べつの ひに あそぶと つぎの シールが もらえるよ（あと ' + (3 - have) + 'まい）　' + C.text(o.end) + 'まで';
      newsSay = 'また別の日に遊ぶと、次のシールが、もらえるよ。'; }
    else if (key){ news = 'きょうで おしまい。つづきは また らいねん！'; newsSay = 'イベントは、今日でおしまい。続きは、また来年ね。'; }
    else if (o && have === 3){ news = 'げんてい シールは 3まい そろって いるよ'; newsSay = '限定シールは、3まい、そろっているよ。'; }
    else if (o){ news = more ? 'きょうの シールは もう もらったよ。また べつの ひに あそぼうね' : 'きょうの シールは もう もらったよ';
      newsSay = '今日のシールは、もう、もらったよ。'; }
    else { news = 'げんてい シールは ' + C.text(next.start) + 'から もらえるよ'; newsSay = '限定シールは、' + C.text(next.start) + 'から、もらえるよ。'; }
    clear(endEl);
    endEl.append(...[
      key ? el('div.ev-reward.came', null, PokemonStickers.artwork(key), el('b', { text: mon.name + 'の げんてい シール！' }))
        : pic('div.ss-end-deco', s.deco.e),
      el('div.ss-end-title', { text: firstTime ? 'しまに ' + s.deco.name + 'を かざったよ！' : s.name + 'の ぼうけん、5もん できたね！' }),
      o ? tally(o) : null,
      el('div.ss-end-news.ev-news', { text: news }),
      el('div.ev-about', { text: '💡 ' + s.name + 'は、' + s.about }),
      berry ? el('div.ss-end-news', { text: '🍓 きのみを 1こ もらったよ' }) : null,
      el('div.ss-end-actions', null,
        key ? el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); run = null; StickerWorld.open(key); } }, '🏡 しまに おく')
          : el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); stop(); run = null; StickerWorld.open(); } }, '🏡 しまを みる'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); start(s.id); } }, '🔄 もういちど'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); leave(); } }, run.from === 'island' ? '← しまに もどる' : '🏠 ホーム'))
    ].filter(Boolean));
    UI.confetti(key ? 80 : 40);
    Sound.sfx.finish();
    if (key) setTimeout(() => Sound.sfx.star(2), instant ? 0 : 900);
    run.endSay = (key ? mon.name + 'の、限定シールを、もらったよ！' : '') + (firstTime ? '島に、' + s.deco.name + 'を、飾ったよ！' : key ? '' : '五問、できたね！')
      + newsSay + (berry ? '木の実を、一つもらったよ。' : '');
    Sound.say(run.endSay, { delay: 300 });
  }

  /* ---------------- the sticker book and the parent page ---------------- */
  /** the turn whose stickers are to be had now, or else next */
  const turnOf = (s, t) => C.live(s, t) || C.next(s, t);
  /** for the book's close-up: which event, when, and the way there */
  function stickerInfo(key){
    const r = /^event:/.test(String(key)) ? PokemonStickers.reward(key) : null, s = r && r.event && byId[r.event.id];
    if (!s) return null;
    const t = today(), o = turnOf(s, t), on = C.live(s, t), out = Store.hasOwnedSticker(key);
    /* today's sticker already won: five more questions would bring nothing, so it does not
       send the child off to them */
    if (on && !out && !canWin(on, t)){
      /* one a day, in order: this one tomorrow, or after the ones before it, or no longer this year */
      const wait = r.event.n - Store.eventStickers(on.id, on.year).length + 1, again = on.end >= t + wait;
      return { state: 'none', name: s.name, step: r.event.n,
        text: 'きょうの シールは もう もらったよ。' + (again ? (wait > 1 ? 'まえの シールの つぎに ' : 'また あした ') + '「' + s.name + '」で あえるよ。' + C.text(on.end) + 'まで' : 'この シールは らいねん あえるよ'),
        say: '今日のシールは、もう、もらったよ。' + (again ? (wait > 1 ? '前のシールの次に、会えるよ。' : 'また明日、会えるよ。') + C.leftSay(on, t) : 'このシールは、来年会えるよ。'),
        go: 'イベントを みる', open: () => openList('home') };
    }
    return { state: out ? 'out' : 'none', name: s.name, step: r.event.n,
      text: on ? 'いま やって いる「' + s.name + '」の イベントで あえるよ。' + C.text(on.end) + 'まで' : '「' + s.name + '」の イベントで あえるよ。つぎは ' + C.text(o.start) + 'から',
      say: on ? '今やっている、' + s.name + 'のイベントで、会えるよ。' + C.leftSay(on, t) : s.name + 'のイベントで、会えるよ。次は、' + C.text(o.start) + 'からだよ。',
      go: on ? 'あそびに いく' : 'イベントを みる', open: () => { if (on) start(s.id, 'home'); else openList('home'); } };
  }
  /** three to an event, in the order of the year; the newest year's is the one shown */
  function collection(){
    const t = today();
    let got = 0;
    const rows = LIST.map(s => ({ s, o: turnOf(s, t) })).sort((a, b) => a.o.start - b.o.start).map(({ s, o }) => {
      const on = C.live(s, t);
      return el('div.ev-row' + (on ? '.now' : ''), { dataset: { event: s.id }, style: { '--ev-a': s.c[0] } },
        el('div.ev-row-head', null, el('span.ev-mini', { 'aria-hidden': 'true' }, iconOf(s)), el('b', { text: s.name }),
          el('small', { text: on ? (Store.eventGivenOn(on.id, on.year, t) ? 'きょうは もらったよ　' : 'いま！ ') + C.text(on.end) + 'まで' : C.text(o.start) + 'から' })),
        el('div.ev-row-stickers', null, [0, 1, 2].map(i => {
          const years = Store.eventStickerYears(s.id, i), out = years.length > 0;
          if (out) got++;
          const key = 'event:' + s.id + ':' + (out ? years[years.length - 1] : o.year) + ':' + i;
          return el('button.ev-collectible.' + (out ? 'out' : 'none'), { type: 'button', dataset: { stickerKey: key },
            'aria-label': (out ? PokemonStickers.reward(key).name : 'まだ あっていない ポケモン') + '　' + s.name + '　' + (i + 1) + 'まいめ',
            onclick(){ Sound.sfx.tap(); Book.showDetail(key); } },
            PokemonStickers.artwork(key, { silhouette: !out }));
        })));
    });
    return el('section.event-collection', { 'aria-label': 'きせつの げんてい シール' },
      el('h3', { text: '🗓️ きせつの げんてい シール　' + got + '／' + (LIST.length * 3) }),
      el('p', { text: 'イベントの あいだに 5もん やると 1にち 1まい もらえるよ。まにあわなくても らいねん また あえるよ。' }),
      el('div.ev-rows', null, rows));
  }
  /** the way to them from the top of the book, where they are two screens down */
  function collectionLink(){
    const got = LIST.reduce((n, s) => n + [0, 1, 2].filter(i => Store.eventStickerYears(s.id, i).length).length, 0);
    return el('button.btn.ev-book-link', { type: 'button', onclick(e){
      Sound.sfx.tap();
      const box = e.currentTarget.closest('.book'), to = $('.event-collection', box);
      if (to) box.scrollTop += to.getBoundingClientRect().top - box.getBoundingClientRect().top;
    } }, el('span', { text: '🗓️', 'aria-hidden': 'true' }), el('b', { text: 'きせつの げんてい シール' }), el('span', { text: got + '／' + (LIST.length * 3) + 'まい' }), el('span', { text: '▼', 'aria-hidden': 'true' }));
  }
  function parentSummary(){
    const t = today(), num = n => { const p = C.partsOf(n); return p.m + '/' + p.d; };
    const rows = LIST.map(s => turnOf(s, t)).sort((a, b) => a.start - b.start);
    return el('section.section.event-parent', null,
      el('h3', { text: '季節のイベント（期間限定シール）' }),
      el('p', { text: '行事の約1週間前から約1週間後まで開催します。期間中に5問を最後まで終えると、限定シールが1日1枚、1つのイベントで3枚までもらえます（まちがえても、ヒントを使っても、もらえます）。期間が過ぎても問題は遊べ、シールは翌年また手に入ります。このシールは2周目のひらき方・宝箱・全クリアには数えません。' }),
      el('details.lab-parent-more', null,
        el('summary', { text: 'これから1年の予定' }),
        el('ul.event-dates', null, rows.map(o => {
          const s = byId[o.id];
          return el('li', { text: s.name + '：' + num(o.start) + '〜' + num(o.end) + '（行事の日 ' + num(o.first) + (o.first === o.last ? '' : '〜' + num(o.last)) + '）'
            + (o.start <= t ? '　開催中・シール ' + Store.eventStickers(o.id, o.year).length + '/3' : '') });
        }))));
  }

  return {
    LIST, current, isLive, waiting, special, newDay, collectionLink, open, homeCard, homeSpeech, collection, stickerInfo, parentSummary, decorations, openList, start, build,
    /** today, on the same clock as the seasons (a test can fix it) */
    date: () => now(),
    get state(){ return run && run.s ? { id: run.s.id, i: run.i, wrong: run.wrong, ans: run.q ? run.q.ans : null,
      done: !endEl.hidden } : null; },
    _test: {
      at(dateText){ clock = dateText ? new Date(dateText).getTime() : null; },
      instant(on){ instant = !!on; },
      /** answer the current question rightly (by tapping, as a child would) */
      answer(){
        const q = run && run.q;
        if (!q) return false;
        if (q.take){
          const { pile, box } = q.take;
          while ($$('.ss-bean', box).length < q.ans) $('.ss-bean', pile).click();
          $('.ss-done', choicesEl).click();
          return true;
        }
        const b = $$('.ss-choice', choicesEl).find(x => x.dataset.v === String(q.ans));
        if (b) b.click();
        return !!b;
      },
      wrong(){
        const q = run && run.q;
        if (!q) return false;
        if (q.take){ $('.ss-done', choicesEl).click(); return true; }
        const b = $$('.ss-choice', choicesEl).find(x => x.dataset.v !== String(q.ans));
        if (b) b.click();
        return !!b;
      },
      stop
    }
  };
})();
