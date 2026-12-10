import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../tools/plan-library.mjs';
const words=s=>s.trim().split(/\s+/).length;
test('seventy-nine expanded drafts meet editorial depth checks',()=>{
 const plans=compile(), lessons=[...plans[0].lessons,...plans[1].lessons,...plans[2].lessons,...plans[3].lessons,...plans[6].lessons,...plans[7].lessons,...plans[14].lessons];
 assert.equal(lessons.length,79);
 for(const d of lessons){
  assert.equal(d.status,'draft');
  assert.ok(words(d.introduction)>=75,d.id+' introduction');
  assert.ok(words(d.understanding)>=200,d.id+' understanding');
  assert.ok(d.understanding.includes('\n\n'),d.id+' paragraphs');
  if (/^p3-d0[4-7]$|^p4-d\d{2}$|^p7-d\d{2}$|^p8-d\d{2}$|^p15-d\d{2}$/.test(d.id)) assert.equal(d.understanding.split('\n\n').length,2,d.id+' two paragraphs');
  assert.ok(words(d.prayer)>=80,d.id+' prayer');
  assert.ok(words(d.encouragement)>=75,d.id+' encouragement');
  assert.ok(words(d.goal)>=40,d.id+' goal');
  assert.equal(d.questions.length,3);
  assert.ok(d.questions.every(q=>words(q)>=12),d.id+' questions');
  const total=words([d.introduction,d.understanding,d.keyTruth,...d.questions,d.prayer,d.encouragement,d.goal].join(' '));
  assert.ok(total>=550&&total<=950,d.id+' total');
 }
});
