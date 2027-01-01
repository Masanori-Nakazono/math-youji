/* ===========================================================
   99 — bootstrap
   =========================================================== */
'use strict';

(function main(){
  /* viewport: the Artifact host injects its own meta; make it iPad-app-like */
  (function fixViewport(){
    let m = document.querySelector('meta[name="viewport"]');
    if (!m){ m = document.createElement('meta'); m.name = 'viewport'; document.head.appendChild(m); }
    m.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
  })();

  /* scale unit from the real stage size so the layout is identical on any iPad */
  function resize(){
    const w = window.innerWidth, h = window.innerHeight;
    // the base unit sizes the chrome (topbar, prompt, answer buttons); the question
    // itself is grown to fill its own box afterwards by UI.fitPlayfield
    const u = clamp(Math.min(w * 0.0145, h * 0.0165), 7, 21).toFixed(2) + 'px';
    if (document.documentElement.style.getPropertyValue('--u') !== u){
      document.documentElement.style.setProperty('--u', u);
    }
  }
  window.addEventListener('resize', resize);
  /* The heading a new screen moves the focus to shows its ring to somebody using keys only.
     `:focus-visible` alone also draws it before the first touch, round the title. */
  document.addEventListener('keydown', () => document.documentElement.classList.add('keys'), true);
  document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  resize();

  UI.init();
  Sound.sfxOn   = Store.data.sfx   !== false;
  Sound.voiceOn = Store.data.voice !== false;
  if (Store.data.voiceId) Sound.voiceId = Store.data.voiceId;

  Title.build();
  Orientation.build();
  Home.build();
  Levels.build();
  Session.build();
  Result.build();
  Book.build();

  UI.show('title', { replace: true });

  /* An iPad on the home screen sleeps and wakes rather than starting afresh, so the
     home screen drawn last night was still up in the morning:「きょうの れんしゅう
     おわり！」,「あと 0かい」and no ball to open, on a day that had not begun. A new day
     on waking draws it again. What counts is the day the screen was drawn, not the day
     it was put down: left on past midnight and closed then, it was yesterday's all morning. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden){ Sound.hush(); return; }
    resize();
    if (UI.currentName() === 'home'){ if (Home.drawnDay !== Store.dayNumber()) Home.render(); }
    else { Seasons.newDay(); Sugoroku.newDay(); School.newDay(); }
  });

  /* Offline. The app is one self-contained file, so caching it is a few lines —
     and without them the route the README recommends (ホーム画面に追加 from GitHub
     Pages) cannot open with no network, which is exactly when an iPad gets handed
     to a child in a car. Only the hosted build ships a manifest, so use that as
     the signal: the AirDropped file:// copy and the Artifact build skip this. */
  if ('serviceWorker' in navigator
      && /^https?:$/.test(location.protocol)
      && document.querySelector('link[rel="manifest"]')){
    // not deferred to 'load': that waits on the Google Fonts stylesheet, which is
    // exactly the request that stalls on the flaky connection we want to survive
    navigator.serviceWorker.register('sw.js').then(reg => {
      /* A deploy reached the worker only when the app was launched afresh, and an
         iPad on the home screen mostly sleeps and wakes instead, for days. So on
         waking, ask for a newer worker; when one has taken over, the page reloads
         at a quiet moment — on the title or home screen, never in the middle of a
         lesson or a game. Being hidden is not a quiet moment of its own: an iPad
         put down for a minute in the middle of a lesson came back to the title,
         the lesson gone (and a game of すごろく used up). The records are saved as
         they happen. */
      let hadController = !!navigator.serviceWorker.controller;
      let fresh = false;
      const quiet = () => ['title', 'home'].includes(UI.currentName());
      const reloadIfQuiet = () => { if (fresh && quiet()) location.reload(); };
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // the first install is not an update; whatever comes after it, in this same run, is
        if (!hadController){ hadController = true; return; }
        fresh = true; reloadIfQuiet();
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        reloadIfQuiet();
        if (reg && reg.update) reg.update().catch(() => {});
      });
    }).catch(() => {});
  }
})();

/* Expose the internals for debugging / automated checks. */
window.KazuApp = {
  Games, WORLDS, Store, Sound, UI, Session, Home, Levels, Result, Book, Parent, Orientation,
  Diagnostic, Missions, StickerMissions, Adventures, FirstSteps, ProgressAlbum, IslandJobs,
  StickerWorld, Sugoroku, Teacher, Move, Labs, LabHakaru, LabIroita, LabWakeru, LabHako, LabMichi, LabTonneru, Growth, Explain, Seasons, EventCalendar, FestivalArt, Treasures, TransferAdventure, TextbookReview, Rounds, School, SchoolUnits, SchoolKit, SchoolSums, SchoolMeasure, SchoolTens, SchoolTime, SchoolThree, SchoolWater, SchoolPour, Progress, Coach, Writing, stageOpen, levelOpen,
  classifyMiss, missChild,
  el, svg, clear, $, $$,
  STICKER_POOL, stickerFor, PokemonStickers, Buddy,
  numKana, koKana, tsuKana, thingCountText, thingCountTag, thingCountKana,
  banmeKana, jiKana, distractors
};
