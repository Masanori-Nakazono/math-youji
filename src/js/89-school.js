/* ===========================================================
   89 — しょうがっこうの さんすう: the third lap
   =========================================================== */
'use strict';

/* The first half-year of 1年生の さんすう, in the order of the textbook (東京書籍),
   opened by the second lap's 156 stickers. One lesson brings one classmate: an empty
   classroom of forty desks fills up, ten to a row, and forty is also the largest
   number the half-year reaches.

   A lesson is nine questions: じゅんび (2, what this lesson stands on), やってみよう
   (1, tried before it is taught), みつけた (1), れんしゅう (4, the help fading from
   picture to numbers), つかってみよう (1). Only the last five are counted: three of
   them right first time and alone put the classmate in its ball, two of three on
   another day seat it, five of five seat it at once.

   What is new here is the step down. A miss in じゅんび brings two easier questions
   and one more try. A third miss in the counted part brings two questions from one
   step below and then *the same question again* — the missing piece is handed over,
   the climbing is still the child's. Only once per question; after that the hand
   shows which one, and pressing it is the child's.

   Nothing here touches the first two laps: the record is `school` (02-store.js), it
   is not in Games.list, and Store.round() stays 1 or 2. The lessons themselves are in
   89-schoolunits.js, the question boards in 89-schoolkit.js (units 1 and 2), 89-schoolsums.js
   (3 and 4), 89-schoolmeasure.js (5 and 6), 89-schooltens.js (7), 89-schooltime.js (8),
   89-schoolthree.js (9) and 89-schoolpour.js (10). When all forty are in their seats they
   have their photo taken: four rows of ten. */
const School = (() => {
  /* the ten places of the half-year; the ones without lessons yet are shown, dark */
  const PLACES = [
    { ico: '🏫', name: 'きょうしつ', say: '教室', t: 'なかまづくりと かず', month: '4月中旬〜5月上旬', deco: '🌷' },
    { ico: '👟', name: 'げたばこ', say: '靴箱', t: 'なんばんめ', month: '5月中旬', deco: '🌂' },
    { ico: '🍽️', name: 'きゅうしょくしつ', say: '給食室', t: 'あわせて いくつ ふえると いくつ', month: '5月下旬〜6月上旬', deco: '🍞' },
    { ico: '📚', name: 'としょしつ', say: '図書室', t: 'のこりは いくつ ちがいは いくつ', month: '6月中旬〜下旬', deco: '🌍' },
    { ico: '🎨', name: 'ずこうしつ', say: '図工室', t: 'どちらが ながい', month: '7月', deco: '🖍️' },
    { ico: '🐇', name: 'しいくごや', say: '飼育小屋', t: 'わかりやすく せいりしよう', month: '9月上旬', deco: '🥕' },
    { ico: '🚩', name: 'こうてい', say: '校庭', t: '10より おおきい かず', month: '9月上旬〜中旬', deco: '⚽' },
    { ico: '🕰️', name: 'とけいだい', say: '時計台', t: 'なんじ なんじはん', month: '9月中旬', deco: '⏰' },
    { ico: '🚌', name: 'えんそくバス', say: '遠足バス', t: '3つの かずの けいさん', month: '9月中旬〜下旬', deco: '🎒' },
    { ico: '🚰', name: 'みずのみば', say: '水飲み場', t: 'どちらが おおい', month: '9月下旬', deco: '🐠' }
  ];
  const DESKS = 40, ENOUGH = 18;
  const lessons = () => SchoolUnits.lessons;
  const unitLessons = u => lessons().filter(l => l.unit === u);
  const STAGE = {
    warm:  { ico: '👟', t: 'じゅんび', say: 'まずは、準備だよ。' },
    easy:  { ico: '🪜', t: '1だん おりて みよう', say: '一段、下りてみよう。' },
    again: { ico: '👟', t: 'じゅんび　もういちど', say: 'もう一度、やってみよう。' },
    try:   { ico: '🧪', t: 'やってみよう', say: 'やってみよう。' },
    find:  { ico: '🔎', t: 'みつけよう', say: '見つけよう。' },
    drill: { ico: '✏️', t: 'れんしゅう', say: '練習だよ。' },
    use:   { ico: '🎒', t: 'つかってみよう', say: '使ってみよう。' },
    help:  { ico: '🪜', t: '1だん おりて みよう', say: '' }
  };
  const COUNTED = ['drill', 'use'];

  /* ---------------- the record ---------------- */
  const rec = () => Store.school();
  const lessonRec = id => rec().lessons[id] || null;
  const runsOf = id => (lessonRec(id) || { n: 0 }).n;
  const stickerKey = id => 'school:' + id;
  /** 'out' (in its seat), 'ball' (waiting for another day) or 'none' */
  function mateState(id){ const r = lessonRec(id); return !r ? 'none' : r.out ? 'out' : r.pend ? 'ball' : 'none'; }
  const passed = id => mateState(id) !== 'none';
  /** never a dead end: three honest goes open the next one too */
  const lessonOpen = id => !!lessons()[id] && unlocked() && (id === 0 || passed(id) || passed(id - 1) || runsOf(id - 1) >= 3);
  const seated = () => lessons().filter(l => mateState(l.id) === 'out').length;
  function due(id){
    const r = lessonRec(id), t = Store.dayNumber();
    return !!(r && !r.out && r.pend && r.pend[0] < t && r.pend[1] < t);
  }
  const unitReady = u => { const ls = unitLessons(u); return unlocked() && ls.length > 0 && ls.every(l => passed(l.id) || runsOf(l.id) >= 3); };
  const unitDone = u => !!(rec().units[u] && rec().units[u].n > 0);
  /** the lesson to do next: the first not passed; one tried three times waits till the rest are done */
  function nextLesson(){
    const left = lessons().filter(l => !passed(l.id) && lessonOpen(l.id));
    return left.find(l => runsOf(l.id) < 3) || left[0] || null;
  }
  function unlocked(){
    if (rec().reached) return true;
    if (!Store.roundData(2)) return false;
    const p = Rounds.progress(2);
    if (p.got !== p.total) return false;
    rec().reached = true; Store.saveSchool(); return true;
  }
  /** the second lap's last sticker has just come: true once, for the page that gave it */
  const justOpened = () => Store.round() === 2 && !rec().reached && unlocked();
  const NEWS = { text: '🏫 シールが ぜんぶ そろったよ！ しょうがっこうの もんが ひらいたよ！', say: 'シールが、全部そろったよ！小学校の門が、開いたよ！' };
  /** every classmate the record says is seated is on the shelf (a joined backup brings the record) */
  function syncStickers(){ lessons().forEach(l => { if (mateState(l.id) === 'out') Store.addSchoolSticker(stickerKey(l.id)); }); }
  /** whose flowers want water today: none once today's watering is done */
  const thirsty = () => unlocked() && rec().water !== Store.dayNumber() ? SchoolWater.pick(rec().lessons, id => lessons()[id] ? lessons()[id].unit : -1, Store.dayNumber()).filter(id => lessons()[id]) : [];
  const flowerNode = id => el('span.sc-flower', { text: SchoolWater.flower(lessonRec(id)).e, 'aria-hidden': 'true' });
  const mateImg = id => el('img', { src: PokemonStickers.reward(stickerKey(id)).image, alt: '', draggable: 'false' });
  const mateName = id => PokemonStickers.reward(stickerKey(id)).name;
  const mateArt = (id, silhouette) => PokemonStickers.artwork(stickerKey(id), { silhouette, name: false, rarity: false });

  /* ---------------- the door on the home screen ---------------- */
  function door(){
    const open = unlocked(), p = Rounds.progress(2), fresh = open && !rec().welcomed, dry = open && !fresh && thirsty().length > 0, second = !!Store.roundData(2);
    return el('button.school-door' + (open ? '.open' : '') + (fresh ? '.fresh' : ''), { type: 'button',
      'aria-label': 'しょうがっこうの さんすう　' + (open ? 'クラスは いま ' + ninText(seated()) : '２しゅうめの シール156まいで ひらくよ'),
      onclick(){ Sound.sfx.tap(); if (unlocked()) openSchool(); else lockedSay(); } },
      el('span.round-choice-icon', { 'aria-hidden': 'true', text: open ? '🏫' : '🔒' }),
      el('span.round-choice-copy', null, el('strong', { text: 'しょうがっこう' }),
        el('small', { text: fresh ? 'もんが ひらいたよ！' : dry ? '💧 おはなに みずやり' : open ? 'さんすうの クラス' : '２しゅうめの つぎ' })),
      el('span.round-choice-progress', { text: fresh ? 'NEW' : open ? seated() + '／' + DESKS + 'にん'
        : second ? 'あと ' + p.missing.length + 'まい' : 'まだ' }));
  }
  function lockedSay(){
    const p = Rounds.progress(2);
    Sound.say('小学校の算数は、２周目のシール156枚が、全部そろうと開くよ。'
      + (Store.roundData(2) ? 'あと、' + p.missing.length + '枚だよ。' : ''), { delay: 60 });
  }
  /** for かずぴょん on the home screen, until the gate has been gone through */
  function greeting(){
    return unlocked() && !rec().welcomed ? { key: 'school', text: 'しょうがっこうの もんが ひらいたよ！ いって みよう',
      say: '小学校の門が、開いたよ！行ってみよう。' } : null;
  }

  /* ---------------- screen ---------------- */
  let node, titleEl, pipsEl, roomEl, playEl, endEl, gateEl, bandEl, promptEl, hintEl, stageEl, controlsEl, padEl, buddyEl, eyeBtn, backGuard;
  let run = null, timers = [], instant = false, token = 0, hintText = null, noted = null, roomSpeech = '', view = 'class', drawnDay = null, want = null;

  function later(fn, ms){
    const mine = token, go = () => { if (mine === token && UI.currentName() === 'school') fn(); };
    if (instant){ go(); return 0; }
    const id = setTimeout(() => { timers = timers.filter(x => x !== id); whenShown(go); }, ms);
    timers.push(id); return id;
  }
  function stop(){ timers.forEach(clearTimeout); timers = []; token++; Coach.hide(); }

  function build(){
    if (node) return node;
    titleEl = el('h2'); pipsEl = el('div.pips.sc-pips');
    gateEl = el('div.sc-gate', { hidden: true });
    roomEl = el('div.sc-room', { hidden: true });
    bandEl = el('div.sc-band');
    promptEl = el('div.lab-prompt.sc-prompt', { role: 'status', 'aria-live': 'polite' });
    hintEl = el('div.feedback.hint.lab-hint', { hidden: true });
    buddyEl = el('span.lab-buddy');
    stageEl = el('div.sc-stage');
    controlsEl = el('div.lab-controls');
    padEl = el('div.tc-pad.lab-pad');
    eyeBtn = el('button.btn.sc-eye', { type: 'button', onclick(){ if (UI.echo()) return; Sound.sfx.tap(); showMe(); } }, '👀 ヒント');
    playEl = el('div.lab-play.sc-play', { hidden: true }, el('div.sc-top', null, bandEl, eyeBtn),
      el('div.lab-head', null, promptEl, speakBtn(replay), buddyEl), hintEl, stageEl, controlsEl, padEl);
    endEl = el('div.ss-end.sc-end', { hidden: true });
    const ASK = 'おわりに する？ もういちど おしてね';
    const backBtn = el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
      onclick(e){ Sound.sfx.tap(); if (backGuard.press(e, !!run && run.phase !== 'end')) back(); } }, '←');
    let was = null;
    backGuard = UI.backAsk(backBtn, on => {
      if (on){ was = hintText; showHint(ASK); } else if (hintText === ASK) showHint(was);
    });
    node = el('div#school', null, el('div.topbar', null, backBtn, titleEl, pipsEl, speakBtn(replay)),
      gateEl, roomEl, playEl, endEl);
    fitAgain = UI.watchFit(stageEl);
    return UI.register('school', node);
  }
  const replay = () => run && run.phase !== 'end' && run.say ? run.say + (run.phase === 'play' && run.hint ? run.hint : '') : roomSpeech;
  function panel(which){
    [[gateEl, 'gate'], [roomEl, 'room'], [playEl, 'play'], [endEl, 'end']].forEach(([n, k]) => { n.hidden = k !== which; });
    clear(pipsEl);
  }
  function back(){
    if (run || !endEl.hidden){ stop(); Sound.hush(); run = null; room(); return; }
    if (view !== 'class' && !roomEl.hidden){ dropRetake(); view = 'class'; room(); return; }
    leave();
  }
  function leave(){ stop(); dropRetake(); run = null; view = 'class'; returnHome(); }
  function openSchool(){
    if (!unlocked()){ lockedSay(); return; }
    build(); stop(); run = null; view = 'class'; backGuard.reset(); syncStickers();
    if (!rec().welcomed){ welcome(); return; }
    room();
  }

  /* ---------------- the first day ---------------- */
  function welcome(){
    panel('gate'); titleEl.textContent = '🏫　にゅうがくしき';
    clear(gateEl); gateEl.classList.remove('through');
    const b = Buddy.info();
    const enter = el('button.btn.btn-accent.sc-enter', { type: 'button', onclick(){
      if (gateEl.classList.contains('through')) return;
      Sound.sfx.unlockSfx(); gateEl.classList.add('through'); enter.disabled = true;
      UI.confetti(70);
      later(() => { rec().welcomed = true; Store.saveSchool(); room(true); }, 1500);
    } }, '🚪 もんを くぐる');
    gateEl.append(el('div.sc-arch', null,
        el('div.sc-sign', null, el('small', { text: 'ようこそ' }), el('b', { text: 'しょうがっこうの さんすう' })),
        el('div.sc-doors', { 'aria-hidden': 'true' }, el('span.sc-behind', { text: '🏫' }), el('i.l'), el('i.r')),
        el('div.sc-arrive', { 'aria-hidden': 'true' }, el('span', { text: '🌸' }), b ? el('img', { src: b.image, alt: '', draggable: 'false' }) : mascotSVG('happy', 'talk'), el('span', { text: '🌸' }))),
      el('p.sc-gate-text', { text: (b ? b.name + 'と いっしょに、' : '') + 'もんを くぐろう！' }), enter);
    UI.show('school');
    roomSpeech = 'ようこそ、小学校の算数へ！２周目まで、よく頑張ったね。' + (b ? b.name + 'と一緒に、' : '') + '門を、くぐろう。';
    Sound.say(roomSpeech, { delay: 200 });
  }

  /* ---------------- the classroom ---------------- */
  /** what to do now, the first of them the one lit up: まとめ, then the next lesson, then a ball to open */
  function timetable(){
    const out = [];
    PLACES.forEach((p, u) => { if (unitReady(u) && !unitDone(u)) out.push({ kind: 'unit', id: u, ico: p.ico, t: p.name + 'の まとめ', d: '5もん できたら あかりが つくよ', go: () => start('unit', u) }); });
    const l = nextLesson();
    if (l) out.push({ kind: 'lesson', id: l.id, ico: PLACES[l.unit].ico, t: l.title, d: PLACES[l.unit].name + '　レッスン' + (l.id + 1), go: () => openLesson(l.id) });
    lessons().filter(x => due(x.id)).slice(0, 2).forEach(x => out.push({ kind: 'check', id: x.id, ico: null, t: mateName(x.id) + 'を むかえに いこう', d: '3もんの たしかめ', go: () => start('check', x.id) }));
    return out.slice(0, 3);
  }
  function room(first){
    if (view === 'map'){ map(); return; }
    if (view === 'photo' && everyone()){ photo(); return; }
    view = 'class';
    stop(); run = null; panel('room'); drawnDay = Store.dayNumber();
    titleEl.textContent = '🏫　しょうがっこうの さんすう';
    clear(roomEl); roomEl.className = 'sc-room';
    const n = seated(), before = rec().seated, plan = timetable(), dry = thirsty(), allDone = !plan.length && (!everyone() || !!rec().photo);
    const table = el('div.sc-table', { role: 'group', 'aria-label': 'じかんわり' });
    plan.forEach((x, i) => table.append(el('button.sc-period' + (i ? '' : '.now'), { type: 'button', dataset: { kind: x.kind, id: String(x.id) },
      onclick(){ Sound.sfx.tap(); x.go(); } },
      x.ico ? el('span.ico', { text: x.ico, 'aria-hidden': 'true' }) : el('span.pokeball', { 'aria-hidden': 'true' }),
      el('span.copy', null, el('small.no', { text: (i + 1) + 'じかんめ' }), el('b', { text: x.t }), el('small', { text: x.d })), el('span.go', { text: '▶', 'aria-hidden': 'true' }))));
    if (everyone()) table.append(el('button.sc-period.sc-photo-go' + (plan.length || rec().photo ? '' : '.now'), { type: 'button', dataset: { kind: 'photo' }, onclick(){ Sound.sfx.tap(); photo(); } },
      el('span.ico', { text: '📸', 'aria-hidden': 'true' }), el('span.copy', null, el('b', { text: 'クラスしゃしん' }), el('small', { text: rec().photo ? 'しゃしんを みる・とりなおす' : '40にん そろったよ！' })), el('span.go', { text: '▶', 'aria-hidden': 'true' })));
    if (!plan.length) table.append(el('p.sc-rest', { text: lessons().some(l => mateState(l.id) === 'ball')
      ? 'ボールの なかまは、べつの ひに むかえに いけるよ' : 'しょうがっこうの さんすう、ぜんぶ できたね！' }));
    const desks = el('div.sc-desks', { role: 'group', 'aria-label': 'クラスの せき　40の つくえに ' + ninText(n) });
    for (let r = 0; r < DESKS / 10; r++){
      const line = el('div.sc-line');
      for (let c = 0; c < 10; c++) line.append(desk(r * 10 + c, before, dry));
      desks.append(line);
    }
    /* each place with its light on has put one thing in the classroom */
    roomEl.append(table,
      ...(dry.length ? [el('button.sc-water' + (allDone ? '.now' : ''), { type: 'button', 'aria-label': 'おはなの みずやり　' + dry.length + 'もん', onclick(){ Sound.sfx.tap(); start('water'); } },
        el('span.ico', { text: '💧', 'aria-hidden': 'true' }), el('span.copy', null, el('b', { text: 'おはなの みずやり' }), el('small', { text: dry.length + 'もん' })),
        el('span.who', { 'aria-hidden': 'true' }, dry.map(id => el('span', null, mateImg(id), flowerNode(id)))), el('span.go', { text: '▶', 'aria-hidden': 'true' }))] : []),
      el('div.sc-count', null, el('span', { text: 'クラスは いま ' }), el('b', { text: ninText(n) }),
        PLACES.filter((p, u) => p.deco && unitDone(u)).map(p => el('span.sc-deco', { text: p.deco, title: p.name }))),
      desks,
      el('div.sc-links', null,
        el('button.btn.sc-mapbtn', { type: 'button', onclick(){ Sound.sfx.tap(); view = 'map'; map(); } }, '🗺️ がっこうの ちず'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); leave(); } }, '🚀 1・2しゅうめへ')));
    if (n !== before){ rec().seated = n; Store.saveSchool(); }
    const next = plan.length || (allDone && dry.length) ? '光っているボタンが、次の勉強だよ。' : everyone() && !rec().photo ? '四十人、全員、揃ったよ！クラス写真を撮ろう。' : '';
    roomSpeech = first ? 'ここが、きみの教室だよ。机が、四十、並んでいるね。レッスンをすると、一人ずつ、クラスの仲間が増えるよ。' + next
      : (n ? 'クラスは、いま、' + ninKana(n) + '。' : '机は、まだ空っぽだよ。') + (n > before ? '仲間が、増えたね！' : '') + next;
    if (UI.currentName() !== 'school') UI.show('school');
    Sound.say(roomSpeech, { delay: 160 });
  }
  function desk(i, before, dry){
    const l = lessons()[i], st = l ? mateState(i) : 'none';
    if (st === 'none') return el('span.sc-desk' + (l ? '' : '.later'), { dataset: { seat: String(i) }, 'aria-hidden': 'true' }, el('span', { text: '🪑' }));
    const nth = lessons().slice(0, i + 1).filter(x => mateState(x.id) === 'out').length;
    return el('button.sc-desk.' + st + (st === 'out' && nth > before ? '.new' : ''), { type: 'button', dataset: { seat: String(i) },
      'aria-label': mateName(i) + (st === 'ball' ? '　ボールの なか' : '　' + SchoolWater.flower(lessonRec(i)).n + (dry.includes(i) ? '　おみずが ほしい' : '')),
      onclick(){ Sound.sfx.tap(); openLesson(i); } },
      ...(st === 'ball' ? [el('span.pokeball', { 'aria-hidden': 'true' })] : [mateImg(i), flowerNode(i), ...(dry.includes(i) ? [el('span.sc-drop', { text: '💧', 'aria-hidden': 'true' })] : [])]));
  }
  /** the school's places and every lesson so far, to choose one again */
  function map(){
    stop(); run = null; panel('room'); drawnDay = Store.dayNumber();
    titleEl.textContent = '🗺️　がっこうの ちず';
    clear(roomEl); roomEl.className = 'sc-room map';
    PLACES.forEach((p, u) => {
      const ls = unitLessons(u), lit = unitDone(u);
      const box = el('section.sc-place' + (lit ? '.lit' : '') + (ls.length ? '' : '.later'), { dataset: { place: String(u) } },
        el('h3', null, el('span', { text: p.ico, 'aria-hidden': 'true' }), el('span', { text: p.name }), lit ? el('span.lamp', { text: '💡', title: 'あかりが ついた' }) : null),
        el('p', { text: ls.length ? p.t : 'じゅんびちゅう' }));
      if (ls.length){
        const row = el('div.sc-lessons');
        ls.forEach(l => {
          const open = lessonOpen(l.id), st = mateState(l.id);
          row.append(el('button.sc-lesson.' + st + (open ? '' : '.shut'), { type: 'button', dataset: { lesson: String(l.id) }, 'aria-disabled': open ? null : 'true',
            onclick(){ Sound.sfx.tap(); if (open) openLesson(l.id); else Sound.say('前のレッスンをやると、開くよ。', { delay: 40 }); } },
            el('span.sc-face', { 'aria-hidden': 'true' }, st === 'ball' ? el('span.pokeball') : open ? mateArt(l.id, st !== 'out') : el('span.lock', { text: '🔒' })),
            el('b', { text: l.title })));
        });
        const ready = unitReady(u);
        row.append(el('button.sc-lesson.sum' + (ready ? '' : '.shut') + (lit ? '.out' : ''), { type: 'button', dataset: { summary: String(u) }, 'aria-disabled': ready ? null : 'true',
          onclick(){ Sound.sfx.tap(); if (ready) start('unit', u); else Sound.say('この場所のレッスンが、全部できると、開くよ。', { delay: 40 }); } },
          el('span.sc-face', { 'aria-hidden': 'true' }, el('span.lock', { text: lit ? '💡' : ready ? '🎒' : '🔒' })), el('b', { text: 'まとめ 5もん' })));
        box.append(row);
      }
      roomEl.append(box);
    });
    if (UI.currentName() !== 'school') UI.show('school');
    roomEl.scrollTop = 0;
    roomSpeech = '学校の地図だよ。やってみたいレッスンを、選んでね。';
    Sound.say(roomSpeech, { delay: 120 });
  }

  /* ---------------- クラスしゃしん ---------------- */
  /** all forty in their seats: they line up ten at a time, are put where the child likes, and are taken */
  let pose = null;
  /** a retake given up: the picture taken before is the one to see again */
  const dropRetake = () => { if (rec().photo) pose = null; };
  const everyone = () => seated() === DESKS;
  const photoDate = d => { const x = Store.dateOfDay(d); return x.getFullYear() + 'ねん ' + (x.getMonth() + 1) + 'がつ ' + x.getDate() + 'にち'; };
  function photo(){
    if (!everyone()) return;
    build(); stop(); run = null; panel('room'); drawnDay = Store.dayNumber(); view = 'photo';
    titleEl.textContent = '📸　クラスしゃしん';
    clear(roomEl); roomEl.className = 'sc-room photo';
    const kept = rec().photo, face = id => el('img', { src: PokemonStickers.reward(stickerKey(id)).image, alt: '', draggable: 'false' });
    const rows = (order, make) => el('div.sc-desks', null, [0, 1, 2, 3].map(r => el('div.sc-line', null, range(0, 9).map(c => make(order[r * 10 + c], r * 10 + c)))));
    if (kept && !pose){
      roomEl.append(el('div.sc-print', { role: 'img', 'aria-label': 'クラスしゃしん　40にん' }, rows(kept.s, id => el('span.sc-desk.in', null, face(id))),
          el('div.sc-caption', null, el('b', { text: 'しょうがっこうの さんすう　40にん' }), el('small', { text: photoDate(kept.d) }))),
        el('div.sc-links', null, button('📸 とりなおす', '.sc-retake', () => { pose = { s: rec().photo.s.slice(), n: 4, held: -1 }; photo(); }), button('🏫 きょうしつへ', '.btn-accent', () => { view = 'class'; room(); })));
      roomSpeech = 'みんなの、クラス写真だよ。四十人、全員、揃ったね！';
    } else {
      if (!pose) pose = { s: shuffle(range(0, DESKS - 1)), n: 0, held: -1 };
      const p = pose, line = el('p.sc-rest', { role: 'status', 'aria-live': 'polite' }), links = el('div.sc-links'), count = el('b'), board = el('div.sc-posing');
      const tell = (text, say, quiet) => { line.textContent = text; roomSpeech = say; if (!quiet) Sound.say(say, { delay: 60 }); };
      const draw = came => {
        const at = document.activeElement && document.activeElement.dataset.stand;
        clear(board); count.textContent = ninText(p.n * 10);
        board.append(rows(p.s, (id, i) => Math.floor(i / 10) >= p.n ? el('span.sc-desk', { 'aria-hidden': 'true' })
          : el('button.sc-desk.out' + (i === p.held ? '.held' : '') + (Math.floor(i / 10) === came ? '.new' : ''), { type: 'button', dataset: { stand: String(i) }, 'aria-label': mateName(id), 'aria-pressed': String(i === p.held), onclick(){ move(i); } }, face(id))));
        if (at != null){ const b = $('[data-stand="' + at + '"]', board); if (b) b.focus({ preventScroll: true }); }
        clear(links);
        links.append(p.n < 4 ? button('👋 10にん よぶ', '.btn-accent.sc-call', call) : button('📸 しゃしんを とる', '.btn-accent.sc-shoot', shoot),
          button('🏫 きょうしつへ', '', () => { dropRetake(); view = 'class'; room(); }));
      };
      const ready = quiet => tell('2ひき おすと いれかわるよ。ならんだら しゃしんを とろう', '二匹、押すと、入れ替わるよ。好きな並び方になったら、写真を撮ろう。', quiet);
      function call(){
        p.n++; draw(p.n - 1);
        const n = p.n * 10;
        if (p.n < 4) tell('10にんが ' + p.n + 'れつで ' + n + 'にん', '十人が、' + numKana(p.n) + 'れつで、' + ninKana(n) + '。');
        else { ready(true); Sound.say('十人が、よんれつで、四十人。全員、揃ったよ！' + roomSpeech, { delay: 60 }); }
      }
      function move(i){
        if (p.held === i) p.held = -1;
        else if (p.held < 0) p.held = i;
        else { [p.s[p.held], p.s[i]] = [p.s[i], p.s[p.held]]; p.held = -1; Sound.sfx.place(); draw(); return; }
        Sound.sfx.tap(); draw();
      }
      function shoot(){
        rec().photo = { d: Store.dayNumber(), s: p.s.slice() }; Store.saveSchool(); pose = null;
        photo(); roomEl.classList.add('flash'); Sound.sfx.finish(); UI.confetti(80);
      }
      roomEl.append(el('div.sc-count', null, el('span', { text: 'ならんだのは ' }), count), line, board, links);
      draw();
      if (p.n < 4) tell('10にんずつ よんで、4れつに ならぼう', 'クラス写真を撮ろう！じゅうにんずつ呼んで、よんれつに並ぼう。', true); else ready(true);
    }
    if (UI.currentName() !== 'school') UI.show('school');
    Sound.say(roomSpeech, { delay: 160 });
  }

  /* ---------------- one lesson's own page ---------------- */
  const button = (label, cls, fn) => el('button.btn' + cls, { type: 'button', onclick(){ Sound.sfx.tap(); fn(); } }, label);
  function openLesson(id){
    const l = lessons()[id];
    if (!l || !lessonOpen(id)) return;
    build(); stop(); run = null; panel('end');
    titleEl.textContent = PLACES[l.unit].ico + '　' + PLACES[l.unit].name;
    const st = mateState(id), name = mateName(id), check = due(id), known = l.known && st === 'none';
    clear(endEl);
    endEl.append(...[
      el('div.sc-lead', null, el('small', { text: 'レッスン' + (id + 1) }), el('b', { text: l.title })),
      el('div.sc-meet.' + st, null, mateArt(id, st !== 'out'), st === 'ball' ? el('span.pokeball', { 'aria-hidden': 'true' }) : null),
      el('div.ss-end-news', { text: st === 'out' ? name + 'は クラスの なかまだよ'
        : st === 'ball' ? name + 'は ボールの なか。' + (check ? '3もん たしかめて むかえに いこう' : 'べつの ひに むかえに いこう')
        : 'この レッスンで あたらしい なかまに あえるよ' }),
      el('div.ss-end-actions', null,
        check ? button('🔴 3もん たしかめる', '.btn-accent.sc-check', () => start('check', id)) : null,
        button(st === 'none' ? '▶ はじめる　9もん' : '🔄 もういちど　9もん', (check ? '' : '.btn-accent') + '.sc-start', () => start('lesson', id)),
        known ? button('🙋 もう しってるよ！　5もん', '.sc-knew', () => start('knew', id)) : null,
        st === 'out' ? button('📖 シールを みる', '.sc-book', () => { stop(); Book.open(); Book.showDetail(stickerKey(id)); }) : null,
        button('🏫 きょうしつへ', '', () => room()))].filter(Boolean));
    if (UI.currentName() !== 'school') UI.show('school');
    roomSpeech = l.say + '。' + (st === 'out' ? name + 'は、クラスの仲間だよ。もう一度、できるよ。'
      : st === 'ball' ? name + 'は、ボールの中だよ。' + (check ? '三問、確かめて、迎えにいこう。' : '別の日に、迎えにいこう。')
      : 'このレッスンで、新しい仲間に会えるよ。' + (known ? 'もう知っていたら、手を挙げているボタンを押してね。五問だけで、いいよ。' : ''));
    Sound.say(roomSpeech, { delay: 140 });
  }

  /* ---------------- the run ---------------- */
  /** a question unlike the ones already asked in this run */
  function fresh(make){
    let q = null;
    for (let i = 0; i < 14; i++){ q = make(); if (run.keys.indexOf(q.key) < 0) break; }
    run.keys.push(q.key);
    return q;
  }
  const step = (stage, id, make, n) => ({ stage, id, n: n || 0, make });
  const extra = s => Object.assign(s, { extra: true });
  function start(kind, id){
    stop(); build(); backGuard.reset();
    const l = lessons()[id];
    const dry = kind === 'water' ? thirsty() : [];
    if (kind === 'water' ? !dry.length : kind === 'unit' ? !unitReady(id) : !lessonOpen(id)) return;
    if (kind === 'check' && !due(id)) return;
    let steps;
    const five = () => [0, 1, 2, 3].map(i => step('drill', id, () => l.drill(i), i + 1)).concat(step('use', id, () => l.use()));
    if (kind === 'lesson') steps = [step('warm', id, () => l.warm(0), 1), step('warm', id, () => l.warm(1), 2), step('try', id, () => l.try()), step('find', id, () => l.find())].concat(five());
    else if (kind === 'knew') steps = five();
    /* the further its flower, the less there is to lean on */
    else if (kind === 'water') steps = dry.map((x, k) => { const far = SchoolWater.step(lessonRec(x)) >= 2, s = lessons()[x];
      return step('drill', x, () => far && chance(.34) ? s.use() : s.drill(ri(far ? 2 : 1, 3)), k + 1); });
    else if (kind === 'check') steps = [1, 2, 3].map((i, k) => step('drill', id, () => l.drill(i), k + 1));
    else {
      /* まとめ: three from this place and two from the one before (in the first, all five from here) */
      const own = shuffle(unitLessons(id)), old = id ? shuffle(unitLessons(id - 1)).slice(0, 2) : [];
      steps = own.concat(own).slice(0, 5 - old.length).concat(old).map((x, k) => step('drill', x.id, () => x.drill(ri(1, 3)), k + 1));
    }
    run = { kind, id, steps, at: 0, keys: [], outcomes: [], answered: 0, eased: false, warmMiss: false, downs: 0, watered: [],
      q: null, phase: 'play', say: '', hint: '', bond: Store.buddy() || '' };
    titleEl.textContent = kind === 'water' ? '💧　おはなの みずやり' : kind === 'unit' ? PLACES[id].ico + '　' + PLACES[id].name : PLACES[l.unit].ico + '　' + l.title;
    panel('play');
    steps.forEach(() => pipsEl.append(el('div.pip')));
    clear(buddyEl);
    const b = Buddy.node('lab-buddy-img');
    if (b) buddyEl.append(b);
    if (UI.currentName() !== 'school') UI.show('school');
    ask();
  }
  const cur = () => run && run.steps[run.at];
  const counted = () => { const s = cur(); return !!s && COUNTED.includes(s.stage); };
  function ask(returned){
    stop();
    const s = cur();
    if (!s.q) s.q = fresh(s.make);
    run.q = s.q; run.misses = returned ? 1 : 0; run.returned = !!returned; run.helped = !!returned;
    run.phase = 'play'; run.hint = ''; want = null;
    const main = run.steps.slice(0, run.at).filter(x => !x.extra).length;
    $$('.pip', pipsEl).forEach((p, i) => { p.classList.toggle('now', i === main); p.classList.toggle('done', i < main); });
    clear(stageEl); clear(controlsEl); clear(padEl); showHint(null);
    const st = STAGE[s.stage], water = run.kind === 'water', alone = water || run.kind === 'check' || run.kind === 'unit';
    bandEl.className = 'sc-band ' + s.stage;
    clear(bandEl);
    bandEl.append(water ? el('span.sc-who', { 'aria-hidden': 'true' }, mateImg(s.id), flowerNode(s.id)) : el('span', { text: st.ico, 'aria-hidden': 'true' }),
      el('b', { text: s.stage !== 'drill' ? st.t : water ? mateName(s.id) + 'の おはな' : run.kind === 'check' ? 'べつの ひの たしかめ' : run.kind === 'unit' ? 'まとめ' : st.t }),
      // '' and not null: the browser's own append() writes a null out as the word
      s.stage === 'drill' ? el('small', { text: s.n + '／' + run.steps.filter(x => x.stage === 'drill').length }) : '');
    const was = run.at ? run.steps[run.at - 1].stage : '';
    const lead = returned ? 'さっきの問題に、戻ってきたよ。今度は、どうかな？' : was !== s.stage && !(alone && s.stage === 'drill') ? st.say : '';
    eyeBtn.hidden = false;
    api.prompt(run.q.text, run.q.say, lead);
    if (returned) run.part.misses = 1;
    run.q.render(api);
    if (returned && run.q.tool) run.q.tool(api);
  }

  let fitAgain = () => {};
  const api = {
    get stage(){ return stageEl; },
    get field(){ return stageEl; },
    get controls(){ return controlsEl; },
    get locked(){ return !run || run.phase !== 'play'; },
    get playing(){ return !!run && run.phase === 'play'; },
    later,
    /** only classes or places changed on the board, which its fitting does not see by itself */
    refit(){ fitAgain(); },
    afterSpeech(fn){ if (instant) fn(); else Sound.afterSpeech(() => whenShown(fn)); },
    /** what is asked; `lead` is said first and not repeated by 🔊 */
    prompt(text, say, lead){
      promptEl.textContent = text;
      /* A new thing asked begins its hints at the first again. Counted over the whole question,
         two misses at 「しきを つくろう」 made the first one at 「こたえは？」 a step down, and the
         first 👀 there put the hand on the answer. What is kept of the question (run.misses,
         run.helped) goes on over all its parts. */
      if (run){ run.say = say || text; run.hint = ''; run.part = { misses: 0, eyes: 0 }; }
      showHint(null);
      Sound.say((lead || '') + (say || text), { delay: 120 });
    },
    say(text, delay){ Sound.say(text, { delay: delay == null ? 60 : delay }); },
    hint(text, say){ showHint(text); if (run) run.hint = say || text; Sound.say(say || text, { delay: 60 }); },
    /** why nothing happened: neither a mistake nor a hint; note(null) takes it away */
    note(text, say){
      if (text == null){ if (noted){ const was = noted.was; noted = null; showHint(was); } return; }
      const was = noted ? noted.was : hintText;
      showHint(text); noted = { was };
      Sound.say(say || text, { delay: 60 });
    },
    miss, done,
    /** a part of a question answered: ◯'s sound, a breath, and the next part */
    part(fn){
      if (!run || run.phase !== 'play') return;
      Sound.sfx.correct(); Coach.hide(); run.phase = 'between'; want = null;
      $$('.lab-key, .lab-choice', padEl).forEach(b => { b.disabled = true; });
      later(() => { if (!run) return; run.phase = 'play'; clear(padEl); clear(controlsEl); fn(); }, 750);
    },
    /** the min〜max keys, or just `keys`; the right one ends the question, or runs `then` */
    ask(ans, o){
      const opts = o || {};
      clear(padEl); want = { key: ans };
      const max = opts.max == null ? 10 : opts.max, min = opts.min || 0;
      for (const v of opts.keys || range(min, max)) padEl.append(el('button.btn.tc-key.lab-key', { type: 'button', dataset: { v: String(v) }, text: String(v),
        onclick(e){ answer(v === ans, e.currentTarget, opts, v); } }));
    },
    /** [{ label, node, aria, say }]; with `say`, a choice in words has its own 🔊 */
    pick(choices, right, o){
      clear(padEl); want = { i: right };
      const row = el('div.lab-choices');
      choices.forEach((c, i) => {
        const b = el('button.btn.lab-choice' + (c.node ? '.pic' : ''), { type: 'button', dataset: { i: String(i) }, 'aria-label': c.aria || c.label || null,
          onclick(e){ answer(i === right, e.currentTarget, o || {}, i); } }, c.node || null, c.label ? el('span', { text: c.label }) : null);
        row.append(c.say ? el('div.lab-hear', null, b, el('button.choice-hear', { type: 'button', 'aria-label': 'この こたえを きく',
          onclick(){ Sound.sfx.tap(); Sound.say(c.say, { delay: 0 }); } }, '🔊')) : b);
      });
      padEl.append(row);
    },
    /** 「できた！」 for a board the child makes: `test` says whether it is right */
    ready(test, then){
      const b = el('button.btn.btn-accent.sc-ready', { type: 'button', onclick(){
        if (!api.playing || UI.echo()) return;
        Sound.sfx.tap();
        const ok = test();
        // null: not judged (nothing made yet), and `test` has said why
        if (ok === null) return;
        if (!ok) miss(); else if (then) api.part(then); else done();
      } }, '✋ できた！');
      controlsEl.append(b); return b;
    }
  };
  function answer(ok, btn, o, v){
    if (!run || run.phase !== 'play' || UI.echo()) return;
    if (ok){
      btn.classList.add('correct');
      if (o.then) api.part(() => o.then(v)); else done();
      return;
    }
    btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
    later(() => btn.classList.remove('wrong'), 460);
    miss(v);
  }
  /** the ladder: the blocks come out → a hint to see and hear → one step down and back → the hand */
  function miss(v){
    if (!run || run.phase !== 'play') return;
    api.note(null);
    run.misses++; run.part.misses++; Sound.sfx.wrong();
    if (cur().stage === 'warm' || cur().stage === 'again') run.warmMiss = true;
    /* twice in a run at most, then the hints alone: the child who finds it hardest must not get the longest lesson */
    if (run.part.misses >= 3 && counted() && !run.returned && run.downs < 2){ stepDown(); return; }
    rung(run.part.misses, v);
  }
  function rung(n, v){
    const q = run.q, h = q.hints || [];
    if (q.tool) q.tool(api, v);
    if (n >= 2){ run.helped = true; if (q.strong) q.strong(api, v); }
    if (n >= 3){ pointAt(); return; }
    const made = h[n - 1] || h[0], x = typeof made === 'function' ? made() : made;
    if (x) api.hint(x[0], x[1]);
  }
  /** 👀, before a mistake or when stuck: the next rung, and no miss is counted */
  function showMe(){
    if (!run || run.phase !== 'play') return;
    api.note(null);
    run.helped = true; run.part.eyes++;
    rung(Math.min(3, Math.max(run.part.eyes, run.part.misses)));
  }
  function pointAt(){
    const b = want && ('key' in want ? $$('.lab-key', padEl).find(x => x.dataset.v === String(want.key)) : $$('.lab-choice', padEl)[want.i]);
    const at = b || (run.q.where && run.q.where(api));
    if (!at) return;
    at.classList.remove('ss-point'); void at.getBoundingClientRect(); at.classList.add('ss-point');
    Coach.point(at);
    api.hint('ひかって いる ところを おして みよう', '光っているところを、押してみよう。');
  }
  function stepDown(){
    const s = cur(), l = lessons()[s.id], S = rec();
    run.downs++;
    S.helps[s.id] = (S.helps[s.id] || 0) + 1; Store.saveSchool();
    const down = [0, 1].map(i => extra(step('help', s.id, () => l.easy(i), i + 1)));
    down[1].back = true;
    run.steps.splice(run.at, 0, ...down);
    run.phase = 'between'; eyeBtn.hidden = true; Coach.hide();
    $$('.lab-key, .lab-choice', padEl).concat($$('button', controlsEl)).forEach(b => { b.disabled = true; });
    showHint('1だん おりて みよう。それから もどって くるよ');
    Sound.say('一段、下りてみよう。それから、戻ってくるよ。', { delay: 60 });
    later(() => api.afterSpeech(() => { if (run && run.phase === 'between') ask(); }), 1500);
  }
  function done(){
    if (!run || run.phase !== 'play') return;
    run.phase = 'right'; run.answered++; eyeBtn.hidden = true;
    api.note(null); Coach.hide(); showHint(null);
    const s = cur();
    if (counted()) run.outcomes.push(run.helped ? 'supported' : run.misses ? 'revised' : 'independent');
    /* kept at once, so that leaving halfway keeps what has been watered */
    if (run.kind === 'water' && counted()){
      const grew = SchoolWater.give(lessonRec(s.id), run.outcomes[run.outcomes.length - 1], Store.dayNumber()), f = $('.sc-flower', bandEl);
      Store.saveSchool(); run.watered.push({ id: s.id, grew });
      if (f){ f.textContent = SchoolWater.flower(lessonRec(s.id)).e; f.classList.add(grew ? 'grew' : 'wet'); }
    }
    Sound.sfx.correct(); UI.bigMark('◯');
    $$('.lab-key, .lab-choice', padEl).concat($$('button', controlsEl)).forEach(b => { b.disabled = true; });
    if (run.bond){ const after = Buddy.addBond(run.bond, 1); if (after.grew) Buddy.floatHeart($('img', buddyEl)); }
    Buddy.hop($('img', buddyEl));
    if (run.q.reveal) run.q.reveal(api);
    let more = '';
    if (run.kind === 'lesson' && s.stage === 'warm' && s.n === 2){
      /* a miss in じゅんび: two from the step below, then one more like it */
      if (run.warmMiss && !run.eased){
        run.eased = true;
        const l = lessons()[s.id];
        run.steps.splice(run.at + 1, 0, ...[0, 1].map(i => extra(step('easy', s.id, () => l.easy(i), i + 1))), extra(step('again', s.id, () => l.warm(ri(0, 1)))));
      } else more = '準備、オーケー！';
    }
    const right = (run.q.right || '') + more;
    if (right) Sound.say(right, { delay: 60 });
    const mine = token, next = () => { if (mine !== token || !run) return; run.at++; if (run.at < run.steps.length) ask(!!s.back); else finish(); };
    later(() => { if (instant || !right) next(); else Sound.afterSpeech(() => whenShown(next)); }, right ? 1900 : 1300);
  }
  function showHint(text){
    hintText = text || null; noted = null;
    if (!hintEl) return;
    paintHint(hintEl, text);
  }

  /* ---------------- the end of a run ---------------- */
  /** what these answers do for the classmate: 'out' (seated now) | 'ball' (in it now) |
      'wait' (still in it) | 'again' (seated before) | 'none' */
  function settle(kind, id, outcomes){
    const S = rec(), t = Store.dayNumber(), clean = outcomes.filter(x => x === 'independent').length, was = mateState(id);
    const r = S.lessons[id] || (S.lessons[id] = { n: 0, b: 0, d: 0, last: [0, 0, 0], out: 0, knew: 0 });
    const seat = () => { r.out = t; delete r.pend; Store.addSchoolSticker(stickerKey(id)); return 'out'; };
    let got = 'none';
    r.d = t;
    r.last = ['independent', 'revised', 'supported'].map(k => outcomes.filter(x => x === k).length);
    if (kind === 'check'){
      if (clean >= 2) got = seat(); else { r.pend[1] = t; r.pend[2]++; got = 'wait'; }
    } else {
      const pass = clean >= (kind === 'knew' ? 4 : 3);
      // 「もう しってるよ」 that fell short is no go at the lesson: the lesson itself comes next
      if (kind === 'lesson' || pass) r.n++;
      r.b = Math.max(r.b, clean);
      if (pass && kind === 'knew') r.knew = 1;
      if (was === 'out') got = 'again';
      else if (clean === 5) got = seat();
      else if (was === 'ball') got = pass && r.pend[0] < t ? seat() : 'wait';
      else if (pass){ r.pend = [t, 0, 0]; got = 'ball'; }
    }
    Store.saveSchool();
    return got;
  }
  function finish(){
    stop();
    const { kind, id, outcomes } = run, clean = outcomes.filter(x => x === 'independent').length;
    Store.countToday(run.answered);
    Store.earnSugoroku();
    const berry = Store.earnBerry(), enough = Store.todayCount() >= ENOUGH;
    run.phase = 'end'; run.q = null; want = null;
    let head, text, say, art, party;
    if (kind === 'water'){
      const grew = run.watered.filter(x => x.grew).length;
      rec().water = Store.dayNumber(); Store.saveSchool();
      head = 'みずやり できたね！';
      text = grew ? 'おはなが そだったよ' : 'おはなが げんきに なったよ。また みずを あげに こよう';
      say = '最後まで、できたね！' + (clean ? '自分で、' + numKana(clean) + 'もん、できたよ。' : '');
      art = el('div.sc-garden', null, run.watered.map(x => el('span' + (x.grew ? '.grew' : ''), { role: 'img', 'aria-label': mateName(x.id) + '　' + SchoolWater.flower(lessonRec(x.id)).n }, mateImg(x.id), flowerNode(x.id))));
      party = grew ? 50 : 20;
    } else if (kind === 'unit'){
      const S = rec(), u = S.units[id] || (S.units[id] = { n: 0, b: 0, d: 0 }), first = !u.n, p = PLACES[id];
      u.n++; u.b = Math.max(u.b, clean); u.d = Store.dayNumber(); Store.saveSchool();
      head = p.name + 'の まとめ できたね！';
      text = first ? 'あかりが ついたよ。きょうしつに ' + p.deco + ' が ふえたよ' : 'じぶんで ' + clean + 'もん できたよ';
      say = p.say + 'のまとめ、できたね！' + (first ? '明かりがついて、教室に、飾りが増えたよ。' : '自分で、' + numKana(clean) + 'もん、できたよ。');
      art = el('div.sc-lamp' + (first ? '.on' : ''), { 'aria-hidden': 'true' }, el('span', { text: p.ico }), el('span', { text: '💡' }));
      party = first ? 60 : 30;
    } else {
      const got = run.got = settle(kind, id, outcomes), name = mateName(id), st = mateState(id), n = seated();
      [head, text, say, party] = {
        out: [name + 'が せきに ついたよ！', 'クラスは ' + ninText(n) + 'に なったよ', name + 'が、席についたよ！クラスは、' + ninKana(n) + 'になったよ。', 80],
        ball: [name + 'が ボールに はいったよ！', 'べつの ひに 3もん たしかめたら せきに つくよ', name + 'が、ボールに入ったよ！別の日に、三問、確かめたら、席につくよ。', 50],
        wait: ['さいごまで できたね！', name + 'は ボールで まってるよ。べつの ひに むかえに いこう', '最後まで、できたね！' + name + 'は、ボールで待ってるよ。別の日に、迎えにいこう。', 20],
        again: ['もういちど できたね！', 'じぶんで ' + clean + 'もん できたよ', 'もう一度、できたね！', 20],
        none: kind === 'knew' ? ['さいごまで できたね！', 'つぎは レッスンで いっしょに やって みよう', '最後まで、できたね！次は、レッスンで、一緒にやってみよう。', 20]
          : ['さいごまで できたね！', 'じぶんで 3もん できたら なかまに あえるよ', '最後まで、できたね！自分で、三問できたら、仲間に会えるよ。', 20]
      }[got];
      art = el('div.sc-meet.' + st + (got === 'out' || got === 'ball' ? '.came' : ''), null, mateArt(id, st !== 'out'), st === 'ball' ? el('span.pokeball', { 'aria-hidden': 'true' }) : null);
    }
    playEl.hidden = true; endEl.hidden = false;
    $$('.pip', pipsEl).forEach(p => { p.classList.remove('now'); p.classList.add('done'); });
    clear(endEl);
    /* the lesson again (or for the first time) when nobody has come yet — but not once today has had enough */
    const more = run.got === 'none' && !enough;
    endEl.append(...[art, el('div.ss-end-title', { text: head }), el('div.ss-end-news', { text }),
      el('div.sc-marks', { role: 'img', 'aria-label': outcomes.length + 'もんの うち じぶんで ' + clean + 'もん' }, outcomes.map(o => el('i.' + o, { text: o === 'independent' ? '◎' : '○' }))),
      berry ? el('div.ss-end-news', { text: '🍓 きのみを 1こ もらったよ' }) : null,
      enough ? el('div.enough', { text: 'きょうは たくさん べんきょうしたね。ここまでで じゅうぶんだよ' }) : null,
      el('div.ss-end-actions', null,
        run.got === 'none' ? button(kind === 'knew' ? '▶ レッスンを はじめる' : '🔄 もういちど', more ? '.btn-accent' : '', () => start('lesson', id)) : null,
        button('🏫 きょうしつへ', more ? '' : '.btn-accent', () => { view = 'class'; room(); }),
        enough ? button('🏠 きょうは おしまい', '', leave) : null)].filter(Boolean));
    UI.confetti(party); Sound.sfx.finish();
    roomSpeech = say + (berry ? '木の実を、一つもらったよ。' : '') + (enough ? '今日は、ここまでで十分だよ。' : '');
    Sound.say(roomSpeech, { delay: 300 });
  }

  /* ---------------- the sticker book and the parent page ---------------- */
  function stickerInfo(key){
    const m = /^school:(\d{1,2})$/.exec(String(key)), l = m && lessons()[Number(m[1])];
    if (!l) return null;
    const st = mateState(l.id), name = mateName(l.id);
    return { name: l.title, state: st, go: 'がっこうへ いく',
      open(){ openSchool(); if (unlocked() && rec().welcomed && lessonOpen(l.id)) openLesson(l.id); },
      text: name + 'は ' + (st === 'ball' ? 'ボールの なか。べつの ひに 3もん たしかめると でてくるよ' : 'しょうがっこうの「' + l.title + '」で あえるよ'),
      say: name + 'は、' + (st === 'ball' ? 'ボールの中だよ。別の日に、三問、確かめると、出てくるよ。' : '小学校の、' + l.say + 'で、会えるよ。') };
  }
  function collection(){
    if (!unlocked()) return null;
    syncStickers();
    return el('section.lab-collection.sc-collection', { 'aria-label': 'クラスの なかま' },
      el('h3', { text: '🏫 クラスの なかま　' + seated() + '／' + DESKS }),
      el('p', { text: 'しょうがっこうの さんすうで、レッスン 1つに 1ぴき あえるよ。' }),
      el('div.sc-mates', null, lessons().map(l => {
        const out = mateState(l.id) === 'out', key = stickerKey(l.id);
        return el('button.lab-collectible.' + (out ? 'out' : 'none'), { type: 'button', dataset: { stickerKey: key },
          'aria-label': (out ? mateName(l.id) : 'まだ あっていない なかま') + '　' + l.title,
          onclick(){ Sound.sfx.tap(); Book.showDetail(key); } },
          el('span.lab-art', null, PokemonStickers.artwork(key, { silhouette: !out, rarity: false })), el('small', { text: 'レッスン' + (l.id + 1) }));
      })));
  }
  /* ---------------- the grown-up's page ---------------- */
  /** how the last go went, in the page's own words: only what there was any of */
  const lastText = last => '自力で初回正解 ' + last[0] + '問' + (last[1] ? '・答え直し ' + last[1] + '問' : '') + (last[2] ? '・ヒント使用 ' + last[2] + '問' : '');
  /** what the record says about a lesson, in a sentence or two */
  function evidence(id){
    const r = lessonRec(id), down = rec().helps[id] || 0;
    if (!r) return '';
    const asked = r.last[0] + r.last[1] + r.last[2];
    return (r.n ? r.n + '回取り組みました。' : '「もう しってるよ！」に挑戦しました。') + (asked ? '直近は' + asked + '問中、' + lastText(r.last) + 'です。' : '')
      + (down ? '一段やさしい問題（' + lessons()[id].below + '）に下りたのは' + down + '回です。' : '');
  }
  /** lessons gone through that did not come easily, the hardest first; a classmate in its seat is past that */
  function stuck(){
    const weight = l => {
      const r = lessonRec(l.id), down = rec().helps[l.id] || 0;
      if (!r || !r.n || r.out) return 0;
      const missed = r.pend ? r.pend[2] : 0;
      return !r.pend ? 10 + r.n + down : missed || down >= 2 ? missed + down : 0;
    };
    return lessons().filter(weight).sort((a, b) => weight(b) - weight(a) || a.id - b.id);
  }
  /** what「今週やること」says once the gate is open: { mark, head, body, home }, the first thing first */
  function parentWeek(){
    if (!unlocked()) return [];
    const out = [], l = nextLesson(), S = rec();
    const days = Object.values(S.lessons).concat(Object.values(S.units)).map(r => r.d).filter(Boolean);
    const away = days.length ? Store.dayNumber() - Math.max(...days) : 0;
    const pause = () => away >= 7 && !out.length ? '前回から' + away + '日あいています。' : '';
    PLACES.forEach((p, u) => { if (unitReady(u) && !unitDone(u)) out.push({ mark: '◎', head: '単元のまとめ　「' + p.t + '」',
      body: pause() + 'この単元のレッスンは、ひと通り終わりました。まとめは5問です。学校では' + p.month + 'ごろの内容です。' }); });
    if (l) out.push({ mark: out.length ? '○' : '◎', head: '次のレッスン　' + (l.id + 1) + '「' + l.title + '」',
      body: pause() + SchoolHome.aim(l.id) + evidence(l.id) + '学校では' + PLACES[l.unit].month + 'ごろの内容です。1日1レッスンで十分です。', home: SchoolHome.home(l.id) });
    stuck().filter(x => !l || x.id !== l.id).slice(0, 2).forEach(x => out.push({ mark: '△', head: '一緒に見てあげたいところ　' + (x.id + 1) + '「' + x.title + '」',
      body: evidence(x.id) + SchoolHome.aim(x.id), home: SchoolHome.home(x.id) }));
    const balls = lessons().filter(x => mateState(x.id) === 'ball'), ready = balls.filter(x => due(x.id));
    if (balls.length) out.push({ mark: '○', head: '別の日の確かめ　' + balls.length + 'レッスン',
      body: '日をおいて3問中2問を自力で初回正解すると、クラスの仲間が席につきます。' + (ready.length ? 'きょうできるのは' + ready.length + 'レッスンです。' : 'あす以降にできます。') });
    if (!out.length) out.push({ mark: '◎', head: '40レッスンを、すべて終えています',
      body: 'クラスの仲間が40人そろいました。あとは「きょうの れんしゅう」を1日1回。学校で同じ単元に入ったときに、レッスンをもう一度やってみるのもよい復習です。' });
    if (thirsty().length) out.push(SchoolHome.water(thirsty().length));
    return out;
  }
  /** for「入学まで」: where the third lap stands beside the school's own year */
  function parentPace(){
    if (!unlocked()) return '';
    const l = nextLesson(), done = lessons().filter(x => passed(x.id)).length;
    return '3周目「しょうがっこうの さんすう」は、40レッスンのうち' + done + 'レッスンを通過しています。'
      + (l ? '次のレッスンは、学校では' + PLACES[l.unit].month + 'ごろの内容です。' : '')
      + (Store.daysToSchool() > 0 ? '1年生の内容の先取りなので、入学までに終える必要はありません。' : '学校の授業に合わせて、同じ単元のところを開いてみてください。');
  }
  function parentLesson(l){
    const r = lessonRec(l.id), st = mateState(l.id), down = rec().helps[l.id] || 0;
    const [mark, word] = st === 'out' ? ['✓', '確定'] : st === 'ball' ? ['●', '別の日の確かめ待ち'] : r ? ['▲', '取り組み中'] : ['・', 'まだ'];
    return el('details.sp-lesson.' + (r ? st === 'none' ? 'going' : st : 'yet'), { dataset: { lesson: String(l.id) } },
      el('summary', null, el('span.mk', { text: mark, 'aria-hidden': 'true' }),
        el('span.t', null, el('b', { text: (l.id + 1) + ' ' + l.title }),
          el('small', { text: word + (r && r.knew ? '（「もう しってるよ！」で合格）' : '') + (r ? '　直近は ' + lastText(r.last) : '') })),
        el('span.sp-dots', { 'aria-hidden': 'true' }, r ? r.last.flatMap((n, k) => Array.from({ length: n }, () => el('i.k' + k))) : null)),
      el('div.sp-more', null, el('p', { text: SchoolHome.aim(l.id) }),
        el('p.sp-home', null, el('b', { text: 'おうちで' }), SchoolHome.home(l.id)),
        r && r.out ? el('p.sp-water', { text: SchoolHome.watered(r) }) : null,
        down ? el('p', { text: '一段やさしい問題（' + l.below + '）に下りた回数：' + down + '回' }) : null));
  }
  function parentSummary(){
    const p = Rounds.progress(2), S = rec();
    const box = el('section.section.school-parent', null, el('h3', { text: '3周目「しょうがっこうの さんすう」' }));
    if (!unlocked()){
      box.append(el('p', { text: '2周目の確定シール156枚がそろうと開きます（いま ' + p.got + '／' + p.total + '枚）。小学1年生の4〜9月の内容を、教科書の順番で先に学ぶコースです。' }));
      return box;
    }
    box.append(el('p', { text: 'クラスの仲間 ' + seated() + '／40人。いま遊べるのは単元1〜' + PLACES.filter((x, u) => unitLessons(u).length).length + 'の' + lessons().length + 'レッスンです。' + (lessons().length < DESKS ? '続きは準備中です。' : '') + (S.photo ? 'クラス写真を撮りました（' + photoDate(S.photo.d).replace(/ねん |がつ /g, '/').replace('にち', '') + '）。' : '') }),
      el('p', { text: '単元を開くとレッスンの一覧が、レッスンを開くと ねらいと「おうちで」が出ます。小さな四角は、直近に取り組んだ問題です。' }),
      el('p.sp-key', null, ['自力で初回正解', '答え直して正解', 'ヒントを使用'].map((t, k) => el('span', null, el('i.k' + k, { 'aria-hidden': 'true' }), t))));
    /* one unit stands open, the one being worked on: forty lines at once told nobody where that was */
    const next = nextLesson(), wait = PLACES.findIndex((pl, u) => unitReady(u) && !unitDone(u)), now = wait >= 0 ? wait : next ? next.unit : -1;
    PLACES.forEach((pl, u) => {
      const ls = unitLessons(u);
      if (!ls.length) return;
      const got = ls.filter(l => passed(l.id)).length;
      const unit = el('details.sp-unit' + (u === now ? '.now' : ''), { dataset: { unit: String(u) } },
        el('summary', null, el('span.t', null, el('b', { text: (u + 1) + '. ' + pl.t }),
            el('small', { text: '学校では' + pl.month + 'ごろ' + (unitDone(u) ? '　まとめ：自力の最高 ' + S.units[u].b + '／5問' : '') })),
          el('span.sp-got', { text: (u === now ? 'いまここ　' : '') + got + '／' + ls.length }),
          el('span.bar', { 'aria-hidden': 'true' }, el('i', { style: { width: got / ls.length * 100 + '%' } }))),
        ls.map(parentLesson));
      unit.open = u === now;
      box.append(unit);
    });
    box.append(el('details.lab-parent-more', null, el('summary', { text: 'くわしく（進め方・シールの決まり）' }),
      el('p', { text: '1レッスンは9問です（準備2・試す1・見つける1・練習4・使う1）。準備でまちがえると、やさしい問題などが3問増えます。練習で3回まちがえると（1レッスン2回まで）、一段やさしい問題を2問してから、同じ問題に戻ります。' }),
      el('p', { text: '記録に数えるのは後ろの5問だけです。5問中3問をヒントなしで初回正解するとボールに入り、別の日の3問中2問で席につきます（5問全部なら、その日に席につきます）。「もう しってるよ！」は5問中4問で合格です。3回取り組めば、届かなくても次のレッスンが開きます。' }),
      el('p', { text: SchoolHome.waterNote }),
      el('p', { text: '単元の順番とねらいは東京書籍の年間指導計画（前期）に合わせ、問題と絵はすべて自作です。1・2周目の星・シールの枚数・まちがいの記録には影響しません。' })));
    return box;
  }
  /** the app woke on another day: a classroom drawn yesterday has new balls to open */
  function newDay(){ if (UI.currentName() === 'school' && !roomEl.hidden && drawnDay !== Store.dayNumber()) room(); }

  return {
    door, justOpened, NEWS, open: openSchool, openLesson, unlocked, greeting, collection, parentSummary, parentWeek, parentPace, stickerInfo, newDay, mateState, lessonOpen,
    photo, unitReady, unitDone, seated, due, thirsty, timetable, stickerKey, PLACES,
    get state(){ return run ? { kind: run.kind, id: run.id, at: run.at, stage: cur() ? cur().stage : null, phase: run.phase, misses: run.misses, part: Object.assign({}, run.part), returned: run.returned,
      helped: run.helped, outcomes: run.outcomes.slice(), steps: run.steps.map(s => s.stage), got: run.got, key: run.q ? run.q.key : null }
      : { phase: roomEl && !roomEl.hidden ? 'room' : 'none' }; },
    _test: {
      instant(on){ instant = !!on; }, start, stop, api, settle,
      get q(){ return run && run.q; }, get want(){ return want; },
      /** show one question on its own, as the first of a run of its lesson */
      show(id, make){ start('lesson', id); run.steps = [Object.assign(step('drill', id, make, 1))]; run.at = 0; run.keys = []; ask(); },
      /** the present question the right way, pressed as a child would, every part of it */
      solve(){
        const q = run && run.q;
        for (let i = 0; i < 60 && run && run.q === q && run.phase === 'play'; i++){
          if (want){ const b = 'key' in want ? $$('.lab-key', padEl).find(x => x.dataset.v === String(want.key)) : $$('.lab-choice', padEl)[want.i]; b.click(); }
          else q.solve(api);
        }
      },
      /** one wrong answer to it; false where there is no wrong one (tracing) */
      wrong(){
        if (want && 'key' in want) $$('.lab-key', padEl).find(x => x.dataset.v !== String(want.key)).click();
        else if (want) $$('.lab-choice', padEl).find((b, i) => i !== want.i).click();
        else if (run.q.fail) run.q.fail(api); else return false;
        return true;
      }
    }
  };
})();
