/* ===========================================================
   89 — あたらしい あそび: はかる・いろいた・わける・はこ・すすめ・トンネル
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

   Each だんかい has a Pokémon of its own, and a game's three are one evolution
   line, so going on to the next だんかい meets the one before grown up. Finishing a
   だんかい once brings its Pokémon out — the owner's choice (2026-12-11): it first
   waited in a ball until four of the five were done alone, and that is now only
   the ✨ じぶんで できた mark. The Pokémon are their own collection (`labSlots`),
   on the first lap's shelf in either lap like the games' record, and outside the
   156 that open the second lap, the chests and 全クリア. A だんかい finished before
   (under the ball rule, or before there were stickers) gives its Pokémon from the
   record.

   Three more came later: はこ・つつ・ボール (立体, the first 図形 unit of the 1年生),
   すすめ！ ポケモン (位置の ことば and arrows to walk a Pokémon), and ふしぎな
   トンネル (a box that changes a number: find its rule, and go back through it).
   A world can have two of these cards.

   The shell here runs the five questions. The content lives in LabHakaru,
   LabIroita and LabWakeru: each question is an object with render(api), and calls
   api.ask / api.pick / api.done. Mistakes never show the answer first: the
   question's own hint is shown (a gap goes red, a line is drawn in, the dealing is
   done again), and only on the third miss is the right key pointed at — pressing
   it is the child's. */
const Labs = (() => {
  const N = 5;
  const list = () => [LabHakaru, LabIroita, LabWakeru, LabHako, LabMichi, LabTonneru];
  const byId = id => list().find(l => l.id === id) || null;

  let node, titleEl, pipsEl, menuEl, playEl, endEl, promptEl, hintEl, stageEl, controlsEl, padEl, buddyEl;
  let lab = null, run = null, timers = [], instant = false;
  /* a question's own wait (an animation, a pour) carries the question it was
     started in: one left over from a question that was quit or passed must not
     reach into the next */
  let token = 0;

  function later(fn, ms){
    const mine = token;
    const go = () => { if (mine === token && UI.currentName() === 'lab') fn(); };
    if (instant){ go(); return; }
    const id = setTimeout(() => { timers = timers.filter(x => x !== id); whenShown(go); }, ms);
    timers.push(id);
  }
  function stop(){ timers.forEach(clearTimeout); timers = []; token++; }

  /* ---------------- record ---------------- */
  const runs = (id, s) => Store.lab(id + s);
  const best = (id, s) => Store.lab(id + s + 'c');
  /** a だんかい is open once the one before it has been finished once */
  const stepOpen = (id, s) => s === 0 || runs(id, s - 1) > 0;
  const alone = (id, s) => best(id, s) >= 4;

  /* ---------------- the Pokémon ---------------- */
  const stickerKey = (id, s) => 'lab:' + id + ':' + s;
  /** 'out' (on the shelf) or 'none' (not met yet) */
  function stickerState(id, s){
    return Store.hasLabSticker(stickerKey(id, s)) || runs(id, s) > 0 ? 'out' : 'none';
  }
  /** every だんかい already finished has its Pokémon out (records from before the stickers, or from the ball rule) */
  function syncStickers(){
    list().forEach(l => [0, 1, 2].forEach(s => { if (runs(l.id, s) > 0) Store.addLabSticker(stickerKey(l.id, s)); }));
  }
  /** for the sticker book: which game and だんかい a lab sticker belongs to */
  function stickerInfo(key){
    const m = /^lab:([a-z]+):([0-2])$/.exec(String(key));
    const l = m && byId(m[1]);
    if (!l) return null;
    const s = Number(m[2]);
    return { lab: l, step: s, name: l.name, stepName: l.steps[s].t, state: stickerState(l.id, s),
      open: () => { open(l.id); } };
  }
  /** the picture on a だんかい card: the Pokémon, or its shadow */
  function stepMon(id, s){
    const st = stickerState(id, s), key = stickerKey(id, s);
    const art = PokemonStickers.artwork(key, { silhouette: st !== 'out', name: false, rarity: false });
    return el('span.lab-mon.' + st, { 'aria-hidden': 'true' }, art);
  }

  /* ---------------- the map card ---------------- */
  /** the new games of one world, as cards for the end of its row */
  function mapCards(worldId){
    syncStickers();
    return list().filter(x => x.world === worldId).map(card);
  }
  function mapCard(worldId){ return mapCards(worldId)[0] || null; }
  function card(l){
    const done = [0, 1, 2].filter(s => runs(l.id, s) > 0).length;
    const st = el('div.lab-steps', { 'aria-hidden': 'true' });
    for (let s = 0; s < 3; s++) st.append(el('span.lab-dot' + (alone(l.id, s) ? '.alone' : runs(l.id, s) ? '.done' : '')));
    return el('button.labcard', { type: 'button', dataset: { lab: l.id },
      title: l.name + '　あたらしい あそび　' + done + '/3',
      onclick(){ Sound.sfx.tap(); open(l.id); } },
      el('span.lab-new', { text: 'あたらしい', 'aria-hidden': 'true' }),
      el('div.ico', { text: l.ico }),
      el('div.nm', { text: l.name.replace(/・/g, '・\u200b') }), st);
  }

  /* ---------------- screen ---------------- */
  function build(){
    if (node) return node;
    titleEl = el('h2');
    pipsEl = el('div.pips.ss-pips');
    menuEl = el('div.lab-menu');
    promptEl = el('div.lab-prompt', { role: 'status', 'aria-live': 'polite' });
    hintEl = el('div.feedback.hint.lab-hint', { hidden: true });
    buddyEl = el('span.lab-buddy');
    stageEl = el('div.lab-stage');
    controlsEl = el('div.lab-controls');
    padEl = el('div.tc-pad.lab-pad');
    playEl = el('div.lab-play', { hidden: true },
      el('div.lab-head', null, promptEl,
        // beside the question, where the lessons have it (the one in the top bar stays)
        speakBtn(() => run && run.say ? run.say + (run.phase === 'play' && run.hint ? run.hint : '') : ''), buddyEl),
      hintEl, stageEl, controlsEl, padEl);
    endEl = el('div.ss-end.lab-end', { hidden: true });
    /* ← used to leave a question in one press, the answers so far gone with it */
    const backBtn = el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
      onclick(e){ Sound.sfx.tap(); if (backGuard.press(e, !!run && run.phase !== 'end')) back(); } }, '←');
    let hintWas = null;
    backGuard = UI.backAsk(backBtn, on => {
      if (on){ hintWas = hintText; showHint('おわりに する？ もういちど おしてね'); }
      else if (hintText === 'おわりに する？ もういちど おしてね') showHint(hintWas);
    });
    node = el('div#lab', null,
      el('div.topbar', null,
        backBtn,
        titleEl, pipsEl,
        speakBtn(() => run && run.say ? run.say + (run.phase === 'play' && run.hint ? run.hint : '') : lab ? lab.say : '')),
      menuEl, playEl, endEl);
    return UI.register('lab', node);
  }
  /** from a question: to the だんかい list; from the list: home */
  function back(){
    if (run && run.phase !== 'end'){ stop(); Sound.hush(); run = null; renderMenu(); return; }
    leave();
  }
  function leave(){ stop(); run = null; Home.render(); UI.show('home', { replace: true }); }

  function open(id){
    const l = byId(id);
    if (!l) return;
    build(); stop(); run = null; lab = l;
    syncStickers();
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
        stepMon(lab.id, s),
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
    run = { step: s, qs: st.make(), i: 0, q: null, misses: 0, part: 0, helped: false, clean: 0,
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
    run.misses = 0; run.part = 0; run.helped = false; run.phase = 'play'; run.hint = '';
    $$('.pip', pipsEl).forEach((p, i) => { p.classList.toggle('now', i === run.i); p.classList.toggle('done', i < run.i); });
    clear(stageEl); clear(controlsEl); clear(padEl);
    showHint(null);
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
      // a new question (or the next part of one): the last one's hint is done with
      if (run){ run.say = say || text; run.hint = ''; }
      showHint(null);
      if (say !== null) Sound.say(say || text, { delay: 120 });
    },
    say(text, delay){ Sound.say(text, { delay: delay == null ? 60 : delay }); },
    /** a hint: said, and also on the 💡 strip in short かな, and heard again with 🔊.
        It used to be said only: the strip showed「よく みて」whatever the hint was,
        and 🔊 read the question alone, so a hint missed was a hint gone. */
    hint(text, say, delay){
      showHint(text);
      if (run) run.hint = say || text;
      Sound.say(say || text, { delay: delay == null ? 60 : delay });
    },
    /** why nothing happened (「さきに つみきを えらんでね」): said, and written on the strip
        for as long as it holds. Not a mistake and not a hint: 🔊 does not repeat it, and
        note(null) puts back whatever the strip said before. */
    note(text, say){
      if (text == null){ if (noted){ const was = noted.was; noted = null; showHint(was); } return; }
      const was = noted ? noted.was : hintText;
      showHint(text); noted = { was };
      Sound.say(say || text, { delay: 60 });
    },
    /** a mistake that is not a key or a choice (a gap left, a share uneven).
        → how many in this part of the question. A question of two or three parts (share
        out, then count) starts its hints again with each: mistakes in the sharing used to
        carry over, and the counting began past its own hint, or with the answer lit up. */
    miss(){
      if (!run) return 0;
      api.note(null);
      run.misses++; run.part++;
      Sound.sfx.wrong();
      /* The lessons answer a mistake with the 💡 strip; here it was a line of grey
         under the board, or nothing on screen at all. The question's own hint is
         still what the board shows and the voice says. */
      // …and a hint already given stays: the plain line used to take its place at the second mistake
      if (run.part === 1 || !hintText) showHint('よく みて、もういちど やってみよう');
      return run.part;
    },
    /** a hint or a demonstration was used: the question is not "alone" */
    helped(){ if (run) run.helped = true; },
    /** is the question still waiting for its answer? */
    get playing(){ return !!run && run.phase === 'play'; },
    /** the 0〜max keys; `ans` right finishes (or runs `then`); a miss runs `hint(n)` */
    ask(ans, opts){
      const o = opts || {};
      if (run) run.part = 0;
      clear(padEl);
      const max = o.max == null ? 10 : o.max, min = o.min || 0;
      for (let v = min; v <= max; v++) padEl.append(el('button.btn.tc-key.lab-key', { type: 'button',
        dataset: { v: String(v) }, text: String(v),
        onclick(e){ answer(v === ans, e.currentTarget, o, () => pointKey(ans), v); } }));
      if (o.label) padEl.prepend(el('div.tc-padlabel', { text: o.label }));
    },
    /** pictures or words to choose from: [{label, node, say}], `right` the index.
        `say`: a choice in words only gets a 🔊 beside it that reads it */
    pick(choices, right, opts){
      const o = opts || {};
      if (run) run.part = 0;
      clear(padEl);
      const row = el('div.lab-choices');
      choices.forEach((c, i) => { const b = el('button.btn.lab-choice' + (c.node ? '.pic' : ''), {
        type: 'button', dataset: { i: String(i) }, 'aria-label': c.aria || c.label || null,
        onclick(e){ answer(i === right, e.currentTarget, o, () => pointChoice(right), i); } },
        c.node || null, c.label ? el('span', { text: c.label }) : null);
        row.append(c.say ? el('div.lab-hear', null, b, el('button.choice-hear', { type: 'button', 'aria-label': 'この こたえを きく',
          onclick(){ Sound.sfx.tap(); Sound.say(c.say, { delay: 0 }); } }, '🔊')) : b); });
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
      /* the line says what the question was for; the next one waits for its end */
      const mine = token, next = () => { if (mine !== token || !run) return; run.i++; if (run.i < N) ask(); else finish(); };
      later(() => { if (instant || !sayText) next(); else Sound.afterSpeech(() => whenShown(next)); }, sayText ? 2200 : 1500);
    }
  };
  /** `v` is the key or choice pressed: a hint can try the child's own wrong answer */
  function answer(ok, btn, o, point, v){
    if (!run || run.phase !== 'play') return;
    if (ok){
      if (btn) btn.classList.add('correct');
      if (o.then){ Sound.sfx.correct(); $$('.lab-key, .lab-choice', padEl).forEach(b => { b.disabled = true; }); later(o.then, 700); }
      else api.done(o.right);
      return;
    }
    const n = api.miss();
    if (btn){
      btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
      // a shake, then plain again: a pink key left behind narrowed the choice without thinking
      later(() => btn.classList.remove('wrong'), 460);
    }
    if (o.hint) o.hint(n, v);
    if (n >= 3){ run.helped = true; point(); showHint('ひかった ボタンを よく みてね'); }
  }
  let hintText = null, noted = null, backGuard = null;
  function showHint(text){
    hintText = text || null; noted = null;
    if (!hintEl) return;
    clear(hintEl);
    hintEl.hidden = !text;
    if (text) hintEl.append(el('span.fbline', null, el('span.mk', { text: '💡', 'aria-hidden': 'true' }), el('span.fbtx', { text })));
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
    Store.earnSugoroku();
    /* the だんかい's Pokémon comes out the first time it is finished */
    const key = stickerKey(lab.id, s), mon = PokemonStickers.reward(key);
    const came = Store.addLabSticker(key);
    run.phase = 'end'; run.q = null;
    playEl.hidden = true; endEl.hidden = false;
    $$('.pip', pipsEl).forEach(p => { p.classList.remove('now'); p.classList.add('done'); });
    clear(endEl);
    const nextOpen = s < 2 && stepOpen(lab.id, s + 1);
    endEl.append(...[
      el('div.ss-end-deco', { text: lab.steps[s].ico }),
      el('div.ss-end-title', { text: lab.steps[s].t + '　5もん できたね！' }),
      el('div.ss-end-news', { text: clean >= 4 ? '✨ ' + clean + 'もん じぶんで できたよ' : 'さいごまで やりきったね' }),
      came ? el('div.lab-reward.came', null, PokemonStickers.artwork(key, { rarity: false }),
          el('b', { text: mon.name + 'が なかまに なった！' }))
        : null,
      berry ? el('div.ss-end-news', { text: '🍓 きのみを 1こ もらったよ' }) : null,
      el('div.ss-end-actions', null,
        el('button.btn' + (nextOpen ? '' : '.btn-accent'), { type: 'button', onclick(){ Sound.sfx.tap(); start(s); } }, '🔄 もういちど'),
        nextOpen ? el('button.btn.btn-accent.lab-next', { type: 'button', onclick(){ Sound.sfx.tap(); start(s + 1); } }, '▶ だんかい ' + (s + 2)) : null,
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); run = null; renderMenu(); } }, '📋 だんかいを えらぶ'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); leave(); } }, '🏠 ホーム'))
    ].filter(Boolean));
    UI.confetti(came ? 80 : 40);
    Sound.sfx.finish();
    if (came) setTimeout(() => Sound.sfx.star(2), instant ? 0 : 900);
    Sound.say(lab.steps[s].say + '、五問、できたね！' + (clean >= 4 ? '自分で、' + numKana(clean) + 'もん、できたよ。' : '')
      + (came ? mon.name + 'が、仲間になったよ！' : '')
      + (berry ? '木の実を、一つもらったよ。' : ''), { delay: 300 });
  }

  /* ---------------- the sticker book ---------------- */
  /** the new games' Pokémon, three to a game; each one says where it is met */
  function collection(){
    syncStickers();
    let got = 0;
    const games = list().map(l => {
      const row = el('div.lab-collection-row', null, el('span.lab-collection-game', null,
        el('span', { text: l.ico, 'aria-hidden': 'true' }), el('b', { text: l.name })));
      [0, 1, 2].forEach(s => {
        const key = stickerKey(l.id, s), st = stickerState(l.id, s), r = PokemonStickers.reward(key);
        if (st === 'out') got++;
        row.append(el('button.lab-collectible.' + st, { type: 'button', dataset: { stickerKey: key },
          'aria-label': (st === 'out' ? r.name : 'まだ あっていない ポケモン') + '　だんかい' + (s + 1),
          onclick(){ Sound.sfx.tap(); Book.showDetail(key); } },
          el('span.lab-art', null, PokemonStickers.artwork(key, { silhouette: st !== 'out', rarity: false })),
          el('small', { text: 'だんかい ' + (s + 1) })));
      });
      return row;
    });
    return el('section.lab-collection', { 'aria-label': 'あたらしい あそびの ポケモン' },
      el('h3', { text: '🔬 あたらしい あそびの ポケモン　' + got + '／' + (list().length * 3) }),
      el('p', { text: 'だんかいを さいごまで やると なかまに なるよ。だんかいが すすむと しんかするよ。' }),
      games);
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
      el('h3', { text: 'あたらしい遊び（はかる・いろいた・わける・はこ・すすめ・トンネル）' }),
      lines.length ? lines.map(t => el('p', { text: t })) : el('p', { text: 'まだ取り組んでいません。' }),
      /* the long explanation folds away: it pushed「入学まで」down the page */
      el('details.lab-parent-more', null,
        el('summary', { text: 'くわしく（あつかう内容・ポケモンの決まり・おうちでできること）' }),
        el('p', { text: '地図の「くらべる うみ」「かたちの もり」「けいさんの やま」の最後にあるカードです。1年生の「長さ・広さ・かさ（いくつ分）」「色板の形づくり」「ものの形（はこ・つつ・ボール）」「方向や位置の言葉」と、2〜3年生のかけ算・わり算の土台になる「同じ数ずつ分ける」、たし算・ひき算を「数を変える きまり」として見てたどり直す「ふしぎな トンネル」を扱います。星・扉・今日の問題数には入りません。各段階5問、まちがえると答えではなく確かめ方（すきまが赤くなる、線が1本出る、配り直す、転がしてみる、歩かせてみる、入れてみる）が出ます。' }),
        el('p', { text: '各段階にポケモンが1匹います（1つの遊びの3匹は1つの進化の系統）。段階を1回最後まで終えると、ヒントを使っていても仲間になります（5問中4問をヒントなしで初回正解すると「じぶんで できた」の印が付きます）。このシールは2周目のひらき方・宝箱・全クリアには数えません。' }),
        el('p', { text: 'おうちでも、手のひらや同じコップで「いくつ分」を測る、おやつを同じ数ずつ配る、折り紙を三角に切って並べる、が同じ学びになります。' })));
  }

  return {
    mapCard, mapCards, open, build, albumCards, parentSummary, stepOpen, collection,
    stickerKey, stickerState, stickerInfo, syncStickers, list,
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
