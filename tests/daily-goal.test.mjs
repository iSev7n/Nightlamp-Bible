import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/journey.js',import.meta.url),'utf8');
function fixture(){
 const day={refs:{},seconds:0,goal:10,done:false},celebrations=[];
 const refs=Array.from({length:12},(_,i)=>`Genesis|1|${i+1}`);
 const s={prefs:{quietMode:false,goalCelebration:true},days:{today:day},special:{},read:{},cycle:{},translations:{},best:0,rounds:0};
 const context={s,refs,refSet:new Set(refs),key:v=>`Genesis|1|${v.verse}`,today:()=>day,date:()=> 'today',streak:()=>1,ctx:{translation:()=> 'KJV'},celebrateLessonDay:(...a)=>celebrations.push(a),unlock(){},save(){},updateScrollProgress(){}};
 vm.createContext(context);
 vm.runInContext(source.slice(source.indexOf('    function record(v) {'),source.indexOf('    function planProgress('))+';this.record=record;',context);
 return {...context,day,celebrations};
}
test('Bible and Scroll share distinct daily references and celebrate the tenth only once',()=>{
 const f=fixture();
 for(let i=1;i<=9;i++)f.record({verse:i});
 f.record({verse:1});assert.equal(Object.keys(f.day.refs).length,9);assert.equal(f.celebrations.length,0);
 f.record({verse:10});assert.equal(f.day.done,true);assert.equal(f.celebrations.length,1);
 f.record({verse:10});f.record({verse:11});assert.equal(f.celebrations.length,1);
});
test('quiet reading does not alter goals or progress; celebration can be muted separately',()=>{
 const f=fixture();f.s.prefs.quietMode=true;f.record({verse:1});assert.equal(Object.keys(f.s.read).length,0);
 f.s.prefs.quietMode=false;f.s.prefs.goalCelebration=false;
 for(let i=1;i<=10;i++)f.record({verse:i});
 assert.equal(f.day.done,true);assert.equal(f.celebrations.length,0);
});
