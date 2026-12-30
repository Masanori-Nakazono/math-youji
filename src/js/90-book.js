/* ===========================================================
   90 — the sticker book
   =========================================================== */
'use strict';

const Book = (() => {
  let node, grid, count, missing, headEl, detailEl, detailSpeech = '', detailAt = -Infinity;
  /* ---------- one Pokémon, up close ----------
     The slots were pictures to look at: a child who wanted リザードン had no way to
     learn which game it lives in, and one who had it could do nothing with it here.
     Every slot answers a tap now — who this is, and the one thing to do next. */
  function closeDetail(){ if (detailEl){ detailEl.hidden = true; clear(detailEl); } }
  function startOrShow(g, i){
    if (Store.levelUnlocked(g.id, i)){
      if (g.intro !== false && !Store.introduced(g.id, i)) FirstSteps.open(g, i);
      else Session.startLevel(g, i);
    } else {
      Levels.render(g); UI.show('levels');
      Sound.say('まず、前のレベルから遊ぼう。' + Levels.speech(), { delay: 120 });
    }
  }
  function showDetail(key){
    build();
    const labInfo = Labs.stickerInfo(key) || Seasons.stickerInfo(key) || School.stickerInfo(key);
    if (labInfo) return showLabDetail(key, labInfo);
    const name = stickerFor(key), has = Store.hasSticker(key), waiting = has && Store.isPending(key);
    const m = /^([a-z0-9]+):(\d+)(:g)?$/i.exec(key);
    const g = m && Games.byId[m[1]], i = m ? Number(m[2]) : -1, gold = !!(m && m[3]);
    const lv = g && g.levels[i];
    let text, say, act = null, buddyBtn = null;
    const full = Store.worldKey(key);
    const where = lv ? '「' + g.name + '」の レベル' + (i + 1) : '';
    const whereSay = lv ? g.name + 'の、レベル' + (i + 1) : '';
    if (has && !waiting){
      text = name + 'は なかまだよ！';
      say = name + '。仲間だよ！島に置けるよ。';
      act = ['🏡', 'しまに おく', () => StickerWorld.open(key)];
      /* a Pokémon that is out of its ball can be brought along to the questions */
      if (Store.canBeBuddy(full)){
        const isBuddy = Store.buddy() === full;
        if (isBuddy){
          text = name + 'は あいぼうだよ！ いっしょに もんだいを やると ハートが ふえるよ';
          say = name + 'は、あいぼうだよ！一緒に問題をやると、仲良しのハートが、増えるよ。';
        } else say = name + '。仲間だよ！あいぼうにして、一緒に問題に行けるよ。島にも置けるよ。';
        buddyBtn = el('button.btn.buddy-toggle' + (isBuddy ? '.on' : ''), { type: 'button',
          'aria-pressed': String(isBuddy),
          onclick(){
            Sound.sfx.tap();
            if (isBuddy) Store.clearBuddy(); else if (Store.setBuddy(full)) Sound.sfx.star(1);
            render(); showDetail(key);
          } },
          el('span.bi', { text: isBuddy ? '💤' : '💛', 'aria-hidden': 'true' }),
          el('span.bl', { text: isBuddy ? 'あいぼうを おやすみ' : 'あいぼうに する' }));
      }
    } else if (waiting){
      text = name + 'は ボールの なか。べつの ひに ' + where + 'を たしかめると でてくるよ';
      say = name + 'は、ボールの中だよ。別の日に、' + whereSay + 'を確かめると、出てくるよ。';
      if (lv) act = ['▶', 'あそびに いく', () => startOrShow(g, i)];
    } else if (lv){
      text = name + 'は ' + where + 'で' + (gold ? ' ぜんぶ さいしょから せいかいすると' : '') + ' あえるよ';
      say = name + 'は、' + whereSay + 'で、' + (gold ? '全部、最初から正解すると、' : '') + '会えるよ。';
      act = !stageOpen(g) ? ['🎓', 'じゅんびを みる', () => G1Preparation.open(g)]
          : Store.levelUnlocked(g.id, i) ? ['▶', 'あいに いく', () => startOrShow(g, i)]
          : ['▶', 'まえの レベルから', () => startOrShow(g, i)];
    } else {
      text = name; say = name + '。';
    }
    detailSpeech = say;
    clear(detailEl);
    const card = el('div.book-detail-card', { role: 'dialog', 'aria-label': name },
      el('div.book-detail-art' + (waiting ? '.pending' : ''), null,
        PokemonStickers.artwork(key, { silhouette: !has })),
      el('div.book-detail-text', { text }),
      /* how close this one is — shown once there is anything to show, or for the
         companion from the start, so the hearts have somewhere to be explained */
      has && !waiting && Store.canBeBuddy(full) && (Store.bond(full) > 0 || Store.buddy() === full)
        ? el('div.book-detail-bond', null, el('span', { text: 'なかよし' }), Buddy.meter(full)) : null,
      el('div.book-detail-actions', null,
        act ? el('button.btn.btn-accent', { type: 'button',
          onclick(){ Sound.sfx.tap(); closeDetail(); act[2](); } },
          el('span.bi', { text: act[0], 'aria-hidden': 'true' }), el('span.bl', { text: act[1] })) : null,
        buddyBtn,
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); Sound.say(detailSpeech, { delay: 40 }); } },
          el('span.bi', { text: '🔊', 'aria-hidden': 'true' }), el('span.bl', { text: 'きく' })),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); Sound.hush(); closeDetail(); } },
          el('span.bi', { text: '✕', 'aria-hidden': 'true' }), el('span.bl', { text: 'とじる' }))));
    detailEl.append(card);
    detailEl.hidden = false; detailAt = performance.now();
    Sound.say(say, { delay: 120 });
  }
  /* a new game's Pokémon: in its ball, out, or not met yet — and the way to its だんかい.
     Its key is the same in either lap, so it is not given a lap prefix. */
  function showLabDetail(key, info){
    const name = stickerFor(key), out = info.state === 'out';
    const where = '「' + info.name + '」の だんかい' + (info.step + 1);
    const whereSay = info.name + 'の、段階' + numKana((info.step || 0) + 1);
    let text, say, buddyBtn = null;
    if (out){
      text = name + 'は なかまだよ！';
      say = name + '。仲間だよ！島に置けるよ。あいぼうにもできるよ。';
      const isBuddy = Store.buddy() === key;
      buddyBtn = el('button.btn.buddy-toggle' + (isBuddy ? '.on' : ''), { type: 'button', 'aria-pressed': String(isBuddy),
        onclick(){
          Sound.sfx.tap();
          if (isBuddy) Store.clearBuddy(); else if (Store.setBuddy(key)) Sound.sfx.star(1);
          render(); showDetail(key);
        } },
        el('span.bi', { text: isBuddy ? '💤' : '💛', 'aria-hidden': 'true' }),
        el('span.bl', { text: isBuddy ? 'あいぼうを おやすみ' : 'あいぼうに する' }));
    } else {
      text = info.text || name + 'は ' + where + 'で あえるよ';
      say = info.say || name + 'は、' + whereSay + 'で、会えるよ。';
    }
    detailSpeech = say;
    clear(detailEl);
    detailEl.append(el('div.book-detail-card', { role: 'dialog', 'aria-label': name },
      el('div.book-detail-art', null, PokemonStickers.artwork(key, { silhouette: !out })),
      el('div.book-detail-text', { text }),
      out && (Store.bond(key) > 0 || Store.buddy() === key)
        ? el('div.book-detail-bond', null, el('span', { text: 'なかよし' }), Buddy.meter(key)) : null,
      el('div.book-detail-actions', null,
        out ? el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); closeDetail(); StickerWorld.open(key); } },
            el('span.bi', { text: '🏡', 'aria-hidden': 'true' }), el('span.bl', { text: 'しまに おく' }))
          : el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); closeDetail(); info.open(); } },
            el('span.bi', { text: '▶', 'aria-hidden': 'true' }), el('span.bl', { text: info.go || 'あいに いく' })),
        buddyBtn,
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); Sound.say(detailSpeech, { delay: 40 }); } },
          el('span.bi', { text: '🔊', 'aria-hidden': 'true' }), el('span.bl', { text: 'きく' })),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); Sound.hush(); closeDetail(); } },
          el('span.bi', { text: '✕', 'aria-hidden': 'true' }), el('span.bl', { text: 'とじる' })))));
    detailEl.hidden = false; detailAt = performance.now();
    Sound.say(say, { delay: 120 });
  }
  function build(){
    if (node) return node;
    grid = el('div.book');
    count = el('div.aim');
    /* 「あと 4レベル」 without saying *which* four is a number a child cannot act on
       and a parent cannot help with: the shelf's empty slots are anonymous dots, and
       working out which level each one belongs to means counting slot positions. */
    missing = el('div.book-todo');
    node = el('div#book', null,
      el('div.topbar', null,
        backHomeBtn(),
        headEl = el('h2'), speakBtn(() => speech())),
      grid,
      detailEl = el('div.book-detail', { hidden: true,
        // the second half of the double tap that opened it: neither beside the card (which shuts it) nor on it
        onclick(e){ if (e.target === detailEl){ Sound.hush(); closeDetail(); } } }));
    detailEl.addEventListener('click', e => { if (UI.tooSoon(e, detailAt)){ e.stopPropagation(); e.preventDefault(); } }, true);
    return UI.register('book', node);
  }
  /** Said on the way in: the count under the heading is a sentence a child cannot read yet. */
  function speech(){
    return 'シールブックだよ。集めたシールが並んでいるよ。ポケモンを押すと、どこで会えるか分かるよ。一年生の遊びは、それぞれの準備ができたら開くよ。準備を見るボタンから、必要な遊びを選べるよ。';
  }
  function open(){
    render();
    closeDetail();
    UI.show('book');
    Sound.say(speech(), { delay: 200 });      // after the switch, which hushes
  }
  function render(){
    build();
    headEl.textContent = '📖　' + (Store.name ? Store.name + 'の シールブック' : 'シールブック');
    clear(grid);
    grid.append(Seasons.collectionLink());
    /* The book opens on the Pokémon. It used to open on two and a half screens of
       rules, preparation buttons and collection notes, with the first sticker a
       thousand pixels down a 380px window. Nothing has gone: the notes follow the
       pictures now instead of standing in front of them. */
    const notes = [];
    const preparation = el('div.book-preparation', { 'aria-label':'1ねんせいの あそびの じゅんび' });
    Games.list.filter(g => Progress.stageOf(g) === 'g1').forEach(g => {
      const path = Progress.pathProgress(g);
      preparation.append(el('button.btn', { type:'button',
        dataset:{ preparation:g.id }, onclick(){ Sound.sfx.tap(); G1Preparation.open(g); } },
        g.name + '　' + (stageOpen(g) ? '✓ あそべるよ' : path.got + '／' + path.total + '　じゅんびを みる')));
    });
    const specialCollection = TransferAdventure.collection();
    notes.push(Treasures.collection());
    if (specialCollection) notes.push(specialCollection);
    notes.push(Seasons.collection());
    notes.push(Labs.collection());
    const mates = School.collection();
    if (mates) notes.push(mates);
    notes.push(TextbookReview.collection(), el('div.bookgroup', { text: '❓　あつめかた' }),
      count, missing, preparation, PokemonStickers.legend(), Rounds.collection());
    const drawSlots = keys => keys.forEach(key => {
      const has = Store.hasSticker(key);
      grid.append(el('button.sticker' + (has ? (key.endsWith(':g') ? '.got.gold' : '.got') : '')
          + (has && Store.isPending(key) ? '.pending' : '')
          + (has && Store.buddy() === Store.worldKey(key) ? '.is-buddy' : ''),
        { type: 'button', onclick(){ Sound.sfx.tap(); showDetail(key); },
          title: stickerFor(key) + (has ? '　ゲット！' : '　' + (key.endsWith(':g') ? 'ぜんもん さいしょから せいかいで ゲット' : 'クリアで ゲット')) },
        PokemonStickers.artwork(key, { silhouette: !has })));
    });
    /* Keep the collection count separate from each classroom game's readiness. */
    const pre = Progress.preStickers();
    drawSlots(Progress.slots('pre'));
    Store.data.stickers.filter(k => k.indexOf('daily:') === 0 || k.indexOf('focus:') === 0 || k.indexOf('adventure:') === 0).forEach(k => {
      const isAdventureMemento = k.indexOf('adventure:') === 0;
      grid.append(el('button.sticker.got' + (isAdventureMemento ? '.adventure' : '.gold')
          + (Store.buddy() === Store.worldKey(k) ? '.is-buddy' : ''),
        { type: 'button', onclick(){ Sound.sfx.tap(); showDetail(k); } }, PokemonStickers.artwork(k)));
    });
    if (Progress.g1Open()){
      grid.append(el('div.bookgroup', { text: '🎓　1ねんせいの きょうしつ' }));
      drawSlots(Progress.slots('g1'));
    } else {
      /* Shown, but plainly not part of the count above: a shelf a child can see
         waiting for them is the reason to fill the one they are on. */
      grid.append(el('div.bookgroup.shut', { text: '🔒　1ねんせいの きょうしつ　あそびごとに じゅんびが できると ひらくよ' }));
      Progress.slots('g1').forEach(() => grid.append(el('div.sticker.shut', { text: '🔒' })));
    }
    /* Missing stickers remain named entry points to the pre-school collection. */
    clear(missing);
    const todo = Progress.gateSlots('pre')
      .filter(k => !Store.hasConfirmed(k))
      .map(k => {
        const cut = k.lastIndexOf(':');
        const g = Games.byId[k.slice(0, cut)], i = Number(k.slice(cut + 1));
        return g && g.levels[i] ? { g, i, lv: g.levels[i], waiting: Store.isPending(k) } : null;
      })
      .filter(Boolean);
    if (todo.length){
      const row = el('div.todorow');
      todo.slice(0, 10).forEach(({ g, i, lv, waiting }) => {
        const open = Store.levelUnlocked(g.id, i);
        row.append(el('button.todochip' + (open ? '' : '.shut') + (waiting ? '.pending' : ''), {
          type: 'button', style: { '--lc': g.color },
          title: g.name + '　' + lv.t,
          onclick(){
            Sound.sfx.tap();
            if (open){
              if (g.intro !== false && !Store.introduced(g.id, i)) FirstSteps.open(g, i);
              else Session.startLevel(g, i);
              return;
            }
            // not open yet: show the child where it lives, and what comes first
            Levels.render(g);
            UI.show('levels');
          }
        },
          el('span.i', { text: open ? g.ico : '🔒' }),
          el('span.t', null, g.name, el('small', { text: lv.t + (waiting ? '・たしかめ' : '') }))));
      });
      missing.append(
        el('div.l', { text: 'まだ シールがない レベル' + (todo.length > 10 ? '（さいしょの 10こ）' : '') }),
        row);
    }

    notes.forEach(n => grid.append(n));
    const left = Math.max(0, pre.total - pre.got);
    const waiting = Progress.pendingCount('pre');
    count.innerHTML = `<b>${Store.stickerCount()}まい</b> あつめたよ　･　レベルを クリアすると シールが 1まい。ぜんぶ せいかい で きんいろの シール`
      + (waiting ? `<br>ボールの なか ${hikiText(waiting)}（べつの ひに また できたら でてくるよ）` : '')
      + (left
        ? `<br>にゅうがくまえの シールは <b>${pre.got}／${pre.total}レベル</b>。1ねんせいは あそびごとに じゅんびが できると ひらくよ`
        : '<br><b>にゅうがくまえの シールを ぜんぶ あつめたね！</b>');
  }
  return { build, render, open, speech, showDetail };
})();
