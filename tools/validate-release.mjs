import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = p => fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const {version}=JSON.parse(read('version.json'));
assert.match(version,/^\d+\.\d+\.\d+$/);
const release=JSON.parse(read('release.json'));
assert.equal(release.version,version);assert.equal(release.channel,'production');assert.ok(release.notes.length);
for(const [file,pattern] of [['sw.js',/const VERSION = "([\d.]+)"/],['js/environment.js',/APP_VERSION = '([\d.]+)'/],['js/journey.js',/appVersion: '([\d.]+)'/],['index.html',/Offline Bible · ([\d.]+)/],['index.html',/nl-about-version">([\d.]+)/],['js/updates.js',/nl-release-notes-version">([\d.]+)/]]) assert.equal(read(file).match(pattern)?.[1],version,file);
console.log('Release identifiers consistent:',version);

// Verify the service worker's actual complete file list, including dynamically
// referenced lesson artwork, against the final local release, without a browser.
import vm from 'node:vm';
const scope='https://isev7n.github.io/Nightlamp-Bible/';
const fetched = new Set();
const fakeFetch=async input=>{
 const url=new URL(typeof input==='string'?input:input.url||input.href);
 assert.ok(url.href.startsWith(scope),'out-of-scope precache URL');
 const path=decodeURIComponent(url.pathname.slice(new URL(scope).pathname.length))||'index.html';
 const file=new URL('../'+path,import.meta.url);
 assert.ok(fs.statSync(file).isFile(),'missing release file '+path);
 fetched.add(path);
 const response={ok:true, clone(){return response},async arrayBuffer(){return fs.readFileSync(file)},async text(){return fs.readFileSync(file,'utf8')},async json(){return JSON.parse(fs.readFileSync(file,'utf8'))}};
 return response;
};
const context=vm.createContext({URL,Request,fetch:fakeFetch,self:{registration:{scope},location:{href:scope+'sw.js'},addEventListener(){}}});
await vm.runInContext(read('sw.js')+'\nfetchRelease()',context);
const manifest=JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.name,'Nightlamp Bible');
for(const icon of manifest.icons) assert.ok(fs.existsSync(new URL('../'+icon.src,import.meta.url)));
assert.equal(manifest.start_url,'./index.html');
console.log('Production release verified against',fetched.size,'real precache files (including lesson artwork).');
