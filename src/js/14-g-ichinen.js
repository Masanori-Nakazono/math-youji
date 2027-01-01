/* ===========================================================
   14 — WORLD 5「1ねんせいの きょうしつ」 小学1年生・はじめの単元
   ===========================================================
   This world is shut until every 入学前 level has been cleared (see `Progress` in 05).

   What goes in it is not "next year's arithmetic brought forward". The first
   weeks of 小学1年生 go back over ground the child has already walked on — and
   ask for the part the 入学前 games never asked for:

   *「同じものの集まり」*  かぞえよう asks how many are there; a 1年生 is asked to
   *make the group first* —「くだものを ぜんぶ」— and only then to count it. The
   number is a property of a set someone decided on, not of whatever happens to be
   on the table. なかまわけ sorts things into given boxes; here the child chooses
   the rule and gathers to it.

   *「1対1対応」*  どっちが おおい is answered by counting both sides. A 1年生 is
   asked to pair them off instead: put one against one, and read the answer off
   what is left over. That is the same operation as 求差 (「いくつ おおい」) and it
   is where ひきざん's second meaning comes from, so it is worth doing with the
   fingers before it is done with a number.

   The other two games are where those two ideas are heading: 20までの かず
   (10 のまとまりと ばら) and しき (putting a story into ＋ and −, and reading a
   ＋ or − back out as a story).
   =========================================================== */
'use strict';

/* ============================================================
   17. なかまづくり — sets: a group made on purpose, then counted
   ============================================================ */

/** Two kinds of thing scattered together. Tap every one of the named kind — and
    only then say how many there were. Counting comes second here on purpose:
    the group has to exist before it has a number. */
function collectSame(api){
  const [kA, kB] = sample(Object.keys(CATS), 2);
  const target = CATS[kA], other = CATS[kB];
  const n = ri(3, 6), m = ri(2, 5);
  api.item('same:' + kA + ':' + n, target.lbl + ' の なかま ' + n + 'こ');
  api.setPrompt(`<b>${target.lbl}</b> の なかまを ぜんぶ タップしよう`,
                `${target.lbl}の仲間を、全部タップしよう。`);

  const items = shuffle(
    sample(target.items, n).map(e => ({ e, hit: true }))
      .concat(sample(other.items, m).map(e => ({ e, hit: false }))));
  const field = el('div.objfield');
  const pts = scatter(items.length);
  const objs = [];
  items.forEach((it, i) => {
    const o = el('div.obj', { style: { left: (pts[i][0] * 100) + '%', top: (pts[i][1] * 100) + '%' } }, it.e);
    o.dataset.hit = it.hit ? '1' : '0';
    objs.push(o);
    field.append(o);
  });
  api.field.append(field);
  if (window.ResizeObserver) keepApart(field, objs, pts);

  let done = 0;
  objs.forEach(o => tappable(o, () => {
    if (api.locked || o.classList.contains('counted')) return;
    if (o.dataset.hit !== '1'){
      o.classList.add('notmine');
      api.later(() => o.classList.remove('notmine'), 460);
      api.wrong(o, null, { text: `それは ${target.lbl}の なかまじゃ ないね`, say: `それは${target.lbl}の仲間じゃないね。` });
      return;
    }
    done++;
    o.classList.add('counted');
    o.append(el('span.tag', { text: String(done) }));
    Sound.sfx.count(done - 1);
    Sound.say(countUpKana(done), { delay: 0, rate: 1.08 });
    if (done === n) api.later(() => api.afterSpeech(ask), 640);
  }));

  function ask(){
    objs.forEach(o => o.classList.remove('glow'));
    api.newPart();
    api.setPrompt(`あつめた <b>${target.lbl}</b> は ぜんぶで いくつ？`,
                  `集めた${target.lbl}は、全部でいくつ？`);
    api.buildChoices(shuffle([n].concat(distractors(n, 2, 1, n + 3))), n);
    const counted = objs.filter(o => o.classList.contains('counted'))
      .sort((p, q) => Number(($('.tag', p) || {}).textContent) - Number(($('.tag', q) || {}).textContent));
    api.mine(v => Mine.cover(api, v, { nodes: () => counted }));
    api.coach({
      text: 'あつめた かずを もういちど みよう',
      say: '集めた数を、もう一度見よう。',
      tool(){ Coach.pulse(counted); },
      walk(){ return counted.map((o, i) => ({ at: o, say: countUpKana(i + 1), ms: 620 })); }
    });
  }

  const remaining = () => objs.filter(o => o.dataset.hit === '1' && !o.classList.contains('counted'));
  api.coach({
    text: target.lbl + 'は ' + target.items.slice(0, 4).join(' ') + ' の なかま',
    say: `${target.lbl}の仲間を、探そう。`,
    tool(){ const left = remaining()[0]; if (left) left.classList.add('glow'); },
    // the hand gathers them: showing the rule is putting it to use
    walk(){ return remaining().map(o => ({ at: o, act(){ o.click(); }, ms: 800 })); }
  });
}

/** The same things laid out one kind per row, ends lined up. This is the picture
    graph 1年生 build in「せいり」: once each group is a row, どれが おおい is read
    off the length instead of counted twice. */
function groupChart(api){
  const keys = sample(Object.keys(CATS), api.check ? 3 : ri(2, 3));
  const counts = [];
  keys.forEach(() => {
    let v = ri(2, 7), guard = 0;
    while (counts.indexOf(v) >= 0 && guard++ < 60) v = ri(2, 7);
    counts.push(v);
  });
  const rows = keys.map((k, i) => ({ k, cat: CATS[k], n: counts[i], items: sample(CATS[k].items, counts[i]) }));
  const board = el('div.measure.chartboard', { style: { '--cn': String(Math.max.apply(null, counts)) } });
  const asCount = chance(.45);
  const most = chance(.6);
  const target = asCount ? pick(rows) : null;
  const wantN = asCount ? target.n
    : (most ? Math.max.apply(null, counts) : Math.min.apply(null, counts));

  /* The row's label is a word, not another one of the things in the row. It used to
     be the category's emoji at the same size as the items, so「くだものの なかまは
     いくつ？」sat over seven fruit with 6 as the right answer — and the number the
     child counted was not even on the buttons. A picture graph labels its rows;
     it does not put a spare apple at the head of the apple row. */
  rows.forEach(r => {
    const row = el('div.mrow', { style: { cursor: asCount ? 'default' : 'pointer' } },
      el('div.cap.caplbl', { text: r.cat.lbl }));
    const g = el('div.row', { style: { gap: 'calc(var(--u)*.3)', justifyContent: 'flex-start' } });
    r.items.forEach(e => g.append(el('span.item', { text: e })));
    row.append(g);
    row.dataset.n = r.n;
    if (!asCount){
      api.onShow(() => {
        const t = $$('.mrow', board).find(x => Number(x.dataset.n) === wantN);
        if (t) t.click();
      });
      tappable(row, () => {
        if (api.locked) return;
        if (r.n === wantN){ row.classList.add('correct'); api.correct(); }
        else {
          row.classList.add('wrong');
          api.later(() => row.classList.remove('wrong'), 460);
          api.wrong(row);
        }
      });
    }
    board.append(row);
    r.el = row;
  });
  api.field.append(board);

  if (asCount){
    api.item('chart:' + target.k + ':' + target.n, target.cat.lbl + ' は ' + target.n + 'こ');
    api.setPrompt(`${target.cat.e} <b>${target.cat.lbl}</b> の なかまは いくつ？`,
                  `${target.cat.lbl}の仲間は、いくつ？`);
    api.buildChoices(shuffle([wantN].concat(distractors(wantN, 2, 1, 9))), wantN);
  } else {
    api.item('chartcmp:' + counts.slice().sort((a, b) => a - b).join('_') + ':' + (most ? 'g' : 'l'),
      counts.slice().sort((a, b) => a - b).join('と') + ' の ' + (most ? 'おおい' : 'すくない') + ' ほう');
    api.setPrompt(most ? 'いちばん <b>おおい</b> なかまは どれ？' : 'いちばん <b>すくない</b> なかまは どれ？',
                  most ? '一番多い仲間は、どれ？' : '一番少ない仲間は、どれ？');
  }
  /* Putting each row's count at its end answered both kinds of question. Counting
     one row is the child's to do; comparing is done by the rows' ends. */
  if (asCount){
    api.mine(v => Mine.cover(api, v, { nodes: () => $$('.item', target.el) }));
    const cnt = Coach.once(() => Coach.countable(api, $$('.item', target.el)));
    api.coach({
      text: `${target.cat.lbl}の れつを かぞえよう`,
      say: `${target.cat.lbl}の列を、数えよう。`,
      // room for the numbers is made above the row, and the board has to be fitted again
      tool(){ cnt(); api.refit(); },
      walk(){ return cnt().steps(); }
    });
  } else {
    const ends = () => rows.map(r => $$('.item', r.el).pop());
    api.coach({
      text: 'はしを そろえて ながさを くらべよう',
      say: '端をそろえて、長さを比べよう。',
      tool(){ Coach.pulse(ends()); },
      walk(){
        return rows.map(r => ({ at: $$('.item', r.el).pop(), act(){ if (!$('.ordno', r.el)) r.el.append(el('span.ordno', { text: String(r.n) })); },
                                say: koKana(r.n), ms: 1300 }));
      }
    });
  }
}

/** Five things, four of one kind. Naming the one that does not belong means
    holding the rule in mind, which is the other half of making a group. */
function oddOneOut(api){
  const [kA, kB] = sample(Object.keys(CATS), 2);
  const four = sample(CATS[kA].items, 4);
  const odd = pick(CATS[kB].items);
  api.item('odd:' + kA + '_' + kB, CATS[kA].lbl + ' の なかに ' + CATS[kB].lbl);
  api.setPrompt('なかまはずれは どれ？', '仲間はずれは、どれ？');
  api.field.append(el('div.hintline', { text: 'ほかの 4つと ちがう なかまを さがそう' }));
  api.buildChoices(shuffle(four.concat([odd])), odd);
  // the picture in a box of its own: in the dark a black ant needs an edge (.glyph)
  $$('.choice', api.choices).forEach(b => { const e = b.textContent; clear(b).append(el('span.glyph', { text: e })); });
  const btnOf = e => $$('.choice', api.choices).find(b => b.textContent === e);
  api.coach({
    text: '4つは ' + CATS[kA].lbl + ' の なかまだよ',
    say: `四つは、${CATS[kA].lbl}の仲間だよ。`,
    tool(){ Coach.pulse($('.hintline', api.field)); },
    walk(){
      return four.map(e => ({ at: btnOf(e), say: CATS[kA].lbl, ms: 800 }))
        .concat([{ at: btnOf(odd), say: `これは、${CATS[kB].lbl}。`, ms: 1900 }]);
    }
  });
}

/** No single right answer: the child picks the rule first, then gathers to it.
    Both rules on the table are true of the same pile, so the app cannot be
    "guessed" — it can only be answered by holding one rule and applying it. */
function ownGroup(api){
  const keys = sample(Object.keys(CATS), 3);
  const per = 3;
  api.item('own:' + keys.slice().sort().join('_'), 'じぶんで きめて あつめる');
  api.setPrompt('あつめる なかまを じぶんで えらぼう', '集める仲間を、自分で選ぼう。');

  const picks = [];
  keys.forEach(k => sample(CATS[k].items, per).forEach(e => picks.push({ e, k })));
  const field = el('div.objfield');
  const pts = scatter(picks.length);
  const objs = [];
  shuffle(picks).forEach((p, i) => {
    const o = el('div.obj', { style: { left: (pts[i][0] * 100) + '%', top: (pts[i][1] * 100) + '%' } }, p.e);
    o.dataset.cat = p.k;
    objs.push(o);
    field.append(o);
  });
  api.field.append(field);
  if (window.ResizeObserver) keepApart(field, objs, pts);

  let chosen = null, done = 0;
  keys.forEach(k => {
    const b = el('button.choice.pic', { type: 'button', text: CATS[k].lbl });
    b.addEventListener('click', () => {
      if (api.locked || chosen) return;
      chosen = k;
      api.newPart();                    // 「どれでも いいよ」 was about choosing
      Sound.sfx.tap();
      clear(api.choices);
      const cat = CATS[k];
      api.setPrompt(`<b>${cat.lbl}</b> を ぜんぶ あつめよう`, `${cat.lbl}を、全部集めよう。`);
      objs.forEach(o => tappable(o, () => tap(o)));
    });
    api.choices.append(b);
  });

  function tap(o){
    if (api.locked || o.classList.contains('counted')) return;
    if (o.dataset.cat !== chosen){
      o.classList.add('notmine');
      api.later(() => o.classList.remove('notmine'), 460);
      api.wrong(o, null, { text: `それは ${CATS[chosen].lbl}の なかまじゃ ないね`, say: `それは${CATS[chosen].lbl}の仲間じゃないね。` });
      return;
    }
    done++;
    o.classList.add('counted');
    o.append(el('span.tag', { text: String(done) }));
    Sound.sfx.count(done - 1);
    Sound.say(countUpKana(done), { delay: 0, rate: 1.08 });
    if (done === per){
      api.later(() => api.afterSpeech(() => {
        api.setPrompt(`${CATS[chosen].lbl} の なかまが <b>${per}</b>こ あつまったね！`,
                      `${CATS[chosen].lbl}の仲間が、${koKana(per)}集まったね。`);
        api.correct({ quiet: true, delay: 1200 });
        UI.bigMark('◯');
      }), 320);
    }
  }

  const left = () => objs.filter(o => o.dataset.cat === chosen && !o.classList.contains('counted'));
  api.coach({
    text: () => chosen ? CATS[chosen].lbl + 'は ' + CATS[chosen].items.slice(0, 4).join(' ') : 'どれでも いいよ。ひとつ えらんでね',
    say: () => chosen ? `${CATS[chosen].lbl}の仲間を、探そう。` : 'どれでもいいよ。一つ選んでね。',
    tool(){ if (chosen){ const o = left()[0]; if (o) o.classList.add('glow'); } },
    // before one is chosen there is no right one to show: the hand reads out what there is
    walk(){
      if (chosen) return left().map(o => ({ at: o, act(){ o.click(); }, ms: 800 }));
      return $$('.choice', api.choices).map(b => ({ at: b, say: b.textContent + '。', ms: 1000 }))
        .concat([{ say: 'どれでもいいよ。一つ選んでね。', ms: 1200 }]);
    }
  });
  api.onShow(() => {
    if (!chosen){ const b = $('.choice', api.choices); if (b) b.click(); }
    left().forEach(o => o.click());
  });
}

Games.add({
  id: 'g1set', name: 'なかまづくり', ico: '🎒', world: 'kyoshitsu', color: 'var(--c-orange)', stage: 'g1',
  aim: '<b>同じものの集まりを、自分で作ってから数える</b>力。1年生の最初の単元です。「6こ」という数は、机の上にあるもの全部の数ではなく、「くだもの」という<b>まとまりを決めた人がいて、初めて言える数</b>です。かぞえようが「いくつ？」だけを聞いていたのに対し、ここでは集める→数える、の順に進みます。表やグラフの入り口でもあります。',
  levels: [
    { t: 'なかまを あつめる', d: 'あつめてから かぞえる', make: collectSame },
    { t: 'どの なかまが おおい', d: 'ならべて くらべる', make: groupChart },
    { t: 'じぶんで きめる', d: 'なかまはずれ・じぶんで あつめる',
      make: api => api.check || chance(.5) ? oddOneOut(api) : ownGroup(api) }
  ]
});

/* ============================================================
   18. 1たい1で くらべる — one-to-one correspondence
   ============================================================ */
/* Two rows, and a pair is made by touching one from each. The pair takes a number
   on both halves, so the correspondence stays visible after the tap — this is the
   線でむすぶ of the textbook, done with a finger.

   Pairing is never wrong. Any top with any bottom is a legitimate pair, so there
   is nothing to guess at here: the question only starts once the pairing runs out
   and the child can see what is left over. */
function pairUp(api, na, nb, onSettled, opts){
  const t1 = pick(THINGS);
  let t2 = pick(THINGS);
  for (let g = 0; g < 40 && t2.e === t1.e; g++) t2 = pick(THINGS);

  /* One column per pair position, the same width in both rows, and no wrapping.
     Centred wrapping rows made this game unreadable: seven stars under five fish
     came out as five-and-two on a second line, and unequal rows that did fit were
     centred against each other, so no pair stood above its partner. The leftover
     — which is the answer to every question here — has to be the bit sticking out
     at the right-hand end. */
  const board = el('div.pairboard', {
    style: { '--pn': String(Math.max(na, nb) + ((opts && opts.extra) || 0)) } });
  const rowA = el('div.pairrow'), rowB = el('div.pairrow');
  const made = { a: t1, b: t2, na, nb, pairs: 0, rowA, rowB, board };
  let marked = null, settled = false;

  function itemsOf(row){ return $$('.pairitem', row); }

  function settle(){
    settled = true;
    [rowA, rowB].forEach(r => itemsOf(r).forEach(x => {
      if (!x.classList.contains('paired')) x.classList.add('leftover');
    }));
    if (marked){ marked.classList.remove('marked'); marked = null; }
    api.newPart();                      // 「うえを 1つ タップ」 was about pairing
    onSettled(made);
  }

  function tap(it){
    // once the pairing has run out the board is the answer, not an input: a tap on
    // a leftover must not put a selection ring round it while the question is being read
    if (api.locked || settled || it.classList.contains('paired')) return;
    if (!marked || marked.dataset.side === it.dataset.side){
      if (marked) marked.classList.remove('marked');
      marked = it;
      it.classList.add('marked');
      Sound.sfx.tap();
      return;
    }
    made.pairs++;
    [marked, it].forEach(x => {
      x.classList.remove('marked');
      x.classList.add('paired');
      x.append(el('span.tag', { text: String(made.pairs) }));
    });
    marked = null;
    Sound.sfx.count(made.pairs - 1);
    Sound.say(countUpKana(made.pairs), { delay: 0, rate: 1.08 });
    if (made.pairs === Math.min(na, nb)) api.later(() => api.afterSpeech(settle), 620);
  }

  const fill = (row, thing, n, side) => {
    for (let i = 0; i < n; i++){
      const it = el('div.qi.pairitem', { text: thing.e });
      it.dataset.side = side;
      tappable(it, () => tap(it));
      row.append(it);
    }
  };
  fill(rowA, t1, na, 'a');
  fill(rowB, t2, nb, 'b');
  board.append(rowA, el('div.pairgap', { 'aria-hidden': 'true' }), rowB);
  api.field.append(board);

  api.setPrompt(`${t1.e} と ${t2.e} を <b>1つずつ</b> ペアに しよう`,
                `${t1.n}と${t2.n}を、一つずつペアにしよう。`);
  const free = row => itemsOf(row).find(x => !x.classList.contains('paired'));
  api.coach({
    text: 'うえを 1つ タップ、つぎに したを 1つ タップ',
    say: '上を一つタップ、次に、下を一つタップ。',
    tool(){ const a = free(rowA); if (a && !marked){ marked = a; a.classList.add('marked'); } },
    // pairing is never wrong, so this only ever runs when asked to show: every pair, in order
    walk(){
      const as = itemsOf(rowA).filter(x => !x.classList.contains('paired'));
      const bs = itemsOf(rowB).filter(x => !x.classList.contains('paired'));
      const steps = [{ act(){ if (marked){ marked.classList.remove('marked'); marked = null; } }, ms: 200 }];
      for (let i = 0; i < Math.min(as.length, bs.length); i++){
        steps.push({ at: as[i], act(){ tap(as[i]); }, ms: 520 }, { at: bs[i], act(){ tap(bs[i]); }, ms: 760 });
      }
      return steps;
    }
  });
  return made;
}

/* Each of these three names its item *before* calling pairUp, not inside the
   settle callback: the engine reads the item straight after make() returns, and an
   unnamed question drops out of the shuffle bag and out of 集中練習. */

/** Which row has something left over — including「おなじ」, which is the case a
    child who only ever counts the longer row never meets. */
function pairWhichMore(api){
  const same = chance(.3);
  const na = ri(3, 7);
  let nb = same ? na : clamp(na + pick([1, 2, -1, -2]), 2, 8);
  if (!same && nb === na) nb = na + 1;
  api.item('more:' + Math.min(na, nb) + '_' + Math.max(na, nb),
    na === nb ? na + ' と ' + nb + ' は おなじ'
              : Math.max(na, nb) + ' と ' + Math.min(na, nb) + ' の くらべ');
  pairUp(api, na, nb, made => {
    const A = made.na, B = made.nb;
    const ans = A === B ? 'おなじ' : (A > B ? made.a.e : made.b.e);
    /* the same words whether something is left over or not:「ペアに ならなかったのは
       どっち？」 told a child who had paired everything that they had missed one */
    api.setPrompt('あまりは あるかな？　どちらが <b>おおい</b>？',
                  '余りは、あるかな？　どちらが多い？');
    api.buildChoices(shuffle([made.a.e, made.b.e, 'おなじ']), ans);
    api.coach({
      text: 'ペアに なって いない ものを さがそう。ひとつも なければ おなじ だよ',
      say: 'ペアになっていないものを、探そう。一つもなければ、同じだよ。',
      tool(){ Coach.pulse($$('.pairitem.leftover', made.board)); },
      walk(){
        const left = $$('.pairitem.leftover', made.board);
        return left.length ? left.map((x, i) => ({ at: x, say: i ? '' : '余ったのは、こっち。', ms: i ? 700 : 1600 }))
                           : [{ at: made.board, say: 'どれも、ペアになったね。', ms: 1900 }];
      }
    });
  });
}

/** 求差. The leftover *is* the difference — the child reads it off the board
    instead of taking one number away from another. */
function pairHowManyMore(api){
  const na = ri(3, 9);
  let nb = clamp(na + pick([1, 2, 3, -1, -2, -3]), 2, 9);
  if (nb === na) nb = na === 9 ? 8 : na + 1;
  api.item('diff1to1:' + Math.max(na, nb) + '-' + Math.min(na, nb),
    Math.max(na, nb) + ' と ' + Math.min(na, nb) + ' の ちがい');
  pairUp(api, na, nb, made => {
    const A = made.na, B = made.nb;
    const big = A > B ? made.a : made.b, ans = Math.abs(A - B);
    api.setPrompt(`${big.e} は いくつ <b>おおい</b>？`, `${big.n}は、いくつ多い？`);
    const box = el('span.box', { text: '?' });
    api.field.append(el('div.eq', null,
      String(Math.max(A, B)), el('span.op', { text: '−' }), String(Math.min(A, B)),
      el('span.op', { text: '＝' }), box));
    api.buildPad(ans, revealed(() => {
      fillBlank(box, ans);
      // the leftovers are the answer: number them so the sentence and the board agree
      $$('.pairitem.leftover', made.board).forEach((x, i) => {
        if (!$('.tag, .ctag', x)) x.append(el('span.tag.left', { text: String(i + 1) }));
      });
    }, { delay: 1500 }));
    api.mine(v => Mine.cover(api, v, { box, nodes: () => $$('.pairitem.leftover', made.board) }));
    // the leftovers used to arrive numbered; now they are the child's to count
    const cnt = Coach.once(() => Coach.countable(api, $$('.pairitem.leftover', made.board)));
    api.coach({
      text: 'あまった ぶんを かぞえよう',
      say: '余った分を、数えよう。',
      tool(){ cnt(); },
      walk(){ return cnt().steps(); }
    });
  });
}

/** Making the two rows the same length. Same difference, opposite direction:
    「あと いくつ たすと おなじ」 is where 求補 comes from. */
function pairMakeSame(api){
  const big = ri(4, 8), small = clamp(big - ri(1, 3), 1, 7);
  // either row can be the short one: always shortening the bottom row would let a
  // child answer from where the gap is rather than from how big it is
  const flip = chance(.5);
  const na = flip ? small : big, nb = flip ? big : small;
  const byTapping = !api.check && chance(.5);
  api.item('same1to1:' + big + '-' + small, small + ' を ' + big + ' に そろえる');
  // the tapping version grows the short row past the long one, so hold the columns
  pairUp(api, na, nb, made => {
    const A = made.na, B = made.nb;
    const short = A < B ? made.rowA : made.rowB;
    const shortThing = A < B ? made.a : made.b;
    const need = Math.abs(A - B);
    /* the same now: what had been over has a partner, and the pairs go on being numbered */
    const even = () => {
      const tag = (x, i) => { x.classList.remove('leftover', 'marked'); x.classList.add('paired'); const t = $('.tag, .ctag', x); if (t) t.remove();
        x.append(el('span.tag', { text: String(Math.min(A, B) + i + 1) })); };
      $$('.pairitem.leftover', made.board).forEach(tag);
      $$('.pairslot, .pairitem.added', short).forEach((x, i) => { x.className = 'qi pairitem added'; tag(x, i); });
    };
    if (byTapping){
      api.setPrompt(`${shortThing.e} を たして <b>おなじ かず</b>に しよう`,
                    `${shortThing.n}を足して、同じ数にしよう。`);
      let added = 0;
      /* The board used to stop by itself at the right number: pressing anywhere, that many
         times, was「はじめから せいかい」. The child says when it is the same now, as in
         「◯こ ちょうだい」, and one too many can be taken back. */
      const doneBtn = el('button.btn.btn-accent.pair-done', { type: 'button', text: 'できた！', onclick(){
        if (api.locked) return;
        if (added !== need){
          api.wrong(doneBtn, added === need + 1 ? 'up' : added === need - 1 ? 'down' : null,
            added > need ? { text: 'ちょっと おおいみたい', say: 'ちょっと多いみたい。' }
                         : { text: 'ちょっと たりないみたい', say: 'ちょっと足りないみたい。' });
          return;
        }
        doneBtn.classList.add('choice', 'correct');
        $$('.pairslot', short).forEach(s => { if (s.dataset.filled !== '1') s.remove(); });
        even();
        api.setPrompt(`どちらも <b>${Math.max(A, B)}</b>こ。おなじに なったね！`,
                      `どちらも${koKana(Math.max(A, B))}。同じになったね。`);
        api.correct({ quiet: true, delay: 1300 });
        UI.bigMark('◯');
      } });
      for (let i = 0; i < need + 2; i++){
        const slot = el('div.cell.tappable.pairslot');
        tappable(slot, () => {
          if (api.locked || UI.echo()) return;
          const on = slot.dataset.filled !== '1';
          slot.dataset.filled = on ? '1' : '';
          slot.textContent = on ? shortThing.e : '';
          added += on ? 1 : -1;
          on ? Sound.sfx.place() : Sound.sfx.tap();
        });
        short.append(slot);
      }
      clear(api.choices); api.choices.append(doneBtn);
      api.coach({
        text: 'あまって いる ぶんだけ たそう',
        say: '余っている分だけ、足そう。',
        tool(){ $$('.pairitem.leftover', made.board).forEach(x => x.classList.add('marked')); },
        walk(){
          const left = $$('.pairitem.leftover', made.board);
          const slot = $$('.pairslot', short).find(s => s.dataset.filled !== '1');
          return left.map((x, i) => ({ at: x, say: countUpKana(i + 1), ms: 650 }))
            .concat(slot && added < need ? [{ at: slot, say: 'その分、ここに足そう。', ms: 1900 }] : [])
            .concat([{ at: doneBtn, say: 'できたら、できたを押してね。', ms: 1900 }]);
        }
      });
      api.onShow(() => {
        $$('.pairslot', short).filter(s => s.dataset.filled === '1').forEach(s => s.click());
        $$('.pairslot', short).slice(0, need).forEach(s => s.click());
        doneBtn.click();
      });
    } else {
      api.setPrompt(`おなじ かずに するには ${shortThing.e} が あと いくつ？`,
                    `同じ数にするには、${shortThing.n}があといくつ？`);
      api.buildPad(need, {
        correctOpts: { delay: 1400 },
        onPick(){
          for (let i = 0; i < need; i++){
            api.later(() => {
              short.append(el('div.qi.pairitem.paired.added', { text: shortThing.e }));
            }, i * 200 + 200);
          }
          api.later(even, need * 200 + 350);
        }
      });
      api.mine(v => Mine.cover(api, v, { nodes: () => $$('.pairitem.leftover', made.board) }));
      const cnt = Coach.once(() => Coach.countable(api, $$('.pairitem.leftover', made.board)));
      api.coach({
        text: 'あまって いる ぶんが たりない かずだよ',
        say: '余っている分が、足りない数だよ。数えよう。',
        tool(){ cnt(); },
        walk(){ return cnt().steps(); }
      });
    }
  }, { extra: byTapping ? 2 : 0 });
}

Games.add({
  id: 'g1pair', name: '1たい1で くらべる', ico: '🔗', world: 'kyoshitsu', color: 'var(--c-orange)', stage: 'g1',
  aim: '<b>一対一に対応させて</b>、多い少ないと「いくつちがう」を決める力。どっちが おおい は両方を数えて比べますが、1年生は<b>ペアにして、あまりを見る</b>方法を先に習います。この「あまり」がそのまま「ちがいは いくつ」（求差のひきざん）になるので、指でペアを作った経験があるかどうかで、後の 8−5 の意味の理解が変わります。',
  levels: [
    { t: 'ペアに して くらべる', d: 'あまったのは どっち', make: pairWhichMore },
    { t: 'いくつ おおい', d: 'あまりが ちがいの かず', make: pairHowManyMore },
    { t: 'おなじ かずに する', d: 'あと いくつ たりない', make: pairMakeSame }
  ]
});

/* ============================================================
   19. 20までの かず — ten and some more
   ============================================================ */
/* A full ten-frame is one thing, not ten: that is the whole idea of place value,
   and it is the reason 1年生 spend weeks on 11〜20 before touching くり上がり. The
   left frame is never re-counted here — it is always exactly ten. */
function teenFrames(total, opts){
  const o = opts || {};
  const ones = Math.max(0, total - 10);
  const ten = el('div.tenframe.fullten', { style: { '--cols': 5 } });
  for (let i = 0; i < 10; i++) ten.append(el('div.cell', null, el('div.dot')));
  const rest = el('div.tenframe', { style: { '--cols': 5 } });
  /* 11〜19 needs a second full ten-frame. Five cells worked only through 15:
     16 was drawn as「10と5」while the prompt and keypad expected 16. */
  for (let i = 0; i < 10; i++){
    const c = el('div.cell' + (i >= ones ? '.hole' : ''));
    if (i < ones) c.append(el('div.dot.b'));
    rest.append(c);
  }
  const set = el('div.frameset', null,
    el('div.framelabel', null, ten, el('small', { text: o.mute ? '' : '10' })),
    el('div.framelabel', null, rest, el('small', { text: o.mute ? '' : String(ones) })));
  return set;
}

function tenAndSome(api){
  const ones = ri(1, 9), total = 10 + ones;
  api.item('teen:' + total, '10と ' + ones + ' で ' + total);
  api.setPrompt(`<b>10</b> と <b>${ones}</b> で いくつ？`, `10と${numKana(ones)}で、いくつ？`);
  const box = el('span.box', { text: '?' });
  const frames = teenFrames(total);
  api.field.append(frames,
    el('div.eq', null, '10', el('span.op', { text: 'と' }), String(ones),
      el('span.op', { text: 'で' }), box));
  api.buildPad(total, revealed(() => fillBlank(box, total), { lo: 10, hi: 20 }));
  const [ten, rest] = $$('.tenframe', frames);
  api.mine(v => Mine.cover(api, v, { box, from: 10, nodes: () => $$('.dot', rest) }));
  const cnt = Coach.once(() => Coach.countable(api, $$('.dot', rest), { from: 10 }));
  api.coach({
    // the frames stand side by side or one above the other: they are told apart by what is in them
    text: 'いっぱいの わくは ぴったり 10。じゅうの つぎから かぞえよう',
    say: 'いっぱいの枠は、数えなくていいよ。ぴったり10。じゅうの次から、数えよう。',
    tool(){ Coach.pulse(ten); cnt(); },
    walk(){ return [{ at: ten, say: 'じゅう', ms: 1000 }].concat(cnt().steps()); }
  });
}

/** The other direction: given 14, say how many are left over once ten are taken
    as one group. Reading a teen number as「10と4」is the skill, not saying it. */
function teenSplit(api){
  const total = ri(11, 19), ones = total - 10;
  api.item('teensplit:' + total, total + ' は 10と ' + ones);
  api.setPrompt(`<b>${total}</b> は 10と いくつ？`, `${numKana(total)}は、10といくつ？`);
  const box = el('span.box', { text: '?' });
  const frames = teenFrames(total, { mute: true });
  api.field.append(frames,
    el('div.eq', null, String(total), el('span.op', { text: 'は' }), '10',
      el('span.op', { text: 'と' }), box));
  api.buildPad(ones, revealed(() => fillBlank(box, ones), { lo: 0, hi: 10 }));
  const [ten, rest] = $$('.tenframe', frames);
  api.mine(v => Mine.cover(api, v, { box, nodes: () => $$('.dot', rest) }));
  const cnt = Coach.once(() => Coach.countable(api, $$('.dot', rest)));
  api.coach({
    text: 'いっぱいの わくは 10。あかい まるを かぞえよう',
    say: 'いっぱいの枠は、10。赤い丸を、数えよう。',
    tool(){ Coach.pulse(ten); cnt(); },
    walk(){ return [{ at: ten, say: 'じゅう', ms: 1000 }].concat(cnt().steps()); }
  });
}

/** 12+3, 17−4 — the ten stays whole and only the ones move. This is the last
    step before くり上がり, and the one that makes くり上がり make sense. */
function teenCalc(api){
  const plus = chance(.55);
  const ones = plus ? ri(1, 5) : ri(4, 9);
  const b = plus ? ri(1, 9 - ones) : ri(1, ones - 1);
  const a = 10 + ones, ans = plus ? a + b : a - b;
  api.item((plus ? 'teensum:' : 'teenrest:') + a + (plus ? '+' : '-') + b,
    a + (plus ? ' ＋ ' : ' − ') + b);
  api.setPrompt('しきを みて こたえよう',
                `${numKana(a)}、${plus ? 'たす' : 'ひく'}、${numKana(b)}は？`);
  const box = el('span.box', { text: '?' });
  const bEl = el('span', { text: String(b) });
  api.field.append(el('div.eq', null,
    String(a), el('span.op', { text: plus ? '＋' : '−' }), bEl,
    el('span.op', { text: '＝' }), box));
  api.buildPad(ans, revealed(() => fillBlank(box, ans), { lo: 10, hi: 20 }));
  const frames = Coach.once(() => { const s = teenFrames(a, { mute: true }); api.field.prepend(s); return s; });
  /* what their answer would have put in, or taken out:「12と 2で 14」,「17から 2 とると 15」*/
  api.mine(v => {
    const rest = $$('.tenframe', frames())[1], dots = $$('.dot', rest);
    if (plus && v >= a) return Mine.fill(api, v - a, { known: a, total: v, box, cells: () => $$('.cell', rest) });
    if (!plus && v <= a) return Mine.take(api, dots.slice(v - 10), `${a}から ${a - v} とると ${v}`, box, v);
    return Mine.cover(api, v, { box, from: 10, nodes: () => dots });
  });
  /* What is added has to be on the board too. The hint said「4を たそう」over a
     board of fifteen, and the hand counted 16〜19 pointing at the「4」in the sum: a
     child who counted the picture got 15. Now just b empty cells light up, and each
     one tapped gets a dot and the next number — as「10に なるまで」has it. Taking
     away is the same: the ones taken are the child's to tap, and they fade. */
  const fill = Coach.once(() => {
    const [, rest] = $$('.tenframe', frames());
    // in a colour of their own: the ones were red already, and what was added has to show
    return Coach.fillable(api, $$('.cell', rest).filter(c => !c.firstChild).slice(0, b), { from: a, dot: 'add', tag: true });
  });
  const away = Coach.once(() => {
    const [, rest] = $$('.tenframe', frames());
    const gone = $$('.dot', rest).slice(ones - b);
    const take = d => {
      if (api.locked || d.classList.contains('coachgone')) return;
      d.classList.add('coachgone');
      Sound.sfx.tap();
    };
    gone.forEach(d => { d.classList.add('coachable'); tappable(d, () => take(d)); });
    return { steps: () => gone.map(d => ({ at: d, act(){ take(d); }, ms: 450 })) };
  });
  api.coach({
    text: plus ? '10は そのまま。ばらの ' + ones + ' に ' + b + ' を たそう。ひかった ますを タップ'
               : '10は そのまま。ばらの ' + ones + ' から ' + b + ' を ひこう。ひく まるを タップ',
    say: plus ? `10はそのまま。ばらの${numKana(ones)}に、${numKana(b)}を足そう。光ったますを、タップしてね。`
              : `10はそのまま。ばらの${numKana(ones)}から、${numKana(b)}を引こう。引く丸を、タップしてね。`,
    tool(){ frames(); if (plus) fill(); else away(); },
    walk(){
      const [ten, rest] = $$('.tenframe', frames());
      const dots = $$('.dot', rest);
      const steps = [{ at: ten, say: 'じゅう', ms: 1000 }];
      if (plus){
        dots.forEach((d, i) => steps.push({ at: d, act(){ Coach.tag(d, 11 + i); }, say: numKana(11 + i), ms: 620 }));
        return steps.concat(fill().steps(680));
      }
      steps.push(...away().steps());
      dots.slice(0, ones - b).forEach((d, i) => steps.push({ at: d, act(){ Coach.tag(d, 11 + i); }, say: numKana(11 + i), ms: 620 }));
      return steps;
    }
  });
}

Games.add({
  id: 'g1teen', name: '20までの かず', ico: '🧮', world: 'kyoshitsu', color: 'var(--c-orange)', stage: 'g1',
  fluent: true,
  aim: '<b>10のまとまりと ばら</b>で数をとらえる力。「じゅうさん」と言えることと、13を「10と3」として見られることは別です。ここが入っていると、くり上がりのたし算（9+4）で「10のまとまりを作る」という考え方が通じるようになります。位取りの出発点でもあります。',
  levels: [
    { t: '10と いくつ', d: 'あわせて いくつに なる', make: tenAndSome },
    { t: '10と いくつに わける', d: 'ならびも たしかめる',
      make: api => { if (!chance(.45)) return teenSplit(api);
                     const lo = ri(10, 11); return lineFill(api, lo, lo + 9, 2); } },
    { t: '10いくつの けいさん', d: 'くり上がりの まえに', make: teenCalc }
  ]
});

/* ============================================================
   20. しきに かこう — the story and the sentence
   ============================================================ */
/* たしざん / ひきざん already ask for the answer to a story. 1年生 are asked for
   something else first: which sentence the story *is*. Choosing between 5＋2 and
   5−2 for the same picture, and then reading 5−2 back out as a story, is where
   ＋ and − stop being buttons and start being meanings (合併・増加 / 求残・求差). */
function pickEquation(api){
  const plus = chance(.5);
  const a = ri(2, 7), b = ri(1, Math.min(4, a - 1)), thing = pickStoryThing();
  const ans = (plus ? a + '＋' + b : a + '−' + b);
  api.item((plus ? 'shiki+:' : 'shiki-:') + a + '_' + b,
    a + (plus ? ' ＋ ' : ' − ') + b + ' の しき');
  const story = plus ? `${thingMark(thing)} が ${thingCountTag(thing, a)} いるよ。${thingCountTag(thing, b)} やってきたよ`
                     : `${thingMark(thing)} が ${thingCountTag(thing, a)} いるよ。${thingCountTag(thing, b)} いなくなるよ`;
  const storySay = plus ? `${thing.n}が${thingCountKana(thing, a)}いるよ。${thingCountKana(thing, b)}、やってきたよ。`
                        : `${thing.n}が${thingCountKana(thing, a)}いるよ。${thingCountKana(thing, b)}、いなくなるよ。`;
  api.setPrompt(story, storySay);
  storyScene(api, a, b, plus ? '+' : '-', thing, () => {
    /* The story stays above the question, and 🔊 tells it again: with three of the six
       fish gone, the 6 of「6−3」was nowhere, and the question was one of memory. */
    api.setPrompt(`<span class="story">${story}</span>この おはなしの <b>しき</b> は どれ？`,
      'このお話の式は、どれ？', storySay + 'このお話の式は、どれ？');
    // a third option with a different second number, kept inside 1..a-1 so that
    // 「5−6」 never appears on a screen a six-year-old is reading
    const pool = range(1, plus ? 9 - a : a - 1).filter(v => v !== b);
    const other = pool.length ? pick(pool) : b + 1;
    const opts = [ans, (plus ? a + '−' + b : a + '＋' + b), a + (plus ? '＋' : '−') + other];
    api.buildChoices(shuffle(opts), ans);
    /* the last wrong one, kept: its red mark is gone in half a second, and 👀 after that
       went back to talking about ＋ and − */
    let tried = '';
    $$('.choice', api.choices).forEach(x => x.addEventListener('click', () => {
      if (x.textContent.trim() !== ans) tried = x.textContent.trim();
    }, true));
    /* The story again, instead of a rule about it: seeing them arrive (or leave) a
       second time is what「ふえた」means. */
    const replay = () => {
      const g2 = $$('.actor.g2', api.field);
      g2.forEach(n => {
        n.style.transition = 'none';
        if (plus) n.style.left = '112%';
        else { n.classList.remove('leaving'); n.style.transform = 'translate(-50%,-50%)'; }
      });
      void api.field.offsetWidth;
      api.later(() => {
        Sound.sfx.swoosh();
        g2.forEach(n => {
          n.style.transition = '';
          if (plus) n.style.left = n.dataset.homeLeft;
          else { n.classList.add('leaving'); n.style.transform = 'translate(160%,-160%)'; }
        });
      }, 1600);                         // all of them there, long enough to be counted
    };
    /* ＋ or − was right and only a number was not: then the hint is about the numbers */
    const signRight = () => tried.startsWith(a + (plus ? '＋' : '−'));
    api.coach({
      text: () => signRight() ? (plus ? 'はじめは いくつ？ あとから きたのは いくつ？'
                                      : 'はじめは いくつ？ いなく なったのは いくつ？')
        : plus ? 'もういちど みてね。ふえた ときは ＋（たす）' : 'もういちど みてね。へった ときは −（ひく）',
      say: () => signRight() ? (plus ? 'もう一度見てね。初めは、いくつ？後から来たのは、いくつ？'
                                     : 'もう一度見てね。初めは、いくつ？いなくなったのは、いくつ？')
        : plus ? 'もう一度見てね。増えた時は、たす、だよ。' : 'もう一度見てね。減った時は、ひく、だよ。',
      tool: replay,
      walk(){
        const btn = $$('.choice', api.choices).find(x => x.textContent === ans);
        return [{ act: replay, say: plus ? '増えたね。' : '減ったね。', ms: 3100 },
                { at: btn, say: plus ? 'だから、たす、の式。' : 'だから、ひく、の式。', ms: 1900 }];
      }
    });
  });
}

/* A story in words only. Without a picture to count, ＋ or − has to come from
   what happened — which is the thing that actually transfers to 文章題. */
const WORD_STORIES = [
  { op: '+', t: (a, b, x) => `${x.n}が ${thingCountText(x, a)} あります。${thingCountText(x, b)} もらいました。`,
    s: (a, b, x) => `${x.n}が${thingCountKana(x, a)}あります。${thingCountKana(x, b)}もらいました。`, q: 'ぜんぶで いくつ？' },
  { op: '+', t: (a, b, x) => `かごに ${x.n}が ${thingCountText(x, a)} あります。あとから ${thingCountText(x, b)} いれました。`,
    s: (a, b, x) => `かごに${x.n}が${thingCountKana(x, a)}あります。あとから${thingCountKana(x, b)}入れました。`, q: 'ぜんぶで いくつ？' },
  { op: '-', t: (a, b, x) => `${x.n}が ${thingCountText(x, a)} あります。${thingCountText(x, b)} たべました。`,
    s: (a, b, x) => `${x.n}が${thingCountKana(x, a)}あります。${thingCountKana(x, b)}食べました。`, q: 'のこりは いくつ？' },
  { op: '-', t: (a, b, x) => `${x.n}が ${thingCountText(x, a)} あります。${thingCountText(x, b)} あげました。`,
    s: (a, b, x) => `${x.n}が${thingCountKana(x, a)}あります。${thingCountKana(x, b)}あげました。`, q: 'のこりは いくつ？' }
];

/* Quantity stories should stay scenes a child can picture. The generic object
   bank includes cars and animals, which produced「ねこを食べました」. */
const WORD_THINGS = [
  ...THINGS.filter(thing => thing.edible)
];

function plusOrMinus(api){
  const st = pick(WORD_STORIES);
  const plus = st.op === '+';
  const a = plus ? ri(2, 6) : ri(3, 9);
  const b = plus ? ri(1, 10 - a) : ri(1, a - 1);
  const ans = plus ? a + b : a - b;
  const thing = pick(WORD_THINGS);
  api.item((plus ? 'word+:' : 'word-:') + a + '_' + b,
    a + (plus ? ' ＋ ' : ' − ') + b + ' の おはなし');
  api.setPrompt('この おはなしは <b>たしざん</b>？ <b>ひきざん</b>？',
                st.s(a, b, thing) + st.q + '足し算か、引き算か、選ぼう。');
  const card = el('div.storycard', null,
    el('div.e', { text: thing.e }),
    el('div.lines', null,
      el('div.tx', null, ...(st.t(a, b, thing).match(/[^。]+。?/g) || []).map(x => el('span.one', { text: x }))),
      el('div.qx', { text: st.q })));
  api.field.append(card);
  const eq = el('div.eq', null,
    String(a), el('span.op.opbox', { text: '?' }), String(b),
    el('span.op', { text: '＝' }), el('span.box', { text: '?' }));
  api.field.append(eq);
  api.buildChoices(['＋', '−'], plus ? '＋' : '−', {
    onPick(v){
      $('.opbox', eq).textContent = v;
      $('.opbox', eq).classList.add('filled');
      Sound.sfx.place();
      api.later(() => {
        api.setPrompt(st.q, st.q);
        /* the number half has a hint of its own: the sign's「もらった → ＋」came back
           here, with nothing on the board to count */
        api.newPart();
        const help = countHint(api, a, b, plus);
        api.coach(help);
        api.mine(v => Mine.cover(api, v, { box: $('.box', eq), nodes: help.things }));
        api.buildPad(ans, revealed(() => fillBlank($('.box', eq), ans)));
      }, 420);
      return false;                    // the operation was only half the question
    }
  });
  // the word in the story that decides it, marked where the child is reading
  const markVerb = () => {
    const tx = $('.tx', card);
    if (!tx || $('mark', tx)) return;
    const s = tx.textContent;
    const m = /(もらいました|いれました|たべました|あげました)/.exec(s);
    if (!m) return;
    const one = $$('.one', tx).find(x => x.textContent.includes(m[1])), t = one.textContent, i = t.indexOf(m[1]);
    clear(one);
    one.append(t.slice(0, i), el('mark', { text: m[1] }), t.slice(i + m[1].length));
  };
  /* the word marked was a rule to learn by heart (たべた → −). Under it now, the
     story happening: the ones there, and the ones that came or went */
  const scene = Coach.once(() => { const p = storyPicture(thing, a, b, plus); card.after(p); return p; });
  api.coach({
    text: plus ? 'もらった・いれた → ふえる → ＋' : 'たべた・あげた → へる → −',
    say: plus ? 'もらった、入れた、は、増える。だから、たす。' : '食べた、あげた、は、減る。だから、ひく。',
    tool(){ markVerb(); scene(); },
    walk(){
      markVerb(); scene();
      return [{ at: () => $('mark', card), say: plus ? '増えたお話。' : '減ったお話。', ms: 1700 },
              { at: () => $('.shiki-pic .moved', api.field), say: plus ? 'ほら、増えたね。' : 'ほら、減ったね。', ms: 1700 },
              { at: () => $('.opbox', eq), say: plus ? 'だから、たす。' : 'だから、ひく。', ms: 1700 }];
    }
  });
}

/** the story as a row of its things: the ones there, then the ones that came
    (marked) or went (faded, still there to see) */
function storyPicture(thing, a, b, plus){
  const row = el('div.shiki-pic', { 'aria-hidden': 'true' });
  const there = el('span.shiki-set'), came = el('span.shiki-set');
  row.append(there);
  for (let i = 0; i < a; i++){
    const gone = !plus && i >= a - b;
    there.append(el('span.item' + (gone ? '.moved.coachgone' : ''), { text: thing.e }));
  }
  if (plus){
    came.append(el('span.shiki-plus', { text: '＋' }));
    for (let i = 0; i < b; i++) came.append(el('span.item.moved.shiki-came', { text: thing.e }));
    row.append(came);
  }
  return row;
}

/** the number half of a story sum: the ten-frame, to count (as「しきだけで」has it) */
function countHint(api, a, b, plus){
  const frame = Coach.once(() => {
    const f = el('div.tenframe', { style: { '--cols': 5 } });
    for (let i = 0; i < 10; i++){
      const cell = el('div.cell');
      if (plus){ if (i < a) cell.append(el('div.dot')); else if (i < a + b) cell.append(el('div.dot.b')); }
      else { if (i < a - b) cell.append(el('div.dot')); else if (i < a) cell.append(el('div.dot.b.coachgone')); }
      f.append(cell);
    }
    api.field.append(el('div.frameset', null, f));
    return f;
  });
  const things = () => $$(plus ? '.dot' : '.dot:not(.b)', frame());
  const cnt = Coach.once(() => Coach.countable(api, things()));
  return {
    things,
    text: plus ? 'あおと あかを あわせて かぞえよう' : 'うすい まるは へった ぶん。のこりを かぞえよう',
    say: plus ? '青と赤を、合わせて数えよう。' : '薄い丸は、減った分。残りを、数えよう。',
    tool(){ cnt(); },
    walk(){ return cnt().steps(); }
  };
}

/** The reverse direction: here is 5−2, which story is it about? A child who can
    only run stories forwards has not yet got the sentence. */
function matchStory(api){
  const plus = chance(.5);
  const a = plus ? ri(2, 6) : ri(4, 9);
  /* the wrong-sign story eats b of the a there are: b over a was「2こ。8こ たべた」,
     a story that cannot happen, and so no choice at all */
  const b = plus ? ri(1, Math.min(a, 10 - a)) : ri(1, a - 2);
  const thing = pick(WORD_THINGS);
  let c = b + pick([1, 2]);
  if (!plus && c >= a) c = b - 1 || b + 1;
  api.item((plus ? 'read+:' : 'read-:') + a + '_' + b,
    a + (plus ? ' ＋ ' : ' − ') + b + ' に あう おはなし');
  api.setPrompt(`<b>${a} ${plus ? '＋' : '−'} ${b}</b> の おはなしは どれ？`,
                `${numKana(a)}、${plus ? 'たす' : 'ひく'}、${numKana(b)}のお話は、どれ？`);
  const opEl = el('span.op', { text: plus ? '＋' : '−' });
  api.field.append(el('div.eq', null, String(a), opEl, String(b)));
  const said = new Map();
  const line = (n, verb) => {
    const t = `${thing.n}が ${thingCountText(thing, a)}。\n${thingCountText(thing, n)} ${verb}`;
    said.set(t, `${thing.n}が、${thingCountKana(thing, a)}。${thingCountKana(thing, n)}、${verb === 'たべた' ? '食べた' : verb}。`);
    return t;
  };
  const right   = plus ? line(b, 'もらった') : line(b, 'たべた');
  const wrongOp = plus ? line(b, 'たべた')   : line(b, 'もらった');
  const wrongN  = plus ? line(c, 'もらった') : line(c, 'たべた');
  api.buildChoices(shuffle([right, wrongOp, wrongN]), right, {
    cls: 'story',
    speech: v => said.get(v) || v.replace(/\n/g, '。'),
    // one sentence per line: a narrow button breaks Japanese wherever it likes,
    // and 「た/べた」 across two lines is not something a six-year-old should have
    // to reassemble before they can answer
    render: v => el('span', null, v.split('\n').map((t, i) => i ? [el('br'), t] : t))
  });
  /* the ＋ or − pulsing said nothing about the stories; under the sum, what it
     looks like — so each story can be held up against it */
  const scene = Coach.once(() => { const p = storyPicture(thing, a, b, plus); api.field.append(p); return p; });
  api.coach({
    text: plus ? '＋ は ふえる おはなし。かずも おなじか みてね' : '− は へる おはなし。かずも おなじか みてね',
    say: plus ? 'たす、は、増えるお話。数も同じか、見てね。' : 'ひく、は、減るお話。数も同じか、見てね。',
    tool(){ Coach.pulse(opEl); scene(); },
    walk(){
      const flat = s => s.replace(/\s/g, '');
      const btn = $$('.choice', api.choices).find(x => flat(x.textContent) === flat(right));
      scene();
      return [{ at: opEl, say: plus ? 'たす、だから、増える。' : 'ひく、だから、減る。', ms: 1900 },
              { at: btn, say: `${thingCountKana(thing, b)}、${plus ? 'もらった' : 'たべた'}お話。`, ms: 2000 }];
    }
  });
}

Games.add({
  id: 'g1shiki', name: 'しきに かこう', ico: '✍️', world: 'kyoshitsu', color: 'var(--c-orange)', stage: 'g1',
  aim: '場面と式を<b>行き来する</b>力。たしざん・ひきざん が「答えはいくつ」を聞くのに対し、ここは「この話はどの式か」「この式はどの話か」を聞きます。文章題でつまずく子の多くは計算ではなく、この置きかえでつまずきます。もらう・入れる＝＋、食べる・あげる＝− を、言葉と結びつけておく単元です。',
  levels: [
    { t: 'おはなしの しき', d: 'えを みて ＋か −か', make: pickEquation },
    { t: 'たす？ ひく？', d: 'ことばだけの おはなし', make: plusOrMinus },
    { t: 'しきに あう おはなし', d: 'しきから おはなしを えらぶ', make: matchStory }
  ]
});
