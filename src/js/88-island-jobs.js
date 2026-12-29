/* ===========================================================
   88 — しまの おしごと: filling a boat or a snack box
   =========================================================== */
'use strict';

const IslandJobs = (() => {
  const SCENES = {
    boat: { icon: '⛵️', item: '🐥', label: 'ふねに のせる', count: hikiText, there: 'いるよ' },
    snack: { icon: '🧺', item: '🍎', label: 'おやつを つめる', count: n => n + 'こ', there: 'あるよ' }
  };
  let node, sceneButtons, prompt, slots, actions, message, scene = 'boat';
  function build(){
    if (node) return node;
    sceneButtons = el('div.job-scenes'); prompt = el('div.job-prompt');
    slots = el('div.job-slots'); actions = el('div.job-actions');
    message = el('div.job-message', { role: 'status', 'aria-live': 'polite' });
    node = el('div#island-jobs', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'しまに もどる',
          onclick(){ Sound.sfx.tap(); StickerWorld.open(); } }, '←'),
        el('h2', { text: 'しまの おしごと' }), speakBtn(() => jobSpeech())),
      sceneButtons, prompt, slots, message, actions);
    Object.keys(SCENES).forEach(k => sceneButtons.append(el('button.btn.job-scene', {
      type: 'button', onclick(){ Sound.sfx.tap(); scene = k; Store.startIslandJob(k); render(); Sound.say(jobSpeech(), { delay: 120 }); }
    }, SCENES[k].icon + ' ' + SCENES[k].label)));
    return UI.register('island-jobs', node);
  }
  function jobSpeech(){
    const j = Store.islandJob(scene), s = SCENES[scene];
    if (!j) return '島のお仕事を選んでね。';
    if (j.done) return j.start + 'と' + (j.size - j.start) + 'で' + j.size + '。できた場面が島に残ったよ。';
    if (j.placed === j.size - j.start) return 'いくつ増やしたかな。新しく置いたものを数えてね。';
    return tsuKana(j.size) + 'の場所に、' + s.count(j.start) + s.there + '。空いているところに一つずつ置こう。';
  }
  const action = (label, fn, accent, repeat) => el('button.btn' + (accent ? '.btn-accent' : ''),
    { type: 'button', dataset: repeat ? { repeat } : {}, onclick(){ Sound.sfx.tap(); fn(); } }, label);
  function render(){
    build();
    const j = Store.startIslandJob(scene), s = SCENES[scene];
    $$('.job-scene', sceneButtons).forEach((b, i) => b.classList.toggle('selected',
      Object.keys(SCENES)[i] === scene));
    prompt.textContent = j.done ? s.icon + '　' + s.label + '　かんせい！'
      : j.placed === j.size - j.start ? 'あたらしく いくつ いれたかな？'
      : s.icon + '　' + j.size + 'この ばしょに ' + s.count(j.start) + '。あいた ところに いれよう';
    clear(slots);
    for (let i = 0; i < j.size; i++){
      const next = !j.done && i === j.start + j.placed && j.placed < j.size - j.start;
      slots.append(el((next ? 'button' : 'span') + '.job-slot' + (i >= j.start ? '.new' : '')
        + (next ? '.next' : ''), {
        type: next ? 'button' : undefined,
        text: i < j.start + j.placed ? s.item : '·',
        'aria-label': next ? 'ここに ひとつ いれる'
          : i < j.start + j.placed ? (i < j.start ? 'はじめから いた' : 'あたらしく いれた') : 'あいている',
        onclick: next ? () => { Store.addIslandJobPiece(scene); Sound.sfx.place(); render();
          Sound.say(jobSpeech(), { delay: 100 }); } : undefined
      }));
    }
    clear(actions); message.textContent = '';
    if (j.done){
      message.textContent = j.start + ' と ' + (j.size - j.start) + ' で ' + j.size + '！';
      actions.append(action('🏡 しまを みる', () => StickerWorld.open(), true),
        action('🔄 あたらしい おしごと', () => { Store.startIslandJob(scene, true); render(); Sound.say(jobSpeech(), { delay: 120 }); }));
    } else if (j.placed < j.size - j.start){
      actions.append(action('+1 ' + s.item + ' ひとつ いれる', () => {
        Store.addIslandJobPiece(scene); render(); Sound.say(jobSpeech(), { delay: 100 });
      }, true, 'job-add'));           // pressed again and again: every press is one thing
    } else {
      const answer = j.size - j.start;
      const options = [answer, answer - 1, answer + 1].filter(x => x >= 1 && x <= 10).sort((a, b) => a - b);
      options.forEach(n => actions.append(action(s.count(n), () => {
        if (n !== answer){
          message.textContent = 'あたらしく いれた ' + s.item + ' を かぞえてみよう';
          Sound.say('新しく入れたものを数えてみよう。', { delay: 100 });
          return;
        }
        Store.finishIslandJob(scene); Sound.sfx.finish(); render();
        Sound.say(jobSpeech(), { delay: 180 });
      }, false)));
    }
  }
  function open(which){
    if (SCENES[which]) scene = which;
    render(); UI.show('island-jobs'); Sound.say(jobSpeech(), { delay: 150 });
  }
  return { build, render, open };
})();
