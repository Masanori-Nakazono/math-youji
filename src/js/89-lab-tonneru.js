/* ===========================================================
   89 — ふしぎな トンネル (a box that changes a number)
   =========================================================== */
'use strict';

/* たしざん and ひきざん in the app always ask for an answer. Here the change itself
   is the thing to find: berries go into a tunnel and come out more or fewer, and
   the child decides how many to put in, tries again, and says what the tunnel does
   — a "function machine", the form early-algebra work uses for children from five
   (Blanton and colleagues; Rycroft-Smith & Blanton 2024). The second だんかい goes
   back through it: what went in, if six came out of a ＋2 tunnel? Six-year-olds'
   grasp of such relations — that taking away undoes adding — predicted their
   mathematics sixteen months later, and teaching it helped (Nunes et al. 2007).
   The third だんかい names the rule from the record, grows a staircase one step,
   and sends berries through a ＋ tunnel and then the same − tunnel.

   Nothing is told first: every answer can be put through the tunnel to see.
   A wrong number goes in as it is — 「4こ いれると 6こ。5こに したいね」 — and
   the record lines up what went in over what came out, so the berries the tunnel
   added (or took) stand out at the end of the row. This is not the 1年生 course
   itself; it is there because finding a rule by trying is what the owner wants
   most from the app: a child getting to an idea on their own. */
const LabTonneru = (() => {
  const BERRY = '🍓';
  const label = r => r > 0 ? '＋' + r : r < 0 ? '−' + (-r) : 'そのまま';
  const words = r => r > 0 ? r + 'こ ふえる' : r < 0 ? (-r) + 'こ へる' : 'かずは そのまま';
  const wordsSay = r => r > 0 ? koKana(r) + '、増える' : r < 0 ? koKana(-r) + '、減る' : '数は、そのまま';

  /* =============== the tunnel and the record =============== */
  /** a row of n berries; `extra` more drawn as added, `gone` drawn as taken */
  function berries(n, opts){
    const o = opts || {};
    const row = el('div.tn-berries' + (o.cls ? '.' + o.cls : ''));
    for (let i = 0; i < n; i++) row.append(el('span.tn-b' + (o.from != null && i >= o.from ? '.plus' : ''), { text: BERRY }));
    for (let i = 0; i < (o.gone || 0); i++) row.append(el('span.tn-b.minus', { text: '' }));
    return row;
  }
  function tunnelSVG(signText, hidden){
    return svg('svg', { viewBox: '0 0 200 150', class: 'tn-tunnel', 'aria-hidden': 'true' },
      svg('path', { d: 'M10 140 Q100 -30 190 140 Z', fill: 'var(--c-green)', stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linejoin': 'round' }),
      svg('path', { d: 'M60 140 Q100 50 140 140 Z', fill: '#2E2A3F' }),
      svg('circle', { cx: 52, cy: 70, r: 6, fill: '#fff8', stroke: 'none' }),
      svg('circle', { cx: 150, cy: 84, r: 4, fill: '#fff6', stroke: 'none' }),
      svg('rect', { x: 62, y: 6, width: 76, height: 34, rx: 8, fill: hidden ? 'var(--paper-2)' : 'var(--card)', stroke: 'var(--ink)', 'stroke-width': 2.5 }),
      svg('text', { x: 100, y: 31, 'text-anchor': 'middle', 'font-size': signText.length > 3 ? 15 : 22, 'font-weight': 800, fill: 'var(--ink)' }, signText));
  }

  /** one tunnel on the stage: a tray going in, the tunnel, a tray coming out, the record below */
  function machine(api, rule, opts){
    const o = opts || {};
    const inEl = el('div.tn-tray.in', null, el('span.tn-traylbl', { text: 'いれる' }));
    const outEl = el('div.tn-tray.out', null, el('span.tn-traylbl', { text: 'でてきた' }));
    const inBerries = el('div.tn-trayb'), outBerries = el('div.tn-trayb');
    inEl.append(inBerries); outEl.append(outBerries);
    const tun = el('div.tn-tun', null, tunnelSVG(o.show ? label(rule) : '？', !o.show));
    const log = el('div.tn-log');
    api.stage.append(el('div.tn-machine', null, inEl, tun, outEl), log);
    const tries = [];
    let sends = 0;
    const m = {
      rule, tries, log, inEl, outEl,
      setIn(n){ clear(inBerries).append(berries(n)); inEl.dataset.n = String(n); },
      setOut(n, cls){ clear(outBerries); if (n != null) outBerries.append(berries(n, { cls })); outEl.dataset.n = n == null ? '' : String(n); },
      /** send n through; `then` after the berries are out */
      send(n, then, record){
        /* a newer send takes over: one still running stops where it is */
        const mine = ++sends;
        const out = n + rule;
        m.setIn(n);
        m.setOut(null);
        tun.classList.remove('busy'); void tun.offsetWidth; tun.classList.add('busy');
        $$('.tn-b', inBerries).forEach(b => b.classList.add('go'));
        Sound.sfx.swoosh();
        let k = 0;
        const step = () => {
          if (mine !== sends) return;
          if (k > out) {
            if (record !== false){ tries.push([n, out]); m.drawLog(); }
            if (then) then(out);
            return;
          }
          m.setOut(k);
          if (k) Sound.sfx.count(Math.min(10, k - 1));
          k++;
          api.later(step, 170);
        };
        api.later(step, 650);
      },
      /** the record: what went in over what came out, the difference marked */
      drawLog(compare){
        clear(log);
        if (compare) log.classList.add('compare');
        tries.forEach(([a, b]) => log.append(el('div.tn-row', null,
          el('div.tn-line', null, el('span.tn-num', { text: 'いれた ' + a }), berries(a)),
          el('div.tn-line', null, el('span.tn-num', { text: 'でた ' + b }),
            berries(b, { from: b > a ? a : null, gone: b < a ? a - b : 0 })))));
      }
    };
    return m;
  }

  /* =============== だんかい1: what does it do? =============== */
  function findQ(rule){
    const lo = rule < 0 ? -rule : 1, hi = lo + 4;
    let api0, m, chosen = lo, phase = 'try', test, inputs;
    function render(api){
      api0 = api;
      m = machine(api, rule, { show: false });
      inputs = el('div.tn-inputs');
      for (let n = lo; n <= hi; n++) inputs.append(el('button.btn.tn-pick', { type: 'button', dataset: { n: String(n) },
        onclick(){ Sound.sfx.tap(); choose(n); } }, String(n)));
      const go = el('button.btn.btn-accent.tn-go', { type: 'button', onclick(){ Sound.sfx.tap(); send(); } }, '🌀 いれる');
      api.controls.append(inputs, go);
      choose(ri(lo, hi));
      api.prompt('いくつ いれる？ えらんで 🌀 いれよう',
        'ふしぎなトンネルだよ。木の実を入れると、どうなるかな。いくつ入れるか、数字を選んで、入れるボタンを押してね。');
    }
    function choose(n){
      if (phase !== 'try') return;
      chosen = n;
      $$('.tn-pick', inputs).forEach(b => b.classList.toggle('on', Number(b.dataset.n) === n));
      m.setIn(n);
    }
    function send(){
      if (phase !== 'try') return;
      phase = 'busy';
      m.send(chosen, () => {
        const seen = new Set(m.tries.map(t => t[0]));
        if (seen.size < 2){
          phase = 'try';
          api0.prompt('ちがう かずも いれて みよう', 'こんどは、違う数を、入れてみよう。');
          return;
        }
        predict(seen);
      });
    }
    function predict(seen){
      phase = 'ask';
      clear(api0.controls);
      const free = [];
      for (let n = lo; n <= hi + 1; n++) if (!seen.has(n)) free.push(n);
      test = pick(free);
      m.setIn(test); m.setOut(null);
      api0.prompt(test + 'こ いれたら、いくつ でてくる？',
        'じゃあ、' + koKana(test) + '入れたら、いくつ出てくるかな。');
      api0.ask(test + rule, {
        label: 'いくつ でてくる？',
        then(){ m.send(test, () => api0.done('このトンネルは、' + wordsSay(rule) + 'トンネルだね！'), true); },
        hint(n){
          if (n === 1){ m.drawLog(true); api0.hint('いれた かずと でた かずを ならべたよ。はしっこを くらべて みよう', '入れた数と、出た数を、並べたよ。端っこを、くらべてみよう。'); }
          if (n === 2){ api0.helped(); api0.hint('いれて たしかめて みよう', '入れて、確かめてみよう。'); m.send(test, null, true); }
        }
      });
    }
    return { kind: 'find', render, rule,
      get tries(){ return m ? m.tries.slice() : []; }, choose, send,
      get test(){ return test; },
      solve(){
        const go = () => {
          if (phase === 'try'){
            const used = new Set(m.tries.map(t => t[0]));
            let n = lo; while (used.has(n) && n < hi) n++;
            choose(n); send();
          }
          if (phase === 'try') go();
        };
        go();
        if (phase === 'ask') Labs._test.key(test + rule);
      } };
  }

  /* =============== だんかい2: what went in? =============== */
  function backQ(rule){
    const input = rule < 0 ? ri(-rule + 1, 7) : ri(1, Math.min(7, 10 - rule));
    const target = input + rule;
    let api0, m;
    function render(api){
      api0 = api;
      m = machine(api, rule, { show: true });
      m.setIn(0); m.setOut(target, 'goal');
      api.prompt(words(rule) + ' トンネルから ' + target + 'こ でてきた。なんこ いれた？',
        wordsSay(rule) + 'トンネルから、' + koKana(target) + '出てきたよ。何こ、入れたのかな。');
      api.ask(input, {
        label: 'なんこ いれた？',
        then(){ m.send(input, () => api0.done(koKana(input) + '入れると、' + koKana(target) + '！ぴったりだね。'), true); },
        hint(n, v){
          if (n >= 2) api0.helped();
          /* the child's own number goes in, and what came out is set beside what was wanted */
          /* the second time it goes on to the ones the tunnel made — in the same line: said
             as a second one it silenced the first before a word of it was heard */
          const more = n < 2 ? '' : rule > 0 ? '光っているのが、トンネルで増えた木の実だよ。光っていないのが、入れた木の実。'
            : 'トンネルで、' + koKana(-rule) + '、減ったんだね。入れたときは、もっと多かったよ。';
          const after = out => {
            if (out != null) api0.hint(v + 'こ いれると ' + out + 'こ。' + target + 'こに したいね'
              + (n < 2 ? '' : rule > 0 ? '。ひかって いる ' + rule + 'こは ふえた ぶんだよ' : '。トンネルで ' + (-rule) + 'こ へるよ'), koKana(v) + '入れると、' + koKana(out) + '。' + koKana(target) + 'に、したいね。' + more);
            m.setOut(target, 'goal');
            /* the ones the tunnel made: the last few berries of what was wanted */
            if (n >= 2 && rule > 0) $$('.tn-b', m.outEl).slice(-rule).forEach(b => b.classList.add('plus', 'show'));
          };
          if (v != null && v + rule >= 0) m.send(v, after, true);
          else { api0.hint('それだと きのみが たりなく なっちゃうよ', 'それだと、木の実が、足りなくなっちゃうよ。' + more); after(null); }
        }
      });
    }
    return { kind: 'back', render, rule, input, target, solve(){ Labs._test.key(input); } };
  }

  /* =============== だんかい3 =============== */
  /** the record is there already: which card is this tunnel? */
  function ruleQ(rule){
    const cards = shuffle([rule].concat(sample([1, 2, 3, -1, -2, 0].filter(r => r !== rule), 3)));
    const lo = rule < 0 ? -rule : 1;
    const ins = sample([lo, lo + 1, lo + 2, lo + 3, lo + 4], 3);
    let api0, m;
    function render(api){
      api0 = api;
      m = machine(api, rule, { show: false });
      ins.forEach(n => m.tries.push([n, n + rule]));
      m.drawLog();
      m.setIn(ins[2]); m.setOut(ins[2] + rule);
      api.prompt('この トンネルの きまりは どれ？', 'このトンネルは、どんな決まりかな。カードを選ぼう。');
      api.pick(cards.map(r => ({ label: label(r), aria: words(r) })), cards.indexOf(rule), {
        right: 'このトンネルは、' + wordsSay(rule) + 'トンネル！',
        hint(n){
          if (n === 1){ m.drawLog(true); api0.hint('いれた かずと でた かずを ならべたよ。はみだした ところを みて みよう', '入れた数と、出た数を、並べたよ。はみ出したところを、見てみよう。'); }
          if (n === 2){ api0.helped(); api0.hint('ひとつずつ かぞえて くらべよう', '一つずつ、数えて、くらべよう。'); }
        }
      });
    }
    return { kind: 'rule', render, rule, cards, solve(){ Labs._test.choose(cards.indexOf(rule)); } };
  }

  /** a staircase that grows: how many in the next step? */
  function stairsQ(by){
    const d = by || pick([1, 1, 2]), a = ri(1, d === 1 ? 3 : 2), n = 3;
    const next = a + n * d;
    let api0, wrap;
    const col = (h, newFrom, ghost) => {
      const c = el('div.tn-col' + (ghost ? '.ghost' : ''));
      for (let i = 0; i < h; i++) c.append(el('span.tn-block' + (newFrom != null && i >= newFrom ? '.new' : '')));
      return c;
    };
    function render(api){
      api0 = api;
      wrap = el('div.tn-stairs');
      for (let k = 0; k < n; k++) wrap.append(el('div.tn-step', null, col(a + k * d, k ? a + (k - 1) * d : null), el('span.tn-steplbl', { text: (k + 1) + 'だんめ' })));
      wrap.append(el('div.tn-step.q', null, el('div.tn-col.q', { text: '？' }), el('span.tn-steplbl', { text: (n + 1) + 'だんめ' })));
      api.stage.append(wrap);
      api.prompt('つぎの だんは つみきが なんこ？', 'つみきの階段だよ。次の段は、つみき、何こかな。');
      api.ask(next, {
        label: (n + 1) + 'だんめは なんこ？', max: 10,
        then(){ grow(); api0.done('前より、' + koKana(d) + 'ずつ、増えているね！'); },
        hint(c){
          if (c === 1){ wrap.classList.add('compare'); api0.hint('まえの だんより いくつ ふえたかな。あたらしい つみきに いろを つけたよ', '前の段より、いくつ、増えたかな。新しいつみきに、色をつけたよ。'); }
          if (c === 2){ api0.helped(); const q = $('.tn-step.q', wrap); clear(q).append(col(next, null, true), el('span.tn-steplbl', { text: (n + 1) + 'だんめ' })); api0.hint('かぞえて みよう', '数えてみよう。'); }
        }
      });
    }
    function grow(){ const q = $('.tn-step.q', wrap); clear(q).append(col(next, a + (n - 1) * d), el('span.tn-steplbl', { text: (n + 1) + 'だんめ' })); q.classList.remove('q'); }
    return { kind: 'stairs', render, a, d, next, solve(){ Labs._test.key(next); } };
  }

  /** a ＋ tunnel and then the same − tunnel: what comes out at the end? */
  function chainQ(){
    const k = ri(1, 3), input = ri(1, 6);
    let api0, mid, end;
    function render(api){
      api0 = api;
      const box = el('div.tn-chain');
      mid = el('div.tn-tray.mid', null, el('span.tn-traylbl', { text: 'あいだ' }), el('div.tn-trayb'));
      end = el('div.tn-tray.out', null, el('span.tn-traylbl', { text: 'さいご' }), el('div.tn-trayb', null, el('span.tn-qmark', { text: '？' })));
      box.append(el('div.tn-tray.in', null, el('span.tn-traylbl', { text: 'いれる' }), el('div.tn-trayb', null, berries(input))),
        el('div.tn-tun', null, tunnelSVG(label(k), false)), mid,
        el('div.tn-tun', null, tunnelSVG(label(-k), false)), end);
      api.stage.append(box);
      api.prompt(input + 'こ いれると、さいごは なんこ？',
        koKana(input) + '、入れるよ。' + koKana(k) + '増えるトンネルを通って、次は、' + koKana(k) + '減るトンネル。最後は、何こかな。');
      api.ask(input, {
        label: 'さいごは なんこ？',
        then(){ play(() => api0.done('増えて、同じだけ減ると、元に戻るね！')); },
        hint(n){
          if (n === 1){ api0.hint('ひとつめの トンネルを とおって みよう', '一つ目のトンネルを、通ってみよう。'); showMid(); }
          if (n === 2){ api0.helped(); play(null); api0.hint('ふたつめの トンネルも とおるよ。さいごは いくつかな', '二つ目のトンネルも、通るよ。最後は、いくつかな。'); }
        }
      });
    }
    function showMid(){ const t = $('.tn-trayb', mid); clear(t).append(berries(input + k, { from: input })); Sound.sfx.swoosh(); }
    function play(then){
      showMid();
      api0.later(() => {
        const t = $('.tn-trayb', end);
        clear(t).append(berries(input));
        Sound.sfx.swoosh();
        if (then) then();
      }, 900);
    }
    return { kind: 'chain', render, k, input, solve(){ Labs._test.key(input); } };
  }

  /* rules that keep every number from 0 to 10 */
  const RULES1 = [1, 2, -1, 1, 2, 0];
  const steps = [
    { t: 'なにが おきた？', d: 'いれて ためして きまりを みつける', ico: '🌀', say: '何が起きた',
      // five tunnels, five rules: one of them used to come twice every time
      make: () => shuffle([1, 2, -1].concat(sample([0, 3, -2], 2))).map(findQ) },
    { t: 'なにを いれた？', d: 'でてきた かずから もどって かんがえる', ico: '⏪', say: '何を入れた',
      make(){                            // a different number went in each time, and ふえる and へる in no order
        const rules = [1].concat(shuffle([2, -1, pick([3, 2]), pick([-2, -1])]));
        return until(() => { const qs = rules.map(backQ); return new Set(qs.map(q => q.input)).size === qs.length ? qs : undefined; }, 500) || rules.map(backQ);
      } },
    { t: 'きまりを あてよう', d: 'きまりの カード・ふえる かいだん・もどる トンネル', ico: '🪜', say: '決まりを当てよう',
      make(){                            // two rules, and one staircase growing by 1 and one by 2
        const r = pick(RULES1), by = shuffle([1, 2]);
        return [ruleQ(r), stairsQ(by[0]), chainQ(), ruleQ(pick([2, -1, 1].filter(x => x !== r))), stairsQ(by[1])];
      } }
  ];

  return {
    id: 'tonneru', world: 'yama', ico: '🌀', name: 'ふしぎな トンネル',
    say: 'ふしぎなトンネルだよ。木の実を入れると、数が変わって出てくるよ。決まりを見つけよう。段階を選んでね。',
    lead: 'きのみを いれると かずが かわって でてくる。きまりを みつけよう',
    adult: 'おうちのかたへ：入れると数が変わる「きまりの箱」です。自分で数を決めて試し、きまりを見つける／出てきた数から入れた数に戻る（たし算とひき算が逆の関係）／増える階段の次、を扱います。1年生の内容そのものではありませんが、数の関係を自分で見つける練習です。答えはすべて、入れてみて確かめられます。段階ごとにポケモンが1匹いて、その段階を1回最後まで終えると（ヒントを使っていても）仲間になります。5問中4問をヒントなしでできると「じぶんで できた」の印が付きます。星には入りません。',
    steps,
    _q: { findQ, backQ, ruleQ, stairsQ, chainQ }
  };
})();
