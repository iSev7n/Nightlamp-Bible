import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dictionaryHeadword,dictionaryPreview} from '../js/study-library.js';
const load=n=>JSON.parse(readFileSync(new URL('../data/study/'+n,import.meta.url),'utf8'));
const index=load('dictionary-index.json');
function preview(word){const row=dictionaryHeadword(index,word);return row?dictionaryPreview(load('dict-'+row[1]+'.json')[row[2]]):null;}
test('Day returns the real dictionary paragraph, case insensitive',()=>{const p=preview('DAY');assert.equal(p.title,'Day');assert.match(p.text,/Most literally, a period of time/);assert.match(p.text,/Hebrew day began in the evening/);});
test('God uses a labeled qualified headword, not God-Fearer',()=>{const p=preview('God');assert.equal(p.title,'God, Being and Attributes of');assert(p.text.length>20);});
test('No substring guess for an unknown word',()=>{assert.equal(preview('zzunknownzz'),null);assert.equal(dictionaryHeadword([['Daybreak','D',0]],'day'),null);assert.equal(dictionaryPreview({title:'Empty',blocks:[['h1','Empty']]}),null);});
