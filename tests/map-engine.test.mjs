import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MAP_LAYERS,visibleTiles,detailLevel,zoomAt,longitudeFactor,clampZoom,attachMapGestures,loadMapLayer} from '../js/map-engine.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const tiles=read('assets/maps/detail-index.json');
test('three distinct detail levels with real, local, nonempty images',()=>{
 assert.equal(tiles.length,124);assert.deepEqual([...new Set(tiles.map(t=>t.z))].sort((a,b)=>a-b),[8,10,12]);
 const files=new Set();for(const t of tiles){assert.match(t.file,/^assets\/maps\/detail\/\d+-\d+-\d+\.webp$/);assert.ok(!files.has(t.file));files.add(t.file);assert.equal(fs.statSync(new URL('../'+t.file,import.meta.url)).size,t.size);assert.ok(t.bounds[0]<t.bounds[2]&&t.bounds[1]<t.bounds[3]);}
 assert.equal(detailLevel(80),8);assert.equal(detailLevel(250),10);assert.equal(detailLevel(1000),12);
 assert.ok(visibleTiles(tiles,[35.23,31.78],1000,393,300).some(t=>t.z===12));assert.ok(visibleTiles(tiles,[35.55,32.82],1000,393,300).some(t=>t.z===12));assert.equal(visibleTiles(tiles,[5,44],1000,393,300).length,0);
});
test('territory layer has twelve attributed schematic paths, valid coordinates, Joshua references',()=>{
 const t=read('data/atlas/territories-joshua.json');assert.equal(t.territories.length,12);assert.match(t.license,/by-sa\/3.0/);assert.ok(t.controlRmsKm<5);assert.match(t.note,/schematic/);
 const canon=read('data/canon.json');for(const p of t.territories){assert.match(p.reference,/Joshua/);const chapter=Number(p.reference.match(/Joshua (\d+)/)[1]);const verse=Number(p.reference.match(/:(\d+)/)?.[1]??1);assert.ok(canon.Joshua[chapter].includes(verse));for(const ring of p.rings){assert.deepEqual(ring[0],ring.at(-1));for(const [x,y] of ring)assert.ok(x>30&&x<40&&y>27&&y<36)}}
});
test('zoom keeps anchor geographic point stationary and clamps extremes',()=>{
 const v={center:[35.2,31.75],scale:400},w=393,h=300,x=110,y=120;const read=(a)=>[a.center[0]+(x-w/2)/(a.scale*longitudeFactor(a.center[1])),a.center[1]-(y-h/2)/a.scale];const n=zoomAt(v,2,x,y,w,h);for(let i=0;i<2;i++)assert.ok(Math.abs(read(n)[i]-read(v)[i])<1e-10);assert.equal(clampZoom(1),8);assert.equal(clampZoom(1e6),6000);
});
test('pinch zoom and pan use two touch pointers, no accidental location tap',()=>{
 const canvas={clientWidth:393,clientHeight:300,getBoundingClientRect:()=>({left:0,top:0}),setPointerCapture(){}};let view={center:[35.2,31.75],scale:300},taps=0;
 attachMapGestures(canvas,{getView:()=>view,setView:v=>view=v,onTap:()=>taps++});
 const e=(id,x,y)=>({pointerId:id,clientX:x,clientY:y});canvas.onpointerdown(e(1,120,150));canvas.onpointerdown(e(2,220,150));canvas.onpointermove(e(2,320,150));assert.equal(view.scale,600);canvas.onpointerup(e(2,320,150));canvas.onpointerup(e(1,120,150));assert.equal(taps,0);canvas.onpointerdown(e(3,50,50));canvas.onpointerup(e(3,50,50));assert.equal(taps,1);
});
test('previous Land Cover preference migrates without touching other settings',()=>{const old=globalThis.localStorage;try{globalThis.localStorage={getItem:()=> 'land-cover'};assert.equal(loadMapLayer(),'territories');assert.deepEqual(Object.keys(MAP_LAYERS),['terrain','territories','parchment','outline'])}finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old}});
