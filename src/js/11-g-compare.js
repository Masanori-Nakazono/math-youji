/* ===========================================================
   11 — WORLD 2「くらべる うみ」 くらべる・なんばんめ・おおきさ
   =========================================================== */
'use strict';

/* ============================================================
   5. どっちが おおい — quantity beats appearance
   ============================================================ */
function platesCompare(api, opts){
  const o = opts || {};
  // sometimes the child's own Pokémon are what is on the plates: nothing is said
  // about what they are, so only the picture changes
  const thing = pickCountThing();
  const want = o.least ? 'least' : 'most';
  const counts = o.counts;
  const answer = want === 'most' ? Math.max.apply(null, counts) : Math.min.apply(null, counts);
  const sorted = counts.slice().sort((x, y) => x - y);
  api.item('cmp:' + sorted.join('_') + ':' + want,
    sorted.join(' と ') + ' の ' + (want === 'most' ? 'おおい ほう' : 'すくない ほう'));
  api.setPrompt(want === 'most' ? 'どっちが <b>おおい</b>？' : 'どっちが <b>すくない</b>？',
                want === 'most' ? 'どっちが多い？' : 'どっちが少ない？');
  if (counts.length > 2){
    api.setPrompt(want === 'most' ? 'いちばん <b>おおい</b> のは どれ？' : 'いちばん <b>すくない</b> のは どれ？',
                  want === 'most' ? '一番多いのは、どれ？' : '一番少ないのは、どれ？');
  }
  const wrap = el('div.row', { style: { gap: 'calc(var(--u)*1.4)' } });
  const order = shuffle(counts.map((c, i) => ({ c, i })));
  /* ちかい かず draws the *smaller* group with bigger icons on purpose. Choosing by
     how much space a plate fills instead of by counting is the misconception this
     level exists to catch — so when that is what happened, say which it was. */
  const bigIcon = o.sizes ? Math.max.apply(null, o.sizes) : null;
  const smallIcon = o.sizes ? Math.min.apply(null, o.sizes) : null;
  let solved = false;
  order.forEach(({ c, i }) => {
    const size = o.sizes ? o.sizes[i] : null;
    const plate = el('div.plate', {
      style: { minWidth: 'calc(var(--u)*' + (counts.length > 2 ? 11 : 15) + ')' } });
    const g = el('div.row', { style: { maxWidth: 'calc(var(--u)*' + (counts.length > 2 ? 10 : 14) + ')' } });
    for (let k = 0; k < c; k++){
      g.append(el('span.item', { style: { fontSize: 'calc(var(--u)*' + (size || 2.8) + ')' } }, thingFace(thing)));
    }
    plate.append(g);
    tappable(plate, () => {
      if (api.locked || solved) return;
      if (c === answer){ solved = true; plate.classList.add('correct'); api.correct(); }
      else {
        plate.classList.add('wrong');
        api.later(() => plate.classList.remove('wrong'), 460);
        const looks = o.sizes && bigIcon !== smallIcon
          && size === (want === 'most' ? bigIcon : smallIcon);
        api.wrong(plate, looks ? 'looks' : null);
      }
    });
    wrap.append(plate);
    plate.dataset.count = c;
  });
  api.field.append(wrap);
  api.onShow(() => {
    const p = $$('.plate', wrap).find(x => Number(x.dataset.count) === answer);
    if (p) p.click();
  });
  /* The hint used to write「5こ」on each plate, which answered the question for
     the child. Now it takes the trick away instead: every item the same size, five
     to a row, starting at the same edge — the longer arrangement is the bigger
     number, and the child still has to see which that is. */
  /* Every row starts at one line. Two plates go one under another, so the rows
     compare like the tape in はかる; three would not fit the screen that way, so
     they stay side by side with their tops level — the taller pile is the bigger
     number. Centred, the first item sat 50–170px apart from plate to plate and
     neither「longer」nor「taller」could be seen. */
  const lineUp = () => {
    wrap.classList.add(counts.length === 2 ? 'lined-up' : 'lined-side');
    $$('.plate', wrap).forEach(p => {
      const g = $('.row', p);
      g.classList.add('lined');
      $$('.item', g).forEach(it => { it.style.fontSize = 'calc(var(--u)*' + (counts.length === 2 ? 2.6 : 2.1) + ')'; });
    });
    // only classes and sizes changed, which the board's fitting does not see by itself
    api.refit();
  };
  api.coach({
    text: 'おなじ おおきさで 5こずつ ならべたよ',
    say: '同じ大きさで、5個ずつ並べたよ。' + (want === 'most' ? '多いのは、どれ？' : '少ないのは、どれ？'),
    tool: lineUp,
    walk(){
      lineUp();
      return $$('.plate', wrap).map(p => {
        const c = Number(p.dataset.count), items = $$('.item', p);
        return { at: p, act(){ Coach.tag(items[items.length - 1], c); }, say: koKana(c), ms: 1300 };
      });
    }
  });
}

/* Three counts at least `gap` apart. Two plates are a coin toss, which is no way to
   confirm a clear on another day (see `api.check`). */
function spread3(lo, hi, gap){
  for (let t = 0; t < 300; t++){
    const xs = [ri(lo, hi), ri(lo, hi), ri(lo, hi)];
    if (Math.abs(xs[0] - xs[1]) >= gap && Math.abs(xs[0] - xs[2]) >= gap && Math.abs(xs[1] - xs[2]) >= gap) return xs;
  }
  return shuffle([lo, lo + gap, lo + gap * 2]);
}

function compareEasy(api){
  if (api.check){ platesCompare(api, { counts: spread3(1, 9, 2), least: chance(.3) }); return; }
  let a = ri(1, 8), b = ri(1, 8);
  for (let g = 0; g < 200 && Math.abs(a - b) < 3; g++){ a = ri(1, 8); b = ri(1, 8); }
  if (Math.abs(a - b) < 3){ a = 2; b = 7; }
  platesCompare(api, { counts: [a, b], least: chance(.3) });
}
function compareClose(api){
  if (api.check){
    // three close counts, and the trap kept: the fewest drawn biggest, the most drawn smallest
    const a = ri(4, 10), counts = shuffle([a, a + 1, a + 2]), sizes = [2.6, 2.6, 2.6];
    if (chance(.6)){ sizes[counts.indexOf(a)] = 4.4; sizes[counts.indexOf(a + 2)] = 2.2; }
    platesCompare(api, { counts, sizes, least: chance(.35) });
    return;
  }
  // same count-difference of 1-2, but the smaller group is drawn LARGER on purpose:
  // the child has to count instead of judging by how much space it fills.
  let a = ri(4, 11), b = a + pick([1, 2]) * (chance(.5) ? 1 : -1);
  b = clamp(b, 2, 12);
  if (a === b) b = a + 1;
  const sizes = [2.6, 2.6];
  if (chance(.6)){ const small = a < b ? 0 : 1; sizes[small] = 4.4; sizes[1 - small] = 2.2; }
  platesCompare(api, { counts: [a, b], sizes, least: chance(.35) });
}
function compareThree(api){
  const w = api.want && /^cmp:(\d+)_(\d+)_(\d+):(most|least)$/.exec(api.want);
  const set = new Set(w ? [Number(w[1]), Number(w[2]), Number(w[3])] : []);
  for (let g = 0; g < 300 && set.size < 3; g++) set.add(ri(2, 12));
  [2, 7, 12].forEach(v => { if (set.size < 3) set.add(v); });
  platesCompare(api, { counts: Array.from(set), least: w ? w[4] === 'least' : chance(.45) });
}
function compareNumerals(api){
  // two numerals, or three for a check on another day
  const w = api.want && /^numcmp:(\d+(?:_\d+)+):([gl])$/.exec(api.want);
  const nums = w ? shuffle(w[1].split('_').map(Number)) : [ri(1, 20)];
  for (let g = 0; g < 400 && !w && nums.length < (api.check ? 3 : 2); g++){
    const v = ri(1, 20);
    if (nums.indexOf(v) < 0) nums.push(v);
  }
  const two = nums.length === 2;
  const most = w ? w[2] === 'g' : chance(.6);
  const sorted = nums.slice().sort((x, y) => x - y);
  const ans = most ? sorted[sorted.length - 1] : sorted[0];
  api.item('numcmp:' + sorted.join('_') + ':' + (most ? 'g' : 'l'),
    'すうじ ' + nums.join(' と ') + ' の くらべ');
  api.setPrompt(two ? (most ? 'かずが <b>おおきい</b> のは どっち？' : 'かずが <b>ちいさい</b> のは どっち？')
                    : (most ? 'いちばん <b>おおきい</b> かずは どれ？' : 'いちばん <b>ちいさい</b> かずは どれ？'),
                two ? (most ? '数が大きいのは、どっち？' : '数が小さいのは、どっち？')
                    : (most ? '一番大きい数は、どれ？' : '一番小さい数は、どれ？'));
  api.field.append(el('div.hintline', { text: 'すうじで くらべよう' }));
  api.buildChoices(shuffle(nums), ans);
  const hi2 = sorted[sorted.length - 1];
  const line = Coach.once(() => {
    const l = el('div.numline.cmpline', { style: { flexWrap: 'nowrap' } });
    for (let v = 1; v <= Math.max(10, hi2); v++){
      const c = el('div.nn', { text: String(v) });
      if (nums.indexOf(v) >= 0) c.classList.add('near');
      l.append(c);
    }
    api.field.append(l);
    return l;
  });
  api.coach({
    text: most ? 'かずの ならびで あとに でて くる ほうが おおきい' : 'かずの ならびで さきに でて くる ほうが ちいさい',
    say: most ? '数の並びで、後に出てくるほうが、大きいよ。' : '数の並びで、先に出てくるほうが、小さいよ。',
    tool(){ line(); },
    walk(){
      const cells = $$('.nn', line());
      // the walk ends on the number that was asked for
      return (most ? sorted : sorted.slice().reverse()).map((v, i) => i === sorted.length - 1
        ? { at: cells[v - 1], say: `${numKana(v)}が、一番${most ? '後ろ' : '前'}。`, ms: 1900 }
        : { at: cells[v - 1], say: (most ? countUpKana : numKana)(v), ms: 1100 });
    }
  });
}

/** The quantity stays the same when the spacing changes. This asks about
    conservation directly instead of merely making large icons look numerous.
    The answer was always「おなじ」: a child could press the left button without looking.
    In four rounds of ten one really comes, or goes, in plain sight while they spread —
    and「まえに もどす」 puts the row back as it was, to look at both and to count. */
function conserveNumber(api){
  const change = chance(.6) ? 0 : pick([1, -1]);
  const n = ri(change < 0 ? 5 : 4, change > 0 ? 7 : 8), after = n + change, thing = pick(THINGS);
  api.item('conserve:' + n + (change > 0 ? '+1' : change < 0 ? '-1' : ''),
    n + 'こを ひろげ' + (change > 0 ? 'て、1こ ふえる' : change < 0 ? 'て、1こ へる' : 'ても おなじ'));
  api.setPrompt('よく みていてね。ならびかたを かえるよ', 'よく見ていてね。並び方を変えるよ。');
  const row = el('div.conserve-row'), all = Math.max(n, after);
  for (let i = 0; i < all; i++) row.append(el('span', { text: thing.e, style: { '--k': String(i - (n - 1) / 2) } }));
  const things = Array.from(row.children), extra = change ? things[all - 1] : null;
  const tags = () => {
    $$('.ctag', row).forEach(t => t.remove());
    things.filter(x => !x.classList.contains('away')).forEach((x, i) => Coach.tag(x, i + 1));
  };
  let isAfter = false, counted = false;
  const back = el('button.btn.conserve-back', { type: 'button', onclick(){
    if (api.locked) return;
    Sound.sfx.swoosh();
    turn(!isAfter);
  } });
  /** before or after: how they stand, and which ones are there */
  function turn(to){
    isAfter = to;
    row.classList.toggle('spread', to);
    if (extra) extra.classList.toggle('away', change > 0 ? !to : to);
    if (counted) tags();
    back.textContent = to ? '↩️ まえに もどす' : '↔️ もういちど ひろげる';
  }
  turn(false);
  api.field.append(row);
  api.later(() => {
    turn(true);
    Sound.sfx.swoosh();
    api.later(() => api.afterSpeech(() => {
      api.setPrompt('ひろげたら、かずは かわった？', '広げたら、数は変わった？');
      row.after(back);
      api.buildChoices(['おなじ', 'かわった'], change ? 'かわった' : 'おなじ',
        { speech: v => v === 'おなじ' ? '同じ。' : '変わった。' });
    }), 650);
  }, 650);
  api.coach({
    text: 'まえに もどして、ひろげる まえと あとを かぞえて みよう',
    say: '前に戻して、広げる前と後を、数えてみよう。',
    tool(){ counted = true; tags(); if (isAfter && back.isConnected) Coach.pulse(back); },
    walk(){
      const bare = to => { counted = false; turn(to); $$('.ctag', row).forEach(t => t.remove()); };
      const count = m => range(0, m - 1).map(i => ({ at: things[i], act(){ Coach.tag(things[i], i + 1); }, say: countUpKana(i + 1), ms: 480 }));
      return [{ act(){ bare(false); }, ms: 900 }].concat(count(n),
        { act(){ bare(true); Sound.sfx.swoosh(); }, say: '広げると…', ms: 1300 }, count(after),
        { act(){ counted = true; }, say: change ? `前は、${koKana(n)}。今は、${koKana(after)}。` : `どちらも、${koKana(n)}。`, ms: 1700 });
    }
  });
}

Games.add({
  id: 'compare', name: 'どっちが おおい', ico: '⚖️', world: 'umi', color: 'var(--c-green)',
  aim: '<b>見た目の大きさや広がりに惑わされず</b>、数そのもので多い少ないを判断する力。「大きい物が少しある方が多く見える」段階を、数えて確かめる経験で越えていきます。',
  levels: [
    { t: 'ぱっと みて', d: 'はっきり ちがう かず', make: compareEasy },
    { t: 'ちかい かず', d: 'ならべかえても かずは おなじ',
      make: api => !api.check && chance(.35) ? conserveNumber(api) : compareClose(api) },
    { t: '3つ・すうじ', d: 'いちばん おおい／すくない', make: api => chance(.4) ? compareNumerals(api) : compareThree(api) }
  ]
});

/* ============================================================
   6. なんばんめ — ordinal position vs cardinal amount
   ============================================================ */
const CRITTERS = ['🐰','🐻','🦊','🐯','🐨','🐸','🐷','🐮','🐼','🐵','🦁','🐔','🐧','🦉'];

function ordinalRow(api, n, dir, target){
  const critters = sample(CRITTERS, n);
  const label = { front: 'まえ', back: 'うしろ', left: 'ひだり', right: 'みぎ' }[dir];
  api.item('ord:' + dir + ':' + target, label + 'から ' + target + 'ばんめ');
  api.setPrompt(`${label}から ${numTag(target)}ばんめ の どうぶつを タップ`,
                `${label}から${banmeKana(target)}の動物をタップ。`);
  const idxWanted = (dir === 'front' || dir === 'left') ? target - 1 : n - target;
  const q = el('div.queue', { style: { '--n': String(n) } });
  const mirror = n - 1 - idxWanted;      // the same 「◯ばんめ」 counted from the other end
  critters.forEach((c, i) => {
    const item = el('div.qi', { text: c });
    tappable(item, () => {
      if (api.locked) return;
      if (i === idxWanted){ item.classList.add('correct'); api.correct(); }
      else {
        item.classList.add('wrong');
        api.later(() => item.classList.remove('wrong'), 460);
        api.wrong(item, i === mirror ? 'rev' : null);
      }
    });
    q.append(item);
  });
  api.onShow(() => { const it = $$('.qi', q)[idxWanted]; if (it) it.click(); });
  // the marker sits at the end you count from and points into the line
  const fromLeft = (dir === 'front' || dir === 'left');
  const marker = fromLeft
    ? el('div.dirmark', null, label + 'から', arrowSVG('right'))
    : el('div.dirmark', null, arrowSVG('left'), label + 'から');
  api.field.append(el('div.row.queuerow' + (fromLeft ? '' : '.fromright'), { style: { gap: 'calc(var(--u)*.6)', maxWidth: '100%' } },
    fromLeft ? marker : null, q, fromLeft ? null : marker));
  /* It used to number every animal from the end being counted from, which put the
     asked-for number on the right animal. Now only the start is marked; the counting
     is the child's, and the hand does it only when asked to show. */
  const fromStart = () => fromLeft ? $$('.qi', q) : $$('.qi', q).reverse();
  api.coach({
    text: `${label}から かぞえるよ。はじめは この こ`,
    say: `${label}から数えるよ。最初は、この子。`,
    tool(){ const first = fromStart()[0]; Coach.tag(first, 1, 'alt'); Coach.pulse([first, marker]); },
    walk(){
      return fromStart().slice(0, target).map((it, i) => ({
        at: it, act(){ Coach.tag(it, i + 1, 'alt'); },
        say: i + 1 === target ? banmeKana(target) : countUpKana(i + 1), ms: i + 1 === target ? 1600 : 600 }));
    }
  });
}

function ordinalVsCount(api, n){
  const critters = sample(CRITTERS, n);
  const k = ri(2, Math.min(4, n - 1));
  const countMode = chance(.5);
  api.item('ovc:' + (countMode ? 'ko' : 'me') + ':' + k, k + (countMode ? 'こ（ぜんぶ）' : 'ばんめ（ひとり）'));
  api.setPrompt(countMode
      ? `まえから ${numTag(k)}<b>こ</b> タップ　（${hikiText(k)} ぜんぶ）`
      : `まえから ${numTag(k)}<b>ばんめ</b> だけ タップ`,
    countMode ? `前から${koKana(k)}、タップしてね。` : `前から${banmeKana(k)}だけタップしてね。`);
  const q = el('div.queue', { style: { '--n': String(n) } });
  const marked = new Set();
  /* 「まえから 3こ」: a child who takes it for「3ばんめ」taps one animal and waits, and
     nothing ever answered. How many are chosen is written under the row, and after a
     quiet moment the question is asked again. Neither is a mistake. */
  const readout = countMode ? el('div.hintline.ovc-now', { text: ' ' }) : null;
  let taps = 0;
  const chosen = () => {
    const at = ++taps, left = k - marked.size;
    readout.textContent = marked.size && left > 0 ? 'いま ' + marked.size + 'こ　／　あと ' + left + 'こ' : ' ';
    if (!marked.size || left <= 0) return;
    api.later(() => api.afterSpeech(() => {
      if (api.locked || at !== taps) return;
      Coach.pulse(readout);
      Sound.say(`前から${koKana(k)}、タップしてね。`, { delay: 0 });
    }), 3500);
  };
  critters.forEach((c, i) => {
    const item = el('div.qi', { text: c });
    tappable(item, () => {
      if (api.locked) return;
      if (countMode){
        if (marked.has(i)){ marked.delete(i); item.classList.remove('marked'); Sound.sfx.tap(); chosen(); return; }
        marked.add(i); item.classList.add('marked'); Sound.sfx.count(marked.size - 1); chosen();
        if (marked.size === k){
          const ok = Array.from(marked).every(v => v < k);
          if (ok){ $$('.qi', q).forEach((x, j) => { if (j < k) x.classList.add('correct'); }); api.correct(); }
          else {
            api.wrong();
            marked.forEach(v => $$('.qi', q)[v].classList.remove('marked'));
            marked.clear();
          }
        }
      } else {
        if (i === k - 1){ item.classList.add('correct'); api.correct(); }
        else {
          item.classList.add('wrong');
          api.later(() => item.classList.remove('wrong'), 460);
          api.wrong(item, i === n - k ? 'rev' : null);
        }
      }
    });
    q.append(item);
  });
  api.onShow(() => {
    const items = $$('.qi', q);
    if (!countMode){ if (items[k - 1]) items[k - 1].click(); return; }
    // what the child had chosen is put down first: one wrong one among them, and only the 3rd was shown
    marked.forEach(v => items[v].classList.remove('marked')); marked.clear();
    items.slice(0, k).forEach(x => x.click());
  });
  api.field.append(el('div.row.queuerow', { style: { gap: 'calc(var(--u)*.6)', maxWidth: '100%' } },
    el('div.dirmark', null, 'まえ', arrowSVG('right')), q));
  if (readout) api.field.append(readout);
  api.coach({
    text: countMode ? `「${k}こ」は まえから ${hikiText(k)} ぜんぶ` : `「${k}ばんめ」は その 1ぴき だけ`,
    say: countMode ? `${koKana(k)}は、前から${k}匹、全部だよ。` : `${banmeKana(k)}は、その一匹だけだよ。`,
    tool(){ Coach.tag($$('.qi', q)[0], 1, 'alt'); Coach.pulse($('.dirmark', api.field)); },
    walk(){
      const its = $$('.qi', q);
      return Coach.countAlong(its.slice(0, k), 600)
        .concat([{ at: its[k - 1], act(){ Coach.pulse(countMode ? its.slice(0, k) : its[k - 1]); },
                   say: countMode ? `ここまで、全部で${koKana(k)}。` : `${banmeKana(k)}は、この子だけ。`, ms: 1900 }]);
    }
  });
}

function gridPosition(api, cols, rows){
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ r, c });
  const tr = ri(1, rows), tc = ri(1, cols);
  /* The animal asked for is the only one of its kind on the grid. Drawn from two of
     each, it had a twin elsewhere in four questions out of ten: the child who found
     「the rabbit」in the wrong square was told it was wrong. (Sixteen squares need
     more than the fourteen animals, so only the others repeat.) */
  const kinds = shuffle(CRITTERS), at = (tr - 1) * cols + (tc - 1);
  const others = kinds.slice(1);
  const pool = cells.map((c, i) => i === at ? kinds[0] : others[(i - (i > at ? 1 : 0)) % others.length]);
  api.item('grid:' + tr + '_' + tc, 'うえから ' + tr + '・ひだりから ' + tc);
  api.setPrompt(`うえから ${numTag(tr)}ばんめ、ひだりから ${numTag(tc)}ばんめ は だれ？`,
                `上から${banmeKana(tr)}、左から${banmeKana(tc)}は、だれ？`);
  const g = el('div.qgrid', { style: { '--gc': cols } });
  const items = [];
  cells.forEach((cell, i) => {
    const item = el('div.qi', { text: pool[i] });
    items.push(item);
    tappable(item, () => {
      if (api.locked) return;
      if (cell.r === tr - 1 && cell.c === tc - 1){ item.classList.add('correct'); api.correct(); }
      else {
        item.classList.add('wrong');
        api.later(() => item.classList.remove('wrong'), 460);
        // read the two axes the other way round: 「うえから3・ひだりから2」→「うえから2・ひだりから3」
        api.wrong(item, (cell.r === tc - 1 && cell.c === tr - 1) ? 'rev' : null);
      }
    });
    g.append(item);
  });
  api.onShow(() => {
    const at = cells.findIndex(c => c.r === tr - 1 && c.c === tc - 1);
    if (items[at]) items[at].click();
  });
  // two axes at once is hard enough without having to guess where counting starts
  api.field.append(el('div.axes', null,
    el('div.axis-x', null, 'ひだりから', arrowSVG('right')),
    el('div.axis-row', null,
      el('div.axis-y', null, 'うえ', arrowSVG('right')),
      g)));
  /* Lighting both the row and the column lit exactly one cell: the answer. The row
     alone is the first half of the method, and the child does the second. */
  const rowItems = () => items.filter((it, i) => cells[i].r === tr - 1);
  api.coach({
    text: `まず うえから ${tr}ばんめの よこの れつ`,
    say: `まず、上から${banmeKana(tr)}の、横の列を見つけよう。`,
    tool(){ rowItems().forEach(it => it.classList.add('rowhint')); Coach.pulse($('.axis-y', api.field)); },
    walk(){
      const firstCol = items.filter((it, i) => cells[i].c === 0);
      const steps = Coach.countAlong(firstCol.slice(0, tr), 600);
      steps.push({ act(){ rowItems().forEach(it => it.classList.add('rowhint')); }, say: `上から${banmeKana(tr)}。次は、左から。`, ms: 1800 });
      rowItems().slice(0, tc).forEach((it, i) => steps.push({ at: it, act(){ Coach.tag(it, i + 1); }, say: countUpKana(i + 1), ms: 600 }));
      return steps;
    }
  });
}

Games.add({
  id: 'ordinal', name: 'なんばんめ', ico: '🚩', world: 'umi', color: 'var(--c-green)',
  aim: '<b>「3こ」（いくつ分）と「3ばんめ」（順序）の区別</b>、そして「どこから数えるか」で答えが変わることの理解。小1の最初の単元でつまずきが集中する場所です。',
  levels: [
    { t: 'まえから', d: 'ならんだ じゅんばん', make: api => ordinalRow(api, ri(4, 6), 'front', ri(1, 4)) },
    { t: 'うしろ・ひだり・みぎ', d: 'かぞえる むきが かわる', make: api => chance(.4)
        ? ordinalVsCount(api, ri(5, 7))
        : ordinalRow(api, ri(5, 8), pick(['back', 'left', 'right']), ri(1, 5)) },
    { t: 'たて と よこ', d: 'ますめの ばしょ', make: api => gridPosition(api, ri(3, 4), ri(3, 4)) }
  ]
});

/* ============================================================
   7. おおきさ くらべ — length, capacity, ordering
   ============================================================ */
const MEAS_ICONS = ['✏️','🖍','🧵','🥕','🦴','🪵','🧹','🎋'];

/* one row = icon + a fixed-width track; the bar's width is a share of the track,
   so what the child sees is exactly proportional to the length being compared. */
function barRow(len, offset, color, cap){
  const track = el('div.track', null,
    offset ? el('div.gap', { style: { width: offset + '%' } }) : null,
    el('div.stickbar', { style: { width: len + '%', '--mc': color } }));
  return el('div.mrow', { role: 'button', tabindex: '0' }, el('div.cap', { text: cap }), track);
}

function lengthCompare(api, aligned){
  const n = ri(3, 4);
  const cap = pick(MEAS_ICONS);
  const longest = chance(.55);
  /* Ragged starts: in more than half of them the bar that reaches furthest right is not
     the longest (nor the one that ends first the shortest). Drawn without looking it was
     nineteen times in twenty, and「みぎの はし」alone got every star. */
  const trap = !aligned && chance(.6);
  const { lens, offs } = until(() => {
    const lens = lengthsApart(n, 24, 92, 12);
    const offs = lens.map(L => aligned ? 0 : ri(0, Math.max(0, Math.min(22, 97 - L))));
    if (!trap) return { lens, offs };
    const ends = lens.map((L, i) => L + offs[i]), far = longest ? Math.max : Math.min;
    const at = lens.indexOf(far.apply(null, lens));
    return Math.abs(far.apply(null, ends) - ends[at]) >= 4 ? { lens, offs } : undefined;
  }, 3000) || { lens: [84, 68, 40], offs: [0, 22, 10] };
  const ans = longest ? Math.max.apply(null, lens) : Math.min.apply(null, lens);
  api.item('len:' + (aligned ? 'aligned' : 'ragged') + ':' + (longest ? 'L' : 'S') + ':' + n,
    (aligned ? 'はしが そろった ' : 'はしが ずれた ') + (longest ? 'いちばん ながい' : 'いちばん みじかい'));
  api.setPrompt(longest ? 'いちばん <b>ながい</b> のは どれ？' : 'いちばん <b>みじかい</b> のは どれ？',
                longest ? '一番長いのは、どれ？' : '一番短いのは、どれ？');
  const wrap = el('div.measure');
  const colors = shuffle(['var(--c-red)','var(--c-blue)','var(--c-green)','var(--c-purple)']);
  const ends = [];
  lens.forEach((L, i) => {
    const off = offs[i];
    ends.push(off + L);
    const row = barRow(L, off, colors[i % colors.length], cap);
    row.dataset.len = L;
    tappable(row, () => {
      if (api.locked) return;
      if (L === ans){ row.classList.add('correct'); api.correct(); }
      else {
        row.classList.add('wrong');
        api.later(() => row.classList.remove('wrong'), 460);
        // ragged starts: going by which bar reaches furthest right is the error
        // this level is about, and it is not the same as「ながさ」
        const furthest = !aligned && longest && (off + L) >= Math.max.apply(null, ends);
        api.wrong(row, furthest ? 'edge' : null);
      }
    });
    wrap.append(row);
  });
  api.field.append(wrap);
  api.onShow(() => {
    const r = $$('.mrow', wrap).find(x => Number(x.dataset.len) === ans);
    if (r) r.click();
  });
  const ragged = aligned ? null : el('div.hintline', { text: 'はじまる ところが ちがうよ。ながさ だけを みてね' });
  if (ragged) api.field.append(ragged);
  // sliding every bar back to a shared start line IS the lesson, so show it — and
  // put equal marks along the tracks, so an aligned set can be compared by more than eye
  const align = () => {
    $$('.track .gap', wrap).forEach(g => { g.style.transition = 'width .6s ease'; g.style.width = '0%'; });
    wrap.classList.add('lined');
    Coach.ticks(wrap);
    // once lined up, the line under them no longer says「the starts differ」
    if (ragged) ragged.textContent = 'はじまりを そろえたよ。ながさ だけを みてね';
  };
  api.coach({
    text: aligned ? 'めもりを みて ながさを くらべよう' : 'はじまりを そろえたよ。はしを くらべよう',
    say: aligned ? '目盛りを見て、長さを比べよう。' : '始まりをそろえたよ。端を、比べよう。',
    tool: align,
    walk(){
      align();
      const rows = $$('.mrow', wrap).sort((x, y) => longest ? x.dataset.len - y.dataset.len : y.dataset.len - x.dataset.len);
      return rows.map((r, i) => {
        const last = i === rows.length - 1;
        return { at: () => $('.stickbar', r), act(){ if (last) Coach.pulse(r); },
                 say: last ? (longest ? '一番長いのは、これ。' : '一番短いのは、これ。') : '', ms: last ? 1800 : 650 };
      });
    }
  });
}

function vesselSVG(w, h, fill, color){
  const W = 90, H = 140;
  const x = (W - w) / 2;
  const waterH = h * fill;
  return svg('svg', { viewBox: `0 0 ${W} ${H}`, width: 'calc(var(--u)*11)', height: 'calc(var(--u)*17.1)' },
    // the glass stands a little higher than what is in it: filled to the brim, the juice was drawn over the rim
    svg('rect', { x, y: H - h - 16, width: w, height: h + 10, rx: 4, fill: 'var(--card)', stroke: 'var(--ink)', 'stroke-width': 3 }),
    svg('rect', { x: x + 3, y: H - waterH - 9, width: w - 6, height: waterH, rx: 3, fill: color, opacity: .85 }),
    svg('rect', { x, y: H - h - 16, width: w, height: h + 10, rx: 4, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 3 }));
}

/* A shared unit for every glass in the question.
   The hint tells the child to count squares, so the squares have to be the same
   size in every glass and on both axes — 任意単位は同じ大きさでそろえる is the whole
   point of 1年生「かさくらべ」. The old hint derived its spacing from each glass's
   own width and height (`w / round(w / 13)`), so a wide glass got wide squares and
   a narrow one got narrow squares: counting them gave a tie or the wrong answer in
   about 2% of questions (面積 2442 と 3483 が どちらも18マス), and taught an invalid
   way of comparing in all of them.

   Sizing the water to whole multiples of one unit makes the count exact, so the
   answer the child reaches by counting is always the answer the question wants.
   The square is big enough that a glass holds at most ten of them. At a third of
   this size a glass held up to 36, and counting past twenty took a five-year-old
   away from the comparing the squares were there for. */
const CAP_UNIT = 24;                    // SVG units, square
const CAP_COLS = [1, 2];                // water width  = cols * CAP_UNIT
const CAP_ROWS = [2, 3, 4, 5];          // water height = rows * CAP_UNIT
const CAP_FALLBACK = [[1, 5], [2, 4], [1, 2]];

function capSpec(cols, rows){
  return { cols, rows, cells: cols * rows,
           w: cols * CAP_UNIT + 6,      // vesselSVG insets the water by 3 a side
           h: rows * CAP_UNIT, fill: 1 };
}

function capacityCompare(api){
  const n = !api.check && chance(.5) ? 2 : 3;
  // far enough apart to be a fair question by eye as well as by counting
  const clearOf = (list, s) => list.every(o =>
    Math.abs(o.cells - s.cells) / Math.max(o.cells, s.cells) > 0.18);

  /* Two ways to be taken in: the tallest glass is not the fullest (six in ten), or the
     widest does not say either: as wide as another, or wider and yet less. Only the first
     was ever asked, and「ふとい ほう」was then always right. */
  const byHeight = chance(.6);
  let specs = [];
  for (let attempt = 0; attempt < 60 && !specs.length; attempt++){
    const trial = [];
    for (let g = 0; g < 300 && trial.length < n; g++){
      const s = capSpec(pick(CAP_COLS), pick(CAP_ROWS));
      if (clearOf(trial, s)) trial.push(s);
    }
    if (trial.length < n) continue;
    // "tall" must not mean "much": keep looking for a set where the tallest glass
    // is not the fullest one, and only give up on that near the end
    const tallest = trial.reduce((a, b) => a.rows > b.rows ? a : b);
    const fullest = trial.reduce((a, b) => a.cells > b.cells ? a : b);
    if (attempt < 45 && (byHeight ? tallest === fullest : !trial.some(o => o !== fullest && o.cols >= fullest.cols))) continue;
    specs = trial;
  }
  if (specs.length < n) specs = CAP_FALLBACK.slice(0, n).map(([c, r]) => capSpec(c, r));

  const more = chance(.6);
  const ans = more ? Math.max.apply(null, specs.map(s => s.cells))
                   : Math.min.apply(null, specs.map(s => s.cells));
  api.item('cap:' + (more ? 'more' : 'less') + ':' + n, 'かさが ' + (more ? 'おおい' : 'すくない') + ' コップ');
  // of three, 「いちばん」: two of them are more than the third
  if (n > 2) api.setPrompt(more ? 'ジュースが いちばん <b>おおい</b> のは どれ？' : 'ジュースが いちばん <b>すくない</b> のは どれ？',
                more ? '一番多いのは、どれ？' : '一番少ないのは、どれ？');
  else api.setPrompt(more ? 'ジュースが <b>おおい</b> のは どれ？' : 'ジュースが <b>すくない</b> のは どれ？',
                more ? 'ジュースが多いのは、どれ？' : 'ジュースが少ないのは、どれ？');
  const colors = shuffle(['var(--c-orange)','var(--c-red)','var(--c-purple)']);
  const wrap = el('div.vessels');
  const tallest = Math.max.apply(null, specs.map(s => s.rows));
  shuffle(specs).forEach((s, i) => {
    const v = el('div.vessel', null, vesselSVG(s.w, s.h, s.fill, colors[i % colors.length]));
    v.dataset.cells = s.cells;
    tappable(v, () => {
      if (api.locked) return;
      if (s.cells === ans){ v.classList.add('correct'); api.correct(); }
      else {
        v.classList.add('wrong');
        api.later(() => v.classList.remove('wrong'), 460);
        // 「せが たかい ＝ おおい」 — the hintline warns about it; this records it
        api.wrong(v, (more && s.rows === tallest) ? 'tall' : null);
      }
    });
    wrap.append(v);
  });
  api.onShow(() => {
    const v = $$('.vessel', wrap).find(x => Number(x.dataset.cells) === ans);
    if (v) v.click();
  });
  api.field.append(wrap, el('div.hintline', { text: 'たかさ だけ、ふとさ だけでは わからないよ' }));
  // one unit, the same in every glass, dividing the water exactly
  const unitGrid = () => {
    $$('.vessel svg', wrap).forEach(sv => {
      const water = sv.querySelectorAll('rect')[1];
      if (!water || sv.querySelector('.unitgrid')) return;
      const x = +water.getAttribute('x'), y = +water.getAttribute('y');
      const w = +water.getAttribute('width'), h = +water.getAttribute('height');
      const g = svg('g', { class: 'unitgrid' });
      for (let gx = x; gx <= x + w + 0.1; gx += CAP_UNIT)
        g.append(svg('line', { x1: gx, y1: y, x2: gx, y2: y + h, stroke: 'rgba(255,255,255,.75)', 'stroke-width': 1 }));
      for (let gy = y; gy <= y + h + 0.1; gy += CAP_UNIT)
        g.append(svg('line', { x1: x, y1: gy, x2: x + w, y2: gy, stroke: 'rgba(255,255,255,.75)', 'stroke-width': 1 }));
      sv.append(g);
    });
  };
  api.coach({
    text: 'おなじ おおきさの ますが いくつ ぶんか かぞえよう',
    say: '同じ大きさのますが、いくつ分か、数えよう。',
    tool: unitGrid,
    walk(){
      unitGrid();
      return $$('.vessel', wrap).map(v => ({
        at: v,
        act(){ if (!$('.caplabel', v)) v.append(el('div.hintline.caplabel', { text: v.dataset.cells + 'ます' })); },
        say: numKana(Number(v.dataset.cells)) + 'ます', ms: 1400 }));
    }
  });
}

function orderBySize(api){
  const n = ri(3, 4);
  const lens = lengthsApart(n, 26, 94, 14);
  const asc = chance(.5);
  const wanted = lens.slice().sort((a, b) => asc ? a - b : b - a);
  api.item('order:' + (asc ? 'asc' : 'desc') + ':' + n, n + 'つを ' + (asc ? 'みじかい' : 'ながい') + ' じゅんに');
  api.setPrompt(asc ? '<b>みじかい</b> じゅんに タップしよう' : '<b>ながい</b> じゅんに タップしよう',
                asc ? '短い順にタップしよう。' : '長い順にタップしよう。');
  const cap = pick(MEAS_ICONS);
  const colors = shuffle(['var(--c-red)','var(--c-blue)','var(--c-green)','var(--c-purple)']);
  const wrap = el('div.measure');
  let step = 0;
  shuffle(lens).forEach((L, i) => {
    const row = barRow(L, 0, colors[i % colors.length], cap);
    tappable(row, () => {
      if (api.locked || row.classList.contains('picked')) return;
      if (L === wanted[step]){
        step++;
        row.classList.add('picked');
        row.classList.remove('nexthint');
        row.prepend(el('div.ordno', { text: String(step) }));
        Sound.sfx.count(step - 1);
        if (step === n){ $$('.mrow', wrap).forEach(r => r.classList.add('correct')); api.correct(); }
      } else {
        row.classList.add('wrong');
        api.later(() => row.classList.remove('wrong'), 460);
        api.wrong(row);
      }
    });
    wrap.append(row);
  });
  api.field.append(wrap);
  // lighting the next bar picked it for the child; the marks let them pick it
  api.coach({
    text: asc ? 'のこりの なかで いちばん みじかいのは？' : 'のこりの なかで いちばん ながいのは？',
    say: asc ? '残りの中で、一番短いのは、どれ？' : '残りの中で、一番長いのは、どれ？',
    tool(){ Coach.ticks(wrap); },
    walk(){
      Coach.ticks(wrap);
      const wantNow = wanted[step];
      const r = $$('.mrow', wrap).find(x => Math.abs(parseFloat($('.stickbar', x).style.width) - wantNow) < 0.01);
      return r ? [{ at: () => $('.stickbar', r), act(){ r.classList.add('nexthint'); },
                    say: asc ? 'これが、次に短い。' : 'これが、次に長い。', ms: 1700 }] : [];
    }
  });
  api.onShow(() => {
    wanted.slice(step).forEach(len => {
      const r = $$('.mrow', wrap).find(x => !x.classList.contains('picked')
        && Math.abs(parseFloat($('.stickbar', x).style.width) - len) < 0.01);
      if (r) r.click();
    });
  });
}

Games.add({
  id: 'measure', name: 'おおきさ くらべ', ico: '📏', world: 'umi', color: 'var(--c-green)',
  aim: '長さやかさを<b>そろえて比べる</b>感覚。「端をそろえる」「高さだけでなく太さも見る」という比較の作法が、1年生の「ながさくらべ」「かさくらべ」の土台になります。',
  levels: [
    { t: 'ながさ', d: 'はしを そろえて くらべる', make: api => lengthCompare(api, true) },
    { t: 'かさ と ながさ', d: 'たかさ・はじまりに ごまかされない', make: api => chance(.4) ? lengthCompare(api, false) : capacityCompare(api) },
    { t: 'じゅんばんに', d: 'ちいさい じゅんに ならべる', make: orderBySize }
  ]
});
