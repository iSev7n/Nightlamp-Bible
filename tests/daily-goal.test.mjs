import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {icon} from '../js/design-system.js';
import {streakEvolution} from '../js/streak-evolution.js';
import {lifetimeCompletion} from '../js/reading-activity.js';
const source=fs.readFileSync(new URL('../js/journey.js',import.meta.url),'utf8');
function fixture(){
 const day={refs:{},seconds:0,goal:10,done:false},celebrations=[];
 const refs=Array.from({length:12},(_,i)=>`Genesis|1|${i+1}`);
 const s={prefs:{quietMode:false,goalCelebration:true},days:{today:day},special:{},read:{},cycle:{},translations:{},best:0,rounds:0};
 const context={s,refs,refSet:new Set(refs),key:v=>`Genesis|1|${v.verse}`,today:()=>day,date:()=> 'today',streak:()=>1,ctx:{translation:()=> 'KJV'},celebrateLessonDay:(...a)=>celebrations.push(a),unlock(){},save(){},updateScrollProgress(){}};
 const rows=refs.map(key=>({dataset:{key},classList:new Set()}));
 Object.assign(context,{page:'bible',traditional:new Set(),stopReading(){},$:()=>({querySelectorAll:()=>rows}),rows});
 vm.createContext(context);
 vm.runInContext(source.slice(source.indexOf('    function record(v,'),source.indexOf('    function planProgress('))+';this.record=record;',context);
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

test('opening Word by Word Highlight credits and tints only its verse, with no save required',()=>{
 const f=fixture(), dialog=Object.assign(new EventTarget(),{open:true});
 for(let verse=1;verse<=9;verse++)f.record({verse});
 f.highlightOpened({verse:10},dialog);
 f.highlightOpened({verse:10},dialog);
 assert.equal(Object.keys(f.day.refs).length,10);
 assert.equal(Object.keys(f.s.read).length,10);
 assert.deepEqual(f.rows.filter(r=>r.classList.has('nl-read-today')).map(r=>r.dataset.key),['Genesis|1|10']);
 assert.equal(f.day.done,true);
 assert.equal(f.celebrations.length,0);
 dialog.dispatchEvent(new Event('close'));
 dialog.dispatchEvent(new Event('close'));
 assert.equal(f.celebrations.length,1);
});
test('Quiet Place and unopened highlight dialogs leave Journey untouched',()=>{
 const f=fixture();
 f.highlightOpened({verse:2},{open:false});
 f.s.prefs.quietMode=true;
 f.highlightOpened({verse:3},{open:true});
 assert.equal(f.traditional.size,0);
 assert.equal(Object.keys(f.day.refs).length,0);
});
test('activity shows completed plans, lifetime complete chapters and each daily count',()=>{
 for(const activityPeriod of [7,30]){
   const context={icon,streakEvolution,lifetimeCompletion,activityPeriod,books:['A'],canon:{A:{1:[1,2],2:[1,2]}},s:{read:{'A|1|1':true,'A|1|2':true,'A|2|1':true},cycle:{},days:{'2026-01-31':{refs:{a:true,b:true}}},best:1,rounds:0,seconds:0},streak:()=>1,btn:()=>'',date:()=> '2026-01-31',shift:(d,i)=>new Date(Date.parse(d)+86400000*i).toISOString().slice(0,10)};
   vm.createContext(context);
   vm.runInContext(source.slice(source.indexOf('function metricIcon('),source.indexOf('export async function initJourney'))+source.slice(source.indexOf('    function activityCards('),source.indexOf('    function journey()')),context);
   const html=context.activityCards({active:1,unique:3,plans:[{},{}]});
   assert.ok(html.includes('<strong>1</strong><small>Chapters read'));
   assert.ok(html.includes('<strong>2</strong><small>Plans completed'));
   assert.ok(html.includes('data-days="'+activityPeriod+'"'));
   assert.ok(!html.includes('nl-chart-scroll'));
   const badges=Array.from(html.matchAll(/class="nl-metric-icon"[^>]*>(.*?)<\/span>/g),m=>m[1]);
   assert.equal(new Set(badges).size,8);
   assert.deepEqual(badges,['flame','trophy','clock','calendarCheck','bookmark','dictionary','clipboardCheck','book'].map(icon));
   assert.ok(!badges.includes(icon('close')));
   assert.ok(source.includes("renderStreakCard({count, best:s.best"));
   assert.ok(html.includes("<strong>0</strong><small>Books completed"));
   assert.ok(html.includes(context.metricIcon('flame','#ffa379')));
   const counts=Array.from(html.matchAll(/class="nl-chart-count">([0-9]+)/g),m=>Number(m[1]));
   assert.deepEqual(counts,[...Array(activityPeriod-1).fill(0),2]);
 }
});
