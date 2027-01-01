/* ===========================================================
   89 — しょうがっこうの さんすう: おはなの みずやり
   =========================================================== */
'use strict';

/* A classmate in its seat was the end of its lesson: nothing ever asked it again, and what is
   not asked again is forgotten. Each seated classmate has a flower on its desk. Days later it
   wants water, and one question of its lesson waters it; answered alone, it grows, and the wait
   until the next time is longer. Recalling a thing after a gap keeps it far longer than asking
   it again at once (Cepeda et al. 2006).

   Three questions a day at most, from different places of the school where there are any, so
   which way to work has to be seen again each time (mixed practice: Rohrer 2012). A flower never
   withers and never goes back: a miss only brings it round again sooner. Leaving it for a month
   costs nothing: it is still three a day.

   Here is only the reckoning, on a lesson's record: `w` = [day last watered, step, most steps].
   The screen is in 89-school.js, the words for the grown-up in 91-parent-school.js. */
const SchoolWater = (() => {
  const WAIT = [2, 5, 12, 25, 40], MOST = 3;
  const FLOWERS = [{ e: '🌱', n: 'め' }, { e: '🌿', n: 'はっぱ' }, { e: '🌷', n: 'チューリップ' }, { e: '🌻', n: 'ひまわり' }];
  const w = r => r && r.w || [0, 0, 0];
  const step = r => w(r)[1];
  const flower = r => FLOWERS[Math.min(FLOWERS.length - 1, w(r)[2])];
  /** the day it was last met, in the lesson itself or here */
  const last = r => Math.max(r.out, r.d, w(r)[0]);
  /** days still to wait; 0 or less = it wants water */
  const left = (r, today) => last(r) + WAIT[step(r)] - today;
  /** how far past its time, against how long its wait was: 1 = just due */
  const thirst = (r, today) => (today - last(r)) / WAIT[step(r)];
  /** who is asked today: lesson ids, those furthest past their time, from different units if it can be */
  function pick(recs, unitOf, today){
    const due = Object.keys(recs).map(Number).filter(i => recs[i].out && left(recs[i], today) <= 0)
      .sort((a, b) => thirst(recs[b], today) - thirst(recs[a], today) || a - b);
    const out = [];
    while (out.length < MOST && due.length){
      const k = due.findIndex(i => !out.some(j => unitOf(j) === unitOf(i)));
      out.push(due.splice(Math.max(0, k), 1)[0]);
    }
    return out;
  }
  /** one question answered: 'independent', 'revised' or 'supported'. true when the flower grew */
  function give(r, how, today){
    const [, s, best] = w(r), was = flower(r);
    const next = how === 'independent' ? Math.min(WAIT.length - 1, s + 1) : how === 'revised' ? Math.max(0, s - 1) : 0;
    r.w = [today, next, Math.max(best, next)];
    return flower(r) !== was;
  }
  return { WAIT, MOST, FLOWERS, step, flower, left, pick, give };
})();
