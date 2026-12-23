/* ===========================================================
   89 — おうちのひとに おしえて (explaining to a grown-up who listens)
   =========================================================== */
'use strict';

/* A child who went wrong on a question and then got there has just learned
   something. Here they show it to someone: the same kind of question comes back
   with its tool already on the board, and the child shows a grown-up how — counting
   with a finger, filling the frame — while the grown-up only listens. Then the
   grown-up gives one of three はなまる, held for two seconds so it is theirs, each
   saying what the child did. The album keeps it, and かずぴょん mentions it the next
   morning.

   Four-and-five-year-olds who explained the right answer to their mothers carried
   it to new problems furthest — further than explaining to themselves or repeating
   it — and the mothers had only listened (Rittle-Johnson, Saylor & Swygert, 2008).
   Young children look up for a grown-up's face when something works out (Stipek
   et al., 1992). Elsewhere in the app the grown-up is someone to play against
   (すごろく) or someone who answers (もんだいを だそう); this is the one place they
   hear how the child did it.

   Offered on the result screen at most once a day, only after a sitting with a
   question the child missed and then answered. Nothing graded is written: not
   stars, stickers, facts, or today's count. Without a grown-up there, 「あとで」
   closes it, and nothing is carried to another day. */
const Explain = (() => {
  const HOLD_MS = 2000;
  const MARKS = [
    { t: 'かぞえかたを みせて くれた', say: '数え方を、見せてくれた' },
    { t: 'まとまりを つかって いた', say: 'まとまりを、使っていた' },
    { t: 'さいごまで せつめい できた', say: '最後まで、説明できた' }
  ];
  let declined = -1;            // the day「あとで」was pressed: not offered again that day
  let fact = null;

  const today = () => Store.dayNumber();
  const doneToday = () => Store.hanamaru().some(h => h.d === today());
  /** the question to explain: one this sitting missed and then answered, that can be asked again */
  function pickFact(r){
    if (!r || !['level', 'daily', 'focus', 'adventure'].includes(r.mode)) return null;
    for (const x of r.shaky || []){
      if (x.taught) continue;                  // shown the answer: not one the child worked out
      const from = Store.factOrigin(x.key);
      const m = from && /^([^:]+):(\d+)$/.exec(from);
      const g = m && Games.byId[m[1]], li = m ? Number(m[2]) : -1;
      if (g && g.levels[li]) return { key: x.key, label: x.label || g.name, game: g, levelIndex: li };
    }
    return null;
  }
  /** for the result screen: the invitation, or null */
  function offer(r){
    if (doneToday() || declined === today()) return null;
    const f = pickFact(r);
    if (!f) return null;
    return el('button.explain-offer', { type: 'button', dataset: { fact: f.key },
      onclick(){ Sound.sfx.tap(); start(f); } },
      el('span.explain-flower', { text: '🌸', 'aria-hidden': 'true' }),
      el('span.explain-copy', null, el('b', { text: 'おうちのひとに おしえて あげよう' }),
        el('small', { text: 'さっき わかった もんだい：' + f.label })),
      el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
  }

  function start(f){
    fact = f;
    Session.startOne({ game: f.game, level: f.game.levels[f.levelIndex], levelIndex: f.levelIndex, want: f.key }, {
      title: 'おうちのひとに おしえて',
      tool: true,
      onShow(playNode){
        const prompt = $('.prompt', playNode);
        const note = el('div.one-note.explain-note', null,
          el('div.explain-child', null, el('span', { text: '🌸', 'aria-hidden': 'true' }),
            el('span', { text: 'どうやって わかったか、ゆびで みせながら おしえてね' })),
          el('div.explain-adult', { text: 'おうちのかたへ：ききやく です。おしえたり なおしたり しないで、「どうして そう おもったの？」と きいて ください。' }));
        if (prompt) prompt.after(note);
      },
      line: 'どうやって分かったか、指で見せながら、おうちの人に教えてね。',
      onDone(){ stamp(); },
      onQuit(){ Home.render(); UI.show('home', { replace: true }); }
    });
  }

  /* ---------------- the はなまる ---------------- */
  let node, bodyEl, lastSay = '', holdTimer = null;
  function build(){
    if (node) return node;
    bodyEl = el('div.explain-body');
    node = el('div#explain', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
          onclick(){ Sound.sfx.tap(); stopHold(); Home.render(); UI.show('home', { replace: true }); } }, '←'),
        el('h2', { text: 'はなまる' }), speakBtn(() => lastSay)),
      bodyEl);
    return UI.register('explain', node);
  }
  function stopHold(){ clearTimeout(holdTimer); holdTimer = null; $$('.holding', bodyEl || document.createElement('div')).forEach(b => b.classList.remove('holding')); }
  function stamp(){
    build(); clear(bodyEl); stopHold();
    lastSay = '教えてくれて、ありがとう！おうちの人、はなまるを、2秒長押ししてね。';
    const picks = el('div.explain-picks');
    MARKS.forEach((m, k) => {
      let held = false;
      const b = el('button.btn.holdbtn.explain-pick', { type: 'button', dataset: { k: String(k) },
        style: { '--hold': HOLD_MS + 'ms' } },
        el('span.explain-flower', { text: '🌸', 'aria-hidden': 'true' }), el('span', { text: m.t }));
      b.onpointerdown = e => {
        e.preventDefault();
        stopHold();
        b.classList.add('holding');
        holdTimer = setTimeout(() => { stopHold(); held = true; give(k); }, HOLD_MS);
      };
      b.onpointerup = b.onpointerleave = b.onpointercancel = stopHold;
      b.onclick = () => {
        if (held){ held = false; return; }
        Sound.say('おうちの人が、2秒長押ししてね。', { delay: 60 });
      };
      picks.append(b);
    });
    bodyEl.append(
      mascotSVG('cheer', 'cheer'),
      el('div.explain-title', { text: 'おしえて くれて ありがとう！' }),
      el('div.explain-adult', { text: 'おうちのかたへ：きいて みて いちばん ちかい はなまるを 2びょう ながおし して ください' }),
      picks,
      el('button.btn.explain-later', { type: 'button', onclick(){ Sound.sfx.tap(); later(); } }, 'あとで'));
    UI.show('explain', { replace: true });
    Sound.say(lastSay, { delay: 300 });
  }
  function later(){
    stopHold();
    declined = today();
    Home.render(); UI.show('home', { replace: true });
  }
  function give(k){
    const h = Store.addHanamaru(k, fact ? fact.label : '');
    if (!h) return;
    clear(bodyEl);
    const m = MARKS[k];
    lastSay = 'はなまる！' + m.say + '。';
    bodyEl.append(
      el('div.explain-stamp', { text: '💮', 'aria-hidden': 'true' }),
      el('div.explain-title', { text: 'はなまる！ ' + m.t }),
      fact ? el('div.explain-what', { text: fact.label }) : null,
      el('div.ss-end-actions', null,
        el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); ProgressAlbum.open(); } }, '📒 アルバムを みる'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); Home.render(); UI.show('home', { replace: true }); } }, '🏠 ホーム')));
    Sound.sfx.finish(); UI.confetti(50);
    Sound.say(lastSay, { delay: 200 });
  }

  /* ---------------- elsewhere ---------------- */
  /** the album's cards, newest first */
  function albumCards(){
    return Store.hanamaru().slice().reverse().map(h => {
      const m = MARKS[h.k], d = Store.dateOfDay(h.d);
      return el('button.album-card.hanamaru-card', { type: 'button',
        onclick(){ Sound.sfx.tap(); Sound.say('おうちの人からの、はなまる。' + m.say + '。', { delay: 80 }); } },
        el('span.album-icon', { text: '💮', 'aria-hidden': 'true' }),
        el('div', null, el('b', { text: 'おうちのひとから はなまる　' + (d.getMonth() + 1) + '/' + d.getDate() }),
          el('span', { text: m.t + (h.t ? '（' + h.t + '）' : '') })));
    });
  }
  /** yesterday's はなまる, for かずぴょん to bring up the next day */
  let seen = '';                 // the newest はなまる the album has shown: its news is out
  const idOf = h => h.d + ':' + h.k + ':' + h.t;
  function yesterday(){
    const hs = Store.hanamaru().filter(h => h.d === today() - 1);
    const h = hs.length ? hs[hs.length - 1] : null;
    return h && idOf(h) !== seen ? h : null;
  }
  const markOf = k => MARKS[k];

  const noteSeen = () => { const hs = Store.hanamaru(); if (hs.length) seen = idOf(hs[hs.length - 1]); };

  return { offer, start, stamp, albumCards, yesterday, noteSeen, markOf, pickFact, build,
    _test: { give, later, get fact(){ return fact; } } };
})();
