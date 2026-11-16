/* sw.js � the Portal's service worker.
 *
 * Two jobs:
 *   1. Web push (Foundation A2): push + notificationclick, unchanged.
 *   2. The APP-SHELL offline page (mobile app scope, 23 Oct 2026): with no
 *      connection a page load shows "You're offline: we'll pick up where you
 *      left off" with Retry, instead of the browser's own error page.
 *
 * The caching half is COPIED from the crew app's worker
 * (oliver-employee-portal public/sw.js, ops scope P4), per the phone-width
 * audit: same classify(), same two rules, same "a newer version is ready"
 * handshake. What differs is only the offline answer: the crew app serves its
 * cached shell; the Portal serves /offline.html, because the Portal cannot
 * sign in or show anything useful without the network.
 *
 * TWO RULES MAKE A STALE BUILD IMPOSSIBLE
 *   1. index.html is NEVER served from cache and never stored. A page load is
 *      network-first; only a network FAILURE falls back, and it falls back to
 *      the offline page, never to an old build. So main.tsx's one-shot
 *      `vite:preloadError` reload always gets a fresh page naming fresh chunks.
 *   2. Everything under /assets/ carries a content hash in its filename, so a
 *      cached asset is immutable by construction: a new build has new names.
 *
 * API RESPONSES ARE NEVER CACHED. Every API is on another origin and is
 * bypassed; same-origin requests outside /assets/ and the shell files are
 * bypassed too. This worker never reads a response body.
 *
 * UPDATES: no skipWaiting on install. On an update the new worker waits, the
 * page (lib/shellWorker.ts) shows "A newer version is ready" and the person's
 * tap sends SKIP_WAITING; taking over mid-session is how you swap the code out
 * from under a form somebody is filling in. A first install activates at once.
 *
 * Bump SW_VERSION when this file changes: the byte difference installs the new
 * worker, the version string sweeps the old caches in activate.
 */

// v4 (15 Nov 2026): the IA icons were redrawn in place (I6 mark); a new cache name drops the old shell copies.
const SW_VERSION = 'v4';
const CACHE_PREFIX = 'iadm-portal-shell-';
const CACHE = `${CACHE_PREFIX}${SW_VERSION}`;
const OFFLINE_URL = '/offline.html';
/** Fetched at install so the offline page can be shown with no network. */
/**
 * Brand by host (IDA apps, 11 Nov 2026): the IDA address installs IDA's icons and its notifications
 * carry the IDA icon; every other address keeps IA's, exactly as before. The list is the IDA hosts of
 * src/config/brand.ts BRAND_HOSTS (test/ida-apps.test.mjs keeps them equal).
 */
const IDA_HOSTS = ['app.getida.ai', 'portal.getida.ai', 'ida.localhost'];
const IS_IDA = IDA_HOSTS.includes(String((self.location && self.location.hostname) || '').toLowerCase());
const NOTIFY_ICON = IS_IDA ? '/ida-icon-192.png' : '/icon-192.png';
const SHELL = IS_IDA
  ? [OFFLINE_URL, '/ida-icon-192.png', '/ida-icon-512.png', '/ida-apple-touch-icon.png', '/ida-favicon.svg', '/ida-icon.svg']
  : [OFFLINE_URL, '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/favicon.svg', '/icon-ia.svg'];
const MAX_ASSETS = 400;

/**
 * What to do with a request. Pure, and exported on `self.__sw` so a test can
 * assert the policy without a browser.
 * @returns {'bypass'|'navigate'|'immutable'|'shell'}
 */
function classify(request, selfOrigin) {
  if (request.method !== 'GET') return 'bypass';
  let url;
  try { url = new URL(request.url); } catch { return 'bypass'; }
  // The APIs live on other origins (and other ports in dev): not ours to cache.
  if (url.origin !== selfOrigin) return 'bypass';
  if (request.mode === 'navigate') return 'navigate';
  if (url.pathname.startsWith('/assets/')) return 'immutable';
  if (SHELL.includes(url.pathname)) return 'shell';
  return 'bypass';
}

/** Cache names this version deletes: every older Portal shell cache. */
function staleCaches(names, current = CACHE) {
  return names.filter((n) => n.startsWith(CACHE_PREFIX) && n !== current);
}

self.__sw = { SW_VERSION, CACHE, CACHE_PREFIX, SHELL, OFFLINE_URL, classify, staleCaches, IDA_HOSTS, IS_IDA, NOTIFY_ICON };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // addAll is all-or-nothing; one 404 would leave the app with no worker
      // (and so no push). Each file on its own.
      Promise.all(SHELL.map((p) => cache.add(new Request(p, { cache: 'reload' })).catch(() => undefined)))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      // The v1 worker cached nothing; any other Portal cache is from an older build.
      await Promise.all(staleCaches(names).map((n) => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  // The page sends this when the person taps "Reload" on the update toast.
  // It is the only way a waiting worker takes over.
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function trimAssets(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_ASSETS + SHELL.length) return;
  const assets = keys.filter((k) => new URL(k.url).pathname.startsWith('/assets/'));
  await Promise.all(assets.slice(0, assets.length - MAX_ASSETS).map((k) => cache.delete(k)));
}

async function networkFirstNoStore(request) {
  try {
    return await fetch(request);
  } catch {
    const offline = await caches.match(OFFLINE_URL);
    if (offline) return offline;
    return new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
        '<title>Offline</title><body style="font-family:system-ui;padding:2rem;color:#334155">' +
        "<h1 style=\"font-size:1.1rem\">You're offline</h1><p>We'll pick up where you left off.</p>" +
        '<button onclick="location.reload()" style="min-height:44px">Retry</button>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  // Never keep an HTML page under an asset's name: the host answers a missing
  // old chunk with index.html, and caching that would be a stale build.
  const type = (res && res.headers.get('content-type')) || '';
  if (res && res.ok && res.type === 'basic' && !type.includes('text/html')) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(request, copy).then(() => trimAssets(c))).catch(() => undefined);
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const kind = classify(event.request, self.location.origin);
  if (kind === 'bypass') return; // API data and everything else: the browser does it
  if (kind === 'navigate') return event.respondWith(networkFirstNoStore(event.request));
  return event.respondWith(cacheFirst(event.request)); // immutable + shell files
});

/** Same shape lib/webPush.js sends: { title, body, url, tag }. */
function readPayload(event) {
  const fallback = { title: 'Intelligent Analytics', body: '', url: '/app' };
  if (!event.data) return fallback;
  try {
    const data = event.data.json();
    return {
      title: typeof data.title === 'string' && data.title ? data.title : fallback.title,
      body: typeof data.body === 'string' ? data.body : '',
      url: typeof data.url === 'string' && data.url ? data.url : fallback.url,
      tag: typeof data.tag === 'string' && data.tag ? data.tag : undefined,
    };
  } catch (err) {
    // A payload we cannot parse still gets shown — the alert matters more than
    // its formatting, and a silent drop here is invisible to everyone.
    return { ...fallback, body: event.data.text ? event.data.text() : '' };
  }
}

self.addEventListener('push', (event) => {
  const payload = readPayload(event);
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: NOTIFY_ICON,
      badge: NOTIFY_ICON,
      // A tag collapses repeats of the same kind of alert instead of stacking
      // five "your search is done" notifications.
      tag: payload.tag,
      renotify: Boolean(payload.tag),
      data: { url: payload.url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/app';

  event.waitUntil(
    (async () => {
      const url = new URL(target, self.location.origin).href;
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });

      // Prefer a Portal tab that is already open — opening a second copy of an
      // app the owner already has running is the most annoying thing a
      // notification can do.
      for (const client of all) {
        if (new URL(client.url).origin === self.location.origin) {
          if ('navigate' in client) {
            try {
              await client.navigate(url);
            } catch (err) {
              /* a cross-document navigate can be refused; focusing is enough */
            }
          }
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })()
  );
});
