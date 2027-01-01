/* ===========================================================
   88 — できたアルバム: what happened, kept apart by kind
   =========================================================== */
'use strict';

const ProgressAlbum = (() => {
  const KIND_ICON = { viewed: '👀', together: '🤝', supported: '💡', revised: '🔁', independent: '🙋' };
  let node, cards;
  function build(){
    if (node) return node;
    cards = el('div.album-cards');
    node = el('div#progress-album', null,
      el('div.topbar', null,
        backHomeBtn(),
        el('h2', { text: 'できたアルバム' }),
        speakBtn(() => 'できたことを、いっしょに見てみよう。')),
      el('p.album-intro', { text: 'ちいさな「できた」を あつめたよ' }), cards);
    return UI.register('progress-album', node);
  }
  function open(){
    build(); clear(cards);
    const entries = Store.milestones();
    cards.append(Growth.section());
    const wrote = Writing.shelf();
    if (wrote) cards.append(wrote);
    const flowers = Explain.albumCards();
    Explain.noteSeen();
    flowers.forEach(c => cards.append(c));
    const labs = Labs.albumCards();
    labs.forEach(c => cards.append(c));
    const empty = !entries.length && !flowers.length && !labs.length && !Store.growthMarks().length;
    if (empty) cards.append(el('div.album-empty', { text: 'まだ からっぽ。 まずは みるだけでも いいよ 👀' }));
    entries.forEach(m => {
      const g = Games.byId[m.gameId], lv = g && g.levels[m.levelIndex];
      if (!lv) return;
      cards.append(el('button.album-card', { type: 'button',
        onclick(){ Sound.sfx.tap(); Sound.say(g.name + '。' + (m.label || lv.t) + '。'
          + Store.milestoneText(m.kind), { delay: 80 }); } },
        el('span.album-icon' + (/[➕➖🔗🧮]/u.test(g.ico) ? '.ico.inky' : ''), { text: g.ico, 'aria-hidden': 'true' }),
        el('div', null, el('b', { text: g.name + '　' + (m.label || lv.t) }),
          // a picture for each kind, for a child who cannot read which one it was
          el('span', null, el('span.album-kind', { text: KIND_ICON[m.kind] || '⭐', 'aria-hidden': 'true' }),
            Store.milestoneText(m.kind)))));
    });
    UI.show('progress-album');
    Sound.say(Growth.sectionSay() + (!empty ? 'できたことを、いっしょに見てみよう。'
      : 'まだ空っぽだよ。まずは見るだけでもいいよ。'), { delay: 150 });
  }
  return { build, open };
})();
