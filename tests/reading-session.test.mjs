import test from 'node:test';
import assert from 'node:assert/strict';
import {ReaderPace,ReadingSession,readingSeconds,readingTarget,visibleVerse,dailyArtworkIndex} from '../js/reading-session.js';
test('selection targets a single verse, and free reading skips credited references',()=>{
 const rows=[1,2,3].map(n=>({dataset:{key:'John|1|'+n},classList:new Set()}));
 let selected=2;
 rows.forEach((r,i)=>r.classList={contains:()=>i===selected});
 const done=new Set();
 assert.equal(readingTarget(rows,done),rows[2]);
 done.add(rows[2].dataset.key);
 assert.equal(readingTarget(rows,done),null);
 selected=-1;
 assert.equal(readingTarget(rows,done),rows[0]);
 done.add(rows[0].dataset.key);
 assert.equal(readingTarget(rows,done),rows[1]);
});
test('a verse requires sustained reading and a new verse starts a fresh clock',()=>{
 const s=new ReadingSession();
 assert.equal(s.tick('a','Short verse',1000),false);
 assert.equal(s.tick('a','Short verse',2000),false);
 assert.equal(s.tick('a','Short verse',2999),false);
 assert.equal(s.tick('a','Short verse',3000),true);
 assert.equal(s.tick('b','Short verse',5000),false);
 assert.equal(s.tick('c','Short verse',6000),false);
});
test('hidden intervals and explicit pauses cannot credit reading',()=>{
 const s=new ReadingSession();s.tick('a','text',1000);s.tick('a','text',2000);
 assert.equal(s.tick('a','text',10000),false);assert.equal(s.elapsed,0);
 s.reset();assert.equal(s.tick('a','text',11000),false);
 assert.equal(readingSeconds('word '.repeat(80)),20);
});
test('viewport clips against both reader edges',()=>{
 const v={top:100,bottom:400};
 assert.equal(visibleVerse({top:90,bottom:190,height:100},v),true);
 assert.equal(visibleVerse({top:380,bottom:480,height:100},v),false);
 assert.equal(visibleVerse({top:0,bottom:90,height:90},v),false);
});
test('local dates rotate all 30 images and survive month and year boundaries',()=>{
 const dates=Array.from({length:31},(_,i)=>new Date(2026,11,20+i,12));
 const indices=dates.map(dailyArtworkIndex);
 assert.equal(new Set(indices.slice(0,30)).size,30);assert.equal(indices[0],indices[30]);
 assert.equal(dailyArtworkIndex(new Date(2026,11,20,0)),dailyArtworkIndex(new Date(2026,11,20,23)));
});

const rowsAt = (n,count=24)=>[n,n+1,n+2].map(i=>({
 dataset:{key:String(i)},classList:{contains:()=>false},
 querySelector:()=>({textContent:'word '.repeat(count)})
}));
test('three sustained forward pauses adapt Bible pace without changing Scroll',()=>{
 const pace=new ReaderPace();
 for(let i=0;i<4;i++){
   for(let j=0;j<3;j++)pace.observe(rowsAt(i),4000*i+1000*j,4000*i-900);
   assert.equal(pace.wpm,i<3?240:360);
 }
 const session=new ReadingSession(),text='word '.repeat(24);
 for(let t=0;t<=4000;t+=1000)assert.equal(session.tick('a',text,t,pace.wpm),t===4000);
 assert.equal(readingSeconds(text),6);
 for(let i=4;i<8;i++){
   for(let j=0;j<5;j++)pace.observe(rowsAt(i),6000*i+1000*j,6000*i-900);
 }
 assert.equal(pace.wpm,240);
});
test('rapid movement, interrupted reading and non-overlapping jumps cannot train pace',()=>{
 const pace=new ReaderPace();
 for(let i=0;i<10;i++)pace.observe(rowsAt(i),4000*i,4000*i-900);
 for(let i=10;i<20;i++){
   for(let j=0;j<3;j++)pace.observe(rowsAt(i*5),4000*i+j*1000,4000*i-900);
 }
 pace.interrupt();
 assert.equal(pace.samples.length,0);
 assert.equal(pace.wpm,240);
});
test('small adjustments preserve only time spent reading the same verse',()=>{
 const s=new ReadingSession();
 s.tick('a','short',0);s.tick('a','short',1000);s.pause(2000);
 assert.equal(s.tick('a','short',3000),false);
 assert.equal(s.elapsed,1);
 assert.equal(s.tick('a','short',4000),true);
 s.pause(5000);
 assert.equal(s.tick('b','short',6000),false);
 assert.equal(s.elapsed,0);
 s.tick('b','short',7000);s.pause(8000);
 assert.equal(s.tick('b','short',11000),false);
 assert.equal(s.elapsed,0);
});
