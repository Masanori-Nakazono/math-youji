/* ===========================================================
   90 — shell screens: title, home, levels, result, sticker book, parents
   =========================================================== */
'use strict';

/** 🔊 in a title bar. A five-year-old does not read the screen's words yet; this
    says what the screen is for, out loud, whenever they want it again. */
function speakBtn(text){
  return el('button.btn.btn-round.speakbtn', { type: 'button', 'aria-label': 'よみあげる', title: 'よみあげる',
    onclick(){ Sound.sfx.tap(); Sound.say(typeof text === 'function' ? text() : text, { delay: 60 }); } }, '🔊');
}

/* ---------------------------------------------------------- TITLE */
const Title = (() => {
  let node, starting = false;
  function build(){
    if (node) return node;
    const logo = el('h1.big', null,
      el('span', { text: 'か', style: { color: 'var(--c-red)' } }),
      el('span', { text: 'ず', style: { color: 'var(--c-orange)' } }),
      el('span', { text: 'の', style: { color: 'var(--c-green)' } }),
      el('span', { text: 'ぼ', style: { color: 'var(--c-blue)' } }),
      el('span', { text: 'う', style: { color: 'var(--c-purple)' } }),
      el('span', { text: 'けん', style: { color: 'var(--c-pink)' } }));
    const start = el('button.btn.btn-accent', {
      text: 'はじめる',
      onclick(){
        if (starting) return;
        starting = true;
        Sound.unlock();
        Sound.sfx.unlockSfx();
        Sound.say('数の冒険へ、ようこそ！', { delay: 260 });
        Sound.probeVoice(1200).then(hasVoice => {
          starting = false;
          if (Sound.voiceOn && !hasVoice){
            Home.render();
            UI.show('home', { replace: true });
          } else if (Store.round() === 2){
            Home.render(); UI.show('home', {replace:true});
          } else if (!Store.data.orientation) Orientation.open();
          else if (Diagnostic.shouldRun()) Session.startDiagnostic();
          else {
            Home.render();
            UI.show('home', { replace: true });
          }
        });
      }
    });
    node = el('div#title', null,
      mascotSVG('happy', 'talk'),
      logo,
      /* A five-year-old being called by name is not decoration — it is the
         difference between「アプリを開いた」and「わたしの ぼうけん」. The field was in
         Store from the first version, validated in every backup, and read by
         nothing. */
      el('div.tag', { text: Store.name
        ? Store.name + 'の ぼうけん、はじまるよ'
        : Progress.g1Open()
        ? 'しょうがっこう 1ねんせいの もんだいも あるよ'
        : 'しょうがっこうへ いく まえに　さんすうの ちからを あそんで つける' }),
      start,
      el('div.foot', { text: 'おと が でます。iPad は よこむき が おすすめ です' }));
    return UI.register('title', node);
  }
  return { build };
})();

/* ---------------------------------------------------------- FIRST USE */
const Orientation = (() => {
  let node, card, dots, next, step = 0;
  const pages = [
    { icon: '👆', text: 'えや すうじを タップして えらぶよ', say: '絵や数字を、タップして選ぶよ。' },
    { icon: '🔊', text: 'わからない ときは スピーカーを おして きいてね', say: '分からない時は、スピーカーを押して聞いてね。' },
    { icon: '🧩', text: 'さいしょは みて、つぎは いっしょに やってみよう', say: '最初は見て、次はいっしょにやってみよう。' }
  ];
  function build(){
    if (node) return node;
    card = el('div.guidecard');
    dots = el('div.stepdots');
    next = el('button.btn.btn-accent', { type: 'button', onclick(){
      Sound.sfx.tap();
      if (step < pages.length - 1){ step++; render(); }
      else { Store.completeOrientation(); Session.startDiagnostic(); }
    } });
    node = el('div#orientation', null, mascotSVG('happy', 'talk'),
      el('h1.welcome', { text: 'あそびかた' }), card, dots, next);
    return UI.register('orientation', node);
  }
  function render(){
    const p = pages[step];
    clear(card); clear(dots);
    card.append(el('div.guideicon', { text: p.icon }), el('div.guidetext', { text: p.text }),
      el('button.btn.btn-ghost', { type: 'button', onclick(){ Sound.sfx.tap(); Sound.say(p.say, { delay: 0 }); } }, '🔊 きく'));
    pages.forEach((x, i) => dots.append(el('span' + (i === step ? '.on' : ''))));
    next.textContent = step === pages.length - 1 ? 'ぼうけんを はじめる' : 'つぎへ';
    Sound.say(p.say, { delay: 180 });
  }
  // shown first: changing screens hushes the voice, and the first page was silent
  function open(){ build(); step = 0; UI.show('orientation', { replace: true }); render(); }
  return { build, open };
})();

/* ---------------------------------------------------------- CLASSROOM PREPARATION */
const G1Preparation = (() => {
  let node, heading, list, active = null;
  function speech(){
    if (!active) return '';
    const needed = Progress.preparation(active).filter(p => !p.ready);
    return active.name + 'の準備だよ。' + (needed.length
      ? 'この遊びから始めよう。' + needed.map(p => p.game.name + '、レベル' + (p.levelIndex + 1) + '、' + p.game.levels[p.levelIndex].t).join('。')
      : '準備ができたね。一年生の遊びに進めるよ。');
  }
  function build(){
    if (node) return;
    heading = el('h2'); list = el('div.g1-preparation-list');
    node = el('div#g1-preparation', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', { type:'button', 'aria-label':'ホームに もどる',
          onclick(){ Sound.sfx.tap(); Home.render(); UI.show('home'); } }, '←'),
        heading, speakBtn(speech)),
      el('p.g1-preparation-note', { text:'この あそびの じゅんびを しよう。できている あそびには ✓ が つくよ' }), list);
    UI.register('g1-preparation', node);
  }
  function open(game){
    build(); active = game; heading.textContent = game.name + 'の じゅんび'; clear(list);
    Progress.preparation(game).forEach(p => {
      const lv = p.game.levels[p.levelIndex];
      list.append(el('button.btn.preparation-level', { type:'button',
        dataset:{ game:p.game.id, level:String(p.levelIndex) },
        'aria-label':p.game.name + '、レベル' + (p.levelIndex + 1) + '、' + lv.t + (p.ready ? '、じゅんび できた' : '、あそびに いく'),
        onclick(){
          Sound.sfx.tap();
          if (levelOpen(p.game, p.levelIndex)){
            if (p.game.intro !== false && !Store.introduced(p.game.id, p.levelIndex)) FirstSteps.open(p.game, p.levelIndex);
            else Session.startLevel(p.game, p.levelIndex);
          } else { Levels.render(p.game); UI.show('levels'); Sound.say('まず、前のレベルから遊ぼう。' + Levels.speech(), { delay:120 }); }
        }
      }, el('span', {text:p.game.ico}), el('span.copy', null,
        el('b', {text:p.game.name}), el('small', {text:'レベル ' + (p.levelIndex + 1) + '　' + lv.t})),
        el('span', {text:p.ready ? '✓ じゅんび できた' : '▶'})));
    });
    if (stageOpen(game)) list.append(el('button.btn.btn-accent', { type:'button', text:'🎓 ' + game.name + 'で あそぶ',
      onclick(){ Sound.sfx.tap(); Levels.render(game); UI.show('levels'); Sound.say(Levels.speech(), {delay:120}); } }));
    UI.show('g1-preparation'); Sound.say(speech(), {delay:180});
  }
  return { open, speech };
})();

/* ---------------------------------------------------------- HOME */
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
      recommendEl.append(
        el('div.ico', { text: firstRun ? BANNER_ICON.first : BANNER_ICON.recommend, 'aria-hidden': 'true' }),
        el('div.grow', null,
          el('div.t', { text: firstRun ? 'はじめの ぼうけん' : 'いまの おすすめ' }),
          el('div.s', { text: firstRun
            ? '10もんで ぴったりの はじまりを みつけよう'
            : recGame.name + '　《' + lv.t + '》' })),
        el('div.go', { text: '▶' }));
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
      reviewEl.append(
        el('div.ico', { text: BANNER_ICON.review, 'aria-hidden': 'true' }),
        el('div.grow', null,
          el('div.t', { text: 'きのうの ミッション' }),
          el('div.s', { text: 'どんな ふうに できたか おはなししよう' })),
        el('div.go', { text: '▶' }));
      reviewEl.onclick = () => Missions.openReview(review);
    }
    const learnedCount = Games.list.reduce((n, g) => n + g.levels.filter((lv, i) => Store.introduced(g.id, i)).length, 0);
    dailyEl.hidden = learnedCount === 0;
    clear(dailyEl);
    dailyEl.classList.toggle('done', practiceDone);
    dailyEl.append(
      el('div.ico', { text: BANNER_ICON.daily, 'aria-hidden': 'true' }),
      el('div.grow', null,
        el('div.t', { text: practiceDone ? 'きょうの れんしゅう おわり！' : 'きょうの れんしゅう' }),
        el('div.s', { text: practiceDone
          ? `${n}もん がんばったね　･　${streak}にち れんぞく`
          : 'あそんだ もんだいから 10もん でるよ' })),
      el('div.go', { text: practiceDone ? '🎉' : '▶' }));

    const weak = Store.weakFacts(4);
    focusEl.hidden = weak.length < 2;      // one wobbly fact is not a practice set
    if (!focusEl.hidden){
      clear(focusEl);
      focusEl.append(
        el('div.ico', { text: BANNER_ICON.focus, 'aria-hidden': 'true' }),
        el('div.grow', null,
          // 「にがて」is a word for the parent page: to a five-year-old it is a verdict
          el('div.t', { text: 'とっくん' }),
          el('div.s', { text: weak.slice(0, 2).map(w => w.label).join('　･　')
                              + (weak.length > 2 ? '　ほか' : '') })),
        el('div.go', { text: '▶' }));
      focusEl.onclick = () => { Sound.sfx.tap(); Session.startFocus(weak.map(w => w.key), { n: 10 }); };
    }

    /* The prize choice is a separate, picture-led entry point.  It must not be
       squeezed into the four daily banners: those are routines, while this is a
       child's choice of what to do next.  The short adventure sits alongside it
       because it answers a different moment — "I want to try, but this is hard." */
    clear(questsEl);
    /* Balls waiting from an earlier day come first: they are the one thing on this
       screen that was not here yesterday, and nothing used to say they were waiting. */
    const balls = ballCard();
    if (balls) questsEl.append(balls);
    // the time of year's card, while its season is on
    const season = Seasons.homeCard();
    if (season) questsEl.append(season);
    const textbook = TextbookReview.homeCard();
    if (textbook) questsEl.append(textbook);
    const transfer = TransferAdventure.homeCard();
    if (transfer) questsEl.append(transfer);
    const stickerQuest = StickerMissions.homeCard();
    const adventure = Adventures.homeCard();
    const firstStep = FirstSteps.homeCard();
    if (stickerQuest) questsEl.append(stickerQuest);
    if (firstStep) questsEl.append(firstStep);
    if (adventure) questsEl.append(adventure);
    const spot = spotCard();
    if (spot) questsEl.append(spot);
    const sugoroku = Sugoroku.homeCard();
    if (sugoroku) questsEl.append(sugoroku);
    const teacher = Teacher.homeCard();
    if (teacher) questsEl.append(teacher);
    const move = Move.homeCard();
    if (move) questsEl.append(move);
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

/* ---------------------------------------------------------- LEVELS */
const Levels = (() => {
  let node, titleEl, listEl, chestEl, game = null;
  function build(){
    if (node) return node;
    titleEl = el('h2');
    listEl  = el('div.levels');
    chestEl = el('div.level-treasure');
    node = el('div#levels', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', { 'aria-label': 'もどる',
          onclick(){ Sound.sfx.tap(); Home.render(); UI.show('home', { replace: true }); } }, '←'),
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

/* ---------------------------------------------------------- RESULT */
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
    // 「やったね」 and 「やったね、みおちゃん」 are not the same sentence to a five-year-old
    const called = Store.name && r.stars >= 2 && r.mode !== 'diagnostic' && !ballVisit
      ? Store.name + '、' : '';
    /* A run that earned nothing is not shown three empty stars, a sad face and
       「8もん中 2もん」: that is a verdict. It is shown that the child got to the end.
       The count is for a run good enough to be proud of; the parent page has the rest. */
    const tried = ballVisit ? !ballOut : r.mode !== 'diagnostic' && !spotVisit && r.stars === 0;
    inner.append(
      mascotSVG(tried ? 'happy' : 'cheer', tried ? 'talk' : 'cheer'),
      r.mode === 'diagnostic'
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
        : UI.stars(r.stars, true),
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
    let toDoor = null;
    if ((stickers.length || coloured.length) && !r.unlockedG1){
      const waitingGames = Games.list.filter(g => Progress.stageOf(g) === 'g1' && !stageOpen(g));
      waitingGames.sort((a,b) => {
        const pa = Progress.pathProgress(a), pb = Progress.pathProgress(b);
        return pb.got / pb.total - pa.got / pa.total;
      });
      if (waitingGames.length){
        const g = waitingGames[0], path = Progress.pathProgress(g);
        toDoor = el('button.btn.stagenext', { type:'button',
          onclick(){ Sound.sfx.tap(); G1Preparation.open(g); } },
          el('span', {text:'🎓'}), el('span', {text:g.name + 'の じゅんび ' + path.got + '／' + path.total}));
      }
    }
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
    if (r.bond && r.bond.key){
      const b = Buddy.bond(r.bond.key), info = PokemonStickers.owned(r.bond.key);
      /* in the part that scrolls, so it goes up with the heading it stands beside:
         left on the screen, it stayed put over the sticker and the words below */
      inner.append(el('div.bond-news' + (r.bond.grew ? '.grew' : ''), null,
        el('img', { src: info.image, alt: '', draggable: 'false' }),
        Buddy.meter(r.bond.key),
        el('span.bond-text', { text: r.bond.grew ? Buddy.grewLine(r.bond.name, r.bond.grew)[0]
          : b.full ? r.bond.name + 'と だいの なかよし！'
          : 'あと ' + b.left + 'もんで ハートが ふえるよ' })));
    }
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
    const home = () => { Sound.sfx.tap(); Home.render(); UI.show('home', { replace: true }); };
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
    /* everything under the Pokémon waits its turn; what must be read now does not */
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

/* ---------------------------------------------------------- STICKER BOOK */
const Book = (() => {
  let node, grid, count, missing, headEl, detailEl, detailSpeech = '';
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
    detailEl.hidden = false;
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
    detailEl.hidden = false;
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
        el('button.btn.btn-ghost.btn-round', { 'aria-label': 'もどる',
          onclick(){ Sound.sfx.tap(); Home.render(); UI.show('home', { replace: true }); } }, '←'),
        headEl = el('h2'), speakBtn(() => speech())),
      grid,
      detailEl = el('div.book-detail', { hidden: true,
        onclick(e){ if (e.target === detailEl){ Sound.hush(); closeDetail(); } } }));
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
