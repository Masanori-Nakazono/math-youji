/* ===========================================================
   89 — first-run diagnostic and recommendations
   =========================================================== */
'use strict';

const Diagnostic = (() => {
  const ORDER = ['count', 'numeral', 'seq', 'compare', 'ordinal', 'measure',
                 'bond', 'shape', 'pattern', 'clock'];

  function shouldRun(){
    return !Store.data.diagnostic
      && Store.totalStars() === 0
      && Object.keys(Store.data.recent || {}).length === 0;
  }

  function recommendFrom(outcomes){
    const xs = outcomes || [];
    for (const id of ORDER){
      const x = xs.find(o => o.gameId === id);
      if (x && !x.clean) return { gameId: id, levelIndex: 0 };
    }
    return { gameId: 'flash', levelIndex: 0 };
  }

  /* The order the six-month roadmap actually walks. 「いまの おすすめ」 used to know
     only five of the sixteen 入学前 games, so a child who followed it every day was
     told to replay いくつと いくつ L1 for the rest of the year: 180 simulated days of
     きょうの れんしゅう + おすすめ cleared 15 of the 48 levels at 95% accuracy and 33 at
     75% — the door that opens 小学1年生 never opened, and the *more* accurate the
     child, the less they were moved on, because the only way past those five games
     was the「struggling」rescue below, which an accurate child never trips.

     Everything registered is walked, in curriculum order; a game added later and
     not named here still lands at the end rather than dropping out. */
  const ROADMAP = ['count', 'flash', 'numeral', 'seq', 'trace',
                   'compare', 'ordinal', 'measure',
                   'bond', 'ten', 'add', 'sub',
                   'shape', 'sort', 'pattern', 'clock',
                   'g1set', 'g1pair', 'g1teen', 'g1shiki'];
  function roadmap(){
    const seen = new Set(), out = [];
    ROADMAP.forEach(id => { if (Games.byId[id]){ out.push(id); seen.add(id); } });
    Games.list.forEach(g => { if (!seen.has(g.id)) out.push(g.id); });
    return out;
  }

  /* Done with a level = it has its clear sticker. Deliberately the same thing the
     door counts, so the level おすすめ names is always a level the door is waiting
     for — and a ★★★ level can never be recommended again. */
  /* A provisional clear counts as done here — the day it was earned, naming it again
     would send the child straight back — until a check on another day fails. Then
     the gap is real, and おすすめ goes back for it. */
  const cleared = (id, i) => Store.hasSticker(id + ':' + i) && !Store.checkFailed(id + ':' + i);

  /* A level tried three times without a pass has already opened the next one — the
     rule that no child is left at a padlock. おすすめ did not follow it: it named the
     first uncleared level, so one level a child could not yet pass was named every
     day and nothing after it ever came up. Once it has had its three goes it rests
     for a few days, and the roadmap moves on; it comes back afterwards, and it comes
     back at once if there is nothing else left to name. */
  const REST_DAYS = 3;
  const resting = (id, i) => !cleared(id, i) && Store.plays(id, i) >= 3 && Store.daysSince(id, i) < REST_DAYS;

  function nextUncleared(){
    for (const skipResting of [true, false]){
      for (const id of roadmap()){
        const g = Games.byId[id];
        if (!g) continue;
        for (let i = 0; i < g.levels.length; i++){
          if (!levelOpen(g, i) || cleared(id, i)) continue;
          if (skipResting && resting(id, i)) continue;
          return { gameId: id, levelIndex: i };
        }
      }
    }
    return null;
  }

  /** The weakest open level with enough evidence to say so, or null.
      `unclearedOnly` leaves out levels that already have their clear sticker. */
  function weakestLevel(unclearedOnly){
    let weakest = null;
    Games.list.forEach(g => g.levels.forEach((lv, i) => {
      if (!levelOpen(g, i)) return;
      if (unclearedOnly && (cleared(g.id, i) || resting(g.id, i))) return;
      const n = Store.recentCount(g.id, i);
      if (n < 4) return;
      const acc = Store.recentAccuracy(g.id, i);
      if (!weakest || acc < weakest.acc) weakest = { gameId: g.id, levelIndex: i, acc };
    }));
    return weakest;
  }

  /* Below this, the child is not making progress and the day is better spent going
     back. It used to be .75 — but 75% first-try is a pass (★★), so an ordinary child
     was held on the same level instead of being shown the next one. Rescue is for
     being stuck, not for being imperfect. */
  const STUCK = 0.60;

  function current(){
    /* Rescue is for a level the child has not got past yet. A cleared level that
       has gone shaky is what きょうの れんしゅう and にがて あつめ are for — rescuing it
       here had no exit: a child at 40% on a cleared level was named it day after day
       (a median of 49 days in simulation) while nothing new came up. An uncleared
       level does have one: clearing it takes it out of here. */
    const stuck = weakestLevel(true);
    if (stuck && stuck.acc < STUCK) return stuck;

    /* はじめの ぼうけん picked a starting point; honour it until it is cleared. */
    const first = Store.data.diagnostic && Store.data.diagnostic.recommended;
    if (first && Games.byId[first.gameId]
        && levelOpen(Games.byId[first.gameId], first.levelIndex || 0)
        && !cleared(first.gameId, first.levelIndex || 0)
        && !resting(first.gameId, first.levelIndex || 0)) return first;

    const next = nextUncleared();
    if (next) return next;

    // everything open is cleared: go back to whatever is shakiest rather than
    // naming a level that has nothing left to give
    const weakest = weakestLevel();
    if (weakest) return weakest;
    let lowest = null;
    Games.list.forEach(g => g.levels.forEach((lv, i) => {
      if (!levelOpen(g, i)) return;
      const s = Store.stars(g.id, i);
      if (!lowest || s < lowest.stars) lowest = { gameId: g.id, levelIndex: i, stars: s };
    }));
    return lowest || { gameId: 'count', levelIndex: 0 };
  }

  function startRecommended(){
    const r = current(), g = r && Games.byId[r.gameId];
    if (g && g.levels[r.levelIndex]){
      if (g.intro !== false && !Store.introduced(g.id, r.levelIndex)) FirstSteps.open(g, r.levelIndex);
      else Session.startLevel(g, r.levelIndex);
    }
    else Session.startDaily(10);
  }

  return { shouldRun, recommendFrom, current, startRecommended, nextUncleared };
})();
