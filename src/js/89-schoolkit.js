/* ===========================================================
   89 — しょうがっこうの さんすう: the question boards
   =========================================================== */
'use strict';

/* Each function here makes one question, its numbers already drawn, so the same one can
   be put up again after a step down:
     { key, text, say, hints: [[text, say], [text, say]], right, render(api),
       tool(api)   — the first rung: something to touch and count with,
       strong(api) — the second: the same, with more of it done,
       where(api)  — what the hand points at when there is no key or choice to press,
       reveal(api) — what the board shows once it is answered,
       solve(api), fail(api) — for the tests, on boards without keys }
   The tool never says the answer: it gives back the counting.

   One set of things runs through every lesson: ブロック in a frame of ten (five and
   five), number cards, and the line of classmates. People are counted 〜にん and
   things 〜こ, and the readings come from the counters in 00-util.js. */
const SchoolKit = (() => {
  const THINGS = [
    { e: '🍎', n: 'りんご' }, { e: '🧢', n: 'ぼうし', s: '帽子' }, { e: '🍙', n: 'おにぎり' },
    { e: '🍩', n: 'ドーナツ' }, { e: '⭐', n: 'ほし', s: '星' }
  ];
  const KIDS = ['🐶', '🐱', '🐰', '🐻', '🐼', '🦊', '🐷', '🐸', '🐵', '🐯'];
  const sayName = t => t.s || t.n;
  const num = numKana, ko = koKana, nin = ninKana;
  const ninme = n => ninKana(n) + 'め';
  const ninmeText = n => ninText(n) + 'め';

  /** n different faces for a line: the classmates already seated, then animals */
  function kids(n){
    const mates = SchoolUnits.lessons.filter(l => School.mateState(l.id) === 'out').map(l => ({ img: PokemonStickers.reward(School.stickerKey(l.id)).image }));
    return shuffle(shuffle(mates).slice(0, Math.min(3, n)).concat(shuffle(KIDS).map(e => ({ e }))).slice(0, n));
  }
  const face = k => k.img ? el('img.sk-face', { src: k.img, alt: '', draggable: 'false' }) : el('span.sk-face', { text: k.e });

  /* ---------------- blocks ---------------- */
  /** `size` places, five to a row; cls(i) dresses each ('a' orange, 'b' blue, 'hole', 'ghost') */
  function frame(size, cls, tag){
    const f = el('div.sk-frame', { style: { '--n': Math.min(5, size) } });
    for (let i = 0; i < size; i++) f.append(el((tag || 'span') + '.sk-block' + (cls(i) ? '.' + cls(i) : ''), tag === 'button' ? { type: 'button', 'aria-label': (i + 1) + 'こめの ますめ' } : null));
    return f;
  }
  /** 「n は a と いくつ」 to work out by hand: a blocks in, and the places up to n to fill;
      each one put in is counted from one, so the last number said is the other part */
  function fillUp(api, n, a){
    if ($('.sk-fill', api.stage)) return;
    const f = frame(n, i => i < a ? 'a' : 'hole'), holes = [...f.children].slice(a);
    let k = 0;
    f.classList.add('sk-fill');
    holes.forEach(h => { h.classList.add('sk-tap');
      tappable(h, () => {
        if (api.locked || h.classList.contains('b')) return;
        k++; h.classList.remove('hole'); h.classList.add('b'); Coach.tag(h, k);
        Sound.sfx.count(Math.min(k - 1, 10)); Sound.say(countUpKana(k), { delay: 0, rate: 1.08 });
      }); });
    api.stage.append(f);
  }
  /** the second hint for a frame filled by hand: about what was put in, once it is all in. While
      places are still empty there may be no blue block to ask about, so it asks for them instead */
  const filledHint = (n, then) => () => $('.sc-stage .sk-fill .hole')
    ? ['マスを おすと ブロックが でるよ。' + n + 'まで いれて みよう', 'マスを押すと、ブロックが出るよ。空いたマスを押して、' + num(n) + 'まで入れてみよう。'] : then;
  const pulseHoles = api => Coach.pulse($$('.sk-fill .hole', api.stage));
  const countOnce = (api, nodes) => Coach.countable(api, nodes);
  const card = (v, cls) => el('span.sk-num' + (cls ? '.' + cls : ''), { text: String(v) });

  /* ---------------- how many ---------------- */
  function thingsBox(n, thing, layout){
    const box = el('div.sk-things.' + layout, { style: { '--n': Math.min(5, n) } });
    if (layout === 'pairs'){
      for (let i = 0; i < n; i += 2) box.append(el('div.sk-pairbox', null, [0, 1].map(() => el('span.sk-thing', { text: thing.e }))));
      return box;
    }
    /* up to five as on a die, or any few in a ring: the same number looks another way */
    if (layout === 'dice' || layout === 'ring'){
      const spots = layout === 'dice' ? [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9]][n] : null;
      for (let i = 0; i < n; i++){
        const turn = (i / n - .25) * 2 * Math.PI;
        box.append(el('span.sk-thing', { text: thing.e, style: spots ? { gridColumn: String((spots[i] - 1) % 3 + 1), gridRow: String(Math.ceil(spots[i] / 3)) }
          : { left: (50 + 38 * Math.cos(turn)).toFixed(1) + '%', top: (50 + 38 * Math.sin(turn)).toFixed(1) + '%' } }));
      }
      return box;
    }
    /* scattered: places drawn from a grid, each nudged a little — never on top of another */
    const at = layout === 'scatter' ? shuffle(range(0, 14)).slice(0, n) : null;
    for (let i = 0; i < n; i++) box.append(el('span.sk-thing', { text: thing.e, style: at ? {
      gridColumn: String(at[i] % 5 + 1), gridRow: String(Math.floor(at[i] / 5) + 1),
      transform: 'translate(' + ri(-14, 14) + '%,' + ri(-14, 14) + '%)' } : null }));
    return box;
  }
  /* counting by twos: how far each pair but the last reaches */
  const PAIR_HINTS = [['ゆびで さわって かぞえて みよう', '指で触って、数えてみよう。'], ['2、4、6 と、2つずつ かぞえて みよう', 'に、よん、ろく、と、二つずつ数えてみよう。']];
  const COUNT_HINTS = [['ゆびで さわって かぞえて みよう', '指で触って、数えてみよう。'], ['5こずつ ならべたよ。かぞえて みよう', '五こずつ、並べたよ。数えてみよう。']];
  const countHints = n => n > 5 ? COUNT_HINTS : [COUNT_HINTS[0], ['1れつに ならべたよ。かぞえて みよう', '一列に、並べたよ。数えてみよう。']];
  function countQ(o){
    const n = o.n, thing = o.thing || pick(THINGS), layout = o.layout || 'fives';
    return { key: 'count:' + layout + n, text: o.text || thing.n + 'は いくつ？', say: o.say || sayName(thing) + 'は、いくつかな？',
      hints: layout === 'pairs' ? PAIR_HINTS : countHints(n), right: ko(n) + 'だね。',
      render(api){ api.stage.append(thingsBox(n, thing, layout)); api.ask(n, { max: o.max || 10 }); },
      tool(api){ countOnce(api, $$('.sk-thing', api.stage)); },
      strong(api){ const b = $('.sk-things', api.stage);
        if (layout === 'pairs'){ $$('.sk-pairbox', b).slice(0, -1).forEach((p, i) => Coach.tag(p, i * 2 + 2)); Coach.pulse([b.lastChild]); }
        else if (b){ b.className = 'sk-things fives'; $$('.sk-thing', b).forEach(t => { t.style.gridColumn = t.style.gridRow = t.style.transform = t.style.left = t.style.top = ''; }); api.refit(); } } };
  }
  /** the numeral, and which blocks are as many */
  function sameQ(n){
    const others = distractors(n, 2, 1, 10, 2), all = shuffle([n].concat(others));
    return { key: 'same:' + n, text: 'ブロックの かずが ' + n + 'なのは どれ？', say: 'ブロックの数が、' + num(n) + 'なのは、どれかな？',
      hints: [['1から じゅんに すうじを いれたよ。くらべて みよう', '一から順に、数字を入れたよ。比べてみよう。'], ['ブロックの さいごの すうじを みて みよう', 'ブロックの、最後の数字を見てみよう。']],
      right: 'ブロックが、' + ko(n) + '。' + num(n) + 'だね。',
      render(api){ api.stage.append(card(n, 'big'));
        api.pick(all.map(v => ({ node: frame(v, () => 'b'), aria: v + 'この ブロック' })), all.indexOf(n)); },
      tool(api){ if ($('.sk-frame', api.stage)) return; const f = frame(n, () => 'b'); [...f.children].forEach((b, i) => Coach.tag(b, i + 1)); api.stage.append(f); },
      strong(){ $$('#school .lab-choice .sk-frame').forEach(f => [...f.children].forEach((b, i) => Coach.tag(b, i + 1))); } };
  }
  /** put out n blocks */
  function makeQ(n){
    let f;
    const on = () => $$('.sk-block.b', f), recount = () => { $$('.ctag', f).forEach(t => t.remove()); on().forEach((b, i) => Coach.tag(b, i + 1)); };
    let numbered = false;
    return { key: 'make:' + n, text: 'ブロックを ' + n + 'こ だそう', say: 'ブロックを、' + ko(n) + '、出そう。マスを押すと、ブロックが出るよ。できたら、できたのボタンを押してね。',
      hints: [() => on().length ? ['ブロックに すうじが ついたよ。みて みよう', 'ブロックに、数字がついたよ。見てみよう。'] : ['マスを おして ブロックを だしてね', 'マスを押して、ブロックを出してね。'],
        () => { const k = on().length; return ['いま ' + k + 'こ。' + n + 'こに しよう', 'いま、' + ko(k) + 'だよ。' + ko(n) + 'にしよう。']; }],
      right: ko(n) + '、出せたね。',
      render(api){
        numbered = false;
        f = frame(10, () => 'hole', 'button'); f.classList.add('sk-make');
        [...f.children].forEach(b => b.addEventListener('click', () => {
          if (api.locked) return;
          api.note(null);
          b.classList.toggle('b'); b.classList.toggle('hole'); Sound.sfx.count(Math.min(on().length, 10));
          if (numbered) recount();
        }));
        api.stage.append(card(n, 'big'), f);
        api.ready(() => { if (!on().length){ api.note('マスを おして ブロックを だしてね', 'マスを押して、ブロックを出してね。'); return null; } return on().length === n; });
      },
      tool(){ numbered = true; recount(); },
      where(api){ return on().length === n ? $('.sc-ready', api.controls) : on().length > n ? on()[n] : $('.sk-block.hole', f); },
      solve(api){ while (on().length > n) on()[0].click(); while (on().length < n) $('.sk-block.hole', f).click(); $('.sc-ready', api.controls).click(); },
      fail(api){ if (on().length === n) on()[0].click(); else if (!on().length) (n === 1 ? [...f.children].slice(0, 2) : [f.children[0]]).forEach(b => b.click()); $('.sc-ready', api.controls).click(); } };
  }
  /** count, then write the number on the label */
  function writeQ(o){
    const n = o.n, thing = o.thing || pick(THINGS), base = countQ({ n, thing, layout: o.layout || 'fives', max: o.max });
    let tracing = false, guide = null, skip = null;
    function trace(api){
      tracing = true;
      const digits = String(n).split('').map(Number);
      let i = 0;
      const next = () => {
        clear(api.stage);
        const first = i === 0, d = digits[i];
        skip = () => { i++; if (i < digits.length) next(); else { skip = null; api.done(); } };
        /* the map's own tracing board, with this screen behind it */
        traceQuestion({ get field(){ return api.stage; }, item(){}, later: api.later, afterSpeech: api.afterSpeech, correct: () => skip && skip(),
          setPrompt(){ api.prompt('ふだに ' + n + ' を かこう' + (digits.length > 1 ? '（' + d + '）' : ''), first ? '札に、' + num(n) + 'を書こう。赤い丸から、なぞってね。' : '次は、' + num(d) + 'だよ。'); },
          coach(c){ guide = c; } }, [d]);
      };
      next();
    }
    return Object.assign({}, base, { key: 'write:' + n, text: o.text || thing.n + 'を かぞえて ふだに かこう', say: o.say || sayName(thing) + 'を数えて、札に書こう。まず、いくつかな？',
      get hints(){ return tracing ? [['あかい まるから、せんの うえを なぞろう', '赤い丸から、線の上を、なぞろう。']] : countHints(n); },
      right: num(n) + '、書けたね。',
      render(api){ tracing = false; api.stage.append(thingsBox(n, thing, o.layout || 'fives')); api.ask(n, { max: o.max || 10, then: () => trace(api) }); },
      tool(api){ if (tracing) guide && guide.tool(); else base.tool(api); },
      strong(api){ if (!tracing) base.strong(api); },
      where(api){ return $('.trace-start', api.stage); },
      solve(){ if (skip) skip(); } });
  }

  /* ---------------- one to each ---------------- */
  /** a classmates and b things. mode: 'try' (hand them out, then say), 'look' (say at once),
      'num' (only the numbers are shown), 'diff' (how many short, or left over) */
  function giveQ(o){
    const { a, b, mode } = o, thing = o.thing || pick(THINGS), who = kids(a);
    const has = Array(a).fill(false); let pile = b, asked = false, open = false, kidEls = [], pileEl;
    const kind = b < a ? 0 : b === a ? 1 : 2, WORDS = ['たりない', 'ぴったり', 'あまる'];
    const over = () => pile === 0 || has.every(Boolean);
    const q = '1こずつ くばると ' + thing.n + 'は どう なる？', qs = '一こずつ配ると、' + sayName(thing) + 'は、どうなるかな？足りない、ぴったり、余る、から選んでね。';
    function choose(api){
      asked = true;
      if (mode === 'diff') api.ask(Math.abs(a - b), { max: 5 });
      else api.pick(WORDS.map((w, i) => ({ label: w, say: ['足りない。', 'ぴったり。', '余る。'][i] })), kind);
    }
    function draw(api){
      const row = el('div.sk-kids' + (o.scatter ? '.loose' : ''), { style: { '--n': Math.min(5, a) } });
      kidEls = who.map((k, i) => el('div.sk-kid', null, face(k), el('span.sk-slot')));
      row.append(...kidEls);
      pileEl = el('div.sk-pile' + (o.scatter ? '.loose' : ''), { style: { '--n': Math.min(5, b) } }); paint();
      api.stage.append(el('div.sk-give', null, row, pileEl));
    }
    function paint(){ clear(pileEl); for (let i = 0; i < b; i++) pileEl.append(el('span.sk-thing' + (i < pile ? '' : '.gone'), { text: thing.e })); }
    function letGive(api){
      if (open) return;
      open = true;
      kidEls.forEach((k, i) => { k.classList.add('sk-tap'); k.setAttribute('aria-label', (i + 1) + 'ばんめの こに わたす');
        tappable(k, () => {
          if (api.locked || has[i]) return;
          if (!pile){ api.note(thing.n + 'は もう ないよ', sayName(thing) + 'は、もうないよ。'); return; }
          has[i] = true; pile--; paint(); Sound.sfx.place();
          $('.sk-slot', k).textContent = thing.e; k.classList.add('has');
          ended(api);
        }); });
    }
    /* handed out as far as it goes: now it can be said how it came out */
    const ended = api => { if (over() && !asked){ asked = true; api.later(() => { api.prompt(q, qs); choose(api); }, 500); } };
    const reset = () => { has.fill(false); pile = b; asked = open = false; };
    return { key: 'give:' + mode + a + ',' + b,
      text: mode === 'try' ? 'ひとりに 1こずつ わたそう' : mode === 'diff' ? '1こずつ くばるよ。' + thing.n + 'は ' + (b < a ? 'あと なんこ いる？' : 'なんこ あまる？') : q,
      say: mode === 'try' ? '一人に一こずつ、' + sayName(thing) + 'を渡そう。友だちを押してね。' : mode === 'diff' ? '一人に一こずつ、配るよ。' + sayName(thing) + 'は、' + (b < a ? 'あと、なんこいるかな？' : 'なんこ、余るかな？') : qs,
      /* once they are all handed out there is nothing left to hand: look at how it came out */
      get hints(){ const look = mode === 'diff' ? (b < a ? ['もらって いない こは なんにん？', 'もらっていない子は、何人かな？'] : ['のこった ' + thing.n + 'を かぞえて みよう', '残った' + sayName(thing) + 'を、数えてみよう。'])
        : ['もらって いない こは いる？ のこって いる ものは ある？', 'もらっていない子は、いるかな？残っているものは、あるかな？'];
        return open && over() ? [look] : [['ひとりに 1こずつ わたして みよう', '友だちを押して、一こずつ、渡してみよう。'], look]; },
      right: ['足りなかったね。あと、' + ko(a - b) + 'いるね。', 'ぴったりだね。', ko(b - a) + '、余るね。'][kind],
      render(api){
        reset();
        if (mode === 'num') api.stage.append(el('div.sk-cards', null, el('span.sk-word', null, el('span', { text: '🧒 こども' }), card(a), 'にん'), el('span.sk-word', null, el('span', { text: thing.e + ' ' + thing.n }), card(b), 'こ')));
        else draw(api);
        if (mode === 'try') letGive(api); else choose(api);
      },
      tool(api){ if (!pileEl || !pileEl.isConnected) draw(api); letGive(api); },
      /* after the hands have done it: who has none, or what is left, is lit */
      strong(api){ kidEls.forEach((k, i) => { if (!has[i] && pile){ has[i] = true; pile--; $('.sk-slot', k).textContent = thing.e; k.classList.add('has'); } }); paint();
        Coach.pulse(b < a ? kidEls.filter((k, i) => !has[i]) : $$('.sk-thing:not(.gone)', pileEl)); ended(api); },
      where(){ return kidEls.find((k, i) => !has[i]); },
      solve(){ const k = kidEls.find((x, i) => !has[i]); if (k && !over()) k.click(); else return; } };
  }
  /** one for everybody: how many to bring */
  function enoughQ(a, thing){
    const who = kids(a);
    return { key: 'enough:' + a, text: 'みんなに 1こずつ。' + thing.n + 'は ぜんぶで なんこ いる？', say: 'みんなに、一こずつ、' + sayName(thing) + 'を配るよ。ぴったり配るには、全部で、なんこいるかな？',
      hints: [['ともだちを さわって かぞえて みよう', '友だちを触って、数えてみよう。'], ['ひとりに 1こ。ともだちの かずと おなじだけ いるよ', '一人に一こ。友だちの数と、同じだけいるよ。']],
      right: nin(a) + 'だから、' + ko(a) + 'だね。',
      render(api){ api.stage.append(el('div.sk-kids', { style: { '--n': Math.min(5, a) } }, who.map(k => el('div.sk-kid', null, face(k))))); api.ask(a); },
      tool(api){ countOnce(api, $$('.sk-kid', api.stage)); } };
  }

  /* ---------------- いくつと いくつ ---------------- */
  /** view: 'blocks' (both parts seen), 'cover' (the other part under a cloth), 'frame' (the
      empty places are the other part), 'bond' (numbers only) */
  function splitQ(o){
    const { n, a, view } = o, ans = n - a;
    return { key: 'split:' + n + ',' + a, text: o.text || n + 'は ' + a + 'と いくつ？', say: o.say || num(n) + 'は、' + num(a) + 'と、いくつかな？',
      hints: o.hints || (view === 'blocks' ? [['あおい ブロックを さわって かぞえて みよう', '青いブロックを、触って数えてみよう。'], ['あおい ブロックだけ かぞえるよ', '青いブロックだけ、数えるよ。']]
        : [['あいた マスを おして、' + n + 'まで いれて みよう', '空いたマスを押して、' + num(n) + 'まで入れてみよう。'], filledHint(n, ['あとから いれた あおい ブロックは なんこ？', 'あとから入れた、青いブロックは、なんこかな？'])]),
      right: num(n) + 'は、' + num(a) + 'と、' + num(ans) + 'だね。',
      render(api){
        const top = view === 'bond' ? null : el('div.sk-total', null, 'ぜんぶで ', card(n));
        if (top) api.stage.append(top);
        if (view === 'bond') api.stage.append(el('div.sk-bond', null, card(n), el('div.sk-legs', { 'aria-hidden': 'true' }, el('i'), el('i')), el('div.sk-parts', null, card(a), card('?', 'q'))));
        else if (view === 'cover') api.stage.append(el('div.sk-pair', null, frame(a, () => 'a'), el('div.sk-cloth', { role: 'img', 'aria-label': 'かくれて いる' }, el('span.q', { text: '?' }))));
        else { const f = frame(n, i => i < a ? 'a' : view === 'blocks' ? 'b' : 'hole'); f.classList.add('sk-main'); api.stage.append(f); }
        api.ask(ans);
      },
      tool(api){ if (view === 'blocks') countOnce(api, $$('.sk-main .b', api.stage)); else { const m = $('.sk-main', api.stage); if (m && !m.classList.contains('sk-fill')) m.remove(); fillUp(api, n, a); } },
      strong(api){ if (view === 'blocks') Coach.pulse($$('.sk-main .b', api.stage)); else pulseHoles(api); },
      reveal(api){ const m = $('.q', api.stage); if (m) m.textContent = String(ans); } };
  }
  /** split them any way, and then another way: nothing here can be wrong */
  function freeQ(n){
    let left, rows, found, first;
    const say = () => num(left) + 'と、' + num(n - left);
    return { key: 'free:' + n, text: n + 'この ブロックを 2つに わけよう', say: ko(n) + 'のブロックを、二つに分けよう。ブロックを押すと、反対側に動くよ。好きなように分けて、できたを押してね。',
      hints: [['ブロックを おすと、はんたいに うごくよ', 'ブロックを押すと、反対側に動くよ。'], ['1こ うごかして みよう', '一こ、動かしてみよう。']],
      right: num(n) + 'は、いろいろに分けられるね。',
      render(api){
        left = n; first = null; found = el('div.sk-found');
        rows = [0, 1].map(() => el('div.sk-tray'));
        const draw = () => rows.forEach((r, s) => { clear(r); const k = s ? n - left : left;
          for (let i = 0; i < k; i++) r.append(el('button.sk-block.' + (s ? 'b' : 'a'), { type: 'button', dataset: { repeat: 'tray' + s }, 'aria-label': 'はんたいへ うごかす',
            onclick(){ if (api.locked) return; api.note(null); left += s ? 1 : -1; Sound.sfx.place(); draw(); } }));
          r.append(el('b.sk-traynum', { text: String(k) })); });
        const part = () => { draw(); api.ready(() => {
          if (!left || left === n){ api.note('どちらにも 1こは いれてね', '両方に、一こは入れてね。'); return null; }
          if (left === first){ api.note('さっきと おなじ。ちがう わけかたを さがそう', 'さっきと同じだね。違う分け方を、探そう。'); return null; }
          found.append(el('span', { text: n + 'は ' + left + 'と ' + (n - left) }));
          return true;
        }, first === null ? () => { api.prompt('ほかの わけかたは？', num(n) + 'は、' + say() + '。ほかの分け方は、あるかな？'); first = left; part(); } : null); };
        api.stage.append(el('div.sk-trays', null, rows), found); part();
      },
      where(api){ return !left || left === n || left === first ? $('.sk-block', left > 1 ? rows[0] : rows[1]) : $('.sc-ready', api.controls); },
      solve(api){ $('.sk-block', left > 1 ? rows[0] : rows[1]).click(); $('.sc-ready', api.controls).click(); } };
  }

  /* ---------------- the row of numbers ---------------- */
  function seqQ(cells, hole, o){
    const ans = cells[hole], opts = o || {}, known = cells.filter((v, i) => i !== hole);
    const kana = cells[1] === cells[0] + 1 ? countUpKana : num;     // one at a time, going up
    const heard = cells.map((v, i) => i === hole ? '、なに' : kana(v)).join('、').replace('、、', '、');
    return { key: 'seq:' + cells.join() + '/' + hole, text: opts.text || '□に はいる かずは？', say: (opts.say || '四角に入る数は、なにかな？'),
      hints: [['ブロックの かいだんを みて みよう', 'ブロックの階段を、見てみよう。'], ['じゅんばんに よんで みよう', '順番に、読んでみよう。' + heard + '。']],
      right: num(ans) + 'だね。',
      render(api){
        api.stage.append(el('div.sk-line', null, cells.map((v, i) => el('div.sk-step' + (i === hole ? '.hole' : ''), null, el('span.sk-tile' + (i === hole ? '.q' : ''), { text: i === hole ? '□' : String(v) })))));
        api.ask(ans);
      },
      /* the stair: as many blocks over each number as it says, and the step left out is empty */
      tool(api){ if ($('.sk-stair', api.stage)) return;
        $$('.sk-step', api.stage).forEach((s, i) => s.prepend(el('div.sk-stair', { style: { '--most': Math.max(...known) } }, i === hole ? null : range(1, cells[i]).map(() => el('i'))))); },
      strong(api){ Coach.pulse($$('.sk-step:not(.hole) .sk-tile', api.stage)); },
      reveal(api){ const t = $('.sk-tile.q', api.stage); if (t) t.textContent = String(ans); } };
  }
  /** two cards, and the blocks behind them to line up */
  function bigQ(a, b, small){
    const right = (a > b) !== !!small ? 0 : 1, word = small ? 'ちいさい' : 'おおきい', w = small ? '小さい' : '大きい';
    return { key: 'big:' + a + ',' + b + (small ? 's' : ''), text: word + ' かずは どっち？', say: w + '数は、どっちかな？',
      hints: [['ブロックに して くらべて みよう', 'ブロックにして、比べてみよう。'], small ? ['はしを そろえたよ。みじかいのは どっち？', '端をそろえたよ。短いのは、どっちかな？'] : ['はしを そろえたよ。はみだして いるのは どっち？', '端をそろえたよ。はみ出しているのは、どっちかな？']],
      right: num([a, b][right]) + 'のほうが、' + w + 'ね。',
      render(api){ api.stage.append(el('div.sk-versus', null, [a, b].map((v, i) => tappable(card(v, 'big'), () => $$('#school .lab-pad .lab-choice')[i].click()))));
        api.pick([a, b].map(v => ({ node: card(v), aria: String(v) })), right); },
      tool(api){ if ($('.sk-bars', api.stage)) return;
        api.stage.append(el('div.sk-bars', null, [a, b].map(v => el('div', null, el('b', { text: String(v) }), el('span.sk-bar', null, range(1, v).map(() => el('span.sk-block.b'))), v ? null : el('small', { text: 'ひとつも ない' }))))); },
      strong(api){ const m = Math.min(a, b); $$('.sk-bar', api.stage).forEach(r => Coach.pulse([...r.children].slice(m))); } };
  }
  /** a small empty plate on the card or key that says 0: what the numeral looks like when it is a thing.
      No words of its own, so what a screen reader and the tests read stays 「0」. */
  function emptyPlate(n){ if (n && !$('.sk-none', n)){ n.classList.add('nought'); n.append(el('i.sk-none', { 'aria-hidden': 'true' })); } }
  /** the same on the 0 among the answers. Only from the second hint on: with the first it would be the answer */
  const emptyKey = () => emptyPlate($('#school .lab-key[data-v="0"]'));
  /** eat them one by one, down to none */
  function zeroQ(n){
    let left, plate;
    return { key: 'zero:' + n, text: 'クッキーを 1まいずつ たべよう', say: 'クッキーを、一枚ずつ食べよう。お皿を押してね。',
      get hints(){ return left ? [['おさらを おすと、1まい たべるよ', 'お皿を押すと、一枚、食べるよ。']]
        : [['おさらの うえを よく みて みよう', 'お皿の上を、よく見てみよう。'], ['ひとつも ない ことを あらわす すうじが あるよ', '一つもないことを表す、数字があるよ。']]; },
      right: '一つもないことを、れい、と言うよ。',
      render(api){
        left = n;
        const draw = () => { clear(plate); range(1, left).forEach(() => plate.append(el('span', { text: '🍪' }))); };
        plate = el('div.sk-plate.sk-tap', { 'aria-label': 'おさら' }); draw();
        tappable(plate, () => { if (api.locked || !left) return; left--; draw(); Sound.sfx.count(left);
          if (left) Sound.say('あと、' + num(left) + '枚。', { delay: 0 }); else api.later(() => { api.prompt('おさらの うえは いくつ？', '全部、食べちゃった。お皿の上は、いくつかな？'); api.ask(0, { max: 5 }); }, 500); });
        api.stage.append(plate);
      },
      strong(){ if (!left) emptyKey(); }, where(){ return plate; }, solve(){ if (left) plate.click(); } };
  }

  /* ---------------- ひよこと たまご: one goes up, the other goes down ---------------- */
  const CHICK = '🐥', EGG = '🥚';
  const nest = (n, k) => el('div.sk-nest', null, range(0, n - 1).map(i => el('span.sk-egg' + (i < k ? '.born' : ''), { text: i < k ? CHICK : EGG })));
  const EGG_HINTS = n => [['ますに ' + n + 'こ ぶん ならべて みよう', '空いたマスを押して、' + num(n) + 'まで入れてみよう。'], filledHint(n, ['あとから いれた ブロックが たまごの かずだよ', 'あとから入れたブロックが、卵の数だよ。'])];
  /** hatch k of n, then how many eggs are left */
  function hatchQ(n, k){
    let born, box;
    return { key: 'hatch:' + n + ',' + k, text: 'たまごを おして ひよこを ' + waText(k) + ' うまれさせよう', say: '卵が、' + ko(n) + 'あるよ。卵を押して、ひよこを、' + waKana(k) + '、生まれさせよう。',
      get hints(){ return born < k ? [['しろい たまごを おして みよう', '白い卵を、押してみよう。']] : [['たまごを ゆびで さわって かぞえよう', '卵を、指で触って、数えてみよう。'], ['しろい たまごだけ かぞえるよ', '白い卵だけ、数えるよ。']]; },
      right: 'ひよこが' + waKana(k) + '、卵が' + ko(n - k) + '。合わせて、' + num(n) + 'だね。',
      render(api){
        born = 0; box = nest(n, 0); box.classList.add('sk-tap');
        [...box.children].forEach(e => tappable(e, () => {
          if (api.locked || born >= k || e.classList.contains('born')) return;
          born++; e.textContent = CHICK; e.classList.add('born'); Sound.sfx.count(born - 1); Sound.say(waKana(born), { delay: 0 });
          if (born === k) api.later(() => { box.classList.remove('sk-tap'); api.prompt('たまごは いくつ のこって いる？', '卵は、いくつ残っているかな？'); api.ask(n - k); }, 700);
        }));
        api.stage.append(box);
      },
      tool(api){ if (born === k) countOnce(api, $$('.sk-egg:not(.born)', api.stage)); },
      where(){ return $('.sk-egg:not(.born)', box); },
      solve(){ if (born < k) $('.sk-egg:not(.born)', box).click(); } };
  }
  /** the eggs under the hen, or only the numbers */
  function eggQ(n, k, numbers){
    return { key: 'egg:' + n + ',' + k, text: 'たまごが ' + n + 'こ。ひよこが ' + waText(k) + ' うまれたよ。たまごは いくつ？',
      say: '卵が、' + ko(n) + 'あったよ。ひよこが、' + waKana(k) + '、生まれたよ。残りの卵は、いくつかな？', hints: EGG_HINTS(n),
      right: 'ひよこが' + waKana(k) + 'なら、卵は' + ko(n - k) + 'だね。',
      render(api){
        api.stage.append(numbers ? el('div.sk-cards', null, el('span.sk-word', null, el('span', { text: CHICK + ' ひよこ' }), card(k)), el('span.sk-word', null, el('span', { text: EGG + ' たまご' }), card('?', 'q')))
          : el('div.sk-pair', null, nest(k, k), el('div.sk-cloth.hen', { role: 'img', 'aria-label': 'にわとりの したに かくれて いる' }, el('span', { text: '🐔' }), el('span.q', { text: '?' }))));
        api.ask(n - k);
      },
      tool(api){ fillUp(api, n, k); }, strong: pulseHoles,
      reveal(api){ const m = $('.q', api.stage); if (m) m.textContent = String(n - k); } };
  }
  /** the two rows side by side, one number missing */
  function tableQ(n, from, hole){
    const ks = range(from, from + 3), k = ks[hole];
    return { key: 'table:' + n + ',' + from + hole, text: 'ひよこと たまごで ' + n + '。□は いくつ？', say: 'ひよこと卵を合わせると、いつも、' + num(n) + 'だよ。四角に入る数は、なにかな？',
      hints: [['ひよこが 1わ ふえると、たまごは どうなって いる？', 'ひよこが一羽増えると、卵はどうなっているかな？ひょうを、横に見てみよう。'], ['マスを ' + n + 'まで いれて たしかめよう', 'マスを、' + num(n) + 'まで入れて、確かめよう。']],
      right: 'ひよこが一羽増えると、卵は一つ減るね。',
      render(api){
        const row = (name, vals, eggs) => el('div.sk-row', null, el('span.sk-rowname', { text: name }), vals.map((v, i) => el('span.sk-tile' + (eggs && i === hole ? '.q' : '') + (i === hole ? '.at' : ''), { text: eggs && i === hole ? '□' : String(v) })));
        api.stage.append(el('div.sk-table', null, row(CHICK + ' ひよこ', ks), row(EGG + ' たまご', ks.map(x => n - x), true)));
        api.ask(n - k);
      },
      tool(api){ Coach.pulse($$('.sk-tile:not(.q)', api.stage)); },
      strong(api){ fillUp(api, n, k); pulseHoles(api); },
      reveal(api){ const t = $('.sk-tile.q', api.stage); if (t) t.textContent = String(n - k); } };
  }
  /** what happens to the eggs when one more chick is born */
  function changeQ(n, k){
    const all = shuffle([['1こ へる', '一つ減る。', 1], ['1こ ふえる', '一つ増える。'], ['かわらない', '変わらない。']]), right = all.findIndex(x => x[2]);
    let box;
    return { key: 'change:' + n + ',' + k, text: 'ひよこが 1わ ふえると、たまごは？', say: 'ひよこが、もう一羽、生まれると、卵の数は、どうなるかな？',
      hints: [['たまごを 1こ おして、たしかめて みよう', '卵を一つ押して、確かめてみよう。'], ['たまごの かずを くらべて みよう', '生まれる前と、あとの、卵の数を、比べてみよう。']],
      right: 'ひよこが一つ増えると、卵は一つ減るね。',
      render(api){ box = nest(n, k); api.stage.append(box, el('div.sk-found')); api.pick(all.map(x => ({ label: x[0], say: x[1] })), right); },
      tool(api){ if (box.classList.contains('sk-tap')) return;
        box.classList.add('sk-tap');
        $$('.sk-egg:not(.born)', box).forEach(e => tappable(e, () => { if (api.locked || !box.classList.contains('sk-tap') || $('.sk-found', api.stage).firstChild) return;
          e.textContent = CHICK; e.classList.add('born'); Sound.sfx.place();
          $('.sk-found', api.stage).append(el('span', { text: 'たまご ' + (n - k) + 'こ → ' + (n - k - 1) + 'こ' })); })); },
      strong(){ const e = $('.sk-egg:not(.born)', box); if ($$('.born', box).length === k && e) e.click(); } };
  }
  /** ten seats: how many empty, and how many after one more sits down */
  function seatsQ(n, a){
    const seats = k => el('div.sk-seats', null, el('span.sk-bus', { text: '🚌', 'aria-hidden': 'true' }), el('div.sk-frame', null, range(0, n - 1).map(i => el('span.sk-seat' + (i < k ? '.on' : ''), { text: i < k ? '🧒' : '💺' }))));
    let now = a;
    return { key: 'seats:' + n + ',' + a, text: n + 'この せきに ' + a + 'にん すわったよ。あいて いる せきは？', say: ko(n) + 'の席に、' + nin(a) + '、座ったよ。空いている席は、いくつかな？',
      hints: [['あいて いる せきを さわって かぞえて みよう', '空いている席を、触って、数えてみよう。'], () => now === a ? ['あいて いる せきは いくつ？', '空いている席は、いくつかな？'] : ['ひとり すわると、あいて いる せきは ひとつ へるよ', '一人座ると、空いている席は、一つ減るよ。']],
      right: '一人増えると、空いている席は、一つ減るね。',
      render(api){ now = a; api.stage.append(seats(a));
        api.ask(n - a, { then(){ now = a + 1; clear(api.stage); api.stage.append(seats(now));
          api.prompt('もう ひとり すわったよ。あいて いる せきは？', 'もう一人、座ったよ。空いている席は、いくつになったかな？'); api.ask(n - now); } }); },
      tool(api){ countOnce(api, $$('.sk-seat:not(.on)', api.stage)); },
      strong(api){ if (now === a) Coach.glow($$('.sk-seat:not(.on)', api.stage)); } };
  }

  /* ---------------- なんばんめ ---------------- */
  const SIDE = { まえ: ['前', 1], うしろ: ['後ろ', 0], ひだり: ['左', 1], みぎ: ['右', 0], うえ: ['上', 1], した: ['下', 0] };
  const from = d => SIDE[d][0] + 'から、', nth = (i, n, d) => SIDE[d][1] ? i + 1 : n - i;
  /** the line, front at the left; `marks` numbers it from one side */
  function lineUp(n, who, d, tag){
    const ends = d === 'ひだり' || d === 'みぎ' ? ['ひだり', 'みぎ'] : ['まえ', 'うしろ'];
    const items = who.map((k, i) => el((tag || 'span') + '.sk-stand', tag === 'button' ? { type: 'button', 'aria-label': 'ならびの ' + (i + 1) + 'つめ', 'aria-pressed': 'false', dataset: { at: String(i) } } : { dataset: { at: String(i) } }, face(k)));
    return el('div.sk-queue', null, el('b.sk-end', { text: (ends[0] === 'まえ' ? '🚩 ' : '') + ends[0] }), el('div.sk-stands', null, items), el('b.sk-end', { text: ends[1] }));
  }
  const stands = api => $$('.sk-stand', api.stage);
  /** where the counting starts, and nothing more */
  function startMark(api, n, d){ const s = stands(api).find((x, i) => nth(i, n, d) === 1); if (s && !$('.ctag', s)) Coach.tag(s, 1); }
  function allMarks(api, n, d){ stands(api).forEach((s, i) => Coach.tag(s, nth(i, n, d))); }
  const shoe = i => ({ e: ['👟', '👞', '🥿', '👢', '👠', '🩴', '🥾', '👡'][i % 8] });
  /** the first k of them, or the kth one alone. box: shoes on a shelf (〜ばんめ) instead of people */
  function lineQ(o){
    const { n, k, d, all, box } = o, who = box ? shuffle(range(0, 7)).slice(0, n).map(shoe) : kids(n);
    const what = box ? k + 'ばんめの くつは どれ？' : all ? ninText(k) + ' えらぼう' : ninmeText(k) + 'は だれ？';
    const said = box ? banmeKana(k) + 'の靴は、どれかな？' : all ? nin(k) + '、選ぼう。選んだら、できたを押してね。' : ninme(k) + 'は、だれかな？';
    const inFirst = i => nth(i, n, d) <= k, isKth = i => nth(i, n, d) === k;
    const on = api => stands(api).filter(s => s.classList.contains('on'));
    return { key: 'line:' + [n, k, d, all ? 'c' : 'o', box ? 'b' : ''].join(), text: d + 'から ' + what, say: from(d) + said,
      hints: [[d + 'は こっち。ここが 1だよ', SIDE[d][0] + 'は、こっちだよ。数字の一から、数えてみよう。'],
        all ? [ninText(k) + 'は、1から ' + k + 'まで ぜんぶだよ', nin(k) + 'は、一から' + num(k) + 'まで、全部だよ。'] : [k + 'の すうじの ' + (box ? 'ひとつだけ' : 'ひとりだけ') + 'だよ', num(k) + 'の数字の、' + (box ? '一つだけだよ。' : '一人だけだよ。')]],
      right: from(d) + (box ? banmeKana(k) : all ? nin(k) : ninme(k)) + 'だね。',
      render(api){
        api.stage.append(lineUp(n, who, d, 'button'));
        stands(api).forEach((s, i) => s.addEventListener('click', () => {
          if (api.locked) return;
          if (all){ const v = s.classList.toggle('on'); s.setAttribute('aria-pressed', String(v)); api.note(null); Sound.sfx.tap(); return; }
          if (isKth(i)){ s.classList.add('on'); api.done(); }
          else { s.classList.remove('no'); void s.offsetWidth; s.classList.add('no'); api.later(() => s.classList.remove('no'), 460); api.miss(i); }
        }));
        if (all) api.ready(() => { if (!on(api).length){ api.note('ともだちを おして えらんでね', '友だちを押して、選んでね。'); return null; }
          return stands(api).every((s, i) => s.classList.contains('on') === inFirst(i)); });
      },
      tool(api){ startMark(api, n, d); }, strong(api){ allMarks(api, n, d); },
      where(api){ return all ? stands(api).find((s, i) => s.classList.contains('on') !== inFirst(i)) || $('.sc-ready', api.controls) : stands(api).find((s, i) => isKth(i)); },
      solve(api){ if (!all){ stands(api).find((s, i) => isKth(i)).click(); return; }
        stands(api).forEach((s, i) => { if (s.classList.contains('on') !== inFirst(i)) s.click(); }); $('.sc-ready', api.controls).click(); },
      fail(api){ if (!all){ stands(api).find((s, i) => !isKth(i)).click(); return; }
        stands(api).forEach((s, i) => { if (s.classList.contains('on') !== isKth(i)) s.click(); }); $('.sc-ready', api.controls).click(); } };
  }
  /** a line with some ringed: is that 3にん or 3にんめ? */
  function saysQ(n, k, all){
    const who = kids(n), words = [ninText(k), ninmeText(k)], says = [nin(k), ninme(k)];
    return { key: 'says:' + [n, k, all ? 'c' : 'o'].join(), text: 'まるの なかは どっち？', say: '丸の中は、どっちかな？前から、' + nin(k) + '。前から、' + ninme(k) + '。',
      hints: [['まるの なかの こは なんにん いる？', '丸の中の子は、何人いるかな？'], ['「め」が つくと ひとりだけだよ', '「め」が付くと、一人だけだよ。']],
      right: '前から、' + says[all ? 0 : 1] + 'だね。',
      render(api){ api.stage.append(lineUp(n, who, 'まえ')); stands(api).forEach((s, i) => s.classList.toggle('on', all ? i < k : i === k - 1));
        api.pick(words.map((w, i) => ({ label: 'まえから ' + w, say: '前から、' + says[i] + '。' })), all ? 0 : 1); },
      tool(api){ allMarks(api, n, 'まえ'); } };
  }
  /** the same one, counted from the other end */
  function otherQ(n, k, d){
    const who = kids(n), o = { まえ: 'うしろ', うしろ: 'まえ', ひだり: 'みぎ', みぎ: 'ひだり' }[d], ans = n + 1 - k;
    return { key: 'other:' + [n, k, d].join(), text: d + 'から ' + ninmeText(k) + 'の こは、' + o + 'から なんにんめ？', say: from(d) + ninme(k) + 'の子は、' + from(o) + 'なんにんめかな？',
      hints: [[o + 'は こっち。ここが 1だよ', SIDE[o][0] + 'は、こっちだよ。数字の一から、数えてみよう。'], ['まるの この すうじを みて みよう', '丸の子の、数字を見てみよう。']],
      right: from(d) + ninme(k) + 'は、' + from(o) + ninme(ans) + '。同じ子だね。',
      render(api){ api.stage.append(lineUp(n, who, d)); stands(api).forEach((s, i) => s.classList.toggle('on', nth(i, n, d) === k)); api.ask(ans, { min: 1, max: n }); },
      tool(api){ startMark(api, n, o); }, strong(api){ allMarks(api, n, o); } };
  }
  /** one child, two true-or-false pairs of names for the place */
  function bothQ(n, k){
    const who = kids(n), b = n + 1 - k, opts = shuffle([[k, b, 1], [b, k]]), right = opts.findIndex(x => x[2]);
    return { key: 'both:' + n + ',' + k, text: 'まるの こは どこに いる？', say: '丸の子は、どこにいるかな？前からと、後ろからの、両方を数えて、選ぼう。',
      hints: [['まえから なんにんめ？ かぞえて みよう', '前から、何人目かな？数えてみよう。'], ['したの すうじは うしろから かぞえた かずだよ', '下の数字は、後ろから数えた数だよ。']],
      right: '前から、' + ninme(k) + '。後ろから、' + ninme(b) + '。どちらも、同じ場所だね。',
      render(api){ api.stage.append(lineUp(n, who, 'まえ')); stands(api).forEach((s, i) => s.classList.toggle('on', i === k - 1));
        api.pick(opts.map(x => ({ label: 'まえから ' + x[0] + '・うしろから ' + x[1], say: '前から、' + ninme(x[0]) + '。後ろから、' + ninme(x[1]) + '。' })), right); },
      tool(api){ allMarks(api, n, 'まえ'); },
      strong(api){ stands(api).forEach((s, i) => { if (!$('.sk-under', s)) s.append(el('small.sk-under', { text: String(n - i) })); }); } };
  }
  /* the shoe shelf: rows and columns */
  function shelf(R, C, tag){
    return el('div.sk-shelf', { style: { '--cols': C } }, range(0, R * C - 1).map(i => el((tag || 'button') + '.sk-box', { type: tag ? null : 'button', dataset: { r: String(Math.floor(i / C)), c: String(i % C) },
      'aria-label': 'うえから ' + (Math.floor(i / C) + 1) + '、ひだりから ' + (i % C + 1) })));
  }
  const boxes = api => $$('.sk-box', api.stage);
  /** numbers down the side (v) or along the edge (h), counted from the side that was said */
  function edge(api, R, C, d, only1){
    const down = d === 'うえ' || d === 'した', n = down ? R : C, end = SIDE[d][1];
    boxes(api).forEach(b => { const i = Number(down ? b.dataset.r : b.dataset.c), other = Number(down ? b.dataset.c : b.dataset.r), k = nth(i, n, d);
      if (other === 0 && (!only1 || k === 1)) b.append(el('small.sk-edge.' + (down ? 'v' : 'h'), { text: String(k), 'aria-hidden': 'true' })); });
    return end;
  }
  const clearEdge = (api, cls) => $$('.sk-edge.' + cls, api.stage).forEach(x => x.remove());
  function shelfQ(o){
    const { R, C, r, c, v, h } = o, hit = b => nth(Number(b.dataset.r), R, v) === r && nth(Number(b.dataset.c), C, h) === c;
    return { key: 'shelf:' + [R, C, r, c, v, h].join(), text: v + 'から ' + r + 'ばんめ、' + h + 'から ' + c + 'ばんめは どこ？', say: from(v) + banmeKana(r) + '。' + from(h) + banmeKana(c) + '。その靴箱は、どこかな？',
      hints: [['まず ' + v + 'から ' + r + 'ばんめの だんを さがそう', 'まず、' + from(v) + banmeKana(r) + 'の段を、探そう。'], ['その だんで ' + h + 'から ' + c + 'ばんめだよ', 'その段で、' + from(h) + banmeKana(c) + 'だよ。']],
      right: from(v) + banmeKana(r) + '、' + from(h) + banmeKana(c) + 'だね。',
      render(api){ api.stage.append(shelf(R, C)); boxes(api).forEach(b => b.addEventListener('click', () => {
        if (api.locked) return;
        if (hit(b)){ b.classList.add('on'); b.append(el('span', { text: '👟' })); api.done(); }
        else { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); api.later(() => b.classList.remove('no'), 460); api.miss(); } })); },
      tool(api){ clearEdge(api, 'v'); edge(api, R, C, v); },
      strong(api){ clearEdge(api, 'h'); edge(api, R, C, h); boxes(api).forEach(b => b.classList.toggle('lane', nth(Number(b.dataset.r), R, v) === r)); },
      where(api){ return boxes(api).find(hit); }, solve(api){ boxes(api).find(hit).click(); }, fail(api){ boxes(api).find(b => !hit(b)).click(); } };
  }
  /** choose a box of one's own, and say where it is in two ways */
  function myBoxQ(R, C){
    const v = pick(['うえ', 'した']), h = pick(['ひだり', 'みぎ']); let mine = null, side = null;
    const ask2 = (api, d, i, n, then) => { side = d; api.prompt('きみの くつばこは ' + d + 'から なんばんめ？', 'きみの靴箱は、' + from(d) + '何番目かな？'); api.ask(nth(i, n, d), { min: 1, max: n, then }); };
    return { key: 'mybox:' + v + h, text: 'じぶんの くつばこを えらぼう', say: '自分の靴箱を、一つ選ぼう。どこでもいいよ。',
      get hints(){ return !side ? [['じぶんの くつばこを ひとつ えらぼう。どこでも いいよ', '自分の靴箱を、一つ選ぼう。どこでもいいよ。']] : [['はしから じゅんに かぞえて みよう', '端から順に、数えてみよう。'], ['すうじが ついたよ。きみの くつばこの すうじは？', '数字がついたよ。きみの靴箱の、数字はいくつかな？']]; },
      right: '場所を、ちゃんと言えたね。',
      render(api){ mine = null; side = null; api.stage.append(shelf(R, C));
        boxes(api).forEach(b => b.addEventListener('click', () => {
          if (api.locked || mine) return;
          mine = b; b.classList.add('on'); b.append(el('span', { text: '👟' })); Sound.sfx.place();
          api.later(() => ask2(api, v, Number(b.dataset.r), R, () => { clearEdge(api, 'v'); ask2(api, h, Number(b.dataset.c), C); }), 600);
        })); },
      tool(api){ if (!side) return; const cls = side === v ? 'v' : 'h'; if (!$('.sk-edge.' + cls, api.stage)) edge(api, R, C, side, true); },
      strong(api){ if (!side) return; clearEdge(api, side === v ? 'v' : 'h'); edge(api, R, C, side); },
      where(api){ return boxes(api)[0]; }, solve(api){ if (!mine) boxes(api)[1].click(); } };
  }

  return { parts: { frame, countOnce, emptyPlate, emptyKey, card, face, kids, THINGS }, THINGS, countQ, sameQ, makeQ, writeQ, giveQ, enoughQ, splitQ, freeQ, seqQ, bigQ, zeroQ, hatchQ, eggQ, tableQ, changeQ, seatsQ,
    lineQ, saysQ, otherQ, bothQ, shelfQ, myBoxQ };
})();
