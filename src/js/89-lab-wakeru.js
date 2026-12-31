/* ===========================================================
   89 — おなじ かずずつ わけよう (sharing out equally)
   =========================================================== */
'use strict';

/* The only sharing in the app was the adventure「おやつを わけよう」: two ways to
   split, not the same number each, and only after everything is cleared. Sharing
   out equally — dealing one each, round and round — is what five-year-olds come
   to do: in a Japanese study of 118 children aged 3〜6, the five-year-olds mostly
   gave the same number at a time, and only from five could they share all the
   blocks equally (松元 2022). It is the ground for multiplication, division and
   fractions (Confrey's equipartitioning). Dealing does not by itself teach that
   more people means a smaller share (Correa, Nunes & Bryant 1998), so the last
   だんかい asks for that prediction and then deals again to check it.

   The plates are one row each on a fixed grid, the same columns for everyone (as
   in 1たい1で くらべる), so a share that is not even shows as one row longer than
   another — the child sees it without being told the answer. The berries are only
   a picture: the child's real berries for the island are not touched. */
const LabWakeru = (() => {
  const BERRY = '🍓';
  const FALLBACK = ['🐶', '🐱', '🐰', '🐻'];

  /** up to n different friends to share with: the child's own Pokémon if there are enough */
  function friends(n){
    const out = [], seen = new Set();
    const add = r => { if (r && r.image && !seen.has(r.name) && out.length < n){ seen.add(r.name); out.push({ img: r.image, name: r.name }); } };
    if (typeof Store !== 'undefined'){
      const b = Buddy.info();
      if (b) add({ image: b.image, name: b.name });
      shuffle(Store.data.stickers.filter(k => typeof k === 'string' && !k.startsWith('treasure:') && !Store.isPending(k)))
        .slice(0, 40).forEach(k => add(PokemonStickers.reward(k)));
    }
    if (out.length < n) return FALLBACK.slice(0, n).map(e => ({ e, name: '' }));
    return out;
  }
  const face = f => f.img ? el('img.wk-mon', { src: f.img, alt: '', draggable: 'false' }) : el('span.wk-emoji', { text: f.e });

  /* =============== dealing (だんかい1・2) =============== */
  function dealQ(k, each, rest, first){
    const total = k * each + rest;
    const who = friends(k);
    const plates = Array(k).fill(0);
    let pile = total, phase = 'deal', board, pileEl, api0, extraEl, guided = false, dealing = false, tipEl = null;
    const cols = each + Math.max(2, rest + 1);        // room on every plate for a share that is too big

    function render(api){
      api0 = api;
      board = el('div.wk-board');
      /* the pile keeps the size it started at as it empties: shrinking, it moved
         everything else, and「できた！」jumped 31px under a finger */
      pileEl = el('div.wk-pile', { style: { minHeight: 'calc(var(--u)*' + (3.7 * Math.ceil(total / 4) + 2.8).toFixed(1) + ')' } });
      /* the pile is what a hand goes to first, and it did nothing: the voice alone said
         to tap a plate. Now it answers by lighting the plates up. */
      pileEl.addEventListener('click', () => {
        if (phase !== 'deal' || dealing) return;
        api0.hint('おさらを タップすると、ひとつ のるよ', 'お皿をタップすると、一つ、乗るよ。');
        showPlates();
      });
      if (first) tipEl = el('div.wk-tip', { text: '👇 おさらを タップしてね' });
      extraEl = el('div.wk-extra');
      api.stage.append(el('div.wk-wrap', null, pileEl, el('div.wk-side', null, tipEl, board), extraEl));
      api.controls.append(el('button.btn.btn-accent.wk-done', { type: 'button', onclick(){ if (UI.echo()) return; Sound.sfx.tap(); check(); } }, '✋ できた！'));
      draw();
      if (first) showPlates();
      api.prompt(total + 'この ' + 'きのみを ' + hikiText(k) + 'に おなじ かずずつ わけよう',
        '木の実が' + koKana(total) + '。' + hikiKana(k) + 'に、同じ数ずつ分けよう。お皿をタップすると、一つずつ置けるよ。戻すときは、矢印のボタンだよ。'
        + (rest ? '同じにできないぶんは、残しておいてね。' : ''));
    }
    function draw(note){
      clear(board); clear(pileEl);
      const most = Math.max.apply(null, plates), least = Math.min.apply(null, plates);
      plates.forEach((n, i) => {
        const plate = el('button.wk-plate', { type: 'button', dataset: { i: String(i), repeat: 'plate' + i }, style: { '--wn': String(cols) },
          'aria-label': (i + 1) + 'ばんめの おさら ' + n + 'こ',
          onclick(){ give(i); } });
        for (let j = 0; j < cols; j++){
          const has = j < n;
          const over = note && has && j >= least, lack = note && !has && j < most;
          plate.append(el('span.wk-slot' + (has ? '.has' : '') + (over ? '.over' : '') + (lack ? '.lack' : ''), null, has ? BERRY : ''));
        }
        /* taking one back is its own button: a berry that took it back when touched
           turned a second tap on the same plate into an undo */
        const undo = el('button.btn.wk-back', { type: 'button', dataset: { repeat: 'back' + i }, 'aria-label': 'ひとつ もどす', disabled: phase !== 'deal' || !n ? true : null,
          onclick(){ takeBack(i); } }, '↩️');
        board.append(el('div.wk-row', null, face(who[i]), plate, undo));
      });
      /* once the share is even, what is left over is shown as「あまり」and nowhere else:
         drawn here as well it was twice as many, under「のこり 2こ」, the answer */
      if (phase === 'deal' || !rest){
        pileEl.append(el('span.wk-pilelabel', { text: 'のこり ' + pile + 'こ' }));
        for (let j = 0; j < pile; j++) pileEl.append(el('span.wk-berry', { text: BERRY }));
      }
      if (guided) pulseNext();
    }
    function showPlates(){
      $$('.wk-plate', board).forEach(p => { p.classList.remove('wk-next'); void p.offsetWidth; p.classList.add('wk-next'); });
    }
    function give(i){
      if (phase !== 'deal' || dealing) return;
      if (tipEl) tipEl.style.visibility = 'hidden';
      if (pile <= 0){ api0.note('もう きのみが ないよ', 'もう、木の実がないよ。'); return; }
      if (plates[i] >= cols){
        api0.note('この おさらは いっぱい。ほかの おさらにも わけよう', 'このお皿は、いっぱいだよ。ほかのお皿にも、分けよう。'); return;
      }
      api0.note(null);
      plates[i]++; pile--;
      Sound.sfx.count(Math.min(10, plates[i] - 1));
      draw();
    }
    function takeBack(i){
      if (phase !== 'deal' || dealing || !plates[i]) return;
      plates[i]--; pile++; api0.note(null);
      Sound.sfx.tap();
      draw();
    }
    /** the next one to give to, dealing round and round. With no berry left to give, the
        ↩️ of the fullest plate: it said「あげてね」and lit a plate that could take none */
    function pulseNext(){
      const least = Math.min.apply(null, plates), most = Math.max.apply(null, plates);
      const doneBtn = $('.wk-done', api0.controls);
      if (doneBtn) doneBtn.classList.remove('wk-next');
      // even, and what is left stays over: only「できた！」is left to press
      const p = least === most && pile < k ? doneBtn
        : pile > 0 ? $$('.wk-plate', board)[plates.indexOf(least)] : $$('.wk-back', board)[plates.indexOf(most)];
      if (p){ p.classList.remove('wk-next'); void p.offsetWidth; p.classList.add('wk-next'); }
    }
    function check(){
      if (phase !== 'deal' || dealing) return;
      const even = plates.every(n => n === plates[0]);
      if (!even){
        const n = api0.miss();
        draw(true);
        if (n < 2) api0.hint('おなじに なって ないね。はみだして いる おさらが あるよ', '同じに、なってないね。はみ出しているお皿が、あるよ。');
        else if (n < 3){ api0.helped(); guided = true; pulseNext();
          if (pile > 0) api0.hint('おなじに なって ないね。ひかって いる おさらに ひとつずつ あげてね', '同じに、なってないね。一つずつ、順番に配ろう。光っているお皿に、あげてね。');
          else if (rest) api0.hint('おおい おさらから ↩️で ひとつ もどそう。おなじに できない ぶんは のこして いいよ', '多いお皿から、一つ戻してみよう。同じにできないぶんは、残しておいてね。');
          else api0.hint('おおい おさらから ↩️で ひとつ もどして、すくない おさらに あげよう', '多いお皿から、一つ戻して、少ないお皿に、あげよう。'); }
        else dealForChild();
        return;
      }
      if (pile >= k){
        const n = api0.miss();
        api0.hint('まだ みんなに ひとつずつ くばれるよ', 'まだ、みんなに一つずつ、配れるよ。');
        if (n === 2){ api0.helped(); guided = true; pulseNext(); }
        if (n >= 3) dealForChild();
        return;
      }
      phase = 'ask';
      guided = false;
      // the sharing is over: its orange「できた！」stayed above the numbers and did nothing
      const doneBtn = $('.wk-done', api0.controls);
      if (doneBtn) doneBtn.remove();
      draw();
      if (rest){
        clear(extraEl);
        extraEl.append(el('span.wk-extralabel', { text: 'あまり' }), ...Array(pile).fill(0).map(() => el('span.wk-berry', { text: BERRY })));
      }
      Sound.sfx.correct();
      api0.prompt('おなじに なったね！ 1ぴき なんこ？', '同じになったね。一匹、何こ？');
      api0.ask(each, {
        label: '1ぴき なんこ？',
        right: rest ? null : '一匹、' + koKana(each) + 'ずつ！',
        then: rest ? askRest : null,
        hint(n){ if (n <= 2) api0.hint('ひとつの おさらの きのみを かぞえよう', '一つのお皿の木の実を、数えよう。'); if (n === 1) numberRow(0); }
      });
    }
    function askRest(){
      api0.prompt('あまりは いくつ？', '余りは、いくつ？');
      api0.ask(rest, {
        label: 'あまりは いくつ？', max: 5,
        right: koKana(each) + 'ずつ分けて、' + koKana(rest) + '余ったね！',
        hint(n){ if (n <= 2) api0.hint('おさらに のらなかった きのみを かぞえよう', 'お皿に乗らなかった木の実を、数えよう。'); }
      });
    }
    function numberRow(i){
      $$('.wk-slot.has', $$('.wk-plate', board)[i]).forEach((sl, j) => sl.append(el('span.ctag', { text: String(j + 1) })));
    }
    /* after three tries, it is dealt together, one each, round and round. While it is
       being dealt the plates wait: a plate tapped in the middle of it used to add a
       berry of its own, and the dealing went on past none left (「のこり −2こ」), so
       the plates showed 5 and 5 of 8 and counting them right was「ちがう」. */

    function dealForChild(){
      if (dealing) return;
      dealing = true; guided = false; api0.helped();
      api0.hint('いっしょに ひとつずつ くばるよ。みていてね', '一つずつ、順番に配ろう。');
      if (tipEl) tipEl.style.visibility = 'hidden';
      plates.fill(0); pile = total;
      const step = () => {
        if (phase !== 'deal'){ dealing = false; return; }
        if (pile <= 0 || (pile < k && plates.every(n => n === plates[0]))){
          dealing = false; draw(); pulseNext();
          api0.hint('おなじに なったね。「できた！」を おしてね', '同じになったね。できたら、できたを押してね。');
          return;
        }
        const least = Math.min.apply(null, plates);
        plates[plates.indexOf(least)]++; pile--;
        Sound.sfx.place();
        draw();
        api0.later(step, 260);
      };
      step();
    }
    return { kind: rest ? 'remainder' : 'deal', render, k, each, rest,
      get plates(){ return plates.slice(); }, get pile(){ return pile; },
      give, takeBack, check,
      solve(){
        while (pile >= k){ for (let i = 0; i < k; i++) give(i); }
        check();
        Labs._test.key(each);
        if (rest) Labs._test.key(rest);
      } };
  }

  /* =============== だんかい3: bags of the same size =============== */
  function bagQ(per, bags){
    const total = per * bags;
    const filled = [0];
    let pile = total, phase = 'fill', area, pileEl, api0, early = false;
    function render(api){
      api0 = api;
      area = el('div.wk-bags');
      pileEl = el('button.wk-pile.wk-pilebtn', { type: 'button', 'aria-label': 'きのみの やま', onclick(){ put(); } });
      api.stage.append(el('div.wk-wrap', null, pileEl, area));
      api.controls.append(el('button.btn.wk-newbag', { type: 'button', onclick(){ Sound.sfx.tap(); newBag(); } }, '👜 あたらしい ふくろ'));
      draw();
      api.prompt(total + 'この きのみを ' + per + 'こずつ ふくろに いれよう',
        '木の実、' + koKana(total) + 'を、' + koKana(per) + 'ずつ、袋に入れよう。木の実の山をタップすると、袋に入るよ。いっぱいになったら、新しい袋を出そう。');
    }
    function draw(){
      clear(area); clear(pileEl);
      filled.forEach((n, b) => {
        const bag = el('div.wk-bag' + (n === per ? '.full' : ''), { style: { '--wn': String(per) } });
        for (let j = 0; j < per; j++) bag.append(el('span.wk-slot' + (j < n ? '.has' : ''), { text: j < n ? BERRY : '' }));
        area.append(bag);
      });
      pileEl.append(el('span.wk-pilelabel', { text: 'のこり ' + pile + 'こ' + (pile ? ' （タップ）' : '') }));
      for (let j = 0; j < pile; j++) pileEl.append(el('span.wk-berry', { text: BERRY }));
    }
    function put(){
      if (phase !== 'fill' || !pile) return;
      const b = filled.length - 1;
      if (filled[b] >= per){ full(); flashBtn(); return; }
      filled[b]++; pile--;
      Sound.sfx.count(Math.min(10, filled[b] - 1));
      draw();
      if (!pile) ask();
      // 「まだ はいるよ」is no longer so
      else if (early && filled[b] >= per){ early = false; full(); }
    }
    const full = () => api0.hint('この ふくろは いっぱい。あたらしい ふくろを だそう', 'この袋は、いっぱいだよ。新しい袋を出そう。');
    function newBag(){
      if (phase !== 'fill') return;
      const b = filled.length - 1;
      if (filled[b] < per){ early = true; api0.hint('まだ この ふくろに はいるよ。' + per + 'こずつだよ', 'まだ、この袋に入るよ。' + koKana(per) + 'ずつだよ。'); return; }
      if (!pile) return;
      filled.push(0);
      draw();
    }
    function flashBtn(){ const b = $('.wk-newbag', api0.controls); if (b){ b.classList.remove('wk-next'); void b.offsetWidth; b.classList.add('wk-next'); } }
    function ask(){
      phase = 'ask';
      const bagBtn = $('.wk-newbag', api0.controls);
      if (bagBtn) bagBtn.remove();
      api0.prompt('ふくろは いくつ できた？', '袋は、いくつ、できたかな。');
      api0.ask(bags, {
        label: 'ふくろは いくつ？',
        right: koKana(per) + 'ずつで、袋が' + tsuKana(bags) + '！',
        hint(n){ if (n <= 2) api0.hint('ふくろを ひとつずつ かぞえよう', '袋を、一つずつ数えよう。'); if (n === 1){ $$('.wk-bag', area).forEach((g, i) => g.append(el('span.ctag', { text: String(i + 1) }))); } }
      });
    }
    return { kind: 'bags', render, per, bags, get filled(){ return filled.slice(); }, get pile(){ return pile; }, put, newBag,
      solve(){
        while (pile){ if (filled[filled.length - 1] >= per) newBag(); put(); }
        Labs._test.key(bags);
      } };
  }

  /* =============== だんかい3: more friends, a smaller share? =============== */
  const INVERSE = [[6, 2, 3], [6, 3, 2], [12, 3, 4], [12, 4, 3], [8, 2, 4], [8, 4, 2], [12, 2, 3], [12, 3, 2], [4, 2, 4], [4, 4, 2]];
  /** `more`: with more friends (へる) or with fewer (ふえる); `not`: a number of berries already asked */
  function inverseQ(more, not){
    const [total, k1, k2] = pick(INVERSE.filter(([t, p, q]) => (more == null || (q > p) === more) && t !== not));
    const who = friends(Math.max(k1, k2));
    const right = k2 > k1 ? 1 : 0;                    // 0 ふえる, 1 へる
    let row2, faces, api0;
    const shareRow = k => el('div.wk-board', null, ...Array(k).fill(0).map((_, i) => el('div.wk-row', null, face(who[i]),
      el('div.wk-plate.static', { style: { '--wn': String(total / Math.min(k1, k2)) } },
        ...Array(total / k).fill(0).map(() => el('span.wk-slot.has', { text: BERRY }))))));
    function render(api){
      api0 = api;
      row2 = el('div.wk-then');
      faces = el('div.wk-faces', null, ...who.slice(0, k2).map(face));
      api.stage.append(el('div.wk-inverse', null,
        el('div.wk-half', null, el('div.wk-caption', { text: hikiText(k1) + 'で わけると ' + (total / k1) + 'こずつ' }), shareRow(k1)),
        el('div.wk-half', null, el('div.wk-caption.q', { text: hikiText(k2) + 'で わけると、1ぴきぶんは？' }), faces, row2)));
      api.prompt(hikiText(k1) + 'から ' + hikiText(k2) + 'に なると、1ぴきぶんは？',
        '同じ木の実を、' + hikiKana(k1) + 'で分けると、' + koKana(total / k1) + 'ずつ。' + hikiKana(k2) + 'で分けると、一匹分は、増える？減る？');
      api.pick([{ label: '⬆️ ふえる' }, { label: '⬇️ へる' }, { label: '↔️ おなじ' }], right, {
        then(){ show(k2, true); },
        hint(n){ if (n === 1){ api.helped(); api.hint('くばって たしかめて みよう', '配って、確かめてみよう。'); show(k2, false); } if (n === 2) api.hint('1ぴきぶんの かずを、まえと くらべて みよう', '一匹分の数を、前と、くらべてみよう。'); }
      });
    }
    /** deal it out again for the new number, to see */
    function show(k, finish){
      clear(row2);
      faces.hidden = true;              // the same friends, each now beside a plate
      row2.append(shareRow(k), el('div.wk-caption', { text: hikiText(k) + 'なら ' + (total / k) + 'こずつ' }));
      if (finish) api0.done(hikiKana(k) + 'なら、' + koKana(total / k) + 'ずつ。' + (k > k1 ? '分ける数が増えると、一匹分は、減るね！' : '分ける数が減ると、一匹分は、増えるね！'));
    }
    return { kind: 'inverse', render, right, total, k1, k2, solve(){ Labs._test.choose(right); } };
  }

  const steps = [
    { t: 'くばろう', d: '1こずつ じゅんばんに くばる', ico: '🍓', say: '配ろう',
      make(){
        const out = [], seen = new Set();
        while (out.length < 5){
          const k = out.length < 2 ? 2 : pick([2, 3, 3]), each = ri(2, k === 2 ? 5 : 4);
          if (seen.has(k + '-' + each) && seen.size < 6) continue;
          seen.add(k + '-' + each); out.push(dealQ(k, each, 0, !out.length));
        }
        return out;
      } },
    { t: 'あまりは？', d: 'おなじに できない ぶんは あまり', ico: '🧺', say: '余りは',
      make: () => {                      // five different ones: each draw leaves out what has been asked
        const a = ri(2, 4), d = ri(2, 3);
        return [dealQ(2, a, 1), dealQ(3, 2, 1), dealQ(2, a === 3 ? 4 : a === 4 ? 3 : ri(3, 4), 1), dealQ(3, d, 2),
          dealQ(3, 3, d === 3 ? 1 : pick([1, 2]))];
      } },
    { t: 'なんこずつ・なんびき', d: 'ふくろに わける・ふえると へる？', ico: '👜', say: '何こずつ',
      make(){                            // the two about friends: other berries, and mostly the other way
        const first = inverseQ(chance(.5)), more = first.k2 > first.k1;
        return [bagQ(2, ri(3, 5)), first, bagQ(3, ri(2, 4)), inverseQ(chance(.75) ? !more : more, first.total), bagQ(pick([4, 5]), ri(2, 3))];
      } }
  ];

  return {
    id: 'wakeru', world: 'yama', ico: '🍓', name: 'おなじ かずずつ わけよう',
    say: '同じ数ずつ、分けよう。木の実を、ポケモンたちに配るよ。段階を選んでね。',
    lead: 'きのみを ポケモンたちに おなじ かずずつ くばるよ',
    adult: 'おうちのかたへ：1つずつ配って同じ数にする「等分」、余り、「◯こずつ だと いくつ分」を扱います。2年生のかけ算・3年生のわり算の土台です。ここの木の実は絵だけで、島の木の実は減りません。段階ごとにポケモンが1匹いて、その段階を1回最後まで終えると（ヒントを使っていても）仲間になります。5問中4問をヒントなしでできると「じぶんで できた」の印が付きます。星には入りません。',
    steps,
    _q: { dealQ, bagQ, inverseQ, friends }
  };
})();
