/**
 * sw.js - safer install + GET-only runtime caching
 */

const VERSION = "2.7.23";
const PREFIX = `nightlamp-app:${self.registration.scope}:`;
const CACHE_NAME = PREFIX + VERSION;

const PRECACHE = [
  "./",
  "./index.html",
  "./assets/logo.png",
  "./manifest.webmanifest",

  "./css/theme.css", // 2.7.20 header logo sizing
  "./css/journey.css",
  "./js/design-system.js",
  "./js/journey.js",
  "./js/native-widget.js",
  "./js/reading-session.js",
  ...Array.from({length:30},(_,i)=>`./assets/journey/day-${String(i+1).padStart(2,'0')}.webp`),
  "./js/plan-availability.js",
  "./js/scroll-gesture.js",
  "./js/refinement.js",
  "./js/audio.js",
  "./js/settings-menu.js",
  "./js/settings-layout.js",
  "./js/notifications.js",
  "./data/canon.json",
  "./data/plans.json",

  "./js/app.js",
  "./js/reader-position.js",
  "./js/updates.js",
  "./version.json",
  "./update.html",
  "./js/study-library.js",
  "./js/source-credits.js",
  "./js/db.js",
  "./js/providers.js",
  "./js/study-data.js",
  "./js/word-study.js",
  "./js/original-language.js",
  "./js/highlight-colors.js",
  "./js/translations.js",
  "./js/ui.js",
  "./js/importKJV.js",

  "./assets/hero.webp",
  "./assets/audio/unlock.mp3",
  "./assets/audio/unlock2.mp3",
  "./assets/audio/daycomplete.mp3",
  ...Array.from({length:40},(_,i)=>`./assets/plans/p${i+1}.webp`),
  "./assets/icon-192.png",
  "./assets/icon-512.png",

  "./data/EnglishKJBible.xml",
  "./data/EnglishESVBible.xml",
  "./data/EnglishNIVBible.xml",
  "./data/EnglishAmplifiedBible.xml",
  "./data/EnglishAmplifiedClassicBible.xml",
  "./data/SpanishNVIBible.xml",

  // Versioned XML URLs used by the annotation migration.
  "./data/EnglishKJBible.xml?speech=1",
  "./data/EnglishESVBible.xml?speech=2",
  "./data/EnglishNIVBible.xml?speech=2",
  "./data/EnglishAmplifiedBible.xml?speech=1",
  "./data/EnglishAmplifiedClassicBible.xml?speech=1",
  "./data/en_asv.xml?speech=1",
  "./data/en_csb.xml?speech=2",
  "./data/en_engrv.xml?speech=1",
  "./data/en_gnt.xml?speech=1",
  "./data/en_kjva.xml?speech=1",
  "./data/en_nasb.xml?speech=2",
  "./data/en_nlt.xml?speech=2",
  "./data/en_web.xml?speech=1",
  "./data/dive_crossrefs.json",
  "./data/dive_explain.json",
  "./data/dive_tags.json",
  
];

// Fetch all required files before writing anything. Failed installs leave the
// active worker and its cache untouched. Never touch IndexedDB or localStorage.
async function fetchRelease() {
  const urls = PRECACHE.map(path => new URL(path, self.registration.scope));
  const results = await Promise.all(urls.map(async url => {
    const response = await fetch(new Request(url, {cache:"reload"}));
    if (!response.ok) throw Error(`Download failed: ${url.pathname}`);
    if (url.pathname.endsWith('/version.json') && (await response.clone().json()).version !== VERSION)
      throw Error('Release changed during download. Retry after deployment.');
    return [url.href, response];
  }));
  // Cache optional local lesson artwork with the same release as the catalog.
  const catalog = results.find(([url]) => new URL(url).pathname.endsWith('/data/plans.json'));
  const plans = await catalog[1].clone().json();
  const artwork = new Set(plans.flatMap(p => [p.artwork, ...(p.lessons || []).map(d => d.artwork)]).filter(p => typeof p === 'string' && /^assets\/(?:plans|lessons)\/[a-zA-Z0-9_-]+\.webp$/.test(p)));
  const cached = new Set(results.map(([url]) => url));
  for (const asset of artwork) {
    const url = new URL(asset, self.registration.scope);
    if (cached.has(url.href)) continue;
    const response = await fetch(new Request(url, {cache:'reload'}));
    if (!response.ok) throw Error(`Download failed: ${url.pathname}`);
    results.push([url.href, response]);
  }
  // Recheck after downloading, in case a deployment changed midway.
  const marker = await fetch(new URL('version.json', self.registration.scope), {cache:'no-store'});
  if (!marker.ok || (await marker.json()).version !== VERSION) throw Error('Release changed during download.');
  return results;
}
async function populate() {
  const entries = await fetchRelease();
  const cache = await caches.open(CACHE_NAME);
  for (const [url,response] of entries) await cache.put(url,response);
}
self.addEventListener('install', event => {
  event.waitUntil(populate()); // wait for explicit activation, or all old clients to close
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    await self.clients.claim();
    // Only remove old caches belonging to this exact application scope.
    // Legacy unscoped caches and optional study packs are intentionally retained.
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE_NAME) {
      try { await caches.delete(key); } catch(e) { console.warn('Old cache cleanup failed',e); }
    }
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
  if (event.data?.type === 'GET_VERSION') event.ports[0]?.postMessage({version:VERSION});
  if (event.data?.type === 'REPAIR_CACHE') event.waitUntil((async()=>{
    try { await populate(); event.ports[0]?.postMessage({ok:true}); }
    catch(e) { event.ports[0]?.postMessage({ok:false,error:e.message}); }
  })());
});
self.addEventListener('fetch', event => {
  const request=event.request, url=new URL(request.url), scope=new URL(self.registration.scope);
  if(request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const path=url.pathname.slice(scope.pathname.length);
  // Update metadata and the emergency updater must never be served stale.
  if(path==='version.json' || path==='update.html') {
    event.respondWith(fetch(request,{cache:'no-store'})); return;
  }
  if(path.startsWith('data/original/') || path.startsWith('data/study/')) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const cached=await cache.match(request);
    if(cached) return cached;
    if(request.mode==='navigate' && (path==='' || path==='index.html')) {
      const shell=await cache.match(new URL('index.html',scope)); if(shell) return shell;
    }
    try {
      const response=await fetch(request);
      if(response.ok && ['basic','cors'].includes(response.type)) {
        try {await cache.put(request,response.clone());} catch(e){console.warn('Nightlamp cache write failed',e);}
      }
      return response;
    } catch {return new Response('Offline',{status:503});}
  })());
});
