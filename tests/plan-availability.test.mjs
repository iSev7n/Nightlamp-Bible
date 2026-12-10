import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../tools/plan-library.mjs';
import {isComingSoon, planTabMatches, comingSoonButton} from '../js/plan-availability.js';
test('only the two deferred plans are locked, regardless of saved progress',()=>{
 const plans=compile(), locked=plans.filter(isComingSoon);
 assert.deepEqual(locked.map(p=>p.id),['p39','p40']);
 assert.equal(locked.reduce((n,p)=>n+p.days.length,0),455);
 for(const p of locked) for(const state of [undefined,{done:[]},{done:[0]},{done:p.days.map((_,i)=>i)}]){
  assert.equal(planTabMatches(p,state,'discover'),true);
  assert.equal(planTabMatches(p,state,'active'),false);
  assert.equal(planTabMatches(p,state,'completed'),false);
 }
 assert.match(comingSoonButton(),/disabled.*Coming Soon/);
 for(const p of plans.filter(p=>!isComingSoon(p))){
  assert.equal(planTabMatches(p,undefined,'discover'),true);
  assert.equal(planTabMatches(p,{done:[]},'active'),true);
  assert.equal(planTabMatches(p,{done:p.days.map((_,i)=>i)},'completed'),true);
 }
});
