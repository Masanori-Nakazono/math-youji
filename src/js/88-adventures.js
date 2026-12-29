/* ===========================================================
   88 — ちいさな ぼうけん: four supported questions
   =========================================================== */
'use strict';

const Adventures = (() => {
  let node, targetEl, goBtn, active = null;

  function fromOrigin(origin, want){
    if (!origin) return null;
    const at = origin.lastIndexOf(':');
    const game = Games.byId[origin.slice(0, at)], levelIndex = Number(origin.slice(at + 1));
    if (!game || !game.levels[levelIndex] || !levelOpen(game, levelIndex)) return null;
    return { game, levelIndex, level: game.levels[levelIndex], want: want || null };
  }

  function target(){
    const weak = Store.weakFacts(1)[0];
    const aimed = weak && fromOrigin(weak.at, weak.key);
    if (aimed) return aimed;
    const rec = Diagnostic.current();
    const game = rec && Games.byId[rec.gameId];
    if (game && game.levels[rec.levelIndex] && levelOpen(game, rec.levelIndex)){
      return { game, levelIndex: rec.levelIndex, level: game.levels[rec.levelIndex], want: null };
    }
    for (const g of Games.list){
      for (let i = 0; i < g.levels.length; i++) if (levelOpen(g, i)) return { game: g, levelIndex: i, level: g.levels[i], want: null };
    }
    return null;
  }

  function homeCard(){
    const t = target();
    if (!t) return null;
    return el('button.home-quest.adventure-card', { type: 'button',
      onclick(){ Sound.sfx.tap(); open(t); } },
      el('span.icon', { text: '🧭', 'aria-hidden': 'true' }),
      el('span.copy', null, el('b', { text: 'ちいさな ぼうけん' }),
        el('small', { text: t.game.name + '　4もんだけ' })),
      el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
  }

  function build(){
    if (node) return node;
    targetEl = el('div.adventure-target');
    goBtn = el('button.btn.btn-accent', { type: 'button', text: 'ぼうけんを はじめる ▶' });
    node = el('div#adventure', null,
      el('div.topbar', null,
        backHomeBtn(),
        el('h2', { text: 'ちいさな ぼうけん' })),
      el('div.reward-sheet', null, mascotSVG('happy', 'talk'),
        el('div.adventure-badge', { text: '🧭' }), targetEl,
        el('div.adventure-rules', null,
          el('span', { text: '4もんだけ' }), el('span', { text: '👀 ヒントを つかって いいよ' }),
          el('span', { text: 'おわると ぼうけんシール' })), goBtn));
    return UI.register('adventure', node);
  }

  function open(t){
    if (!t) return;
    build(); active = t;
    targetEl.textContent = t.game.ico + '　' + t.game.name + '　《' + t.level.t + '》';
    goBtn.onclick = () => { Sound.sfx.tap(); Session.startAdventure(t); };
    UI.show('adventure');
    Sound.say('ちいさな冒険だよ。' + t.game.name + 'を、4問だけやってみよう。ヒントを使っても大丈夫。', { delay: 180 });
  }
  return { target, homeCard, build, open, get active(){ return active; } };
})();
