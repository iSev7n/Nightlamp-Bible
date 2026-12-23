import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nativeClipboardFeedback,copyScriptureText} from '../js/refinement.js';
import {APP_ENV,APP_VERSION,scopedName} from '../js/environment.js';
import {DB_NAME,DB_VERSION} from '../js/db.js';
import {READER_POSITION_KEY} from '../js/reader-position.js';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const android={userAgent:'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/142.0.0.0 Mobile Safari/537.36'};
test('Android clipboard writes once without a duplicate app success notification',async()=>{
 const writes=[],notices=[],after=[];
 const nav={...android,clipboard:{writeText:async t=>writes.push(t)}};
 await copyScriptureText('Genesis 1:1 (KJV)',t=>notices.push(t),'Copied verse.',()=>after.push('close'),nav);
 assert.deepEqual(writes,['Genesis 1:1 (KJV)']);
 assert.deepEqual(notices,[]);
 assert.deepEqual(after,['close']);
 assert.equal(nativeClipboardFeedback({userAgentData:{platform:'Android'}}),true);
 assert.equal(nativeClipboardFeedback({userAgent:'SamsungBrowser/28 Android 17'}),true);
});
test('desktop and iOS still get a single Nightlamp success message',async()=>{
 for(const platform of ['Windows','macOS','iOS','Linux']){
  const writes=[],notices=[];
  await copyScriptureText('Verse',t=>notices.push(t),'Copied verse.',undefined,{userAgentData:{platform},clipboard:{writeText:async t=>writes.push(t)}});
  assert.deepEqual(writes,['Verse']);assert.deepEqual(notices,['Copied verse.']);
 }
});
test('failed clipboard writes do not close the dialog or announce success',async()=>{
 for(const nav of [android,{userAgent:'Desktop'}]){
  let closed=false;const notices=[];
  await assert.rejects(copyScriptureText('Verse',t=>notices.push(t),'Copied',()=>{closed=true},{...nav,clipboard:{writeText:async()=>{throw Error('Denied')}}}),/Denied/);
  assert.equal(closed,false);assert.deepEqual(notices,[]);
 }
});
test('all direct Scripture copy routes use the shared single-feedback helper',()=>{
 const refinement=read('js/refinement.js'),journey=read('js/journey.js');
 assert.equal((refinement.match(/clipboard\.writeText/g)||[]).length,1);
 assert.doesNotMatch(journey,/clipboard\.writeText/);
 assert.equal((journey.match(/await copyScriptureText\(/g)||[]).length,2);
 assert.match(refinement,/await copyScriptureText\(text,notice,'Copied verse\.',\(\)=>d.close\(\)\)/);
 assert.match(refinement,/catch\{notice\('Clipboard permission blocked\.'\)/);
});
test('production storage identifiers and backup version remain compatible',()=>{
 assert.equal(APP_ENV,'production');assert.equal(APP_VERSION,'2.9.1');
 assert.equal(DB_NAME,'nightlamp_bible');assert.equal(DB_VERSION,4);
 assert.equal(READER_POSITION_KEY,'nightlamp-reader-position-v1');
 assert.equal(scopedName('nl-original-step-v1'),'nl-original-step-v1');
 assert.equal(scopedName('nl-tyndale-study-v1'),'nl-tyndale-study-v1');
 assert.match(read('js/journey.js'),/backupVersion: 2/);
 assert.match(read('js/journey.js'),/loadSetting\(db, 'journey-v2'\)/);
 assert.match(read('js/map-engine.js'),/scopedName\('nightlamp-geography-layer'\)/);
});
