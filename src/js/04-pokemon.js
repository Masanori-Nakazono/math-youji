/* Fixed Pokémon rewards. The build embeds every selected illustration so a
   saved HTML file has the same stickers without a network or an API call. */
'use strict';
const POKEMON_MANIFEST = /*__POKEMON_MANIFEST__*/ { pokemon: {}, slots: {}, dailyPool: [] };

const PokemonStickers = (() => {
  const LABELS = { 1: 'なかま', 2: 'レア', 3: 'スーパーレア', 4: 'でんせつ', 5: 'とくべつ' };
  function isSecondRound(key, round){
    if (typeof key === 'string' && key.startsWith('lap2:')) return true;
    if (round === 1 || round === 2) return round === 2;
    return typeof Store !== 'undefined' && typeof Store.round === 'function' && Store.round() === 2;
  }
  const baseKey = key => typeof key === 'string' && key.startsWith('lap2:') ? key.slice(5) : key;
  /* The 32 participation Pokémon were all ones the book already had, so after a
     few weeks every day brought back a familiar face. From newDailyFrom on, each
     day's stickers are new Pokémon found nowhere else, dealt in order — the day's
     practice, focus and adventure take the next three — so a round of the pool
     passes before any comes back. Days before that were dealt from the 32 old
     faces, so the book showed the same Pokémon twice — once on its level and
     again as a day's sticker. Those days now continue the same deal backwards
     from newDailyFrom, so a day's sticker is never a Pokémon that has a level. */
  const DAILY_KINDS = { daily: 0, focus: 1, adventure: 2 };
  function newDailyId(base, secondRound){
    const from = POKEMON_MANIFEST.newDailyFrom;
    const pool = secondRound ? POKEMON_MANIFEST.roundTwoNewDailyPool : POKEMON_MANIFEST.newDailyPool;
    const m = /^(daily|focus|adventure):(\d{4})-(\d{2})-(\d{2})$/.exec(String(base));
    if (!from || !pool || !pool.length || !m) return null;
    const day = Date.UTC(+m[2], +m[3] - 1, +m[4]), start = Date.parse(from + 'T00:00:00Z');
    if (!isFinite(day) || !isFinite(start)) return null;
    const n = Math.round((day - start) / 864e5), len = pool.length;
    return pool[(((n * 3 + DAILY_KINDS[m[1]]) % len) + len) % len];
  }
  /** 'event:xmas:2026:0' -> its slot, event and year; null for any other sticker */
  function eventOf(key){
    const m = /^event:([a-z0-9]+):(\d{4}):([0-2])$/.exec(String(baseKey(key))), slots = POKEMON_MANIFEST.eventSlots;
    const slot = m && slots && slots['event:' + m[1] + ':' + m[3]];
    return slot ? { slot, id: m[1], year: Number(m[2]), n: Number(m[3]) } : null;
  }
  function reward(key, round){
    /* あたらしい あそび: one evolution line per game, the same Pokémon in either lap —
       the games keep one record for both laps, so their stickers do too */
    const lab = POKEMON_MANIFEST.labSlots && Object.hasOwn(POKEMON_MANIFEST.labSlots, baseKey(key))
      ? POKEMON_MANIFEST.labSlots[baseKey(key)] : null;
    if (lab) return Object.assign({}, POKEMON_MANIFEST.pokemon[lab.id], { key, rarity: lab.rarity, round: 1 });
    /* しょうがっこうの さんすう: the classmates, one a lesson, the same in any lap */
    const mate = POKEMON_MANIFEST.schoolSlots && Object.hasOwn(POKEMON_MANIFEST.schoolSlots, baseKey(key))
      ? POKEMON_MANIFEST.schoolSlots[baseKey(key)] : null;
    if (mate) return Object.assign({}, POKEMON_MANIFEST.pokemon[mate.id], { key, rarity: mate.rarity, round: 1 });
    /* 期間限定シール: the event's own three, the same in either lap; the year is on the frame */
    const ev = eventOf(key);
    if (ev) return Object.assign({}, POKEMON_MANIFEST.pokemon[ev.slot.id], { key, rarity: ev.slot.rarity, round: 1, event: ev });
    const secondRound = isSecondRound(key, round), base = baseKey(key);
    const slots = secondRound ? POKEMON_MANIFEST.roundTwoSlots : POKEMON_MANIFEST.slots;
    const fixed = Object.hasOwn(slots, base) ? slots[base] : null;
    if (fixed) return Object.assign({}, POKEMON_MANIFEST.pokemon[fixed.id], { key, rarity: fixed.rarity, round: secondRound ? 2 : 1 });
    // Daily practice and short supported adventures are participation rewards;
    // they cannot bypass a chest or the post-clear mastery adventures.
    const fresh = newDailyId(base, secondRound);
    if (fresh != null) return Object.assign({}, POKEMON_MANIFEST.pokemon[fresh], { key, rarity: 1, round: secondRound ? 2 : 1 });
    let h = 0;
    for (const c of String(base)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const pool = secondRound ? POKEMON_MANIFEST.roundTwoDailyPool : POKEMON_MANIFEST.dailyPool;
    const id = pool[h % pool.length];
    return Object.assign({}, POKEMON_MANIFEST.pokemon[id], { key, rarity: 1, round: secondRound ? 2 : 1 });
  }
  function label(r){
    if (r.event) return 'きかん げんてい';
    return r.rarity === 5 ? (r.mythical ? 'まぼろし' : 'とくべつな でんせつ') : LABELS[r.rarity];
  }
  function artwork(key, options){
    const opts = options || {}, r = reward(key, opts.round);
    const secondRound = r.round === 2, chapter = secondRound && baseKey(key).startsWith('r2chapter:');
    const roundLabel = secondRound ? (chapter ? '　２しゅうめの まとめシール' : '　２しゅうめの シール') : '';
    const card = el('span.pokemon-sticker.rarity-' + r.rarity + (opts.silhouette ? '.unearned' : '')
      + (secondRound ? '.pokemon-second-round' : '') + (chapter ? '.pokemon-second-round-chapter' : ''), {
      role: 'img', 'aria-label': (opts.silhouette ? 'まだ もっていない ' : '') + r.name + '　' + label(r) + roundLabel,
      dataset: { pokemon: r.id, rarity: r.rarity, stickerKey: key, round: r.round },
      title: r.name + '　' + label(r) + roundLabel
    });
    if (secondRound) card.append(el('span.pokemon-round-badge', { text: '２しゅうめ', 'aria-hidden': 'true' }));
    card.append(el('img.pokemon-image', { src: r.image, alt: '', width: 256, height: 256, decoding: 'async', draggable: 'false' }));
    if (opts.name !== false) card.append(el('span.pokemon-name', { text: r.name }));
    if (opts.rarity !== false) card.append(el('span.pokemon-rarity', { text: label(r) }));
    if (r.event) frameEvent(card, r.event, opts);
    return card;
  }
  /* The frame of a limited sticker: the event's colours and pattern round the edge, its
     things hanging on two corners, and a ribbon with its name and the year. The third
     of the three has a gold edge. */
  function frameEvent(card, ev, opts){
    const s = EventCalendar.byId[ev.id];
    if (!s) return;
    card.classList.add('event-sticker', 'pat-' + s.pat);
    if (ev.n === 2) card.classList.add('event-gold');
    card.dataset.event = ev.id;
    ['--ev-a', '--ev-b', '--ev-c'].forEach((v, i) => card.style.setProperty(v, s.c[i]));
    const name = (s.ribbon || s.name) + ' ' + ev.year;
    card.setAttribute('aria-label', card.getAttribute('aria-label') + '　' + name);
    card.title += '　' + name;
    const picture = $('.pokemon-image', card), panel = el('span.event-panel');
    picture.replaceWith(panel); panel.append(picture);
    const label = $('.pokemon-name', card);
    if (label) panel.append(label);
    const r = $('.pokemon-rarity', card);
    if (r) r.remove();
    card.append(pic('span.event-orn.o1', s.orn[0], { 'aria-hidden': 'true' }), pic('span.event-orn.o2', s.orn[1], { 'aria-hidden': 'true' }));
    if (opts.name !== false) card.append(el('span.event-ribbon', { 'aria-hidden': 'true' },
      el('span', { text: s.ribbon || s.name }), el('b', { text: String(ev.year) })));
  }
  function keyForName(name){
    const first = Object.keys(POKEMON_MANIFEST.slots).find(k => reward(k, 1).name === name);
    if (first) return first;
    const second = Object.keys(POKEMON_MANIFEST.roundTwoSlots).find(k => reward(k, 2).name === name);
    return second ? 'lap2:' + second : undefined;
  }
  function legend(){
    return el('div.pokemon-legend', { 'aria-label': 'ポケモンシールの あつめかた' },
      el('b', { text: 'ポケモンの なかまを あつめよう' }),
      el('span', { text: 'クリア → なかま・レア　／　きんの シール → スーパーレア' }),
      el('span', { text: 'きんを ぜんぶ あつめる → でんせつ　／　ぜんぶ クリアして ぼうけん → とくべつな でんせつ・まぼろし' }),
      el('span', { text: '２しゅうめ → あたらしい ポケモン156しゅるい。あおい「２しゅうめ」が めじるし。まとめは きんの ふち。' }));
  }
  /** the Pokémon of a sticker on the child's own shelf, under its full key ('lap2:' for the
      second lap's). Which lap is on show has nothing to do with it: read from there, a
      companion from the first lap turned into another Pokémon the day lap 2 began. */
  const owned = key => reward(key, String(key).startsWith('lap2:') ? 2 : 1);
  return { reward, owned, label, artwork, keyForName, isSecondRound, legend, manifest: POKEMON_MANIFEST };
})();

/* ---------- the companion ----------
   The Pokémon a child collects lived in the book and on the island; the eight
   questions — where nearly all the time goes — only ever had かずぴょん. One
   collected Pokémon can be brought along: it stands beside the question, walks the
   road, hops at a right answer, and waits on the home screen. かずぴょん stays and
   still does the talking. It is a picture and nothing more: no record reads it. */
const Buddy = (() => {
  function info(){
    const key = Store.buddy();
    if (!key) return null;
    const r = PokemonStickers.owned(key);
    return r && r.image ? { key, name: r.name, image: r.image } : null;
  }
  /** an <img> of the companion, or null when none is chosen */
  function node(cls){
    const b = info();
    return b ? el('img.' + cls, { src: b.image, alt: '', draggable: 'false', dataset: { name: b.name } }) : null;
  }
  /** restart a one-shot hop on a node that may still be mid-hop */
  function hop(n){
    if (!n) return;
    n.classList.remove('hop');
    void n.offsetWidth;
    n.classList.add('hop');
  }
  /* ---------- なかよし ----------
     The companion stood beside the questions and hopped, and that was all it would
     ever do: the hundredth question together was the same as the first. Now each
     question done together counts — right or wrong, helped or not, because it is
     time spent together and not a mark — and five hearts fill over about a week.
     Each heart is something the Pokémon starts doing (see the .bond-N rules), so
     the child can see what the hearts are. It is kept per Pokémon: a new companion
     starts from the beginning, and an old one keeps what it had. */
  const HEARTS = [8, 24, 48, 80, 120];        // questions together for ♥1 … ♥5
  const BERRY_BOND = 3;                       // a berry is worth a few questions
  function bondOf(key){
    const n = key ? Store.bond(key) : 0;
    let h = 0;
    while (h < HEARTS.length && n >= HEARTS[h]) h++;
    const lo = h ? HEARTS[h - 1] : 0, hi = h < HEARTS.length ? HEARTS[h] : null;
    return { n, hearts: h, max: HEARTS.length, full: hi == null,
             left: hi == null ? 0 : hi - n, part: hi == null ? 1 : (n - lo) / (hi - lo) };
  }
  /** Add to one Pokémon's count. Returns the state after, with `grew` true when a
      heart was filled by this. */
  function addBond(key, n){
    const before = bondOf(key);
    if (!key || !Store.addBond(key, n)) return Object.assign(before, { grew: false });
    const after = bondOf(key);
    after.grew = after.hearts > before.hearts;
    return after;
  }
  /** five hearts for one Pokémon; the one being filled shows how far it has got */
  function meter(key, cls){
    const row = el('span.bondmeter' + (cls ? '.' + cls : ''), { role: 'img' });
    paintMeter(row, key);
    return row;
  }
  function paintMeter(row, key){
    if (!row) return;
    const b = bondOf(key);
    clear(row);
    row.dataset.hearts = String(b.hearts);
    row.classList.toggle('full', b.full);
    row.setAttribute('aria-label', 'なかよし ハート ' + b.hearts + 'こ'
      + (b.full ? '。だいの なかよし' : '。つぎの ハートまで あと ' + b.left + 'もん'));
    for (let i = 0; i < b.max; i++){
      const part = i < b.hearts ? 1 : i === b.hearts ? b.part : 0;
      row.append(el('span.bh' + (part >= 1 ? '.on' : part > 0 ? '.part' : ''),
        { style: { '--fill': Math.round(part * 100) + '%' }, 'aria-hidden': 'true' }, '♥'));
    }
  }
  /** a small heart leaves the Pokémon and floats up: the count went up by one */
  function floatHeart(from){
    if (!from || !from.getBoundingClientRect) return;
    const r = from.getBoundingClientRect();
    if (!r.width) return;
    const h = el('span.bond-float', { 'aria-hidden': 'true',
      style: { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height * .2) + 'px' } }, '♥');
    document.body.append(h);
    setTimeout(() => h.remove(), 1100);
  }
  /** what a heart is worth saying, by the number just reached */
  function grewLine(name, hearts){
    /* spoken as the name and then the news: each half has a recording, where one
       sentence per Pokémon would need six hundred more */
    return hearts >= HEARTS.length
      ? [name + 'と だいの なかよしに なったよ！', name + '！大の仲良しに、なったよ！']
      : [name + 'と もっと なかよく なったよ！', name + '！もっと、仲良くなったよ！'];
  }
  return { info, node, hop, bond: bondOf, addBond, meter, paintMeter, floatHeart, grewLine,
           HEARTS, BERRY_BOND };
})();
