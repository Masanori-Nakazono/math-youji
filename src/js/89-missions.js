/* ===========================================================
   89 — きょうの さんすう ミッション: real-world missions
   =========================================================== */
'use strict';

const Missions = (() => {
  const BANK = [
    ['count', 'おうちの なかから ものを 5こ あつめよう', 'ひとつずつ ゆびを さして かぞえてみよう'],
    ['count', '3にんぶんの スプーンを もってこよう', 'ひとりに 1ぽんずつ あるかな？'],
    ['flash', 'おはじきや おかしを 5こと 2こに ならべよう', 'ぜんぶを かぞえる まえに いくつか いってみよう'],
    ['flash', 'サイコロを 3かい ふって ぱっと かずを いおう', 'てんを ひとつずつ かぞえないで みてみよう'],
    ['numeral', '1から10の すうじを いえの なかで 3つ さがそう', 'みつけた すうじを こえに だそう'],
    ['numeral', 'カレンダーで きょうの すうじを さがそう', 'おなじ すうじが ほかにも あるかな？'],
    ['seq', 'カレンダーの 1から10を じゅんばんに ゆびで たどろう', 'こんどは 10から ぎゃくに たどってみよう'],
    ['seq', 'おふろで 10から 1まで ぎゃくに かぞえよう', '0まで いえたら おしまい'],
    ['compare', 'おなじ おもちゃを 2つの ばしょに ならべよう', 'ひろげても かずは おなじか たしかめよう'],
    ['compare', 'くだものと おかしを ならべて どちらが おおいか くらべよう', '1つずつ ペアに してみよう'],
    ['ordinal', 'ぬいぐるみを 5こ ならべて まえから 3ばんめを さがそう', 'うしろからだと なんばんめ？'],
    ['ordinal', 'かぞくで ならんで みぎから 2ばんめを いおう', 'どちらから かぞえたかも はなそう'],
    ['ordinal', 'ぬいぐるみを 「つくえの うえ」「いすの した」に おいてもらおう', 'おうちのひとが いって、こどもが おくよ。こんどは こうたい'],
    ['ordinal', 'へやの なかで 「まえに 3ぽ、みぎに 2ほ」で たからさがし', 'おうちのひとが たからを かくして、ことばで あんない'],
    ['measure', 'えんぴつを 3ぼん はしを そろえて ならべよう', 'ながい じゅんに できるかな？'],
    ['measure', 'おうちのひとと、ちがう かたちの コップの みずを くらべよう', 'せが たかいだけで きめないでね'],
    ['measure', 'てのひら いくつぶんで テーブルの ながさを はかろう', 'すきまを あけないで ならべてね'],
    ['measure', 'おなじ コップ なんばいぶんか、2つの いれものの みずを くらべよう', 'おふろや だいどころで、こぼさないように そっとね'],
    ['bond', '7この おかしを 2つの おさらに わけよう', 'ちがう わけかたも できるかな？'],
    ['bond', '5この ものを みぎてと ひだりてに かくそう', 'なんこと なんこに わかれた？'],
    ['bond', 'おやつを かぞくに 1こずつ じゅんばんに くばろう', 'みんな おなじ かずに なったかな？ あまりは あった？'],
    ['ten', '10この おかしを 2にんで わけよう', '5と5 いがいの わけかたも ためそう'],
    ['ten', '10になる すうじの ペアを 3つ いおう', 'ゆびや おはじきを つかっても いいよ'],
    ['ten', 'おかしを 10こ、2こずつ おさらに わけよう', 'おさらは いくつ できた？'],
    ['add', 'おさらに 2こと 3この ものを おいて あわせよう', 'ぜんぶで いくつに なった？'],
    ['add', 'おもちゃを 1つ ふやして なんこに なったか いおう', 'ふえる まえの かずも おぼえておこう'],
    ['add', 'おうちのひとが 「ふしぎな はこ」に なろう。いれた かずより いつも 2つ おおく かえしてね', 'なんかい ためすと きまりが わかるかな？'],
    ['sub', '6この ものから 2こ かたづけよう', 'のこりを かぞえる まえに よそうしよう'],
    ['sub', 'ふたつの おさらに ものを おいて ちがいを くらべよう', '1つずつ ペアに すると いくつ あまる？'],
    ['shape', 'まるい ものを おうちで 4つ さがそう', 'おおきさや いろが ちがっても まるかな？'],
    ['shape', 'しかくと さんかくを つかって えを つくろう', 'なんの かたちを いくつ つかった？'],
    ['shape', 'おりがみを ななめに きって さんかくを 4まい つくり、ならべて かたちを つくろう', 'まわすと ちがう かたちに なるかな？'],
    ['shape', 'おうちで ころがる ものと ころがらない ものを さがそう', 'まるい ところが あるかな？ たいらな ところは？'],
    ['shape', 'あきばこや かんで たかい とうを つもう', 'ボールは どこに のせられるかな？'],
    ['shape', 'あきばこの めんを かみに なぞって かたちを うつそう', 'しかく？ まる？ さんかく？'],
    ['sort', 'おもちゃを じぶんで 2つの なかまに わけよう', 'どうして その なかまに したか おしえてね'],
    ['sort', 'おなじ ものを こんどは ちがう きまりで わけよう', 'いろ・かたち・つかいかた どれにする？'],
    ['pattern', 'スプーンと フォークで きまりの ならびを つくろう', 'つぎに くるものを おうちのひとに あててもらおう'],
    ['pattern', '3つの ものを つかって くりかえしを つくろう', 'どこから おなじ ならびが はじまる？'],
    ['clock', 'ながい はりが 6に きたら なにを するか きめよう', '「はん」の ときの はりを みよう'],
    ['clock', 'おやつの じかんを とけいで さがそう', 'みじかい はりと ながい はりを りょうほう みよう'],
    ['g1set', 'だいどころから 「まるい もの」を ぜんぶ あつめよう', 'あつめてから いくつか かぞえてね'],
    ['g1set', 'おもちゃばこから じぶんで きめた なかまを あつめよう', 'どういう なかまに したか おしえてね'],
    ['g1pair', 'おさらと コップを 1つずつ ペアに して ならべよう', 'どちらが あまった？ いくつ あまった？'],
    ['g1pair', 'かぞくの かずと おはしの かずを ペアに してみよう', 'たりない ときは あと いくつ？'],
    ['g1teen', 'おはじきを 10こ まとめて、そのあと ばらを たそう', '「10と いくつ」で いえるかな？'],
    ['g1teen', 'カレンダーで 11から 20を じゅんばんに さがそう', 'どれも 「10と いくつ」だね'],
    ['g1shiki', 'おやつを もらった ときの しきを いってみよう', '「3と 2で 5」より「3たす2は5」で いえるかな'],
    ['g1shiki', '「5ひく2」に なる おはなしを つくって みよう', 'たべた・あげた・かえった、どれでも いいよ']
  ];

  const today = () => Store.todayKey();
  const hash = s => {
    let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  };

  function forGame(gameId){
    const day = today();
    let m = Store.mission(day);
    if (m) return m;
    const pool = BANK.filter(x => x[0] === gameId);
    const src = (pool.length ? pool : BANK)[hash(day + ':' + gameId) % (pool.length || BANK.length)];
    m = { day, id: src[0] + ':' + hash(day + src[1]), gameId: src[0], text: src[1], prompt: src[2] };
    Store.recordMission(m);
    return Store.mission(day);
  }

  function yesterdayReview(){
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
      + '-' + String(d.getDate()).padStart(2, '0');
    const m = Store.mission(key);
    return m && m.done && !m.reviewed ? m : null;
  }

  let node, titleEl, promptEl, noteEl, doneBtn;
  function build(){
    if (node) return node;
    titleEl = el('h2', { text: 'きょうの さんすう ミッション' });
    promptEl = el('div.mission-main');
    noteEl = el('div.mission-note');
    doneBtn = el('button.btn.btn-accent', { type: 'button' });
    node = el('div#mission', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', {
          'aria-label': 'もどる',
          onclick(){ returnHome(); }
        }, '←'),
        titleEl),
      el('div.mission-sheet', null, mascotSVG('happy', 'talk'), promptEl, noteEl,
        el('div.mission-actions', null, doneBtn,
          el('button.btn', {
            text: 'あとで',
            onclick(){ returnHome(); }
          }))));
    return UI.register('mission', node);
  }

  /* The adult's「できた」. It went through the full adult gate — two 2-digit ×
     1-digit sums in a row, and five seconds' wait after a slip — which is the lock
     on「記録をすべて消す」, for the lightest thing an adult does all day, often with
     a pan in the other hand. So it was mostly never pressed, and the next day's
     「どうやったか」never came. A two-second press says an adult was there; a tap
     only says how. */
  const HOLD_MS = 2000;
  let holdTimer = null, holdDone = null, held = false;
  function stopHold(){
    clearTimeout(holdTimer); holdTimer = null; holdDone = null;
    if (doneBtn) doneBtn.classList.remove('holding');
  }
  function holdToConfirm(onDone){
    doneBtn.classList.add('holdbtn');
    doneBtn.style.setProperty('--hold', HOLD_MS + 'ms');
    doneBtn.onpointerdown = e => {
      e.preventDefault();
      stopHold();
      doneBtn.classList.add('holding');
      holdDone = () => { stopHold(); held = true; onDone(); };
      holdTimer = setTimeout(holdDone, HOLD_MS);
    };
    doneBtn.onpointerup = doneBtn.onpointerleave = doneBtn.onpointercancel = stopHold;
    doneBtn.onclick = () => {
      if (held){ held = false; return; }             // the click that ends a finished press
      Sound.say('おうちの人が、2秒長押ししてね。', { delay: 60 });
    };
  }
  function plainButton(onclick){
    stopHold();
    doneBtn.classList.remove('holdbtn');
    doneBtn.onpointerdown = doneBtn.onpointerup = doneBtn.onpointerleave = doneBtn.onpointercancel = null;
    doneBtn.onclick = onclick;
  }

  function open(mission){
    build();
    titleEl.textContent = 'きょうの さんすう ミッション';
    promptEl.textContent = mission.text;
    noteEl.textContent = mission.prompt;
    doneBtn.textContent = 'おうちのひとが ながおし（2びょう）';
    holdToConfirm(() => {
      Store.completeMission(mission.day);
      Sound.sfx.finish();
      returnHome();
    });
    UI.show('mission');
    Sound.say(mission.text + '。' + mission.prompt, { delay: 250 });
  }

  function openReview(mission){
    build();
    titleEl.textContent = 'きのうの ミッション';
    promptEl.textContent = mission.text;
    noteEl.textContent = 'どんな ふうに できたか、おうちのひとに おはなししよう';
    doneBtn.textContent = 'おはなし できた！';
    plainButton(() => {
      Store.reviewMission(mission.day);
      Sound.sfx.correct();
      returnHome();
    });
    UI.show('mission');
    Sound.say('昨日のミッション、どんなふうにできたかお話ししよう。', { delay: 250 });
  }

  function resultCard(gameId){
    const m = forGame(gameId || 'count');
    const b = el('button.result-mission', { type: 'button', onclick(){ open(m); } },
      el('b', { text: 'きょうの さんすう ミッション' }),
      el('span', { text: m.text }),
      el('small', { text: m.done ? 'できました！' : 'おうちのひとと やってみよう' }));
    return b;
  }

  return { forGame, yesterdayReview, open, openReview, resultCard,
           /** test seam: end a press that has started, without waiting two seconds */
           _test: { finishHold(){ if (holdDone) holdDone(); } } };
})();
