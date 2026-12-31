/* ===========================================================
   89 — しょうがっこうの さんすう: たしざん and ひきざん boards
   =========================================================== */
'use strict';

/* The boards of units 3 and 4, made the same way as those in 89-schoolkit.js (see the
   shape of a question there). Every sum comes from one of five little stories, because
   the hard part of these units is not the counting but seeing which story is which:

     join  あわせる   two plates put together          a ＋ b
     more  ふえる     some more come                   a ＋ b
     less  へる       some go away                     a − b
     rest  のこり     of all of them, the other kind   a − b
     diff  ちがい     one row against another          a − b

   One story gives its words, its picture and its equation, so what is asked and what is
   drawn cannot come apart. When a child is stuck the same blocks come out for all of
   them — two colours for ＋, some to take off for −, two rows for ちがい. */
const SchoolSums = (() => {
  const { frame, countOnce, emptyPlate, emptyKey } = SchoolKit.parts;
  const num = numKana, name = t => t.s || t.n;
  const PLUS = '＋', MINUS = '−';
  const FOOD = [{ e: '🍎', n: 'りんご' }, { e: '🍙', n: 'おにぎり' }, { e: '🍩', n: 'ドーナツ' }, { e: '🍓', n: 'いちご' }, { e: '🍊', n: 'みかん' }]
    .map(t => Object.assign(t, { act: ['たべたよ', '食べたよ'], none: ['ひとつも たべなかったよ', '一つも食べなかったよ'] }));
  const LENT = [{ e: '📘', n: 'ほん', s: '本', counter: 'satsu', act: ['かりて いったよ', '借りていったよ'] }, { e: '💙', n: 'シール', counter: 'mai', act: ['はったよ', '貼ったよ'] }];
  const two = (n, s, counter, blue, red) => ({ n, s, counter, x: { e: blue, n: 'あおい ' + n, s: '青い' + (s || n) }, y: { e: red, n: 'あかい ' + n, s: '赤い' + (s || n) } });
  const KINDS2 = [two('ほん', '本', 'satsu', '📘', '📕'), two('ボール', null, 'ko', '🔵', '🔴'), two('シール', null, 'mai', '💙', '❤️')];
  const VERSUS = [{ counter: 'hiki', x: { e: '🐶', n: 'いぬ', s: '犬' }, y: { e: '🐱', n: 'ねこ', s: '猫' } }, { counter: 'hiki', x: { e: '🐟', n: 'さかな', s: '魚' }, y: { e: '🐢', n: 'かめ', s: '亀' } }, KINDS2[0], KINDS2[1]];
  const THINGS = { join: FOOD, more: FOOD, less: FOOD, lent: LENT, rest: KINDS2, diff: VERSUS };
  const HOW = { ko: 'なんこ', satsu: 'なんさつ', mai: 'なんまい', hiki: 'なんびき' };
  const how = t => HOW[t.counter || 'ko'];
  const opOf = k => k === 'join' || k === 'more' ? PLUS : MINUS;
  const sign = op => op === PLUS ? 'p' : 'm';
  const work = (op, a, b) => op === PLUS ? a + b : a - b;
  const eqText = (op, a, b) => a + op + b, eqSay = (op, a, b) => num(a) + (op === PLUS ? '、たす、' : '、ひく、') + num(b);
  const right = (op, a, b) => eqSay(op, a, b) + 'は、' + num(work(op, a, b)) + 'だね。';

  /** the words: { text, say }. rev (diff): the smaller one is named first, and is the upper row
      of the picture. With the greater always first, the equation is made by taking the numbers
      as they come, without looking which there are more of */
  function story(k, a, b, t, rev){
    const c = n => thingCountText(t, n), s = n => thingCountKana(t, n), h = how(t);
    if (k === 'join') return { text: t.n + 'が あかい おさらに ' + c(a) + '、あおい おさらに ' + c(b) + '。あわせて ' + h + '？',
      say: name(t) + 'が、赤いおさらに、' + s(a) + '。青いおさらに、' + s(b) + '。合わせて、' + h + 'かな？' };
    if (k === 'more') return { text: t.n + 'が ' + c(a) + '。' + c(b) + ' もらったよ。ぜんぶで ' + h + '？',
      say: name(t) + 'が、' + s(a) + 'あるよ。' + s(b) + '、もらったよ。全部で、' + h + 'かな？' };
    if (k === 'less') return { text: t.n + 'が ' + c(a) + '。' + (b || !t.none ? c(b) + ' ' + t.act[0] : t.none[0]) + '。のこりは ' + h + '？',
      say: name(t) + 'が、' + s(a) + 'あるよ。' + (b || !t.none ? s(b) + '、' + t.act[1] : t.none[1]) + '。残りは、' + h + 'かな？' };
    if (k === 'rest') return { text: t.n + 'が ぜんぶで ' + c(a) + '。' + t.x.n + 'は ' + c(b) + '。' + t.y.n + 'は ' + h + '？',
      say: name(t) + 'が、全部で、' + s(a) + '。' + t.x.s + 'は、' + s(b) + '。' + t.y.s + 'は、' + h + 'かな？' };
    const L = [[t.x, a], [t.y, b]];
    if (rev) L.reverse();
    return { text: L.map(([x, n]) => x.n + 'が ' + c(n)).join('、') + '。ちがいは ' + h + '？',
      say: L.map(([x, n]) => name(x) + 'が、' + s(n)).join('。') + '。違いは、' + h + 'かな？' };
  }

  /* ---------------- the pictures ---------------- */
  const bit = (e, cls) => el('span.sk-thing' + (cls || ''), { text: e });
  const wide = n => String(Math.max(1, Math.min(5, n)));
  /** a plate of n; the last `off` of them gone */
  const dish = (n, e, cls, off) => el('div.sk-dish' + (cls || ''), { style: { '--n': wide(n) } }, range(0, n - 1).map(i => bit(e, i >= n - (off || 0) ? '.gone.out' : '')));
  /** a box with its lid on: how many is written on it */
  const lid = (t, n, cls) => el('div.sk-lid' + (cls || ''), { role: 'img', 'aria-label': 'はこの なか ' + thingCountText(t, n) }, el('span', { text: t.e }), el('b', { text: String(n) }));
  const arrow = d => el('span.sk-arrow', { text: d, 'aria-hidden': 'true' });
  const cloth = () => el('div.sk-cloth.red', { role: 'img', 'aria-label': 'かくれて いる' }, el('span.q', { text: '?' }));
  /** hide: what would let the answer be counted straight off is under a lid or a cloth */
  function scene(k, a, b, t, hide, rev){
    const box = el('div.sk-scene.' + k);
    if (k === 'join') box.append(hide ? lid(t, a, '.red') : dish(a, t.e, '.red'), dish(b, t.e, '.blue'));
    else if (k === 'more') box.append(hide ? lid(t, a) : dish(a, t.e), arrow('⬅️'), dish(b, t.e, '.loose'));
    else if (k === 'less') box.append(...(hide ? [lid(t, a), arrow('➡️'), dish(b, t.e, '.loose')] : [dish(a, t.e, '', b)]));
    else if (k === 'rest') box.append(dish(b, t.x.e, '.shelf'), hide ? cloth() : dish(a - b, t.y.e, '.shelf'));
    else box.append(el('div.sk-pairrows' + (hide ? '.apart' : ''), null, (rev ? [[t.y, b], [t.x, a]] : [[t.x, a], [t.y, b]]).map(([x, n]) => el('div', null, range(1, n).map(() => bit(x.e))))));
    return box;
  }
  /** a story with no picture: only what it is about */
  const asked = t => el('div.sk-asked', { text: t.x ? t.x.e + ' ' + t.y.e : t.e, 'aria-hidden': 'true' });
  const groups = root => $$('.sk-dish, .sk-lid, .sk-pairrows > div', root);
  /** 3 ＋ 2 ＝ □ */
  function eqRow(parts, ans){
    return el('div.sk-eq', null, parts.map(p => el('span' + (typeof p === 'number' ? '.sk-num' : '.sk-op'), { text: String(p) })), el('span.sk-op', { text: '＝' }),
      el('span.sk-num.ans' + (ans == null ? '.q' : ''), { text: ans == null ? '□' : String(ans) }));
  }
  const showAns = (api, v) => { const n = $('.sk-eq .ans', api.stage); if (n){ n.textContent = String(v); n.classList.remove('q'); } };

  /* ---------------- the blocks that come out to help ---------------- */
  const goOn = a => [a + 'の つぎから かぞえて みよう', num(a) + 'の次から、続けて数えてみよう。'];
  const HINTS = {
    sum: (a, b) => [['ブロックを さわって かぞえて みよう', 'ブロックを触って、数えてみよう。'],
      !b ? ['あおい ブロックは ひとつも ないね', '青いブロックは、一つもないね。数は、変わるかな？'] : !a ? ['あおい ブロックだけ あるね', '青いブロックだけ、あるね。数えてみよう。'] : goOn(a)],
    take: (a, b) => [b ? ['ブロックを ' + b + 'こ とって みよう', 'ブロックを押して、' + koKana(b) + '、取ってみよう。'] : ['ひとつも とらないよ。ブロックは いくつ？', '一つも取らないよ。ブロックは、いくつかな？'],
      ['のこった ブロックを みて みよう', '残ったブロックを、見てみよう。いくつあるかな？']],
    diff: () => [['1こずつ ならべて くらべて みよう', '一こずつ、並べて、比べてみよう。'], ['はみだした ブロックを かぞえて みよう', 'はみ出したブロックを、数えてみよう。']]
  };
  const way = k => k === 'join' || k === 'more' ? 'sum' : k === 'diff' ? 'diff' : 'take';
  const hintsOf = (k, a, b) => HINTS[way(k)](a, b);
  function aid(api, k, a, b, rev){
    if ($('.sk-aid', api.stage)) return;
    const w = way(k), box = el('div.sk-aid.' + w);
    // the row spread out in the picture is lined up too: each one under its partner
    if (w === 'diff') $$('.sk-pairrows.apart', api.stage).forEach(n => n.classList.remove('apart'));
    if (w === 'diff') box.append(...(rev ? [[b, 'a'], [a, 'b']] : [[a, 'b'], [b, 'a']]).map(([n, c]) => el('div.sk-bar', null, range(1, n).map(() => el('span.sk-block.' + c)))));
    else {
      const f = frame(w === 'sum' ? a + b : a, i => w === 'take' || i < a ? 'a' : 'b');
      box.append(f);
      if (w === 'sum') countOnce(api, [...f.children]); else if (b) taking(api, f, b);
    }
    api.stage.append(box);
  }
  /** press a block and it is taken off, b times and no more */
  function taking(api, f, b){
    const gone = () => $$('.sk-block.hole', f).length;
    [...f.children].forEach(x => { x.classList.add('sk-tap');
      tappable(x, () => {
        if (api.locked || gone() >= b || x.classList.contains('hole')) return;
        takeOff(x); const k = gone(); Sound.sfx.count(Math.min(k - 1, 10)); Sound.say(countUpKana(k), { delay: 0, rate: 1.08 });
      }); });
  }
  const takeOff = x => { x.classList.remove('a'); x.classList.add('hole'); };
  /** the same blocks with more of it done: what is left to do is to count */
  function aidMore(api, k, a, b, rev){
    aid(api, k, a, b, rev);
    if (!work(opOf(k), a, b)) emptyKey();
    const w = way(k), box = $('.sk-aid', api.stage);
    if (w === 'diff'){ Coach.pulse([...box.children[rev ? 1 : 0].children].slice(b)); return; }
    const all = $$('.sk-block', box);
    if (w === 'sum'){ if (a && b) Coach.tag(all[a - 1], a); Coach.pulse(b ? all.slice(a) : all); return; }
    let gone = all.filter(x => x.classList.contains('hole')).length;
    all.slice().reverse().forEach(x => { if (gone < b && !x.classList.contains('hole')){ gone++; takeOff(x); } });
    Coach.pulse(all.filter(x => !x.classList.contains('hole')));
  }

  /* ---------------- working one out ---------------- */
  /** view: 'pic' (picture and equation), 'cover' (the same, part of it hidden), 'blocks',
      'eq' (the equation alone), 'words' (the story alone) */
  function calcQ(o){
    const { k, a, b, view } = o, t = o.t || pick(THINGS[k]), op = opOf(k), ans = work(op, a, b), bare = view === 'eq' || view === 'blocks';
    const s = bare ? { text: eqText(op, a, b) + 'は いくつ？', say: eqSay(op, a, b) + 'は、いくつかな？' } : story(k, a, b, t, o.rev);
    return { key: 'calc:' + k + sign(op) + a + ',' + b + view, text: s.text, say: s.say, hints: hintsOf(k, a, b), right: right(op, a, b),
      render(api){
        if (view === 'pic' || view === 'cover') api.stage.append(scene(k, a, b, t, view === 'cover', o.rev));
        if (view === 'words') api.stage.append(asked(t), el('span.sk-num.big.q.lone', { text: '?' })); else api.stage.append(eqRow([a, op, b]));
        if (view === 'blocks') aid(api, k, a, b, o.rev);
        api.ask(ans);
      },
      tool(api){ if (view === 'blocks') Coach.pulse($$('.sk-aid .sk-block:not(.hole)', api.stage)); else aid(api, k, a, b, o.rev); },
      strong(api){ aidMore(api, k, a, b, o.rev); },
      reveal(api){ showAns(api, ans); const c = $('.sk-cloth .q', api.stage), m = $('.lone', api.stage); if (c) c.textContent = String(ans); if (m) m.replaceWith(eqRow([a, op, b], ans)); } };
  }

  /* ---------------- making the equation ---------------- */
  const WHY = { join: ['「あわせて」の ときは ＋（たす）だよ', '合わせる時は、たす、だよ。'], more: ['「ふえる」ときは ＋（たす）だよ', '増える時は、たす、だよ。'],
    less: ['「へる」ときは −（ひく）だよ', '減る時は、ひく、だよ。'], rest: ['ぜんぶから かたほうを とるから −（ひく）だよ', '全部から、片方を取るから、ひく、だよ。'],
    none: ['たべる おはなしは −（ひく）だよ', '食べるお話は、ひく、だよ。'],
    diff: ['おおきい かずから ちいさい かずを ひくよ', '大きい数から、小さい数を、ひくよ。'] };
  const GO = '式を作って、できたを押してね。';
  /** number cards and ＋ − into three places, then the answer. view: 'pic', 'cover' or 'words'.
      For ＋ either order is right: 3＋2 and 2＋3 are both a true way to write it. */
  function equationQ(o){
    const { k, a, b, view } = o, t = o.t || pick(THINGS[k]), op = opOf(k), ans = work(op, a, b), s = story(k, a, b, t, o.rev);
    const nums = [...new Set([a, b, ans].concat(distractors(b, 3, 0, 10, 3)))].slice(0, 4).sort((x, y) => x - y);
    let put, slots, made;
    const goal = () => op === PLUS && put[0] === b ? [b, op, a] : [a, op, b];
    const wrongAt = () => { const g = goal(); return put.findIndex((v, i) => v !== null && v !== g[i]); };
    const paint = () => slots.forEach((n, i) => { n.textContent = put[i] === null ? '' : String(put[i]); n.classList.toggle('filled', put[i] !== null); });
    const cardOf = (api, v) => $$('.sk-cardbtn', api.stage).find(n => n.dataset.card === String(v));
    function place(api, v){
      // a double tap is one card; for 3＋3 the card is tapped twice, more slowly
      if (api.locked || made || UI.echo(250)) return;
      api.note(null);
      const i = v === PLUS || v === MINUS ? 1 : put[0] === null ? 0 : put[2] === null ? 2 : -1;
      if (i < 0){ api.note('うえの カードを おすと、もどせるよ', '上のカードを押すと、戻せるよ。'); return; }
      put[i] = v; Sound.sfx.place(); paint();
    }
    return { key: 'equation:' + k + sign(op) + a + ',' + b + view, text: s.text + ' しきを つくろう', say: s.say + GO,
      get hints(){ return made ? hintsOf(k, a, b) : k === 'less' && !b && t.none ? [['「ひとつも たべなかった」を すうじに すると？', '一つも食べなかったね。その数は、いくつかな？'], WHY.none]
        // the smaller named first: put in as they come they would be the wrong way round
        : k === 'diff' && o.rev ? [HINTS.diff()[0], WHY.diff] : [['おはなしの かずを、じゅんばんに いれて みよう', 'お話に出てきた数を、順番に入れてみよう。'], WHY[k]]; },
      right: right(op, a, b),
      render(api){
        put = [null, null, null]; made = false;
        api.stage.append(view === 'words' ? asked(t) : scene(k, a, b, t, view === 'cover', o.rev));
        slots = [0, 1, 2].map(i => el('button.sk-cardslot' + (i === 1 ? '.op' : ''), { type: 'button', 'aria-label': ['まえの かず', 'たすか ひくか', 'うしろの かず'][i],
          onclick(){ if (api.locked || made || put[i] === null) return; put[i] = null; Sound.sfx.tap(); paint(); } }));
        api.stage.append(el('div.sk-eq', null, slots, el('span.sk-op', { text: '＝' }), el('span.sk-num.q.ans', { text: '□' })),
          el('div.sk-hand', null, [nums, [PLUS, MINUS]].map(set => el('div', null, set.map(v => el('button.sk-cardbtn' + (typeof v === 'number' ? '' : '.op'), { type: 'button', dataset: { card: String(v), repeat: 'card' },
            'aria-label': v === PLUS ? 'たす' : v === MINUS ? 'ひく' : String(v), text: String(v), onclick(){ place(api, v); } }))))));
        api.ready(() => {
          if (put.includes(null)){ api.note('3つの ますに カードを いれてね', '三つのマスに、カードを入れてね。'); return null; }
          return wrongAt() < 0;
        }, () => {
          made = true; $('.sk-hand', api.stage).remove(); slots.forEach(n => { n.disabled = true; });
          api.prompt(eqText(op, put[0], put[2]) + 'の こたえは？', '式ができたね。' + eqSay(op, put[0], put[2]) + 'は、いくつかな？');
          api.ask(ans);
        });
      },
      tool(api){
        if (made){ aid(api, k, a, b, o.rev); return; }
        const n = $('.sk-asked', api.stage);
        if (!a || !b) emptyPlate(cardOf(api, 0));   // a nought in the story, to be found among the cards
        if (n) n.replaceWith(scene(k, a, b, t, k !== 'diff', o.rev)); else Coach.pulse(groups(api.stage));
      },
      strong(api){ if (made){ aidMore(api, k, a, b, o.rev); return; } if (put[0] !== goal()[0]){ put[0] = a; paint(); } },
      where(api){ const w = wrongAt(), i = put.indexOf(null); return w >= 0 ? slots[w] : i < 0 ? $('.sc-ready', api.controls) : cardOf(api, goal()[i]); },
      reveal(api){ showAns(api, ans); },
      solve(api){ const w = wrongAt(); if (w >= 0) slots[w].click(); else if (put.includes(null)) cardOf(api, goal()[put.indexOf(null)]).click(); else $('.sc-ready', api.controls).click(); },
      fail(api){ [0, 2].forEach(i => { if (put[i] === null) cardOf(api, i ? b : a).click(); }); cardOf(api, op === PLUS ? MINUS : PLUS).click(); $('.sc-ready', api.controls).click(); } };
  }

  /* ---------------- moved by hand, before it is taught ---------------- */
  const DO = {
    join: () => ['おさらを おして、いっしょに しよう', 'おさらを押して、一緒にしよう。'],
    more: t => ['もらった ' + t.n + 'を おして、いれよう', 'もらった' + name(t) + 'を押して、入れよう。'],
    less: (t, b, a) => [t.n + 'が ' + thingCountText(t, a) + '。' + thingCountText(t, b) + ' おして、たべよう', name(t) + 'が、' + thingCountKana(t, a) + 'あるよ。' + thingCountKana(t, b) + '、押して、食べよう。'],
    rest: (t, b) => ['ブロックを ' + b + 'こ とろう。' + t.x.n + 'の ぶんだよ', 'ブロックを、' + koKana(b) + '、取ろう。' + t.x.s + 'の分だよ。'],
    diff: t => [t.y.n + 'を おして、' + t.x.n + 'と ならべよう', name(t.y) + 'を押して、' + name(t.x) + 'と並べよう。']
  };
  function actQ(o){
    const { k, a, b } = o, t = o.t || pick(THINGS[k]), op = opOf(k), ans = work(op, a, b), s = story(k, a, b, t), d = DO[k](t, b, a);
    /* the story without its question first (eating is told as it is done); the question once the hands have done it */
    const tail = s.text.split('。').pop(), tailSay = s.say.split('。').pop();
    let moved, todo, left;
    return { key: 'act:' + k + sign(op) + a + ',' + b, text: (k === 'less' ? '' : s.text.slice(0, -tail.length)) + d[0], say: (k === 'less' ? '' : s.say.slice(0, -tailSay.length)) + d[1],
      get hints(){ return !moved ? [d, d] : way(k) === 'sum' ? [['ひとつずつ さわって かぞえて みよう', '一つずつ触って、数えてみよう。'], a && b ? goOn(a) : ['ぜんぶ かぞえて みよう', '全部、数えてみよう。']]
        : ans ? [['のこって いる ものを さわって かぞえて みよう', '残っているものを触って、数えてみよう。'], ['ひかって いる ものだけ かぞえるよ', '光っているものだけ、数えるよ。']]
        : [['のこって いる ものは ある？', '残っているものは、あるかな？'], ['ひとつも ない ことを あらわす すうじだよ', '一つもないことを表す、数字だよ。']]; },
      right: right(op, a, b),
      render(api){
        moved = false; todo = []; left = () => [];
        const over = () => api.later(() => { moved = true; api.prompt(tail, tailSay); api.ask(ans); }, 600);
        /* b of these to press, any of them; each does fn once */
        const each = (nodes, fn) => { let n = 0; todo = nodes;
          nodes.forEach(x => { x.classList.add('sk-tap', 'sk-go');
            tappable(x, () => {
              if (api.locked || !todo.includes(x)) return;
              n++; todo = n === b ? [] : todo.filter(y => y !== x); fn(x, n); Sound.sfx.count(Math.min(n - 1, 10));
              nodes.forEach(y => y.classList.toggle('sk-go', todo.includes(y)));
              if (n === b) over();
            }); }); };
        if (k === 'join'){
          const L = dish(a, t.e, '.red'), R = dish(b, t.e, '.blue');
          todo = [L, R]; left = () => [...L.children];
          [L, R].forEach(x => { x.classList.add('sk-tap', 'sk-go'); tappable(x, () => {
            if (api.locked || !todo.length) return;
            todo = []; Sound.sfx.place(); L.append(...R.children); R.remove(); L.style.setProperty('--n', wide(a + b)); L.classList.remove('sk-tap', 'sk-go', 'red'); over(); }); });
          api.stage.append(el('div.sk-scene.join', null, L, R));
        } else if (k === 'more'){
          const L = dish(a, t.e), R = dish(b, t.e, '.loose'); left = () => [...L.children];
          api.stage.append(el('div.sk-scene.more', null, L, arrow('⬅️'), R));
          each([...R.children], x => { L.append(bit(t.e)); L.style.setProperty('--n', wide(L.children.length)); x.classList.add('gone'); });
        } else if (k === 'less'){
          const L = dish(a, t.e); left = () => $$('.sk-thing:not(.gone)', L);
          api.stage.append(el('div.sk-scene.less', null, L)); each([...L.children], x => x.classList.add('gone', 'out'));
        } else if (k === 'rest'){
          const f = frame(a, () => 'a'); left = () => $$('.sk-block:not(.hole)', f);
          api.stage.append(scene(k, a, b, t, true), f); each([...f.children], takeOff);
        } else {
          const X = el('div', null, range(1, a).map(() => bit(t.x.e))), Y = el('div', null, range(1, a).map(() => el('span.sk-spot'))), R = dish(b, t.y.e, '.loose');
          left = () => [...X.children].slice(b);
          api.stage.append(el('div.sk-pairrows', null, X, Y), R); each([...R.children], (x, n) => { x.classList.add('gone'); Y.children[n - 1].append(bit(t.y.e)); });
        }
      },
      tool(api){ if (!moved) Coach.pulse(todo); else countOnce(api, left()); },
      strong(api){ if (!moved) return; if (!ans) emptyKey(); const L = left(), sum = way(k) === 'sum' && a && b; if (sum) Coach.tag(L[a - 1], a); Coach.glow(sum ? L.slice(a) : L); },
      where(){ return todo[0]; }, solve(){ if (todo[0]) todo[0].click(); },
      reveal(api){ api.stage.append(eqRow([a, op, b], ans)); } };
  }

  /* ---------------- which goes with which ---------------- */
  const eqCard = (op, a, b, tag) => el((tag || 'span') + '.sk-eqcard', null, el('span', { text: eqText(op, a, b) }));
  /** the equation in dots: two colours, or some struck off; hide: the second number as empty places */
  const dots = (op, a, b, hide) => el('div.sk-dots', null, range(0, (op === PLUS ? a + b : a) - 1).map(i => el('i.' + (op === PLUS ? (i < a ? 'a' : hide ? 'h' : 'b') : i < a - b ? 'a' : 'x'))));
  const SAMENUM = ['かずも おなじか、みて みよう', '数も同じか、見てみよう。'];
  /** a story, with its picture or without, and three equations */
  function whichEqQ(o){
    const { k, a, b, view } = o, t = o.t || pick(THINGS[k]), op = opOf(k), s = story(k, a, b, t, o.rev), plus = op === PLUS;
    const other = plus ? [MINUS, Math.max(a, b), Math.min(a, b)] : [PLUS, a, b];
    /* the right sign and one number out — but never the same two the other way round */
    const near = shuffle([b + 1, b - 1]).filter(y => y >= 1 && work(op, a, y) >= 0 && work(op, a, y) <= 10)[0];
    const all = shuffle([[op, a, b, 1], other, [op, a, near]]), at = all.findIndex(x => x[3]);
    return { key: 'which:' + k + sign(op) + a + ',' + b + view, text: s.text + ' しきは どれ？', say: s.say + '合う式は、どれかな？',
      hints: [WHY[k], SAMENUM], right: right(op, a, b),
      render(api){ api.stage.append(view === 'pic' ? scene(k, a, b, t, false, o.rev) : asked(t)); api.pick(all.map(([p, x, y]) => ({ node: eqCard(p, x, y), aria: eqText(p, x, y) })), at); },
      tool(api){ const n = $('.sk-asked', api.stage); if (n) n.replaceWith(scene(k, a, b, t, false, o.rev)); else Coach.pulse(groups(api.stage)); },
      strong(){ $$('#school .lab-choice .sk-eqcard').forEach((n, i) => { if (!$('.sk-dots', n)) n.append(dots(all[i][0], all[i][1], all[i][2])); }); } };
  }
  /** an equation, and three pictures */
  function whichPicQ(op, a, b){
    const t = pick(FOOD), plus = op === PLUS, off = b > 1 ? b - 1 : b + 1;
    const all = shuffle(plus ? [['join', a, b, 1], ['join', a, off], ['less', Math.max(a, b), Math.min(a, b)]] : [['less', a, b, 1], ['less', a, off], ['join', a - b, b]]), at = all.findIndex(x => x[3]);
    return { key: 'pics:' + sign(op) + a + ',' + b, text: eqText(op, a, b) + 'の えは どれ？', say: eqSay(op, a, b) + 'の絵は、どれかな？',
      hints: [plus ? ['＋は、あわせる えだよ', '合わせる絵が、たし算だよ。'] : ['−は、へる えだよ', '減る絵が、ひき算だよ。'], [a + 'と ' + b + 'を さがして みよう', num(a) + 'と、' + num(b) + 'を、探してみよう。']], right: right(op, a, b),
      render(api){ api.stage.append(eqRow([a, op, b])); api.pick(all.map(([k, x, y], i) => ({ node: scene(k, x, y, t), aria: (i + 1) + 'ばんめの え' })), at); },
      tool(api){ if (!$('.sk-dots', api.stage)) api.stage.append(dots(op, a, b)); },
      strong(){ $$('#school .lab-choice').forEach((n, i) => $$('.sk-dish', n).forEach((d, j) => Coach.tag(d, all[i][j + 1]))); },
      reveal(api){ showAns(api, work(op, a, b)); } };
  }
  /** an equation, and three stories to listen to */
  function whichStoryQ(op, a, b){
    const t = pick(FOOD), c = n => thingCountText(t, n), s = n => thingCountKana(t, n), plus = op === PLUS;
    const tell = ([p, x, y]) => ({ label: c(x) + '。' + c(y) + (p ? ' もらった' : ' たべた'), say: name(t) + 'が、' + s(x) + '。' + s(y) + '、' + (p ? 'もらったよ。' : '食べたよ。') });
    const all = shuffle([[plus, a, b, 1], [!plus, Math.max(a, b), Math.min(a, b)], [plus, a, b > 1 ? b - 1 : b + 1]]), at = all.findIndex(x => x[3]);
    return { key: 'stories:' + sign(op) + a + ',' + b, text: eqText(op, a, b) + 'に なる ' + t.n + 'の おはなしは どれ？', say: eqSay(op, a, b) + 'になる、' + name(t) + 'のお話は、どれかな？スピーカーを押すと、お話が聞けるよ。',
      hints: [plus ? WHY.more : WHY.less, SAMENUM], right: right(op, a, b),
      render(api){ api.stage.append(el('div.sk-asked', { text: t.e, 'aria-hidden': 'true' }), eqRow([a, op, b])); api.pick(all.map(tell), at); },
      tool(api){ const n = $('.sk-asked', api.stage); if (n) n.replaceWith(scene(plus ? 'more' : 'less', a, b, t)); },
      strong(api){ Coach.pulse(groups(api.stage)); }, reveal(api){ showAns(api, work(op, a, b)); } };
  }
  const KIND = {
    less: ['へる おはなし', '減るお話。', ['はじめに あって、なくなった おはなしだよ', '初めにあって、なくなったお話だよ。']],
    rest: ['もう かたほうの おはなし', 'もう片方のお話。', ['ぜんぶの なかに、2つの なかまが いるよ', '全部の中に、二つの仲間がいるよ。']],
    diff: ['くらべる おはなし', '比べるお話。', ['2つを ならべて くらべて いるよ', '二つを並べて、比べているよ。']] };
  /** a story, and the three ways of being ひきざん: by picture, or by name */
  function whichKindQ(k, a, b, by){
    const BOOK = Object.assign({}, KINDS2[0], { e: '📘', act: LENT[0].act }), t = by === 'name' && k === 'diff' ? pick(VERSUS) : BOOK, s = story(k, a, b, t);
    const names = Object.keys(KIND), all = by === 'pic' ? shuffle(names) : names, at = all.indexOf(k);
    return { key: 'kind:' + k + 'm' + a + ',' + b + by, text: s.text + (by === 'pic' ? ' えは どれ？' : ' どんな おはなし？'), say: s.say + (by === 'pic' ? 'このお話の絵は、どれかな？' : 'これは、どんなお話かな？'),
      hints: [['「のこり」「ぜんぶで」「ちがい」の ことばを さがそう', '残り、全部で、違い、の言葉を、探してみよう。'], KIND[k][2]],
      right: right(MINUS, a, b) + 'どのお話も、ひき算だね。',
      render(api){ api.stage.append(by === 'pic' ? el('div.sk-asked', { text: '📖', 'aria-hidden': 'true' }) : scene(k, a, b, t));
        api.pick(all.map((x, i) => by === 'pic' ? { node: scene(x, a, b, BOOK), aria: (i + 1) + 'ばんめの え' } : { label: KIND[x][0], say: KIND[x][1] }), at); },
      tool(api){ Coach.pulse(groups(by === 'pic' ? $('#school .lab-choices') : api.stage)); },
      reveal(api){ api.stage.append(eqRow([a, MINUS, b], a - b)); } };
  }

  /* ---------------- the cards laid out ---------------- */
  /** cards = [[a, b]…] in a row; `hole` is the one with something missing: its second number, or its answer */
  function row(op, cards, hole, what){
    return el('div.sk-cardrow', null, cards.map(([a, b], i) => { const gap = i === hole && what === 'b';
      return el('div.sk-cardcol', null, el('span.sk-eqcard' + (i === hole ? '.at' : ''), null, el('span', { text: a + op }), el('span.second' + (gap ? '.q' : ''), { text: gap ? '□' : String(b) })),
        what === 'ans' ? el('span.sk-tile' + (i === hole ? '.q' : ''), { text: i === hole ? '□' : String(work(op, a, b)) }) : null); }));
  }
  const rowDots = (api, op, cards, hole) => { if (!$('.sk-dots', api.stage)) $$('.sk-cardcol', api.stage).forEach((c, i) => c.append(dots(op, cards[i][0], cards[i][1], i === hole))); };
  const same = (op, v, from) => range(from, from + 3).map(x => op === PLUS ? [x, v - x] : [v + x, x]);
  /** all with the answer v: the number missing from one of them */
  function columnQ(op, v, from, hole){
    const cards = same(op, v, from), ans = cards[hole][1];
    return { key: 'column:' + sign(op) + v + ',' + from + ',' + hole, text: 'こたえが ぜんぶ ' + v + '。□は いくつ？', say: '答えが、全部、' + num(v) + 'になるカードだよ。四角に入る数は、いくつかな？',
      hints: [['まるが ついたよ。となりの カードと くらべて みよう', '丸がついたよ。隣のカードと、比べてみよう。'], ['ひだりが 1 ふえると、みぎは どうなって いる？', '左の数が、一つ増えると、右の数は、どうなっているかな？']],
      right: right(op, cards[hole][0], ans),
      render(api){ api.stage.append(row(op, cards, hole, 'b')); api.ask(ans); },
      tool(api){ rowDots(api, op, cards, hole); }, strong(api){ Coach.pulse($$('.second:not(.q)', api.stage)); },
      reveal(api){ const n = $('.second.q', api.stage); if (n) n.textContent = String(ans); } };
  }
  /** one number goes up by one along the row: what the answer does */
  function growQ(op, fixed, from){
    const cards = range(from, from + 3).map(x => op === PLUS ? [x, fixed] : [fixed, x]), [a, b] = cards[3], ans = work(op, a, b);
    return { key: 'grow:' + sign(op) + a + ',' + b, text: 'カードの こたえを ならべたよ。□は いくつ？', say: 'カードの答えを、下に並べたよ。四角に入る答えは、いくつかな？',
      hints: [['まるが ついたよ。かぞえて みよう', '丸がついたよ。数えてみよう。'], op === PLUS ? ['こたえは 1ずつ ふえて いるよ', '答えは、一つずつ、増えているよ。'] : ['こたえは 1ずつ へって いるよ', '答えは、一つずつ、減っているよ。']],
      right: right(op, a, b),
      render(api){ api.stage.append(row(op, cards, 3, 'ans')); api.ask(ans); },
      tool(api){ rowDots(api, op, cards, -1); }, strong(api){ Coach.pulse($$('.sk-tile:not(.q)', api.stage)); },
      reveal(api){ const n = $('.sk-tile.q', api.stage); if (n) n.textContent = String(ans); } };
  }
  /** the same answer all along: when the left goes up by one, what does the right do? */
  function ruleQ(op, v, from){
    const cards = same(op, v, from), plus = op === PLUS, all = shuffle([['1 へる', '一つ減る。', plus], ['1 ふえる', '一つ増える。', !plus], ['かわらない', '変わらない。', false]]), at = all.findIndex(x => x[2]);
    return { key: 'rule:' + sign(op) + v + ',' + from, text: 'こたえは ぜんぶ ' + v + '。ひだりが 1 ふえると、みぎは？', say: '答えは、全部、' + num(v) + 'だよ。左の数が、一つ増えると、右の数は、どうなっているかな？',
      hints: [['みぎの すうじだけ よんで みよう', '右の数字だけ、読んでみよう。' + cards.map(c => num(c[1])).join('、') + '。'], ['みぎの すうじに いろを つけたよ', '右の数字に、色をつけたよ。順番に、見てみよう。']],
      right: '左が一つ増えると、右は、' + (plus ? '一つ減る' : '一つ増える') + 'ね。',
      render(api){ api.stage.append(row(op, cards, -1)); api.pick(all.map(x => ({ label: x[0], say: x[1] })), at); },
      tool(api){ Coach.pulse($$('.second', api.stage)); },
      strong(api){ $$('.second', api.stage).forEach(n => n.classList.add('lit')); rowDots(api, op, cards, -1); } };
  }
  /** every card with both numbers and an answer from lo to 10 */
  const deck = (op, lo) => range(1, 10).flatMap(x => range(1, 9).map(y => [x, y])).filter(([x, y]) => work(op, x, y) >= lo && work(op, x, y) <= 10);
  /** one card, and which of three has the same answer */
  function sameAnsQ(op, a, b){
    const v = work(op, a, b), every = deck(op, 1), val = c => work(op, c[0], c[1]);
    const twins = every.filter(c => val(c) === v && c[0] !== a), fresh = twins.filter(c => c[0] !== b), twin = pick(fresh.length ? fresh : twins);
    const others = shuffle(every.filter(c => val(c) !== v && Math.abs(val(c) - v) <= 2)), w1 = others[0], w2 = others.find(c => val(c) !== val(w1)) || others[1];
    const all = shuffle([twin.concat(1), w1, w2]), at = all.findIndex(x => x[2]);
    return { key: 'twin:' + sign(op) + a + ',' + b, text: eqText(op, a, b) + 'と こたえが おなじ カードは？', say: eqSay(op, a, b) + 'と、答えが同じカードは、どれかな？',
      hints: [['まるが ついたよ。かぞえて みよう', '丸がついたよ。数えてみよう。'], ['うえの カードの こたえは ' + v + 'だよ', '上のカードの答えは、' + num(v) + 'だよ。' + num(v) + 'になるのは、どれかな？']],
      right: 'どちらも、答えは、' + num(v) + 'だね。',
      render(api){ const n = eqCard(op, a, b); n.classList.add('big'); api.stage.append(n); api.pick(all.map(([x, y]) => ({ node: eqCard(op, x, y), aria: eqText(op, x, y) })), at); },
      tool(api){ if ($('.sk-dots', api.stage)) return; $('.sk-eqcard', api.stage).append(dots(op, a, b)); $$('#school .lab-choice .sk-eqcard').forEach((n, i) => n.append(dots(op, all[i][0], all[i][1]))); },
      strong(api){ Coach.tag($('.sk-eqcard', api.stage), v); } };
  }
  /** six cards on the table: every one with the answer v */
  function gatherQ(op, v){
    const all = deck(op, 0), val = c => work(op, c[0], c[1]), yes = shuffle(all.filter(c => val(c) === v)).slice(0, 3);
    const cards = shuffle(yes.concat(shuffle(all.filter(c => val(c) !== v && Math.abs(val(c) - v) <= 2)).slice(0, 6 - yes.length))), hit = i => val(cards[i]) === v;
    let nodes;
    const on = i => nodes[i].classList.contains('on');
    return { key: 'gather:' + sign(op) + v, text: 'こたえが ' + v + 'の カードを ぜんぶ えらぼう', say: '答えが、' + num(v) + 'になるカードを、全部選ぼう。選んだら、できたを押してね。',
      hints: [['まるが ついたよ。かぞえて みよう', '丸がついたよ。数えてみよう。'], ['カードに こたえを かいたよ。' + v + 'は どれ？', 'カードに、答えを書いたよ。' + num(v) + 'のカードを、全部選ぼう。']],
      right: '答えが、' + num(v) + 'のカード、全部見つけたね。',
      render(api){
        nodes = cards.map(([a, b]) => { const n = eqCard(op, a, b, 'button'); n.type = 'button'; n.setAttribute('aria-pressed', 'false'); n.setAttribute('aria-label', eqText(op, a, b));
          n.addEventListener('click', () => { if (api.locked) return; api.note(null); n.setAttribute('aria-pressed', String(n.classList.toggle('on'))); Sound.sfx.tap(); }); return n; });
        api.stage.append(el('div.sk-table6', null, nodes));
        api.ready(() => { if (!nodes.some((n, i) => on(i))){ api.note('カードを おして えらんでね', 'カードを押して、選んでね。'); return null; } return nodes.every((n, i) => on(i) === hit(i)); });
      },
      tool(){ nodes.forEach((n, i) => { if (!$('.sk-dots', n)) n.append(dots(op, cards[i][0], cards[i][1])); }); },
      strong(){ nodes.forEach((n, i) => Coach.tag(n, val(cards[i]))); },
      where(api){ return nodes.find((n, i) => on(i) !== hit(i)) || $('.sc-ready', api.controls); },
      solve(api){ nodes.forEach((n, i) => { if (on(i) !== hit(i)) n.click(); }); $('.sc-ready', api.controls).click(); },
      fail(api){ const i = nodes.findIndex((n, j) => !hit(j)); if (!on(i)) nodes[i].click(); $('.sc-ready', api.controls).click(); } };
  }

  /* ---------------- a story of one's own ---------------- */
  const MAKE = { join: 'あわせる', more: 'ふえる', less: 'へる', diff: 'くらべる' };
  /** choose what happens, the thing and the numbers; it is told back, and then worked out.
      Nothing chosen here can be wrong — only the answer at the end is judged. */
  function makerQ(kinds){
    let k, t, a, b, told, box;
    const op = opOf(kinds[0]), plus = op === PLUS, cap = plus ? 5 : 9, things = () => THINGS[k].slice(0, 3);
    return { key: 'maker:' + kinds.join('-'), text: 'じぶんの おはなしを つくろう', say: '自分のお話を作ろう。ものと、数を選んで、できたを押してね。',
      get hints(){ return told ? hintsOf(k, a, b) : [['すうじの よこの ボタンで、かずが かわるよ', '数字の横のボタンを押すと、数が変わるよ。'], ['すきな かずで いいよ。できたら「できた！」を おしてね', '好きな数で、いいよ。できたら、できたを押してね。']]; },
      get right(){ return right(op, a, b); },
      render(api){
        told = false; k = kinds[0]; t = things()[0]; a = plus ? 3 : 5; b = 2;
        const view = el('div.sk-view'), tale = el('div.sk-tale'), nums = [0, 1].map(() => el('b.sk-count'));
        const opt = (cls, attrs, fn) => el('button.sk-opt' + cls, Object.assign({ type: 'button', onclick(){ if (api.locked) return; api.note(null); fn(); draw(); } }, attrs));
        const choose = (label, nodes) => el('div.sk-choose', { role: 'group', 'aria-label': label }, nodes);
        const kindBtns = kinds.map(x => opt('', { text: MAKE[x] }, () => { k = x; t = things()[0]; Sound.sfx.tap(); drawThings(); })), thingRow = choose('もの', []);
        function nudge(second, d){
          if (second) b = Math.max(1, Math.min(plus ? cap : a - 1, b + d)); else { a = Math.max(plus ? 1 : 2, Math.min(cap, a + d)); if (!plus) b = Math.min(b, a - 1); }
          Sound.sfx.count(second ? b : a);
        }
        const stepper = second => el('div.sk-stepper', null, opt('.minus', { text: '−', 'aria-label': 'ひとつ へらす', dataset: { repeat: 'n' + second } }, () => nudge(second, -1)), nums[second],
          opt('.plus', { text: '＋', 'aria-label': 'ひとつ ふやす', dataset: { repeat: 'n' + second } }, () => nudge(second, 1)));
        function drawThings(){ clear(thingRow); things().forEach(x => thingRow.append(opt('.thing', { text: x.x ? x.x.e + x.y.e : x.e, 'aria-label': x.n || x.x.n + 'と ' + x.y.n }, () => { t = x; Sound.sfx.tap(); }))); }
        function draw(){
          nums[0].textContent = String(a); nums[1].textContent = String(b); tale.textContent = story(k, a, b, t).text;
          const mark = (n, yes) => { n.classList.toggle('on', yes); n.setAttribute('aria-pressed', String(yes)); };
          kindBtns.forEach((n, i) => mark(n, kinds[i] === k)); [...thingRow.children].forEach((n, i) => mark(n, things()[i] === t));
          clear(view); view.append(scene(k, a, b, t));
        }
        drawThings(); draw();
        box = el('div.sk-maker', null, kinds.length > 1 ? choose('おはなし', kindBtns) : null, thingRow, choose('かず', [stepper(0), stepper(1)]), view, tale);
        api.stage.append(box);
        api.ready(() => true, () => { told = true; clear(api.stage); const s = story(k, a, b, t);
          api.stage.append(scene(k, a, b, t, k !== 'diff'), eqRow([a, op, b])); api.prompt(s.text, 'いいお話だね。' + s.say); api.ask(work(op, a, b)); });
      },
      tool(api){ if (told) aid(api, k, a, b); else Coach.pulse($$('.sk-stepper .sk-opt', box)); }, strong(api){ if (told) aidMore(api, k, a, b); },
      where(api){ return $('.sc-ready', api.controls); }, solve(api){ $('.sc-ready', api.controls).click(); }, reveal(api){ showAns(api, work(op, a, b)); } };
  }

  return { parts: { eqRow, showAns }, PLUS, MINUS, THINGS, calcQ, equationQ, actQ, whichEqQ, whichPicQ, whichStoryQ, whichKindQ, columnQ, growQ, ruleQ, sameAnsQ, gatherQ, makerQ };
})();
