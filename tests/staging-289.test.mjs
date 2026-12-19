import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderReadingSettings,syncReadingTextSizes} from '../js/settings-layout.js';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
test('both independent sliders precede expanding previews and retain their limits',()=>{
 const html=renderReadingSettings({theme:'forest',font:'Georgia',bibleSize:18,size:28},String,()=> '');
 const bible=html.indexOf('data-pref="bibleSize"'),scroll=html.indexOf('data-pref="size"');
 assert.ok(bible>0&&scroll>bible&&html.indexOf('id="nl-bible-preview"')>scroll&&html.indexOf('id="nl-preview"')>scroll);
 assert.match(html,/min="12" max="26" value="18" data-pref="bibleSize"/);
 assert.match(html,/min="16" max="32" value="28" data-pref="size"/);
 assert.match(html,/BIBLE PREVIEW/);assert.match(html,/SCROLL PREVIEW/);
});
test('sizes update both real reading views and independent previews',()=>{
 const css=()=>({setProperty(k,v){this[k]=v;}});
 const elements={'nl-bible-size':{},'nl-size':{},'nl-bible-preview':{style:css()}};
 const views=[{style:css()},{style:css()}];
 const doc={documentElement:{style:css()},querySelectorAll:()=>views,getElementById:id=>elements[id]};
 const prefs={bibleSize:12,size:32,font:'Georgia'};
 syncReadingTextSizes(prefs,doc);
 assert.equal(elements['nl-bible-size'].textContent,'12px');
 assert.equal(elements['nl-size'].textContent,'32px');
 assert.equal(elements['nl-bible-preview'].style.fontSize,'12px');
 assert.equal(doc.documentElement.style['--reader-font-size'],'12px');
 for(const v of views) assert.equal(v.style['--verse-size'],'32px');
 syncReadingTextSizes({...prefs,bibleSize:26},doc);
 assert.equal(elements['nl-bible-preview'].style.fontSize,'26px');
 assert.equal(views[0].style['--verse-size'],'32px');
 syncReadingTextSizes({...prefs,bibleSize:26,size:16},doc);
 assert.equal(elements['nl-bible-preview'].style.fontSize,'26px');
 assert.equal(views[0].style['--verse-size'],'16px');
});
test('preview CSS follows selected size and drag avoids full-theme work and repeated saves',()=>{
 assert.match(read('css/journey.css'),/#settingsModal #nl-preview \.nl-scripture\{font-size:var\(--verse-size,28px\)/);
 const code=read('js/journey.js');
 assert.match(code,/syncReadingTextSizes\(s.prefs\);\s*if \(!live\) save\(\);\s*return;/);
 assert.match(code,/changePref\(e.target, true\)/);
});
