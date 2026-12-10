import test from 'node:test';
import assert from 'node:assert/strict';
import {setupAchievementSounds, playCompletionSound, stopCompletionSound, achievementToast} from '../js/notifications.js';
test('completion sound uses independent volume and queues achievement until celebration ends', async()=>{
  const played=[],paused=[],timers=[];
  const realTimer=globalThis.setTimeout, realNow=Date.now;
  let now=10000; Date.now=()=>now;
  globalThis.setTimeout=(fn,ms)=>{timers.push({fn,at:now+ms});};
  const host={classList:{add(){},remove(){}},replaceChildren(){},style:{setProperty(){}},dataset:{},querySelector(){return {}}};
  globalThis.document={addEventListener(){},getElementById(){return host}};
  globalThis.addEventListener=()=>{};
  globalThis.Audio=class {constructor(url){this.file=url.split('/').at(-1)} async play(){played.push([this.file,this.volume])} pause(){paused.push(this.file)}};
  const prefs={completionSound:true,completionVolume:65,achievementSound:true,achievementVolume:20,animations:true};
  setupAchievementSounds(()=>prefs);
  try {
    playCompletionSound(); await Promise.resolve();
    achievementToast({name:'Test',rarity:'Common'});
    assert.deepEqual(played,[['daycomplete.mp3',.65]]);
    now+=5020; for(const t of timers.splice(0).sort((a,b)=>a.at-b.at)) t.fn();
    await Promise.resolve();
    assert.deepEqual(played,[['daycomplete.mp3',.65],['unlock.mp3',.2]]);
    assert.ok(paused.includes('daycomplete.mp3'));
    prefs.completionSound=false; playCompletionSound(); await Promise.resolve();
    assert.equal(played.length,2); stopCompletionSound();
  } finally {globalThis.setTimeout=realTimer;Date.now=realNow;}
});
