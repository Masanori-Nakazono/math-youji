/* ===========================================================
   88 — ほしい シールを えらぼう: a chosen sticker

   Three pieces — this one, ちいさな ぼうけん (88-adventures.js) and じぶんの しま
   (88-sticker-world.js) — deliberately use different kinds of recognition:
   - a level sticker still means a level was cleared;
   - an adventure sticker means the child stayed with a short, supported attempt;
   - arranging a sticker is play, with no score at all.
   Keeping those meanings apart avoids turning every pleasant thing into a test.
   =========================================================== */
'use strict';

const StickerMissions = (() => {
  let node, prizeEl, detailEl, goBtn, backBtn, active = null;

  function available(){
    const rec = Diagnostic.current() || {};
    const all = [];
    Games.list.forEach(g => g.levels.forEach((lv, i) => {
      const key = g.id + ':' + i;
      if (!levelOpen(g, i) || Store.hasSticker(key)) return;
      all.push({ game: g, levelIndex: i, level: lv, key,
        recommended: rec.gameId === g.id && rec.levelIndex === i,
        known: Store.introduced(g.id, i), plays: Store.plays(g.id, i) });
    }));
    /* One clear next step, then two genuinely available alternatives.  A child
       never sees a prize that is behind a padlock, and we spread the alternatives
       across games where possible so the three pictures represent choices. */
    all.sort((a, b) => Number(b.recommended) - Number(a.recommended)
      || Number(b.known) - Number(a.known) || b.plays - a.plays
      || a.levelIndex - b.levelIndex || a.game.name.localeCompare(b.game.name, 'ja'));
    const out = [], usedGames = new Set();
    for (const pass of [true, false]){
      for (const x of all){
        if (out.length >= 3) break;
        if (out.includes(x) || (pass && usedGames.has(x.game.id))) continue;
        out.push(x); usedGames.add(x.game.id);
      }
    }
    return out;
  }

  function homeCard(){
    const choices = available();
    if (!choices.length) return null;
    const row = el('div.sticker-mission-picks');
    choices.forEach(choice => row.append(el('button.sticker-mission-pick', {
      type: 'button', title: choice.game.name + '　' + choice.level.t,
      onclick(){ Sound.sfx.tap(); open(choice); }
    },
      el('span.prize', null, PokemonStickers.artwork(choice.key, { rarity: false })),
      el('span.name', { text: choice.game.name }),
      el('span.go', { text: '▶', 'aria-hidden': 'true' }))));
    return el('section.home-quest.sticker-mission', { 'aria-label': 'ほしいシールをえらぶ' },
      el('div.quest-title', null, el('span', { text: '✨', 'aria-hidden': 'true' }),
        el('span', { text: 'ほしい シールを えらぼう' })), row);
  }

  function build(){
    if (node) return node;
    prizeEl = el('div.sticker-mission-prize');
    detailEl = el('div.sticker-mission-detail');
    goBtn = el('button.btn.btn-accent', { type: 'button', text: 'あそびに いく ▶' });
    backBtn = backHomeBtn();
    node = el('div#sticker-mission', null,
      el('div.topbar', null, backBtn, el('h2', { text: 'シールミッション' })),
      el('div.reward-sheet', null, mascotSVG('happy', 'talk'), prizeEl, detailEl, goBtn));
    return UI.register('sticker-mission', node);
  }

  function open(choice){
    if (!choice || !choice.game || !choice.level) return;
    build(); active = choice;
    clear(prizeEl).append(PokemonStickers.artwork(choice.key));
    clear(detailEl);
    detailEl.append(
      el('b', { text: choice.game.name + '　《' + choice.level.t + '》' }),
      el('span', { text: 'クリアすると「' + stickerFor(choice.key) + '」の シールが もらえるよ' }),
      el('small', { text: '★3つなら すぐ なかま。ボールに はいったら、べつの ひに たしかめて でてくるよ' }));
    goBtn.onclick = () => {
      Sound.sfx.tap();
      if (choice.game.intro !== false && !Store.introduced(choice.game.id, choice.levelIndex))
        FirstSteps.open(choice.game, choice.levelIndex, { stickerMission: choice });
      else Session.startLevel(choice.game, choice.levelIndex, { stickerMission: choice });
    };
    UI.show('sticker-mission');
    Sound.say(stickerFor(choice.key) + 'のシールを取りに行こう。' + choice.game.name + 'の、' + choice.level.t + 'をクリアすると、もらえるよ。', { delay: 180 });
  }

  return { available, homeCard, build, open, get active(){ return active; } };
})();
