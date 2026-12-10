import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeReaderPosition,readReaderPosition,writeReaderPosition,visibleReaderPosition,restoreReaderPosition} from '../js/reader-position.js';
const chapters={Genesis:50,John:21};
const position={book:'John',chapter:4,verse:16,offset:20,updatedAt:null};
function reader(scroll=0,verses=[15,16,17,18]){
 const c={scrollTop:scroll,clientHeight:100,clientTop:0,getClientRects:()=>[{}],getBoundingClientRect:()=>({top:50}),querySelectorAll:()=>rows};
 const rows=verses.map((v,i)=>({dataset:{key:`John|4|${v}`},getBoundingClientRect:()=>({top:50+i*80-c.scrollTop,bottom:130+i*80-c.scrollTop,height:80})}));return c;
}
test('valid saved location round trips; invalid and older missing records are safe',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(readReaderPosition(storage,chapters),null);assert.equal(writeReaderPosition(storage,position),true);assert.deepEqual(readReaderPosition(storage,chapters),position);
 for(const bad of [{...position,book:'Missing'},{...position,chapter:22},{...position,verse:0}])assert.equal(normalizeReaderPosition(bad,chapters),null);
});
test('capture visible verse and restore its exact offset',()=>{
 const c=reader(100),p=visibleReaderPosition(c,'John',4);assert.equal(p.verse,16);assert.equal(p.offset,20);
 const reopened=reader();assert.equal(restoreReaderPosition(reopened,p),true);assert.equal(reopened.scrollTop,100);
});
test('hidden reader or mismatched chapter cannot overwrite location',()=>{
 const c=reader(100);c.clientHeight=0;assert.equal(visibleReaderPosition(c,'John',4),null);c.clientHeight=100;assert.equal(visibleReaderPosition(c,'Genesis',1),null);
});
test('missing verse in another translation uses next available verse',()=>{
 const c=reader(0,[15,17,18]);assert.equal(restoreReaderPosition(c,position),true);assert.equal(c.scrollTop,100);
});
test('storage denial does not crash reader',()=>{const storage={getItem(){throw Error()},setItem(){throw Error()}};assert.equal(readReaderPosition(storage,chapters),null);assert.equal(writeReaderPosition(storage,position),false);});
