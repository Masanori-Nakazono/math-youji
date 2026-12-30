/* ===========================================================
   04 — screens, feedback effects, drag helper
   =========================================================== */
'use strict';

const UI = (() => {
  const screens = {};
  let stage = null, fx = null, current = null, shownAt = -Infinity;
  /* A five-year-old double-taps「つぎの レベルへ」. The second tap used to land on
     the new screen's first question before it had even been read — a wrong answer
     on the record and no ★★★ for that run. So a finger tap that comes this soon
     after a screen appeared, on the spot where the tap that opened it landed, is
     the second half of that double tap and is let go. A tap anywhere else, a
     keyboard or switch press (detail 0), or a screen that opened by itself, is
     never touched. */
  const SETTLE_MS = 400, SAME_SPOT_PX = 48;
  let opener = null;
  const settling = e => e.detail > 0 && !!opener && performance.now() - shownAt < SETTLE_MS
    && Math.hypot(e.clientX - opener.x, e.clientY - opener.y) < SAME_SPOT_PX;
  /* The same double tap, on a screen that stays open and draws its next button in
     place of the one just pressed:「できた！」→「つぎへ」,「つぎの もんだい」→「たしかめる」,
     「とじる」over the sticker under it,「すてる」→ its second press. The first tap
     took the button it landed on off the page; a second finger tap this soon, on
     the same spot, is the other half of that tap and is let go. A tap on a button
     that is still there (counting the same thing again, a switch) is never touched,
     and neither is a keyboard or switch press (detail 0).

     A button whose whole job is to be pressed again and again (＋ one more, a berry
     on this plate) says so with data-repeat, and pressing the same one again counts
     however soon it comes: dropped, five quick presses put out three animals, and
     one press was no longer one thing. Any other button under the finger by then
     (another plate, 「つぎへ」) is still let go. */
  let lastTap = null;
  const repeatOf = t => { const b = t && t.closest && t.closest('[data-repeat]'); return b ? b.dataset.repeat : null; };
  const pressed = t => (t && t.closest && t.closest('button, a, input, label, select, [role="button"], [tabindex]')) || t;
  const redrawn = e => e.detail > 0 && !!lastTap && performance.now() - lastTap.t < SETTLE_MS
    && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < SAME_SPOT_PX
    && !!lastTap.node && !lastTap.node.isConnected
    && !(lastTap.repeat && lastTap.repeat === repeatOf(e.target));

  /* The same double tap once more, on a button that stays where it is and has just said
     「ちがう」: the second half is the same answer, not another mistake. A game asks
     UI.echo() before it counts one. True only while that very tap is being handled, so
     neither a key, a switch nor a test's click() is ever an echo. A card wanted twice
     (3＋3) asks for a shorter time, so that two taps meant as two are not lost. */
  let echoOf = null, echoGap = 0;
  const echo = ms => !!echoOf && window.event === echoOf && echoGap < (ms || SETTLE_MS);

  function init(){
    stage = $('#stage');
    fx    = $('#fx');
    stage.addEventListener('click', e => {
      if (settling(e)){ e.stopPropagation(); e.preventDefault(); }
    }, true);
    document.addEventListener('click', e => {
      if (redrawn(e)){ e.stopPropagation(); e.preventDefault(); return; }
      const on = pressed(e.target);
      echoGap = lastTap ? performance.now() - lastTap.t : Infinity;
      echoOf = e.isTrusted && e.detail > 0 && lastTap && lastTap.node === on && performance.now() - lastTap.t < SETTLE_MS
        && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < SAME_SPOT_PX ? e : null;
      if (e.detail > 0) lastTap = { t: performance.now(), x: e.clientX, y: e.clientY, node: on, repeat: repeatOf(e.target) };
    }, true);
  }
  /** ← in the middle of a run of questions, as the lessons and すごろく have it: the
      first press asks, out loud, and turns the button into 🏠; a second press of its
      own within a moment goes. `show(on)` puts the question on the screen too.
      press(e, mid) answers whether to go now; outside the middle it always does. */
  function backAsk(btn, show){
    let armed = false, at = -Infinity, timer = 0;
    const reset = () => {
      clearTimeout(timer);
      if (!armed) return;
      armed = false;
      btn.textContent = '←'; btn.setAttribute('aria-label', 'もどる'); btn.classList.remove('armed');
      if (show) show(false);
    };
    return {
      reset,
      press(e, mid){
        if (!mid){ reset(); return true; }
        if (!armed){
          armed = true; at = performance.now();
          btn.textContent = '🏠'; btn.setAttribute('aria-label', 'もういちど おすと おわる'); btn.classList.add('armed');
          if (show) show(true);
          Sound.say('終わりにする？もう一度押してね。', { delay: 60 });
          clearTimeout(timer); timer = setTimeout(reset, 2600);
          return false;
        }
        if (tooSoon(e, at)) return false;
        reset();
        return true;
      }
    };
  }
  /** the second press of a「もう一度 押してね」button: a finger tap that comes this soon
      after the first is the same double tap, not the asked-for second press */
  function tooSoon(e, since){
    return !!e && e.detail > 0 && performance.now() - since < SETTLE_MS;
  }
  function register(name, node){
    node.classList.add('screen');
    node.hidden = true;
    screens[name] = node;
    stage.append(node);
    return node;
  }
  function show(name, opts){
    const o = opts || {};
    Sound.hush();
    // the coaching hand belongs to the question it was pointing at, never to the next screen
    if (typeof Coach !== 'undefined') Coach.hide();
    for (const k in screens) screens[k].hidden = true;
    const n = screens[name];
    if (!n) return null;
    Rounds.decorate(name, n);
    n.hidden = false;
    shownAt = performance.now();
    /* the finger that opened this screen, if a finger did: the click being handled
       right now (window.event is only set while an event is being dispatched) */
    const ev = window.event;
    opener = ev && ev.type === 'click' && ev.detail > 0 ? { x: ev.clientX, y: ev.clientY } : null;
    // a new screen: the double tap that opened it (if any) is `opener`'s to catch
    lastTap = null;
    n.classList.remove('enter');
    void n.offsetWidth;
    n.classList.add('enter');
    current = name;
    n.scrollTop = 0;
    // every part of a screen that scrolls: read to the end once, it opened there the next time
    if (!o.keepScroll) $$('.home-content, .worlds, .sheet, .levels, .book, #result .inner, .ss-list, .transfer-body, .sg-setup, .sg-end', n)
      .forEach(sc => { sc.scrollTop = 0; });
    /* A visual transition is otherwise silent to screen readers and leaves
       keyboard/switch focus on a control that just became hidden. */
    if (o.focus !== false){
      const heading = $('h1, h2, [role="heading"]', n);
      if (heading){
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        requestAnimationFrame(() => {
          if (current === name && !n.hidden) heading.focus({ preventScroll: true });
        });
      }
    }
    return n;
  }
  const currentName = () => current;

  /* ---------- feedback ---------- */
  const CRAYONS = ['--c-red','--c-orange','--c-yellow','--c-green','--c-blue','--c-purple','--c-pink'];
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function confetti(count, originX, originY){
    if (reduced()) return;
    const n = count || 26;
    const w = innerWidth, h = innerHeight;
    const ox = originX == null ? w / 2 : originX;
    const oy = originY == null ? h * 0.45 : originY;
    for (let i = 0; i < n; i++){
      const p = el('div.confetti');
      p.style.background = `var(${CRAYONS[i % CRAYONS.length]})`;
      p.style.left = ox + 'px';
      p.style.top  = oy + 'px';
      fx.append(p);
      const a  = (-Math.PI / 2) + (Math.random() - .5) * 2.1;
      const v  = 260 + Math.random() * 420;
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v;
      const dur = 900 + Math.random() * 700;
      p.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx * .6}px, ${dy * .6 + 90}px) rotate(${180 + Math.random()*360}deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${dx}px, ${dy + h * .75}px) rotate(${540 + Math.random()*360}deg)`, opacity: 0 }
      ], { duration: dur, easing: 'cubic-bezier(.2,.6,.4,1)' }).finished.then(() => p.remove()).catch(() => p.remove());
    }
  }

  function bigMark(txt, color){
    const n = el('div.bigmark', { text: txt, style: { color: color || 'var(--good)' } });
    document.body.append(n);
    setTimeout(() => n.remove(), 760);
  }

  /** under the ◯: how many in a row that was. It comes and goes with the mark, so
      there is never a number left on the screen to lose. */
  function streakMark(n){
    const m = el('div.streakmark' + (n >= 5 ? '.hot' : ''), { 'aria-hidden': 'true' },
      el('span.sm-star', { text: n >= 5 ? '🌟' : '⭐' }), el('b', { text: String(n) }), el('span', { text: 'れんぞく！' }));
    document.body.append(m);
    setTimeout(() => m.remove(), 1150);
  }

  function stars(count, big){
    const wrap = el(big ? 'div.bigstars' : 'div.st');
    for (let i = 0; i < 3; i++){
      const s = starSVG(i < count);
      s.classList.add('s');
      if (i < count) s.classList.add('on');
      s.style.animationDelay = (i * 0.22) + 's';
      wrap.append(s);
    }
    return wrap;
  }

  /* ---------- fit the question to the space it was given ----------
     The whole layout is expressed in --u, and --u came from the viewport's short
     side, capped at 17px. So a question was always the same small island in the
     middle of the iPad no matter how much room there was: the ten-frame in
     「10の おともだち」 covered 3.5% of a 1024x768 screen and 4.5% of a 12.9-inch
     one — a bigger iPad only bought more margin, and the tracing box, the thing a
     finger most needs to be large, sat at 345px on a 1024px-wide screen.

     The playfield's box does not depend on its own contents (its siblings are
     flex:0 0 auto and it has min-height:0), so we can grow --u inside it and
     stop at the largest value where nothing sticks out. */
  /* Grow to fill the room, but also shrink a little when a question is naturally
     too wide (a row of eight animals on a portrait iPad): a row the child has to
     count is worthless once it scrolls out of sight. */
  /* 2.4 was leaving room on the table. かぞえよう L1 on a portrait iPad puts five
     objects on one line: the row is capped by how wide the field is, the field is
     751px tall, and the objects used 159px of it — 79% of the box empty while the
     things a finger has to land on stayed at the cap. The search only ever grows to
     where something would stick out, so a higher ceiling costs nothing on the
     questions that were already filling their box. */
  const FIT_MAX = 2.9, FIT_MIN = 0.72;

  function fitsInside(field, kids){
    const b = field.getBoundingClientRect();
    const slack = 2;
    for (let i = 0; i < kids.length; i++){
      const n = kids[i];
      const r = n.getBoundingClientRect();
      if (!r.width && !r.height) continue;              // hidden / zero-sized
      if (r.left < b.left - slack || r.right > b.right + slack
       || r.top  < b.top  - slack || r.bottom > b.bottom + slack) return false;
      /* Staying inside the playfield is not enough: なんばんめ's row of animals
         scrolls inside its own container, so it can sit within the field and still
         hide half the animals the child is being asked to count. Only real scroll
         containers count — plenty of boxes report harmless overflow from borders,
         shadows and emoji glyphs. */
      if (n.scrollWidth > n.clientWidth + 4 || n.scrollHeight > n.clientHeight + 4){
        const ov = getComputedStyle(n);
        if (ov.overflowX === 'auto' || ov.overflowX === 'scroll'
         || ov.overflowY === 'auto' || ov.overflowY === 'scroll') return false;
      }
    }
    return true;
  }

  function fitPlayfield(field){
    if (!field || !field.isConnected) return;
    field.style.removeProperty('--u');
    const box = field.getBoundingClientRect();
    if (box.width < 60 || box.height < 60) return;      // off-screen or mid-transition
    const base = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 12;
    // the search only changes sizes, never the tree, so collect the nodes once
    const kids = [...field.querySelectorAll('*')].filter(n => !n.parentElement.closest('.scene'));
    /* a row in the middle of its「pop」 or shake is measured as it stands at rest */
    const moving = field.getAnimations ? field.getAnimations({ subtree: true }).filter(x => x.playState === 'running')
      .map(x => [x, x.currentTime, x.effect.getComputedTiming().endTime]) : [];
    moving.forEach(m => { m[0].currentTime = isFinite(m[2]) ? Math.max(0, m[2] - .01) : 0; });
    const at = m => {
      field.style.setProperty('--u', (base * m).toFixed(2) + 'px');
      return fitsInside(field, kids);
    };
    let lo = FIT_MIN, hi = FIT_MAX;
    for (let i = 0; i < 7; i++){                        // ~1.5% precision over a wider range
      const m = (lo + hi) / 2;
      if (at(m)) lo = m; else hi = m;
    }
    at(lo);
    moving.forEach(m => { m[0].currentTime = m[1]; });
  }

  /** Re-fit whenever the question's contents change — story scenes, hints and
      multi-blank questions all add nodes after the first draw. */
  function watchFit(field){
    let queued = false;
    const run = () => { queued = false; fitPlayfield(field); };
    const ping = () => {
      if (queued) return;
      queued = true;
      (window.requestAnimationFrame || setTimeout)(run, 0);
    };
    if (window.MutationObserver){
      new MutationObserver(ping).observe(field, { childList: true, subtree: true, characterData: true });
    }
    /* The room changes size too, not only its contents: answer buttons that arrive
       after the question (かぞえよう asks only once everything is counted) take
       height from the field, and a board still sized for the taller room spilled
       up over the question and the hint. Fitting only resizes what is inside, so
       the field's own box settles and this does not loop. */
    if (window.ResizeObserver){
      let w = 0, h = 0;
      new ResizeObserver(entries => {
        const r = entries[entries.length - 1].contentRect;
        if (Math.abs(r.width - w) < 1 && Math.abs(r.height - h) < 1) return;
        w = r.width; h = r.height;
        ping();
      }).observe(field);
    }
    window.addEventListener('resize', ping);
    return ping;
  }

  /* ---------- drag & drop (pointer based, with tap fallback) ---------- */
  function makeDragDrop(opts){
    // opts: { items(), targets(), onDrop(item, target), tapSelect: bool }
    let selected = null, dragging = null, ghost = null, sx = 0, sy = 0, moved = false, overEl = null;
    let activeId = null, skipPointerClick = false;
    const unavailable = it => !it || it.disabled || it.classList.contains('gone') || it.classList.contains('used');
    // a five-year-old's "tap" slides a few millimetres; 8px turned taps into drags
    const THRESH = 18;

    function clearSel(){
      if (selected){ selected.classList.remove('sel'); selected.setAttribute('aria-pressed', 'false'); }
      selected = null;
    }
    function setOver(t){
      if (overEl === t) return;
      if (overEl) overEl.classList.remove('over');
      overEl = t;
      if (overEl) overEl.classList.add('over');
    }
    function targetAt(x, y){
      const e = document.elementFromPoint(x, y);
      return e ? e.closest('[data-drop]') : null;
    }
    function endDrag(x, y){
      if (ghost){ ghost.remove(); ghost = null; }
      if (dragging) dragging.classList.remove('dragging');
      const t = (x != null) ? targetAt(x, y) : null;
      setOver(null);
      const it = dragging; dragging = null;
      if (it && moved){
        // where the finger let go, so a target can be generous about a near miss
        if (t) drop(it, t, { x, y });
        return !!t;
      }
      return false;
    }

    function onDown(e){
      const it = e.currentTarget;
      skipPointerClick = false;
      if (unavailable(it) || (e.button != null && e.button > 0)) return;
      if (dragging) return;                 // a second finger must not hijack the first
      activeId = e.pointerId;
      dragging = it; moved = false;
      sx = e.clientX; sy = e.clientY;
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }
    function onMove(e){
      if (!dragging || e.pointerId !== activeId) return;
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < THRESH) return;
      e.preventDefault();
      if (!moved){
        moved = true;
        clearSel();
        dragging.classList.add('dragging');
        // a game may hand back its own node — the shape puzzle draws the piece at
        // the size of the hole it is heading for, so the child can see it fit
        const custom = opts.ghost ? opts.ghost(dragging) : null;
        ghost = custom || dragging.cloneNode(true);
        ghost.id = 'ghost';
        ghost.classList.remove('dragging', 'sel');
        if (!custom){
          const r = dragging.getBoundingClientRect();
          ghost.style.width = r.width + 'px';
          ghost.style.height = r.height + 'px';
        }
        document.body.append(ghost);
      }
      ghost.style.left = e.clientX + 'px';
      ghost.style.top  = e.clientY + 'px';
      setOver(targetAt(e.clientX, e.clientY));
    }
    function onUp(e){
      if (e.pointerId !== activeId) return;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      activeId = null;
      const it = dragging;
      const wasDrag = moved;
      const cancelled = e.type === 'pointercancel';
      const dropped = endDrag(wasDrag && !cancelled ? e.clientX : null, wasDrag && !cancelled ? e.clientY : null);
      // A native button supplies click for taps, Enter, Space and switch control.
      // Only drags are settled here; their following pointer click must not act twice.
      skipPointerClick = wasDrag && !cancelled;
      if (it && wasDrag && !dropped && !cancelled && !unavailable(it)) select(it);
    }
    function skipClick(e){
      if (!skipPointerClick || e.detail === 0) return false;
      skipPointerClick = false; e.preventDefault(); e.stopPropagation();
      return true;
    }
    function drop(it, target, pt){
      if (unavailable(it) || target.disabled) return;
      opts.onDrop(it, target, pt);
      if (unavailable(it)){
        it.disabled = true;
        it.setAttribute('aria-pressed', 'false');
        if (selected === it) clearSel();
      }
    }
    function bindItem(it){
      it.setAttribute('aria-pressed', 'false');
      it.addEventListener('pointerdown', onDown);
      it.addEventListener('click', e => {
        if (skipClick(e) || unavailable(it)) return;
        e.stopPropagation();
        if (selected === it) clearSel(); else select(it);
        Sound.sfx.tap();
      });
    }
    function bindTarget(t){
      t.setAttribute('data-drop', '');
      t.addEventListener('pointerdown', () => { skipPointerClick = false; });
      t.addEventListener('click', e => {
        if (skipClick(e) || !selected || t.disabled) return;
        // A hole inside the picture wins, so one activation is never counted twice.
        e.stopPropagation();
        drop(selected, t, { x: e.clientX, y: e.clientY });
      });
    }
    function select(it){
      if (unavailable(it)) return;
      clearSel(); selected = it; it.classList.add('sel'); it.setAttribute('aria-pressed', 'true');
    }
    return { bindItem, bindTarget, clearSel, select, get selected(){ return selected; } };
  }

  return { init, tooSoon, echo, backAsk, register, show, currentName, confetti, bigMark, streakMark, stars, makeDragDrop, screens,
           fitPlayfield, watchFit };
})();

/** 🔊 in a title bar. A five-year-old does not read the screen's words yet; this
    says what the screen is for, out loud, whenever they want it again. */
function speakBtn(text){
  return el('button.btn.btn-round.speakbtn', { type: 'button', 'aria-label': 'よみあげる', title: 'よみあげる',
    onclick(){ Sound.sfx.tap(); Sound.say(typeof text === 'function' ? text() : text, { delay: 60 }); } }, '🔊');
}

/** the 💡 strip under a question: this line on it, or put away when there is none */
function paintHint(strip, text){
  clear(strip);
  strip.hidden = !text;
  if (text) strip.append(el('span.fbline', null, el('span.mk', { text: '💡', 'aria-hidden': 'true' }), el('span.fbtx', { text })));
}
