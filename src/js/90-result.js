/* ===========================================================
   90 — the result of a sitting
   =========================================================== */
'use strict';

const Result = (() => {
  let node, inner, lastSpoken = '';
  /* ---------- one thing at a time ----------
     A run that won a Pokémon used to put everything on the screen at once — the
     album line, the facts to practise, the berry, the kitchen-table mission — in a
     column up to 1,200px tall in a 700px window, and on the day a ball had opened
     the Pokémon just won sat half under the buttons. The stars and the Pokémon have
     the screen to themselves first; the rest comes in under them once the voice has
     finished (or at a touch). It is the same content, and the buttons are there
     from the start. */
  const HOLD_MS = 2600;
  let holdToken = 0;
  function showMore(){
    holdToken++;
    if (!inner || !inner.classList.contains('holding')) return;
    inner.classList.remove('holding');
    inner.classList.add('more-in');
    setTimeout(updateCue, 450);
  }
  /* The buttons stay in view and the rest scrolls behind them — but nothing said
     there was a rest: the berry,「おしえて あげよう」and「ひとりで こたえたね」were
     below the buttons on a landscape iPad, and a five-year-old does not scroll to
     look. A ▼ sits on top of the buttons while anything is hidden under them, and
     pressing it brings the next part up. */
  let cueEl = null;
  function updateCue(){
    if (!cueEl || !inner) return;
    const left = inner.scrollHeight - inner.scrollTop - inner.clientHeight;
    cueEl.hidden = !(left > 12) || UI.currentName() !== 'result';
  }
  const DAY_ENOUGH = 18;          // questions: one level (8) and one きょうの れんしゅう (10)
  function build(){
    if (node) return node;
    inner = el('div.inner');
    /* Every other screen can say itself again; this was the one that could not —
       and it is the one where a child who cannot read has to pick a button. */
    node = el('div#result', null, speakBtn(() => lastSpoken), inner);
    node.addEventListener('pointerdown', showMore, true);
    cueEl = el('button.result-morecue', { type: 'button', hidden: true, 'aria-label': 'したにも あるよ',
      onclick(){
        Sound.sfx.tap();
        inner.scrollBy({ top: Math.max(120, inner.clientHeight * .6), behavior: 'smooth' });
      } }, el('span', { text: '▼', 'aria-hidden': 'true' }), ' したにも あるよ');
    inner.addEventListener('scroll', updateCue, { passive: true });
    addEventListener('resize', updateCue);
    return UI.register('result', node);
  }
  /* ---------- the parts of the screen ---------- */
  /** the headline: `msg` is read by the child, `spoken` is what the voice says for it */
  function headline(r, { ballVisit, ballOut, spotVisit, enough, supportedRetry, lead }){
    const msg = r.mode === 'diagnostic' ? 'さいしょの ぼうけん クリア！'
              : r.mode === 'adventure' ? 'ぼうけん かんせい！'
              : ballVisit ? (ballOut ? 'ボールが あいた！' : 'ボールは また あした')
              : spotVisit ? 'おしえて くれて ありがとう！'
              : r.stars === 3 ? 'パーフェクト！'
              : r.stars === 2 ? 'よく できました！'
              : r.stars === 1 ? 'クリア！'
              : enough ? 'よく がんばったね！'
              : supportedRetry ? 'やりかたを みてみよう'
              : lead ? 'おしい！ とっくん してみよう'
              : 'おしい！ もう いちど やってみよう';
    // the children read `msg`, so it stays hiragana; the voice gets kanji, which
    // is what lets a Japanese engine phrase it instead of droning it out
    const spoken = (r.unlockedG1 ? 'じゅんびが できたね！小学校一年生の新しい問題ができるよ！'
                 : r.mode === 'diagnostic' ? '最初の冒険、クリア！おすすめを見つけたよ。'
                 : r.mode === 'adventure' ? '小さな冒険、完成！ヒントを使って、最後までできたね。'
                 : ballVisit ? (ballOut ? 'ボールが開いたよ！' : 'ボールは、まだ開かなかったね。また明日、開けにいこう。')
                 : spotVisit ? (r.spotFound
                     ? 'かずぴょんの間違いを、' + koKana(r.spotFound) + '、見つけたね！教えてくれて、ありがとう！'
                     : '最後まで見てくれて、ありがとう！')
                 : r.swift ? 'パーフェクト！すぐ答えられたね！'
                 : r.stars === 3 ? 'パーフェクト！'
                 : r.stars === 2 ? 'よくできました！'
                 : r.stars === 1 ? 'クリア！'
                 : enough ? 'よく頑張ったね！'
                 : supportedRetry ? '一緒に一つやってみよう。'
                 : lead ? '惜しい！特訓してみよう。'
                 : '惜しい！もう一度やってみよう。');
    return { msg, spoken };
  }
  /** over the headline: the stars, or what stands there after a run that is not graded */
  function badge(r, { ballVisit, ballOut, spotVisit, tried }){
    return r.mode === 'diagnostic'
      ? el('div.diagnostic-badge', { text: '10もん たんけん できたね' })
      : r.mode === 'adventure' ? el('div.diagnostic-badge', { text: '🧭　さいごまで できたね' })
      /* a ball visit is not a graded level: no stars either way, and a ball that
         stayed shut is shown still waiting, not as something lost */
      : ballOut ? el('div.diagnostic-badge', { text: '🎉　たしかめ できたね' })
      : ballVisit ? el('div.ball-waiting', null, el('span.pokeball', { 'aria-hidden': 'true' }),
          el('span', { text: (r.ballName ? r.ballName + 'は ' : '') + 'ボールの なかで まってるよ' }))
      : spotVisit ? el('div.diagnostic-badge', { text: r.spotFound
          ? '🔍　まちがいを ' + r.spotFound + 'こ みつけたよ' : '🔍　さいごまで みて くれたね' })
      : tried ? el('div.tried', { text: 'さいごまで がんばったね' })
      : UI.stars(r.stars, true);
  }
  /** the classroom game nearest to opening, as a button to its preparation; null when all are open */
  function classroomDoor(){
    const waitingGames = Games.list.filter(g => Progress.stageOf(g) === 'g1' && !stageOpen(g));
    waitingGames.sort((a,b) => {
      const pa = Progress.pathProgress(a), pb = Progress.pathProgress(b);
      return pb.got / pb.total - pa.got / pa.total;
    });
    if (!waitingGames.length) return null;
    const g = waitingGames[0], path = Progress.pathProgress(g);
    return el('button.btn.stagenext', { type:'button',
      onclick(){ Sound.sfx.tap(); G1Preparation.open(g); } },
      el('span', {text:'🎓'}), el('span', {text:g.name + 'の じゅんび ' + path.got + '／' + path.total}));
  }
  /** the companion with its hearts, and what is left to the next one.
      It goes in the part that scrolls, so it goes up with the heading it stands beside:
      left on the screen, it stayed put over the sticker and the words below. */
  function bondNews(bond){
    const b = Buddy.bond(bond.key), info = PokemonStickers.owned(bond.key);
    return el('div.bond-news' + (bond.grew ? '.grew' : ''), null,
      el('img', { src: info.image, alt: '', draggable: 'false' }),
      Buddy.meter(bond.key),
      el('span.bond-text', { text: bond.grew ? Buddy.grewLine(bond.name, bond.grew)[0]
        : b.full ? bond.name + 'と だいの なかよし！'
        : 'あと ' + b.left + 'もんで ハートが ふえるよ' }));
  }
  /** After a run that won a Pokémon, everything under it waits its turn; what must be
      read now does not. */
  function holdBack(rewardSlot, actions){
    const held = inner.classList.contains('rewarded');
    const stays = c => c === rewardSlot || c === actions || c.classList.contains('unlocked')
      || c.classList.contains('enough') || c.classList.contains('result-treasure') || c.classList.contains('bond-news');
    let after = false;
    Array.from(inner.children).forEach(c => {
      if (c === rewardSlot){ after = true; return; }
      c.classList.toggle('result-more', held && after && !stays(c));
    });
    inner.classList.remove('more-in');
    inner.classList.toggle('holding', held && !!$('.result-more', inner));
    const mine = ++holdToken;
    if (inner.classList.contains('holding')) setTimeout(() => {
      if (mine === holdToken) Sound.afterSpeech(() => { if (mine === holdToken) showMore(); });
    }, HOLD_MS);
  }

  function show(r){
    build();
    clear(inner);
    inner.classList.toggle('wideword', ['adventure', 'check', 'spot'].includes(r.mode));   // a long heading: see .bond-news
    const nxt = r.mode === 'level' ? r.levelIndex + 1 : -1;
    const canNext = r.mode === 'level' && nxt < r.game.levels.length && Store.levelUnlocked(r.game.id, nxt);
    const shakyKeys = (r.shaky || []).map(x => x.key).filter(k => Store.factOrigin(k));
    const aimed = r.mode === 'focus' ? (r.focusKeys || []) : shakyKeys;
    /* Practising what just went wrong leads — unless the level went well, or it
       went badly enough that the words on this screen say「もう いちど」. After ★★
       the thing to do is the next level; after ★0 in a level the heading and the
       voice both say try again, and a bright「とっくん」there started a different
       ten questions under a child who had pressed the button they were told about.
       Either way the facts stay one tap away as the second button. */
    const ballVisit = r.mode === 'check';
    const ballOut = ballVisit && (r.confirmed || []).length > 0;
    /* かずぴょんの まちがい さがし is not graded either: what it shows is how many
       of かずぴょん's slips the child caught, and never how many got past */
    const spotVisit = r.mode === 'spot';
    const drill = aimed.length > 0 && r.mode !== 'diagnostic' && r.mode !== 'focus' && r.mode !== 'adventure' && !ballVisit;
    const lead = drill && !(canNext && r.stars >= 2) && !(r.mode === 'level' && r.stars === 0);
    const supportedRetry = r.mode === 'level' && r.stars === 0 && r.game.intro !== false;
    /* enough for today: the bright button below is the way home, so the heading and the
       voice must not send the child round again after a run that earned nothing */
    const enough = r.mode !== 'diagnostic' && !r.unlockedG1 && Store.todayCount() >= DAY_ENOUGH;
    const { msg, spoken } = headline(r, { ballVisit, ballOut, spotVisit, enough, supportedRetry, lead });
    // 「やったね」 and 「やったね、みおちゃん」 are not the same sentence to a five-year-old
    const called = Store.name && r.stars >= 2 && r.mode !== 'diagnostic' && !ballVisit
      ? Store.name + '、' : '';
    /* A run that earned nothing is not shown three empty stars, a sad face and
       「8もん中 2もん」: that is a verdict. It is shown that the child got to the end.
       The count is for a run good enough to be proud of; the parent page has the rest. */
    const tried = ballVisit ? !ballOut : r.mode !== 'diagnostic' && !spotVisit && r.stars === 0;
    inner.append(
      mascotSVG(tried ? 'happy' : 'cheer', tried ? 'talk' : 'cheer'),
      badge(r, { ballVisit, ballOut, spotVisit, tried }),
      el('div.result-msg', { text: msg }));
    if (r.mode === 'diagnostic') inner.append(el('div.result-sub', { text: 'ぴったりの はじまりを みつけたよ' }));
    else if (r.stars >= 2 && r.mode !== 'adventure' && !ballVisit) inner.append(el('div.result-sub', { text: `${r.total}もんの うち ${r.right}もん いっかいめで せいかい` }));
    /* The Pokémon is what the child came for. It used to arrive seventh on this
       screen — under the album line and the list of facts to practise again — so
       the reward's place is fixed here, straight under the headline, and filled in
       below once the gauge that rides with it has been worked out. */
    const rewardSlot = el('div.result-reward');
    inner.append(rewardSlot);
    const stickers = r.stickers || [];
    const coloured = r.confirmed || [];
    inner.classList.toggle('rewarded', stickers.length + coloured.length > 0);
    // two Pokémon at once stand side by side, so neither is the one below the fold
    rewardSlot.classList.toggle('pair', stickers.length > 0 && coloured.length > 0);
    const toDoor = (stickers.length || coloured.length) && !r.unlockedG1 ? classroomDoor() : null;
    /* The last sticker. This is the one screen in the app that says the child has
       finished 入学前 — it has to say it in words a six-year-old reads, on the
       screen they are already looking at, not in a menu they might find later. It
       goes above the sticker and the mission: on a screen this tall, the thing
       that has to be read first cannot be the thing furthest down. */
    if (r.unlockedG1){
      inner.append(el('div.unlocked', null,
        el('div.e', { text: '🎓' }),
        el('div.l', { text: 'じゅんびが できた！' }),
        el('b', { text: 'しょうがっこう 1ねんせいの あたらしい もんだいが できるよ！' }),
        el('div.l', { text: 'ホームの「1ねんせいの きょうしつ」から あそべるよ' })));
    }
    /* The thing ★★★ could never say. These levels are for an answer that arrives,
       and a child who counted their way to every right answer used to get exactly
       the same three stars as one who remembered. */
    if (r.swift){
      inner.append(el('div.swift', null,
        el('span.mk', { text: '⚡️' }), 'かぞえないで こたえられたね！'));
    }
    /* the post in the album, when a mark has just gone on it (once a week at most) */
    if (r.mode !== 'diagnostic'){
      const grew = Growth.resultNews();
      if (grew) inner.append(grew);
    }
    /* a question missed and then answered this sitting: show a grown-up how */
    const explain = Explain.offer(r);
    if (explain) inner.append(explain);
    if (r.milestone){
      inner.append(el('button.result-milestone', { type: 'button',
        onclick(){ Sound.sfx.tap(); ProgressAlbum.open(); } },
        el('span', { text: '📒', 'aria-hidden': 'true' }),
        el('span', { text: (r.milestone.label ? r.milestone.label + '　' : '')
          + Store.milestoneText(r.milestone.kind) })));
    }
    /* Name what went wrong. "62%" tells a child nothing; "3と7" is something they
       can carry to tomorrow — and it is exactly what the app will bring back.

       Named, not pressed: each name used to be a small button of its own — three
       43px buttons that all started the same practice and looked like three
       different choices. The way back to them is the one「とっくん」button below. */
    const runFocus = () => { Sound.sfx.tap(); Session.startFocus(aimed, { n: 10 }); };
    if (r.grown && r.grown.length) inner.append(el('div.grown-back', null,
      el('div.l', null, el('span', { text: '🌷', 'aria-hidden': 'true' }), ' もういちど やって、じぶんで できたよ'),
      el('div.shakylist', null, r.grown.map(x => el('span.shakyitem', { text: x.label })))));
    if (r.shaky && r.shaky.length){
      const list = el('div.shakylist');
      r.shaky.forEach(x => list.append(el('span.shakyitem', { text: x.label })));
      inner.append(el('div.shaky', null,
        el('div.l', { text: 'つぎは これを もういちど' }), list));
    }
    /* A sticker confirmed by today's check turns from outline to colour — and that
       is the moment the door gauge moves, so the gauge rides with it. */
    const rewardArt = x => {
      // Older debug fixtures may contain only the old display string.
      const key = x.key || PokemonStickers.keyForName(x.emoji);
      return key ? el('span' + (x.pending ? '.pending' : ''), null, PokemonStickers.artwork(key))
        : el('span', { text: x.emoji });
    };
    if (coloured.length){
      rewardSlot.append(el('div.newsticker.confirmed', null,
        el('div.e', null, coloured.map(rewardArt)),
        el('div.l', { text: 'ボールから でてきた！' }),
        stickers.length ? null : toDoor));
    }
    if (stickers.length){
      const gold = stickers.some(x => x.gold), provisional = stickers.some(x => x.pending);
      const adventure = stickers.some(x => x.adventure);
      const chosen = r.rewardTarget && stickers.some(x => x.key === r.rewardTarget.key || x.emoji === stickerFor(r.rewardTarget.key));
      rewardSlot.append(el('div.newsticker' + (gold ? '.gold' : '') + (provisional ? '.pending' : ''), null,
        el('div.e', null, stickers.map(rewardArt)),
        el('div.l', { text: adventure ? 'ぼうけんシール を ゲット！'
                          : chosen ? 'えらんだ シールを ゲット！'
                          : provisional ? 'ボールに はいったよ！ べつの ひに また できたら でてくるよ'
                          : stickers.length > 1 ? 'シール と きんの シール を ゲット！'
                          : gold ? 'きんの シール を ゲット！' : 'シール を ゲット！' }),
        toDoor));
    }
    /* a ball that did not open is still waiting: it used to vanish without a word */
    const waiting = r.waiting || [];
    if (waiting.length) rewardSlot.append(el('div.ball-waiting', null, el('span.pokeball', { 'aria-hidden': 'true' }),
      el('span', { text: waiting.join('と ') + 'は ボールの なかで まってるよ' })));
    /* the last of the 156 stickers can be won here, and not only in the book's review */
    const lap2 = Store.round() === 1 && Rounds.unlocked(), lapOpened = lap2 && r.lapWasOpen === false, schoolOpened = School.justOpened();
    if (schoolOpened) inner.append(el('div.enough.lap-opened', { text: School.NEWS.text }));
    if (lapOpened) inner.append(el('div.enough.lap-opened', null, el('span.mk', { text: '🚀', 'aria-hidden': 'true' }),
      'シールが ぜんぶ そろったよ！ ２しゅうめが ひらいたよ！'));
    /* the berry this sitting earned: small, under the Pokémon, and a way to the island */
    if (r.berry) inner.append(el('button.berry-news', { type: 'button',
      'aria-label': 'きのみを 1こ もらったよ。しまへ いく',
      onclick(){ Sound.sfx.tap(); StickerWorld.open(); } },
      el('span', { text: '🍓', 'aria-hidden': 'true' }),
      el('span', { text: 'きのみを 1こ もらったよ' }),
      el('small', { text: 'しまで あげよう ▶' })));
    /* who came along, and how close they are now: the companion stands beside
       かずぴょん with its hearts, and says what is left to the next one. Beside the
       heading rather than in the list below it, which is already longer than the
       screen on a day with a Pokémon to show. */
    $$('.bond-news', node).forEach(old => old.parentNode.removeChild(old));
    if (r.bond && r.bond.key) inner.append(bondNews(r.bond));
    const treasureReady = r.mode === 'level' && r.game && stickers.some(x => x.gold)
      && Treasures.status(r.game.world).ready && !Store.hasTreasure(r.game.world);
    if (treasureReady) inner.append(el('div.result-treasure', null,
      el('b', { text: 'きんの シールが ぜんぶ そろった！' }), Treasures.card(r.game.world)));
    if (r.mode === 'diagnostic' && r.recommended){
      const g = Games.byId[r.recommended.gameId];
      if (g){
        const lv = g.levels[r.recommended.levelIndex] || g.levels[0];
        inner.append(el('div.diagnostic-next', null,
          el('div.l', { text: 'つぎの おすすめ' }),
          el('b', { text: g.name + '　《' + lv.t + '》' })));
      }
    }
    /* A real-world mission is the next learning action after a successful run.
       It remains visible alongside a sticker: earning a sticker must not hide the
       bridge from screen maths to objects at home. */
    if (!r.unlockedG1 && !(r.shaky && r.shaky.length)
        && (r.mode === 'daily' || (r.mode === 'level' && r.stars >= 1))) {
      /* one piece of news per screen: the classroom outranks today's kitchen-table
         task, and so do a new sticker and the facts to practise — the mission comes
         up on the next pass */
      inner.append(Missions.resultCard(r.lastGameId));
    }
    const actions = el('div.result-actions');
    /* A picture first on every way off this screen: a child who cannot read
       「つぎの レベルへ」yet can still tell ▶ from ↻ from 🏠. */
    /* The voice says which button is the way on, by its colour: 「クリア！」 alone
       left a child who cannot read in front of three or four buttons to guess from. */
    let nextLine = '';
    const act = (cls, icon, label, onclick, say) => {
      if (!nextLine && say && /btn-accent/.test(cls)) nextLine = 'オレンジのボタンで、' + say;
      return el('button.btn' + cls, { onclick },
        el('span.bi', { text: icon, 'aria-hidden': 'true' }), el('span.bl', { text: label }));
    };
    const home = () => { Sound.sfx.tap(); returnHome(); };
    const again = r.stars === 0 && !lead && !spotVisit;
    if (r.mode === 'focus'){
      actions.append(act('.btn-accent.primary', '🎯', 'もういちど', runFocus, 'もう一度特訓できるよ。'));
    } else if (lead){
      actions.append(act('.btn-accent.primary', '🎯', 'とっくん する', runFocus, '特訓できるよ。'));
    }
    if (r.mode === 'diagnostic'){
      actions.append(act('.btn-accent.primary', '🗺️', 'おすすめで あそぶ',
        () => { Sound.sfx.tap(); Diagnostic.startRecommended(); }, 'おすすめを遊べるよ。'));
    } else if (r.mode === 'level'){
      // when nothing was earned, another go is the obvious next step, not a footnote
      const againBtn = act(again && !supportedRetry ? '.btn-accent.primary' : '', '↻', 'もういちど',
        () => { Sound.sfx.tap(); Session.startLevel(r.game, r.levelIndex); }, 'もう一度できるよ。');
      if (supportedRetry) actions.append(act('.btn-accent.primary', '👀', 'いっしょに ひとつ',
        () => { Sound.sfx.tap(); FirstSteps.open(r.game, r.levelIndex); }, '一緒に一つできるよ。'));
      const nextBtn = canNext ? act(lead || again ? '' : '.btn-accent.primary', '▶', 'つぎの レベルへ',
        () => { Sound.sfx.tap();
          if (r.game.intro !== false && !Store.introduced(r.game.id, nxt)) FirstSteps.open(r.game, nxt);
          else Session.startLevel(r.game, nxt);
        }, '次のレベルに行けるよ。') : null;
      /* the way on is also the first button, not only the brightest: after a good
         run「もういちど」 in front of it read as the suggestion */
      if (nextBtn && !lead && !again) actions.append(nextBtn, againBtn);
      else actions.append(againBtn, ...(nextBtn ? [nextBtn] : []));
      if (drill && !lead) actions.append(act('', '🎯', 'とっくん する', runFocus));
    } else if (r.mode === 'daily'){
      actions.append(act(again ? '.btn-accent.primary' : '', '↻', 'もういちど',
        () => { Sound.sfx.tap(); Session.startDaily(10); }, 'もう一度できるよ。'));
    } else if (ballVisit){
      const more = Session.dueChecks();
      if (more.length) actions.append(act('.btn-accent.primary', '▶', 'つぎの ボール',
        () => { Sound.sfx.tap(); Session.startCheck(more[0]); }, '次のボールを開けにいけるよ。'));
      else if (ballOut) actions.append(act('', '🏡', 'しまに おく',
        () => { Sound.sfx.tap(); StickerWorld.open(r.confirmed[0].key); }));
    } else if (spotVisit){
      actions.append(act('', '🔍', 'もういちど',
        () => { Sound.sfx.tap(); Session.startSpot(); }));
    } else if (r.mode === 'adventure'){
      actions.append(act('', '🧭', 'もういちど',
        () => { Sound.sfx.tap(); Session.startAdventure(r.adventureTarget); }, 'もう一度、小さな冒険ができるよ。'));
    }
    if (r.unlockedG1){
      actions.append(act('.btn-accent.primary', '🎓', '1ねんせいの きょうしつへ', home, '一年生の教室に行けるよ。'));
    }
    /* always one orange button: a game's last level cleared, or a little adventure done,
       left two white ones and a voice that named neither */
    const homeBtn = act($('.btn-accent', actions) ? '' : '.btn-accent',
      '🏠', 'あそびを えらぶ', home, '遊びを選べるよ。');
    actions.append(homeBtn);
    /* 1日10分 — one level and one れんしゅう — is the whole plan, and nothing on the
       child's side of the app ever said so: every result offered another go, and
       とっくん's「もういちど」went round for as long as the child kept pressing it.
       Once today holds that much, this screen says it is enough and the bright
       button is the way home. Nothing is locked; the other buttons still work. */
    if (enough){
      inner.append(el('div.enough', null,
        el('span.mk', { text: '🌙', 'aria-hidden': 'true' }), 'きょうは ここまで で じゅうぶん！ また あした あそぼう'));
      $$('.btn', actions).forEach(b => b.classList.remove('btn-accent', 'primary'));
      homeBtn.classList.add('btn-accent', 'primary');
      homeBtn.querySelector('.bl').textContent = 'きょうは おしまい';
      actions.prepend(homeBtn);
      nextLine = '今日は、ここまでで十分だよ。オレンジのボタンで、おしまいにしよう。';
    }
    actions.prepend(cueEl);
    inner.append(actions);
    if (TextbookReview.unlocked()) actions.append(act('', '📖', 'ほんを うらがえす', () => TextbookReview.open()));
    if (lap2) actions.append(act('', '🚀', '２しゅうめへ', () => Rounds.go(2)));
    holdBack(rewardSlot, actions);
    UI.show('result', { replace: true });
    cueEl.hidden = true;
    requestAnimationFrame(updateCue);
    setTimeout(updateCue, 500);
    /* A card with a name under it is a picture to a child who cannot read yet.
       The name is the reward: say it. */
    const nameOf = x => { const k = x.key || PokemonStickers.keyForName(x.emoji); return k ? stickerFor(k) : ''; };
    const gotNames = stickers.map(nameOf).filter(Boolean);
    /* one sentence for each: the recorded voice has a line per Pokémon, and a pair
       joined with「と」would need a recording for every pair there could be */
    const named = gotNames.map(n => n + 'の、シールだよ！').join('');
    const outNames = coloured.map(nameOf).filter(Boolean);
    const news = (coloured.length ? (outNames.length
          ? outNames.map(n => n + 'が、ボールから、出てきたね！').join('') : 'ボールから、出てきたね！') : '') + named
      + (stickers.some(x => x.pending) ? 'ボールに入ったよ。別の日にまたできたら、出てくるよ。' : '')
      + waiting.map(n => n + 'は、ボールの中で、待ってるよ。').join('')
      + (treasureReady ? '金のシールが全部そろったね！宝箱を開けられるよ。' : '')
      + (lapOpened ? 'シールが、全部そろったよ！２周目が、開いたよ！' : schoolOpened ? School.NEWS.say : '');
    const albumNews = r.milestone ? (r.milestone.label ? r.milestone.label + '。' : '')
      + Store.milestoneText(r.milestone.kind) + '。' : '';
    // said once a day: after that the berry is a picture the child already knows
    const berryNews = r.berryFirst ? 'きのみをもらったよ。島で、ポケモンにあげられるよ。' : '';
    lastSpoken = called + spoken + news + albumNews + berryNews + nextLine;
    Sound.say(lastSpoken, { delay: 700 });
    for (let i = 0; i < (ballVisit ? 0 : r.stars); i++) setTimeout(() => Sound.sfx.star(i), 400 + i * 260);
  }
  return { show, build, showMore, sayAgain(){ if (lastSpoken) Sound.say(lastSpoken, { delay: 0 }); } };
})();
