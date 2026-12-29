/* ===========================================================
   90 — the first screens: title, how to play, and getting ready for the classroom
   =========================================================== */
'use strict';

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
            returnHome();
          } else if (Store.round() === 2){
            returnHome();
          } else if (!Store.data.orientation) Orientation.open();
          else if (Diagnostic.shouldRun()) Session.startDiagnostic();
          else {
            returnHome();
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
