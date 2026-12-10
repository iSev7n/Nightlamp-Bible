import test from 'node:test';
import assert from 'node:assert/strict';
import {snapDirection,dragOffset} from '../js/scroll-gesture.js';
test('slow drag commits at 25 percent in either direction',()=>{assert.equal(snapDirection(-150,0,600),1);assert.equal(snapDirection(150,0,600),-1);assert.equal(snapDirection(-149,0,600),0);});
test('quick flick, reverse velocity and accidental movement',()=>{assert.equal(snapDirection(-40,-.8,600),1);assert.equal(snapDirection(40,.8,600),-1);assert.equal(snapDirection(-40,.8,600),0);assert.equal(snapDirection(-10,-2,600),0);});
test('one page maximum and elastic boundaries',()=>{assert.equal(dragOffset(-900,600,true),-600);assert.equal(dragOffset(70,600,true),70);assert.equal(dragOffset(100,600,false),28.000000000000004);assert.equal(dragOffset(-900,600,false),-108);});

test('pointer lifecycle: tracks, cancels, commits once, respects dialog and disposes',async()=>{
 const {attachScrollGesture}=await import('../js/scroll-gesture.js');
 globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.matchMedia=()=>({matches:true});
 const classes=new Set(),handlers=new Map(),card={offsetHeight:200,style:{}},preview={style:{}},commits=[];let captured=false,allow=true;
 const stage={clientHeight:600,firstElementChild:card,classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k),contains:k=>classes.has(k),add:(...ks)=>ks.forEach(k=>classes.add(k)),remove:(...ks)=>ks.forEach(k=>classes.delete(k))},addEventListener:(k,f)=>handlers.set(k,f),removeEventListener:k=>handlers.delete(k),setPointerCapture:()=>captured=true,hasPointerCapture:()=>captured,releasePointerCapture:()=>captured=false};
 const dispose=attachScrollGesture(stage,{previews:new Map([[1,preview]]),canMove:d=>d===1,commit:d=>commits.push(d),allowed:()=>allow});
 const emit=(name,y,t,target={closest:()=>null})=>handlers.get(name)?.({pointerId:1,isPrimary:true,button:0,clientX:10,clientY:y,timeStamp:t,target,cancelable:true,preventDefault(){}});const tick=()=>new Promise(r=>setTimeout(r,10));
 emit('pointerdown',400,0);emit('pointermove',350,200);assert.equal(card.style.transform,'translate3d(0,-50px,0)');assert.equal(preview.style.visibility,'visible');emit('pointerup',350,400);await tick();assert.deepEqual(commits,[]);
 emit('pointerdown',400,500);emit('pointermove',200,800);emit('pointercancel',200,810);await tick();assert.deepEqual(commits,[]);
 emit('pointerdown',400,900);emit('pointermove',200,1200);
 // Touch implicitly captures the word first; transferring capture to stage bubbles a lost event from the word.
 emit('lostpointercapture',200,1201);assert.equal(card.style.transform,'translate3d(0,-200px,0)');
 emit('pointerup',200,1300);await tick();assert.deepEqual(commits,[1]);
 emit('pointerdown',400,1310);emit('pointermove',200,1320);emit('lostpointercapture',200,1321,stage);await tick();assert.deepEqual(commits,[1]);
 allow=false;emit('pointerdown',400,1400);emit('pointermove',100,1500);emit('pointerup',100,1600);await tick();assert.deepEqual(commits,[1]);dispose();assert.equal(handlers.size,0);
});

test('invalidated Firefox pointer release still settles and commits final boundary once',async()=>{
 const {attachScrollGesture}=await import('../js/scroll-gesture.js');
 globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.matchMedia=()=>({matches:true});
 const classes=new Set(),handlers=new Map(),card={offsetHeight:200,style:{}},edges=[];
 const stage={clientHeight:600,firstElementChild:card,classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k),contains:k=>classes.has(k),add:(...ks)=>ks.forEach(k=>classes.add(k)),remove:(...ks)=>ks.forEach(k=>classes.delete(k))},addEventListener:(k,f)=>handlers.set(k,f),removeEventListener:k=>handlers.delete(k),setPointerCapture(){},hasPointerCapture:()=>true,releasePointerCapture(){throw new DOMException('Invalid pointer id','NotFoundError');}};
 const dispose=attachScrollGesture(stage,{previews:new Map(),canMove:()=>false,commit:()=>assert.fail('unexpected commit'),boundary:d=>edges.push(d),allowed:()=>true});
 const emit=(name,y,t)=>handlers.get(name)?.({pointerId:1,isPrimary:true,button:0,clientX:10,clientY:y,timeStamp:t,target:{closest:()=>null},cancelable:true,preventDefault(){}});
 emit('pointerdown',400,0);emit('pointermove',200,100);emit('pointerup',200,120);emit('pointerup',200,121);await new Promise(r=>setTimeout(r,10));assert.deepEqual(edges,[1]);assert.equal(classes.has('nl-drag-active'),false);dispose();
});
