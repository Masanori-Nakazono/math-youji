/* ===========================================================
   88 — the year's events (きせつの イベント): what is on, until when, and what is next
   =========================================================== */
'use strict';

/* Each event has its own day or days. It is on from a week before the first to a week
   after the last, and while it is on its adventure gives up to three limited stickers,
   one a day (see 89-seasons.js). Several can be on at once — 山笠 runs through 七夕,
   どんたく touches こどもの日 — because the real year is like that.

   Days that move are worked out, not typed in once a year:
     節分       the day before 立春: 2/2 in years ≡ 1 (mod 4) from 2021 to 2057, else 2/3
     中秋の名月 the National Astronomical Observatory's table (below), to 2050
     母の日・父の日・敬老の日・スポーツの日: the nth weekday of their month
   2033's 中秋 is still undecided between 9/8 and 10/7 (旧暦2033年問題); 9/8 is used.

   山笠 (7/1–15), どんたく (5/3–4) and 放生会 (9/12–18) are on the same dates every year. */
const EventCalendar = (() => {
  const TSUKIMI = { 2025: [10, 6], 2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12], 2031: [10, 1],
    2032: [9, 19], 2033: [9, 8], 2034: [9, 27], 2035: [9, 16], 2036: [10, 4], 2037: [9, 24], 2038: [9, 13], 2039: [10, 2],
    2040: [9, 21], 2041: [9, 10], 2042: [9, 28], 2043: [9, 17], 2044: [10, 5], 2045: [9, 25], 2046: [9, 15], 2047: [10, 4],
    2048: [9, 22], 2049: [9, 11], 2050: [9, 30] };
  const dayOf = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
  const partsOf = n => { const d = new Date(n * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
  /** the nth given weekday (0 = Sunday) of a month, as [month, day] */
  const nth = (y, m, week, n) => { const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return [m, 1 + (week - first + 7) % 7 + (n - 1) * 7]; };
  const setsubun = y => y >= 2021 && y <= 2057 && y % 4 === 1 ? [2, 2] : [2, 3];

  /* `day(y)`: the event's own first and last day in year y. `on(y)`: only where a week
     either side is not the sensible time — the New Year keeps the dates its すごろく board
     has always had, クリスマス ends with the old year, and getting ready for school is
     itself a season. `the(i, n)`: what its own day is called, the i-th of n, where that is
     not simply its name ('' = a time of year, or a day this app picked). `c`: the sticker frame's colours; `pat`: its pattern; `orn`: what
     hangs on its corners; `about`: a line for the child about what the day is. */
  const LIST = [
    { id: 'newyear', name: 'おしょうがつ', icon: '🎍', day: () => [[1, 1], [1, 7]], on: y => [[y - 1, 12, 26], [y, 1, 15]],
      deco: { e: '🎍', name: 'かどまつ', x: 26, y: 78 }, c: ['#d7352b', '#fff6e0', '#f2b21c'], pat: 'check', orn: ['🎍', '🌅'],
      about: 'あたらしい としを みんなで おいわいする ひ' },
    { id: 'setsubun', name: 'せつぶん', icon: '👹', day: y => [setsubun(y)],
      deco: { e: '👹', name: 'おにの おめん', x: 62, y: 60 }, c: ['#4d9a55', '#fff3c9', '#d7352b'], pat: 'check', orn: ['👹', '🍀'],
      about: 'まめを まいて「おには そと、ふくは うち」と いう ひ' },
    { id: 'valentine', name: 'バレンタイン', icon: '💝', day: () => [[2, 14]],
      deco: { e: '💝', name: 'ハートの はこ', x: 80, y: 72 }, c: ['#e0628a', '#ffe9f0', '#8a4b2e'], pat: 'dot', orn: ['💝', '🍫'],
      about: 'すきな ひとに「ありがとう」を つたえる ひ' },
    { id: 'hina', name: 'ひなまつり', icon: '🎎', day: () => [[3, 3]],
      deco: { e: '🎎', name: 'おひなさま', x: 44, y: 84 }, c: ['#ee8fae', '#fff', '#8cc77f'], pat: 'stripe', orn: ['🎎', '🌸'],
      about: 'こどもが げんきに おおきく なるように ねがう ひ' },
    { id: 'school', name: '1ねんせいの じゅんび', ribbon: 'にゅうがく', icon: '🎒', day: () => [[4, 1], [4, 10]], on: y => [[y, 3, 10], [y, 4, 10]], the: () => '',
      deco: { e: '🎒', name: 'ランドセル', x: 10, y: 66 }, c: ['#3b7fc4', '#fff6d8', '#f2b21c'], pat: 'dot', orn: ['🎒', '✏️'],
      about: 'もうすぐ しょうがっこう。わくわくの じゅんび' },
    { id: 'ohanami', name: 'おはなみ', icon: '🌸', day: () => [[3, 25], [4, 5]], the: () => '',
      deco: { e: '🌸', name: 'さくら', x: 34, y: 58 }, c: ['#f4a9c0', '#fff5f8', '#a56a43'], pat: 'dot', orn: ['🌸', '🍡'],
      about: 'さくらの はなを みんなで たのしむ とき' },
    { id: 'dontaku', name: 'どんたく', icon: 'art:shamoji', day: () => [[5, 3], [5, 4]], place: 'ふくおか',
      deco: { e: 'art:shamoji', name: 'しゃもじ', x: 20, y: 90 }, c: ['#f07b2a', '#fff4d0', '#2b9c9c'], pat: 'stripe', orn: ['art:shamoji', '🌺'],
      about: 'ふくおかの おまつり。しゃもじを たたいて まちを あるくよ' },
    { id: 'kodomo', name: 'こどもの ひ', icon: '🎏', day: () => [[5, 5]],
      deco: { e: '🎏', name: 'こいのぼり', x: 24, y: 48 }, c: ['#2f79c9', '#eaf6ff', '#d7352b'], pat: 'wave', orn: ['🎏', '🌿'],
      about: 'こどもが げんきに そだつのを おいわいする ひ' },
    { id: 'haha', name: 'ははの ひ', icon: '💐', day: y => [nth(y, 5, 0, 2)],
      deco: { e: '💐', name: 'はなたば', x: 58, y: 90 }, c: ['#d9486a', '#ffeef2', '#6aa84f'], pat: 'dot', orn: ['💐', '💗'],
      about: 'おうちの ひとに「いつも ありがとう」を つたえる ひ' },
    { id: 'toki', name: 'ときの きねんび', ribbon: 'ときの ひ', icon: '⏰', day: () => [[6, 10]],
      deco: { e: '⏰', name: 'めざましどけい', x: 6, y: 84 }, c: ['#7a66b8', '#f3efff', '#f2b21c'], pat: 'check', orn: ['⏰', '⚙️'],
      about: 'じかんを たいせつに しようと かんがえる ひ' },
    { id: 'chichi', name: 'ちちの ひ', icon: '👔', day: y => [nth(y, 6, 0, 3)],
      deco: { e: '👔', name: 'ネクタイの シャツ', x: 94, y: 88 }, c: ['#e2b01e', '#fffbe6', '#2f79c9'], pat: 'stripe', orn: ['👔', '🌻'],
      about: 'おうちの ひとに「いつも ありがとう」を つたえる ひ' },
    { id: 'yamakasa', name: 'やまかさ', icon: 'art:yama', day: () => [[7, 1], [7, 15]], the: (i, n) => i === n - 1 ? 'おいやまの ひ' : 'やまかさ', place: 'ふくおか',
      deco: { e: 'art:yama', name: 'やまかさ', x: 38, y: 70 }, c: ['#2c4f9e', '#fff', '#d7352b'], pat: 'wave', orn: ['art:yama', 'art:happi'],
      about: 'はかたの おまつり。「オイサ！」と おおきな やまを かついで はしるよ' },
    { id: 'tanabata', name: 'たなばた', icon: '🎋', day: () => [[7, 7]],
      deco: { e: '🎋', name: 'ささかざり', x: 4, y: 52 }, c: ['#2b3f80', '#eef1ff', '#f7d14a'], pat: 'star', orn: ['🎋', '⭐'],
      about: 'たんざくに ねがいごとを かいて ささに かざる ひ' },
    { id: 'natsu', name: 'なつまつり', icon: '🏮', day: () => [[8, 1]], the: () => '',
      deco: { e: '🏮', name: 'ちょうちん', x: 74, y: 38 }, c: ['#e5533d', '#fff2d6', '#2b3f80'], pat: 'stripe', orn: ['🏮', '🎆'],
      about: 'よみせや はなびを たのしむ なつの おまつり' },
    { id: 'obon', name: 'おぼん', icon: '🍉', day: () => [[8, 13], [8, 16]],
      deco: { e: '🍉', name: 'すいか', x: 88, y: 80 }, c: ['#5a8f4d', '#f7ffe9', '#8a5ab0'], pat: 'check', orn: ['🏮', '🍉'],
      about: 'ごせんぞさまを おむかえして「ありがとう」を する とき' },
    { id: 'houjouya', name: 'ほうじょうや', icon: 'art:chanpon', day: () => [[9, 12], [9, 18]], place: 'ふくおか',
      deco: { e: 'art:chanpon', name: 'ちゃんぽん', x: 32, y: 94 }, c: ['#4a94b8', '#f0fbff', '#e4574f'], pat: 'wave', orn: ['art:chanpon', 'art:ohajiki'],
      about: 'はこざきぐうの おまつり。いきものの いのちを たいせつに する ひ' },
    { id: 'tsukimi', name: 'おつきみ', icon: '🎑', day: y => [TSUKIMI[y] || [9, 20]],
      deco: { e: '🎑', name: 'おつきみだんご', x: 68, y: 94 }, c: ['#3c4a7a', '#fff8dc', '#e6c04a'], pat: 'star', orn: ['🎑', '🐇'],
      about: 'まるい おつきさまを みて おだんごを そなえる よる' },
    { id: 'keirou', name: 'けいろうの ひ', icon: '🍵', day: y => [nth(y, 9, 1, 3)],
      deco: { e: '🍵', name: 'おちゃ', x: 54, y: 78 }, c: ['#8a6bb0', '#faf4ff', '#6aa84f'], pat: 'wave', orn: ['🍵', '💜'],
      about: 'おじいちゃん おばあちゃんに「ありがとう」を つたえる ひ' },
    { id: 'undokai', name: 'スポーツの ひ', icon: '🏃', day: y => [nth(y, 10, 1, 2)],
      deco: { e: '🏅', name: 'メダル', x: 82, y: 92 }, c: ['#d7352b', '#fff', '#2f79c9'], pat: 'stripe', orn: ['🏅', '🚩'],
      about: 'からだを うごかして たのしむ ひ' },
    { id: 'halloween', name: 'ハロウィン', icon: '🎃', day: () => [[10, 31]],
      deco: { e: '🎃', name: 'かぼちゃの ランタン', x: 48, y: 94 }, c: ['#e87817', '#fff1dc', '#5b3a86'], pat: 'check', orn: ['🎃', '👻'],
      about: 'かそうを して おかしを もらう ひ' },
    { id: 'shichigosan', name: 'しちごさん', icon: '👘', day: () => [[11, 15]],
      deco: { e: '👘', name: 'はれぎ', x: 14, y: 78 }, c: ['#c23a4b', '#fff7e2', '#e2b01e'], pat: 'wave', orn: ['👘', '🍬'],
      about: '3さい・5さい・7さいに おおきく なったのを おいわいする ひ' },
    { id: 'xmas', name: 'クリスマス', icon: '🎄', day: () => [[12, 24], [12, 25]], on: y => [[y, 12, 17], [y, 12, 31]], the: i => i ? 'クリスマス' : 'クリスマス イブ',
      deco: { e: '🎄', name: 'クリスマスツリー', x: 71, y: 50 }, c: ['#2f8a4a', '#fff', '#d7352b'], pat: 'stripe', orn: ['🎄', '🎁'],
      about: 'ツリーを かざって プレゼントを おくる ひ' }
  ];
  const byId = Object.fromEntries(LIST.map(s => [s.id, s]));
  const WEEK = 7;

  /** one year's turn of an event: the days it is on, and its own days, as day numbers */
  function occurrence(s, y){
    const own = s.day(y), a = own[0], b = own[own.length - 1];
    const first = dayOf(y, a[0], a[1]), last = dayOf(y, b[0], b[1]);
    const on = s.on && s.on(y);
    return { id: s.id, year: y, first, last,
      start: on ? dayOf(...on[0]) : first - WEEK, end: on ? dayOf(...on[1]) : last + WEEK };
  }
  const around = (s, t) => { const y = partsOf(t).y; return [y - 1, y, y + 1, y + 2].map(v => occurrence(s, v)); };
  /** the turn that is on, on day t — or null */
  const live = (s, t) => around(s, t).find(o => t >= o.start && t <= o.end) || null;
  /** the first turn that starts after day t */
  const next = (s, t) => around(s, t).find(o => o.start > t) || null;
  /** the latest turn that has started by day t */
  const latest = (s, t) => around(s, t).filter(o => o.start <= t).pop() || null;
  /** every event on, the one that ends first in front */
  const allLive = t => LIST.map(s => live(s, t)).filter(Boolean).sort((a, b) => a.end - b.end || a.start - b.start);
  /** the next event to begin */
  const upcoming = t => LIST.map(s => next(s, t)).filter(Boolean).sort((a, b) => a.start - b.start || a.end - b.end)[0] || null;

  /* dates in words. The digits stay on the screen; the voice reads「31にち」through
     the counter readings in 00-yomi.js, so one text serves both. */
  const text = n => { const p = partsOf(n); return p.m + 'がつ' + p.d + 'にち'; };
  const span = (a, b) => { const p = partsOf(a), q = partsOf(b);
    return a === b ? text(a) : text(a) + '〜' + (p.m === q.m ? q.d + 'にち' : text(b)); };
  /** how long an event that is on has left */
  const leftText = (o, t) => o.end === t ? 'きょうまで' : o.end === t + 1 ? 'あしたまで' : 'あと ' + (o.end - t) + 'にち';
  /** how long until one begins */
  const untilText = (o, t) => o.start === t + 1 ? 'あしたから' : 'あと ' + (o.start - t) + 'にち';
  /** what day t itself is, in words, when it is one of the event's own days; else '' */
  function dayName(o, t){
    if (t < o.first || t > o.last) return '';
    const s = byId[o.id];
    return s.the ? s.the(t - o.first, o.last - o.first + 1) : s.name;
  }
  const leftSay = (o, t) => text(o.end) + 'まで。' + (o.end === t ? '今日が、最後の日だよ。' : o.end === t + 1 ? 'あしたで、おしまいだよ。' : 'あと、' + (o.end - t) + 'にち、だよ。');

  return { LIST, byId, occurrence, live, next, latest, allLive, upcoming, dayOf, partsOf, text, span, dayName, leftText, untilText, leftSay };
})();
