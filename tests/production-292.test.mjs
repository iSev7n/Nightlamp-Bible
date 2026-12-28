import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TRANSLATIONS} from '../js/translations.js';
import {voices} from '../js/natural.js';
import {audioDefaults,createAudioController} from '../js/audio.js';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('production translation files and stores are distinct and available offline',()=>{
 const sw=read('sw.js');
 for(const [id,lang,total] of [['UBG','pl',31102],['VDC','ro',31102],['SFB15','sv',31153],['IRVHIN','hi',31104]]){
  const t=TRANSLATIONS.find(t=>t.id===id);
  assert.equal(t.lang,lang);assert.ok(sw.includes(t.xml));
  const xml=read(t.xml);
  assert.equal(xml.match(/<b id=/g).length,66);
  assert.equal(xml.match(/<c n=/g).length,1189);
  assert.equal(xml.match(/<v n=/g).length,total);
  assert.equal(t.store(),lang+'_'+id.toLowerCase()+'_verses');
 }
});
test('English AI voices are opt-in and other languages retain device speech',()=>{
 assert.equal(audioDefaults.narrator,'');
 assert.deepEqual(Object.keys(voices).sort(),['af_heart','am_michael','bf_emma','bm_george']);
 let spoken=[];
 const controller=createAudioController({engine:{speak:u=>spoken.push(u),cancel(){}},Utterance:class{constructor(text){this.text=text}},prefs:()=>({...audioDefaults,narrator:'am_michael'})});
 const rows=[1,2,3].map(verse=>({book:'John',chapter:3,verse,text:'Werset '+verse}));
 controller.start(rows,'UBG',{scroll:true});
 assert.equal(spoken[0].lang,'pl');
 controller.retarget(rows[1],true,rows.slice(1));
 spoken[0].onend();assert.equal(controller.session.index,0);
 spoken[1].onend();assert.equal(spoken[2].text,'Werset 3');
 controller.stop();
});
