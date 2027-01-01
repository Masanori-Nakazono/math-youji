/* ===========================================================
   02 — progress storage (per-device, localStorage; degrades to memory)
   =========================================================== */
'use strict';

/* What「考えずに言える」means in milliseconds for the number facts in けいさんの やま.
   Under FAST the answer arrived; over SLOW it was worked out — almost always by
   counting. Between the two it is on its way. These are deliberately generous:
   the point is to tell retrieval from counting, not to run a race. */
const FLUENT_FAST_MS = 3000, FLUENT_SLOW_MS = 9000;
const TREASURE_WORLDS = ['shima', 'umi', 'yama', 'mori', 'kyoshitsu'];
const reviewRecordValid = (k, v) => !!v && typeof v === 'object' && !Array.isArray(v)
  && (/^r2:(?:[0-9]|1[0-9])$/.test(k) || /^r2chapter:[0-4]$/.test(k))
  && Number.isInteger(v.day) && v.day >= 0 && Number.isSafeInteger(v.at) && v.at >= 0
  && Number.isInteger(v.runs) && v.runs >= 1 && ['lesson', 'check', 'chapter'].includes(v.kind)
  && (k.startsWith('r2chapter:') ? v.kind === 'chapter' : v.kind !== 'chapter')
  && [v.independent, v.revised, v.supported].every(n => Number.isInteger(n) && n >= 0 && n <= 8)
  && v.independent + v.revised + v.supported === ({lesson:8, check:3, chapter:5})[v.kind];

const Store = (() => {
  const KEY = 'kazu-no-bouken.v1';
  const blank = () => ({
    stars: {},        // "gameId:levelIndex" -> 0..3
    plays: {},        // "gameId:levelIndex" -> attempts
    seen:  {},        // gameId -> total questions answered
    firstTry: {},     // gameId -> [correctFirstTry, total] (lifetime)
    /* Per-game aggregates can only ever say "this game is shaky". These two say
       *what* is shaky and *when* — which is what lets the app come back to the
       exact fact the child missed, and lets the parent page name it. */
    /* facts: item key -> [asked, firstTryRight, lastDayNumber, label,
                           "gameId:levelIndex", typicalMs, {missKind: count}]
       The last slot is *what kind* of wrong it was. Right/wrong is one bit and it
       cannot separate a child who read back the part they could see from one who
       was a single count out — see 06-miss.js. */
    facts: {},
    factRecent: {},  // item key -> last 12 first-try outcomes; recovered facts can graduate
    recent: {},       // "gameId:levelIndex" -> last 30 first-try outcomes, "1011…"
    last:  {},        // "gameId:levelIndex" -> day number last played
    swift: {},        // "gameId:levelIndex" -> 1 when cleared without counting
    /* "gameId:levelIndex" -> 1 once the hand has shown this level's method and the
       child has done one alongside it. Until then, opening the level starts with
       those two questions instead of a test. */
    intro: {},
    /* Observed progress only; seeing a method and solving alone stay distinct. */
    milestones: {},  // "game:level:kind" -> {day, label of an actual question}
    /* "gameId:levelIndex" -> [clearDay, lastCheckDay, failedChecks]. A clear below
       ★★★ goes on the shelf provisionally: eight questions at 4 right is a pass that
       random tapping reaches on a three-choice level about one time in four. It is
       confirmed by two of three right on another day (or by clearing it again on
       another day, or by ★★★). The door and おすすめ count confirmed clears. */
    pending: {},
    stickers: [],     // earned sticker keys
    treasures: [],    // world IDs whose chest was opened; separate from stickers
    daily: {},        // "YYYY-MM-DD" -> questions done
    practice: [0, 0],   // [firstTryRight, total] across きょうの れんしゅう
    practiceDays: {}, // "YYYY-MM-DD" -> 1 only after the whole daily set is finished
    diagnostic: null, // { completedDay, outcomes, recommended }
    orientation: false,
    missions: {},     // "YYYY-MM-DD" -> { id, gameId, text, prompt, done, reviewed }
    /* A child can put the stickers they earned somewhere of their own.  This is
       deliberately presentation-only: moving a rabbit around must not be able to
       change a learning record or an unlock.  Coordinates are percentages so the
       picture survives an iPad rotation and a different-sized iPad. */
    stickerWorld: { background: 'meadow', items: {} },
    /* The Pokémon the child chose to bring along (a sticker key, 'lap2:' for the
       second lap), or ''. Presentation only, like the island: it walks beside the
       questions and changes no record. It belongs to the child across both laps. */
    buddy: '',
    /* Berries to give the Pokémon on the island: one for each finished sitting, a
       few a day, a small basket at most — a reason to visit the island after the
       questions rather than instead of them. [day, earned that day] keeps the
       daily limit. Like the island itself, no learning record reads them. */
    berries: 0,
    berryDay: [0, 0],
    /* How well the child and each Pokémon know each other: sticker key ('lap2:' for
       the second lap) -> questions done together, plus a little for each berry.
       It only ever grows, a wrong answer never takes any away, and — like the
       companion and the island — no learning record reads it. */
    bond: {},
    islandJobs: {}, // boat/snack -> current hands-on work and a lasting completed scene
    /* きせつの ぼうけん: season id -> times its five questions were finished. Only
       the island reads it (the season's decoration stays there); like the island,
       no learning record does. It belongs to the child across both laps. */
    seasons: {},
    /* 期間限定シール: 'event:xmas:2026:0' -> the day it was given. The sticker itself is
       on the first lap's shelf, whichever lap is showing; the day is what makes it one
       a day for each event. */
    eventDays: {},
    /* あたらしい あそび (はかる・いろいた・わける): 'hakaru0' -> times its first だんかい
       was finished, 'hakaru0c' -> the most of its five done alone on the first go.
       Only the album and the parent page read it; nothing graded does. It belongs to
       the child across both laps. */
    labs: {},
    /* しょうがっこうの さんすう, the third lap: its own record, so nothing it does can
       move the stars, stickers or gates of the first two (see cleanSchool for the shape).
       `reached` is set once, when the second lap's 156 are all there, and never unset. */
    school: { reached: false, welcomed: false, seated: 0, lessons: {}, units: {}, helps: {}, photo: null, water: 0 },
    /* せいくらべ: the marks on the child's growth post. `marks` are things the
       child can now do that they could not before ({id, d: day number, k: kind,
       t: what}); `months` is one snapshot a month ('YYYY-MM' -> [facts sure,
       confirmed level stickers]) so a later month can be set beside it; `news` is
       the day the result screen last said a mark went on. Only ever grows; nothing
       graded reads it. It belongs to the child across both laps. */
    growth: { marks: [], months: {}, news: 0 },
    /* はなまる from a grown-up who listened to the child explain how they did a
       question: [{d: day number, k: which of the three, t: the question}]. */
    hanamaru: [],
    /* じぶんで かこう: each numeral the child wrote with no road to follow, as they wrote
       it: { '3': [day, ink, day, ink] }, the first and the latest (ink: see Writing.pack).
       Nothing graded reads it. It belongs to the child across both laps. */
    writing: {},
    /* how かずの すごろく was last played, for its setup to open on: a choice, not a
       record (null until a game has been started) */
    sugoroku: null,
    /* How many more games of すごろく: [day, left]. Three to begin with; a finished
       lesson adds one; a new day brings it back up to three, and leaves more than
       three as it is. It belongs to the child across both laps. */
    sugorokuPlays: [0, 3],
    /* すごろく boards the child made (up to three): { size: 20 | 30, jump: [n], back: [n],
       pokes: { n: sticker key } }. Made things, not a record of how well anyone did. */
    sugorokuBoards: [],
    transferReached: false,
    transferRecords: {}, // mission index -> last actual run, separate from mastery/stars
    transferStickerRule: 2, // version 1 awarded a sticker for finishing even with no right answers
    secondRoundReached: false, // legacy name: this lap's textbook course opened after the original 131 rewards
    selectedRound: 1, // the last chosen adventure; shared collections retain this context
    roundSchema: 1, // genuine repeat laps; older "second round" records are textbook work in lap 1
    roundTwoReached: false,
    roundTwo: null,
    reviewRecords: {}, // textbook observations, separate from this lap's map stars/facts
    name: '',
    sfx: true, voice: true, voiceId: null,
    /* The 小1 world opens by itself when every sticker is on the shelf. This flag is
       the parent's override: a child who is ready but cannot get ★★★ on とけい must
       not be held behind a padlock they cannot move — the same reason a level opens
       after three honest attempts. Once true it stays true. */
    g1Open: false,
    /* Set by the app the first time every 入学前 level is cleared. The door is
       worked out from the shelf, and a release that adds a 入学前 level would
       otherwise shut it again on a child who had already gone through. */
    g1Reached: false,
    g1GamesOpen: {}, // game ID -> 1 once that game's preparation route has opened it
    /* Day number of the last export. Six months of records live in one localStorage
       key on a device whose OS is documented to throw them away, and the only
       defence — 書き出す — sat behind an adult gate that nobody had a reason to open.
       Nothing here backs anything up by itself; it just knows when to ask. */
    backupAt: 0,
    /* The April the child starts school. Guessed from the first day of use and
       overridable, because「入学までの半年」is the premise of the whole app and until
       now the app had no idea when that was: the roadmap on the parent page was
       fixed prose that could not say which month this child is actually in. */
    schoolYear: 0,
    createdAt: Date.now()
  });

  /* The original top-level fields remain lap 1 on disk. Only these learning
     fields are routed to the independent second record while playing lap 2.
     Settings and the decorated island belong to the child, across both laps. */
  const LOCAL_FIELDS = new Set([
    'stars', 'plays', 'seen', 'firstTry', 'facts', 'factRecent', 'recent', 'last',
    'swift', 'intro', 'milestones', 'pending', 'stickers', 'treasures', 'daily',
    'practice', 'practiceDays', 'diagnostic', 'missions', 'islandJobs',
    'transferReached', 'transferRecords', 'transferStickerRule', 'secondRoundReached',
    'reviewRecords', 'g1Open', 'g1Reached', 'g1GamesOpen'
  ]);
  const localFields = data => Object.fromEntries(Array.from(LOCAL_FIELDS, k => [k, data[k]]));
  const blankProgress = () => localFields(blank());

  /* Three different failures, kept apart because each needs a different sentence
     on the parent page:
       avail      — can this page use localStorage at all (blocked site data,
                    some file:// origins). Nothing is written.
       ok         — did the last write land. A full disk is not permanent, so the
                    next save tries again instead of giving up for good.
       unreadable — there was a record and it would not parse. It used to switch
                    saving off for ever on that device, and「消す」and「読み込む」
                    reported success while writing nothing. Now the bytes are set
                    aside under their own key and a fresh record starts. */
  let record = blank(), avail = true, ok = true, unreadable = false, mended = false;
  const round = () => record.selectedRound === 2 && record.roundTwoReached && record.roundTwo ? 2 : 1;
  const active = () => round() === 2 ? record.roundTwo : record;
  /* A stable facade also survives import/reset replacing the persisted root.
     Never serialize this facade: doing so while lap 2 is selected would put its
     stars in lap 1's top-level slots. Persistence always uses `record` itself. */
  const mem = new Proxy({}, {
    get(target, k){ return LOCAL_FIELDS.has(k) ? active()[k] : record[k]; },
    set(target, k, value){ (LOCAL_FIELDS.has(k) ? active() : record)[k] = value; return true; },
    ownKeys(){ return Reflect.ownKeys(record); },
    getOwnPropertyDescriptor(target, k){
      return Object.hasOwn(record, k) ? { enumerable: true, configurable: true,
        writable: true, value: LOCAL_FIELDS.has(k) ? active()[k] : record[k] } : undefined;
    }
  });
  const ASIDE = KEY + '.unreadable';
  /* The first record set aside is kept as it is: a second problem later used to
     write over it. Anything after that goes to one more slot. Both can be
     written out from the parent page (`asides`). */
  function setAside(raw){
    const had = localStorage.getItem(ASIDE);
    localStorage.setItem(!had || had === raw ? ASIDE : ASIDE + '.2', raw);
  }
  /* The record as it was just before「記録をすべて消す」or「おきかえる」: one copy, the
     latest, so a slip on the parent page can still be written out and read back. */
  const BEFORE = KEY + '.before';
  /* → is it safe to go on: false when there was a record and no copy of it could be
     made (a full device). `clearing`: the record is about to be wiped, so its own
     room may be used for the copy; if even that fails it is put back as it was. */
  function keepBefore(clearing){
    if (!avail) return true;                     // nothing on this device to lose
    try{
      const has = Object.keys(record.stars || {}).length || (record.stickers || []).length
        || (record.roundTwo && Object.keys(record.roundTwo.stars || {}).length);
      if (!has) return true;
      const copy = JSON.stringify(record);
      try{ localStorage.setItem(BEFORE, copy); return true; }catch(e){}
      if (!clearing) return false;
      const saved = localStorage.getItem(KEY);
      localStorage.removeItem(KEY);
      try{ localStorage.setItem(BEFORE, copy); return true; }
      catch(e){ if (saved !== null) localStorage.setItem(KEY, saved); }
    }catch(e){}
    return false;
  }
  let startupRaw = null;
  /* the saved text as this tab last read or wrote it (see `behind` below) */
  let seenRaw = null;
  /* When this device's record was last cleared or replaced ('' for never), under a key of
     its own: it is about the tabs open here, not part of the record or its backups. Two
     tabs with the same era hold the same record, and what each added can be put together;
     a tab still holding the one that was cleared must never write it back. */
  const ERA = KEY + '.era';
  const eraNow = () => { try{ return localStorage.getItem(ERA) || ''; }catch(e){ return ''; } };
  let era = eraNow();

  try{
    const raw = localStorage.getItem(KEY);
    seenRaw = raw;
    if (raw){
      let parsed = null;
      try{ parsed = JSON.parse(raw); }catch(e){}
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)){
        record = Object.assign(blank(), parsed);
        startupRaw = raw;
        if (parsed.transferStickerRule === undefined) record.transferStickerRule = 0;
        /* It parsed, but a field can still have the wrong shape — `stickers` that is
           not a list stopped Home from drawing at all, so the app never opened and
           the record could not even be written out. A field like that goes back to
           empty, and the whole record as it was is kept aside first. (The full
           check in normalizeData needs 06-miss.js, which has not loaded yet here.) */
        const fresh = blank();
        const shape = v => Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
        let bent = false;
        for (const k of Object.keys(fresh)){
          const want = shape(fresh[k]), got = shape(record[k]);
          if (want === got) continue;
          if ((k === 'diagnostic' && got === 'object') || (k === 'voiceId' && got === 'string')
              || (k === 'roundTwo' && got === 'object') || (k === 'sugoroku' && got === 'object')) continue;
          record[k] = fresh[k];
          bent = true;
        }
        if (parsed.roundSchema !== 1){
          // A legacy selectedRound=2 meant the textbook, not a fresh repeat lap.
          record.roundSchema = 1; record.selectedRound = 1;
          record.roundTwoReached = false; record.roundTwo = null;
          if (parsed.roundSchema !== undefined) bent = true;
        }
        if (![1, 2].includes(record.selectedRound)){
          record.selectedRound = 1; bent = true;
        }
        if (parsed.roundTwo != null && (typeof parsed.roundTwo !== 'object' || Array.isArray(parsed.roundTwo)))
          record.selectedRound = 1;
        if (!record.roundTwoReached) record.selectedRound = 1;
        for (const [k, v] of Object.entries(record.reviewRecords)){
          if (!reviewRecordValid(k, v)){ delete record.reviewRecords[k]; bent = true; }
        }
        if (bent){ try{ setAside(raw); }catch(e){} }
      } else {
        unreadable = true;
        // if the copy cannot be made, the original is the only one: leave it be
        try{ setAside(raw); }catch(e){ avail = false; }
      }
    }
  }catch(e){ avail = false; }

  let pending = null;
  /* What this tab last read or wrote. Hiding a tab used to write its whole record
     whether or not anything had changed — so an old second tab of the app, closed
     or switched away from, put its stale copy over the stickers and stars just won
     in the other tab. A tab now writes only what it has itself changed. */
  let lastJson = null;
  /* this tab has just cleared or replaced the record on purpose: that write stands */
  let mine = false;
  /** Another tab saved since this one last looked (two windows side by side on an iPad):
      writing this copy over it lost everything won over there. → false when what this
      tab holds is a record that has since been cleared or replaced. */
  function takeIn(){
    let raw = null, other = null;
    try{ raw = localStorage.getItem(KEY); }catch(e){ return true; }
    if (mine || raw === null) return true;
    if (raw === seenRaw){ era = eraNow(); return true; }
    try{ other = normalizeData(JSON.parse(raw)); }catch(e){}
    if (!other) return true;                     // not a record this version can read
    if (eraNow() !== era) return false;
    const plays = playsOfBoth(other.sugorokuPlays);
    choicesOfBoth(other);
    record = mergeInto(record, other);
    record.sugorokuPlays = plays;
    // it is in this record now: should the write fail, the next try must not count it in again
    seenRaw = raw;
    return true;
  }
  /* A choice (the name, the voice, the companion…) is whoever's changed it last: one this
     window has not touched since it last looked is taken from the other. It put back its
     own old ones, and the name just corrected over there was wrong again. */
  function choicesOfBoth(theirs){
    let seen = null;
    try{ seen = JSON.parse(seenRaw); }catch(e){}
    if (!isRecord(seen)) return;
    for (const k of ['name', 'sfx', 'voice', 'voiceId', 'buddy', 'schoolYear'])
      if (k in seen && JSON.stringify(record[k]) === JSON.stringify(seen[k])) record[k] = theirs[k];
    const bg = r => isRecord(r) && isRecord(r.stickerWorld) ? r.stickerWorld.background : undefined;
    if (bg(record) !== undefined && bg(record) === bg(seen) && bg(theirs)) record.stickerWorld.background = bg(theirs);
  }
  /* Games of すごろく go down as well as up, so neither copy's number is the right one:
     the larger gave back games already played, the smaller lost one just earned. What
     this window changed since it last looked is counted onto what the other one saved. */
  function playsOfBoth(theirs){
    let base;
    try{ base = JSON.parse(seenRaw).sugorokuPlays; }catch(e){}
    const change = playsLeft(record.sugorokuPlays) - playsLeft(base);
    return [dayNo(), clamp(playsLeft(theirs) + change, 0, SUGOROKU_MAX)];
  }
  function writeNow(){
    if (!avail) return;
    clearTimeout(pending); pending = null;
    let json;
    try{ json = JSON.stringify(record); }catch(e){ return; }
    // a record put in on purpose is written even when it is the one this tab wrote last:
    // another tab may have saved since, and `mine` left standing would overwrite it later
    if (!mine && ok && json === lastJson) return;
    if (!takeIn()){
      behind = true;
      if (!document.hidden && !leaving) location.reload();
      return;
    }
    try{ json = JSON.stringify(record); }catch(e){ return; }
    try{
      localStorage.setItem(KEY, json);
      if (mine){ era = String(Date.now()); localStorage.setItem(ERA, era); }
      ok = true; mine = false; lastJson = json; seenRaw = json;
      behind = false;                // what the other tab saved is in this record now
    }
    catch(e){ ok = false; }          // quota or private mode: the next save tries again
  }
  function save(){
    if (!avail) return;
    clearTimeout(pending);
    pending = setTimeout(writeNow, 120);
  }
  // the app is usually closed straight after finishing a level; don't lose that write
  let leaving = false;
  addEventListener('pagehide', () => { leaving = true; writeNow(); leaving = false; });
  addEventListener('visibilitychange', () => { if (document.hidden) writeNow(); });
  /* Another tab of the app saved. This tab's copy is now behind, and the next thing
     the child did here would write the old stars back over the new ones — so when
     this tab comes to the front again it starts over from what is saved. */
  let behind = false;
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) behind = changedElsewhere(); });
  /* A tab that slept (an iPad puts a background tab to sleep) can miss that event
     altogether, so on waking it also looks at what is saved: if that is no longer
     what this tab last read or wrote, someone else has written since. */
  const changedElsewhere = () => {
    if (!avail) return false;
    try{ return localStorage.getItem(KEY) !== seenRaw; }catch(e){ return false; }
  };
  addEventListener('visibilitychange', () => {
    if (!document.hidden && (behind || changedElsewhere())){ behind = false; location.reload(); }
  });

  const key = (g, l) => g + ':' + l;
  const MILESTONE_TEXT = {
    viewed: 'やりかたを みたね',
    together: 'いっしょに こたえたね',
    supported: 'ヒントを つかって こたえたね',
    revised: 'もういちど ためして こたえたね',
    independent: 'ひとりで こたえたね'
  };
  const MILESTONE_RANK = { viewed: 0, together: 1, supported: 2, revised: 3, independent: 4 };
  /* Whole-day resolution keeps six months of daily use small enough for
     localStorage, and days are the only unit the scheduling actually needs. */
  const DAY = 86400000;
  /* The local calendar day, not the UTC one. Counted in UTC, a day in Japan ended at
     9 in the morning: a backup written at 8:30 was「1日前」by 9:30, and every
     「何日ふれていない」and the pace to 入学 were a day out for half of each morning. */
  const dayOf = ms => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / DAY);
  const dayNo = () => dayOf(Date.now());
  const todayKey = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  /* ---- backup ----------------------------------------------------------
     localStorage is scoped to one origin and one browser, so the same app on a
     different URL (or after clearing site data) starts empty. Export/import is
     the only thing that makes six months of records actually portable. */
  const FILE_TAG = 'kazu-no-bouken';

  function exportText(){
    // what another window has saved belongs in the file too
    if (avail && changedElsewhere()) takeIn();
    return JSON.stringify({ app: FILE_TAG, v: 1, savedAt: new Date().toISOString(), data: record }, null, 2);
  }

  const isRecord = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const isCount = v => Number.isFinite(v) && v >= 0;
  const SUGOROKU_DAILY = 3, SUGOROKU_MAX = 99;
  const BERRY_MAX = 9, BERRY_PER_DAY = 3;
  const BOND_MAX = 9999;
  const SEASON_MAX = 999;
  const LAB_KEY = /^(hakaru|iroita|wakeru|hako|michi|tonneru)[0-2]c?$/;
  /* a new game's Pokémon: kept on the first lap's shelf whichever lap is showing,
     like the games' own record */
  const LAB_STICKER = /^lab:(hakaru|iroita|wakeru|hako|michi|tonneru):[0-2]$/;
  /* a limited sticker: the event, the year it was won in, and which of its three */
  const SCHOOL_STICKER = /^school:([0-9]|[1-3][0-9])$/;
  const SCHOOL_LESSONS = 40, SCHOOL_UNITS = 10;
  /** The third lap's record, whatever was handed in: what is sound is kept, the rest left
      out. lessons: id -> { n: times gone through, b: most of the last five done alone,
      d: day last done, last: [alone, on another go, with help],
      pend: [day it went into the ball, day last checked, checks missed] or absent,
      out: the day it took its seat (0 = not yet), knew: 1 when passed by「もう しってるよ」}.
      w: [day last watered, step, most steps] once its flower has been (89-schoolwater.js).
      units: id -> { n, b, d } for the まとめ. water: the day the watering was last finished. helps: lesson id -> times it stepped down.
      photo: クラスしゃしん, { d: the day it was taken, s: who stands where, all forty } or null. */
  const cleanSchool = v => {
    const out = blank().school;
    if (!isRecord(v)) return out;
    const int = (x, max) => isCount(x) ? Math.min(max, Math.floor(x)) : 0;
    const each = (o, most, fn) => { const r = {}; if (isRecord(o)) for (let i = 0; i < most; i++)
      if (Object.hasOwn(o, i)){ const x = fn(o[i]); if (x) r[i] = x; } return r; };
    out.reached = v.reached === true;
    out.welcomed = v.welcomed === true;
    out.seated = int(v.seated, SCHOOL_LESSONS);
    out.water = int(v.water, 1e6);
    out.lessons = each(v.lessons, SCHOOL_LESSONS, l => {
      if (!isRecord(l)) return null;
      const r = { n: int(l.n, SEASON_MAX), b: int(l.b, 5), d: int(l.d, 1e6), last: [0, 1, 2].map(i => int(Array.isArray(l.last) ? l.last[i] : 0, 5)),
        out: int(l.out, 1e6), knew: l.knew === 1 ? 1 : 0 };
      if (!r.out && Array.isArray(l.pend) && l.pend.length >= 3 && l.pend.slice(0, 3).every(isCount)) r.pend = l.pend.slice(0, 3).map(Math.floor);
      if (r.out && Array.isArray(l.w) && l.w.length >= 3 && l.w.slice(0, 3).every(isCount)) r.w = [int(l.w[0], 1e6), int(l.w[1], 4), int(l.w[2], 4)];
      return r;
    });
    out.units = each(v.units, SCHOOL_UNITS, u => isRecord(u) ? { n: int(u.n, SEASON_MAX), b: int(u.b, 5), d: int(u.d, 1e6) } : null);
    out.helps = each(v.helps, SCHOOL_LESSONS, n => int(n, BOND_MAX));
    /* everyone in it, once each, or it is no photo */
    if (isRecord(v.photo) && Array.isArray(v.photo.s) && v.photo.s.length === SCHOOL_LESSONS
      && v.photo.s.slice().sort((a, b) => a - b).every((x, i) => x === i)) out.photo = { d: int(v.photo.d, 1e6), s: v.photo.s.slice() };
    return out;
  };
  /** two copies of it: opened, seated or finished on either stays so; counts take the
      larger, never the sum, so the same backup read twice adds nothing */
  const mergeSchool = (a, b) => {
    const x = cleanSchool(a), y = cleanSchool(b), out = cleanSchool(null);
    const both = (p, q, fn) => { const r = {}; new Set(Object.keys(p).concat(Object.keys(q))).forEach(k => { r[k] = fn(p[k], q[k]); }); return r; };
    out.reached = x.reached || y.reached; out.welcomed = x.welcomed || y.welcomed;
    out.seated = Math.max(x.seated, y.seated); out.water = Math.max(x.water, y.water);
    out.lessons = both(x.lessons, y.lessons, (p, q) => {
      if (!p || !q) return Object.assign({}, p || q);
      const late = q.d > p.d ? q : p, r = Object.assign({}, late, { n: Math.max(p.n, q.n), b: Math.max(p.b, q.b), knew: p.knew || q.knew ? 1 : 0,
        out: p.out && q.out ? Math.min(p.out, q.out) : p.out || q.out });
      delete r.pend;
      if (!r.out && (p.pend || q.pend)) r.pend = !p.pend || !q.pend ? (p.pend || q.pend).slice()
        : [Math.min(p.pend[0], q.pend[0]), Math.max(p.pend[1], q.pend[1]), Math.max(p.pend[2], q.pend[2])];
      /* the later watering says how long to wait; a flower grown on either stays grown */
      if (p.w || q.w){ const pw = p.w || [0, 0, 0], qw = q.w || [0, 0, 0], l = qw[0] > pw[0] ? qw : pw; r.w = [l[0], l[1], Math.max(pw[2], qw[2])]; }
      return r;
    });
    out.units = both(x.units, y.units, (p, q) => !p || !q ? Object.assign({}, p || q)
      : { n: Math.max(p.n, q.n), b: Math.max(p.b, q.b), d: Math.max(p.d, q.d) });
    out.helps = both(x.helps, y.helps, (p, q) => Math.max(p || 0, q || 0));
    out.photo = !x.photo || (y.photo && y.photo.d > x.photo.d) ? y.photo : x.photo; // the later one
    return out;
  };
  const EVENT_STICKER = /^event:[a-z0-9]{1,16}:20\d\d:[0-2]$/;
  /* A mark is taken off nowhere else, and one pushed out by a full post came straight back
     as today's news. There are some 700 different questions to have one for. */
  const GROWTH_MAX = 1000, HANAMARU_MAX = 120;
  const INK = /^(?=.{4,400}$)(?:[A-Za-z0-9_-]{2}){2,}(?: (?:[A-Za-z0-9_-]{2}){2,})*$/;
  /** the written numerals that are whole; one that is not is left out, and costs nothing else */
  function cleanWriting(w){
    const out = {};
    if (isRecord(w)) for (const k of Object.keys(w)){
      const v = w[k];
      if (/^[0-9]$/.test(k) && Array.isArray(v) && v.length === 4 && isCount(v[0]) && isCount(v[2])
          && [v[1], v[3]].every(t => typeof t === 'string' && INK.test(t)))
        out[k] = [Math.floor(v[0]), v[1], Math.floor(v[2]), v[3]];
    }
    return out;
  }
  const GROWTH_KINDS = ['then', 'fact', 'month'];
  /* only choices the setup offers; anything else falls back to the first board */
  const cleanSugoroku = v => {
    if (!isRecord(v)) return null;
    const one = (x, allowed) => allowed.includes(x) ? x : allowed[0];
    const out = { play: one(v.play, ['goal', 'chase', 'collect', 'hide', 'river', 'treasure', 'make']), size: one(v.size, [20, 30, 50, 100]), rival: one(v.rival, ['kazu', 'family', 'crowd']),
      dice: one(v.dice, ['one', 'pick', 'card', 'twin']), way: one(v.way, ['', 'home']), from: one(v.from, [1, 51]), watch: v.watch === true,
      /* 「1つずつ タップ」. Records from before it (2026-12-27) have そうだん and 10の えき on
         without anybody having chosen them, so those two start off there */
      slow: v.slow === true,
      /* そうだん: かずぴょん asks the child on its own turn */
      ask: v.slow !== undefined && v.ask === true, tally: v.tally === true,
      /* なぞの はこ (かわわたり); きまりの みち and how far along its patterns; 10の えき */
      boxes: v.boxes === true, pattern: v.pattern === true, patLv: one(v.patLv, [0, 1, 2]), station: v.slow !== undefined && v.station === true,
      family: typeof v.family === 'string' && v.family.length <= 64 && safeKey(v.family) ? v.family : '',
      river: one(v.river, [20, 30]), cup: one(v.cup, [10, 11, 12]),
      /* たからばこ: how far ahead the child is (it sets how かずぴょん plays), and the flags left on each board */
      lead: one(v.lead, [0, 1, 2, 3]), flags: {},
      /* みんなで: how many play, whether かずぴょん is one of them, the adults' pieces */
      crowd: { n: isRecord(v.crowd) && v.crowd.n === 4 ? 4 : 3, kazu: isRecord(v.crowd) && v.crowd.kazu === true,
        pokes: isRecord(v.crowd) && Array.isArray(v.crowd.pokes)
          ? v.crowd.pokes.filter(k => typeof k === 'string' && k.length <= 64 && safeKey(k)).slice(0, 3) : [] } };
    for (const size of [10, 11, 12]){
      const at = isRecord(v.flags) && Array.isArray(v.flags[size]) ? v.flags[size] : [];
      const ok = Array.from(new Set(at.filter(n => Number.isInteger(n) && n >= 1 && n < size)));
      if (ok.length) out.flags[size] = ok;
    }
    if (out.way === 'home') out.size = 20;
    return out;
  };
  const safeKey = k => k !== '__proto__' && k !== 'prototype' && k !== 'constructor';
  /* a board the child made: squares 2 to the one before the goal, one thing a square,
     at most four of each; anything else is dropped rather than refused */
  const BOARD_MAX = 3, BOARD_EACH = 4;
  const cleanBoard = v => {
    if (!isRecord(v) || ![20, 30].includes(v.size)) return null;
    const size = v.size, taken = new Set();
    const squares = list => (Array.isArray(list) ? list : []).filter(n => Number.isInteger(n) && n >= 2 && n < size && !taken.has(n)
      && (taken.add(n), true)).slice(0, BOARD_EACH);
    const jump = squares(v.jump), back = squares(v.back), pokes = {};
    if (isRecord(v.pokes)) Object.keys(v.pokes).forEach(k => {
      const n = Number(k), key = v.pokes[k];
      if (Object.keys(pokes).length >= BOARD_EACH || !Number.isInteger(n) || n < 2 || n >= size || taken.has(n)) return;
      if (typeof key !== 'string' || !key || key.length > 64 || !safeKey(key)) return;
      taken.add(n); pokes[n] = key;
    });
    const out = { size, jump: jump.sort((a, b) => a - b), back: back.sort((a, b) => a - b), pokes };
    /* 「できた」 was pressed on it: it is offered to play from the setup */
    if (v.done === true) out.done = true;
    return out;
  };
  const cleanBoards = list => (Array.isArray(list) ? list : []).map(cleanBoard).filter(Boolean).slice(0, BOARD_MAX);
  /** {missKind: count} — a small tally, and every key has to be one we know */
  const isMissMap = (v, startup) => isRecord(v) && Object.keys(v).every(
    k => safeKey(k) && (startup || MISS_KINDS[k]) && isCount(v[k]));

  /** Validate into a fresh object before touching the live record. Older backups
      may omit newer fields, but a field that is present must have the shape the
      rest of Store expects. */
  function normalizeData(data, localOnly = false, startup = false){
    if (!isRecord(data)) return null;
    /* A second lap carries only per-lap fields. One it does not know — written by a
       later version, or by the builds of 10/17–10/21 — used to throw the whole lap
       away on startup and refuse the whole backup. It is left out instead; every
       field it does know is still checked exactly as before. */
    if (localOnly){
      // a field that belongs to the whole record (a lap inside a lap) is a broken
      // shape, not a newer one: that is still refused
      const whole = blank();
      if (Object.keys(data).some(k => !LOCAL_FIELDS.has(k) && Object.hasOwn(whole, k))) return null;
      data = Object.fromEntries(Object.entries(data).filter(([k]) => LOCAL_FIELDS.has(k)));
    }
    const out = blank();
    const copyMap = (name, valid) => {
      if (data[name] == null) return data[name] === undefined;
      if (!isRecord(data[name])) return false;
      const next = {};
      for (const k of Object.keys(data[name])){
        if (!safeKey(k) || !valid(data[name][k])) return false;
        next[k] = data[name][k];
      }
      out[name] = next;
      return true;
    };

    if (!copyMap('stars', v => isCount(v) && v <= 3)
     || !copyMap('plays', isCount)
     || !copyMap('seen', isCount)
     || !copyMap('daily', isCount)
     || !copyMap('last', isCount)
     || !copyMap('swift', v => v === 0 || v === 1)
     || !copyMap('intro', v => v === 1)
     || !copyMap('g1GamesOpen', v => v === 1)
     || !copyMap('practiceDays', v => v === 1)
     || !copyMap('reviewRecords', isRecord)
     || !copyMap('transferRecords', v => isRecord(v) && Number.isInteger(v.day) && v.day >= 0
          && Number.isInteger(v.independent) && v.independent >= 0 && v.independent <= 5
          && Number.isInteger(v.supported) && v.supported >= 0 && v.supported <= 5
          && Number.isInteger(v.revised) && v.revised >= 0 && v.revised <= 5
          && [3, 5].includes(v.independent + v.supported + v.revised))
     || !copyMap('milestones', v => isRecord(v) && isCount(v.day)
          && typeof v.label === 'string' && v.label.length <= 80)
     || !copyMap('pending', v => Array.isArray(v) && v.length >= 3 && v.slice(0, 3).every(isCount))
     || !copyMap('recent', v => typeof v === 'string' && /^[01]{0,30}$/.test(v))
     || !copyMap('factRecent', v => typeof v === 'string' && /^[01]{0,12}$/.test(v))
     || !copyMap('firstTry', v => Array.isArray(v) && v.length >= 2
          && isCount(v[0]) && isCount(v[1]) && v[0] <= v[1])
     || !copyMap('facts', v => Array.isArray(v) && v.length >= 3
          && isCount(v[0]) && isCount(v[1]) && v[1] <= v[0] && isCount(v[2])
          && (v[3] == null || typeof v[3] === 'string')
          && (v[4] == null || typeof v[4] === 'string')
          && (v[5] == null || isCount(v[5]))
          && (v[6] == null || isMissMap(v[6], startup)))) return null;
    for (const k of Object.keys(out.milestones))
      if (!/^[a-z0-9]+:\d+:(viewed|together|supported|revised|independent)$/.test(k)) return null;
    if (Object.keys(out.transferRecords).some(k => !/^[0-5]$/.test(k))) return null;
    if (Object.entries(out.reviewRecords).some(([k, v]) => !reviewRecordValid(k, v))) return null;
    if (Object.keys(out.g1GamesOpen).some(k => !/^[a-z0-9]+$/.test(k))) return null;
    if (Object.keys(out.practiceDays).some(k => !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(k))) return null;

    if (data.stickers !== undefined){
      if (!Array.isArray(data.stickers) || data.stickers.some(v => typeof v !== 'string')) return null;
      out.stickers = Array.from(new Set(data.stickers));
    }
    if (data.treasures !== undefined){
      if (!Array.isArray(data.treasures) || data.treasures.some(id => !TREASURE_WORLDS.includes(id))) return null;
      out.treasures = Array.from(new Set(data.treasures));
    }
    if (data.practice !== undefined){
      if (!Array.isArray(data.practice) || data.practice.length < 2
       || !isCount(data.practice[0]) || !isCount(data.practice[1])
       || data.practice[0] > data.practice[1]) return null;
      out.practice = data.practice.slice(0, 2);
    }
    if (data.diagnostic !== undefined && data.diagnostic !== null){
      const d = data.diagnostic;
      if (!isRecord(d) || !isCount(d.completedDay)
       || !Array.isArray(d.outcomes)
       || d.outcomes.some(x => !isRecord(x) || typeof x.gameId !== 'string'
          || !isCount(x.levelIndex) || typeof x.clean !== 'boolean')
       || (d.recommended != null && (!isRecord(d.recommended)
          || typeof d.recommended.gameId !== 'string'
          || !isCount(d.recommended.levelIndex)))) return null;
      out.diagnostic = {
        completedDay: d.completedDay,
        outcomes: d.outcomes.map(x => ({
          gameId: x.gameId, levelIndex: x.levelIndex, clean: x.clean
        })),
        recommended: d.recommended == null ? null : {
          gameId: d.recommended.gameId, levelIndex: d.recommended.levelIndex
        }
      };
    }
    if (data.missions !== undefined){
      if (!isRecord(data.missions)) return null;
      out.missions = {};
      for (const day of Object.keys(data.missions)){
        const m = data.missions[day];
        if (!safeKey(day) || !isRecord(m)
         || typeof m.day !== 'string' || typeof m.id !== 'string'
         || typeof m.gameId !== 'string' || typeof m.text !== 'string'
         || typeof m.prompt !== 'string'
         || (m.done !== undefined && typeof m.done !== 'boolean')
         || (m.reviewed !== undefined && typeof m.reviewed !== 'boolean')
         || (m.doneDay !== undefined && !isCount(m.doneDay))) return null;
        out.missions[day] = {
          day: m.day, id: m.id, gameId: m.gameId, text: m.text, prompt: m.prompt,
          done: !!m.done, reviewed: !!m.reviewed
        };
        if (m.doneDay !== undefined) out.missions[day].doneDay = m.doneDay;
      }
    }
    if (data.stickerWorld !== undefined){
      const w = data.stickerWorld;
      if (!isRecord(w) || typeof w.background !== 'string' || !isRecord(w.items)) return null;
      const items = {};
      for (const k of Object.keys(w.items)){
        const p = w.items[k];
        if (!safeKey(k) || !isRecord(p) || !Number.isFinite(p.x) || !Number.isFinite(p.y)
         || p.x < 0 || p.x > 100 || p.y < 0 || p.y > 100) return null;
        items[k] = { x: p.x, y: p.y };
      }
      out.stickerWorld = { background: w.background.slice(0, 24), items };
      // how many Pokémon the island had last time it was looked at (for「ふえたよ」)
      if (w.seen !== undefined){
        if (!isCount(w.seen)) return null;
        out.stickerWorld.seen = Math.floor(w.seen);
      }
    }
    if (data.berries !== undefined){
      if (!Number.isInteger(data.berries) || data.berries < 0) return null;
      out.berries = Math.min(BERRY_MAX, data.berries);
    }
    if (data.berryDay !== undefined){
      const b = data.berryDay;
      if (!Array.isArray(b) || b.length !== 2 || !isCount(b[0]) || !isCount(b[1])) return null;
      out.berryDay = [Math.floor(b[0]), Math.floor(b[1])];
    }
    if (data.bond !== undefined){
      if (!isRecord(data.bond)) return null;
      out.bond = {};
      for (const k of Object.keys(data.bond).slice(0, 800)){
        if (!safeKey(k) || k.length > 64 || !isCount(data.bond[k])) return null;
        out.bond[k] = Math.min(BOND_MAX, Math.floor(data.bond[k]));
      }
    }
    if (data.seasons !== undefined){
      if (!isRecord(data.seasons)) return null;
      out.seasons = {};
      for (const k of Object.keys(data.seasons).slice(0, 40)){
        if (!safeKey(k) || !/^[a-z0-9]{1,16}$/.test(k) || !isCount(data.seasons[k])) return null;
        out.seasons[k] = Math.min(SEASON_MAX, Math.floor(data.seasons[k]));
      }
    }
    if (data.eventDays !== undefined){
      if (!isRecord(data.eventDays)) return null;
      out.eventDays = {};
      for (const k of Object.keys(data.eventDays).slice(0, 3000)){
        if (!EVENT_STICKER.test(k) || !isCount(data.eventDays[k])) return null;
        out.eventDays[k] = Math.floor(data.eventDays[k]);
      }
    }
    if (data.labs !== undefined){
      if (!isRecord(data.labs)) return null;
      out.labs = {};
      for (const k of Object.keys(data.labs).slice(0, 40)){
        if (!safeKey(k) || !LAB_KEY.test(k) || !isCount(data.labs[k])) return null;
        out.labs[k] = Math.min(k.endsWith('c') ? 5 : SEASON_MAX, Math.floor(data.labs[k]));
      }
    }
    if (data.school !== undefined){
      if (!isRecord(data.school)) return null;
      out.school = cleanSchool(data.school);
    }
    if (data.growth !== undefined){
      const g = data.growth;
      if (!isRecord(g)) return null;
      const marks = [], months = {};
      if (g.marks !== undefined){
        if (!Array.isArray(g.marks)) return null;
        for (const m of g.marks.slice(-GROWTH_MAX)){
          if (!isRecord(m) || typeof m.id !== 'string' || !m.id || m.id.length > 80 || !isCount(m.d)
            || !GROWTH_KINDS.includes(m.k) || typeof m.t !== 'string') return null;
          marks.push({ id: m.id, d: Math.floor(m.d), k: m.k, t: m.t.slice(0, 60) });
        }
      }
      if (g.months !== undefined){
        if (!isRecord(g.months)) return null;
        for (const k of Object.keys(g.months).slice(0, 48)){
          const v = g.months[k];
          if (!/^\d{4}-\d{2}$/.test(k) || !Array.isArray(v) || v.length !== 2 || !v.every(isCount)) return null;
          months[k] = v.map(Math.floor);
        }
      }
      if (g.news !== undefined && !isCount(g.news)) return null;
      out.growth = { marks, months, news: Math.floor(g.news || 0) };
    }
    if (data.writing !== undefined) out.writing = cleanWriting(data.writing);
    if (data.hanamaru !== undefined){
      if (!Array.isArray(data.hanamaru)) return null;
      out.hanamaru = [];
      for (const h of data.hanamaru.slice(-HANAMARU_MAX)){
        if (!isRecord(h) || !isCount(h.d) || ![0, 1, 2].includes(h.k) || typeof h.t !== 'string') return null;
        out.hanamaru.push({ d: Math.floor(h.d), k: h.k, t: h.t.slice(0, 60) });
      }
    }
    if (data.sugoroku !== undefined){
      if (data.sugoroku !== null && !isRecord(data.sugoroku)) return null;
      out.sugoroku = cleanSugoroku(data.sugoroku);
    }
    if (data.sugorokuBoards !== undefined){
      if (!Array.isArray(data.sugorokuBoards)) return null;
      out.sugorokuBoards = cleanBoards(data.sugorokuBoards);
    }
    if (data.sugorokuPlays !== undefined){
      const p = data.sugorokuPlays;
      if (!Array.isArray(p) || p.length < 2 || !isCount(p[0]) || !isCount(p[1])) return null;
      out.sugorokuPlays = [Math.floor(p[0]), Math.min(SUGOROKU_MAX, Math.floor(p[1]))];
    }
    if (data.buddy !== undefined){
      if (typeof data.buddy !== 'string' || !safeKey(data.buddy) || data.buddy.length > 64) return null;
      out.buddy = data.buddy;
    }
    if (data.islandJobs !== undefined){
      if (!isRecord(data.islandJobs)) return null;
      out.islandJobs = {};
      for (const scene of Object.keys(data.islandJobs)){
        const j = data.islandJobs[scene];
        if (!['boat', 'snack'].includes(scene) || !isRecord(j)
          || ![5, 10].includes(j.size) || !Number.isInteger(j.start) || j.start < 1 || j.start >= j.size
          || !Number.isInteger(j.placed) || j.placed < 0 || j.placed > j.size - j.start
          || typeof j.done !== 'boolean' || typeof j.completed !== 'boolean'
          || (j.done && (j.placed !== j.size - j.start || !j.completed))) return null;
        out.islandJobs[scene] = { size: j.size, start: j.start, placed: j.placed,
          done: j.done, completed: j.completed };
      }
    }
    if (data.name !== undefined){
      if (typeof data.name !== 'string') return null;
      out.name = data.name.slice(0, 12);
    }
    for (const k of ['sfx', 'voice', 'orientation', 'g1Open', 'g1Reached', 'transferReached', 'secondRoundReached']){
      if (data[k] !== undefined){
        if (typeof data[k] !== 'boolean') return null;
        out[k] = data[k];
      }
    }
    if (data.selectedRound !== undefined){
      if (![1, 2].includes(data.selectedRound)) return null;
      out.selectedRound = data.selectedRound;
    }
    if (!localOnly){
      if (data.roundSchema !== undefined && data.roundSchema !== 1) return null;
      if (data.roundTwoReached !== undefined && typeof data.roundTwoReached !== 'boolean') return null;
      let second = null;
      if (data.roundTwo !== undefined && data.roundTwo !== null){
        second = normalizeData(data.roundTwo, true, startup);
        if (!second) return null;
      }
      if (data.roundSchema === 1){
        out.roundTwoReached = data.roundTwoReached === true;
        out.roundTwo = second;
        if (out.selectedRound === 2){
          if (!out.roundTwoReached) out.selectedRound = 1;
          else if (!out.roundTwo) out.roundTwo = blankProgress();
        }
      } else {
        out.selectedRound = 1;
      }
    }
    if (data.voiceId !== undefined){
      if (data.voiceId !== null && typeof data.voiceId !== 'string') return null;
      out.voiceId = data.voiceId;
    }
    for (const k of ['backupAt', 'schoolYear', 'createdAt']){
      if (data[k] !== undefined){
        // …nor a time no calendar has (1e300 was drawn as「NaN/NaN」)
        if (!isCount(data[k]) || data[k] > 8.64e15) return null;
        out[k] = data[k];
      }
    }
    if (data.transferStickerRule !== undefined && ![0, 2].includes(data.transferStickerRule)) return null;
    if (data.transferStickerRule === undefined) out.transferStickerRule = 0;
    upgradeTransferStickers(out);
    return localOnly ? localFields(out) : out;
  }

  /** A legacy medal only has evidence of three questions. Keep it when all three
      were independent first tries; re-earn the others under the new 4/5 rule.
      This also runs on imported backups so an old file cannot restore a medal
      that was earned only by finishing. Ordinary stickers and records are intact. */
  function upgradeTransferStickers(data){
    if (data.transferStickerRule === 2) return false;
    const retain = k => {
      const m = /^transfer:([0-5])$/.exec(k);
      return !m || !!(data.transferRecords && data.transferRecords[m[1]]
        && data.transferRecords[m[1]].independent === 3);
    };
    if (Array.isArray(data.stickers)) data.stickers = data.stickers.filter(retain);
    const items = data.stickerWorld && data.stickerWorld.items;
    if (items && typeof items === 'object'){
      Object.keys(items).forEach(k => { if (!retain(k)) delete items[k]; });
    }
    data.transferStickerRule = 2;
    return true;
  }
  /* Startup must tolerate a damaged second-lap record without discarding the
     original top-level history. MISS_KINDS loads later, so only its key lookup
     is deferred here; miss tallies still require safe keys and numeric counts. */
  /* One field with something broken in it: everything in it that is sound is kept.
     A list loses the broken items, a map the broken keys, the island the stickers that
     stand nowhere; only a field with nothing sound left goes back to empty. */
  function mendField(k, v, empty, localOnly){
    const good = x => !!normalizeData({ [k]: x }, localOnly, true);
    const keys = (o, test) => {
      const kept = {};
      if (isRecord(o)) for (const e of Object.keys(o)) if (test(e, o[e])) kept[e] = o[e];
      return kept;
    };
    let kept = empty;
    if (Array.isArray(v)) kept = v.filter(e => good([e]));
    else if (k === 'stickerWorld' && isRecord(v)){
      const w = typeof v.background === 'string' ? v.background : empty.background;
      kept = { background: w, items: keys(v.items, (e, p) => good({ background: w, items: { [e]: p } })) };
      if (v.seen !== undefined && good({ background: w, items: {}, seen: v.seen })) kept.seen = v.seen;
    } else if (k === 'growth' && isRecord(v)){
      kept = { marks: (Array.isArray(v.marks) ? v.marks : []).filter(m => good({ marks: [m] })),
        months: keys(v.months, (e, m) => good({ months: { [e]: m } })), news: good({ news: v.news }) ? v.news || 0 : 0 };
    } else if (isRecord(v) && isRecord(empty)) kept = keys(v, (e, x) => good({ [e]: x }));
    return good(kept) ? kept : empty;
  }
  /** the bytes as they were, set aside; only then is the mended record written over them */
  function keepMended(){
    mended = true;
    try{ setAside(startupRaw); }catch(e){ return; }
    save();
  }
  if (record.roundTwo){
    let normalized = normalizeData(record.roundTwo, true, true);
    if (!normalized && startupRaw){
      const lap = record.roundTwo, fresh = blankProgress(), out = {};
      // a lap inside a lap is a broken shape, not a broken entry: that is still refused
      const whole = blank();
      if (isRecord(lap) && !Object.keys(lap).some(k => !LOCAL_FIELDS.has(k) && Object.hasOwn(whole, k))){
        for (const k of Object.keys(fresh)){
          if (lap[k] === undefined) continue;
          out[k] = normalizeData({ [k]: lap[k] }, true, true) ? lap[k] : mendField(k, lap[k], fresh[k], true);
        }
        normalized = normalizeData(out, true, true);
      }
      if (!normalized) record.selectedRound = 1;
      record.roundTwo = normalized;
      keepMended();
    } else if (normalized) record.roundTwo = normalized;
    else { record.roundTwo = null; record.selectedRound = 1; save(); }
  }
  /* The check above looks at each field's shape only. One bad entry deep inside a
     field (a `pending` of null, a number among the facts) stopped Home from drawing,
     and the record could not be read back from its own backup either. So the whole
     record is checked as a backup is; if that fails, each field is checked on its
     own, a bad entry in it is dropped, and a field that still fails goes back to
     empty — the record as it was being kept aside first. A record that passes is
     not touched. */
  try{
    if (startupRaw && !normalizeData(record, false, true)){
      const fresh = blank();
      let bent = false;
      for (const k of Object.keys(fresh)){
        if (k === 'roundTwo' || record[k] === undefined || normalizeData({ [k]: record[k] }, false, true)) continue;
        bent = true;
        record[k] = mendField(k, record[k], fresh[k], false);
      }
      if (bent) keepMended();
    }
  }catch(e){}
  if (record.selectedRound === 2 && record.roundTwoReached && !record.roundTwo)
    record.roundTwo = blankProgress();
  if (upgradeTransferStickers(record)) save();
  /* the record as it stands after loading is what this tab knows; only a change
     to it from here on is worth writing */
  try{ lastJson = JSON.stringify(record); }catch(e){}
  if (pending) lastJson = null;      // a repair above is waiting to be written

  const maxNum = (a, b) => Math.max(a || 0, b || 0);
  function mergeState(base, add){
    const out = Object.assign(blank(), base);
    ['stars', 'plays', 'seen', 'daily', 'swift', 'intro', 'g1GamesOpen', 'practiceDays'].forEach(k => {
      const src = add[k] || {};
      out[k] = Object.assign({}, base[k] || {});
      // max, never sum: importing the same backup twice must not inflate anything
      for (const id in src) out[k][id] = maxNum(out[k][id], src[id]);
    });
    out.milestones = Object.assign({}, add.milestones || {}, base.milestones || {});
    for (const k of Object.keys(add.milestones || {})){
      const a = add.milestones[k], b = base.milestones && base.milestones[k];
      if (!b || a.day < b.day) out.milestones[k] = Object.assign({}, a);
    }
    out.firstTry = Object.assign({}, base.firstTry || {});
    const af = add.firstTry || {};
    for (const g in af){
      const cur = out.firstTry[g];
      if (!cur || (af[g][1] || 0) > (cur[1] || 0)) out.firstTry[g] = af[g].slice();
    }
    // facts: keep the record that has been practised more; never sum
    out.facts = Object.assign({}, base.facts || {});
    out.factRecent = Object.assign({}, base.factRecent || {});
    const af2 = add.facts || {};
    for (const k in af2){
      const cur = out.facts[k];
      const mine = (base.facts && base.facts[k] && base.facts[k][6]) || null;
      const theirs = af2[k][6] || null;
      const incomingWindow = add.factRecent && add.factRecent[k];
      // The previous importer could lose just the window. A backup of the same
      // observation can repair it without replacing a newer or different record.
      const restoresWindow = cur && out.factRecent[k] === undefined && incomingWindow !== undefined
        && af2[k][0] === cur[0] && af2[k][1] === cur[1] && af2[k][2] === cur[2];
      if (!cur || (af2[k][0] || 0) > (cur[0] || 0) || restoresWindow){
        out.facts[k] = af2[k].slice();
        // The recent window belongs to this actual record, not the other device's.
        // An older-format backup may have no window; do not attach a stale one.
        delete out.factRecent[k];
        if (incomingWindow !== undefined) out.factRecent[k] = incomingWindow;
      }
      else if (cur){
        cur[2] = maxNum(cur[2], af2[k][2]);
        if (!cur[4] && af2[k][4]) cur[4] = af2[k][4];   // keep whichever side knows where to ask it
      }
      // miss tallies: max per kind, never sum — the same rule the rest of the
      // merge follows, so importing one backup twice cannot invent mistakes
      if (mine || theirs){
        const m = {};
        if (mine) for (const t in mine) m[t] = mine[t];
        if (theirs) for (const t in theirs) m[t] = maxNum(m[t], theirs[t]);
        out.facts[k] = out.facts[k].slice();
        out.facts[k][6] = m;
      }
    }
    /* recent / last: follow whichever side actually played that level more, and on
       a tie the side that met it last. `plays` only counts whole levels, so a level
       met only inside きょうの れんしゅう or とっくん is 0 on both sides — and a strict
       「more」 dropped its record even when this device had none at all. */
    out.recent = Object.assign({}, base.recent || {});
    out.last   = Object.assign({}, base.last || {});
    for (const k in (add.recent || {})){
      const ap = (add.plays && add.plays[k]) || 0, bp = (base.plays && base.plays[k]) || 0;
      const newer = ((add.last && add.last[k]) || 0) > ((base.last && base.last[k]) || 0);
      if (!(k in out.recent) || ap > bp || (ap === bp && newer)) out.recent[k] = add.recent[k];
    }
    for (const k in (add.last || {})) out.last[k] = maxNum(out.last[k], add.last[k]);
    out.stickers = Array.from(new Set((base.stickers || []).concat(add.stickers || [])));
    out.treasures = Array.from(new Set((base.treasures || []).concat(add.treasures || [])));
    const bp = base.practice || [0, 0], ap = add.practice || [0, 0];
    out.practice = (ap[1] || 0) > (bp[1] || 0) ? ap.slice() : bp.slice();
    out.orientation = !!(base.orientation || add.orientation);
    const bd = base.diagnostic, ad = add.diagnostic;
    out.diagnostic = !bd ? ad : !ad ? bd
      : ((ad.completedDay || 0) > (bd.completedDay || 0) ? ad : bd);
    out.missions = Object.assign({}, base.missions || {});
    for (const d in (add.missions || {})){
      const cur = out.missions[d], incoming = add.missions[d];
      if (!cur) out.missions[d] = Object.assign({}, incoming);
      else if (cur.id === incoming.id) out.missions[d] = Object.assign({}, cur, incoming, {
        done: !!(cur.done || incoming.done),
        reviewed: !!(cur.reviewed || incoming.reviewed)
      });
      else {
        // A catalog update can assign a different mission to the same date.
        // Keep one actual record intact; never transfer completion to other text.
        const score = m => (m.reviewed ? 4 : 0) + (m.done ? 2 : 0) + (m.doneDay || 0) / 1e9;
        out.missions[d] = Object.assign({}, score(incoming) > score(cur) ? incoming : cur);
      }
    }
    /* provisional clears: confirmed on either device (on that shelf, not waiting)
       stays confirmed; otherwise keep the earliest clear and the latest check */
    out.pending = {};
    const bpend = base.pending || {}, apend = add.pending || {};
    const shelved = (rec, k) => (rec.stickers || []).indexOf(k) >= 0;
    new Set(Object.keys(bpend).concat(Object.keys(apend))).forEach(k => {
      if ((shelved(base, k) && !bpend[k]) || (shelved(add, k) && !apend[k])) return;
      const x = bpend[k], y = apend[k];
      if (!x || !y){ out.pending[k] = (x || y).slice(0, 3); return; }
      out.pending[k] = [Math.min(x[0], y[0]), Math.max(x[1], y[1]), Math.max(x[2], y[2])];
    });
    // a stage that has been opened on either device stays open
    out.g1Open = !!(base.g1Open || add.g1Open);
    out.g1Reached = !!(base.g1Reached || add.g1Reached);
    out.transferReached = !!(base.transferReached || add.transferReached);
    out.secondRoundReached = !!(base.secondRoundReached || add.secondRoundReached);
    out.reviewRecords = Object.assign({}, base.reviewRecords || {});
    for (const [k, incoming] of Object.entries(add.reviewRecords || {})){
      const current = out.reviewRecords[k];
      out.reviewRecords[k] = Object.assign({}, !current || incoming.at > current.at ? incoming : current,
        { runs: Math.max(current ? current.runs : 0, incoming.runs) });
    }
    out.transferStickerRule = 2;
    out.transferRecords = Object.assign({}, base.transferRecords || {});
    for (const k of Object.keys(add.transferRecords || {})){
      const incoming = add.transferRecords[k], current = out.transferRecords[k];
      if (!current || incoming.day > current.day) out.transferRecords[k] = Object.assign({}, incoming);
    }
    out.backupAt = maxNum(base.backupAt, add.backupAt);
    out.schoolYear = base.schoolYear || add.schoolYear || 0;
    out.name = base.name || add.name || '';
    /* A layout is personal rather than cumulative.  Keep every sticker placement
       from either copy; when the same sticker was moved on both devices, preserve
       this device's current position rather than silently jumping it elsewhere. */
    const bw = base.stickerWorld || { background: 'meadow', items: {} };
    const aw = add.stickerWorld || { background: 'meadow', items: {} };
    out.stickerWorld = {
      background: bw.background || aw.background || 'meadow',
      items: Object.assign({}, aw.items || {}, bw.items || {})
    };
    if (bw.seen || aw.seen) out.stickerWorld.seen = maxNum(bw.seen, aw.seen);
    // max, never sum: the same backup read twice must not fill the basket
    out.berries = maxNum(base.berries, add.berries);
    const bDay = base.berryDay || [0, 0], aDay = add.berryDay || [0, 0];
    out.berryDay = bDay[0] > aDay[0] ? bDay.slice() : aDay[0] > bDay[0] ? aDay.slice() : [bDay[0], Math.max(bDay[1], aDay[1])];
    // this device's choice of companion stands; a copy only fills an empty one
    out.buddy = base.buddy || add.buddy || '';
    // max per Pokémon, never sum: reading the same backup twice must not double a friendship
    out.bond = {};
    for (const src of [add.bond || {}, base.bond || {}])
      for (const k of Object.keys(src)) if (safeKey(k)) out.bond[k] = maxNum(out.bond[k], src[k]);
    // max per season, never sum: the same backup read twice must not finish one twice
    out.seasons = {};
    for (const src of [add.seasons || {}, base.seasons || {}])
      for (const k of Object.keys(src)) if (safeKey(k)) out.seasons[k] = maxNum(out.seasons[k], src[k]);
    // the same sticker from two copies was given once, on the earlier day
    out.eventDays = {};
    for (const src of [add.eventDays || {}, base.eventDays || {}])
      for (const k of Object.keys(src)) if (EVENT_STICKER.test(k))
        out.eventDays[k] = Object.hasOwn(out.eventDays, k) ? Math.min(out.eventDays[k], src[k]) : src[k];
    // max, never sum, like the seasons
    out.labs = {};
    for (const src of [add.labs || {}, base.labs || {}])
      for (const k of Object.keys(src)) if (safeKey(k)) out.labs[k] = maxNum(out.labs[k], src[k]);
    out.school = mergeSchool(base.school, add.school);
    /* a mark is the same mark from either copy: kept once, on the earlier day */
    const gb = isRecord(base.growth) ? base.growth : {}, ga = isRecord(add.growth) ? add.growth : {};
    const marks = new Map();
    for (const m of [].concat(ga.marks || [], gb.marks || [])){
      if (!m || typeof m.id !== 'string') continue;
      const was = marks.get(m.id);
      if (!was || m.d < was.d) marks.set(m.id, Object.assign({}, m));
    }
    out.growth = { marks: Array.from(marks.values()).sort((a, b) => a.d - b.d).slice(-GROWTH_MAX),
      months: Object.assign({}, ga.months || {}, gb.months || {}), news: maxNum(gb.news, ga.news) };
    /* the earlier first and the later latest, whichever record they are in */
    const wa = cleanWriting(add.writing), wb = cleanWriting(base.writing);
    out.writing = Object.assign({}, wa, wb);
    for (const k of Object.keys(wa)) if (wb[k]){
      const [a, b] = [wa[k], wb[k]], first = a[0] < b[0] ? a : b, last = a[2] > b[2] ? a : b;
      out.writing[k] = [first[0], first[1], last[2], last[3]];
    }
    const heard = new Set();
    out.hanamaru = [];
    for (const h of [].concat(add.hanamaru || [], base.hanamaru || [])){
      const k = h.d + ':' + h.k + ':' + h.t;
      if (heard.has(k)) continue;
      heard.add(k); out.hanamaru.push(Object.assign({}, h));
    }
    out.hanamaru = out.hanamaru.sort((a, b) => a.d - b.d).slice(-HANAMARU_MAX);
    out.sugoroku = cleanSugoroku(base.sugoroku) || cleanSugoroku(add.sugoroku);
    /* boards are things made, not progress: this device's own, or else the copy's */
    out.sugorokuBoards = cleanBoards(base.sugorokuBoards).length ? cleanBoards(base.sugorokuBoards) : cleanBoards(add.sugorokuBoards);
    /* the later day's count, and this device's own on the same day: reading a copy
       back in must not hand back games already played */
    const bPlays = base.sugorokuPlays || [0, SUGOROKU_DAILY], aPlays = add.sugorokuPlays || [0, SUGOROKU_DAILY];
    out.sugorokuPlays = (aPlays[0] > bPlays[0] ? aPlays : bPlays).slice();
    out.islandJobs = Object.assign({}, add.islandJobs || {}, base.islandJobs || {});
    for (const scene of ['boat', 'snack']){
      const a = add.islandJobs && add.islandJobs[scene], b = base.islandJobs && base.islandJobs[scene];
      if (a || b) out.islandJobs[scene] = Object.assign({}, b || a, {
        completed: !!((a && a.completed) || (b && b.completed))
      });
    }
    out.createdAt = Math.min(base.createdAt || Date.now(), add.createdAt || Date.now());
    return out;
  }

  function mergeInto(base, add){
    const out = mergeState(base, add);
    out.roundSchema = 1;
    out.roundTwoReached = !!(base.roundTwoReached || add.roundTwoReached);
    // Never merge first-lap mastery into the repeat. A legacy backup has no
    // second record and can only contribute to the original top-level history.
    if (base.roundTwo && add.roundTwo)
      out.roundTwo = localFields(mergeState(base.roundTwo, add.roundTwo));
    else out.roundTwo = base.roundTwo || add.roundTwo || null;
    out.selectedRound = base.selectedRound === 2 && out.roundTwoReached ? 2 : 1;
    if (out.selectedRound === 2 && !out.roundTwo) out.roundTwo = blankProgress();
    return out;
  }

  /** mode: 'merge' (default, never loses or inflates) or 'replace' */
  function importText(text, mode){
    if (typeof text !== 'string' || text.length > 2 * 1024 * 1024){
      return { ok: false, msg: 'ファイルが大きすぎるか、読み取れない形式です。' };
    }
    let parsed;
    try{ parsed = JSON.parse(text); }
    catch(e){ return { ok: false, msg: 'ファイルの中身を読み取れませんでした。' }; }
    const data = (parsed && parsed.app === FILE_TAG && parsed.data) ? parsed.data
               : (parsed && isRecord(parsed.stars)) ? parsed // a bare data object is fine too
               : null;
    const normalized = normalizeData(data);
    if (!normalized) return { ok: false, msg: '記録の形式がこわれているため、読み込みませんでした。' };
    /* Another window has cleared or replaced the record since: what this one still holds
       is no longer the record, and a file joined to it was thrown away with it. Join the
       file to what is saved now. */
    if (mode !== 'replace' && avail && eraNow() !== era){
      let raw = null, now = null;
      try{ raw = localStorage.getItem(KEY); now = normalizeData(JSON.parse(raw)); }catch(e){}
      if (now){ record = now; seenRaw = raw; lastJson = null; era = eraNow(); }
    }
    const levelsIn = data => Object.keys(data.stars || {}).length
      + Object.keys(data.roundTwo && data.roundTwo.stars || {}).length;
    const before = levelsIn(record);
    if (mode === 'replace' && !keepBefore()) return { ok: false,
      msg: '端末の空きが足りず、いまの記録の控えを残せないため、おきかえませんでした。「合体する」なら、いまの記録を残したまま読み込めます。' };
    /* A new device has chosen nothing yet: joined to a copy, its untouched settings won over
       the family's own — the voice, the sounds, the island, the lap they were on. */
    const unused = !levelsIn(record) && !record.stickers.length && !record.treasures.length;
    const next = mode === 'replace' ? normalized : mergeInto(record, normalized);
    if (unused && mode !== 'replace'){
      for (const k of ['sfx', 'voice', 'voiceId']) next[k] = normalized[k];
      if (normalized.stickerWorld && normalized.stickerWorld.background) next.stickerWorld.background = normalized.stickerWorld.background;
      if (normalized.selectedRound === 2 && next.roundTwoReached && next.roundTwo) next.selectedRound = 2;
    }
    record = next;
    if (mode === 'replace') mine = true;
    writeNow();
    const after = levelsIn(record);
    const stickerCount = record.stickers.length + (record.roundTwo ? record.roundTwo.stickers.length : 0);
    const summary = `（★のついたレベル ${before} → ${after}、シール ${stickerCount} 枚）`;
    // the record is in use either way; say plainly when it will not outlive the app
    if (!(avail && ok)){
      return { ok: true, saved: false, savedAt: parsed.savedAt || null,
               msg: '読み込みましたが、この端末に保存できませんでした' + summary
                  + '。アプリを閉じると元に戻ります。' };
    }
    return { ok: true, saved: true, msg: '読み込みました' + summary, savedAt: parsed.savedAt || null };
  }

  /** How much this fact is owed a turn: 0 (fresh and solid) … ~2 (missed, or long unseen).
      A fact that has never been asked scores 1, so nothing is starved at the start. */
  function dueOf(k){
    const f = mem.facts[k];
    if (!f || !f[0]) return 1;
    const acc = f[1] / f[0];
    const age = Math.min(30, dayNo() - f[2]);
    /* Right but slow is not the same as known. Right-first-time cannot tell a child
       who remembers「10は4と6」from one who counted the six empty cells for nine
       seconds, and only the first of those makes a carry sum fast. */
    const slow = f[5] ? clamp((f[5] - FLUENT_FAST_MS) / (FLUENT_SLOW_MS - FLUENT_FAST_MS), 0, 1) : 0;
    return (1 - acc) * 1.6 + (age / 30) * 0.6 + (f[0] < 3 ? 0.25 : 0) + slow * 0.5;
  }

  /** The facts this child keeps missing, worst first.
      Only facts they have actually met and actually got wrong: 集中練習 is practice,
      not first contact, and one slip is not a gap. */
  function weakFacts(limit){
    const out = [];
    for (const k in mem.facts){
      const f = mem.facts[k];
      if (!f || !f[0] || !f[4]) continue;        // never asked, or nowhere to ask it again
      const missed = f[0] - f[1];
      const recent = (mem.factRecent && mem.factRecent[k]) || '';
      const recentRight = recent.split('').filter(x => x === '1').length;
      const recovered = recent.length >= 6 && recentRight / recent.length >= .85;
      // right every time but still being counted out: the case a percentage cannot show
      const slow = f[5] >= FLUENT_SLOW_MS;
      if ((missed < 1 || recovered) && !slow) continue;
      if (!slow && f[1] / f[0] >= 0.8 && missed < 2) continue;   // one slip on a solid fact
      out.push({ key: k, label: f[3] || k, at: f[4], due: dueOf(k), missed, ms: f[5] || null, slow });
    }
    out.sort((a, b) => b.due - a.due || b.missed - a.missed);
    return limit ? out.slice(0, limit) : out;
  }

  /** Facts missed on an earlier day and not yet answered right on two meetings since,
      newest day first: the ones きょうの れんしゅう opens again. One slip is enough here —
      this is a second meeting, not a judgement (that is weakFacts). */
  const MISSED_DAYS = 21;
  function missedFacts(){
    const out = [], t = dayNo();
    for (const k in mem.facts){
      const f = mem.facts[k], recent = mem.factRecent && mem.factRecent[k] || '';
      if (!f || !f[4] || !(f[2] < t) || t - f[2] > MISSED_DAYS || recent.slice(-2).indexOf('0') < 0) continue;
      out.push({ key: k, at: f[4], day: f[2], due: dueOf(k) });
    }
    return out.sort((a, b) => b.day - a.day || b.due - a.due);
  }

  function selectRound(next){
    if (![1, 2].includes(next) || (next === 2 && !record.roundTwoReached)) return false;
    if (next === 2 && !record.roundTwo) record.roundTwo = blankProgress();
    record.selectedRound = next;
    save();
    return true;
  }
  const dailyTotal = day => (record.daily[day] || 0)
    + (record.roundTwo && record.roundTwo.daily[day] || 0);
  const worldSource = fullKey => {
    if (typeof fullKey !== 'string' || !fullKey) return null;
    const second = fullKey.startsWith('lap2:');
    const base = second ? fullKey.slice(5) : fullKey;
    if (!base || base.startsWith('lap2:')) return null;
    const source = second ? record.roundTwo : record;
    return source ? { source, base } : null;
  };
  function hasOwnedSticker(fullKey){
    const item = worldSource(fullKey);
    if (!item) return false;
    return item.base.startsWith('treasure:')
      ? item.source.treasures.includes(item.base.slice(9))
      : item.source.stickers.includes(item.base);
  }
  /** Can this sticker be brought along? Owned, out of its ball, and a Pokémon
      rather than a chest's keepsake. */
  function canBeBuddy(fullKey){
    const item = worldSource(fullKey);
    if (!item || item.base.startsWith('treasure:')) return false;
    return item.source.stickers.includes(item.base)
      && !(item.source.pending && item.source.pending[item.base]);
  }
  /* a record put in from outside (a backup, another tab, a damaged one) is looked over once */
  let schoolSeen = null;
  function schoolRec(){
    if (record.school !== schoolSeen) record.school = schoolSeen = cleanSchool(record.school);
    return record.school;
  }
  function growthRec(){
    const g = record.growth;
    if (!isRecord(g) || !Array.isArray(g.marks) || !isRecord(g.months))
      record.growth = { marks: Array.isArray(g && g.marks) ? g.marks : [], months: isRecord(g && g.months) ? g.months : {}, news: (g && g.news) || 0 };
    return record.growth;
  }
  /** games of すごろく left today */
  function sugorokuLeft(){ return playsLeft(record.sugorokuPlays); }
  function playsLeft(p){
    if (!Array.isArray(p) || !isCount(p[1])) return SUGOROKU_DAILY;
    const left = Math.floor(p[1]);
    /* a day a little ahead of today (the clock was put forward and back) is still today,
       so turning the date about does not fill the games up again; one far ahead is a
       clock that was wrong, and counts as a new day */
    const ahead = p[0] - dayNo();
    return ahead >= 0 && ahead <= 2 ? left : Math.max(SUGOROKU_DAILY, left);
  }
  function ownedStickerKeys(){
    const keys = data => data.stickers.filter(k => typeof k === 'string' && !k.startsWith('lap2:'))
      .concat(data.treasures.map(id => 'treasure:' + id));
    return Array.from(new Set(keys(record).concat(record.roundTwo
      ? keys(record.roundTwo).map(k => 'lap2:' + k) : [])));
  }

  return {
    get data(){ return mem; },
    round, selectRound,
    roundData: n => n === 1 ? record : n === 2 ? record.roundTwo : null,
    unlockRoundTwo(){
      if (record.roundTwoReached) return false;
      record.roundTwoReached = true; save(); return true;
    },
    /* the event and new-game Pokémon belong to no lap: one of each, in the first record.
       With the second lap showing, 「しまに おく」 looked for a lap2:event:… nobody has */
    worldKey: base => typeof base === 'string' && !/^(lap2|event|lab|school):/.test(base) && round() === 2
      ? 'lap2:' + base : base,
    /** 「あつめたよ」, the same number on the home screen and in the book: this lap's stickers and
        chest rewards, and the event and new-game ones that go with either lap */
    stickerCount: () => mem.stickers.length + mem.treasures.length
      + (round() === 2 ? record.stickers.filter(k => /^(event|lab|school):/.test(k)).length : 0),
    ownedStickerKeys, hasOwnedSticker,
    /** the chosen companion's sticker key, or '' — also '' once it is no longer owned */
    buddy: () => record.buddy && canBeBuddy(record.buddy) ? record.buddy : '',
    canBeBuddy,
    setBuddy(fullKey){
      if (!canBeBuddy(fullKey)) return false;
      record.buddy = fullKey; save(); return true;
    },
    clearBuddy(){ if (!record.buddy) return false; record.buddy = ''; save(); return true; },
    /* ---- なかよし: what doing questions together adds up to ---- */
    bond(fullKey){ const b = record.bond; return b && Object.hasOwn(b, fullKey) && b[fullKey] > 0 ? b[fullKey] : 0; },
    /** add to one Pokémon's count; only for a Pokémon that is out of its ball */
    addBond(fullKey, n){
      if (!(n > 0) || !canBeBuddy(fullKey)) return 0;
      if (!record.bond || typeof record.bond !== 'object' || Array.isArray(record.bond)) record.bond = {};
      const was = Object.hasOwn(record.bond, fullKey) ? record.bond[fullKey] || 0 : 0;
      record.bond[fullKey] = Math.min(BOND_MAX, was + Math.floor(n));
      save();
      return record.bond[fullKey];
    },
    /* ---- berries for the island ---- */
    berries: () => record.berries || 0,
    /** how many times a season's adventure was finished (0 = its decoration is not on the island yet) */
    season(id){ const s = record.seasons; return s && Object.hasOwn(s, id) && s[id] > 0 ? s[id] : 0; },
    finishSeason(id){
      if (typeof id !== 'string' || !/^[a-z0-9]{1,16}$/.test(id)) return 0;
      if (!record.seasons || typeof record.seasons !== 'object' || Array.isArray(record.seasons)) record.seasons = {};
      record.seasons[id] = Math.min(SEASON_MAX, (Object.hasOwn(record.seasons, id) ? record.seasons[id] || 0 : 0) + 1);
      save();
      return record.seasons[id];
    },
    /* ---- 期間限定シール ---- */
    /** the day this record began, counted like the calendar's days */
    firstDay: () => dayOf(isCount(record.createdAt) && record.createdAt > 0 ? record.createdAt : Date.now()),
    /** one event's limited stickers won in one year: which of the three (0–2) */
    eventStickers(id, year){ return [0, 1, 2].filter(i => record.stickers.indexOf('event:' + id + ':' + year + ':' + i) >= 0); },
    /** every year this event's nth sticker was won, oldest first */
    eventStickerYears(id, i){
      return record.stickers.filter(k => EVENT_STICKER.test(k)).map(k => k.split(':'))
        .filter(p => p[1] === id && p[3] === String(i)).map(p => Number(p[2])).sort((a, b) => a - b);
    },
    /** was one of this event's stickers already given on that day? */
    eventGivenOn(id, year, day){
      const days = isRecord(record.eventDays) ? record.eventDays : {};
      return [0, 1, 2].some(i => days['event:' + id + ':' + year + ':' + i] === day);
    },
    /** the next of the three, if today's is not taken yet; its key, or '' */
    giveEventSticker(id, year, day){
      const have = this.eventStickers(id, year), i = [0, 1, 2].find(n => have.indexOf(n) < 0);
      const k = 'event:' + id + ':' + year + ':' + i;
      if (i === undefined || !EVENT_STICKER.test(k) || this.eventGivenOn(id, year, day)) return '';
      if (!isRecord(record.eventDays)) record.eventDays = {};
      record.stickers.push(k);
      record.eventDays[k] = day;
      save();
      return k;
    },
    /* ---- あたらしい あそび ---- */
    lab(k){ const s = record.labs; return s && Object.hasOwn(s, k) && s[k] > 0 ? s[k] : 0; },
    /** one finished だんかい: counted, and its best number done alone kept */
    labRun(id, step, clean){
      const k = id + step;
      if (!LAB_KEY.test(k)) return 0;
      if (!record.labs || typeof record.labs !== 'object' || Array.isArray(record.labs)) record.labs = {};
      const L = record.labs;
      L[k] = Math.min(SEASON_MAX, (Object.hasOwn(L, k) ? L[k] || 0 : 0) + 1);
      L[k + 'c'] = Math.max(Object.hasOwn(L, k + 'c') ? L[k + 'c'] || 0 : 0, clamp(Math.floor(clean || 0), 0, 5));
      save();
      return L[k];
    },
    /** a new game's Pokémon, out of its ball; true when it was not on the shelf before */
    addLabSticker(k){
      if (!LAB_STICKER.test(k) || record.stickers.indexOf(k) >= 0) return false;
      record.stickers.push(k);
      save();
      return true;
    },
    hasLabSticker: k => LAB_STICKER.test(k) && record.stickers.indexOf(k) >= 0,
    /* ---- しょうがっこうの さんすう ---- */
    /** the live record; whoever changes it calls saveSchool() */
    school: () => schoolRec(),
    saveSchool: save,
    /** a classmate of the third lap, out of its ball: on the first lap's shelf in any lap */
    addSchoolSticker(k){
      if (!SCHOOL_STICKER.test(k) || record.stickers.indexOf(k) >= 0) return false;
      record.stickers.push(k); save(); return true;
    },
    /* ---- せいくらべ ---- */
    growthMarks(){ return growthRec().marks.slice(); },
    hasGrowthMark: id => growthRec().marks.some(m => m.id === id),
    /** a new mark on the post, today; false if this one is already there */
    addGrowthMark(id, k, t){
      const g = growthRec();
      if (typeof id !== 'string' || !id || !GROWTH_KINDS.includes(k) || g.marks.some(m => m.id === id)) return false;
      g.marks.push({ id: id.slice(0, 80), d: dayNo(), k, t: String(t || '').slice(0, 60) });
      if (g.marks.length > GROWTH_MAX) g.marks.splice(0, g.marks.length - GROWTH_MAX);
      save();
      return true;
    },
    growthMonth: key => growthRec().months[key] || null,
    growthMonths: () => Object.assign({}, growthRec().months),
    setGrowthMonth(key, v){
      const g = growthRec();
      if (!/^\d{4}-\d{2}$/.test(key) || g.months[key] || !Array.isArray(v) || v.length !== 2) return false;
      g.months[key] = v.map(x => Math.max(0, Math.floor(x || 0)));
      save();
      return true;
    },
    growthNews: () => growthRec().news || 0,
    setGrowthNews(){ growthRec().news = dayNo(); save(); },
    /* ---- はなまる ---- */
    /** how すごろく was last played, or null */
    sugoroku: () => cleanSugoroku(record.sugoroku),
    setSugoroku(o){ record.sugoroku = cleanSugoroku(o); save(); },
    sugorokuLeft,
    /** the boards the child made, oldest first */
    sugorokuBoards: () => cleanBoards(record.sugorokuBoards),
    /** keep a made board in slot i (a new one goes at the end); returns its slot, or -1 */
    setSugorokuBoard(i, board){
      const list = cleanBoards(record.sugorokuBoards), b = cleanBoard(board);
      if (!b) return -1;
      const at = Number.isInteger(i) && i >= 0 && i < list.length ? i : list.length;
      if (at >= BOARD_MAX) return -1;
      list[at] = b;
      record.sugorokuBoards = list; save();
      return at;
    },
    removeSugorokuBoard(i){
      const list = cleanBoards(record.sugorokuBoards);
      if (!Number.isInteger(i) || i < 0 || i >= list.length) return;
      list.splice(i, 1);
      record.sugorokuBoards = list; save();
    },
    /** one game started; false when there are none left */
    useSugoroku(){
      const left = sugorokuLeft();
      if (left < 1) return false;
      record.sugorokuPlays = [dayNo(), left - 1]; save(); return true;
    },
    /** one lesson finished, one more game */
    earnSugoroku(){ record.sugorokuPlays = [dayNo(), Math.min(SUGOROKU_MAX, sugorokuLeft() + 1)]; save(); },
    writing(){ return cleanWriting(record.writing); },
    /** a numeral written with no road to follow */
    noteWriting(d, ink){
      if (!/^[0-9]$/.test(d) || !INK.test(ink)) return false;
      const w = cleanWriting(record.writing), was = w[d];
      w[d] = was ? [was[0], was[1], dayNo(), ink] : [dayNo(), ink, dayNo(), ink];
      record.writing = w; save();
      return !was;
    },
    hanamaru(){ return Array.isArray(record.hanamaru) ? record.hanamaru.slice() : []; },
    addHanamaru(k, t){
      if (![0, 1, 2].includes(k)) return null;
      if (!Array.isArray(record.hanamaru)) record.hanamaru = [];
      const h = { d: dayNo(), k, t: String(t || '').slice(0, 60) };
      record.hanamaru.push(h);
      if (record.hanamaru.length > HANAMARU_MAX) record.hanamaru.splice(0, record.hanamaru.length - HANAMARU_MAX);
      save();
      return Object.assign({}, h);
    },
    /** the calendar date of a day number, for showing a mark's day */
    dateOfDay: d => new Date(d * DAY + new Date().getTimezoneOffset() * 60000 + 12 * 3600000),
    berriesToday(){ const b = record.berryDay || [0, 0]; return b[0] === dayNo() ? b[1] : 0; },
    /** one for a finished sitting; false once today's few are given or the basket is full */
    earnBerry(){
      const t = dayNo(), b = record.berryDay && record.berryDay[0] === t ? record.berryDay : [t, 0];
      if (b[1] >= BERRY_PER_DAY || (record.berries || 0) >= BERRY_MAX) return false;
      record.berryDay = [t, b[1] + 1];
      record.berries = (record.berries || 0) + 1;
      save();
      return true;
    },
    useBerry(){
      if (!(record.berries > 0)) return false;
      record.berries--; save(); return true;
    },
    /** Pokémon out of their balls, across both laps: what the island grows with */
    islandFriends: () => ownedStickerKeys().filter(canBeBuddy).length,
    islandSeen(){ const w = record.stickerWorld; return w && w.seen || 0; },
    setIslandSeen(n){
      const w = record.stickerWorld || (record.stickerWorld = { background: 'meadow', items: {} });
      if (w.seen === n) return;
      w.seen = n; save();
    },
    ownedStickerPending(fullKey){
      const item = worldSource(fullKey);
      return !!(item && item.source.pending[item.base]);
    },
    /** false when this device/origin cannot persist — the parent page says so. */
    get persists(){ return avail && ok; },
    /** why not: 'ok' | 'unavailable' (no storage for this page) | 'failed' (a write did not land) */
    get storage(){ return !avail ? 'unavailable' : ok ? 'ok' : 'failed'; },
    /** the record on this device would not parse; its bytes were kept aside */
    get unreadable(){ return unreadable; },
    /** something broken in the record was left out on opening; the original was kept aside */
    get mended(){ return mended; },
    /** records set aside because they could not be read as they were: [{ name, text }] */
    asides(){
      const out = [];
      try{
        [ASIDE, ASIDE + '.2'].forEach((k, i) => {
          const text = localStorage.getItem(k);
          if (text) out.push({ name: i ? 'unreadable-2' : 'unreadable', text });
        });
        const before = localStorage.getItem(BEFORE);
        if (before) out.push({ name: 'before', text: before });
      }catch(e){}
      return out;
    },
    get origin(){ return location.origin === 'null' ? 'file://' : location.origin; },
    exportText, importText,
    todayKey,
    flush: writeNow,
    stars: (g, l) => mem.stars[key(g, l)] || 0,
    gameStars(g, levels){
      let s = 0; for (let i = 0; i < levels; i++) s += mem.stars[key(g, i)] || 0; return s;
    },
    totalStars(){ let s = 0; for (const k in mem.stars) s += mem.stars[k]; return s; },
    plays: (g, l) => mem.plays[key(g, l)] || 0,
    /* A pass opens the next level. Three honest attempts also open it: a five-year-old
       must never end up staring at a padlock they cannot move, and the parent page
       shows the low score either way. */
    levelUnlocked(g, l){
      if (l === 0) return true;
      const k = key(g, l - 1);
      return (mem.stars[k] || 0) >= 1 || (mem.plays[k] || 0) >= 3;
    },

    /** One question's first-try result, attributed to the level it came from.
        Recorded per question rather than per level so that a question met inside
        きょうの れんしゅう counts towards that level's recent form too. */
    noteOutcome(g, l, ok){
      const k = key(g, l);
      mem.recent[k] = ((mem.recent[k] || '') + (ok ? '1' : '0')).slice(-30);
      mem.last[k] = dayNo();
      save();
    },

    recordLevel(g, l, stars, right, total){
      const k = key(g, l);
      mem.stars[k] = Math.max(mem.stars[k] || 0, stars);
      mem.plays[k] = (mem.plays[k] || 0) + 1;
      mem.last[k]  = dayNo();
      mem.seen[g]  = (mem.seen[g] || 0) + total;
      const ft = mem.firstTry[g] || [0, 0];
      mem.firstTry[g] = [ft[0] + right, ft[1] + total];
      const t = todayKey();
      mem.daily[t] = (mem.daily[t] || 0) + total;
      save();
    },
    recordReview(k, outcomes, kind){
      const old = mem.reviewRecords[k];
      mem.reviewRecords[k] = { day: dayNo(), at: Date.now(), runs: (old ? old.runs : 0) + 1, kind,
        independent: outcomes.filter(x => x === 'independent').length,
        revised: outcomes.filter(x => x === 'revised').length,
        supported: outcomes.filter(x => x === 'supported').length };
      save();
    },
    recordPractice(right, total){
      const t = todayKey();
      mem.daily[t] = (mem.daily[t] || 0) + total;
      const p = mem.practice || (mem.practice = [0, 0]);
      p[0] += right; p[1] += total;
      save();
    },
    practiceDoneToday(){ return mem.practiceDays[todayKey()] === 1; },
    completePracticeToday(){ mem.practiceDays[todayKey()] = 1; save(); },
    /* 集中練習 counts towards today's total, but not towards the「きょうの れんしゅう」
       accuracy the parent page reports — that number names one specific set. */
    recordFocus(right, total){
      const t = todayKey();
      mem.daily[t] = (mem.daily[t] || 0) + total;
      save();
    },
    recordDiagnostic(outcomes, recommended){
      mem.diagnostic = {
        completedDay: dayNo(),
        outcomes: (outcomes || []).map(x => ({
          gameId: x.gameId, levelIndex: x.levelIndex || 0, clean: !!x.clean
        })),
        recommended: recommended || null
      };
      save();
    },
    recordMission(mission){
      if (!mission || !mission.day) return;
      mem.missions[mission.day] = Object.assign({}, mission, { done: false, reviewed: false });
      save();
    },
    completeMission(day){
      const m = mem.missions[day];
      if (!m) return false;
      m.done = true;
      m.doneDay = dayNo();
      save();
      return true;
    },
    reviewMission(day){
      const m = mem.missions[day];
      if (!m) return false;
      m.reviewed = true;
      save();
      return true;
    },
    mission: day => mem.missions[day] || null,
    /* ---- My sticker world -------------------------------------------------- */
    hasTreasure: worldId => mem.treasures.includes(worldId),
    claimTreasure(worldId){
      if (!TREASURE_WORLDS.includes(worldId) || this.hasTreasure(worldId)) return false;
      const games = Games.list.filter(g => g.world === worldId);
      if (!games.length || !games.every(g => g.levels.every((lv, i) => this.hasSticker(g.id + ':' + i + ':g')))) return false;
      mem.treasures.push(worldId);
      save();
      return true;
    },
    stickerWorld(){
      const w = mem.stickerWorld || (mem.stickerWorld = { background: 'meadow', items: {} });
      return { background: w.background, items: Object.assign({}, w.items) };
    },
    setStickerWorldBackground(background){
      const w = mem.stickerWorld || (mem.stickerWorld = { background: 'meadow', items: {} });
      w.background = String(background || 'meadow').slice(0, 24);
      save();
    },
    putWorldSticker(stickerKey, x, y){
      if (!hasOwnedSticker(stickerKey)) return false;
      const w = mem.stickerWorld || (mem.stickerWorld = { background: 'meadow', items: {} });
      w.items[stickerKey] = { x: clamp(Number(x) || 0, 0, 100), y: clamp(Number(y) || 0, 0, 100) };
      save();
      return true;
    },
    removeWorldSticker(stickerKey){
      const w = mem.stickerWorld;
      if (!w || !w.items || !w.items[stickerKey]) return false;
      delete w.items[stickerKey];
      save();
      return true;
    },
    islandJob(scene){ return (mem.islandJobs || {})[scene] || null; },
    startIslandJob(scene, fresh){
      if (!['boat', 'snack'].includes(scene)) return null;
      const jobs = mem.islandJobs || (mem.islandJobs = {});
      if (jobs[scene] && !fresh) return jobs[scene];
      const size = this.stars('bond', 0) >= 1 ? 10 : 5;
      const prior = jobs[scene];
      const start = size === 10 ? (prior && prior.start === 7 ? 6 : 7)
        : (prior && prior.start === 3 ? 2 : 3);
      jobs[scene] = { size, start, placed: 0, done: false, completed: !!(prior && prior.completed) };
      save(); return jobs[scene];
    },
    addIslandJobPiece(scene){
      const j = this.islandJob(scene);
      if (!j || j.done || j.placed >= j.size - j.start) return false;
      j.placed++; save(); return true;
    },
    finishIslandJob(scene){
      const j = this.islandJob(scene);
      if (!j || j.placed !== j.size - j.start) return false;
      j.done = true; j.completed = true; save(); return true;
    },
    practiceAccuracy(){
      const p = mem.practice;
      return (p && p[1]) ? p[0] / p[1] : null;
    },
    todayCount(){ return dailyTotal(todayKey()); },
    /** questions answered on a day (YYYY-MM-DD), both laps together */
    dayCount: day => dailyTotal(day),
    /** Questions answered today that no grade counts — the lesson and check questions.
        They took the child's time, so「きょうは ここまで」has to count them too. */
    countToday(n){
      if (!(n > 0)) return;
      const t = todayKey();
      mem.daily[t] = (mem.daily[t] || 0) + n;
      save();
    },
    /** calendar days this app has actually been used on — how much there is to lose */
    usedDays(){ return new Set(Object.keys(record.daily).concat(
      Object.keys(record.roundTwo && record.roundTwo.daily || {}))).size; },
    /** calendar days since the app was first opened on this device */
    daysSinceStart(){
      return Math.max(0, dayNo() - dayOf(mem.createdAt || Date.now()));
    },
    /** 1 April of the year this child starts school — set, or guessed from day one.
        School starts in April, so a first run in April or later belongs to next April. */
    schoolDate(){
      if (mem.schoolYear) return new Date(mem.schoolYear, 3, 1);
      const d = new Date(mem.createdAt || Date.now());
      return new Date(d.getFullYear() + (d.getMonth() >= 3 ? 1 : 0), 3, 1);
    },
    setSchoolYear(y){ mem.schoolYear = y || 0; save(); },
    /** calendar days from today to 入学 (negative once it has passed). Days, not
        rounded milliseconds: rounded, 31 March said「入学しています」from 1 p.m. */
    daysToSchool(){
      return dayOf(this.schoolDate().getTime()) - dayNo();
    },
    noteBackup(){ mem.backupAt = dayNo(); writeNow(); },
    lastBackupDays(){ return mem.backupAt ? Math.max(0, dayNo() - mem.backupAt) : null; },
    /** { never, days } when it is time to ask again, otherwise null.
        Never on the first days: there is nothing yet worth the interruption. */
    backupDue(){
      if (this.usedDays() < 10) return null;
      const d = this.lastBackupDays();
      if (d == null) return { never: true, days: null };
      return d >= 30 ? { never: false, days: d } : null;
    },
    streak(){
      let n = 0; const d = new Date();
      // before today's first question the run is still yesterday's, not broken
      if (!(dailyTotal(todayKey()) > 0)) d.setDate(d.getDate() - 1);
      for (;;){
        const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        if (dailyTotal(k) > 0) n++; else break;
        d.setDate(d.getDate() - 1);
        if (n > 400) break;
      }
      return n;
    },
    accuracy(g){
      const ft = mem.firstTry[g];
      if (!ft || !ft[1]) return null;
      return ft[0] / ft[1];
    },

    milestoneText(kind){ return MILESTONE_TEXT[kind] || ''; },
    milestoneRank(kind){ return MILESTONE_RANK[kind] || 0; },
    recordMilestone(gameId, levelIndex, kind, label){
      if (!/^[a-z0-9]+$/.test(gameId) || !Number.isInteger(levelIndex) || levelIndex < 0
          || !Object.prototype.hasOwnProperty.call(MILESTONE_TEXT, kind)) return null;
      const k = gameId + ':' + levelIndex + ':' + kind;
      if (mem.milestones[k] != null) return null;
      mem.milestones[k] = { day: dayNo(), label: String(label || '').slice(0, 80) };
      save();
      return { gameId, levelIndex, kind, day: mem.milestones[k].day, label: mem.milestones[k].label };
    },
    milestones(){
      return Object.keys(mem.milestones || {}).map(k => {
        const m = /^([a-z0-9]+):(\d+):(viewed|together|supported|revised|independent)$/.exec(k);
        const rec = mem.milestones[k];
        return m ? { gameId: m[1], levelIndex: Number(m[2]), kind: m[3],
          day: rec.day, label: rec.label } : null;
      }).filter(Boolean).sort((a, b) => b.day - a.day || MILESTONE_RANK[b.kind] - MILESTONE_RANK[a.kind]);
    },

    /* ---- item-level memory ---- */
    noteFact(k, firstTryOk, label, from, ms, miss){
      if (!k) return;
      const f = mem.facts[k] || (mem.facts[k] = [0, 0, 0]);
      f[0]++;
      if (firstTryOk) f[1]++;
      f[2] = dayNo();
      if (label) f[3] = label;      // so the parent page can say「3と7」, not「ten:3」
      /* Where this fact can be asked again. Without it the app can name a weak fact
         and still have no way to bring it back: the item key says which game, never
         which level. */
      if (from) f[4] = from;
      const recent = mem.factRecent || (mem.factRecent = {});
      recent[k] = ((recent[k] || '') + (firstTryOk ? '1' : '0')).slice(-12);
      /* How long the answer took, kept only where speed is the goal and only for
         clean answers — a wrong answer times a guess. A single interrupted question
         (the iPad put down mid-problem) is clamped rather than dropped, so it cannot
         decide the average on its own. An answer given while the question was still
         being read out arrives as 0 — the fastest answer there is, not a missing one:
         dropping it left the average made of the slow answers alone, and a fact the
         child knew cold was reported as「数えている」and sent to とっくん. */
      if (ms != null && ms >= 0){
        const capped = Math.max(1, Math.min(ms, 20000));
        f[5] = f[5] ? Math.round(f[5] * 0.65 + capped * 0.35) : capped;
      }
      /* What kind of wrong it was, from the first mistake on this question. A
         percentage says how often; this says what to do about it. */
      if (miss && MISS_KINDS[miss]){
        const m = f[6] || (f[6] = {});
        m[miss] = (m[miss] || 0) + 1;
      }
      save();
    },
    fact: k => mem.facts[k] || null,
    /** The mistake this child keeps making on this fact: { kind, n, of } or null.
        Only the diagnostic kinds, only when it has happened more than once, and
        only when it is actually the dominant reading — one stray tap is not a
        pattern, and naming the wrong pattern is worse than naming none. */
    factMiss(k){
      const f = mem.facts[k];
      const m = f && f[6];
      if (!m) return null;
      let best = null, total = 0;
      for (const t in m){
        total += m[t];
        if (MISS_DIAGNOSTIC.indexOf(t) < 0) continue;
        if (!best || m[t] > best.n) best = { kind: t, n: m[t] };
      }
      if (!best || best.n < 2 || best.n * 2 < total) return null;
      best.of = total;
      return best;
    },
    factOrigin(k){ const f = mem.facts[k]; return f && f[4] || null; },
    factSpeed(k){ const f = mem.facts[k]; return f && f[5] || null; },
    /** Typical time to answer this game's facts, in ms — null until something has
        been timed. Median across facts, so one bad question does not move it. */
    gameSpeed(g){
      const xs = [];
      for (const k in mem.facts){
        if (k.indexOf(g + ':') !== 0) continue;
        const f = mem.facts[k];
        if (f && f[5]) xs.push(f[5]);
      }
      if (!xs.length) return null;
      xs.sort((a, b) => a - b);
      return xs[Math.floor(xs.length / 2)];
    },
    /** Cleared with every answer right first time *and* without counting. */
    recordSwift(g, l){ mem.swift[key(g, l)] = 1; save(); },
    /* Met: the「いっしょに」question was answered, or a whole level was played.
       A child who needed「こたえを みる」on that question never got the first mark,
       and after one run the lesson is not offered again — so the level stayed
       「はじめて」forever: every tap went to the first-steps screen, and its ball,
       きょうの れんしゅう and まちがい さがし all left it out. */
    introduced: (g, l) => !!(mem.intro && mem.intro[key(g, l)]) || (mem.plays[key(g, l)] || 0) > 0,
    markIntroduced(g, l){ (mem.intro || (mem.intro = {}))[key(g, l)] = 1; save(); },
    completeOrientation(){ mem.orientation = true; save(); },
    hasG1GameOpen: gameId => mem.g1GamesOpen[gameId] === 1,
    markG1GameOpen(gameId){
      if (typeof gameId !== 'string' || !safeKey(gameId) || !/^[a-z0-9]+$/.test(gameId)
          || mem.g1GamesOpen[gameId]) return false;
      mem.g1GamesOpen[gameId] = 1; save(); return true;
    },

    /* ---- provisional clears ---- */
    dayNumber: () => dayNo(),
    /** on the shelf, but waiting for another day to confirm it */
    addPending(k){
      if (mem.stickers.indexOf(k) >= 0) return false;
      mem.stickers.push(k);
      (mem.pending || (mem.pending = {}))[k] = [dayNo(), 0, 0];
      save();
      return true;
    },
    isPending: k => typeof k === 'string' && k.startsWith('lap2:')
      ? !!(record.roundTwo && record.roundTwo.pending[k.slice(5)])
      : !!(mem.pending && mem.pending[k]),
    hasConfirmed: k => mem.stickers.indexOf(k) >= 0 && !(mem.pending && mem.pending[k]),
    pendingFrom: k => (mem.pending && mem.pending[k]) ? mem.pending[k][0] : null,
    checkFailed: k => !!(mem.pending && mem.pending[k] && mem.pending[k][2] > 0),
    /** waiting clears from an earlier day that have not been checked today, oldest first */
    pendingDue(){
      const t = dayNo(), p = mem.pending || {};
      return Object.keys(p).filter(k => p[k][0] < t && p[k][1] < t).sort((a, b) => p[a][0] - p[b][0]);
    },
    confirmSticker(k){
      if (!mem.pending || !mem.pending[k]) return false;
      delete mem.pending[k];
      save();
      return true;
    },
    failCheck(k){
      const p = mem.pending && mem.pending[k];
      if (!p) return;
      p[1] = dayNo(); p[2]++;
      save();
    },
    isSwift: (g, l) => !!mem.swift[key(g, l)],
    factDue: dueOf,
    weakFacts,
    missedFacts,

    /* ---- recent (windowed) performance ----
       A lifetime average cannot show that a child recovered, and it cannot show
       that a child has just started slipping. Both are what a parent needs. */
    recentAccuracy(g, l){
      const s = mem.recent[key(g, l)];
      if (!s) return null;
      let r = 0;
      for (let i = 0; i < s.length; i++) if (s[i] === '1') r++;
      return s.length ? r / s.length : null;
    },
    /** how many outcomes the recent window actually holds — a percentage over one
        question must never be presented as a judgement about a child */
    recentCount(g, l){ return (mem.recent[key(g, l)] || '').length; },
    gameRecentAccuracy(g, levels){
      let r = 0, n = 0;
      for (let i = 0; i < levels; i++){
        const s = mem.recent[key(g, i)] || '';
        for (let j = 0; j < s.length; j++){ n++; if (s[j] === '1') r++; }
      }
      return n ? r / n : null;
    },
    /** days since this level was last played; large when never played */
    daysSince(g, l){
      const d = mem.last[key(g, l)];
      return d ? Math.max(0, dayNo() - d) : 99;
    },
    addSticker(k){
      if (mem.stickers.indexOf(k) < 0){ mem.stickers.push(k); save(); return true; }
      return false;
    },
    hasSticker: k => mem.stickers.indexOf(k) >= 0,
    setPref(k, v){ mem[k] = v; save(); },
    /** What to call this child. Kept short: it is spoken and it goes in a heading. */
    get name(){ return mem.name || ''; },
    setName(v){ mem.name = String(v || '').trim().slice(0, 12); save(); },
    /** false (and nothing wiped) when no copy of the record could be kept */
    reset(){ if (!keepBefore(true)) return false; record = blank(); mine = true; save(); return true; }
  };
})();
