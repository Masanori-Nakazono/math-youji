/* ===========================================================
   90 — the home screen, たんけんマップ
   =========================================================== */
'use strict';

/** Back to the home screen, drawn afresh; the screen left behind is replaced, not stacked under it. */
function returnHome(){ Home.render(); UI.show('home', { replace: true }); }
/** the ← of a screen that opens from the home screen */
function backHomeBtn(){
  return el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
    onclick(){ Sound.sfx.tap(); returnHome(); } }, '←');
}

const Home = (() => {
  let node, worldsEl, starEl, dailyEl, focusEl, recommendEl, reviewEl, voiceWarnEl, shelfEl, dailiesEl, questsEl, roundsEl;
  let parentBtn, logoEl, islandBtn, kazuBtn, kazuLine, bookBtn, albumBtn;
  /* ---------- かずぴょん at the door ----------
     The home screen is a wall of written cards to a child who does not read yet,
     and it never spoke unless 🔊 was pressed. かずぴょん stands in the heading now:
     it says one thing about today, out loud, and the card it means moves. Nothing
     is hidden or reordered — every way in is where it was; this only points.

     What it says comes from what is already known (a ball waiting, today's count,
     what has not been done yet today), and the pick moves on from day to day and
     after each sitting, so the screen has something new to say when it is opened. */
  const ENOUGH_TODAY = 18;                 // the same「きょうは ここまで」the result screen uses
  let greeting = null, saidKey = '', saidHello = false, greetTimer = null;
  /** days in a row with questions answered, ending today or — first thing — yesterday */
  function daysRunning(){
    // both laps: the days in a row do not start again at 0 on entering lap 2
    const d = new Date();
    const key = () => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (!(Store.dayCount(key()) > 0)) d.setDate(d.getDate() - 1);
    let n = 0;
    for (; n < 400 && Store.dayCount(key()) > 0; n++) d.setDate(d.getDate() - 1);
    return n;
  }
  function pickGreeting(){
    /* the gate of the third lap has opened: said until it has been gone through */
    const school = School.greeting(), gate = school && $('.school-door', roundsEl);
    if (gate) return Object.assign(school, { target: gate });
    const ball = $('.ball-pick', questsEl);
    if (ball){
      const name = stickerFor(ball.dataset.ball);
      return { key: 'ball:' + ball.dataset.ball, target: ball,
        text: name + 'の ボールが まってるよ。あけに いこう！',
        say: name + 'のボールが、待ってるよ。開けにいこう！' };
    }
    /* a grown-up gave a はなまる yesterday: said the next morning, once */
    const hana = Explain.yesterday();
    if (hana) return { key: 'hanamaru:' + hana.d, target: albumBtn,
      text: 'きのう おうちのひとに おしえて あげたね。はなまる！',
      say: '昨日、おうちの人に、教えてあげたね。はなまる！' + Explain.markOf(hana.k).say + '、だって。' };
    if (Store.todayCount() >= ENOUGH_TODAY) return { key: 'enough', target: islandBtn,
      text: 'きょうは たくさん がんばったね。しまで あそぼう',
      say: '今日は、たくさん頑張ったね。おうちのボタンで、島に行って遊ぼう。' };
    const shown = b => b && !b.hidden;
    const first = shown(recommendEl) && /はじめの ぼうけん/.test(recommendEl.textContent);
    if (first) return { key: 'first', target: recommendEl,
      text: 'はじめの ぼうけんに いこう！', say: '初めの冒険に、行こう！' };
    /* its own day, or its last, comes once a year: said before the day's usual turn-about */
    const day = Seasons.special(), dayCard = day && $('.season-card[data-season="' + day.id + '"]', questsEl);
    if (dayCard) return { key: 'special:' + day.id + '@' + Store.dayNumber(), target: dayCard, text: day.text, say: day.say };
    const picks = [];
    if (shown(dailyEl) && !Store.practiceDoneToday()) picks.push({ key: 'daily', target: dailyEl,
      text: 'きょうの れんしゅうが まってるよ', say: '今日の練習が、待ってるよ。' });
    if (shown(recommendEl)){
      const rec = Diagnostic.current(), g = rec && Games.byId[rec.gameId];
      if (g) picks.push({ key: 'rec:' + g.id, target: recommendEl,
        text: 'きょうは ' + g.name + 'は どうかな？', say: '今日は、' + g.name + 'は、どうかな？' });
    }
    const spot = $('.spot-card', questsEl);
    if (spot) picks.push({ key: 'spot', target: spot,
      text: 'かずぴょんの こたえ、あってるか みて くれる？', say: 'かずぴょんの答え、合ってるか、見てくれる？' });
    if (shown(focusEl)) picks.push({ key: 'focus', target: focusEl,
      text: 'とっくんで つよく なろう！', say: '特訓で、強くなろう！' });
    /* after some questions today, the one thing on the screen that is only a game */
    const sugo = $('.sugoroku-card', questsEl);
    if (sugo && Store.sugorokuLeft() && Store.todayCount() >= 8) picks.push({ key: 'sugoroku', target: sugo,
      text: 'すごろくで あそぼう！ サイコロを ふって すすむよ', say: 'すごろくで遊ぼう！サイコロを振って、進むよ。' });
    const seasonNow = Seasons.waiting(), seasonCard = seasonNow && $('.season-card[data-season="' + seasonNow.id + '"]', questsEl);
    if (seasonCard) picks.push({ key: 'season:' + seasonNow.id, target: seasonCard,
      text: seasonNow.name + 'の イベントだよ！', say: seasonNow.name + 'の、限定シールが、もらえるよ！' });
    const teach = $('.teacher-card', questsEl);
    if (teach && Store.todayCount() >= 8) picks.push({ key: 'teacher', target: teach,
      text: 'こんどは きみが せんせい！ もんだいを だして みて', say: '今度は、きみが先生！問題を、出してみて。' });
    /* a mark went on the growth post today or yesterday */
    const mark = Store.growthMarks().filter(m => m.d >= Store.dayNumber() - 1).pop();
    if (mark) picks.push({ key: 'growth:' + mark.id, target: albumBtn,
      text: 'せいくらべに しるしが ついたよ。アルバムで みてね',
      say: '背比べの柱に、しるしがついたよ。アルバムで、見てね。' });
    /* after some sitting still: the one card where the whole body counts */
    const mv = $('.move-card', questsEl);
    if (mv && Store.todayCount() >= 8) picks.push({ key: 'move', target: mv,
      text: 'たいこに あわせて からだで かぞえよう！', say: '太鼓に合わせて、体で数えよう！' });
    if (Store.berries() > 0) picks.push({ key: 'berry', target: islandBtn,
      text: 'きのみが あるよ。しまで ポケモンに あげよう', say: '木の実があるよ。おうちのボタンで島に行って、ポケモンにあげよう。' });
    /* a Pokémon is out of its ball and none has been brought along yet: the
       companion is chosen in the book, and nothing on this screen said so */
    if (!Store.buddy() && Store.islandFriends() > 0) picks.push({ key: 'buddy', target: bookBtn,
      text: 'シールブックで あいぼうを えらぼう！',
      say: 'シールブックで、あいぼうを選ぼう。一緒に、問題に行けるよ。' });
    if (!picks.length) return { key: 'map', target: $('.gamecard:not(.locked)', worldsEl),
      text: 'すきな あそびを えらんでね', say: '好きな遊びを、選んでね。' };
    /* a different one tomorrow, and the next one along after each sitting today */
    const g = picks[(Store.dayNumber() + Math.floor(Store.todayCount() / 5)) % picks.length];
    return Object.assign({}, g, { key: g.key + '@' + Store.dayNumber() });
  }
  function hello(){
    const h = new Date().getHours();
    const hi = h < 4 ? 'こんばんは' : h < 11 ? 'おはよう' : h < 18 ? 'こんにちは' : 'こんばんは';
    const n = daysRunning();
    return hi + '！' + (Store.name ? Store.name + '、' : '')
      + (n >= 2 ? n + '日、続けて来てくれたね。' : '');
  }
  function point(){
    $$('.kazu-points', node).forEach(x => x.classList.remove('kazu-points'));
    const t = greeting && greeting.target;
    if (!t) return;
    void t.offsetWidth;                    // so pressing かずぴょん again moves the card again
    t.classList.add('kazu-points');
  }
  function renderGreeting(){
    greeting = pickGreeting();
    kazuLine.textContent = greeting.text;
    kazuBtn.setAttribute('aria-label', 'かずぴょん：' + greeting.text);
    point();
    /* Said once the home screen is really up, and only when there is something new
       to say: coming back from a look at the sticker book does not repeat it. */
    clearTimeout(greetTimer);
    // a line already being said here (the lap change announces itself) is heard out first
    greetTimer = setTimeout(() => Sound.afterSpeech(() => greetNow()), 420);
  }
  /** Says the line if it has not been said. `again` is かずぴょん being pressed. */
  function greetNow(again){
    if (!greeting || UI.currentName() !== 'home') return false;
    if (!again && greeting.key === saidKey) return false;
    const line = (saidHello ? '' : hello()) + greeting.say;
    saidKey = greeting.key; saidHello = true;
    const t = greeting.target;
    if (t && t.scrollIntoView && !again) t.scrollIntoView({ block: 'nearest' });
    point();
    Sound.say(line, { delay: again ? 40 : 260 });
    return true;
  }
  /* The companion waits beside the logo. Tapping it is not a way in to anything:
     it hops and says its name, which is what a child does with it first. */
  function renderBuddy(){
    const old = $('.home-buddy', logoEl);
    if (old) old.remove();
    const b = Buddy.info();
    if (!b) return;
    const img = Buddy.node('home-buddy-img');
    const hearts = Buddy.bond(b.key).hearts;
    logoEl.append(el('button.home-buddy', { type: 'button', dataset: { hearts: String(hearts) },
      'aria-label': 'あいぼうの ' + b.name + '。なかよし ハート ' + hearts + 'こ',
      onclick(){ Sound.sfx.tap(); Buddy.hop(img); Buddy.floatHeart(img); Sound.say(b.name + '！', { delay: 40 }); } },
      img, Buddy.meter(b.key, 'at-home')));
  }

  function updateVoiceWarning(){
    if (!voiceWarnEl) return;
    voiceWarnEl.hidden = !Sound.voiceOn || Sound.hasVoice;
    voiceWarnEl.textContent = voiceWarnEl.hidden ? ''
      : 'よみあげる こえが みつかりません。おうちの ひとと せっていを みてね。';
  }
  window.addEventListener('kazu-voices-changed', updateVoiceWarning);

  function build(){
    if (node) return node;
    starEl   = el('span', { text: '0' });
    worldsEl = el('div.worlds');
    dailyEl  = el('button.daily', { type: 'button', onclick(){ Sound.sfx.tap(); Session.startDaily(10); } });
    // render() gives it its one onclick: a second one here started the level twice
    recommendEl = el('button.daily.recommended', { type: 'button' });
    reviewEl = el('button.daily.reviewmission', { type: 'button', hidden: true });
    voiceWarnEl = el('div.voice-warning', {
      hidden: true, role: 'status', 'aria-live': 'polite'
    });
    node = el('div#home', null,
      el('div.home-head', null,
        logoEl = el('h1.logo', null,
          el('span.k', { text: 'かず' }), el('span.n', { text: 'の' }), el('span.b', { text: 'ぼうけん' })),
        kazuBtn = el('button.home-kazu', { type: 'button',
          onclick(){ Sound.sfx.tap(); greetNow(true); } },
          mascotSVG('happy', 'talk'), kazuLine = el('span.home-kazu-line')),
        el('div.spacer'),
        el('div.starcount', null, starSVG(true), starEl),
        speakBtn(homeSpeech),
        bookBtn = el('button.btn.btn-round', { 'aria-label': 'シールブック', title: 'シールブック',
          onclick(){ Sound.sfx.tap(); Book.open(); } }, '📖'),
        albumBtn = el('button.btn.btn-round', { 'aria-label': 'できたアルバム', title: 'できたアルバム',
          onclick(){ Sound.sfx.tap(); ProgressAlbum.open(); } }, '📒'),
        islandBtn = el('button.btn.btn-round', { 'aria-label': 'じぶんの しま', title: 'じぶんの しま',
          onclick(){ Sound.sfx.tap(); StickerWorld.open(); } }, '🏡'),
        parentBtn = el('button.btn.btn-round', { 'aria-label': 'おうちのかたへ', title: 'おうちのかたへ',
          onclick(){ Sound.sfx.tap(); Parent.open(); } }, '👤')));
    /* きょうの れんしゅう reviews everything the child has unlocked, which means a
       single weak fact comes round about once a fortnight. This is the aimed set:
       three or four facts, ten questions, each fact several times. */
    focusEl = el('button.daily.focusset', { type: 'button', hidden: true });
    shelfEl = el('button.shelf', { type: 'button',
      onclick(){ Sound.sfx.tap(); Book.open(); } });
    /* The door to 1ねんせい used to have a progress banner of its own down here.
       It said what the locked cards on the map already say, and between it and the
       sticker shelf the map itself was the smallest thing on its own screen. The
       padlocked cards in the 1ねんせい world carry the message now. */
    /* Daily banners share one row on iPad and two columns on narrow screens. */
    dailiesEl = el('div.dailies', null, recommendEl, dailyEl, reviewEl, focusEl);
    questsEl = el('div.home-quests');
    roundsEl = el('div.home-rounds');
    /* Only the heading stays fixed. The lap controls and the extra entry cards
       scroll with the map, so unlocking more activities cannot squeeze it to
       nothing. The day's way in — いまの おすすめ, きょうの れんしゅう — comes
       before the small adventures: with eleven cards above it, おすすめ was the
       last thing on the first screen and the map started below the fold.
       Nothing is taken away; only the order changed. */
    node.append(el('div.home-content', null, voiceWarnEl, roundsEl, dailiesEl, questsEl, worldsEl, shelfEl));
    return UI.register('home', node);
  }

  /* The banners are the day's way in, and they were told apart only by their
     words: every one carried the same rabbit, and on a busy day even that went.
     Each has a picture of its own now, and 🔊 reads out which ones are up. */
  const BANNER_ICON = { recommend: '🗺️', first: '🧭', daily: '📅', review: '💬', focus: '🎯' };
  function homeSpeech(){
    const names = [recommendEl, dailyEl, reviewEl, focusEl]
      .filter(b => b && !b.hidden).map(b => ($('.t', b) || {}).textContent).filter(Boolean);
    const balls = Session.dueChecks().length ? 'ボールが待っているよ。ボールを押して、開けにいこう。' : '';
    const spot = Session.canSpot() ? '虫眼鏡のボタンは、かずぴょんの間違い探しだよ。' : '';
    const sugo = Seasons.homeSpeech()
      + ($('.sugoroku-card', questsEl) ? 'サイコロのボタンは、すごろくだよ。' : '')
      + ($('.teacher-card', questsEl) ? '先生のボタンは、きみが問題を出す遊びだよ。' : '');
    return 'いまは'+Store.round()+'周目だよ。地図も本も、この周の記録で遊べるよ。' + balls + '上のボタンから選んでね。' + names.join('、') + '。' + spot + sugo + '下の地図から、好きな遊びも選べるよ。';
  }

  /* 「ボールを あけに いこう」: one button per ball that can be opened today. Each
     starts that level's three check questions on their own (Session.startCheck). */
  const BALLS_SHOWN = 4;
  function ballCard(){
    const due = Session.dueChecks();
    if (!due.length) return null;
    const row = el('div.ball-picks');
    due.slice(0, BALLS_SHOWN).forEach(key => {
      const name = stickerFor(key);
      row.append(el('button.ball-pick', { type: 'button', dataset: { ball: key },
        'aria-label': name + 'の ボールを あける',
        onclick(){ Sound.sfx.tap(); Session.startCheck(key); } },
        el('span.pokeball', { 'aria-hidden': 'true' }),
        el('span.name', { text: name }),
        el('span.go', { text: '▶', 'aria-hidden': 'true' })));
    });
    return el('section.home-quest.ball-quest', { 'aria-label': 'ボールを あけに いこう' },
      el('div.quest-title', null, el('span.pokeball.mini', { 'aria-hidden': 'true' }),
        el('span', { text: 'ボールを あけに いこう' }),
        due.length > BALLS_SHOWN ? el('small', { text: 'あと ' + (due.length - BALLS_SHOWN) + 'こ' }) : null), row);
  }

  /* 「かずぴょんの まちがい さがし」: the one place the child is not the one being
     asked. It only appears once there is a level かずぴょん can answer questions from. */
  function spotCard(){
    if (!Session.canSpot()) return null;
    return el('button.home-quest.adventure-card.spot-card', { type: 'button',
      'aria-label': 'かずぴょんの まちがい さがし',
      onclick(){ Sound.sfx.tap(); Session.startSpot(); } },
      el('span.icon', { text: '🔍', 'aria-hidden': 'true' }),
      el('span.copy', null, el('b', { text: 'かずぴょんの まちがい さがし' }),
        el('small', { text: 'あってるか みて あげよう　5もん' })),
      el('span.arrow', { text: '▶', 'aria-hidden': 'true' }));
  }

  function gameCard(g){
    /* These used to count "levels with any star at all", so three scraped passes
       looked exactly like three perfect ones — and did not match the 3/9 the
       parent page showed for the same child. Same arithmetic on both screens now. */
    const earned = Store.gameStars(g.id, g.levels.length);
    const max = g.levels.length * 3;
    /* The three home stars are a rounded summary, so ★★★ can also mean a game
       whose levels are ★3・★2・★3.  Stars therefore cannot say whether there is
       another sticker to earn.  The gold frame uses the shelf itself as the
       source of truth: every level must have both its clear and gold sticker. */
    const collected = g.levels.every((lv, i) =>
      Store.hasSticker(g.id + ':' + i) && Store.hasSticker(g.id + ':' + i + ':g'));
    const done = earned === 0 ? 0 : Math.max(1, Math.round((earned / max) * 3));
    const st = el('div.st');
    for (let i = 0; i < 3; i++) st.append(starSVG(i < done));
    return el('button.gamecard' + (collected ? '.collected' : ''), {
      type: 'button', title: g.name + '　★ ' + earned + '/' + max
        + (collected ? '　シール ぜんぶ ゲット' : '　まだ シールが あるよ'),
      onclick(){
        Sound.sfx.tap();
        Levels.render(g);
        UI.show('levels');
        // the child picked a picture; say the name of what they picked
        Sound.say(Levels.speech(), { delay: 120 });
      }
    },
      el('div.ico' + (/[➕➖🔗🧮]/u.test(g.ico) ? '.inky' : ''), { text: g.ico }),
      el('div.nm', { text: g.name }),
      st,
      collected ? el('div.collectmark', {
        text: '👑', 'aria-label': 'シール ぜんぶ ゲット'
      }) : null);
  }

  /* Locked cards explain the preparation for this particular classroom game,
     with named routes to the relevant lessons. */
  function lockedCard(g){
    return el('button.gamecard.locked', {
      type: 'button', title: g.name + '　' + Progress.unlockHint(g),
      onclick(){
        Sound.sfx.tap();
        G1Preparation.open(g);
      }
    },
      el('div.ico' + (/[➕➖🔗🧮]/u.test(g.ico) ? '.inky' : ''), { text: g.ico }),
      el('div.nm', { text: g.name }),
      el('div.lockhint', { text: Progress.pathProgress(g).got + '／' + Progress.pathProgress(g).total }),
      el('div.lockmark', { text: '🔒' }));
  }

  /** one of the day's banners: its picture, what it is, one line about it, and ▶ */
  function fillBanner(banner, icon, title, line, go){
    banner.append(
      el('div.ico', { text: BANNER_ICON[icon], 'aria-hidden': 'true' }),
      el('div.grow', null, el('div.t', { text: title }), el('div.s', { text: line })),
      el('div.go', { text: go || '▶' }));
  }

  let drawnDay = null;                    // the day the screen was last drawn on
  function render(){
    build();
    drawnDay = Store.dayNumber();
    clear(roundsEl); roundsEl.append(Rounds.switcher());
    renderBuddy();
    starEl.textContent = String(Store.totalStars());
    /* A quiet mark for the adult, on the button only they press. The child sees a
       dot; the parent sees that the records have not been written out in a month.
       Nothing on the child's half of the screen changes, and nothing is spoken. */
    /* ...and the same dot when the records are not being kept at all (a full iPad,
       a private window): that was said only on the parent page, which nobody had a
       reason to open. */
    const due = Store.backupDue() || !Store.persists;
    parentBtn.classList.toggle('due', !!due);
    parentBtn.setAttribute('title', !Store.persists ? 'おうちのかたへ（記録が保存できていません）'
      : due ? 'おうちのかたへ（記録の書き出しを おすすめします）' : 'おうちのかたへ');
    const n = Store.todayCount(), streak = Store.streak();
    const practiceDone = Store.practiceDoneToday();
    const firstRun = Store.round() === 1 && Diagnostic.shouldRun();
    const rec = Diagnostic.current();
    const recGame = rec && Games.byId[rec.gameId];
    clear(recommendEl);
    recommendEl.hidden = !recGame;
    if (recGame){
      const lv = recGame.levels[rec.levelIndex] || recGame.levels[0];
      if (firstRun) fillBanner(recommendEl, 'first', 'はじめの ぼうけん', '10もんで ぴったりの はじまりを みつけよう');
      else fillBanner(recommendEl, 'recommend', 'いまの おすすめ', recGame.name + '　《' + lv.t + '》');
      recommendEl.onclick = () => {
        Sound.sfx.tap();
        if (firstRun) Session.startDiagnostic(); else Diagnostic.startRecommended();
      };
    }
    updateVoiceWarning();
    if (!voiceWarnEl.hidden){
      Sound.probeVoice(3000).then(ok => {
        if (ok){ voiceWarnEl.hidden = true; voiceWarnEl.textContent = ''; }
      });
    }
    const review = Missions.yesterdayReview();
    reviewEl.hidden = !review;
    if (review){
      clear(reviewEl);
      fillBanner(reviewEl, 'review', 'きのうの ミッション', 'どんな ふうに できたか おはなししよう');
      reviewEl.onclick = () => Missions.openReview(review);
    }
    const learnedCount = Games.list.reduce((n, g) => n + g.levels.filter((lv, i) => Store.introduced(g.id, i)).length, 0);
    dailyEl.hidden = learnedCount === 0;
    clear(dailyEl);
    dailyEl.classList.toggle('done', practiceDone);
    if (practiceDone) fillBanner(dailyEl, 'daily', 'きょうの れんしゅう おわり！', `${n}もん がんばったね　･　${streak}にち れんぞく`, '🎉');
    else fillBanner(dailyEl, 'daily', 'きょうの れんしゅう', 'あそんだ もんだいから 10もん でるよ');

    const weak = Store.weakFacts(4);
    focusEl.hidden = weak.length < 2;      // one wobbly fact is not a practice set
    if (!focusEl.hidden){
      clear(focusEl);
      // 「にがて」is a word for the parent page: to a five-year-old it is a verdict
      fillBanner(focusEl, 'focus', 'とっくん', weak.slice(0, 2).map(w => w.label).join('　･　')
        + (weak.length > 2 ? '　ほか' : ''));
      focusEl.onclick = () => { Sound.sfx.tap(); Session.startFocus(weak.map(w => w.key), { n: 10 }); };
    }

    /* The prize choice is a separate, picture-led entry point.  It must not be
       squeezed into the four daily banners: those are routines, while this is a
       child's choice of what to do next.  The short adventure sits alongside it
       because it answers a different moment — "I want to try, but this is hard." */
    clear(questsEl);
    /* Balls waiting from an earlier day come first: they are the one thing on this
       screen that was not here yesterday, and nothing used to say they were waiting. */
    [
      ballCard(),
      Seasons.homeCard(),              // while a season is on
      TextbookReview.homeCard(),
      TransferAdventure.homeCard(),
      StickerMissions.homeCard(),
      FirstSteps.homeCard(),
      Adventures.homeCard(),
      spotCard(),
      Sugoroku.homeCard(),
      Teacher.homeCard(),
      Move.homeCard()
    ].forEach(card => { if (card) questsEl.append(card); });     // null when it has nothing to offer today
    questsEl.hidden = !questsEl.childElementCount;

    const got = Store.data.stickers;
    clear(shelfEl);
    const strip = el('div.strip');
    if (got.length){
      got.slice(-16).reverse().forEach(k => strip.append(el('span' + (Store.isPending(k) ? '.pending' : ''), null,
        TransferAdventure.artwork(k) || PokemonStickers.artwork(k, { rarity: false }))));
    } else {
      strip.append(el('span.empty', { text: 'レベルを クリアすると シールが たまるよ' }));
    }
    /* The shelf also shows how many classroom games have opened, giving the
       child a reason to keep collecting alongside the locked cards on the map. */
    const classroom = Games.list.filter(g => Progress.stageOf(g) === 'g1');
    const openCount = classroom.filter(stageOpen).length;
    shelfEl.classList.toggle('nearly', openCount > 0 && openCount < classroom.length);
    const sub = el('small', { text: '1ねんせいの あそび ' + openCount + '／' + classroom.length
      + (openCount < classroom.length ? '　じゅんびを みよう' : '　ぜんぶ ひらいたよ') });
    shelfEl.append(
      el('span.bk', { text: '📖' }),
      el('div.lbl', null, 'シール ' + Store.stickerCount() + 'まい', sub),
      strip);

    /* how many banners share the row decides how much of each one fits: with three
       or four up, the mascot's width is worth more to the name than the mascot is */
    const shown = [...dailiesEl.children].filter(c => !c.hidden).length;
    dailiesEl.className = 'dailies n' + shown;

    clear(worldsEl);
    WORLDS.forEach(w => {
      const games = Games.list.filter(g => g.world === w.id);
      if (!games.length) return;
      const grid = el('div.gamegrid');
      const shut = games.every(g => !stageOpen(g));
      games.forEach(g => grid.append(stageOpen(g) ? gameCard(g) : lockedCard(g)));
      // the new games (はかる・いろいた・わける・はこ・すすめ・トンネル): cards at the
      // end of the world, not its games
      if (!shut) Labs.mapCards(w.id).forEach(c => grid.append(c));
      // the world's own name already says 1ねんせい; a second badge saying it again
      // only takes the room the name needs to stay on one line
      worldsEl.append(el('div.world' + ((w.stage || 'pre') !== 'pre' ? '.newstage' : '')
        + (shut ? '.shut' : ''),
        { style: { '--wc': w.color } },
        el('div.world-heading', null,
          el('h3', null, el('span.chip', { text: w.name }),
            el('span.sub', { text: shut ? 'じゅんびが できると ひらくよ' : w.sub })),
          Treasures.card(w.id)), grid));
    });
    renderGreeting();
  }
  return { build, render,
    get drawnDay(){ return drawnDay; },
    /** what かずぴょん has to say right now, and the card it points at */
    get greeting(){ return greeting ? { key: greeting.key, text: greeting.text, target: greeting.target } : null; },
    greetNow };
})();
