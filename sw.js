/**
 * sw.js - safer install + GET-only runtime caching
 */

const VERSION = "2.9.3";
const WORKER_URL = new URL(self.location?.href || self.registration.scope);
const SCOPE_PATH = new URL(self.registration.scope).pathname;
const CHANNEL = "production";
const PREFIX = `nightlamp-app:${self.registration.scope}:`;
const CACHE_NAME = PREFIX + VERSION;

const PRECACHE = [
  "./",
  "./index.html",
  "./privacy.html",
  "./assets/logo.png",
  "./manifest.webmanifest",

  "./css/theme.css", // 2.7.20 header logo sizing
  "./css/journey.css",
  "./js/design-system.js",
  "./js/select-picker.js",
  "./js/journey.js",
  "./js/streak-evolution.js",
  "./js/reading-activity.js",
  "./js/native-widget.js",
  "./js/reading-session.js",
  ...Array.from({length:30},(_,i)=>`./assets/journey/day-${String(i+1).padStart(2,'0')}.webp`),
  "./js/plan-availability.js",
  "./js/scroll-gesture.js",
  "./js/refinement.js",
  "./js/audio.js",
  "./js/natural.js",
  "./narration/tokens.js",
  "./narration/worker.js",
  "./narration/kokoro.web.js",
  "./narration/config.json",
  "./narration/tokenizer.json",
  "./narration/tokenizer_config.json",

  "./js/settings-menu.js",
  "./js/settings-layout.js",
  "./js/notifications.js",
  "./data/canon.json",
  "./data/study/manifest.json",
  "./data/plans.json",

  "./js/environment.js",
  "./js/app.js",
  "./js/reader-position.js",
  "./js/updates.js",
  "./js/tour.js",
  "./js/update-animation.js",
  "./version.json",
  "./release.json",
  "./update.html",
  "./js/study-library.js",
  "./js/lexicon.js",
  "./data/lexicon/index.json.gz",
  "./data/lexicon/stats.json",
  "./data/lexicon/ATTRIBUTION.md",
  "./data/lexicon/WORDNET-LICENSE.txt",
  ...Array.from("abcdefghijklmnopqrstuvwxyz",letter=>`./data/lexicon/${letter}.json.gz`),
  "./data/study/dictionary-index.json.gz",
  ...Array.from("ABCDEFGHIJKLMNOPQRSTUVWZ",letter=>`./data/study/dict-${letter}.json.gz`),
  "./data/study/dict-XY.json.gz",
  "./js/geography.js",
  "./js/geography-references.js",
  "./data/atlas/reference-places.json",
  "./js/geography-stories.js",
  "./js/atlas.js",
  "./data/atlas/ATTRIBUTION.md",
  "./data/atlas/LICENSE",
  "./data/atlas/eponyms.json",
  "./data/atlas/names.json",
  "./data/atlas/places.json",
  "./data/atlas/world.json",
  "./assets/maps/terrain.webp",
  "./js/map-engine.js",
  "./data/atlas/map-vectors.json",
  "./data/atlas/territories-joshua.json",
  "./data/atlas/territories-source.svg",
  "./data/atlas/TERRITORIES-LICENSE.md",
  "./assets/maps/detail-index.json",
  "./assets/maps/parchment.webp",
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

  "./data/pl_ubg.xml",
  "./data/ro_vdc.xml",
  "./data/sv_sfb15.xml",
  "./data/hi_irvhin.xml",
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

// Download counts advance only when the full response body has been received.
// All verified files are held apart from the active release until cache installation.
let progress=null, progressSequence=0;
function report(stage,done=0,total=0,error=''){
 progress={type:'NL_UPDATE_PROGRESS',version:VERSION,channel:CHANNEL,stage,done,total,error,sequence:++progressSequence};
 const snapshot=progress;
 self.clients?.matchAll?.({type:'window',includeUncontrolled:true}).then(clients=>{
  for(const client of clients)client.postMessage(snapshot);
 }).catch(()=>{});
}
async function fetchBody(url){
 const response=await fetch(new Request(url,{cache:'reload'}));
 if(!response.ok)throw Error('Download failed: '+url.pathname);
 // Reading the clone waits for the body rather than just the headers; original is retained for cache.put.
 await response.clone().arrayBuffer();
 return [url.href,response];
}
async function fetchRelease(){
 if (/\/Nightlamp-Bible-Staging(?:\/|$)/i.test(SCOPE_PATH) || WORKER_URL.searchParams.get('channel')==='staging') throw Error('Production worker cannot install at staging path.');
 report('preparing');
 const base=self.registration.scope;
 const urls=new Set(PRECACHE.map(path=>new URL(path,base).href));
 // Resolve dynamic artwork and map lists first so both percentages have stable denominators.
 const catalogURL=new URL('data/plans.json',base), terrainURL=new URL('assets/maps/detail-index.json',base);
 const results=await Promise.all([fetchBody(catalogURL),fetchBody(terrainURL)]);
 const plans=await results[0][1].clone().json();
 const artwork=new Set(plans.flatMap(p=>[p.artwork,...(p.lessons||[]).map(d=>d.artwork)]).filter(p=>typeof p==='string'&&/^assets\/(?:plans|lessons)\/[a-zA-Z0-9_-]+\.webp$/.test(p)));
 for(const asset of artwork)urls.add(new URL(asset,base).href);
 const tiles=await results[1][1].clone().json();
 if(!Array.isArray(tiles)||!tiles.length||tiles.some(t=>!/^assets\/maps\/detail\/\d+-\d+-\d+\.webp$/.test(t.file)))throw Error('Invalid terrain index');
 for(const t of tiles)urls.add(new URL(t.file,base).href);
 const total=urls.size;
 for(const [url] of results)urls.delete(url);
 let done=results.length; report('downloading',done,total);
 const pending=[...urls];
 for(let i=0;i<pending.length;i+=8){
  const batch=await Promise.allSettled(pending.slice(i,i+8).map(async href=>{
   const entry=await fetchBody(new URL(href));report('downloading',++done,total);return entry;
  }));
  const failure=batch.find(x=>x.status==='rejected');
  if(failure)throw failure.reason;
  results.push(...batch.map(x=>x.value));
 }
 report('verifying',total,total);
 for(const [url,response] of results){
  const path=new URL(url).pathname;
  if(path.endsWith('/index.html')||url===base){
   if(!(await response.clone().text()).includes(`Offline Bible · ${VERSION}`))throw Error('Application shell version mismatch.');
  }
  if(path.endsWith('/js/environment.js')&&!(await response.clone().text()).includes(`APP_VERSION = '${VERSION}'`))throw Error('Application runtime version mismatch.');
  if(path.endsWith('/version.json')&&(await response.clone().json()).version!==VERSION)throw Error('Release changed during download.');
  if(path.endsWith('/release.json')){const m=await response.clone().json();if(m.version!==VERSION)throw Error('Release manifest mismatch.');if(m.channel!==CHANNEL)throw Error('Release channel mismatch.');}
 }
 const [marker,manifest]=await Promise.all([fetch(new URL('version.json',base),{cache:'no-store'}),fetch(new URL('release.json',base),{cache:'no-store'})]);
 if(!marker.ok||!manifest.ok)throw Error('Release metadata unavailable.');
 const [v,m]=await Promise.all([marker.json(),manifest.json()]);
 if(v.version!==VERSION||m.version!==VERSION)throw Error('Release changed during download.');
 if(m.channel!==CHANNEL)throw Error('Release channel mismatch.');
 return results;
}
// Reuse byte-identical assets from the previous same-scope cache instead of
// duplicating the entire Bible and map library on every update. Only verified
// identical bytes may be linked. The old worker's cache is never modified here.
const LINK_URL=new URL('__nl_cache_links__.json',self.registration.scope).href;
let linkMemo;
async function cacheLinks(cache){
 if(!linkMemo)linkMemo=(async()=>{try{return await (await cache.match(LINK_URL))?.json()||{};}catch{return {};}})();
 return linkMemo;
}
// Store large text assets compressed in CacheStorage, then transparently decode
// on reads. This reduces persistent offline footprint, especially XML Bibles.
const PACKED_HEADER='X-Nightlamp-Cache-Gzip';
function unpacked(response){
 if(!response||response.headers?.get(PACKED_HEADER)!=='1')return response;
 const headers=new Headers(response.headers);headers.delete(PACKED_HEADER);headers.delete('Content-Length');headers.delete('Content-Encoding');
 return new Response(response.body.pipeThrough(new DecompressionStream('gzip')),{status:response.status,statusText:response.statusText,headers});
}
async function packed(url,response){
 if(typeof CompressionStream!=='function'||! /\.(?:xml|json|js|css|html|svg)(?:\?|$)/i.test(url))return response;
 const data=await response.clone().arrayBuffer();
 if(data.byteLength<8192)return response;
 const body=await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
 if(body.byteLength>=data.byteLength*.9)return response;
 const headers=new Headers(response.headers);headers.set(PACKED_HEADER,'1');headers.delete('Content-Length');headers.delete('Content-Encoding');
 return new Response(body,{status:response.status,statusText:response.statusText,headers});
}
async function identical(a,b){
 if(!a||!b)return false;
 const x=new Uint8Array(await unpacked(a.clone()).arrayBuffer()),y=new Uint8Array(await unpacked(b.clone()).arrayBuffer());
 if(x.length!==y.length)return false;
 for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;
 return true;
}
async function populate(){
 try{
  const entries=await fetchRelease();const total=entries.length;let done=0;
  report('installing',0,total);
  const cache=await caches.open(CACHE_NAME);
  const older=await Promise.all((await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE_NAME).reverse().map(async key=>[key,await caches.open(key)]));
  const links={};
  for(const [url,response] of entries){
   // Query-versioned XML variants can share verified identical bytes locally.
   const parsed=new URL(url);
   const base=parsed.search&&parsed.pathname.endsWith('.xml')?parsed.origin+parsed.pathname:null;
   let hit=false;
   if(await identical(await cache.match(url),response))hit=true;
   if(!hit&&base&&await identical(await cache.match(base),response)){links[url]=[CACHE_NAME,base];hit=true;}
   if(!hit)for(const [key,previous] of older){
    if(await identical(await previous.match(url),response)){links[url]=[key,url];hit=true;break;}
    if(base&&await identical(await previous.match(base),response)){links[url]=[key,base];hit=true;break;}
   }
   if(!hit)await cache.put(url,await packed(url,response));
   report('installing',++done,total);
  }
  await cache.put(LINK_URL,new Response(JSON.stringify(links),{headers:{'Content-Type':'application/json'}}));linkMemo=Promise.resolve(links);
  report('complete',total,total);
 }catch(e){report('error',0,0,String(e.message||e));throw e;}
}
self.addEventListener('install',event=>{event.waitUntil(populate());});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    await self.clients.claim();
    // Only remove old caches belonging to this exact application scope.
    // Legacy unscoped caches and optional study packs are intentionally retained.
    const current=await caches.open(CACHE_NAME);
    const links=await cacheLinks(current);const retained=new Set(Object.values(links).map(([key])=>key));
    for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE_NAME){
      try{
        if(!retained.has(key)){await caches.delete(key);continue;}
        // Keep only the precise byte-verified assets the new release references.
        const keep=new Set(Object.values(links).filter(x=>x[0]===key).map(x=>x[1]));
        const old=await caches.open(key);
        if(typeof old.keys==='function')for(const req of await old.keys())if(!keep.has(req.url))await old.delete(req);
      }catch(e){console.warn('Old cache cleanup failed',e);}
    }
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
  if (event.data?.type === 'GET_PROGRESS') event.ports[0]?.postMessage(progress);
  if (event.data?.type === 'GET_VERSION') event.ports[0]?.postMessage({version:VERSION, channel:CHANNEL});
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
  if(path==='version.json' || path==='release.json' || path==='update.html') {
    event.respondWith(fetch(request,{cache:'no-store'})); return;
  }
  if(path.startsWith('data/original/') || (path.startsWith('data/study/') && !/^data\/study\/(?:dictionary-index|dict-[A-Z]+)\.json(?:\.gz)?$/.test(path))) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const cached=await cache.match(request);
    const links=await cacheLinks(cache),linked=links[url.href];
    if(linked&&linked[0].startsWith(PREFIX)){
      const old=await (await caches.open(linked[0])).match(linked[1]);if(old)return unpacked(old);
    }
    if(cached) return unpacked(cached);
    if(request.mode==='navigate' && (path==='' || path==='index.html')) {
      const shell=await cache.match(new URL('index.html',scope)); if(shell) return unpacked(shell);
    }
    try {
      const response=await fetch(request);
      if(response.ok && ['basic','cors'].includes(response.type)) {
        try {await cache.put(request,await packed(request.url,response.clone()));} catch(e){console.warn('Nightlamp cache write failed',e);}
      }
      return response;
    } catch {return new Response('Offline',{status:503});}
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientsList) {
      if ('focus' in client) { await client.focus(); return; }
    }
    if (self.clients.openWindow) await self.clients.openWindow(self.registration.scope);
  })());
});
