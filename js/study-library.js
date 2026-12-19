import {loadLexicon,lookupLexicon,normalizeWord,renderLexicon,readDictionaryJSON} from './lexicon.js';
import {renderGeography} from './geography.js';
import {scopedName} from './environment.js';
import {iconButton,icon} from './design-system.js';
const base='./data/study/', cacheName=scopedName('nl-tyndale-study-v1');
const memo=new Map();
async function resource(file){if(!/^[\w-]+\.json$/.test(file))throw Error('Invalid resource');if(!memo.has(file)){memo.set(file,(async()=>{const url=new URL(base+file,document.baseURI);const bundled=/^(dictionary-index|dict-[A-Z]+)\.json$/.test(file);if(bundled){try{return await readDictionaryJSON(new URL(file+'.gz',url));}catch{}}const cache=globalThis.caches&&!bundled?await caches.open(cacheName):null;let r=await cache?.match(url);if(!r){r=await fetch(url);if(!r.ok)throw Error('Study resource unavailable');try{await cache?.put(url,r.clone());}catch{}}return r.json();})().catch(e=>{memo.delete(file);throw e;}));}return memo.get(file);}
// Match dictionary headwords, not arbitrary substrings or inferred source-language alignments.
export function dictionaryHeadword(index, word){
 const norm=value=>String(value).normalize('NFKC').trim().toLocaleLowerCase('en');
 const q=norm(word);if(!q)return null;
 return index.find(row=>norm(row[0])===q)||index.find(row=>norm(row[0]).replace(/\*$/,'')===q)||index.find(row=>norm(row[0]).startsWith(q+', '))||null;
}
export function dictionaryPreview(entry){
 const paragraph=entry?.blocks?.find(([cls,text])=>!/(^|-)h[1-5]$|title$/.test(cls)&&text.trim())?.[1];
 return paragraph?{title:entry.title,text:paragraph}:null;
}
export async function lookupDictionaryWord(word){
 const match=dictionaryHeadword(await resource('dictionary-index.json'),word);
 if(!match)return null;
 return dictionaryPreview((await resource('dict-'+match[1]+'.json'))[match[2]]);
}
// One lookup, with independent sources so an unavailable optional pack does not hide the others.
export async function unifiedDictionaryWord(word){
 const [english,biblical]=await Promise.allSettled([lookupLexicon(word),lookupDictionaryWord(word)]);
 const entries=english.status==='fulfilled'?english.value:[];
 let tyndale=biblical.status==='fulfilled'?biblical.value:null;
 if(!tyndale && entries.length && biblical.status==='fulfilled'){
  for(const entry of entries){if(entry.head===normalizeWord(word))continue;try{tyndale=await lookupDictionaryWord(entry.head);if(tyndale)break;}catch{break;}}
 }
 return {entries,tyndale,partial:english.status==='rejected'||biblical.status==='rejected'};
}
async function dictionaryResults(q){
 const [lex,td]=await Promise.allSettled([loadLexicon(),resource('dictionary-index.json')]);
 if(lex.status==='rejected'&&td.status==='rejected')throw Error('Dictionary unavailable offline.');
 const matches=new Map();
 const add=(key,title,kind,value)=>{if(!matches.has(key))matches.set(key,{title,english:[],biblical:[]});matches.get(key)[kind].push(value);};
 if(lex.status==='fulfilled'){
  const index=lex.value;
  for(const head of index.heads)if(head.includes(q))add(head,head,'english',head);
  for(const head of (Object.hasOwn(index.aliases,q)?index.aliases[q]:[]))if(!matches.has(head))add(head,head,'english',head);
 }
 if(td.status==='fulfilled')for(const row of td.value){
  const key=normalizeWord(row[0]).replace(/\*$/,'');
  if(key.includes(q))add(key,row[0],'biblical',row);
 }
 const ranked=[...matches.entries()].sort(([a],[b])=>Number(b===q)-Number(a===q)||Number(b.startsWith(q))-Number(a.startsWith(q))||a.localeCompare(b));
 const nodes=[make('p',ranked.length?ranked.length+' matches'+(ranked.length>60?' · showing up to 60':''):'No matching dictionary entries.')];
 if(lex.status==='rejected'||td.status==='rejected')nodes.push(make('p','Some sources are unavailable. Reconnect to access all entries.','sl-meta'));
 for(const [key,match] of ranked.slice(0,60)){
  const item=make('details',null,'sl-article');item.append(make('summary',match.title));
  item.addEventListener('toggle',async()=>{
   if(!item.open||item.children.length>1)return;
   const body=make('div','Loading…','sl-copy');item.append(body);
   try{
    body.replaceChildren();
    if(match.english.length){try{renderLexicon(body,await lookupLexicon(key));}catch{body.append(make('p','English definitions unavailable.'));}}
    for(const [title,letter,i] of match.biblical){
      try{const a=(await resource('dict-'+letter+'.json'))[i];body.append(make('h4','Biblical dictionary'));body.append(...article(a).querySelector('.sl-copy').children);}
      catch{body.append(make('p','Biblical article unavailable.'));}
    }
   }catch{body.textContent='Dictionary unavailable offline.';}
  });nodes.push(item);
 }
 return nodes;
}
export function covers(entry,c,v){const n=c*10000+v;return n>=entry.start[0]*10000+entry.start[1]&&n<=entry.end[0]*10000+entry.end[1];}
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
function button(text,fn){const b=make('button',text,'nl-button');b.type='button';b.onclick=fn;return b;}
function article(a,book){const d=make('details',null,'sl-article');d.append(make('summary',book&&a.start?readableReference(a,book):a.title+(a.ref&&a.title!==a.ref?' · '+a.ref:'')));const content=make('div',null,'sl-copy');for(const [cls,t] of a.blocks){content.append(make(/(^|-)h[1-5]$|title$/.test(cls)?'h4':'p',t));}d.append(content);return d;}
export function readableReference(a,book){if(!a.start||!a.end)return a.title;const [c,v]=a.start,[ec,ev]=a.end;return `${book} ${c}:${v}${c===ec&&v===ev?'':c===ec?'–'+ev:'–'+ec+':'+ev}`;}
export async function passageNotes(book,chapter,verse){const m=await resource('manifest.json');const id=Object.keys(m.books).find(k=>m.books[k]===book);if(!id)return [];const data=await resource(id+'.json');return (data.notes||[]).filter(a=>covers(a,chapter,verse)).sort((a,b)=>((a.end[0]-a.start[0])*10000+a.end[1]-a.start[1])-((b.end[0]-b.start[0])*10000+b.end[1]-b.start[1]));}
export async function renderPassageNotes(host,context){host.replaceChildren(make('p','Loading passage studies…'));try{const rows=await passageNotes(context.book,context.chapter,context.verse);host.replaceChildren();if(!rows.length){host.append(make('p','No additional passage studies for this reference.'));return;}host.append(make('p',`${rows.length} relevant ${rows.length===1?'study':'studies'} · Tyndale Study Notes`,'sl-meta'));for(const a of rows)host.append(article(a,context.book));host.querySelector('details').open=true;}catch{host.replaceChildren(make('p','Study notes unavailable offline. Download study resources in Settings.'));}}
export function referenceOptions(canon,book,chapter){const chapters=Object.keys(canon[book]||{}).map(Number).sort((a,b)=>a-b);const c=chapters.includes(Number(chapter))?Number(chapter):chapters[0];return {chapters,chapter:c,verses:canon[book]?.[c]||[]};}
export function openStudyLibrary(initial={},mount=null){const inline=Boolean(mount);const d=make(inline?'section':'dialog',null,inline?'sl-inline':'nl-dialog sl-dialog');d.setAttribute('aria-label','Study Library');const head=make('div',null,'nl-dialog-head sl-header');head.append(make('strong','Study Library',inline?'pane-title':''));if(!inline){head.insertAdjacentHTML('beforeend',iconButton('close','Close'));head.lastElementChild.onclick=()=>d.close();}const controls=make('div',null,'sl-controls'), content=make('div',null,'sl-content');d.append(head,controls,content);if(inline){mount.replaceChildren(d);}else{document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();}let token=0;const book=make('select'),ch=make('select'),verse=make('select'),tabs=make('div',null,'sl-tabs');book.setAttribute('aria-label','Book');for(const [input,label,value] of [[ch,'Chapter',initial.chapter||1],[verse,'Verse',initial.verse||1]]){input.setAttribute('aria-label',label);input.className='sl-number-select';}let mode=initial.mode||'Notes';const query=make('input');query.placeholder='Search dictionary';query.value=initial.query||'';query.setAttribute('aria-label','Dictionary search');const search=button('Search',render);const go=button('Go',render);const reference=make('div',null,'sl-ref');book.className='sl-book-select';reference.classList.add('sl-reference-picker');reference.append(book,ch,verse,go);const dictionary=make('div',null,'sl-ref');dictionary.append(query,search);controls.append(tabs,reference,dictionary);let manifest,canon;function options(select,values,preferred){select.replaceChildren();for(const n of values){const o=make('option',String(n));o.value=String(n);select.append(o);}if(values.includes(Number(preferred)))select.value=String(preferred);}function refreshReference(chapter=1,v=1){const r=referenceOptions(canon,manifest.books[book.value],chapter);options(ch,r.chapters,r.chapter);options(verse,r.verses,v);}book.onchange=()=>{refreshReference();render();};ch.onchange=()=>{refreshReference(ch.value,1);render();};verse.onchange=render;const modes=['Notes','Book intro','Profiles','Themes','Dictionary','Geography'];for(const m of modes){const b=button('',()=>{mode=m;render();});b.innerHTML=icon({'Notes':'notes','Book intro':'book','Profiles':'people','Themes':'themes','Dictionary':'dictionary','Geography':'atlas'}[m]);b.append(make('span',{'Book intro':'Book','Profiles':'People'}[m]||m));b.dataset.mode=m;tabs.append(b);}query.addEventListener('keydown',e=>{if(e.key==='Enter')render();});async function render(){const id=++token;for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));reference.hidden=mode==='Dictionary';dictionary.hidden=mode!=='Dictionary';ch.hidden=verse.hidden=!['Notes','Geography'].includes(mode);go.hidden=!['Notes','Geography'].includes(mode);content.scrollTop=0;content.replaceChildren(make('p','Loading study material…'));try{if(mode==='Geography'){await renderGeography(content,{book:manifest.books[book.value],chapter:Number(ch.value),verse:Number(verse.value),getChapter:initial.getChapter,motion:initial.motion,openDictionary:(name)=>{mode='Dictionary';query.value=name;render();},openVerse:initial.openVerse?async (...args)=>{if(!inline)d.close();await initial.openVerse(...args);}:null,navigate:(b,c,v)=>{const key=Object.keys(manifest.books).find(k=>manifest.books[k]===b);if(key){book.value=key;refreshReference(c,v);render();}}});return;}let nodes=[];if(mode==='Dictionary'){const q=normalizeWord(query.value);if(!q){nodes.push(make('p','Search a word, person, place or Biblical term.'));}else{nodes=await dictionaryResults(q);}}else{const b=book.value,c=Number(ch.value),v=Number(verse.value);if(!b||!Number.isInteger(c)||!Number.isInteger(v)||c<1||v<1)throw Error('Enter a valid chapter and verse.');const data=await resource(b+'.json');const rows=mode==='Notes'?(data.notes||[]).filter(a=>covers(a,c,v)):mode==='Book intro'?[...(data.summaries||[]),...(data.intros||[])]:mode==='Profiles'?data.profiles||[]:data.themes||[];nodes.push(make('p',mode==='Notes'?'Source references are matched by chapter and verse number; numbering may differ from your translation.':manifest.books[b]));if(!rows.length)nodes.push(make('p','No entries found for this selection.'));if(mode==='Notes'){nodes.push(make('p',`${rows.length} relevant passage studies`,'sl-meta'));let scripture=initial.text&&manifest.books[b]===initial.book&&c===Number(initial.chapter)&&v===Number(initial.verse)?initial.text:'';if(initial.getText){try{scripture=await initial.getText(manifest.books[b],c,v);}catch{}}if(scripture){const preview=make('section',null,'sl-article');preview.append(make('div',`${manifest.books[b]} ${c}:${v} · ${initial.translation||''}`,'sl-meta'),make('p',scripture,'sl-scripture'));nodes.push(preview);}}for(const a of rows)nodes.push(article(a,manifest.books[b]));if(mode==='Notes'){const first=nodes.find(x=>x.tagName==='DETAILS');if(first)first.open=true;}}if(id===token&&d.isConnected&&(inline||d.open))content.replaceChildren(...nodes);}catch(e){if(id===token&&d.isConnected&&(inline||d.open))content.replaceChildren(make('p',e.message||'Unable to load study content.'),button('Retry',render));}};(async()=>{try{manifest=await resource('manifest.json');const response=await fetch('./data/canon.json');if(!response.ok)throw Error('Bible reference data unavailable');canon=await response.json();for(const [id,name] of Object.entries(manifest.books)){const o=make('option',name);o.value=id;book.append(o);if(name===initial.book)o.selected=true;}refreshReference(initial.chapter||1,initial.verse||1);render();}catch{content.replaceChildren(make('p','Study library unavailable. Connect to the server and reopen.'));}})();}
export function setupStudyLibrary(context=()=>({})){const host=document.getElementById('studyLibrarySettings');if(!host)return;host.append(button('Open Study Library',()=>openStudyLibrary(context())),button('Search Bible dictionary',()=>openStudyLibrary({...context(),mode:'Dictionary'})));const status=make('p','Study files download on demand.');const download=button('Download all study resources',async()=>{download.disabled=true;try{const m=await resource('manifest.json');let i=0;for(const f of m.files){await resource(f);memo.delete(f);status.textContent=`Downloaded ${++i}/${m.files.length} files`;}status.textContent='Study library downloaded. Offline availability depends on browser storage.';}catch(e){status.textContent='Download interrupted: '+e.message;}finally{download.disabled=false;}});host.append(download,status);}
