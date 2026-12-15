import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHighlightSession,wordStudyPatch} from '../js/word-study.js';
const text='God loved the world.';
test('multiple words, color removal preserves bold, undo scoped to session',()=>{
 const style={color:'sky',wordStudy:wordStudyPatch({},'KJV',text,{0:{bold:true,color:'mint'}})};
 const a=createHighlightSession(style,'KJV',text);
 assert.deepEqual(a.change(new Set([0,2]),{color:'gold'}).marks,{0:{bold:true,color:'gold'},2:{color:'gold'}});
 assert.deepEqual(a.change(new Set([0]),{color:'none'}).marks,{0:{bold:true},2:{color:'gold'}});
 assert.equal(a.undo().marks[0].color,'gold');
 assert.equal(a.change(new Set(),{color:'rose'}).color,'rose');
 assert.equal(a.undo().color,'sky');
 a.close();assert.equal(a.canUndo,false);assert.equal(a.undo(),null);assert.equal(a.change(new Set([0]),{color:'red'}),null);
 const b=createHighlightSession({color:'gold'},'KJV','Another verse');assert.equal(b.undo(),null);assert.equal(b.canUndo,false);
 const reopened=createHighlightSession({color:'sky',wordStudy:wordStudyPatch(style,'KJV',text,a.value.marks)},'KJV',text);assert.equal(reopened.undo(),null);assert.equal(reopened.value.marks[0].color,'gold');
});
test('whole verse color and word formatting are independent; no-op does not create history',()=>{
 const s=createHighlightSession({color:'none'},'KJV',text);assert.equal(s.change(new Set(),{color:'none'}),null);assert.equal(s.canUndo,false);
 s.change(new Set([1]),{underline:true});s.change(new Set(),{color:'mint'});assert.equal(s.value.marks[1].underline,true);assert.equal(s.undo().color,'none');assert.equal(s.undo().marks[1],undefined);assert.equal(s.undo(),null);
});
