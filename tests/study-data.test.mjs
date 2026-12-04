import assert from 'node:assert/strict';
import { migrateStudyRows, sharedStudyKey, isSharedStudy } from '../js/study-data.js';
import { verseStyleKey } from '../js/providers.js';
import { TRANSLATIONS, translationStore } from '../js/translations.js';
const ref = {book:'Genesis',chapter:1,verse:2};
const legacy = [
 {...ref,key:'KJV|Genesis|1|2',translation:'KJV',bookmarked:true,note:'KJV note',noteType:'study',color:'gold',updatedAt:1},
 {...ref,key:'NIV|Genesis|1|2',translation:'NIV',note:'NIV note',noteType:'personal',color:'mint',bold:true,noteFavorite:true,updatedAt:2},
 {...ref,key:'ESV|Genesis|1|2',translation:'ESV',note:'NIV note',underline:true,color:'none',updatedAt:3}
];
const [row] = migrateStudyRows(legacy);
assert.equal(row.key,'SHARED|Genesis|1|2');
assert.ok(isSharedStudy(row));
assert.ok(row.bookmarked && row.bold && row.underline && row.noteFavorite);
assert.equal(row.color,'mint');
assert.match(row.note,/KJV note/); assert.match(row.note,/NIV note/);
assert.equal(row.note.match(/NIV note/g).length,1);
assert.equal(row.migrationSources.length,3);
assert.deepEqual(migrateStudyRows([...legacy,row]),[]);
assert.deepEqual(migrateStudyRows([...legacy,{...row,bookmarked:false,color:'none',note:''}]),[]);
assert.equal(migrateStudyRows([{...legacy[0],verse:3}])[0].verse,3);
assert.equal(TRANSLATIONS.length,24);
assert.equal(new Set(TRANSLATIONS.map(t=>t.store())).size,24);
assert.equal(new Set(TRANSLATIONS.map(t=>t.language)).size,12);
for(const t of TRANSLATIONS){assert.equal(verseStyleKey(t.id,'Genesis',1,2),sharedStudyKey('Genesis',1,2));assert.ok(translationStore(t.id));}
assert.equal(translationStore('NVI_ES'),translationStore('NVI-ES'));
assert.equal(translationStore('UNKNOWN'),null);
assert.equal(legacy[0].note,'KJV note');
console.log('PASS: shared keys for all 24 translations, legacy migration, conflicting notes/colors, formatting, original preservation, idempotence, cleared-state protection, translation registry.');
