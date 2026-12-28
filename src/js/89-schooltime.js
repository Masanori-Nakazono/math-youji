/* ===========================================================
   89 — しょうがっこうの さんすう: なんじ なんじはん
   =========================================================== */
'use strict';

/* The boards of unit 8 (the shape of a question is in 89-schoolkit.js). The hour is what the
   short hand says, and at half past it stands between two numbers: the mistake to be
   ready for is the later of the two, so はん always has it among the choices. The hands
   here never come apart — turn the long one half round and the short one moves half a
   number — because that is the thing two loose hands cannot show. */
const SchoolTime = (() => {
  const next = h => h % 12 + 1, last = h => h === 1 ? 12 : h - 1;
  const t = (h, half) => ({ h, half: !!half }), id = x => x.h + (x.half ? 'h' : 'o'), mark = x => x.h * 2 + (x.half ? 1 : 0);
  const text = x => x.h + 'じ' + (x.half ? 'はん' : ''), say = x => jiKana(x.h, x.half);
  const clock = (x, cls) => { const c = clockSVG(x.h, x.half ? 30 : 0, { cls: 'sk-clock ' + (cls || '') }); return c; };
  const numeral = (c, n) => $$('text', c).filter(x => n.includes(Number(x.textContent)));
  /** the numbers the hands stand at (or between), ringed */
  const light = (c, x) => { $$('text.lit', c).forEach(n => n.classList.remove('lit')); numeral(c, x.half ? [x.h, next(x.h)] : [x.h]).forEach(n => n.classList.add('lit')); };
  const HINTS = x => [['みじかい あかい はりを みて みよう', '短い、赤い針を、見てみよう。'],
    x.half ? [x.h + 'と ' + next(x.h) + 'の あいだ。まえの かずを よむよ', '短い針は、' + numKana(x.h) + 'と、' + numKana(next(x.h)) + 'の間だよ。前の数を読むよ。長い針が、ろくの時は、はん、だよ。']
      : ['ながい はりが 12の ときは ぴったり「なんじ」だよ', '長い針が、じゅうにの時は、ぴったり、何時、だよ。短い針は、いくつかな？']];
  /** what it is taken for: the other half, the number next to it, the long hand's number */
  const wrong = x => [t(x.h, !x.half), x.half ? t(next(x.h), true) : t(x.h === 12 ? 11 : 12, false), t(x.half ? 6 : next(x.h), false)].filter((y, i, L) => id(y) !== id(x) && L.findIndex(z => id(z) === id(y)) === i).slice(0, 2);

  /** only the short hand: which number is it at */
  function shortQ(h){
    return { key: 'short:' + h, text: 'みじかい はりは いくつを さして いる？', say: '短い針は、いくつを指しているかな？',
      hints: [['あかい はりの さきを みて みよう', '赤い針の先を、見てみよう。'], ['ひかって いる すうじを よんで みよう', '光っている数字を、読んでみよう。']], right: numKana(h) + 'を、指しているね。',
      render(api){ const c = clock(t(h)); $('.hand-m', c).remove(); api.stage.append(c); api.ask(h, { min: 1, max: 12 }); },
      tool(api){ Coach.pulse([$('.hand-h', api.stage)]); }, strong(api){ light($('.sk-clock', api.stage), t(h)); } };
  }
  function readQ(h, half, tale){
    const x = t(h, half), all = shuffle([x].concat(wrong(x)));
    return { key: 'clock:' + id(x), text: (tale ? tale[0] : '') + 'とけいは なんじ？', say: (tale ? tale[1] : '') + '時計は、何時かな？', hints: HINTS(x), right: say(x) + 'だね。',
      render(api){ api.stage.append(clock(x)); api.pick(all.map(y => ({ label: text(y), say: say(y) + '。' })), all.indexOf(x)); },
      tool(api){ Coach.pulse([$('.hand-h', api.stage)]); }, strong(api){ light($('.sk-clock', api.stage), x); } };
  }
  /** the time told, three clocks */
  function whichQ(h, half, tale){
    const x = t(h, half), all = shuffle([x].concat(wrong(x)));
    return { key: 'clocks:' + id(x), text: (tale ? tale[0] : '') + text(x) + 'の とけいは どれ？', say: (tale ? tale[1] : '') + say(x) + 'の時計は、どれかな？',
      hints: [x.half ? ['「はん」の とき、ながい はりは 6だよ', 'はんの時、長い針は、ろくを指すよ。'] : ['ぴったりの とき、ながい はりは 12だよ', 'ぴったりの時、長い針は、じゅうにを指すよ。'],
        x.half ? ['みじかい はりは ' + h + 'と ' + next(h) + 'の あいだだよ', '短い針は、' + numKana(h) + 'と、' + numKana(next(h)) + 'の間だよ。'] : ['みじかい はりは ' + h + 'だよ', '短い針は、' + numKana(h) + 'を指すよ。']], right: say(x) + 'だね。',
      render(api){ api.stage.append(el('div.sk-asked', { text: text(x) })); api.pick(all.map(y => ({ node: clock(y), aria: text(y) })), all.indexOf(x)); },
      tool(){ Coach.pulse($$('#school .lab-choice .hand-m')); }, strong(){ $$('#school .lab-choice .sk-clock').forEach(c => light(c, x)); } };
  }
  /** turn the hands to a time: half an hour a press, or round with a finger */
  function setQ(h, half, tale){
    const x = t(h, half), goal = mark(x), from = goal + pick([-3, -2, 2, 3]);
    let at, c, face;
    const wrap = m => ((m - 2) % 24 + 24) % 24 + 2, now = () => { const m = wrap(at); return t(Math.floor(m / 2), m % 2); };
    function draw(){ const y = now(), n = clock(y, 'big'), lit = c && $('text.lit', c); if (lit) light(n, x); if (c) c.replaceWith(n); c = n; face.setAttribute('aria-label', 'とけいは いま ' + text(y)); }
    const turn = d => { at += d; Sound.sfx.tap(); draw(); };
    return { key: 'setclock:' + id(x), text: (tale ? tale[0] : '') + 'とけいを ' + text(x) + 'に しよう', say: (tale ? tale[1] : '') + '時計を、' + say(x) + 'にしよう。できたら、できたを押してね。',
      hints: [['ながい はりが ひとまわりすると、みじかい はりが 1つ すすむよ', '長い針が、一回りすると、短い針が、一つ進むよ。'], x.half ? ['みじかい はりを ' + h + 'と ' + next(h) + 'の あいだに しよう', '短い針を、' + numKana(h) + 'と、' + numKana(next(h)) + 'の間にしよう。長い針は、ろくだよ。'] : ['みじかい はりを ' + h + 'に しよう', '短い針を、' + numKana(h) + 'にしよう。長い針は、じゅうにだよ。']],
      right: say(x) + '、できたね。',
      render(api){
        at = from; c = null; face = el('div.sk-turn', { role: 'group' }); draw(); face.append(c);
        /* a finger going round: over the bottom or the top is half an hour, the way it went */
        let finger = null, low = false;
        const side = e => { const r = face.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, low: e.clientY - r.top > r.height / 2 }; };
        face.addEventListener('pointerdown', e => { if (api.locked || finger !== null) return; finger = e.pointerId; low = side(e).low; try{ face.setPointerCapture(finger); }catch(err){} });
        face.addEventListener('pointermove', e => { if (e.pointerId !== finger || api.locked) return; const s = side(e); if (s.low === low) return; low = s.low; api.note(null); turn((s.x > 0) === s.low ? 1 : -1); });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => face.addEventListener(n, e => { if (e.pointerId === finger) finger = null; }));
        const b = (d, label) => el('button.sk-opt', { type: 'button', dataset: { d: String(d), repeat: 'clock' + d }, text: label, onclick(){ if (!api.locked){ api.note(null); turn(d); } } });
        api.stage.append(face, el('div.sk-choose.sk-turns', null, b(-1, '◀ もどす'), b(1, 'すすめる ▶')));
        api.ready(() => { if (at === from){ api.note('ボタンを おして はりを うごかしてね', 'ボタンを押して、針を動かしてね。'); return null; } return id(now()) === id(x); });
      },
      tool(){ Coach.pulse([$('.hand-h', c)]); }, strong(){ light(c, x); },
      where(api){ const d = wrap(goal) - wrap(at); return !d ? $('.sc-ready', api.controls) : $$('.sk-turns .sk-opt', api.stage)[(d + 24) % 24 <= 12 ? 1 : 0]; },
      solve(api){ this.where(api).click(); },
      fail(api){ const B = $$('.sk-turns .sk-opt', api.stage); B[1].click(); if (id(now()) === id(x) || at === from) B[1].click(); if (id(now()) === id(x) || at === from) B[1].click(); $('.sc-ready', api.controls).click(); } };
  }
  /* a morning at school, in the order it goes by; none of it past noon, so no hour comes twice */
  const DAY = [[8, false, '🎒', 'がっこうに つく', '学校に着く'], [9, false, '📖', 'こくごの じかん', '国語の時間'], [10, true, '⚽', 'そとで あそぶ', '外で遊ぶ'], [11, false, '🎨', 'ずこうの じかん', '図工の時間'], [12, true, '🍛', 'きゅうしょく', '給食']];
  /** three of them, each with its clock: which comes first, or last */
  function dayQ(end){
    const L = shuffle(DAY).slice(0, 3), by = L.slice().sort((a, b) => DAY.indexOf(a) - DAY.indexOf(b)), x = by[end ? 2 : 0], w = end ? ['いちばん あと', '一番あと'] : ['いちばん さき', '一番先'];
    return { key: 'day:' + (end ? 'z' : 'a') + L.map(d => d[0]).join(), text: 'がっこうの 1にちだよ。' + w[0] + 'なのは どれ？', say: '学校の、いちにちだよ。' + w[1] + 'なのは、どれかな？',
      hints: [['とけいが なんじか よんで みよう', '時計が何時か、読んでみよう。'], ['じかんを かいたよ。くらべて みよう', '時間を書いたよ。比べてみよう。']], right: say(t(x[0], x[1])) + 'の、' + x[4] + 'だね。',
      render(api){ api.stage.append(el('div.sk-day', null, L.map(d => el('div', null, clock(t(d[0], d[1])), el('small', { text: d[2] + ' ' + d[3] })))));
        api.pick(L.map(d => ({ node: el('span', { text: d[2] }), label: d[3], say: d[4] + '。' })), L.indexOf(x)); },
      tool(api){ Coach.pulse($$('.sk-day .hand-h', api.stage)); },
      strong(api){ $$('.sk-day > div', api.stage).forEach((n, i) => { if (!$('b', n)) n.append(el('b', { text: text(t(L[i][0], L[i][1])) })); }); } };
  }
  return { shortQ, readQ, whichQ, setQ, dayQ };
})();
