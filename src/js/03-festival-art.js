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
    /* 放生会: the glass toy that goes ぺこん・ぽこん */
    chanpon: { name: 'ちゃんぽん', body:
      '<path d="M28.5 4h7l1.500 27c11 3 17 11 17 20 0 5-3 8-6 8H16c-3 0-6-3-6-8 0-9 6-17 17-20z" fill="#cfeefb" stroke="#4a94b8" stroke-width="2" stroke-linejoin="round"/>'
      + '<path d="M12 49c5-4 9 3 13 0s9 3 13 0 9 3 14 0" fill="none" stroke="#e4574f" stroke-width="3"/>'
      + '<circle cx="25" cy="40" r="3" fill="#f2b21c"/><circle cx="39" cy="40" r="3" fill="#6aa84f"/><path d="M32 8v20" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'
      + '<path d="M28 4h8" stroke="#e4574f" stroke-width="3.4" stroke-linecap="round"/>' }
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
