/* ===========================================================
   88 — はじめてコース: a new level, seen first
   =========================================================== */
'use strict';

const FirstSteps = (() => {
  let node, detail, choices, result, active = null, finishSpeech = '';
  function target(){
    const rec = Diagnostic.current();
    const g = rec && Games.byId[rec.gameId];
    if (g && g.intro !== false && g.levels[rec.levelIndex]
        && levelOpen(g, rec.levelIndex) && !Store.introduced(g.id, rec.levelIndex))
      return { game: g, levelIndex: rec.levelIndex };
    for (const game of Games.list){
      if (game.intro === false) continue;
      for (let i = 0; i < game.levels.length; i++)
        if (levelOpen(game, i) && !Store.introduced(game.id, i)) return { game, levelIndex: i };
    }
    return null;
  }
  function homeCard(){
    const t = target();
    if (!t) return null;
    return el('button.home-quest.adventure-card.first-card', { type: 'button',
      onclick(){ Sound.sfx.tap(); open(t.game, t.levelIndex); } },
      el('span.icon', { text: '👀', 'aria-hidden': 'true' }),
      el('span.copy', null, el('b', { text: 'まず みてみる' }),
        el('small', { text: t.game.name + '　ひとつから' })),
      el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
  }
  const button = (icon, label, fn, accent) => el('button.btn' + (accent ? '.btn-accent' : ''),
    { type: 'button', onclick(){ Sound.sfx.tap(); fn(); } },
    el('span.bi', { text: icon, 'aria-hidden': 'true' }), el('span.bl', { text: label }));
  function build(){
    if (node) return node;
    detail = el('div.first-detail'); choices = el('div.first-actions');
    node = el('div#first-steps', null,
      el('div.topbar', null,
        backHomeBtn(),
        el('h2', { text: 'はじめてコース' }), speakBtn(() => 'まず、見るだけでもいいよ。ひとつやったら、そこで終われるよ。')),
      el('div.reward-sheet', null, mascotSVG('happy', 'talk'), detail, choices));
    UI.register('first-steps', node);
    result = el('div#first-finish', null,
      speakBtn(() => finishSpeech),
      el('div.reward-sheet', null, mascotSVG('happy', 'talk'),
        el('h2', { text: 'きょうは ここまででも いいよ' }),
        el('div.first-detail'), el('div.first-actions')));
    UI.register('first-finish', result);
    return node;
  }
  function open(game, levelIndex, opts){
    if (!game || !game.levels[levelIndex] || !levelOpen(game, levelIndex)) return;
    build(); active = { game, levelIndex, opts: opts || null };
    detail.textContent = game.ico + '　' + game.name + '　《' + game.levels[levelIndex].t + '》';
    const previous = Store.milestones().find(m => m.gameId === game.id && m.levelIndex < levelIndex);
    if (previous) detail.append(el('small', { text: '📒 まえは「' + Store.milestoneText(previous.kind) + '」' }));
    clear(choices);
    choices.append(
      button('👀', 'まず みてみる', () => Session.startFirst(game, levelIndex, 'show'), true),
      button('🤝', 'みてから ひとつ', () => Session.startFirst(game, levelIndex, 'together')),
      button('▶', 'じぶんで あそぶ', () => Session.startLevel(game, levelIndex, active.opts)));
    UI.show('first-steps');
    Sound.say('初めてのことは、まず見るだけでもいいよ。一つやったら、そこで終われるよ。', { delay: 180 });
  }
  function finish(game, levelIndex, phase, milestone){
    build();
    const info = $('.first-detail', result), actions = $('.first-actions', result);
    const answered = milestone && milestone.kind === 'together';
    info.textContent = phase === 'show' || !answered ? 'やりかたを みたね' : 'いっしょに ひとつ できたね';
    clear(actions);
    if (phase === 'show') actions.append(button('🤝', 'いっしょに ひとつ',
      () => Session.startFirst(game, levelIndex, 'afterShow'), true));
    actions.append(button('🏠', 'きょうは ここまで', () => {
      returnHome();
    }, phase !== 'show'));
    actions.append(button('▶', 'もっと あそぶ', () => Session.startLevel(game, levelIndex, active && active.opts)));
    if (milestone && milestone.label) info.append(el('small', { text: '📒 ' + milestone.label }));
    UI.show('first-finish', { replace: true });
    finishSpeech = phase === 'show' || !answered ? 'やり方を見たね。今日はここまででもいいよ。'
      : '一緒に一つできたね。今日はここまででもいいよ。';
    Sound.say(finishSpeech, { delay: 200 });
  }
  return { target, homeCard, build, open, finish, get active(){ return active; } };
})();
