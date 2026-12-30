const VERSION = '1.6.1.9'; // la stessa di ?v= in index.html: pagina e codice cambiano insieme
const CACHE_NAME = 'minipad-v' + VERSION;
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './favicon.ico',
  './favicon.png',
  './favicon-48x48.png',
  './favicon-96x96.png',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './css/style.css?v=' + VERSION,
  './css/classic.css?v=' + VERSION,
  './css/diagram-modal.css?v=' + VERSION,
  './css/chat-indexer.css?v=' + VERSION,
  './js/data.js?v=' + VERSION,
  './js/smart-paste.js?v=' + VERSION,
  './js/preview.js?v=' + VERSION,
  './js/export.js?v=' + VERSION,
  './js/ui.js?v=' + VERSION,
  './js/editor.js?v=' + VERSION,
  './js/note-map.js?v=' + VERSION,
  './js/local-files.js?v=' + VERSION,
  './js/main.js?v=' + VERSION,
  './js/diagram-builder.js?v=' + VERSION,
  './js/chat-indexer.js?v=' + VERSION,

  // Editor EasyMDE
  'https://unpkg.com/easymde@2.21.0/dist/easymde.min.js',
  'https://unpkg.com/easymde@2.21.0/dist/easymde.min.css',

  // Core Markdown & Math
  'https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js',
  'https://cdn.jsdelivr.net/npm/marked-katex-extension@5.1.13/lib/index.umd.js',
  'https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css',
  'https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.js',
  'https://cdn.jsdelivr.net/npm/dompurify@3.5.2/dist/purify.min.js',
  'https://cdn.jsdelivr.net/npm/idb-keyval@6.3.0/dist/umd.js',

  // Nuove librerie (Mermaid, Turndown, html2pdf)
  'https://cdn.jsdelivr.net/npm/mermaid@12.4.1/dist/mermaid.min.js',
  'https://cdn.jsdelivr.net/npm/turndown@7.2.5/dist/turndown.js',
  'https://cdn.jsdelivr.net/npm/turndown-plugin-gfm@1.0.2/dist/turndown-plugin-gfm.js',
  'https://cdn.jsdelivr.net/npm/html2pdf.js@0.14.0/dist/html2pdf.bundle.min.js'
];

// Font delle formule: senza, offline le formule mai viste prima si leggono male
const KATEX_FONTS = [
  'AMS-Regular',
  'Caligraphic-Bold',
  'Caligraphic-Regular',
  'Fraktur-Bold',
  'Fraktur-Regular',
  'Main-Bold',
  'Main-BoldItalic',
  'Main-Italic',
  'Main-Regular',
  'Math-BoldItalic',
  'Math-Italic',
  'SansSerif-Bold',
  'SansSerif-Italic',
  'SansSerif-Regular',
  'Script-Regular',
  'Size1-Regular',
  'Size2-Regular',
  'Size3-Regular',
  'Size4-Regular',
  'Typewriter-Regular'
].map((name) => `https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/fonts/KaTeX_${name}.woff2`);

const NETWORK_TIMEOUT = 3000;

/** Un file alla volta e con più tentativi: con una rete instabile uno solo non deve far perdere gli altri. */
async function precache(cache, url) {
  const external = url.startsWith('http');
  if (external) {
    const known = await caches.match(url); // indirizzo con versione: non cambia mai
    if (known) return cache.put(url, known);
  }
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, external ? { mode: 'cors' } : { cache: 'no-cache' });
      if (!res.ok) throw new Error(url + ': ' + res.status);
      return await cache.put(url, res);
    } catch (err) {
      if (attempt >= 2) throw err;
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const updating = (await caches.keys()).some((name) => name !== CACHE_NAME);
    const cache = await caches.open(CACHE_NAME);
    const all = [...urlsToCache, ...KATEX_FONTS];
    const results = await Promise.all(all.map((url) =>
      precache(cache, url).then(() => null, (err) => ({ url, err }))
    ));
    const failed = results.filter(Boolean);
    if (failed.length) console.warn('[SW] Non pre-caricati:', failed);
    // Aggiornamento scaricato a metà: si tiene la versione vecchia, completa. Si riprova alla prossima visita.
    if (updating && failed.some((f) => !f.url.startsWith('http'))) {
      await caches.delete(CACHE_NAME);
      throw new Error('aggiornamento incompleto');
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

/** "Condividi" su Android: i file si mettono da parte e li apre la pagina (js/local-files.js). */
async function receiveShared(req) {
  try {
    const files = (await req.formData()).getAll('files').filter((f) => typeof f !== 'string');
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(files.map((file, i) => cache.put(`./shared-file/${Date.now()}-${i}`,
      new Response(file, { headers: { 'X-Name': encodeURIComponent(file.name) } }))));
  } catch (err) {
    console.error('[SW] Condivisione non riuscita', err);
  }
  return Response.redirect('./index.html', 303);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method === 'POST' && new URL(req.url).pathname.endsWith('/share')) {
    event.respondWith(receiveShared(req));
    return;
  }
  if (req.method !== 'GET') return;

  // 1. Pagine HTML / Navigazione: Network-First con Cache fallback
  // Garantisce che gli utenti online ricevano sempre l'ultima versione rilasciata istantaneamente
  const isHtml = req.mode === 'navigate' ||
                 req.destination === 'document' ||
                 (req.headers.get('accept') && req.headers.get('accept').includes('text/html'));

  if (isHtml) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => cached || caches.match('./index.html')).then((cached) => {
        const network = fetch(req).then((networkResponse) => {
          if (networkResponse.status === 200 && !networkResponse.redirected) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        });
        if (!cached) return network;
        // Rete lenta, assente o in errore: dopo pochi secondi si apre la copia salvata
        const slow = new Promise((resolve) => setTimeout(() => resolve(cached), NETWORK_TIMEOUT));
        return Promise.race([network.then((res) => (res.ok ? res : cached), () => cached), slow]);
      })
    );
    return;
  }

  // 2. Font KaTeX (.woff2/.woff/.ttf): Cache-first con aggiornamento in background
  if (req.url.match(/\.(woff2?|ttf)(\?|$)/i)) {
    event.respondWith(
      caches.match(req).then((hit) => {
        return (
          hit ||
          fetch(req).then((res) => {
            if (res && res.status === 200) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, clone));
            }
            return res;
          })
        );
      })
    );
    return;
  }

  // 3. Risorse same-origin statiche: Stale-while-revalidate
  if (req.url.startsWith(self.location.origin)) {
    event.respondWith(
      caches.match(req).then((cachedResponse) => {
        const fetchPromise = fetch(req)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const clone = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(req, clone);
              });
            }
            return networkResponse;
          })
          .catch(() => cachedResponse || caches.match(req, { ignoreSearch: true }));

        return cachedResponse || fetchPromise;
      })
    );
    return;
  }

  // 4. CDN esterne: Cache-first con salvataggio al primo download
  event.respondWith(
    caches.match(req).then((cachedRes) => {
      return (
        cachedRes ||
        fetch(req).then((fetchRes) => {
          if (fetchRes && fetchRes.status === 200 && req.url.startsWith('http')) {
            const clone = fetchRes.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(req, clone);
            });
          }
          return fetchRes;
        })
      );
    })
  );
});
