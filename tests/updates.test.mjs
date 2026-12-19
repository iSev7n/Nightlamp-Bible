import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {compareVersions,progressModel,APP_VERSION} from '../js/updates.js';
const source=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
function harness(scope='https://example.test/Nightlamp-Bible/'){const handlers={},storage=new Map();let fail=false,version=APP_VERSION,channel='production',skip=0,claimed=0;const reports=[];const cache=key=>{if(!storage.has(key))storage.set(key,new Map());const map=storage.get(key);return {put:async(k,v)=>map.set(typeof k==='string'?k:k.url||k.href,v),match:async k=>map.get(typeof k==='string'?k:k.url||k.href)};};const self={registration:{scope},addEventListener:(n,f)=>handlers[n]=f,skipWaiting:async()=>skip++,clients:{claim:async()=>claimed++,matchAll:async()=>[{postMessage:p=>reports.push(p)}]}};const caches={open:async k=>cache(k),keys:async()=>[...storage.keys()],delete:async k=>storage.delete(k)};vm.runInNewContext(source,{self,caches,URL,Request,Response,Headers,Blob,CompressionStream,DecompressionStream,console,fetch:async r=>{const u=new URL(r.url||r.href||r);return new Response(u.pathname.endsWith('version.json')?JSON.stringify({version}):u.pathname.endsWith('release.json')?JSON.stringify({version,channel}):u.pathname.endsWith('/assets/maps/detail-index.json')?fs.readFileSync(new URL('../assets/maps/detail-index.json',import.meta.url),'utf8'):u.pathname.endsWith('/data/plans.json')?JSON.stringify([{artwork:'assets/plans/p1.webp',lessons:[{artwork:'assets/lessons/p1-d01.webp'},{artwork:'assets/lessons/p1-d01.webp'}]}]):u.pathname.endsWith('/index.html')||u.href===scope?`Offline Bible · ${APP_VERSION}`:u.pathname.endsWith('/js/environment.js')?`APP_VERSION = '${APP_VERSION}'`:'asset',{status:fail&&u.pathname.endsWith('app.js')?503:200});}});async function event(name,extra={}){let pending;handlers[name]({...extra,waitUntil:p=>pending=p,respondWith:p=>pending=p});return pending;}return {storage,scope,event,cache,reports,fail:()=>fail=true,setVersion:v=>version=v,setChannel:v=>channel=v,skip:()=>skip,claimed:()=>claimed};}
test('numeric release comparisons',()=>{assert.equal(compareVersions('2.6.10','2.6.9'),1);assert.equal(compareVersions('2.6.9','2.6.10'),-1);assert.equal(compareVersions(APP_VERSION,APP_VERSION),0);});
test('install waits, activation only removes scoped old app caches',async()=>{const h=harness();for(const k of ['nightlamp-2.6.9','nl-original-step-v1','nl-tyndale-study-v1','nightlamp-app:https://example.test/other/:1','nightlamp-app:'+h.scope+':2.6.9'])h.cache(k);await h.event('install');assert.equal(h.skip(),0);assert.ok(h.storage.get('nightlamp-app:'+h.scope+':'+APP_VERSION).has(h.scope+'js/updates.js'));await h.event('message',{data:{type:'SKIP_WAITING'}});assert.equal(h.skip(),1);await h.event('activate');assert.equal(h.claimed(),1);assert.ok(!h.storage.has('nightlamp-app:'+h.scope+':2.6.9'));for(const k of ['nightlamp-2.6.9','nl-original-step-v1','nl-tyndale-study-v1','nightlamp-app:https://example.test/other/:1'])assert.ok(h.storage.has(k));});
test('failed download does not modify active cache',async()=>{const h=harness();await h.event('install');const key='nightlamp-app:'+h.scope+':'+APP_VERSION;const before=h.storage.get(key).get(h.scope+'js/app.js');h.fail();await assert.rejects(h.event('install'));assert.equal(h.storage.get(key).get(h.scope+'js/app.js'),before);let result;await h.event('message',{data:{type:'REPAIR_CACHE'},ports:[{postMessage:r=>result=r}]});assert.equal(result.ok,false);assert.equal(h.storage.get(key).get(h.scope+'js/app.js'),before);});
test('release channel mismatch rejects install before cache activation',async()=>{const h=harness();h.setChannel('staging');await assert.rejects(h.event('install'),/Release channel mismatch/);assert.ok(!h.storage.has('nightlamp-app:'+h.scope+':'+APP_VERSION));});
test('version mismatch rejects install and metadata bypasses cache',async()=>{const h=harness();await h.event('install');h.setVersion('99.0.0');await assert.rejects(h.event('install'));const response=await h.event('fetch',{request:new Request(h.scope+'version.json')});assert.equal((await response.json()).version,'99.0.0');});
test('repair success and offline shell lookup',async()=>{const h=harness();await h.event('install');let result;await h.event('message',{data:{type:'REPAIR_CACHE'},ports:[{postMessage:r=>result=r}]});assert.equal(result.ok,true);const response=await h.event('fetch',{request:{url:h.scope+'index.html?fresh=1',method:'GET',mode:'navigate'}});assert.equal(await response.text(),`Offline Bible · ${APP_VERSION}`);});

test('service worker reports its release channel with its version',async()=>{const h=harness();let payload;const worker=h.event;const handlers={};const source=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');const self={registration:{scope:h.scope},location:{href:h.scope+'sw.js'},addEventListener:(n,f)=>handlers[n]=f};vm.runInNewContext(source,{self,caches:{},URL,Request,Response,console,fetch:async()=>new Response('asset')});handlers.message({data:{type:'GET_VERSION'},ports:[{postMessage:v=>payload=v}]});assert.equal(payload.version,APP_VERSION);assert.equal(payload.channel,'production');});
test('custom lesson artwork is included in offline release cache',async()=>{const h=harness();await h.event('install');const cache=h.storage.get('nightlamp-app:'+h.scope+':'+APP_VERSION);assert.ok(cache.has(h.scope+'assets/lessons/p1-d01.webp'));});

test('all thirty daily backgrounds and the reading clock are cached offline',async()=>{
 const h=harness();await h.event('install');const cache=h.storage.get('nightlamp-app:'+h.scope+':'+APP_VERSION);
 assert.ok(cache.has(h.scope+'js/reading-session.js'));
 for(let day=1;day<=30;day++)assert.ok(cache.has(h.scope+`assets/journey/day-${String(day).padStart(2,'0')}.webp`));
});

import {waitForController} from '../js/updates.js';
test('activation waits for new controlling worker even without controllerchange',async()=>{const old={version:'2.7.5'},next={version:APP_VERSION},sw={controller:old};let calls=0;const version=await waitForController(sw,APP_VERSION,{timeout:100,interval:1,request:async w=>{if(++calls===1)sw.controller=next;return {version:w.version};}});assert.equal(version,APP_VERSION);assert.ok(calls>=2);});
test('already activated worker is accepted and stale worker times out',async()=>{const request=async w=>({version:w.version});assert.equal(await waitForController({controller:{version:APP_VERSION}},APP_VERSION,{timeout:50,interval:1,request}),APP_VERSION);await assert.rejects(waitForController({controller:{version:'2.7.5'}},APP_VERSION,{timeout:10,interval:1,request}),/Activation not confirmed/);});

test('production worker cannot install under staging project scope',async()=>{const h=harness('https://example.test/Nightlamp-Bible-Staging/');await assert.rejects(h.event('install'),/cannot install at staging path/);});
test('offline geography modules, data and imagery cached',async()=>{const h=harness();await h.event('install');const c=h.storage.get('nightlamp-app:'+h.scope+':'+APP_VERSION);for(const p of ['data/study/manifest.json','js/geography.js','js/geography-references.js','data/atlas/reference-places.json','js/geography-stories.js','js/atlas.js','data/atlas/places.json','data/atlas/world.json','data/atlas/names.json','assets/maps/terrain.webp','js/map-engine.js','data/atlas/map-vectors.json','data/atlas/territories-joshua.json','assets/maps/detail-index.json','assets/maps/parchment.webp'])assert.ok(c.has(h.scope+p),p)});

test('every indexed terrain tile is included in offline cache',async()=>{const h=harness();await h.event('install');const c=h.storage.get('nightlamp-app:'+h.scope+':'+APP_VERSION);for(const t of JSON.parse(fs.readFileSync(new URL('../assets/maps/detail-index.json',import.meta.url))))assert.ok(c.has(h.scope+t.file),t.file);});

test('progress reports completed response bodies and actual cache writes with stable totals',async()=>{
 const h=harness();await h.event('install');const r=h.reports;
 assert.deepEqual([...new Set(r.map(p=>p.stage))],['preparing','downloading','verifying','installing','complete']);
 for(const stage of ['downloading','installing']){
  const counts=r.filter(p=>p.stage===stage);const total=counts[0].total;
  assert.ok(total>300);assert.ok(counts.every(p=>p.total===total));assert.equal(counts.at(-1).done,total);
  for(let i=1;i<counts.length;i++)assert.equal(counts[i].done,counts[i-1].done+1);
 }
 const c=h.storage.get('nightlamp-app:'+h.scope+':'+APP_VERSION);
 for(const file of ['js/lexicon.js','data/lexicon/index.json.gz','data/study/dictionary-index.json.gz','data/study/dict-A.json.gz','data/lexicon/w.json.gz','data/lexicon/WORDNET-LICENSE.txt'])assert.ok(c.has(h.scope+file),file);
});
test('progress percentages are independent and errors do not claim completion',async()=>{
 assert.deepEqual(progressModel({stage:'downloading',done:62,total:100}),{label:'Downloading files — 62%',download:62,install:null,count:'62 / 100 files',active:true});
 const model=progressModel({stage:'installing',done:82,total:100});assert.equal(model.install,82);assert.equal(model.download,100);
 assert.equal(progressModel({stage:'verifying',done:100,total:100}).install,null);
 const h=harness();h.fail();await assert.rejects(h.event('install'));assert.equal(h.reports.at(-1).stage,'error');assert.ok(!h.reports.some(p=>p.stage==='complete'));
});

test('byte-identical prior cache assets are linked instead of duplicated, and retained for offline use',async()=>{
 const h=harness();const oldKey='nightlamp-app:'+h.scope+':2.8.3';
 await h.cache(oldKey).put(h.scope+'assets/logo.png',new Response('asset'));
 await h.event('install');
 const current=h.storage.get('nightlamp-app:'+h.scope+':'+APP_VERSION);
 assert.ok(!current.has(h.scope+'assets/logo.png'));
 const links=await current.get(h.scope+'__nl_cache_links__.json').clone().json();
 assert.deepEqual(links[h.scope+'assets/logo.png'],[oldKey,h.scope+'assets/logo.png']);
 await h.event('activate');assert.ok(h.storage.has(oldKey));
 const r=await h.event('fetch',{request:new Request(h.scope+'assets/logo.png')});assert.equal(await r.text(),'asset');
});

test('large cached text is compressed and transparently readable',async()=>{
 const scope='https://example.test/Nightlamp-Bible/';
 const self={registration:{scope},addEventListener(){}};
 const payload='A test verse. '.repeat(1600);
 const ctx=vm.createContext({self,URL,Response,Headers,Blob,CompressionStream,DecompressionStream});
 const result=await vm.runInContext(source+'\n(async()=>{const r=await packed('+JSON.stringify(scope+'data/test.xml')+',new Response('+JSON.stringify(payload)+'));return {size:(await r.clone().arrayBuffer()).byteLength,text:await unpacked(r).text()};})()',ctx);
 assert.ok(result.size<payload.length/4);assert.equal(result.text,payload);
});
