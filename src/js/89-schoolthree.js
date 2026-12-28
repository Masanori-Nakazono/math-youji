/* ===========================================================
   89 — しょうがっこうの さんすう: 3つの かずの けいさん
   =========================================================== */
'use strict';

/* The boards of unit 9 (the shape of a question is in 89-schoolkit.js). A bus sets off and
   stops twice; at each stop some get on (＋) or off (−). One ride is
     { a, p, b, q, c }   a p b q c, with p and q a ＋ or a −
   and everything is worked out from the front. That is the whole of the unit, so it is
   also the whole of the help: first the first two, with blocks, and then what they came
   to, left standing, with the third. */
const SchoolThree = (() => {
  const { frame, countOnce, face, kids } = SchoolKit.parts, { eqRow, showAns } = SchoolSums.parts;
  const PLUS = SchoolSums.PLUS, MINUS = SchoolSums.MINUS, num = numKana;
  const go = (x, op, y) => op === PLUS ? x + y : x - y;
  const mid = o => go(o.a, o.p, o.b), total = o => go(mid(o), o.q, o.c);
  const sign = op => op === PLUS ? 'p' : 'm', heard = op => op === PLUS ? '、たす、' : '、ひく、';
  const id = o => o.a + sign(o.p) + o.b + sign(o.q) + o.c;
  const eqText = o => o.a + o.p + o.b + o.q + o.c, eqSay = o => num(o.a) + heard(o.p) + num(o.b) + heard(o.q) + num(o.c);
  const right = o => eqSay(o) + 'は、' + num(total(o)) + 'だね。';

  /* ---------------- the stories ---------------- */
  const TALES = {
    bus: { ico: '🚌', at: n => ['バスに ' + ninText(n) + '。', 'バスに、' + ninKana(n) + '、乗っているよ。'], c: ninText, s: ninKana, [PLUS]: ['のったよ', '乗ったよ'], [MINUS]: ['おりたよ', '降りたよ'],
      ask: ['いま なんにん？', 'いま、何人かな？'], rule: ['のるのは ＋、おりるのは −だよ', '乗るのは、たす。降りるのは、ひく、だよ。'] },
    food: { ico: '🍙', at: n => ['おにぎりが ' + n + 'こ。', 'おにぎりが、' + koKana(n) + 'あるよ。'], c: n => n + 'こ', s: koKana, [PLUS]: ['もらったよ', 'もらったよ'], [MINUS]: ['たべたよ', '食べたよ'],
      ask: ['いま なんこ？', 'いま、なんこかな？'], rule: ['もらうのは ＋、たべるのは −だよ', 'もらうのは、たす。食べるのは、ひく、だよ。'] }
  };
  function story(o, tale){
    const t = TALES[tale || 'bus'], [x, y] = t.at(o.a);
    return { text: x + t.c(o.b) + ' ' + t[o.p][0] + '。つぎに ' + t.c(o.c) + ' ' + t[o.q][0] + '。' + t.ask[0], say: y + t.s(o.b) + '、' + t[o.p][1] + '。次に、' + t.s(o.c) + '、' + t[o.q][1] + '。' + t.ask[1] };
  }

  /* ---------------- the bus ---------------- */
  const seat = k => el('span.sk-berth', null, k ? face(k) : null);
  const bus = who => el('div.sk-coach', null, el('div.sk-cabin', null, range(0, 9).map(i => seat(who[i]))));
  /** the curtains drawn: how many are inside is written on its side */
  const shut = n => el('div.sk-coach.shut', { role: 'img', 'aria-label': 'バスの なか ' + ninText(n) }, el('span', { text: '🚌' }), el('b', { text: String(n) }));
  const stop = (op, who) => el('div.sk-stop.' + (op === PLUS ? 'on' : 'off'), null, el('small', { text: op === PLUS ? '🚏 のる' : '🚏 おりる' }), el('div.sk-wait', null, who.map(face)));
  function scene(o, hide){
    const some = kids(10); let at = o.a;
    /* who gets on has not been aboard before; who gets off was the last to sit down */
    const halt = (op, n) => { const from = op === PLUS ? at : at - n; at += op === PLUS ? n : -n; return stop(op, range(from, from + n - 1).map(i => some[i % some.length])); };
    return el('div.sk-ride', null, hide ? shut(o.a) : bus(some.slice(0, o.a)), halt(o.p, o.b), halt(o.q, o.c));
  }

  /* ---------------- the help: from the front, one at a time ---------------- */
  const HINTS = o => [['まえから じゅんばんに。まず ' + o.a + o.p + o.b + 'は？', '前から、順番に。まず、' + num(o.a) + heard(o.p) + num(o.b) + 'は、いくつかな？'],
    [o.a + o.p + o.b + 'は ' + mid(o) + '。つぎは ' + mid(o) + o.q + o.c + 'だよ', num(o.a) + heard(o.p) + num(o.b) + 'は、' + num(mid(o)) + '。次は、' + num(mid(o)) + heard(o.q) + num(o.c) + 'だよ。']];
  /** x op y with its blocks, to count unless the answer is written in */
  function part(api, x, op, y, ans){
    const f = frame(op === PLUS ? x + y : x, i => op === PLUS ? (i < x ? 'a' : 'b') : i < x - y ? 'a' : 'hole');
    if (ans == null) countOnce(api, $$('.sk-block:not(.hole)', f));
    return el('div.sk-part', null, eqRow([x, op, y], ans), f);
  }
  function aid(api, o, n){
    let box = $('.sk-twoparts', api.stage);
    if (box && +box.dataset.n >= n) return;
    if (box) box.remove();
    box = el('div.sk-twoparts', { dataset: { n: String(n) } }, part(api, o.a, o.p, o.b, n > 1 ? mid(o) : null), n > 1 ? el('span.sk-arrow', { text: '➡️', 'aria-hidden': 'true' }) : null, n > 1 ? part(api, mid(o), o.q, o.c) : null);
    api.stage.append(box);
  }

  /* ---------------- working it out ---------------- */
  const ask = (api, o, ex) => api.ask(total(o), Object.assign(total(o) > 10 ? { min: 10, max: 20 } : {}, ex));
  /** view: 'pic', 'cover' (the bus shut), 'eq', 'story' (told only). tale: 'bus' or 'food' */
  function threeQ(o){
    const { view, tale } = o, s = view === 'eq' ? { text: eqText(o) + 'は いくつ？', say: eqSay(o) + 'は、いくつかな？' } : story(o, tale);
    return { key: 'three:' + id(o) + view, text: s.text, say: s.say, hints: HINTS(o), right: right(o),
      render(api){
        if (view === 'pic' || view === 'cover') api.stage.append(scene(o, view === 'cover'));
        if (view === 'story') api.stage.append(el('div.sk-asked', { text: TALES[tale || 'bus'].ico, 'aria-hidden': 'true' })); else api.stage.append(eqRow([o.a, o.p, o.b, o.q, o.c]));
        ask(api, o);
      },
      tool(api){ aid(api, o, 1); }, strong(api){ aid(api, o, 2); },
      reveal(api){ const p = $('.sk-twoparts', api.stage); if (p) p.remove(); if (view === 'story') api.stage.append(eqRow([o.a, o.p, o.b, o.q, o.c], total(o))); else showAns(api, total(o)); } };
  }
  /** got on and off by hand, a stop at a time: how many now, and how many then */
  function rideQ(o){
    const who = kids(10), steps = [[o.p, o.b, mid(o)], [o.q, o.c, total(o)]];
    const say = (i, first) => { const [op, n] = steps[i], lead = first ? TALES.bus.at(o.a) : ['つぎの バスていだよ。', '次の、バス停だよ。'];
      return op === PLUS ? [lead[0] + 'バスていを おして ' + ninText(n) + ' のせよう', lead[1] + 'バス停を押して、' + ninKana(n) + '、乗せよう。'] : [lead[0] + 'バスを おして ' + ninText(n) + ' おろそう', lead[1] + 'バスを押して、' + ninKana(n) + '、降ろそう。']; };
    let at, left, ride, wait, target;
    const riders = () => $$('.sk-berth:not(:empty)', ride);
    function set(api, i){
      at = i; left = steps[i][1];
      const [op, n] = steps[i], on = op === PLUS, from = riders().length;
      if (wait) wait.remove();
      wait = stop(op, on ? who.slice(from, from + n) : []); ride.parentNode.append(wait);
      const box = target = on ? wait : ride;
      box.classList.add('sk-go');
      if (box.dataset.tap) return;
      box.classList.add('sk-tap'); box.setAttribute('aria-label', on ? 'バスに のせる' : 'バスから おろす');
      tappable(box, () => {
        if (api.locked || !left || target !== box) return;
        left--;
        const k = steps[at][1] - left, list = $('.sk-wait', wait);
        if (steps[at][0] === PLUS) $$('.sk-berth', ride)[riders().length].append(list.firstChild); else list.append(riders().pop().firstChild);
        Sound.sfx.count(k - 1); Sound.say(countUpKana(k), { delay: 0, rate: 1.08 });
        if (left) return;
        box.classList.remove('sk-go'); target = null;
        api.later(() => { api.prompt(TALES.bus.ask[0], TALES.bus.ask[1]);
          if (at === 0) api.ask(steps[0][2], { then(){ const s = say(1); api.prompt(s[0], s[1]); set(api, 1); } }); else ask(api, o); }, 600);
      });
    }
    return { key: 'ride:' + id(o), text: say(0, true)[0], say: say(0, true)[1],
      get hints(){ return left ? [say(at, !at), say(at, !at)] : [['バスに のって いる ひとを かぞえて みよう', 'バスに乗っている人を、触って、数えてみよう。'], ['ひかって いる せきを かぞえよう', '光っている席を、数えよう。']]; },
      right: right(o),
      render(api){ wait = target = null; ride = bus(who.slice(0, o.a)); api.stage.append(el('div.sk-ride', null, ride)); set(api, 0); },
      tool(api){ if (left) Coach.pulse([target]); else countOnce(api, riders()); }, strong(){ if (!left) Coach.pulse(riders()); },
      where(){ return target; }, solve(){ if (target) target.click(); },
      reveal(api){ api.stage.append(eqRow([o.a, o.p, o.b, o.q, o.c], total(o))); } };
  }

  /* ---------------- one equation for it all ---------------- */
  const eqCard = o => el('span.sk-eqcard', null, el('span', { text: eqText(o) }));
  const flip = op => op === PLUS ? MINUS : PLUS;
  /** two others that can be worked out too: a sign turned over, or the last number one off */
  const others = o => [{ q: flip(o.q) }, { p: flip(o.p) }, { p: flip(o.p), q: flip(o.q) }, { c: o.c + 1 }, { c: o.c - 1 }].map(x => Object.assign({}, o, x)).filter(x => x.c > 0 && mid(x) >= 0 && total(x) >= 0 && total(x) <= 20).slice(0, 2);
  function choices(api, o, all){ api.pick(all.map(x => ({ node: eqCard(x), aria: eqText(x) })), all.indexOf(o)); }
  /** 3＋2＝5 and 5＋4＝9: the one line that says both */
  function linkQ(o){
    const all = shuffle([o].concat(others(o)));
    return { key: 'link:' + id(o), text: '2つの しきを 1つに すると どれ？', say: '二つの式を、一つにすると、どれかな？',
      hints: [['はじめの しきの ' + o.a + o.p + o.b + 'を みつけよう', '初めの式の、' + num(o.a) + heard(o.p) + num(o.b) + 'を、見つけよう。'], ['その つぎは ' + o.q + o.c + 'だよ', 'その次は、' + (o.q === PLUS ? 'たす、' : 'ひく、') + num(o.c) + 'だよ。']],
      right: '一つの式で、書けたね。' + right(o),
      render(api){ api.stage.append(el('div.sk-twoeqs', null, eqRow([o.a, o.p, o.b], mid(o)), eqRow([mid(o), o.q, o.c], total(o)))); choices(api, o, all); },
      tool(api){ Coach.pulse([...$('.sk-twoeqs > .sk-eq', api.stage).children].slice(0, 3)); },
      strong(api){ Coach.pulse([...$$('.sk-twoeqs > .sk-eq', api.stage)[1].children].slice(1, 3)); } };
  }
  /** the story, and which equation tells it */
  function tellQ(o){
    const s = story(o, o.tale), t = TALES[o.tale || 'bus'], all = shuffle([o].concat(others(o)));
    return { key: 'tell:' + id(o), text: s.text.replace(t.ask[0], 'しきは どれ？'), say: s.say.replace(t.ask[1], '式は、どれかな？'),
      hints: [t.rule, ['おはなしの じゅんばんに しきを みて みよう', 'お話の順番に、式を見てみよう。']], right: 'お話のとおりの、式だね。' + right(o),
      render(api){ api.stage.append(o.tale === 'food' ? el('div.sk-asked', { text: t.ico, 'aria-hidden': 'true' }) : scene(o)); choices(api, o, all); },
      tool(api){ Coach.pulse($$('.sk-stop', api.stage)); },
      strong(api){ if (!$('.sk-signs', api.stage)) api.stage.append(el('div.sk-signs', null, [o.p, o.q].map((x, i) => el('span', null, el('small', { text: (i + 1) + 'かいめ' }), el('b', { text: x }))))); } };
  }
  /** a ride of one's own: where to, and how many get on at each stop */
  function ownQ(){
    const TO = [['🏖️', 'うみ', '海'], ['⛰️', 'やま', '山'], ['🦁', 'どうぶつえん', '動物園']], o = { a: ri(2, 4), p: PLUS, b: 2, q: PLUS, c: 1 };
    let told, to, box;
    return { key: 'own:' + o.a, text: 'じぶんの バスを はしらせよう', say: '自分のバスを、走らせよう。行き先と、乗る人の数を選んで、できたを押してね。',
      get hints(){ return told ? HINTS(o) : [['＋と −の ボタンで、のる ひとが かわるよ', '数字の横のボタンを押すと、乗る人が変わるよ。'], ['すきな かずで いいよ。できたら「できた！」を おしてね', '好きな数で、いいよ。できたら、できたを押してね。']]; },
      get right(){ return right(o) + 'しゅっぱつ、しんこう！'; },
      render(api){
        told = false; to = TO[0]; o.b = 2; o.c = 1;
        const nums = {}, view = el('div.sk-shown'), opt = (cls, attrs, fn) => el('button.sk-opt' + cls, Object.assign({ type: 'button', onclick(){ if (api.locked) return; api.note(null); fn(); draw(); } }, attrs));
        const places = TO.map(t => opt('.thing', { text: t[0], 'aria-label': t[1] }, () => { to = t; Sound.sfx.tap(); }));
        const stepper = (k, name) => el('div.sk-stepper', null, el('small', { text: name }), opt('.minus', { text: '−', 'aria-label': 'ひとり へらす', dataset: { repeat: k } }, () => { o[k] = Math.max(1, o[k] - 1); Sound.sfx.count(o[k]); }),
          nums[k] = el('b.sk-count'), opt('.plus', { text: '＋', 'aria-label': 'ひとり ふやす', dataset: { repeat: k } }, () => { o[k] = Math.min(3, o[k] + 1); Sound.sfx.count(o[k]); }));
        const steppers = [stepper('b', '1かいめ'), stepper('c', '2かいめ')];
        function draw(){ nums.b.textContent = String(o.b); nums.c.textContent = String(o.c); places.forEach((n, i) => { const yes = TO[i] === to; n.classList.toggle('on', yes); n.setAttribute('aria-pressed', String(yes)); });
          clear(view); view.append(el('div.sk-tale', { text: to[0] + ' ' + to[1] + 'ゆき' }), scene(o)); }
        draw();
        box = el('div.sk-maker', null, el('div.sk-choose', { role: 'group', 'aria-label': 'いきさき' }, places), el('div.sk-choose', { role: 'group', 'aria-label': 'のる ひと' }, steppers), view);
        api.stage.append(box);
        api.ready(() => true, () => { told = true; clear(api.stage); const s = story(o); api.stage.append(scene(o, true), eqRow([o.a, o.p, o.b, o.q, o.c])); api.prompt(to[1] + 'ゆきの ' + s.text, to[2] + 'ゆきの、' + s.say); ask(api, o); });
      },
      tool(api){ if (told) aid(api, o, 1); else Coach.pulse($$('.sk-stepper .sk-opt', box)); }, strong(api){ if (told) aid(api, o, 2); },
      where(api){ return $('.sc-ready', api.controls); }, solve(api){ $('.sc-ready', api.controls).click(); },
      reveal(api){ const p = $('.sk-twoparts', api.stage); if (p) p.remove(); showAns(api, total(o)); } };
  }

  return { PLUS, MINUS, threeQ, rideQ, linkQ, tellQ, ownQ };
})();
