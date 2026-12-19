import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {lookupLexicon,lexiconMatches,normalizeWord} from '../js/lexicon.js';
const read=p=>JSON.parse(p==='stats.json'?fs.readFileSync(new URL('../data/lexicon/'+p,import.meta.url),'utf8'):gunzipSync(fs.readFileSync(new URL('../data/lexicon/'+p+'.gz',import.meta.url))));
const index=read('index.json'), stats=read('stats.json');
const load=async p=>p==='index.json'?index:read(p);
test('every dictionary headword and alias resolves to a nonempty source record',()=>{
 const rows=Object.fromEntries('abcdefghijklmnopqrstuvwxyz'.split('').flatMap(c=>Object.entries(read(c+'.json'))));
 assert.equal(Object.keys(rows).length,stats.headwords);
 for(const head of index.heads){assert.ok(rows[head]?.modern.length||rows[head]?.historical.length,head);}
 for(const [word,heads] of Object.entries(index.aliases))for(const head of heads)assert.ok(rows[head],word+' -> '+head);
 assert.equal(stats.translations,13);assert.ok(stats.wordnetHeadwords>14000);assert.ok(stats.websterHeadwords>15000);
});
test('previously missing biblical vocabulary has real modern or older definitions',async()=>{
 for(const word of ['forbearance','steadfast','contrite','diligent','meek','reconcile','begat','peradventure','charity']){
  const result=await lookupLexicon(word,load);assert.ok(result.length,word);assert.ok(result.some(x=>x.modern.length||x.historical.length),word);
 }
 const f=(await lookupLexicon('Forbearance',load))[0];
 assert.ok(f.historical.some(x=>/patience/i.test(x)));assert.ok(f.modern.length);
 const charity=(await lookupLexicon('CHARITY',load))[0];
 assert.match(charity.historical[0],/love/i);
});
test('verified irregular forms and conservative alternatives work without substring matching',async()=>{
 assert.ok(lexiconMatches(index,'BEGAT').includes('beget'));
 assert.ok(lexiconMatches(index,'reconciled').includes('reconcile'));
 assert.ok(lexiconMatches(index,'loveth').includes('love'));
 assert.deepEqual(await lookupLexicon('notarealheadwordzz',load),[]);
 assert.deepEqual(lexiconMatches(index,'constructor'),index.heads.includes('constructor')?['constructor']:[]);
 assert.equal(normalizeWord('  GOD’S  '),"god's");
});
test('long press and Study share the unified lookup, Reader only keeps share and copy in its menu',()=>{
 const text=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.match(text('js/word-study.js'),/unifiedDictionaryWord\(word\)/);
 assert.match(text('js/study-library.js'),/lookupLexicon\(word\).*lookupDictionaryWord\(word\)/s);
 assert.match(text('js/journey.js'),/wordActions\(v,translation,wordIndex\)/);
 assert.doesNotMatch(text('index.html'),/id="(?:copyBtn|verseMapBtn)"/);
 assert.match(text('js/refinement.js'),/data-share-copy/);
 assert.match(text('js/source-credits.js'),/Open English WordNet 2025/);
 assert.match(text('js/source-credits.js'),/Webster’s Revised Unabridged Dictionary/);
});
