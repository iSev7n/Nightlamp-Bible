/**
 * sw.js - safer install + GET-only runtime caching
 */

const CACHE_NAME = "nightlamp-2.6.2"; // bump this when you deploy changes

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",

  "./css/theme.css",
  "./css/journey.css",
  "./js/journey.js",
  "./js/notifications.js",
  "./data/canon.json",
  "./data/plans.json",

  "./js/app.js",
  "./js/study-library.js",
  "./js/source-credits.js",
  "./js/db.js",
  "./js/providers.js",
  "./js/study-data.js",
  "./js/word-study.js",
  "./js/design-system.js",
  "./js/original-language.js",
  "./js/highlight-colors.js",
  "./js/translations.js",
  "./js/ui.js",
  "./js/importKJV.js",

  "./assets/hero.webp",
  ...Array.from({length:40},(_,i)=>`./assets/plans/p${i+1}.webp`),
  "./assets/icon-192.png",
  "./assets/icon-512.png",

  "./data/EnglishKJBible.xml",
  "./data/EnglishESVBible.xml",
  "./data/EnglishNIVBible.xml",
  "./data/EnglishAmplifiedBible.xml",
  "./data/EnglishAmplifiedClassicBible.xml",
  "./data/SpanishNVIBible.xml",

  "./data/dive_crossrefs.json",
  "./data/dive_explain.json",
  "./data/dive_tags.json",
  
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    // Tolerant precache: try each file so 1 failure doesn't break install
    await Promise.allSettled(
      PRECACHE.map((url) => cache.add(new Request(url, { cache: "reload" })))
    );

    self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => (k.startsWith("nightlamp-") && k !== CACHE_NAME ? caches.delete(k) : null)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  // Only handle GET requests (prevents cache.put errors)
  if (event.request.method !== "GET") return;
  // Original-language module owns its optional, versioned cache.
  if (new URL(event.request.url).pathname.includes("/data/original/") || new URL(event.request.url).pathname.includes("/data/study/")) return;

  event.respondWith((async () => {
    const cached = await caches.match(event.request);
    if (cached) return cached;

    try {
      const resp = await fetch(event.request);

      // Only cache successful basic/cors responses
      if (resp && resp.ok && (resp.type === "basic" || resp.type === "cors")) {
        const cache = await caches.open(CACHE_NAME);
        try { await cache.put(event.request, resp.clone()); } catch (error) { console.warn("Nightlamp cache write failed", error); }
      }

      return resp;
    } catch {
      return cached || new Response("Offline", { status: 503, statusText: "Offline" });
    }
  })());
});
