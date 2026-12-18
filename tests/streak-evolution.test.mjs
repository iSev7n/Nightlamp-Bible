import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {streakEvolution, flameSvg, flameScale, flameCluster, dayEmbers, evolutionStyle, renderStreakCard} from '../js/streak-evolution.js';
import {lifetimeCompletion} from '../js/reading-activity.js';
const source = fs.readFileSync(new URL('../js/journey.js',import.meta.url),'utf8');
const sw = fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');

test('weekly evolutions begin only at completed streak days, including the first requested colors', () => {
  for (const [day, level, name] of [[0,0,'First Light'],[1,0,'First Light'],[6,0,'First Light'],[7,1,'Blue Embers'],[13,1,'Blue Embers'],[14,2,'Golden Embers'],[20,2,'Golden Embers'],[21,3,'Rising Embers'],[28,4,'Violet Flame']]) {
    const e = streakEvolution(day);
    assert.equal(e.level, level);
    assert.equal(e.name, name);
    assert.equal(e.nextIn, 7-day%7);
    assert.equal(e.active, day>0);
  }
  assert.equal(streakEvolution(7).accent, '#75baff');
  assert.equal(streakEvolution(14).accent, '#ffcf78');
  assert.equal(streakEvolution(-1).level, 0);
  assert.equal(streakEvolution(NaN).level, 0);
});

test('first-year weekly colors are distinct; fast early growth and three annual flames are deterministic', () => {
  const first = Array.from({length:53},(_,i)=>streakEvolution(i*7));
  assert.equal(new Set(first.map(e=>e.name)).size,53);
  assert.ok(flameScale(1)<flameScale(7) && flameScale(7)<flameScale(14) && flameScale(14)<flameScale(21));
  assert.ok(flameScale(21)>=1 && flameScale(365)<=1.04);
  for(const [day,year,yearDay,complete] of [[365,1,365,1],[366,2,1,1],[730,2,365,2],[731,3,1,2],[1095,3,365,3],[1500,3,365,3]]) {
    const e=streakEvolution(day);
    assert.equal(e.yearCount,year);assert.equal(e.yearDay,yearDay);assert.equal(e.completedYears,complete);
    const html=flameCluster(day,'test',true);
    assert.equal((html.match(/data-flame-year=/g)||[]).length,year);
    assert.equal((html.match(/data-year-day="365"/g)||[]).length,complete);
    assert.equal(e.total,day);
    assert.equal(e.inside,day%7);
    assert.match(evolutionStyle(e),new RegExp(e.accent));
  }
  assert.equal(streakEvolution(365).accent,'#ffe0a0');
  assert.equal(streakEvolution(366).accent,'#ffa379');
  assert.notEqual(flameSvg('streak'),flameSvg('goal'));
  assert.equal(dayEmbers(6,0),'');
  assert.equal((dayEmbers(8,0).match(/nl-check-ember/g)||[]).length,2);
  assert.equal((dayEmbers(14,0).match(/nl-check-ember/g)||[]).length,3);
  assert.equal((dayEmbers(112,0).match(/nl-check-ember/g)||[]).length,5);
  assert.match(flameCluster(28,'test',true),/<animate attributeName="d"/);
  assert.doesNotMatch(flameCluster(28,'test',false),/<animate /);
  assert.doesNotMatch(flameCluster(731,'test',true),/NaN|undefined/);
});

test('canonical lifetime completion counts only full books and chapters, never repeated reads or cycle resets', () => {
  const canon={Matthew:{1:[1,2],2:[1]},Mark:{1:[1,2]},Jude:{1:[1]}};
  const read={'Matthew|1|1':true,'Matthew|1|2':true,'Matthew|2|1':true,'Mark|1|1':true,'Jude|1|1':true,'Mark|1|2':false,'NonCanonical|1|1':true};
  const original=JSON.stringify(read);
  assert.deepEqual(lifetimeCompletion(canon,read),{booksCompleted:2,chaptersRead:3});
  assert.equal(JSON.stringify(read),original);
  assert.deepEqual(lifetimeCompletion(canon,{}),{booksCompleted:0,chaptersRead:0});
  read['Mark|1|2']=true;
  assert.deepEqual(lifetimeCompletion(canon,read),{booksCompleted:3,chaptersRead:4});
  const realCanon=JSON.parse(fs.readFileSync(new URL('../data/canon.json',import.meta.url),'utf8'));
  const matthew=Object.fromEntries(Object.entries(realCanon.Matthew).flatMap(([c,vs])=>vs.map(v=>['Matthew|'+c+'|'+v,true])));
  assert.deepEqual(lifetimeCompletion(realCanon,matthew),{booksCompleted:1,chaptersRead:28});
});

test('new derived fields are included in existing snapshot and modules cached offline',()=>{
  assert.ok(source.includes('...lifetimeCompletion(canon, s.read), streakColor:streakEvolution(streak()).accent'));
  assert.ok(source.includes('bibleJourneys:s.rounds')); // old clients and full Bible journeys retained
  assert.ok(sw.includes('"./js/streak-evolution.js"') && sw.includes('"./js/reading-activity.js"'));
  assert.ok(source.includes('const count = streak()'));
});

test('actual Home card shows partial goal, resets weekly circles at each seven-day boundary, and never resets the streak',()=>{
 const card=(count,todayRead,done,motion=true)=>renderStreakCard({count,best:count,todayRead,goal:10,done,motion});
 const partial=card(6,8,false);
 assert.match(partial,/data-evolution="0"/);
 assert.match(partial,/data-goal-complete="false"/);
 assert.match(partial,/8 \/ 10 verses/);
 assert.match(partial,/--progress:80%/);
 assert.match(partial,/aria-valuenow="8"/);
 assert.equal((partial.match(/class="nl-check-wrap done"/g)||[]).length,6);
 assert.doesNotMatch(partial,/nl-check-ember/);
 for(const day of [7,14,21,364,728,1092]){
  const next=card(day,10,true);
  assert.match(next,new RegExp(day+' day streak'));
  assert.match(next,/0 of 7 days completed/);
  assert.match(next,/--progress:100%/);
  assert.equal((next.match(/class="nl-check-wrap done"/g)||[]).length,0);
 }
 const second=card(8,10,true);assert.match(second,/Blue Embers/);assert.match(second,/1 of 7 days completed/);
 assert.equal((second.match(/nl-check-ember/g)||[]).length,2);
 assert.doesNotMatch(card(365,10,true,false),/<animate /);
 const css=fs.readFileSync(new URL('../css/journey.css',import.meta.url),'utf8');
 assert.doesNotMatch(css,/nl-check-breathe/);
 assert.match(css,/\.nl-streak-flame>svg/);
 assert.match(source,/motion:s\.prefs\.streakMotion !== false/);
 assert.match(source,/if \(k === 'streakMotion' && page === 'home'\) home\(\)/);
});
