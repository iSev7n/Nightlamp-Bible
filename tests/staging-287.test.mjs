import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pickerGroups,optionUnavailable,commitPickerChoice,pickerTitle} from '../js/select-picker.js';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
test('all app selects use common themed picker, including dynamic controls',()=>{
 const picker=read('js/select-picker.js'),app=read('js/app.js');
 assert.match(app,/setupSelectPickers\(\);/);
 assert.match(picker,/new MutationObserver/);
 assert.match(picker,/el\('button','nl-select-trigger'\)/);
 assert.match(picker,/openPicker\(select,button\)/);
 assert.doesNotMatch(picker,/addEventListener\('pointerdown'/);
 assert.match(read('sw.js'),/"\.\/js\/select-picker.js"/);
 assert.match(app,/\$\{t.id\}<\/option>/);
 assert.doesNotMatch(app,/refreshTranslationAvailability/);
});
test('picker respects groups, hidden and disabled options and commits exactly one change',()=>{
 const option=(index,more={})=>({tagName:'OPTION',index,...more});
 const a=option(0),b=option(1),c=option(2,{hidden:true}),d=option(3);
 const group={tagName:'OPTGROUP',label:'English',children:[b,c,d],disabled:true};
 for(const o of group.children)o.parentElement=group;
 const events=[];
 const s={children:[a,group],options:[a,b,c,d],isConnected:true,selectedIndex:0,dispatchEvent:e=>events.push(e.type)};
 assert.deepEqual(pickerGroups(s).map(g=>g.options.map(o=>o.index)),[[0],[1,3]]);
 assert.equal(optionUnavailable(b),true);
 assert.equal(commitPickerChoice(s,b),false);
 assert.equal(commitPickerChoice(s,a),false);
 group.disabled=false;
 assert.equal(commitPickerChoice(s,b),true);
 assert.equal(s.selectedIndex,1);assert.deepEqual(events,['input','change']);
 assert.equal(commitPickerChoice(s,b),false);
 s.disabled=true;assert.equal(commitPickerChoice(s,d),false);
});
test('picker title uses existing accessible labels',()=>{
 assert.equal(pickerTitle({id:'topBookSelect',getAttribute:()=>null}),'Book');
 assert.equal(pickerTitle({getAttribute:k=>k==='aria-label'?'Map layer':null}),'Map layer');
});
