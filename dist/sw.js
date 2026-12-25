/* かずのぼうけん — offline shell.

   The app is one self-contained HTML file, so keeping it offline is a few lines.
   Without them the route the README recommends — Safari → 共有 → ホーム画面に追加
   from GitHub Pages — cannot open with no network, because iOS falls back to the
   HTTP cache and lets it go stale. That is exactly the moment (a car, a train,
   someone else's house) when an iPad is most likely to be handed to a child.

   Stale-while-revalidate: open instantly from the cache, refresh in the
   background, so a deploy is picked up the next time the app is launched.
   Registering also makes iPadOS treat the site as installed, which makes it much
   less likely to throw away the localStorage the records live in. */
'use strict';

const VERSION = 'c69bdefe3d31';
const CACHE   = 'kazu-no-bouken-' + VERSION;
/* Every name the app itself is served under. Pages publishes the one file twice
   (index.html and kazu-no-bouken.html), and a name missing here was only cached
   once it had been opened — so after the next deploy's worker cleared the old
   cache, that name could not open offline until it had been visited online again. */
const PAGES   = ['./kazu-no-bouken.html', './index.html', './'];
const EXTRAS  = ['./manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

/* The names are one file, and it is no longer 480 KB but over 10 MB with the
   pictures inside. Fetching it once per name downloaded it three times on every
   deploy and kept three copies, so it is fetched once — the first name that
   answers — and that one response is stored under every name. */
function fetchPage(){
  return PAGES.reduce((p, u) => p.then(r => r || fetch(new Request(u, { cache: 'reload' }))
    .then(res => res.ok ? res : null, () => null)), Promise.resolve(null));
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => fetchPage().then(page => {
      /* The app itself has to have arrived. On a connection that brought this
         worker and then dropped the page, installing anyway meant `activate`
         deleted the cache that still had a working app in it, and the next launch
         with no network opened nothing. Failing here keeps the old worker, and the
         old cache, until a later visit gets the whole thing. */
      if (!page){
        return caches.delete(CACHE).then(() => { throw new Error('the app page did not arrive'); });
      }
      /* Every name is tried, and at least one has to have been kept: with the disk
         full, every put failed quietly, this worker took over anyway, `activate`
         deleted the old cache — and with no network the app no longer opened. */
      return Promise.all(PAGES.map(u => c.put(u, page.clone()).then(() => true, () => false)))
        .then(kept => {
          if (!kept.some(Boolean)){
            return caches.delete(CACHE).then(() => { throw new Error('the app page could not be stored'); });
          }
        })
        // added one at a time: a missing icon must not leave the child with no offline app
        .then(() => Promise.all(EXTRAS.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
        .then(() => self.skipWaiting());
    }))
  );
});

/* The rounded letters come from Google Fonts and are not part of a deploy. An update that
   arrived in the middle of play threw them away with the old cache, and the next launch
   with no network had plain letters: they are carried over. Never a reason to fail. */
function keepFonts(name){
  return Promise.all([caches.open(name), caches.open(CACHE)]).then(([from, to]) => from.keys()
    .then(reqs => Promise.all(reqs.filter(r => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url))
      .map(r => to.match(r).then(has => has || from.match(r).then(res => res && to.put(r, res))))))).catch(() => {});
}

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => keys.filter(k => k.startsWith('kazu-no-bouken-') && k !== CACHE))
      .then(old => Promise.all(old.map(keepFonts)).then(() => Promise.all(old.map(k => caches.delete(k)))))
      .then(() => self.clients.claim())
  );
});

/* Offline, and this exact URL was never stored. A page load is always the app —
   there is only one page — so answer it with whichever copy of the app is here,
   rather than a blank error screen on a start URL the worker happens not to know. */
function offlineAnswer(req){
  if (req.mode !== 'navigate') return Response.error();
  return caches.open(CACHE)
    .then(c => PAGES.reduce((p, u) => p.then(r => r || c.match(u)), Promise.resolve(null)))
    .then(r => r || Response.error(), () => Response.error());
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Voice packs have immutable hashed URLs and their own verified cache. Do not
  // download tens of MB again behind each cache hit or duplicate them here.
  if (/\/voices\/[^/]+\.bin$/.test(new URL(req.url).pathname)) return;
  let stored = Promise.resolve();
  const network = fetch(req).then(res => {
    // opaque responses are the Google Fonts files; worth keeping too
    if (res && (res.ok || res.type === 'opaque')){
      const copy = res.clone();
      stored = caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
    }
    return res;
  });
  // the refreshed copy is written after the page has its answer: keep the worker
  // alive until it lands, or iOS may stop it half-way. Settled either way, so an
  // offline refresh behind a cache hit is not an unhandled rejection.
  const settled = network.then(() => stored, () => {});
  if (e.waitUntil) e.waitUntil(settled);
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit =>
      hit || network.catch(() => offlineAnswer(req)))   // cache first, network refreshes it behind us
  );
});
