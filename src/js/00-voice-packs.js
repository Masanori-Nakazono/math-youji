/* Natural Japanese voices, generated ahead of time with VOICEVOX Nemo.
   Only static audio leaves the server; no child's text or record is uploaded.
   build.sh replaces the manifest marker from src/voices/manifest.json. */
'use strict';

const VoicePacks = (() => {
  const manifest = /*__VOICE_PACK_MANIFEST__*/ { voices: [] };
  const CACHE = 'kazu-natural-voices-v1';
  const states = new Map(), pending = new Map(), buffers = new Map();
  const decoded = new Map();
  /* The most bytes of recordings held in memory: an iPad closes a page that holds too much. */
  const MEMORY = 200e6;
  const supported = () => /^https?:$/.test(location.protocol)
    && !!(window.AudioContext || window.webkitAudioContext);
  const key = text => String(text).replace(/\s+/g, '').replace(/[。！？!?]+$/g, '');
  const sentences = text => String(text).match(/[^。！？!?]+[。！？!?]*/g) || [];
  const get = id => manifest.voices.find(v => v.id === id) || null;
  const notify = () => window.dispatchEvent(new Event('kazu-voices-changed'));
  function state(id, value){ states.set(id, value); notify(); }
  function status(id){
    if (!supported()) return { state: 'fallback', text: '自然な声は公開サイトで使えます。この開き方では端末の声で読み上げます。' };
    return states.get(id) || { state: 'idle', text: '初めて使う声は音声データを読み込みます。' };
  }

  async function valid(data, part){
    if (data.byteLength !== part.bytes) return false;
    if (window.crypto && crypto.subtle && part.sha256){
      const digest = await crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
      if (hex !== part.sha256) return false;
    }
    return true;
  }

  async function fromCache(cache, url, part){
    if (!cache) return null;
    try{
      const hit = await cache.match(url);
      if (!hit) return null;
      const data = await hit.arrayBuffer();
      if (await valid(data, part)) return data;
      await cache.delete(url);
    }catch(e){}
    return null;
  }

  /* One file of a voice. `alive` is called whenever bytes arrive, with how many of this
     file are here; the caller aborts `signal` when they stop coming. */
  async function download(url, part, signal, alive){
    const response = await fetch(url, { signal, cache: 'no-cache' });
    if (!response.ok) throw new Error('voice download failed');
    let data;
    if (response.body && response.body.getReader){
      const reader = response.body.getReader(), bytes = new Uint8Array(part.bytes);
      let count = 0;
      try{
        for (;;){
          const { done, value } = await reader.read();
          if (done) break;
          if (count + value.byteLength > part.bytes) throw new Error('oversized voice pack');
          bytes.set(value, count); count += value.byteLength;
          alive(count);
        }
        if (count !== part.bytes) throw new Error('incomplete voice pack');
        data = bytes.buffer;
      } finally { reader.cancel().catch(() => {}); }
    } else data = await response.arrayBuffer();
    if (!await valid(data, part)) throw new Error('incomplete voice pack');
    return data;
  }

  /* The files of a voice, each with its bytes or — when they do not all fit in memory —
     without them, to be read again from CacheStorage when a line of it is wanted. */
  let clock = 0;
  function trim(files, wanted){
    let held = files.reduce((sum, f) => sum + (f.data ? f.part.bytes : 0), 0);
    for (const f of files.filter(f => f.data && f.kept && f !== wanted).sort((a, b) => a.used - b.used)){
      if (held <= MEMORY) return;
      f.data = null; held -= f.part.bytes;
    }
  }
  function bytesOf(files, file){
    file.used = ++clock;
    if (file.data) return Promise.resolve(file.data);
    if (!file.reading) file.reading = (async () => {
      let cache = null;
      try{ cache = await caches.open(CACHE); }catch(e){}
      const data = await fromCache(cache, file.url, file.part);
      if (data){ file.data = data; trim(files, file); }
      return data;
    })().finally(() => { file.reading = null; });
    return file.reading;
  }

  /* A voice is several files, because GitHub takes none over 100 MiB. To the family it
     is one download: one size, one percentage, called ready only when every file is here.
     Its lines do not wait for that: `partial` holds a voice of which something is still
     missing, and a line is read from it as soon as the file it lies in is here. So a small
     file added by an update, not yet fetched, costs only its own few lines. */
  const partial = new Map(), aborts = new Map(), dropped = new Set();
  let lastAsked = null, resting = false;      // resting: reading aloud is off
  /** Only this voice is wanted from here on (null: none, the device's own voice or reading
      off). A download of another one stops, and is not begun again when the app comes back:
      two hundred megabytes went on arriving for a voice nobody had chosen any more. What
      is here already is kept, and choosing the voice again asks only for the rest. */
  function only(id){
    if (lastAsked !== id) lastAsked = null;
    aborts.forEach((abort, other) => { if (other !== id){ dropped.add(other); abort(); } });
  }
  const expect = file => { file.here = new Promise(resolve => { file.arrived = resolve; }); };
  // Keep at most two compressed packs in memory, and no more than MEMORY of
  // them: of a voice larger than that, trim() leaves only some files. All downloaded voices remain in
  // CacheStorage and can be reloaded without the network.
  function makeRoom(voice){
    for (const other of [...partial.keys()]) if (other !== voice.id && !pending.has(other)){ partial.delete(other); states.delete(other); }
    const others = () => [...buffers.keys()].filter(other => other !== voice.id);
    const held = () => others().reduce((sum, other) => sum + get(other).bytes, voice.bytes);
    while (others().length && (others().length >= 2 || held() > MEMORY)) buffers.delete(others()[0]);
  }
  function load(id, retry){
    const voice = get(id);
    if (!voice || !supported()) return Promise.resolve(null);
    lastAsked = id;
    if (buffers.has(id)) return Promise.resolve(buffers.get(id));
    if (pending.has(id)) return pending.get(id);
    // A failed download must not be retried for every count tapped by a child.
    if (!retry && status(id).state === 'error') return Promise.resolve(null);
    const size = '約' + Math.ceil(voice.bytes / 1048576) + ' MB';
    state(id, { state: 'loading', text: '自然な声を読み込み中です…（' + size + '）' });
    // what an earlier try brought is not asked for again; the first files, the lessons, stay longest
    const files = partial.get(id) || voice.files.map((part, i) => ({ url: new URL(part.file, document.baseURI).href, part, data: null, kept: false,
      absent: true, used: -i, reading: null }));
    files.forEach(file => { if (file.absent) expect(file); });
    partial.set(id, files);
    const job = (async () => {
      const abort = new AbortController();
      aborts.set(id, () => abort.abort());
      let stalled = null, lastPercent = -1;
      const watch = () => { clearTimeout(stalled); stalled = setTimeout(() => abort.abort(), 45000); };
      /* A limit for each file, not for all of them: files already here are kept. Five minutes,
         or as long as the file takes at 25 KB a second: sixty megabytes on a slow line were
         given up at five minutes and begun again from nothing, each time the app was opened. */
      let deadline = null;
      const arrive = (file, data, kept) => { file.data = data; file.kept = kept; file.absent = false; trim(files); file.arrived(); };
      try{
        let cache = null, fetched = false;
        try{ if (window.caches) cache = await caches.open(CACHE); }catch(e){}
        // everything the device has first: one missing file must not hold up the others
        for (const file of files.filter(f => f.absent)){
          const data = await fromCache(cache, file.url, file.part);
          if (data) arrive(file, data, true);
        }
        let before = files.reduce((sum, f) => sum + (f.absent ? 0 : f.part.bytes), 0);
        for (const file of files.filter(f => f.absent)){
          fetched = true;
          watch();
          clearTimeout(deadline);
          deadline = setTimeout(() => abort.abort(), Math.max(300000, file.part.bytes / 25));
          const data = await download(file.url, file.part, abort.signal, count => {
            watch();
            const percent = Math.floor((before + count) * 100 / voice.bytes);
            if (percent === lastPercent) return;
            lastPercent = percent;
            state(id, { state: 'loading', text: '自然な声を読み込み中です… ' + percent + '%（' + size + '）' });
          });
          clearTimeout(stalled);
          clearTimeout(deadline);
          // Kept at once: if a later file fails, trying again asks only for the rest.
          let kept = false;
          try{
            if (!cache) throw new Error('no cache');
            await cache.put(file.url, new Response(data, { headers: { 'Content-Type': 'application/octet-stream' } }));
            kept = true;
          }catch(e){}
          arrive(file, data, kept);
          before += file.part.bytes;
        }
        const saved = files.every(f => f.kept), urls = files.map(f => f.url);
        // The version before this one goes only once every file of this one is kept.
        if (fetched && saved){
          try{
            const directory = new URL('.', urls[0]).href;
            await Promise.all((await cache.keys()).filter(r => !urls.includes(r.url) && r.url.startsWith(directory)
              && new URL(r.url).pathname.split('/').pop().startsWith(voice.id + '-'))
              .map(r => cache.delete(r)));
          }catch(e){}
        }
        makeRoom(voice);
        partial.delete(id); buffers.set(id, files);
        state(id, { state: 'ready', text: saved
          ? '準備できました。この声はオフラインでも使えます。'
          : '準備できました。端末に保存できなかったため、次回は通信が必要です。' });
        return files;
      }catch(e){
        const some = files.some(f => !f.absent);
        if (some) makeRoom(voice); else partial.delete(id);
        if (dropped.has(id)){ states.delete(id); notify(); return null; }      // not wanted any more: no failure
        state(id, { state: 'error', some, text: some
          ? '音声の一部をまだ読み込めていません。その文だけ端末の声で読み上げます。通信できるときに、続きを読み込みます。'
          : '音声を読み込めませんでした。端末の声で読み上げます。通信を確認して「試しに聴く」で再試行できます。' });
        return null;
      } finally { clearTimeout(stalled); clearTimeout(deadline); }
    })().finally(() => { pending.delete(id); aborts.delete(id); dropped.delete(id); files.forEach(f => f.arrived && f.arrived()); });
    pending.set(id, job);
    return job;
  }
  /** the voice in use failed to load, whole or in part: once more, when that may have changed */
  function again(){
    if (!resting && lastAsked && status(lastAsked).state === 'error') load(lastAsked, true);
  }
  window.addEventListener('online', again);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); });
  /** the files to read a line from, all of them here or not; null when there is nothing at all */
  function filesOf(id){
    if (!buffers.has(id)) load(id);
    return buffers.get(id) || partial.get(id) || null;
  }

  /* Offsets run on through the files of a voice, and no recording lies across two. */
  function place(files, [offset, length]){
    if (!Number.isInteger(offset) || !Number.isInteger(length) || offset < 0 || length <= 0) return null;
    for (const file of files){
      if (offset >= file.part.bytes){ offset -= file.part.bytes; continue; }
      return offset + length > file.part.bytes ? null : { file, offset, length };
    }
    return null;
  }
  async function clip(files, at){
    const p = place(files, at);
    if (!p) return null;
    if (p.file.absent) await p.file.here;       // on its way, or settled at once if it is not coming
    if (p.file.absent) return null;
    const data = await bytesOf(files, p.file);
    return data ? data.slice(p.offset, p.offset + p.length) : undefined;   // undefined: the device has dropped the file
  }
  /** is every recording this line needs on the device already? */
  function here(id, text){
    const files = buffers.get(id) || partial.get(id), parts = partsOf(id, text);
    return !!files && !!parts && parts.every(part => { const p = place(files, get(id).clips[part.clip || part]); return !!p && !p.file.absent; });
  }

  /* There are too many Pokémon to record every sentence with a name in it. Such a line is
     put together from recordings of its parts: 「ピカチュウを、」＋「木の実まで、歩かせよう」.
     A part that others follow is recorded with its 、 and is found under that. The line may
     be cut after a 、, or after the particle of a part that is recorded so （「ピカチュウの、」
     ＋「ところだよ」）, a と between two numbers （「すうじ11と、」＋「20のくらべ」） or a month
     （「くがつ、」＋「じゅうごにちまで」）. The fewest parts win; null when some words are not recorded. */
  const plans = new Map();
  function partsOf(id, text){
    const v = get(id), line = key(text), planKey = id + ':' + line;
    if (!v || !line) return null;
    const own = k => Object.prototype.hasOwnProperty.call(v.clips, k);
    if (own(line)) return [line];
    if (!/[、のをがとつ]/.test(line) || line.length > 120 || /[。！？!?]/.test(line)) return null;
    if (plans.has(planKey)) return plans.get(planKey);
    const best = Array(line.length + 1).fill(null);
    best[line.length] = [];
    for (let from = line.length - 1; from >= 0; from--){
      if (from && !/[、のをがとつ]/.test(line[from - 1])) continue;
      for (let to = line.length; to > from; to--){
        if (!best[to]) continue;
        const part = line.slice(from, to), comma = part.endsWith('、');
        if (to < line.length && !comma && !/[のをがとつ]$/.test(part)) continue;
        const clip = to === line.length ? part : comma ? (own(part) ? part : part.slice(0, -1)) : part + '、';
        if (!own(clip)) continue;
        if (!best[from] || best[to].length + 1 < best[from].length) best[from] = [{ clip, pause: comma }, ...best[to]];
      }
    }
    const plan = best[0] && best[0].map((x, i, all) => i === all.length - 1 ? x.clip : x);
    if (plans.size > 300) plans.clear();
    plans.set(planKey, plan);
    return plan;
  }
  /* The parts one after another, without the silence each recording begins and ends with:
     a short breath where the line has a 、, and none where it has not. */
  const BREATH = .16, QUIET = .004;   // under it is silence; the faint start of フ or ホ is over it
  function join(context, pieces){
    const rate = pieces[0].audio.sampleRate, spans = pieces.map(({ audio, pause }, i) => {
      const data = audio.getChannelData(0);
      let from = 0, to = data.length;
      if (i) while (from < to && Math.abs(data[from]) < QUIET) from++;
      if (i < pieces.length - 1) while (to > from && Math.abs(data[to - 1]) < QUIET) to--;
      // a little is left on either side, so that no consonant or fading vowel is cut off
      from = Math.max(0, from - Math.round(rate * .02)); to = Math.min(data.length, to + Math.round(rate * .03));
      return { data: data.subarray(from, to), rest: i < pieces.length - 1 && pause ? Math.round(rate * BREATH) : 0 };
    });
    const whole = context.createBuffer(1, spans.reduce((n, s) => n + s.data.length + s.rest, 0), rate), out = whole.getChannelData(0);
    let at = 0;
    for (const s of spans){ out.set(s.data, at); at += s.data.length + s.rest; }
    return whole;
  }

  function has(id, text){ return !!partsOf(id, text); }
  async function decode(id, text, context){
    const v = get(id), k = key(text), cacheKey = id + ':' + k, parts = partsOf(id, text);
    if (!parts) return null;
    if (decoded.has(cacheKey)){
      const value = decoded.get(cacheKey); decoded.delete(cacheKey); decoded.set(cacheKey, value);
      return value;
    }
    if (parts.length > 1){
      const pieces = await Promise.all(parts.map(async part => {
        const name = part.clip || part;
        return { audio: await decode(id, name, context), pause: !!part.pause };
      }));
      if (pieces.some(p => !p.audio)) return null;
      try{
        const audio = join(context, pieces);
        if (decoded.size >= 18) decoded.delete(decoded.keys().next().value);
        decoded.set(cacheKey, audio);
        return audio;
      }catch(e){ return null; }
    }
    const files = filesOf(id);
    let data = files && await clip(files, v.clips[k]);
    if (data === undefined){   // fetch what is missing, once
      const lost = place(files, v.clips[k]).file;
      lost.absent = true; lost.kept = false; expect(lost); lost.arrived();
      if (buffers.get(id) === files){ buffers.delete(id); partial.set(id, files); }
      const rest = filesOf(id);
      data = rest && await clip(rest, v.clips[k]);
    }
    if (!data) return null;
    try{
      // Each slice is an entire MP3, including its own header, not an arbitrary
      // fragment of a long recording. Safari can decode it independently.
      const audio = await context.decodeAudioData(data);
      if (decoded.size >= 18) decoded.delete(decoded.keys().next().value);
      decoded.set(cacheKey, audio);
      return audio;
    }catch(e){ return null; }
  }
  return { get, load, only, rest(on){ resting = !!on; if (on) only(null); }, decode, has, here, partsOf, key, sentences, status, notify, supported,
    get voices(){ return manifest.voices.map(({ clips, ...v }) => v); } };
})();
