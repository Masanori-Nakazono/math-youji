/* ===========================================================
   89 — あたらしい あそび: はかる・いろいた・わける
   =========================================================== */
'use strict';

/* Three kinds of mathematics the map did not have: measuring with a unit (長さ・
   ひろさ・かさ — the 1年生「測定」, of which おおきさ くらべ covers only looking and
   choosing), turning and fitting 色板 into a shape with no lines drawn in (the
   1年生「かたちづくり」, where the map's puzzle hands over pieces already the
   right way round), and sharing out the same number each (等分).

   Each one is a card at the end of its world on the map. It is deliberately not
   in Games.list: a game there counts toward the world's treasure, 全クリア, the
   second lap (156) and the textbook gate (131), and a child who had them would
   see them move. So no stars, stickers, facts, おすすめ or today's count — like
   からだで かぞえよう. Each has three だんかい of five questions; what is kept is
   how many times a だんかい was finished and the best number done alone on the
   first go (`labs` in the saved data), which the album and the parent page show.
   A berry at the end (within the daily limit), and a little friendship for each
   question when the companion came along.

   The shell here runs the five questions. The content lives in LabHakaru,
   LabIroita and LabWakeru: each question is an object with render(api), and calls
   api.ask / api.pick / api.done. Mistakes never show the answer first: the
   question's own hint is shown (a gap goes red, a line is drawn in, the dealing is
   done again), and only on the third miss is the right key pointed at — pressing
   it is the child's. */
const Labs = (() => {
  const N = 5;
  const list = () => [LabHakaru, LabIroita, LabWakeru];
  const byId = id => list().find(l => l.id === id) || null;

  let node, titleEl, pipsEl, menuEl, playEl, endEl, promptEl, stageEl, controlsEl, padEl, buddyEl;
  let lab = null, run = null, timers = [], instant = false;
  /* a question's own wait (an animation, a pour) carries the question it was
     started in: one left over from a question that was quit or passed must not
     reach into the next */
  let token = 0;

  function later(fn, ms){
    const mine = token;
    const go = () => { if (mine === token && UI.currentName() === 'lab') fn(); };
    if (instant){ go(); return; }
    const id = setTimeout(() => { timers = timers.filter(x => x !== id); go(); }, ms);
    timers.push(id);
  }
  function stop(){ timers.forEach(clearTimeout); timers = []; token++; }

  /* ---------------- record ---------------- */
  const runs = (id, s) => Store.lab(id + s);
  const best = (id, s) => Store.lab(id + s + 'c');
  /** a だんかい is open once the one before it has been finished once */
  const stepOpen = (id, s) => s === 0 || runs(id, s - 1) > 0;
  const alone = (id, s) => best(id, s) >= 4;

  /* ---------------- the map card ---------------- */
  function mapCard(worldId){
    const l = list().find(x => x.world === worldId);
    if (!l) return null;
    const done = [0, 1, 2].filter(s => runs(l.id, s) > 0).length;
    const st = el('div.lab-steps', { 'aria-hidden': 'true' });
    for (let s = 0; s < 3; s++) st.append(el('span.lab-dot' + (alone(l.id, s) ? '.alone' : runs(l.id, s) ? '.done' : '')));
    return el('button.labcard', { type: 'button', dataset: { lab: l.id },
      title: l.name + '　あたらしい あそび　' + done + '/3',
      onclick(){ Sound.sfx.tap(); open(l.id); } },
      el('span.lab-new', { text: 'あたらしい', 'aria-hidden': 'true' }),
      el('div.ico', { text: l.ico }),
      el('div.nm', { text: l.name }), st);
  }

  /* ---------------- screen ---------------- */
  function build(){
    if (node) return node;
    titleEl = el('h2');
    pipsEl = el('div.pips.ss-pips');
    menuEl = el('div.lab-menu');
    promptEl = el('div.lab-prompt', { role: 'status', 'aria-live': 'polite' });
    buddyEl = el('span.lab-buddy');
    stageEl = el('div.lab-stage');
    controlsEl = el('div.lab-controls');
    padEl = el('div.tc-pad.lab-pad');
    playEl = el('div.lab-play', { hidden: true },
      el('div.lab-head', null, promptEl, buddyEl), stageEl, controlsEl, padEl);
    endEl = el('div.ss-end.lab-end', { hidden: true });
    node = el('div#lab', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
          onclick(){ Sound.sfx.tap(); back(); } }, '←'),
        titleEl, pipsEl,
        speakBtn(() => run && run.say ? run.say : lab ? lab.say : '')),
      menuEl, playEl, endEl);
    return UI.register('lab', node);
  }
  /** from a question: to the だんかい list; from the list: home */
  function back(){
    if (run && run.phase !== 'end'){ stop(); run = null; renderMenu(); return; }
    leave();
  }
  function leave(){ stop(); run = null; Home.render(); UI.show('home', { replace: true }); }

  function open(id){
    const l = byId(id);
    if (!l) return;
    build(); stop(); run = null; lab = l;
    renderMenu();
    UI.show('lab');
    Sound.say(l.say, { delay: 160 });
  }
  function renderMenu(){
    clear(menuEl); clear(pipsEl);
    titleEl.textContent = lab.ico + '　' + lab.name;
    menuEl.hidden = false; playEl.hidden = true; endEl.hidden = true;
    menuEl.append(el('p.lab-lead', { text: lab.lead }));
    const row = el('div.lab-stepcards');
    lab.steps.forEach((st, s) => {
      const open = stepOpen(lab.id, s), n = runs(lab.id, s);
      row.append(el('button.lab-stepcard' + (open ? '' : '.shut') + (alone(lab.id, s) ? '.alone' : ''), {
        type: 'button', dataset: { step: String(s) }, 'aria-disabled': open ? null : 'true',
        onclick(){
          Sound.sfx.tap();
          if (!open){ Sound.say('前の段階を、一回やると、開くよ。', { delay: 40 }); return; }
          start(s);
        } },
        el('span.lab-stepno', { text: 'だんかい ' + (s + 1) }),
        el('span.lab-stepicon', { text: st.ico, 'aria-hidden': 'true' }),
        el('b', { text: st.t }),
        el('small', { text: st.d }),
        el('span.lab-stepstate', { text: !open ? '🔒 まえの だんかいを 1かい やると ひらくよ'
          : alone(lab.id, s) ? '✨ じぶんで できた' : n ? '✔ ' + n + 'かい やった' : 'まだ' })));
    });
    menuEl.append(row, el('p.tc-adult', { text: lab.adult }));
  }

  /* ---------------- five questions ---------------- */
  function start(s){
    stop();
    const st = lab.steps[s];
    run = { step: s, qs: st.make(), i: 0, q: null, misses: 0, helped: false, clean: 0,
            phase: 'play', say: '', bond: Store.buddy() || '' };
    titleEl.textContent = lab.ico + '　' + lab.name;
    menuEl.hidden = true; endEl.hidden = true; playEl.hidden = false;
    clear(pipsEl);
    for (let i = 0; i < N; i++) pipsEl.append(el('div.pip'));
    clear(buddyEl);
    const b = Buddy.node('lab-buddy-img');
    if (b) buddyEl.append(b);
    UI.show('lab');
    ask();
  }
  function ask(){
    stop();
    run.q = run.qs[run.i];
    run.misses = 0; run.helped = false; run.phase = 'play';
    $$('.pip', pipsEl).forEach((p, i) => { p.classList.toggle('now', i === run.i); p.classList.toggle('done', i < run.i); });
    clear(stageEl); clear(controlsEl); clear(padEl);
    stageEl.className = 'lab-stage lab-' + lab.id;
    run.q.render(api);
  }

  /* what a question gets to work with */
  const api = {
    get stage(){ return stageEl; },
    get controls(){ return controlsEl; },
    get misses(){ return run ? run.misses : 0; },
    get instant(){ return instant; },
    later,
    /** what the question asks: the text on screen and what is said */
    prompt(text, say){
      promptEl.textContent = text;
      if (run) run.say = say || text;
      if (say !== null) Sound.say(say || text, { delay: 120 });
    },
    say(text, delay){ Sound.say(text, { delay: delay == null ? 60 : delay }); },
    /** a mistake that is not a key or a choice (a gap left, a share uneven) */
    miss(){
      if (!run) return 0;
      run.misses++;
      Sound.sfx.wrong();
      return run.misses;
    },
    /** a hint or a demonstration was used: the question is not "alone" */
    helped(){ if (run) run.helped = true; },
    /** the 0〜max keys; `ans` right finishes (or runs `then`); a miss runs `hint(n)` */
    ask(ans, opts){
      const o = opts || {};
      clear(padEl);
      const max = o.max == null ? 10 : o.max, min = o.min || 0;
      for (let v = min; v <= max; v++) padEl.append(el('button.btn.tc-key.lab-key', { type: 'button',
        dataset: { v: String(v) }, text: String(v),
        onclick(e){ answer(v === ans, e.currentTarget, o, () => pointKey(ans)); } }));
      if (o.label) padEl.prepend(el('div.tc-padlabel', { text: o.label }));
    },
    /** pictures or words to choose from: [{label, node, say}], `right` the index */
    pick(choices, right, opts){
      const o = opts || {};
      clear(padEl);
      const row = el('div.lab-choices');
      choices.forEach((c, i) => row.append(el('button.btn.lab-choice' + (c.node ? '.pic' : ''), {
        type: 'button', dataset: { i: String(i) }, 'aria-label': c.aria || c.label || null,
        onclick(e){ answer(i === right, e.currentTarget, o, () => pointChoice(right)); } },
        c.node || null, c.label ? el('span', { text: c.label }) : null)));
      padEl.append(row);
    },
    /** the question is over, right: ◯, a little friendship, and on to the next */
    done(sayText){
      if (!run || run.phase !== 'play') return;
      run.phase = 'right';
      if (!run.misses && !run.helped) run.clean++;
      Sound.sfx.correct();
      UI.bigMark('◯');
      $$('.lab-key, .lab-choice', padEl).forEach(b => { b.disabled = true; });
      if (run.bond){ const after = Buddy.addBond(run.bond, 1); if (after.grew) Buddy.floatHeart($('img', buddyEl)); }
      const img = $('img', buddyEl);
      if (img) Buddy.hop(img);
      if (sayText) Sound.say(sayText, { delay: 60 });
      later(() => { run.i++; if (run.i < N) ask(); else finish(); }, sayText ? 2200 : 1500);
    }
  };
  function answer(ok, btn, o, point){
    if (!run || run.phase !== 'play') return;
    if (ok){
      if (btn) btn.classList.add('correct');
      if (o.then){ Sound.sfx.correct(); $$('.lab-key, .lab-choice', padEl).forEach(b => { b.disabled = true; }); later(o.then, 700); }
      else api.done(o.right);
      return;
    }
    const n = api.miss();
    if (btn){ btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong'); }
    if (o.hint) o.hint(n);
    if (n >= 3){ run.helped = true; point(); }
  }
  function pointKey(v){
    const b = $$('.lab-key', padEl).find(x => x.dataset.v === String(v));
    if (b){ b.classList.remove('ss-point'); void b.offsetWidth; b.classList.add('ss-point'); }
  }
  function pointChoice(i){
    const b = $$('.lab-choice', padEl)[i];
    if (b){ b.classList.remove('ss-point'); void b.offsetWidth; b.classList.add('ss-point'); }
  }

  function finish(){
    stop();
    const s = run.step, clean = run.clean;
    Store.labRun(lab.id, s, clean);
    const berry = Store.earnBerry();
    run.phase = 'end'; run.q = null;
    playEl.hidden = true; endEl.hidden = false;
    $$('.pip', pipsEl).forEach(p => { p.classList.remove('now'); p.classList.add('done'); });
    clear(endEl);
    const nextOpen = s < 2 && stepOpen(lab.id, s + 1);
    endEl.append(...[
      el('div.ss-end-deco', { text: lab.steps[s].ico }),
      el('div.ss-end-title', { text: lab.steps[s].t + '　5もん できたね！' }),
      el('div.ss-end-news', { text: clean >= 4 ? '✨ ' + clean + 'もん じぶんで できたよ' : 'さいごまで やりきったね' }),
      berry ? el('div.ss-end-news', { text: '🍓 きのみを 1こ もらったよ' }) : null,
      el('div.ss-end-actions', null,
        el('button.btn' + (nextOpen ? '' : '.btn-accent'), { type: 'button', onclick(){ Sound.sfx.tap(); start(s); } }, '🔄 もういちど'),
        nextOpen ? el('button.btn.btn-accent.lab-next', { type: 'button', onclick(){ Sound.sfx.tap(); start(s + 1); } }, '▶ だんかい ' + (s + 2)) : null,
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); run = null; renderMenu(); } }, '📋 だんかいを えらぶ'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); leave(); } }, '🏠 ホーム'))
    ].filter(Boolean));
    UI.confetti(40);
    Sound.sfx.finish();
    Sound.say(lab.steps[s].say + '、五問、できたね！' + (clean >= 4 ? '自分で、' + numKana(clean) + '問、できたよ。' : '')
      + (berry ? '木の実を、一つもらったよ。' : ''), { delay: 300 });
  }

  /* ---------------- the album and the parent page ---------------- */
  function albumCards(){
    const out = [];
    list().forEach(l => l.steps.forEach((st, s) => {
      if (!runs(l.id, s)) return;
      const text = alone(l.id, s) ? 'じぶんで できた（5もん中 ' + best(l.id, s) + 'もん）' : 'やってみた（' + runs(l.id, s) + 'かい）';
      out.push(el('button.album-card.lab-album', { type: 'button',
        onclick(){ Sound.sfx.tap(); Sound.say(l.name + '。' + st.say + '。' + (alone(l.id, s) ? '自分で、できたね。' : 'やってみたね。'), { delay: 80 }); } },
        el('span.album-icon', { text: l.ico, 'aria-hidden': 'true' }),
        el('div', null, el('b', { text: l.name + '　' + st.t }), el('span', { text: text }))));
    }));
    return out;
  }
  function parentSummary(){
    const lines = [];
    list().forEach(l => l.steps.forEach((st, s) => {
      if (runs(l.id, s)) lines.push(l.name + '「' + st.t + '」：' + runs(l.id, s) + '回／ヒントなしの最高 ' + best(l.id, s) + '問（5問中）');
    }));
    return el('section.section.lab-parent', null,
      el('h3', { text: 'あたらしい遊び（はかる・いろいた・わける）' }),
      el('p', { text: '地図の「くらべる うみ」「かたちの もり」「けいさんの やま」の最後にあるカードです。1年生の「長さ・広さ・かさ（いくつ分）」「色板の形づくり」と、2〜3年生のかけ算・わり算の土台になる「同じ数ずつ分ける」を扱います。星・シール・扉・今日の問題数には入りません。各段階5問、まちがえると答えではなく確かめ方（すきまが赤くなる、線が1本出る、配り直す）が出ます。' }),
      lines.length ? lines.map(t => el('p', { text: t })) : el('p', { text: 'まだ取り組んでいません。' }),
      el('p', { text: 'おうちでも、手のひらや同じコップで「いくつ分」を測る、おやつを同じ数ずつ配る、折り紙を三角に切って並べる、が同じ学びになります。' }));
  }

  return {
    mapCard, open, build, albumCards, parentSummary, stepOpen,
    get state(){
      return run ? { lab: lab.id, step: run.step, i: run.i, phase: run.phase, misses: run.misses, clean: run.clean,
        kind: run.q ? run.q.kind : null } : { lab: lab ? lab.id : null, phase: 'menu' };
    },
    _test: {
      instant(on){ instant = !!on; },
      start(id, s){ build(); lab = byId(id); start(s); },
      /** do the current question the right way, as a child would */
      solve(){ if (run && run.q && run.q.solve) run.q.solve(api); },
      key(v){ const b = $$('.lab-key', padEl).find(x => x.dataset.v === String(v)); if (b) b.click(); return !!b; },
      choose(i){ const b = $$('.lab-choice', padEl)[i]; if (b) b.click(); return !!b; },
      get q(){ return run && run.q; },
      stop
    }
  };
})();
