/* ===========================================================
   00 — utilities
   =========================================================== */
'use strict';

const $  = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

/** Tiny DOM builder. el('div.foo', {onclick}, child, 'text') */
function el(spec, props, ...kids){
  let tag = 'div', id = null, cls = [];
  const m = String(spec).match(/^([a-zA-Z0-9]*)((?:[.#][\w-]+)*)$/);
  if (m){
    if (m[1]) tag = m[1];
    (m[2].match(/[.#][\w-]+/g) || []).forEach(t => t[0] === '#' ? (id = t.slice(1)) : cls.push(t.slice(1)));
  } else tag = spec;
  const n = document.createElement(tag);
  if (id) n.id = id;
  if (cls.length) n.className = cls.join(' ');
  if (props) for (const k in props){
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'style' && typeof v === 'object'){
      for (const prop in v){
        // custom properties (--x) must go through setProperty; Object.assign silently drops them
        if (prop.charCodeAt(0) === 45 && prop.charCodeAt(1) === 45) n.style.setProperty(prop, v[prop]);
        else n.style[prop] = v[prop];
      }
    }
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'dataset') Object.assign(n.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') n.className += (n.className ? ' ' : '') + v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(4)){
    if (kid == null || kid === false) continue;
    n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return n;
}

function svg(tag, attrs, ...kids){
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (attrs) for (const k in attrs){
    const v = attrs[k];
    if (v == null || v === false) continue;
    n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(4)) if (kid != null && kid !== false) n.append(kid);
  return n;
}

const clear = n => { while (n.firstChild) n.removeChild(n.firstChild); return n; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---- random ---- */
const ri     = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick   = arr => arr[Math.floor(Math.random() * arr.length)];
const chance = p => Math.random() < p;
function shuffle(arr){
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const sample = (arr, n) => shuffle(arr).slice(0, n);
const range  = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };

/** distinct distractor numbers around `answer` inside [lo,hi] */
function distractors(answer, n, lo, hi, spread){
  const s = spread || 3, out = new Set();
  /* How many go below the answer and how many above is drawn evenly. Drawn from
     ±2 together, the answer was the middle number two times in three, and「the
     middle one」was a way to be right without counting. */
  const below = shuffle(range(Math.max(lo, answer - s), Math.min(hi, answer - 1)));
  const above = shuffle(range(Math.max(lo, answer + 1), Math.min(hi, answer + s)));
  let k = ri(0, n);
  k = Math.max(0, Math.max(n - above.length, Math.min(k, below.length)));
  below.slice(0, k).forEach(v => out.add(v));
  above.slice(0, n - k).forEach(v => { if (out.size < n) out.add(v); });
  const near = shuffle(below.concat(above));
  for (const v of near){ if (out.size >= n) break; out.add(v); }
  let guard = 0;
  while (out.size < n && guard++ < 200){ const v = ri(lo, hi); if (v !== answer) out.add(v); }
  return Array.from(out).slice(0, n);
}

/* ---- japanese number readings (for speech) ----
   The readings of a first-year classroom. 0 on its own is「れい」— 日本文教出版's guide to
   teaching the numerals:「算数の場合，一般的に0は「れい」と読ませたい」, and 教育出版's plan for
   the lesson:「ないことを「れい」といい，0と書く」. In front of a counter it stays「ゼロこ」,
   as people say it. 4, 7 and 9 are よん・なな・きゅう as numbers and in sums, and
   し・しち・く when counted up (countUpKana). */
const KANA_ONES = ['れい','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'];
function numKana(n){
  n = Math.round(n);
  if (n < 0) return String(n);
  if (n < 10) return KANA_ONES[n];
  if (n === 10) return 'じゅう';
  if (n < 20) return 'じゅう' + KANA_ONES[n - 10];
  if (n < 100){
    const t = Math.floor(n / 10), o = n % 10;
    return KANA_ONES[t] + 'じゅう' + (o ? KANA_ONES[o] : '');
  }
  return String(n);
}
/** a number in front of a counter that never changes its sound */
const numWith = (n, end) => (n === 0 ? 'ゼロ' : numKana(n)) + end;
/** One, two, three … said in order, one at a time: いち・に・さん・し・ご・ろく・しち・はち・く・じゅう,
    the way the textbooks count up. Only upwards and only to ten: counting back is
    きゅう・はち・なな, and past ten it is じゅうよん. */
const UP = { 4: 'し', 7: 'しち', 9: 'く' };
const countUpKana = n => UP[n] || numKana(n);
const KO = ['ゼロこ','いっこ','にこ','さんこ','よんこ','ごこ','ろっこ','ななこ','はっこ','きゅうこ','じゅっこ'];
/** A counter's reading past ten is the reading of its last digit: じゅう＋いっこ,
    に＋じゅっこ. Gluing the counter onto the bare number says「じゅういちこ」. */
function countKana(say, n, end){
  if (n >= 0 && n <= 10) return say[n];
  if (!(n > 10 && n < 100)) return numKana(n) + end;
  return n % 10 ? numKana(n - n % 10) + say[n % 10] : numKana(n / 10) + say[10];
}
const koKana    = n => countKana(KO, n, 'こ');
/* steps and cupfuls change their first sound with the number, and the device voice
   reads「じゅう歩」as「じゅうふ」— so both are spelled out, never left to kanji */
const PO = ['ゼロほ','いっぽ','にほ','さんぽ','よんほ','ごほ','ろっぽ','ななほ','はっぽ','きゅうほ','じゅっぽ'];
const poKana    = n => countKana(PO, n, 'ほ');
const HAI = ['ゼロはい','いっぱい','にはい','さんばい','よんはい','ごはい','ろっぱい','ななはい','はっぱい','きゅうはい','じゅっぱい'];
const haiKana   = n => countKana(HAI, n, 'はい');
const TSU = ['ゼロこ','ひとつ','ふたつ','みっつ','よっつ','いつつ','むっつ','ななつ','やっつ','ここのつ','とお'];
const tsuKana   = n => (n >= 1 && n <= 10) ? TSU[n] : koKana(n);
/* people: ひとり、ふたり、さんにん、よにん … and the one at a place, よにんめ */
const NIN = ['ゼロにん','ひとり','ふたり','さんにん','よにん','ごにん','ろくにん','ななにん','はちにん','きゅうにん','じゅうにん'];
const ninKana   = n => n <= 10 ? NIN[n] : n % 10 === 0 ? numKana(n) + 'にん' : numKana(n - n % 10) + ({ 1: 'いちにん', 2: 'ににん' }[n % 10] || NIN[n % 10]);
const ninText   = n => n === 1 ? 'ひとり' : n === 2 ? 'ふたり' : n + 'にん';
const banmeKana = n => numKana(n) + 'ばんめ';
/* Clock hours have their own readings and they are NOT the counting readings. */
const JI = ['','いちじ','にじ','さんじ','よじ','ごじ','ろくじ','しちじ','はちじ','くじ','じゅうじ','じゅういちじ','じゅうにじ'];
const jiKana = (h, half) => (JI[h] || numKana(h) + 'じ') + (half ? 'はん' : '');

/** A drawn answer may carry an internal shape/time value or just an emoji.
    Rescue speech must name what the highlighted choice means to the child. */
function spokenAnswerLabel(value){
  if (value == null) return null;
  const text = String(value);
  const shape = { circle: 'まる', triangle: 'さんかく', square: 'しかく' }[text];
  if (shape) return shape;
  const clock = /^([1-9]|1[0-2])(?::(0|30)|じ(はん)?)$/.exec(text);
  if (clock) return jiKana(Number(clock[1]), clock[2] === '30' || !!clock[3]);
  if (!/[\p{L}\p{N}]/u.test(text) && /\p{Extended_Pictographic}/u.test(text)) return 'これ';
  return text;
}

/** hiragana display text; digits get the numeral face via <b> */
const numTag = n => `<b>${n}</b>`;

/* A concrete thing has a concrete counter.  Keeping this beside the number
   readings prevents a story from calling a dog「6つ」or a banana「3こ」.  The
   questions that use these helpers only go up to ten; the fallback keeps the
   function harmless if a larger number is ever introduced. */
const COUNTERS = {
  ko: {
    end: ['こ','こ','こ','こ','こ','こ','こ','こ','こ','こ','こ'],
    say: KO
  },
  hiki: {
    end: ['ひき','ぴき','ひき','びき','ひき','ひき','ぴき','ひき','ぴき','ひき','ぴき'],
    say: ['ゼロひき','いっぴき','にひき','さんびき','よんひき','ごひき','ろっぴき','ななひき','はっぴき','きゅうひき','じゅっぴき']
  },
  hon: {
    end: ['ほん','ぽん','ほん','ぼん','ほん','ほん','ぽん','ほん','ぽん','ほん','ぽん'],
    say: ['ゼロほん','いっぽん','にほん','さんぼん','よんほん','ごほん','ろっぽん','ななほん','はっぽん','きゅうほん','じゅっぽん']
  },
  dai: {
    end: Array(11).fill('だい'),
    say: range(0, 10).map(n => numWith(n, 'だい'))
  },
  fusa: {
    end: Array(11).fill('ふさ'),
    say: ['ゼロふさ','ひとふさ','ふたふさ','さんふさ','よんふさ','ごふさ','ろくふさ','ななふさ','はちふさ','きゅうふさ','じゅうふさ']
  },
  satsu: {
    end: Array(11).fill('さつ'),
    say: ['ゼロさつ','いっさつ','にさつ','さんさつ','よんさつ','ごさつ','ろくさつ','ななさつ','はっさつ','きゅうさつ','じゅっさつ']
  },
  mai: {
    end: Array(11).fill('まい'),
    say: range(0, 10).map(n => numWith(n, 'まい'))
  },
  wa: {
    end: Array(11).fill('わ'),
    say: range(0, 10).map(n => numWith(n, 'わ'))
  }
};
/** how the counter is written after n: 3びき, 6ぴき, and past ten by the last digit (20ぴき) */
const countEnd = (c, n) => COUNTERS[c].end[n <= 10 ? n : n % 10 || 10];
const hikiText = n => n + countEnd('hiki', n), honText = n => n + countEnd('hon', n);
const waText = n => n + countEnd('wa', n), waKana = n => countKana(COUNTERS.wa.say, n, 'わ');
const hikiKana = n => countKana(COUNTERS.hiki.say, n, 'ひき');
const honKana  = n => countKana(COUNTERS.hon.say, n, 'ほん');
function thingCounter(thing){ return COUNTERS[(thing && thing.counter) || 'ko'] || COUNTERS.ko; }
function thingCountEnd(thing, n){
  const c = thingCounter(thing);
  return c.end[n <= 10 ? n : n % 10 || 10];
}
function thingCountText(thing, n){ return String(n) + thingCountEnd(thing, n); }
function thingCountTag(thing, n){ return numTag(n) + thingCountEnd(thing, n); }
function thingCountKana(thing, n){
  const c = thingCounter(thing);
  return countKana(c.say, n, c.end[0]);
}

/* ---- showing the child their own answer ----
   A question that ends with「?」still on screen never lets the child see what they
   said inside the sentence they said it about. 「7 と 1 で ?」 only finishes meaning
   something when it reads 「7 と 1 で 8」, and the beat where it does is the whole
   of what a five-year-old takes away from getting it right. Two levels already did
   this by hand (いくつと いくつ L3, 10の おともだち L2); these make it the default. */

/** Write the answer into the blank a question left open. Works for the「?」box in
    an equation and for a hole in a number line. */
function fillBlank(node, value){
  if (!node) return;
  node.textContent = String(value);
  node.classList.remove('gap', 'now');
  node.classList.add('filled');
}

/** buildChoices / buildPad options that run `show` on the correct answer and hold
    the screen long enough to read what it wrote. Any other options are passed
    through, and an existing `onPick` still decides whether the question ends. */
function revealed(show, opts){
  const o = opts || {};
  const out = Object.assign({}, o);
  delete out.delay;
  out.correctOpts = Object.assign({ delay: o.delay || 1300 }, o.correctOpts);
  out.onPick = (v, b) => {
    try{ show(v, b); }catch(e){ console.error('reveal failed', e); }
    return o.onPick ? o.onPick(v, b) : undefined;
  };
  return out;
}

/** Make a node behave like a button for both finger and keyboard. */
function tappable(node, fn){
  node.setAttribute('role', 'button');
  node.dataset.tap = '1';
  if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '0');
  node.addEventListener('click', fn);
  node.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); fn(e); }
  });
  return node;
}

/** Run now if the app is on the screen; if it is hidden (the iPad put down, another
    app in front), when it comes back, a moment after — so a turn is not played, or
    a line said, to nobody. */
function whenShown(fn){
  if (!document.hidden){ fn(); return; }
  const back = () => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', back);
    setTimeout(fn, 400);
  };
  document.addEventListener('visibilitychange', back);
}

/** Enter or Space on a target that already answers a click (and is a tab stop when
    it is meant to be one): a keyboard or a switch presses it as a finger does */
function keyPress(node){
  node.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && node.getAttribute('role') === 'button'){ e.preventDefault();
      // a shape in a drawing has no click() of its own
      if (node.click) node.click(); else node.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  return node;
}

/** Rejection sampling with a hard stop: a tightened range must never hang the iPad. */
function until(tryOnce, limit){
  for (let i = 0; i < (limit || 400); i++){ const v = tryOnce(); if (v !== undefined) return v; }
  return undefined;
}

/* ---- geometry ---- */
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

/** Poisson-ish scatter: n points in [0..1]^2 with a minimum separation. */
function scatter(n, minD, tries){
  const pts = [], T = tries || 40;
  const md = minD != null ? minD : Math.min(.34, 0.86 / Math.sqrt(n + 1));
  for (let i = 0; i < n; i++){
    let best = null, bestScore = -1;
    for (let t = 0; t < T; t++){
      const p = [0.10 + Math.random() * 0.80, 0.12 + Math.random() * 0.76];
      let d = 9;
      for (const q of pts) d = Math.min(d, dist(p[0], p[1], q[0], q[1]));
      if (d > bestScore){ bestScore = d; best = p; }
      if (d > md) break;
    }
    pts.push(best);
  }
  return pts;
}

/** The same scatter for a box of W × H px and things `size` px across, compared as they
    are on the screen: in [0..1]² a wide, low board looks as roomy upright as across,
    and two fish could lie on each other and be counted as one. Of a few tries, the
    one whose closest pair is furthest apart. { pts, gap: that distance in px } */
function scatterIn(n, W, H, size){
  let best = null;
  const mx = Math.min(.3, Math.max(.06, size * .62 / W)), my = Math.min(.3, Math.max(.08, size * .62 / H));
  const want = Math.max(size * 1.1, .8 * Math.sqrt(W * H * (1 - 2 * mx) * (1 - 2 * my) / Math.max(1, n)));
  for (let k = 0; k < 24; k++){
    const pts = [];
    let gap = Infinity;
    for (let i = 0; i < n; i++){
      let far = null, farD = -1;
      for (let t = 0; t < 40; t++){
        const p = [mx + Math.random() * (1 - 2 * mx), my + Math.random() * (1 - 2 * my)];
        let d = Infinity;
        for (const q of pts) d = Math.min(d, dist(p[0] * W, p[1] * H, q[0] * W, q[1] * H));
        if (d > farD){ farD = d; far = p; }
        if (d > want) break;
      }
      pts.push(far); gap = Math.min(gap, farD);
    }
    if (!best || gap > best.gap) best = { pts, gap };
    if (best.gap >= size * 1.05) break;
  }
  return best;
}

/** n lengths from lo to hi, every two at least `apart` from each other. Short of room it
    starts over: a length added without looking stood beside another a child cannot tell
    from it, and tapping the wrong one of the two counted as a mistake. */
function lengthsApart(n, lo, hi, apart){
  for (;;){
    const lens = [];
    for (let g = 0; g < 60 && lens.length < n; g++){
      const v = ri(lo, hi);
      if (lens.every(x => Math.abs(x - v) >= apart)) lens.push(v);
    }
    if (lens.length === n) return lens;
  }
}

/** points evenly on a horizontal line (for level-1 counting) */
function lineup(n, y){
  const pts = [], yy = y == null ? .5 : y;
  for (let i = 0; i < n; i++) pts.push([0.12 + (0.76 * (n === 1 ? .5 : i / (n - 1))), yy]);
  return pts;
}
