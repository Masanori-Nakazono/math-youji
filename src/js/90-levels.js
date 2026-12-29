/* ===========================================================
   90 — choosing a level
   =========================================================== */
'use strict';

const Levels = (() => {
  let node, titleEl, listEl, chestEl, game = null;
  function build(){
    if (node) return node;
    titleEl = el('h2');
    listEl  = el('div.levels');
    chestEl = el('div.level-treasure');
    node = el('div#levels', null,
      el('div.topbar', null,
        backHomeBtn(),
        titleEl, speakBtn(() => speech())),
      chestEl, listEl);
    return UI.register('levels', node);
  }
  function speech(){
    return game ? game.name + '。レベルを選んでね。金色で囲まれたレベルは、金のシールをもらっているよ。鍵のついたレベルは、前のレベルをクリアすると遊べるよ。' : '';
  }
  function render(g){
    build();
    game = g;
    titleEl.textContent = g.ico + '　' + g.name;
    clear(chestEl); chestEl.append(Treasures.card(g.world));
    clear(listEl);
    g.levels.forEach((lv, i) => {
      const stars = Store.stars(g.id, i);
      const unlocked = Store.levelUnlocked(g.id, i);
      const goldKey = g.id + ':' + i + ':g';
      const gold = Store.hasSticker(goldKey);
      const card = el('button.levelcard' + (unlocked ? '' : '.locked') + (gold ? '.gold' : ''), {
        type: 'button', style: { '--lc': g.color },
        title: lv.t + (gold ? '　きんの シールを ゲット' : '　きんの シールは まだ'),
        onclick(){
          Sound.sfx.tap();
          if (!unlocked){ Sound.say('前のレベルをクリアすると、遊べるよ。', { delay: 120 }); return; }
          if (g.intro !== false && !Store.introduced(g.id, i)) FirstSteps.open(g, i);
          else Session.startLevel(g, i);
        }
      },
        el('div.num', { text: unlocked ? String(i + 1) : '🔒' }),
        el('div.body', null, el('div.t', { text: lv.t }), el('div.d', { text: lv.d })),
        // ★★★ is "all right first time"; this is "and without counting"
        Store.isSwift(g.id, i) ? el('span.swiftmark', { title: 'すぐ こたえられた', text: '⚡️' }) : null,
        UI.stars(stars),
        gold ? el('span.goldmark', {
          'aria-label': 'きんの シールを ゲット　' + stickerFor(goldKey)
        }, PokemonStickers.artwork(goldKey, { rarity: false })) : null);
      const entry = el('div.level-entry', null, card);
      if (unlocked && g.intro !== false) entry.append(el('button.btn.first-retry', {
        type: 'button', 'aria-label': lv.t + 'の やりかたを みる', title: 'もういちど やりかたを みる',
        onclick(){ Sound.sfx.tap(); FirstSteps.open(g, i); }
      }, '👀'));
      listEl.append(entry);
    });

  }
  return { build, render, speech, get game(){ return game; } };
})();
