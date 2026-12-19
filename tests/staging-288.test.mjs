import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {overallUpdateProgress,waterLayers} from '../js/update-animation.js';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
test('wave level is based on real file progress and activation milestone',()=>{
 assert.equal(overallUpdateProgress({stage:'preparing'}),0);
 assert.equal(overallUpdateProgress({stage:'downloading',done:50,total:100}),35);
 assert.equal(overallUpdateProgress({stage:'verifying'}),70);
 assert.equal(overallUpdateProgress({stage:'installing',done:50,total:100}),85);
 assert.equal(overallUpdateProgress({stage:'complete'}),96);
 assert.equal(overallUpdateProgress({stage:'activating'}),96);
 assert.equal(overallUpdateProgress({stage:'activated'}),100);
 assert.equal(overallUpdateProgress({stage:'error'}),0);
});
test('two water layers move independently and fully cover at 100%',()=>{
 assert.match(waterLayers(0,0).front,/M-4 250.00/);
 const a=waterLayers(50,0),b=waterLayers(50,2);
 assert.notEqual(a.front,a.rear);assert.notEqual(a.front,b.front);assert.notEqual(a.rear,b.rear);
 assert.equal(waterLayers(50,0,true).front,waterLayers(50,2,true).front);
 assert.match(waterLayers(100,2).front,/M-4 -10.00/);
});
test('only consented application initiates the water animation and activates the worker',()=>{
 const code=read('js/updates.js'),background=code.slice(code.indexOf('function receiveProgress'),code.indexOf('const CHECK_INTERVAL'));
 assert.doesNotMatch(background,/animation.show|SKIP_WAITING|location.reload/);
 assert.match(background,/if\(applying&&/);
 assert.match(code,/action==='install'\)apply\(\)/);
 assert.match(code,/await waitForController[\s\S]*?await animation.finish\(\)[\s\S]*?location.reload/);
 assert.match(code,/sessionStorage.setItem\(dismissedKey,dismissed\)/);
 assert.match(read('sw.js'),/"\.\/js\/update-animation.js"/);
});
