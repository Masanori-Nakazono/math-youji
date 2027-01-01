/* ===========================================================
   08 — the child's own answer, as a picture
   ===========================================================
   The first mistake used to be met with words alone, and on「しきだけで」with words over
   a bare sum: nothing on the screen said how the answer was wrong. Here the answer the
   child gave is drawn on the board — a ring for each one they said there were, a dot for
   each they put with the four. Then it can be seen that a ring is left over, or that one
   of the fish has none, and put right by looking. What the answer is is never written.

   It stands between the first mistake and the next thing that happens: another answer,
   the hint (whose tools use the same board), 👀, or the right answer.
   =========================================================== */
'use strict';

const Mine = (() => {
  let undo = [];

  /** take it all off the board again */
  function clear(){
    const u = undo.reverse();
    undo = [];
    u.forEach(f => { try{ f(); }catch(e){ console.error('own answer left behind', e); } });
  }
  function add(parent, node){ parent.append(node); undo.push(() => node.remove()); return node; }
  const ring = cls => el('i.minemark' + (cls || ''), { 'aria-hidden': 'true' });

  /** the child's number where theirs goes in the sentence, in pencil */
  function write(box, v){
    if (!box || box.classList.contains('filled')) return;
    const was = box.textContent;
    box.textContent = String(v);
    box.classList.add('mine');
    undo.push(() => {
      box.classList.remove('mine');
      if (!box.classList.contains('filled')) box.textContent = was;
    });
  }

  /** the line under the board: what they said, and what had nowhere to go */
  function line(api, text, over, dot){
    const l = el('div.mineline', { role: 'img', 'aria-label': text + (over > 0 ? '。' + over + 'こ あまり' : '') },
      el('span.minesaid', { text: '✏️ ' + text }));
    if (over > 0){
      const rest = el('span.mineover');
      for (let i = 0; i < over; i++) rest.append(dot ? el('i.dot.mine') : ring('.over'));
      l.append(el('span.minerest', null, rest, el('span.minesaid', { text: 'あまり' })));
    }
    /* On the narrowest screen a long question leaves the board a hand's height: then the
       rings and the words say it, rather than a line cut off at the foot. */
    if (window.innerWidth <= 360) api.later(() => {
      if (l.isConnected && l.getBoundingClientRect().bottom > api.field.getBoundingClientRect().bottom + 2) l.remove();
    }, 90);
    return add(api.field, l);
  }

  /** A ring on as many of the things as the child said there are. `from`: how many are
      already counted (the full ten). */
  function cover(api, given, o){
    const nodes = o.nodes(), n = Math.max(0, given - (o.from || 0));
    nodes.slice(0, n).forEach(x => {
      if (getComputedStyle(x).position === 'static'){
        const had = x.style.position;
        x.style.position = 'relative';
        undo.push(() => { x.style.position = had; });
      }
      add(x, ring());
    });
    write(o.box, given);
    line(api, 'きみの こたえ ' + given, n - nodes.length);
    Coach.pulse(nodes.slice(n));           // the ones the answer did not reach
    return true;
  }

  /** As many dots as the child said, put in after the ones that are there */
  function fill(api, given, o){
    const cells = o.cells().filter(c => !c.firstChild);
    cells.slice(0, given).forEach(c => add(c, el('div.dot.mine')));
    write(o.box, o.total == null ? given : o.total);
    const sum = o.total == null ? o.known + given : o.total;
    line(api, o.known + 'と ' + given + 'で ' + sum, given - cells.length, true);
    return true;
  }

  /** the ones their answer would have taken away, crossed out */
  function take(api, dots, text, box, given){
    dots.forEach(d => { d.classList.add('minegone'); undo.push(() => d.classList.remove('minegone')); });
    write(box, given);
    line(api, text, 0);
    return true;
  }

  /** the numbers chosen, together in a ten: what is empty is missing, what is outside is too many */
  function total(api, nums){
    clear();
    const dots = [];
    nums.forEach((v, i) => { for (let k = 0; k < v; k++) dots.push(i); });
    const ten = el('div.tenframe', { style: { '--cols': 5 } });
    for (let i = 0; i < 10; i++){
      ten.append(el('div.cell' + (i < dots.length ? '' : '.hole'), null, i < dots.length ? el('div.dot.three.c' + dots[i]) : null));
    }
    const over = el('div.three-over');
    dots.slice(10).forEach(i => over.append(el('div.dot.three.c' + i)));
    add(api.field, el('div.frameset.minetotal', null, ten, dots.length > 10 ? over : null));
    line(api, nums.join('と ') + 'で ' + dots.length, 0);
  }

  /** the time they read, on a clock of its own beside the one they read it from */
  function clock(given, real){
    const t = String(given).split(':').map(Number);
    const pair = el('div.mineclocks');
    real.replaceWith(pair);
    pair.append(real, el('div.mineclock', { role: 'img', 'aria-label': 'きみの こたえの とけい' },
      clockSVG(t[0], t[1]), el('span.minesaid', { text: '✏️ ' + t[0] + 'じ' + (t[1] === 30 ? 'はん' : '') })));
    undo.push(() => pair.replaceWith(real));
  }

  return { clear, cover, fill, take, total, clock, write, get on(){ return undo.length > 0; } };
})();
