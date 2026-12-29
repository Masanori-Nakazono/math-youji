/* ===========================================================
   05 — the games, the worlds they belong to, and what is open
   =========================================================== */
'use strict';

const Games = {
  list: [],
  byId: Object.create(null),   // names come from read-in records too:「constructor」is no game
  add(def){ this.list.push(def); this.byId[def.id] = def; return def; }
};

/* `stage` says which half of the app a world belongs to. Everything the app
   shipped with is 入学前 ('pre'); 'g1' is the 小学1年生 classroom, which stays shut
   until every 入学前 level is cleared. A world with no stage is 'pre', so nothing that
   existed before has to say so. */
const WORLDS = [
  { id: 'shima', name: 'かずの しま',    sub: 'かぞえる・すうじ',       color: 'var(--c-blue)' },
  { id: 'umi',   name: 'くらべる うみ',  sub: 'くらべる・じゅんばん',   color: 'var(--c-green)' },
  { id: 'yama',  name: 'けいさんの やま', sub: 'あわせる・のこりは',    color: 'var(--c-red)' },
  { id: 'mori',  name: 'かたちの もり',  sub: 'かたち・きまり・とけい', color: 'var(--c-purple)' },
  { id: 'kyoshitsu', name: '1ねんせいの きょうしつ', sub: 'なかま・1たい1・20までの かず・しき',
    color: 'var(--c-orange)', stage: 'g1' }
];

// The stable reward key remains the storage identity; artwork is a display layer.
const STICKER_POOL = Object.values(POKEMON_MANIFEST.pokemon).map(p => p.name);
function stickerFor(key){ return PokemonStickers.reward(key).name; }

/* ===========================================================
   stages — relevant preparation for each 小学1年生 game
   ===========================================================
   Each classroom game opens after its own short preparation route: confirmed
   clears or sustained unaided first answers. Collection progress is counted
   separately. Once a game opens, its saved entrance stays open through errors,
   backup restoration and future catalog changes. Legacy global entrances and
   a parent's manual entrance continue to open the whole classroom. */
const Progress = (() => {
  const stageOf = g => g.stage || 'pre';

  /** every sticker slot belonging to one stage, plain and gold — what the book draws */
  function slots(stage){
    const out = [];
    Games.list.forEach(g => {
      if (stageOf(g) !== stage) return;
      g.levels.forEach((lv, i) => out.push(g.id + ':' + i, g.id + ':' + i + ':g'));
    });
    return out;
  }

  /** one plain sticker per level, used by collection progress and named gaps */
  function gateSlots(stage){
    const out = [];
    Games.list.forEach(g => {
      if (stageOf(g) !== stage) return;
      g.levels.forEach((lv, i) => out.push(g.id + ':' + i));
    });
    return out;
  }

  function count(stage){
    const all = gateSlots(stage);
    let got = 0;
    // confirmed clears only: a provisional one has not yet been shown on another day
    all.forEach(k => { if (Store.hasConfirmed(k)) got++; });
    return { got, total: all.length };
  }

  /* Each 小1 game has a short, relevant preparation route. Clearing a level
     confirms it; sustained daily retrieval can confirm readiness as well. */
  const G1_PATHS = {
    g1set:   [['count', 0], ['numeral', 0]],
    g1pair:  [['count', 1], ['compare', 1]],
    g1teen:  [['numeral', 2], ['bond', 2], ['ten', 1]],
    g1shiki: [['add', 0], ['sub', 0]]
  };
  function levelReady(id, i){
    if (Store.hasConfirmed(id + ':' + i)) return true;
    return Store.recentCount(id, i) >= 6 && Store.recentAccuracy(id, i) >= .75;
  }
  function g1GameOpen(g){
    if (stageOf(g) !== 'g1') return false;
    if (Store.data.g1Open || Store.data.g1Reached) return true;
    if (Store.hasG1GameOpen(g.id)) return true;
    // Older records have no per-game latch. Actual lessons/checks already met
    // are evidence that this game was open; preserve only that game's entrance.
    const previouslyMet = g.levels.some((lv, i) => Store.hasSticker(g.id + ':' + i)
      || Store.stars(g.id, i) > 0 || Store.plays(g.id, i) > 0
      || Store.recentCount(g.id, i) > 0 || Store.introduced(g.id, i))
      || Store.milestones().some(m => m.gameId === g.id);
    const path = G1_PATHS[g.id] || [];
    if (!previouslyMet && (!path.length || !path.every(([id, i]) => levelReady(id, i)))) return false;
    Store.markG1GameOpen(g.id);
    return true;
  }
  function preparation(g){
    return (G1_PATHS[g.id] || []).map(([id, levelIndex]) => ({
      game: Games.byId[id], levelIndex, ready: levelReady(id, levelIndex)
    })).filter(p => p.game);
  }
  function pathProgress(g){
    const path = G1_PATHS[g.id] || [];
    return { got: path.filter(([id, i]) => levelReady(id, i)).length, total: path.length };
  }
  function unlockHint(g){
    const p = pathProgress(g);
    return p.total ? 'じゅんびの あそびを ' + p.got + '／' + p.total + ' できたら ひらくよ' : 'じゅんびが できたら ひらくよ';
  }

  /** the same, said: a voice reads「1／3」as a fraction */
  function unlockSay(g){
    const p = pathProgress(g), left = p.total - p.got;
    return left > 0 ? '準備の遊びが、あと、' + tsuKana(left) + '、できたら、開くよ。' : '準備ができたら、開くよ。';
  }

  /** true when at least one classroom game is open, including legacy/manual entrances */
  function g1Open(){
    if (Store.data.g1Open || Store.data.g1Reached) return true;
    return Games.list.some(g => stageOf(g) === 'g1' && g1GameOpen(g));
  }

  return {
    stageOf,
    slots,
    gateSlots,
    /** { got, total } over confirmed 入学前 clears, separate from classroom readiness */
    preStickers: () => count('pre'),
    levelReady,
    g1GameOpen,
    preparation,
    pathProgress,
    unlockHint, unlockSay,
    /** levels cleared provisionally, waiting for another day */
    pendingCount: stage => gateSlots(stage).filter(k => Store.isPending(k)).length,
    g1Open,
    /** opened by hand from the parent page; never reversible */
    openG1(){ Store.setPref('g1Open', true); }
  };
})();

/** Is this game's half of the app open at all? */
function stageOpen(g){ return Progress.stageOf(g) === 'pre' || Progress.g1GameOpen(g); }
/** The gate every question-drawing surface asks: open stage AND unlocked level. */
function levelOpen(g, i){ return stageOpen(g) && Store.levelUnlocked(g.id, i); }
