/* ===========================================================
   00 — readings for the device voice
   =========================================================== */
'use strict';

/* A line with no recording is read by the device's own voice, and that voice guesses
   at readings. Heard on Kyoko and Eddy:「木の実に」→ きのじつに,「三角」→ みすみ,「通って」→ かよって,
  「塗れた」→ まみれた,「何時かな」→ いつかな,「金の」→ かねの,「じゅうよんは、」with
   は as ハ, and「ますはちこ」as ますわちこ. The lines themselves stay in kanji — they
   are also the keys of the recorded voices, and kanji is what gives a sentence its
   phrasing — and only the words that go wrong are respelled here, on the way to the
   device voice. Nothing on screen and no recorded line passes through this.

   To add one: make the pattern carry enough of the neighbouring text that it cannot
   hit another word, and add a line to the readings test in tools/test-voices.cjs. */
const HOUR_KANJI = { いち: '一', に: '二', さん: '三', よ: '四', ご: '五', ろく: '六', しち: '七', はち: '八', く: '九', じゅう: '十', じゅういち: '十一', じゅうに: '十二' };
const CUP_KANJI = { に: '二', よん: '四', ご: '五', なな: '七', きゅう: '九' };
const YOMI = [
  /* --- whole words --- */
  [/木の実/g, 'きのみ'], [/初日の出/g, 'はつひので'], [/背比べ/g, 'せいくらべ'],
  [/長四角/g, 'ながしかく'], [/三角/g, 'さんかく'], [/色板/g, 'いろいた'], [/金色/g, 'きんいろ'], [/金の/g, 'きんの'],
  [/一番上/g, 'いちばんうえ'], [/水筒/g, 'すいとう'], [/筒/g, 'つつ'],
  [/場所/g, 'ばしょ'], [/場面/g, 'ばめん'], [/長押し/g, 'ながおし'],
  /* --- 何 and kanji numbers with a counter --- */
  [/何匹/g, 'なんびき'], [/何本/g, 'なんぼん'], [/何枚/g, 'なんまい'], [/何こ/g, 'なんこ'],
  [/何時/g, 'なんじ'], [/何の/g, 'なんの'],
  [/十(?:個|こ)/g, 'じゅっこ'], [/十本/g, 'じゅっぽん'],
  [/一マス/g, 'ひとマス'], [/二マス/g, 'ふたマス'],
  /* --- verbs read as another verb --- */
  [/開け/g, 'あけ'], [/通(?=[っらりるれ])/g, 'とお'], [/塗(?=[らりるれろっ])/g, 'ぬ'],
  [/足(?=[さしすせそ])/g, 'た'], [/写(?=[っさしすせそらりるれ])/g, 'うつ'], [/登(?=[っらりるれ])/g, 'のぼ'],
  [/描(?=[いかきくけこ])/g, 'か'], [/離れ/g, 'はなれ'],
  /* --- one kanji, several readings --- */
  [/([のと隣]、?)間(?!違)/g, '$1あいだ'], [/(^|[^最前])後に/g, '$1あとに'], [/(^|[^靴])下に/g, '$1したに'],
  [/端(?=[をかっ])/g, 'はし'], [/丸(?=[をがは])/g, 'まる'], [/([のた])日(?=[はにの])/g, '$1ひ'],
  [/数だけ/g, 'かずだけ'],
  // 〜こ分・いくつ分, but not 自分・半分・十分, nor 分ける・分かる
  [/([こつい匹])分(?![かけ])/g, '$1ぶん'],
  /* --- は and へ: the particle, and the sound ---
     は becomes わ only after the words it was misread on. Respelling it everywhere
     breaks other lines:「多いのわ、どれ」is read たいのわ. */
  [/はなまる/g, 'ハナマル'], [/はね返/g, '跳ね返'], [/はめ(?=[よてるた])/g, 'ハメ'],
  [/はなそう/g, '話そう'], [/おはな(?!し)/g, 'お花'], [/おはし/g, 'お箸'], [/、はりを/g, '、針を'], [/おはじき/g, 'オハジキ'], [/(じゅういち|じゅうに|じゅう|いち|に|さん|よ|ご|ろく|しち|はち|く)じはん/g, (m, h) => HOUR_KANJI[h] + '時半'],
  [/じはん/g, 'じ半'],
  [/はっ(?=[こぴぽぱか])/g, 'ハッ'],
  [/はち(?=[、。！？はにのとでだもをこまひわじふ]|ばん|が(?!う)|から|より|$)/g, 'ハチ'],
  [/(に|よん|ご|なな|きゅう)はい(?=[。、！？ぶ]|$)/g, (m, n) => CUP_KANJI[n] + '杯'],
  [/([0-9０-９])は(?![いちっ])/g, '$1わ'], [/(^|[、。！？う])には(?=[、？?]|$)/g, '$1にわ'],
  [/(いち|さん|よん|ご|ろく|なな|ハチ|きゅう|じゅう|れい|ぴょん|ざん|だち|にち|いろいた)は(?=[、？?]|$)/g, '$1わ'], [/へ(?=、|帰|戻|行)/g, 'え']
];

/* Digits written straight onto a kana counter are read one by one:「2にん」ににん,
  「7がつ」なながつ,「8個」はちこ. */
const DIGIT_COUNTERS = {
  'こ': koKana, '個': koKana,
  'ひき': hikiKana, 'びき': hikiKana, 'ぴき': hikiKana, '匹': hikiKana,
  'ほん': honKana, 'ぼん': honKana, 'ぽん': honKana,
  'ふさ': n => countKana(COUNTERS.fusa.say, n, 'ふさ'),
  'にん': n => ({ 1: 'ひとり', 2: 'ふたり', 4: 'よにん' })[n] || (n % 10 === 4 ? numKana(n - 4) + 'よにん' : numKana(n) + 'にん'),
  'がつ': n => ({ 4: 'し', 7: 'しち', 9: 'く' }[n] || numKana(n)) + 'がつ',
  'にち': n => ({ 1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか',
    8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 17: 'じゅうしちにち', 19: 'じゅうくにち', 20: 'はつか',
    24: 'にじゅうよっか', 27: 'にじゅうしちにち', 29: 'にじゅうくにち' })[n] || numKana(n) + 'にち'
};
// but not「3こたえ」
const DIGIT_COUNTER = /(^|[^0-9０-９])([0-9０-９]{1,2})(こ(?!たえ|れ|ん)|個|匹|[ひびぴ]き|[ほぼぽ]ん|ふさ|にん|がつ|にち)/g;
const halfWidth = s => s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
// twice:「12がつ15にち」shares the character between its two counters
const digitCounters = s => [0, 1].reduce(t => t.replace(DIGIT_COUNTER,
  (m, before, n, c) => before + (c === 'にち' && halfWidth(n) === '1' && before !== 'つ' ? 'いちにち'   // 「1にち 1まい」, not 1がつ1にち
    : DIGIT_COUNTERS[c](Number(halfWidth(n))))), s);

/* ---- signs, a bare 0 and counted digits, for every voice ----
   A line that is also shown on the screen can carry the signs themselves:「3 ＋ 2 ＝ 5。」.
   A voice reads those as プラス and イコール, or not at all — the recordings had dropped
   every −, so「答えは、5−1だよ」said「ご、いちだよ」. In 算数 it is「3たす2は5」, and 0 is「れい」.
   「6こ」and「10ぽん」were recorded as ろくこ and じゅうぽん,「8・9」as はってんきゅう. */
const MATH_NUM = '[0-9０-９]{1,2}';
const MATH_SUM = new RegExp('(' + MATH_NUM + ') *([＋+−－]) *(' + MATH_NUM + ')(?: *[＝=] *(' + MATH_NUM + ')?)?', 'g');
const MATH_SIGN = { '＋': 'たす', '+': 'たす', '−': 'ひく', '－': 'ひく' };
const BARE_ZERO = /(^|[^0-9０-９.．])[0０](?![0-9０-９.．]| *(?:こ|個|ひき|匹|ほん|本|まい|枚|だい|台|さつ|冊|ふさ|わ|にん|人|かい|回|ます|マス|もん|問|ほ|歩|はい|杯))/g;
function mathYomi(text){
  const kana = d => numKana(Number(halfWidth(d)));
  return digitCounters(String(text))
    .replace(/([0-9０-９]) *[〜～] *(?=[0-9０-９])/g, '$1から')
    .replace(/([0-9０-９]) *・ *(?=[0-9０-９])/g, '$1、')
    .replace(MATH_SUM, (m, a, op, b, ans) => kana(a) + '、' + MATH_SIGN[op] + '、' + kana(b) + (/[＝=]/.test(m) ? 'は' + (ans ? '、' + kana(ans) : '') : ''))
    .replace(/([＋−－])（(?:たす|ひく)）/g, '$1')
    .replace(/([＋−－])([0-9０-９]{1,2})/g, (m, op, n) => MATH_SIGN[op] + kana(n))
    .replace(/([＋−－])は */g, (m, op) => MATH_SIGN[op] + 'は、')
    .replace(/[＋−－]/g, op => MATH_SIGN[op])
    .replace(BARE_ZERO, '$1れい');
}

/** the same sentence, spelled so that the device voice reads it right */
function yomi(text){
  let s = String(text)
    // a space beside a digit cuts the particle off its word:「5 は 4 と 1」
    .replace(/([0-9０-９]) +(?=[぀-ヿ㐀-鿿])/g, '$1')
    .replace(/([぀-ヿ㐀-鿿]) +(?=[0-9０-９])/g, '$1');
  s = digitCounters(s);
  for (const [re, to] of YOMI) s = s.replace(re, to);
  return s;
}
