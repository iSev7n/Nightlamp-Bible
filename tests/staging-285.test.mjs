import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('My Bible retains existing panels with independent Study and direct shortcuts',()=>{
 const html=read('index.html'),app=read('js/app.js'),journey=read('js/journey.js');
 for(const id of ['tabCollection','collectionTabs','tabNotes','tabBookmarks','tabHighlights','tabStudy','notesListMain','bookmarksListMain','highlightsListMain'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.match(html,/id="tabCollection"[^>]*>My Bible<\/button>/);
 assert.match(app,/openBibleTab\s*:\s*setMainTab/);
 assert.match(journey,/bible-tab:\$\{target\}/);
 assert.match(journey,/ctx\.openBibleTab\?\.\(target\)/);
});
test('Reader and Scroll use focused layout with theme-compatible controls',()=>{
 const css=read('css/journey.css'),journey=read('js/journey.js');
 assert.match(css,/body\.nl-bible \.titlebar,body\.nl-scroll-page \.titlebar\{display:none!important\}/);
 assert.match(css,/\.controls-idle \.nl-scroll-top\{max-height:0;opacity:0;visibility:hidden/);
 assert.match(css,/\.nl-scroll:not\(\.nl-plan-reading\)/);
 assert.match(css,/justify-content:center;gap:clamp\(2px,1\.05vw,5px\)/);
 assert.match(journey,/3500/);
});
test('Grouped settings retain canonical titles and update sections',()=>{
 const menu=read('js/settings-menu.js'),updates=read('js/updates.js');
 assert.match(menu,/if\(!labels\.has\(id\)\)labels\.set\(id,title\)/);
 for(const page of ['software','release-notes','recovery','offline','licenses'])assert.ok(menu.includes("'"+page+"'"),page);
 assert.match(updates,/nl-update-settings-rendered/);
 assert.match(read('index.html'),/nl-release-history-entry/);
});
