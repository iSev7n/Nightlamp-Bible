import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stories} from '../js/geography-stories.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const source=read('data/atlas/reference-places.json');
const places=new Map([...read('data/atlas/places.json'),...source].map(p=>[p.id,p]));
const canon=read('data/canon.json');
test('curated journey references resolve to actual place records and canonical verses',()=>{
 assert.equal(Object.keys(stories).length,26);
 for(const [ref,s] of Object.entries(stories)){
 const [b,c]=ref.split('|');
 for(const [a,z,id,title,desc,order] of s.events){
 assert.ok(places.has(id),ref+' '+id);assert.ok(canon[b]?.[c].includes(a)&&canon[b]?.[c].includes(z),ref+' '+a+'-'+z);
 assert.ok(title&&desc&&z>=a);
 for(const site of places.get(id).c){assert.ok(Number.isFinite(site[1])&&Number.isFinite(site[2]));assert.ok(Math.abs(site[1])<=180&&Math.abs(site[2])<=90)}
 }
 }
});
test('geography remains reachable from Study and Scroll, not Reader toolbar',()=>{
 const text=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.doesNotMatch(text('index.html'),/id="verseMapBtn"/);
 assert.doesNotMatch(text('js/app.js'),/verseMapBtn/);
 assert.match(text('js/journey.js'),/a === 'geography'/);
 assert.match(text('js/study-library.js'),/renderGeography\(content/);
});

import {chapterReferences,resolveStoryPlace,eventMatches} from '../js/geography-references.js';
test('source-specific references are canonical and geographically scoped',()=>{
 assert.equal(source.length,1285);
 assert.equal(source.reduce((n,p)=>n+p.refs.length,0),8742);
 for(const p of source)for(const [b,c,v] of p.refs)assert.ok(canon[b]?.[c]?.includes(v),p.id+' '+b+' '+c+':'+v);
 const ruth=chapterReferences(source,'Ruth',1);
 const moab=ruth.find(x=>x.p.id==='ob:aa0b1d6');
 assert.ok(moab);assert.equal(moab.p.c[0][4],'representative point');
 assert.ok(moab.refs.some(r=>r[2]===1));assert.equal(ruth.some(x=>x.p.id==='ob:a6c0a5f'),false);
 assert.equal(ruth.some(x=>x.p.id==='ob:a308715'),false);
 assert.equal(resolveStoryPlace('Bethlehem@Gen.35.16-Jhn','Matthew',2,1,12,source,places).id,'ob:a112427');
 assert.equal(eventMatches({mentions:moab.refs},3),false);
});
test('study credit icon removed, shared SVGs have intrinsic dimensions',()=>{
 const text=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.doesNotMatch(text('js/study-library.js'),/creditButton\(/);
 assert.match(text('js/design-system.js'),/svg width="18" height="18"/);
});
