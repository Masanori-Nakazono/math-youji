/* ===========================================================
   03 — pictures of the Fukuoka festivals
   =========================================================== */
'use strict';

/* There is no emoji for a 山笠, a しゃもじ, a festival はっぴ, a glass ちゃんぽん or a
   painted おはじき, and those are what 山笠・どんたく・放生会 look like to a child who
   lives there. They are drawn here once and used like an emoji: anywhere a picture
   may be 'art:yama' instead of '🎄', `pic()` puts the drawing in. */
const FestivalArt = (() => {
  const svg = body => '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + body + '</svg>';
  /** a clock with its four numbers, a thick short hand and a rim of its own colour */
  function clockFace(h, rim){
    const t = h * Math.PI / 6, x = (32 + 10 * Math.sin(t)).toFixed(1), y = (32 - 10 * Math.cos(t)).toFixed(1);
    const num = (n, nx, ny) => '<text x="' + nx + '" y="' + ny + '">' + n + '</text>';
    return '<circle cx="32" cy="32" r="28" fill="#fffdf6" stroke="' + rim + '" stroke-width="5"/>'
      + '<g fill="#25233a" font-family="system-ui,sans-serif" font-size="11" font-weight="800" text-anchor="middle">'
      + num(12, 32, 16.5) + num(3, 53, 36) + num(6, 32, 55) + num(9, 11, 36) + '</g>'
      + '<path d="M32 32V19.5" stroke="#25233a" stroke-width="2.6" stroke-linecap="round"/>'
      + '<path d="M32 32L' + x + ' ' + y + '" stroke="' + rim + '" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="32" r="3.4" fill="#25233a"/>';
  }
  const ART = {
    /* a 舁き山笠: the carrying poles, the red-draped stand, rocks and waves, a warrior, a flag */
    yama: { name: 'やまかさ', body:
      '<path d="M45 6v25" stroke="#7a4a21" stroke-width="2"/><path d="M46 7c5-3 8 2 13-1v11c-5 3-8-2-13 1z" fill="#d7352b"/>'
      + '<path d="M12 41c0-9 5-10 7-17 3-9 9-11 13-14 5 4 11 6 13 14 2 7 7 8 7 17z" fill="#2f8f83"/>'
      + '<path d="M13 40c3-6 7-6 10-2 3-5 8-5 11 0 3-5 8-5 11-1 3-2 5 0 6 3z" fill="#eaf6ff" stroke="#3b7fc4" stroke-width="1.6"/>'
      + '<path d="M23 36c1-8 5-9 9-9s8 1 9 9z" fill="#e0a21a" stroke="#8a5b0d" stroke-width="1.2"/><path d="M32 27v9M26 32h12" stroke="#8a5b0d" stroke-width="1.2"/>'
      + '<circle cx="32" cy="20" r="6.4" fill="#ffe0c2" stroke="#4a2c1b" stroke-width="1.4"/>'
      + '<path d="M24 17c2-8 14-8 16 0l-3-1H27z" fill="#25233a"/><path d="M26 12l-4-6 7 3zM38 12l4-6-7 3z" fill="#f2b21c"/>'
      + '<path d="M29.4 20h.1M34.6 20h.1" stroke="#25233a" stroke-width="2" stroke-linecap="round"/><path d="M29.5 23.4q2.5 1.8 5 0" stroke="#a2392d" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
      + '<rect x="11" y="41" width="42" height="9" rx="1.5" fill="#d7352b" stroke="#8f1d17" stroke-width="1.4"/>'
      + '<path d="M15 45.5h34" stroke="#ffd34d" stroke-width="2" stroke-dasharray="3 3"/>'
      + '<rect x="2" y="50" width="60" height="4.4" rx="2.2" fill="#c08a4e" stroke="#7a4a21" stroke-width="1.2"/>'
      + '<path d="M16 54.5v5M48 54.5v5" stroke="#7a4a21" stroke-width="4" stroke-linecap="round"/>' },
    /* どんたく: the rice paddles clapped together */
    shamoji: { name: 'しゃもじ', body:
      '<g transform="rotate(-24 24 40)"><path d="M24 5c9 0 13 8 12 16-1 7-6 9-8 14l-.6 22a3.4 3.4 0 0 1-6.8 0L20 35c-2-5-7-7-8-14C11 13 15 5 24 5z" fill="#e9bd80" stroke="#8a5a2b" stroke-width="2"/><path d="M18 13c1-2 3-3 5-3" stroke="#fff3dd" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>'
      + '<g transform="rotate(22 40 40)"><path d="M40 5c9 0 13 8 12 16-1 7-6 9-8 14l-.6 22a3.4 3.4 0 0 1-6.8 0L36 35c-2-5-7-7-8-14C27 13 31 5 40 5z" fill="#f3cf98" stroke="#8a5a2b" stroke-width="2"/><circle cx="40" cy="19" r="5" fill="#d7352b"/></g>' },
    /* the short coat of a 流 */
    happi: { name: 'はっぴ', body:
      '<path d="M20 9 4 19l5 15 7-3v25h32V31l7 3 5-15L44 9l-12 5z" fill="#2c4f9e" stroke="#182c5c" stroke-width="2" stroke-linejoin="round"/>'
      + '<path d="M24 8l8 14 8-14M32 22v34" fill="none" stroke="#fff" stroke-width="4"/><path d="M32 22v34" stroke="#182c5c" stroke-width="1.2"/>'
      + '<path d="M17 49h30" stroke="#fff" stroke-width="4" stroke-dasharray="5 3"/><circle cx="23" cy="38" r="3.6" fill="#fff"/><circle cx="41" cy="38" r="3.6" fill="#fff"/>' },
    /* 放生会: a painted clay おはじき */
    ohajiki: { name: 'おはじき', body:
      '<circle cx="32" cy="34" r="25" fill="#c98f5a"/><circle cx="32" cy="31" r="25" fill="#fff6e4" stroke="#b9773f" stroke-width="2"/>'
      + '<g fill="#e4574f"><circle cx="32" cy="20" r="6"/><circle cx="42" cy="27.5" r="6"/><circle cx="38" cy="39" r="6"/><circle cx="26" cy="39" r="6"/><circle cx="22" cy="27.5" r="6"/></g>'
      + '<circle cx="32" cy="30.5" r="5" fill="#ffd34d"/>' },
    /* 放生会: the glass toy that goes ぺこん・ぽこん — a long thin pipe and a round, painted,
       flat-bottomed bulb. Drawn aslant, as it is held to the mouth: upright it was a flask */
    chanpon: { name: 'ちゃんぽん', body:
      '<g transform="rotate(38 32 32)"><path d="M29.8-5h4.4v30h-4.4z" fill="#e6f7ff" stroke="#4a94b8" stroke-width="1.8"/>'
      + '<path d="M28.5-5h7" stroke="#e4574f" stroke-width="3.6" stroke-linecap="round"/>'
      + '<path d="M29.8 24c-1 3-16 5-16 18 0 9 6 15 10 16h16.4c4-1 10-7 10-16 0-13-15-15-16-18z" fill="#cfeefb" stroke="#4a94b8" stroke-width="2" stroke-linejoin="round"/>'
      + '<path d="M22.5 58h19" stroke="#2f7396" stroke-width="3" stroke-linecap="round"/>'
      + '<g fill="#e4574f"><circle cx="32" cy="35.5" r="3.7"/><circle cx="37" cy="39.3" r="3.7"/><circle cx="35" cy="45" r="3.7"/><circle cx="29" cy="45" r="3.7"/><circle cx="27" cy="39.3" r="3.7"/></g><circle cx="32" cy="41" r="3" fill="#ffd34d"/>'
      + '<path d="M18 38c1-4 3-6 6-7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>' },

    /* ---- one of each, to be counted ----
       An emoji can hold several of the thing it stands for: 🫘 is three beans, 🎏 two carp,
       🍡 three dumplings, 🥒 a cucumber cut in slices. Putting two 🫘 in the ます showed six
       beans and was not「6こ」. Where the child counts, one picture is one thing. */
    mame: { name: 'まめ', body:
      '<ellipse cx="32" cy="34" rx="21" ry="18" fill="#e8c27a" stroke="#9a6a24" stroke-width="2.6"/>'
      + '<path d="M20 30c3-6 9-8 14-8" stroke="#fff3d2" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M42 41c3-1 5-4 5-7" stroke="#9a6a24" stroke-width="3" fill="none" stroke-linecap="round"/>' },
    koi: { name: 'こいのぼり', body:
      '<path d="M7 22c14-7 30-5 40 2l12-8c-3 7-3 25 0 32l-12-8c-10 7-26 9-40 2z" fill="#2f79c9" stroke="#174a80" stroke-width="2.2" stroke-linejoin="round"/>'
      + '<ellipse cx="8" cy="32" rx="3.6" ry="10" fill="#fff" stroke="#174a80" stroke-width="2"/><circle cx="18.5" cy="28" r="5" fill="#fff"/><circle cx="18.5" cy="28" r="2.5" fill="#1b1b2a"/>'
      + '<path d="M28 21q6 11 0 22M36 22q5 10 0 20M44 25q4 7 0 14" stroke="#bfe0ff" stroke-width="2.6" fill="none" stroke-linecap="round"/>' },
    dango: { name: 'おだんご', body:
      '<circle cx="32" cy="33" r="22" fill="#fffaf0" stroke="#b98c55" stroke-width="2.6"/><path d="M14 40a20 20 0 0 0 36 0c-8 8-28 8-36 0z" fill="#ecd9bb"/>' },
    /* 端午: the rice cake in its oak leaf (🍡, a skewer, stood in for it) */
    kashiwa: { name: 'かしわもち', body:
      '<path d="M6 42c2 11 13 15 26 15s24-4 26-15z" fill="#fffdf8" stroke="#a88455" stroke-width="2.4" stroke-linejoin="round"/>'
      + '<path d="M3 43q0-7 5-9 0-8 7-10 2-8 10-8 7-6 14 0 8 0 10 8 7 2 7 10 5 2 5 9-14 7-29 7T3 43z" fill="#6da24a" stroke="#3c6a26" stroke-width="2.4" stroke-linejoin="round"/>'
      + '<path d="M32 15v34M32 27l-10-5M32 27l10-5M32 38l-17-8M32 38l17-8" stroke="#3c6a26" stroke-width="2" fill="none" stroke-linecap="round"/>' },
    /* 夜店: a goldfish (🐟 is a blue one) */
    kingyo: { name: 'きんぎょ', body:
      '<path d="M40 32c6-12 13-16 20-15-4 6-4 9-2 15-2 6-2 9 2 15-7 1-14-3-20-15z" fill="#ff9a4d" stroke="#b5361c" stroke-width="2" stroke-linejoin="round"/>'
      + '<path d="M22 18c4-8 12-8 16-5l-3 9M24 46c2 7 8 9 13 7l-4-9" fill="#ff9a4d" stroke="#b5361c" stroke-width="2" stroke-linejoin="round"/>'
      + '<ellipse cx="25" cy="32" rx="20" ry="15" fill="#f0542d" stroke="#b5361c" stroke-width="2.2"/><circle cx="14.5" cy="28" r="4.2" fill="#fff"/><circle cx="14" cy="28" r="2.2" fill="#1b1b2a"/>'
      + '<path d="M24 24q6 8 0 16M33 24q5 8 0 16" stroke="#ffc49a" stroke-width="2.4" fill="none" stroke-linecap="round"/>' },
    kyuri: { name: 'きゅうり', body:
      '<g transform="rotate(-38 32 32)"><rect x="3" y="22" width="58" height="20" rx="10" fill="#4f9a3f" stroke="#2b5f22" stroke-width="2.4"/>'
      + '<path d="M12 28h30M20 35.5h32" stroke="#8fcb76" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="7 5"/></g>' },

    /* balls of one colour. ⚫ and ⚪ came out as letters in the colour of the text: small
       rings by day, and the black one white by night */
    aka: { name: 'あか', body: '<circle cx="32" cy="32" r="26" fill="#d7352b" stroke="#8f1d17" stroke-width="2.6"/><path d="M17 26c2-6 7-9 12-10" stroke="#ff9d92" stroke-width="4" fill="none" stroke-linecap="round"/>' },
    ao: { name: 'あお', body: '<circle cx="32" cy="32" r="26" fill="#2f79c9" stroke="#174a80" stroke-width="2.6"/><path d="M17 26c2-6 7-9 12-10" stroke="#a5d1ff" stroke-width="4" fill="none" stroke-linecap="round"/>' },
    kuro: { name: 'くろ', body: '<circle cx="32" cy="32" r="26" fill="#17161d" stroke="#a9a7b5" stroke-width="2.6"/><path d="M17 26c2-6 7-9 12-10" stroke="#6b6978" stroke-width="4" fill="none" stroke-linecap="round"/>' },
    shiro: { name: 'しろ', body: '<circle cx="32" cy="32" r="26" fill="#fff" stroke="#77748a" stroke-width="3"/><path d="M15 39c4 9 13 13 22 12" stroke="#d5d3df" stroke-width="4" fill="none" stroke-linecap="round"/>' },

    /* ときの きねんび: on 🕐🕒🕕 the hands are thin grey lines on a face with no numbers */
    toki1: { name: '1じの とけい', body: clockFace(1, '#d7352b') },
    toki3: { name: '3じの とけい', body: clockFace(3, '#2f79c9') },
    toki6: { name: '6じの とけい', body: clockFace(6, '#2f8a4a') },
    toki9: { name: '9じの とけい', body: clockFace(9, '#e08a00') },
    toki12: { name: '12じの とけい', body: clockFace(12, '#7a4fb0') }
  };
  const idOf = e => typeof e === 'string' && e.startsWith('art:') && Object.hasOwn(ART, e.slice(4)) ? e.slice(4) : null;
  /** a picture as a node: the drawing for 'art:…', plain text for an emoji */
  function node(e){
    const id = idOf(e);
    return id ? el('span.fest-art', { html: svg(ART[id].body), dataset: { art: id } }) : document.createTextNode(String(e));
  }
  /** what a picture is called, for a label (an emoji names itself) */
  const nameOf = e => { const id = idOf(e); return id ? ART[id].name : String(e); };
  return { node, nameOf, has: e => !!idOf(e), ids: Object.keys(ART) };
})();
/** el(), with a picture (emoji or 'art:…') as its content */
const pic = (spec, e, props) => el(spec, props || null, FestivalArt.node(e));
