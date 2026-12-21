/* ===========================================================
   89 — まえの じぶんと せいくらべ (marks on a growth post)
   =========================================================== */
'use strict';

/* Everything the child is shown about progress piles up — stars, stickers, hearts,
   berries — and none of it says「前より できる」. A child three months in, on to
   adding and taking away where a right answer comes slower, sees the same as on any
   other day. In three preregistered experiments with 319 four-to-six-year-olds,
   children shown that they were getting better stuck with a hard task longer than
   children shown the same final score reached flat, and the difference came from
   flat performance taking the will away (Leonard et al., 2023). Young children judge
   themselves against their own past rather than against other children.

   So the album gets a post like the one in a hallway that a child's height is marked
   on, and the marks are things the child can do now that they could not before:

   - the first day: the「はじめの ぼうけん」games the child missed then and has a
     coloured sticker for now can be tried again, one question, from the album. Only
     those — a miss here would be the flat line all over again. Right first time and
     on their own, it goes on the post;
   - a fact the child used to get wrong and now gets right four times running;
   - once a month, set beside last month: more facts sure, more stickers.

   Only what really went up is shown, never what went down, and never another child.
   Nothing graded reads any of it; it is the child's across both laps. */
const Growth = (() => {
  const FACT_PER_DAY = 2;       // a backlog of recovered facts goes on a few at a time

  const lap1 = () => Store.roundData(1) || Store.data;
  const pad2 = n => String(n).padStart(2, '0');
  const monthKey = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  const monthName = key => Number(key.slice(5)) + 'がつ';
  const dateText = day => { const d = Store.dateOfDay(day); return (d.getMonth() + 1) + '/' + d.getDate(); };
  const dateKana = day => { const d = Store.dateOfDay(day); return (d.getMonth() + 1) + 'がつ' + d.getDate() + 'にち'; };

  /** the day the child began: the first-day check, or the first day the app was used */
  function startDay(){
    const dg = lap1().diagnostic;
    if (dg && Number.isFinite(dg.completedDay)) return dg.completedDay;
    const made = Store.data.createdAt || Date.now();
    return Store.dayNumber() - Math.max(0, Math.floor((Date.now() - made) / 86400000));
  }

  /* ---------------- what can go on the post ---------------- */
  /** first-day games missed then and coloured in now, not yet tried again here */
  function thenGames(){
    const r = lap1(), dg = r.diagnostic;
    if (!dg || !Array.isArray(dg.outcomes)) return [];
    const out = [];
    dg.outcomes.forEach(o => {
      const g = Games.byId[o.gameId];
      if (!g || o.clean || out.some(x => x.game === g)) return;
      const li = Math.max(0, Math.min(g.levels.length - 1, o.levelIndex || 0));
      const k = g.id + ':' + li;
      if (!(r.stickers || []).includes(k) || (r.pending && r.pending[k])) return;
      if (Store.hasGrowthMark('then:' + g.id)) return;
      out.push({ game: g, levelIndex: li });
    });
    return out;
  }
  /** facts that were missed once and are right the last four times or more */
  function recovered(){
    const facts = Store.data.facts || {}, recent = Store.data.factRecent || {};
    const out = [];
    for (const k of Object.keys(recent)){
      const s = String(recent[k] || '');
      const run = /1{4,}$/.exec(s);
      if (s.length < 5 || !run) continue;
      const before = s.slice(0, s.length - run[0].length);
      const misses = (before.match(/0/g) || []).length;
      const label = facts[k] && facts[k][3];
      if (!misses || !label || Store.hasGrowthMark('fact:' + k)) continue;
      out.push({ key: k, label, misses });
    }
    return out.sort((a, b) => b.misses - a.misses);
  }
  /** [facts sure (the last two right), coloured level stickers] */
  /* Always the first lap, as thenGames reads it: taken from whichever lap was on
     show, a month on the second lap set against one on the first read as「39こ ふえた」
     that nobody had done. */
  function snapshot(){
    const r = lap1();
    const recent = r.factRecent || {};
    const sure = Object.keys(recent).filter(k => /11$/.test(String(recent[k] || ''))).length;
    const stickers = (r.stickers || []).filter(k => /^[A-Za-z0-9]+:\d+$/.test(k)
      && Games.byId[k.split(':')[0]] && !(r.pending && r.pending[k])).length;
    return [sure, stickers];
  }

  /** put on the post whatever has newly become true; returns the marks added */
  function scan(){
    const added = [];
    const key = monthKey(new Date());
    if (!Store.growthMonth(key)){
      const now = snapshot();
      const prev = Object.keys(Store.growthMonths()).filter(k => k < key).sort().pop();
      Store.setGrowthMonth(key, now);
      if (prev){
        const p = Store.growthMonth(prev);
        const facts = now[0] - p[0], stickers = now[1] - p[1];
        const bits = [];
        if (facts > 0) bits.push('できる もんだいが ' + facts + 'こ');
        if (stickers > 0) bits.push('いろの シールが ' + stickers + 'まい');
        if (bits.length && Store.addGrowthMark('month:' + key, 'month', monthName(prev) + 'より ' + bits.join('、') + ' ふえた'))
          added.push(Store.growthMarks().pop());
      }
    }
    const today = Store.dayNumber();
    let n = Store.growthMarks().filter(m => m.k === 'fact' && m.d === today).length;
    for (const c of recovered()){
      if (n >= FACT_PER_DAY) break;
      if (Store.addGrowthMark('fact:' + c.key, 'fact', c.label)){ n++; added.push(Store.growthMarks().pop()); }
    }
    return added;
  }

  /* ---------------- how a mark reads ---------------- */
  function markText(m){
    if (m.k === 'then') return { b: m.t, s: 'はじめた ひは むずかしかった → いまは できた！' };
    if (m.k === 'fact') return { b: m.t, s: 'まえは まちがえた → いまは つづけて せいかい' };
    return { b: m.t, s: 'ひとつきで のびたよ' };
  }
  function markSay(m){
    if (m.k === 'then') return m.t + '。初めた日は、難しかったけど、今は、できたね。';
    if (m.k === 'fact') return m.t + '。前は、間違えたけど、今は、続けて正解しているよ。';
    return m.t + '。';
  }
  const ICON = { then: '⏪', fact: '💡', month: '📅' };

  /** the post: the first day at the bottom, the newest mark at the top */
  function post(opts){
    const o = opts || {};
    const marks = Store.growthMarks();
    const shown = marks.slice(-(o.max || 6));
    const wrap = el('div.growth-post' + (o.big ? '.big' : ''), { role: 'list', 'aria-label': 'せいくらべ' });
    shown.slice().reverse().forEach(m => {
      const t = markText(m);
      wrap.append(el('button.growth-mark.k-' + m.k + (o.fresh === m.id ? '.fresh' : ''), { type: 'button', role: 'listitem',
        onclick(){ Sound.sfx.tap(); Sound.say(markSay(m), { delay: 40 }); } },
        el('span.growth-notch', { 'aria-hidden': 'true' }),
        el('span.growth-date', { text: dateText(m.d) }),
        el('span.growth-icon', { text: ICON[m.k] || '⭐', 'aria-hidden': 'true' }),
        el('span.growth-text', null, el('b', { text: t.b }), el('small', { text: t.s }))));
    });
    if (marks.length > shown.length)
      wrap.append(el('div.growth-more', { text: '…ほかに ' + (marks.length - shown.length) + 'こ' }));
    const sd = startDay();
    wrap.append(el('button.growth-mark.k-start', { type: 'button', role: 'listitem',
      onclick(){ Sound.sfx.tap(); Sound.say(dateKana(sd) + '。ここから、始まったよ。', { delay: 40 }); } },
      el('span.growth-notch', { 'aria-hidden': 'true' }),
      el('span.growth-date', { text: dateText(sd) }),
      el('span.growth-icon', { text: '🌱', 'aria-hidden': 'true' }),
      el('span.growth-text', null, el('b', { text: 'はじめた ひ' }), el('small', { text: 'ここから スタート' }))));
    return wrap;
  }

  /** the album's top: the post, and the first day's problem to try again */
  function section(){
    scan();
    const box = el('section.growth');
    box.append(el('div.growth-head', null, el('span', { text: '📏', 'aria-hidden': 'true' }),
      el('b', { text: 'せいくらべ' }), el('small', { text: 'まえの じぶんと くらべよう' })));
    box.append(post());
    const t = thenGames()[0];
    if (t) box.append(el('button.btn.btn-accent.growth-then', { type: 'button', dataset: { game: t.game.id },
      onclick(){ Sound.sfx.tap(); startThen(t); } },
      el('span', { text: '⏪', 'aria-hidden': 'true' }),
      el('span', { text: 'はじめた ひの もんだいに もういちど（' + t.game.name + '）' })));
    if (!Store.growthMarks().length && !t)
      box.append(el('div.growth-empty', { text: 'できるように なったら ここに しるしが つくよ' }));
    return box;
  }
  const sectionSay = () => {
    const n = Store.growthMarks().length;
    return n ? 'せいくらべの柱に、しるしが' + tsuKana(n) + '、ついているよ。' : '';
  };

  /* ---------------- the first day's problem, again ---------------- */
  function startThen(t){
    Session.startOne({ game: t.game, level: t.game.levels[t.levelIndex], levelIndex: t.levelIndex }, {
      title: 'はじめた ひの もんだい　' + t.game.name,
      onShow(playNode){
        const note = el('div.one-note.growth-note', null,
          el('span', { text: '⏪', 'aria-hidden': 'true' }), el('span', { text: 'はじめた ひ（' + dateText(startDay()) + '）に むずかしかった もんだい' }));
        const prompt = $('.prompt', playNode);
        if (prompt) prompt.after(note);
      },
      line: dateKana(startDay()) + 'に、難しかった問題だよ。今なら、どうかな？',
      onDone(r){ thenDone(t, r.clean); },
      onQuit(){ ProgressAlbum.open(); }
    });
  }

  let node, bodyEl, lastSay = '';
  function build(){
    if (node) return node;
    bodyEl = el('div.growth-done');
    node = el('div#growth', null,
      el('div.topbar', null,
        el('button.btn.btn-ghost.btn-round', { type: 'button', 'aria-label': 'もどる',
          onclick(){ Sound.sfx.tap(); ProgressAlbum.open(); } }, '←'),
        el('h2', { text: 'せいくらべ' }), speakBtn(() => lastSay)),
      bodyEl);
    return UI.register('growth', node);
  }
  function thenDone(t, clean){
    build(); clear(bodyEl);
    const sd = dateKana(startDay());
    let fresh = null;
    if (clean && Store.addGrowthMark('then:' + t.game.id, 'then', t.game.name)) fresh = 'then:' + t.game.id;
    const msg = clean ? ['はじめた ひは むずかしかった ' + t.game.name + '、いまは できたね！',
                         sd + 'は、難しかった' + t.game.name + '、今は、できたね！柱に、しるしがついたよ。']
                      : ['さいごまで やったね。また こんど ためして みよう',
                         '最後まで、やったね。また今度、試してみよう。'];
    lastSay = msg[1];
    bodyEl.append(...[
      mascotSVG(clean ? 'cheer' : 'happy', clean ? 'cheer' : 'talk'),
      el('div.growth-done-msg', { text: msg[0] }),
      clean ? post({ fresh, max: 4, big: true }) : null,
      el('div.ss-end-actions', null,
        el('button.btn.btn-accent', { type: 'button', onclick(){ Sound.sfx.tap(); ProgressAlbum.open(); } }, '📒 アルバムを みる'),
        el('button.btn', { type: 'button', onclick(){ Sound.sfx.tap(); Home.render(); UI.show('home', { replace: true }); } }, '🏠 ホーム'))
    ].filter(Boolean));
    UI.show('growth', { replace: true });
    if (clean){ Sound.sfx.finish(); UI.confetti(60); }
    Sound.say(msg[1], { delay: 300 });
  }

  /** for the result screen, at most once a week: a mark that just went on */
  function resultNews(){
    const fresh = scan();
    if (!fresh.length || Store.dayNumber() - Store.growthNews() < 7) return null;
    Store.setGrowthNews();
    const m = fresh[fresh.length - 1];
    return el('button.growth-news', { type: 'button',
      onclick(){ Sound.sfx.tap(); ProgressAlbum.open(); } },
      el('span', { text: '📏', 'aria-hidden': 'true' }),
      el('span', { text: 'せいくらべに しるしが ついたよ：' + m.t }),
      el('small', { text: 'アルバムで みる ▶' }));
  }

  return { scan, section, sectionSay, post, thenGames, recovered, startThen, resultNews, startDay, snapshot, build };
})();
