import {renderLexicon} from './lexicon.js';
import { openStudyLibrary, unifiedDictionaryWord } from './study-library.js';
import { icon, iconButton, confirmThemed } from './design-system.js';
import { wordStudyContext, originalLanguagePanel } from './original-language.js';
// Translation-local formatting, stored inside the shared verse record for backup compatibility.
import { TRANSLATIONS } from './translations.js';
import { COLORS, paletteButtons, paletteFavorites, colorInfo, colorLabel } from './highlight-colors.js';
export const WORD_COLORS = COLORS;
export function tokenize(text, translation) {
  const lang = TRANSLATIONS.find(t=>t.id===translation)?.lang || 'en';
  if (typeof Intl.Segmenter === 'function') return [...new Intl.Segmenter(lang,{granularity:'word'}).segment(text)].map(s=>({text:s.segment,word:s.isWordLike}));
  // Older browsers: Chinese characters individually; other scripts use word runs.
  return (text.match(/\p{Script=Han}|[\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+/gu)||[]).map(t=>({text:t,word:/[\p{L}\p{N}]/u.test(t)}));
}
const signature = (text,translation) => {let offset=0;return tokenize(text,translation).map(t=>{const start=offset;offset+=t.text.length;return t.word?`${start}:${offset}`:null;}).filter(Boolean).join(",");};
export function wordMarks(style, translation, text) {
  const record=style?.wordStudy?.[translation];
  if (!record || typeof text!=="string" || record.text!==text || record.version!==1 || record.segmentation!==signature(text,translation)) return {};
  const marks={};
  for(const [i,m] of Object.entries(record.marks||{})) {
    if (!/^\d+$/.test(i)||Number(i)>=record.segmentation.split(",").length||!m||typeof m!=='object') continue;
    const clean={}; if(WORD_COLORS.includes(m.color)) clean.color=m.color;
    if(m.bold===true) clean.bold=true; if(m.underline===true) clean.underline=true;
    if(Object.keys(clean).length) marks[i]=clean;
  }
  return marks;
}
export function applyWordPatch(marks, indices, patch) {
  const result={...marks};
  for(const i of indices){const m={...result[i],...patch}; if(!WORD_COLORS.includes(m.color)) delete m.color; if(!m.bold) delete m.bold; if(!m.underline) delete m.underline; if(Object.keys(m).length)result[i]=m;else delete result[i];}
  return result;
}
export function wordStudyPatch(style, translation, text, marks) {
  return {...style?.wordStudy,[translation]:{version:1,text,segmentation:signature(text,translation),marks}};
}
export function highlightColorsFor(style, translation) {
  const r=style?.wordStudy?.[translation];
  return [...new Set(Object.values(wordMarks(style,translation,r?.text)).map(m=>m.color).filter(Boolean))];
}
function decorate(el, mark) {
  if(mark?.color) el.classList.add('ws-color-'+mark.color);
  if(mark?.bold) el.classList.add('ws-bold');
  if(mark?.underline) el.classList.add('ws-underline');
}
export function renderWordText(el,text,style,translation) {
  const marks=wordMarks(style,translation,text);
  el.classList.add('nl-word-interactive');
  el.replaceChildren();

  let index=0;
  for(const token of tokenize(text,translation)){
    let mark;
    if(token.word) mark=marks[index++];
    else if(/^\s+$/u.test(token.text) && marks[index-1] && marks[index]) {
      const a=marks[index-1],b=marks[index];
      mark={};if(a.color && a.color===b.color)mark.color=a.color;
      if(a.bold&&b.bold)mark.bold=true;if(a.underline&&b.underline)mark.underline=true;
      if(!Object.keys(mark).length)mark=null;
    }
    if(mark || token.word){const span=document.createElement('span');span.textContent=token.text;decorate(span,mark);if(token.word){span.dataset.wordIndex=String(index-1);span.classList.add("ws-marked-word");}el.append(span);}
    else el.append(document.createTextNode(token.text));
  }
}
// Long press on any word; movement cancels it so scrolling stays natural.
export function bindWordLongPress(el, open) {
 let timer=null, start=null, suppress=false;
 const cancel=()=>{clearTimeout(timer);timer=null;start=null;};
 el.onpointerdown=e=>{const word=e.target.closest('[data-word-index]');suppress=false;cancel();if(el.classList.contains('nl-inline-editing')||!word||e.button!==0||e.isPrimary===false)return;start={x:e.clientX,y:e.clientY};timer=setTimeout(()=>{if(!el.isConnected||document.querySelector('dialog[open]'))return;suppress=true;start=null;globalThis.getSelection?.()?.removeAllRanges();open(Number(word.dataset.wordIndex));},550);};
 el.onpointermove=e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)cancel();};
 el.onpointerup=el.onpointercancel=el.onpointerleave=cancel;
 el.oncontextmenu=e=>{if(e.target.closest('[data-word-index]'))e.preventDefault();};
 el.onclick=e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation();suppress=false;}};
}
export function wordActions(verse,translation,index) {
 const word=tokenize(verse.text,translation).filter(t=>t.word)[index]?.text;
 if(!word)return Promise.resolve(null);
 return new Promise(resolve=>{
  const d=document.createElement('dialog');d.className='ws-dialog study-picker quick-word';d.setAttribute('aria-label','Quick word study');
  d.innerHTML=`<div class="ws-shell"><div class="nl-quick-head">${iconButton('close','Close','data-close')}</div><div class="nl-quick-preview"><h2></h2><p class="ws-ref"></p></div><div class="nl-quick-meaning" role="status">Loading dictionary definition…</div></div>`;
  d.querySelector('h2').textContent=word;d.querySelector('.ws-ref').textContent=`${verse.book} ${verse.chapter}:${verse.verse} · ${translation}`;
  const context=wordStudyContext(verse,translation,index,word),links=originalLanguagePanel(context);
  const library=document.createElement('button');library.type='button';library.className='nl-button nl-ol-launch';library.textContent='Study Library →';library.onclick=()=>{d.close();openStudyLibrary({...verse,translation,mode:'Dictionary',query:word});};links.append(library);d.querySelector('.ws-shell').append(links);
  d.querySelector('[data-close]').onclick=()=>d.close();d.addEventListener('close',()=>{d.remove();resolve(null);},{once:true});document.body.append(d);d.showModal();
  const meaning=d.querySelector('.nl-quick-meaning');
  const english=TRANSLATIONS.find(t=>t.id===translation)?.lang==='en';
  (english?unifiedDictionaryWord(word):Promise.resolve(null)).then(result=>{
   if(!d.isConnected||!d.open)return;
   meaning.replaceChildren();
   if(result?.entries.length)renderLexicon(meaning,result.entries,{quick:true,word,historicalFirst:['KJV','KJVA','ASV','ENGRV'].includes(translation)});
   if(result?.tyndale){const details=document.createElement('details');details.className='nl-dictionary-section';details.open=!result.entries.length;const title=document.createElement('summary');title.textContent='Biblical dictionary · '+result.tyndale.title;const copy=document.createElement('p');copy.textContent=result.tyndale.text;details.append(title,copy);meaning.append(details);}
   if(result?.partial){const msg=document.createElement('small');msg.textContent='Some dictionary sources are unavailable.';meaning.append(msg);}
   if(!result?.entries.length&&!result?.tyndale)meaning.append(document.createTextNode(english?'No matching definition. Search the Study Library or explore the original-language verse.':'The dictionary is in English. Explore the original-language verse or search using an English term.'));

  }).catch(()=>{if(d.isConnected&&d.open)meaning.textContent='Dictionary unavailable offline. Open the Study Library to download study resources.';});
 });
}
// Pure selection logic shared by the editor and regression tests.
export function selectWord(mode, selection, anchor, index) {
  if(mode==='single') return {selection:new Set([index]),anchor:null};
  if(mode==='phrase') return anchor===null?{selection:new Set([index]),anchor:index}:{selection:new Set(Array.from({length:Math.abs(index-anchor)+1},(_,i)=>Math.min(index,anchor)+i)),anchor:null};
  const next=new Set(selection); if(next.has(index))next.delete(index);else next.add(index);
  return {selection:next,anchor:null};
}
export function editWords(verse,style,translation,initialIndex=null,onOpen=null) {
  return new Promise(resolve=>{
    const d=document.createElement('dialog'); d.className='ws-dialog';
    d.setAttribute('aria-label','Word by Word Highlight');
    d.innerHTML=`<div class="ws-shell"><header class="ws-head"><div class="nl-dialog-head"><h2>Word by Word Highlight</h2>${iconButton('close','Close','data-close')}</div><p class="ws-ref"></p><p class="ws-help">Select one word at a time.</p><div class="ws-controls"><button type="button" data-select-mode="single" aria-pressed="true">Single</button><button type="button" data-select-mode="multiple" aria-pressed="false">Multiple</button><button type="button" data-select-mode="phrase" aria-pressed="false">Phrase</button><button type="button" data-all>All</button><button type="button" data-deselect>Deselect</button></div></header><div class="ws-words" tabindex="0" aria-label="Selectable Scripture"></div><footer class="ws-bottom"><div class="ws-controls ws-status"><p class="ws-count" aria-live="polite"></p>${iconButton('undo','Undo','data-undo')}${iconButton('redo','Redo','data-redo')}</div><div class="ws-palette study-swatches"></div><button type="button" data-more>All 15 colors</button><div class="ws-controls">${iconButton('bold','Bold','data-bold')}${iconButton('underline','Underline','data-underline')}${iconButton('close','Clear selected formatting','data-clear')}</div><div class="ws-controls ws-footer"><button type="button" data-cancel>Cancel</button><button type="button" data-save>Save</button></div></footer></div>`;
    d.querySelector('.ws-ref').textContent=`${verse.book} ${verse.chapter}:${verse.verse} · ${translation} only`;
    let marks=wordMarks(style,translation,verse.text), original=JSON.stringify(marks), selection=new Set(initialIndex===null?[]:[initialIndex]), mode="single", anchor=null, answer=null, expanded=false;
    const past=[],future=[], buttons=[],field=d.querySelector('.ws-words');
    const redraw=()=>{buttons.forEach((b,i)=>{b.className='ws-word';decorate(b,marks[i]);b.setAttribute('aria-pressed',String(selection.has(i)));});d.querySelector('.ws-count').textContent=`${selection.size} selected`;d.querySelectorAll('.ws-palette button,[data-bold],[data-underline],[data-clear]').forEach(b=>b.disabled=!selection.size);d.querySelector('[data-undo]').disabled=!past.length;d.querySelector('[data-redo]').disabled=!future.length;d.querySelectorAll("[data-select-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.selectMode===mode)));d.querySelector("[data-all]").hidden=mode==="single";d.querySelector(".ws-help").textContent=mode==="single"?"Select one word at a time.":mode==="multiple"?"Tap words to select or deselect them.":anchor===null?"Select the first word of a phrase.":"Select the last word of the phrase.";for(const k of ['bold','underline'])d.querySelector(`[data-${k}]`).setAttribute('aria-pressed',String(selection.size>0&&[...selection].every(i=>marks[i]?.[k])));};
    for(const token of tokenize(verse.text,translation)){
      if(!token.word){field.append(document.createTextNode(token.text));continue;}
      const i=buttons.length,b=document.createElement('button');b.type='button';b.textContent=token.text;
      b.onclick=()=>{({selection,anchor}=selectWord(mode,selection,anchor,i));redraw();};buttons.push(b);field.append(b);
    }
    const apply=patch=>{const next=applyWordPatch(marks,selection,patch);if(JSON.stringify(next)!==JSON.stringify(marks)){past.push(marks);if(past.length>30)past.shift();future.length=0;marks=next;}redraw();};
    const drawPalette=()=>{paletteButtons(d.querySelector('.ws-palette'),c=>apply({color:c}),{all:expanded});d.querySelector('[data-more]').textContent=expanded?'Favorite colors':'All 15 colors';redraw();};
    d.querySelector('[data-more]').onclick=()=>{expanded=!expanded;drawPalette();};
    d.querySelectorAll('[data-select-mode]').forEach(b=>b.onclick=()=>{const next=b.dataset.selectMode;if(next===mode)return;mode=next;anchor=null;selection.clear();redraw();});
    d.querySelector('[data-all]').onclick=()=>{if(mode==='single')return;selection=new Set(buttons.map((_,i)=>i));anchor=null;redraw();};
    d.querySelector('[data-deselect]').onclick=()=>{selection.clear();anchor=null;redraw();};
    d.querySelector('[data-bold]').onclick=()=>apply({bold:![...selection].every(i=>marks[i]?.bold)});
    d.querySelector('[data-underline]').onclick=()=>apply({underline:![...selection].every(i=>marks[i]?.underline)});
    d.querySelector('[data-clear]').onclick=()=>apply({color:'none',bold:false,underline:false});
    d.querySelector('[data-undo]').onclick=()=>{if(past.length){future.push(marks);marks=past.pop();redraw();}};
    d.querySelector('[data-redo]').onclick=()=>{if(future.length){past.push(marks);marks=future.pop();redraw();}};
    let confirming=false;const discard=async()=>{if(confirming)return;if(JSON.stringify(marks)===original){d.close();return;}confirming=true;try{if(await confirmThemed('Unsaved changes','Discard unsaved word formatting?'))d.close();}finally{confirming=false;}};
    d.querySelector('[data-close]').onclick=d.querySelector('[data-cancel]').onclick=discard;d.addEventListener('cancel',e=>{e.preventDefault();discard();});
    d.querySelector('[data-save]').onclick=()=>{answer=marks;d.close();};
    d.addEventListener('close',()=>{d.remove();resolve(answer);},{once:true});
    document.body.append(d);drawPalette();d.showModal();
    onOpen?.(d);
    if(initialIndex!==null)buttons[initialIndex]?.scrollIntoView({block:'nearest'});
  });
}

// A session owns exactly one verse and translation. History never leaves it.
export function createHighlightSession(style,translation,text){
 let value={color:style?.color||'none',marks:wordMarks(style,translation,text)},history=[],closed=false;
 return {get value(){return value;},get canUndo(){return !closed&&history.length>0;},
  change(indices,patch){if(closed)return null;const next=indices.size?{...value,marks:applyWordPatch(value.marks,indices,patch)}:{...value,color:patch.color??value.color};if(JSON.stringify(next)===JSON.stringify(value))return null;history.push(value);if(history.length>30)history.shift();value=next;return value;},
  undo(){if(closed||!history.length)return null;value=history.pop();return value;},
  close(){closed=true;history=[];}
 };
}
let activeInline=null, pendingInline=null, openRequest=0;
export function closeInlineHighlight(){openRequest++;activeInline?.close();}
export async function waitInlineSave(){if(pendingInline)await pendingInline.catch(()=>{});}
export function inlineHighlightOpen(){return !!activeInline?.panel.isConnected;}
export async function openInlineHighlight({host,text,verse,translation,style,getStyle,save,paint,onOpen,onError}){
 if(!host||!text||!host.isConnected)return;
 if(activeInline?.text===text&&activeInline.panel.isConnected)return;
 closeInlineHighlight();const request=openRequest;
 if(pendingInline){await pendingInline.catch(()=>{});if(request!==openRequest||!host.isConnected)return;style=await getStyle?.()||style;if(request!==openRequest||!host.isConnected)return;}
 const session=createHighlightSession(style,translation,verse.text),selected=new Set();let expanded=false,busy=false,closed=false;
 const panel=document.createElement('div');panel.className='nl-inline-palette';panel.open=true;panel.setAttribute('aria-label','Highlight selected verse');
 panel.innerHTML=`<div class="nl-inline-head"><span class="nl-inline-count" aria-live="polite"></span><div class="nl-inline-actions">${iconButton('bold','Bold selected words','data-bold')}${iconButton('underline','Underline selected words','data-underline')}${iconButton('highlightOff','Remove highlight','data-clear')}${iconButton('deselect','Deselect words','data-deselect')}${iconButton('undo2','Undo this session','data-undo')}${iconButton('close','Close highlight palette','data-close')}</div></div><div class="nl-inline-row">${iconButton('palette','Show all 15 colors','data-more aria-pressed="false"')}<button type="button" class="nl-inline-arrow" data-prev aria-label="Scroll colors left">${icon('back')}</button><div class="nl-inline-colors" role="group" aria-label="Highlight colors, swipe left or right"></div><button type="button" class="nl-inline-arrow" data-next aria-label="Scroll colors right">${icon('next')}</button></div>`;
 const q=s=>panel.querySelector(s),rail=q('.nl-inline-colors');
 const redraw=()=>{if(closed)return;text.querySelectorAll('[data-word-index]').forEach(w=>w.classList.toggle('nl-inline-picked',selected.has(+w.dataset.wordIndex)));q('.nl-inline-count').textContent=selected.size?`${selected.size} selected`:'Entire verse';q('[data-undo]').disabled=busy||!session.canUndo;q('[data-deselect]').disabled=!selected.size;for(const k of ['bold','underline']){q(`[data-${k}]`).disabled=busy||!selected.size;q(`[data-${k}]`).setAttribute('aria-pressed',String(selected.size>0&&[...selected].every(i=>session.value.marks[i]?.[k])));}q('[data-clear]').disabled=busy;rail.querySelectorAll('button').forEach(b=>b.disabled=busy);};
 const arrows=()=>{q('[data-prev]').hidden=q('[data-next]').hidden=!expanded&&rail.scrollWidth<=rail.clientWidth+1;q('[data-prev]').disabled=rail.scrollLeft<=1;q('[data-next]').disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1;};
 const drawColors=()=>{rail.replaceChildren();for(const id of expanded?COLORS:paletteFavorites()){const b=document.createElement('button');b.type='button';b.className='nl-inline-swatch';b.style.setProperty('--swatch',colorInfo(id).hex);b.title=colorLabel(id);b.setAttribute('aria-label',b.title);b.onclick=()=>apply({color:id});rail.append(b);}rail.scrollLeft=0;q('[data-more]').setAttribute('aria-pressed',String(expanded));requestAnimationFrame(arrows);redraw();};
 async function persist(next){if(!next)return;busy=true;redraw();try{const job=Promise.resolve().then(()=>save(next));pendingInline=job;const saved=await job;if(text.isConnected){paint(saved);redraw();}}catch(e){console.error(e);onError?.();close();}finally{pendingInline=null;busy=false;redraw();}}
 function apply(patch){if(!busy&&!closed)persist(session.change(selected,patch));}
 function wordClick(e){if(closed)return;e.stopPropagation();const w=e.target.closest('[data-word-index]');if(!w)return;const i=+w.dataset.wordIndex;if(selected.has(i))selected.delete(i);else selected.add(i);redraw();}
 function outside(e){if(!host.contains(e.target))close();}
 function keydown(e){if(e.key==='Escape'&&!document.querySelector('dialog[open]'))close();}
 function close(){if(closed)return;closed=true;session.close();selected.clear();panel.open=false;panel.remove();panel.dispatchEvent(new Event('close'));text.classList.remove('nl-inline-editing');text.querySelectorAll('.nl-inline-picked').forEach(w=>w.classList.remove('nl-inline-picked'));text.removeEventListener('click',wordClick);document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',keydown);observer.disconnect();if(activeInline?.panel===panel)activeInline=null;}
 const observer=new MutationObserver(()=>{if(!panel.isConnected||!text.isConnected)close();});
 host.append(panel);text.classList.add('nl-inline-editing');text.addEventListener('click',wordClick);panel.addEventListener('click',e=>e.stopPropagation());panel.addEventListener('dblclick',e=>e.stopPropagation());panel.addEventListener('pointerdown',e=>e.stopPropagation());panel.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});panel.addEventListener('touchend',e=>e.stopPropagation(),{passive:true});panel.addEventListener('wheel',e=>e.stopPropagation());document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',keydown);observer.observe(document.body,{childList:true,subtree:true});activeInline={panel,text,close};
 q('[data-close]').onclick=close;q('[data-more]').onclick=()=>{expanded=!expanded;drawColors();};q('[data-clear]').onclick=()=>apply({color:'none'});q('[data-deselect]').onclick=()=>{selected.clear();redraw();};q('[data-undo]').onclick=()=>{if(!busy)persist(session.undo());};for(const k of ['bold','underline'])q(`[data-${k}]`).onclick=()=>{if(selected.size)apply({[k]:![...selected].every(i=>session.value.marks[i]?.[k])});};
 rail.addEventListener('scroll',arrows,{passive:true});q('[data-prev]').onclick=()=>rail.scrollBy({left:-Math.max(60,rail.clientWidth*.7),behavior:'smooth'});q('[data-next]').onclick=()=>rail.scrollBy({left:Math.max(60,rail.clientWidth*.7),behavior:'smooth'});drawColors();onOpen?.(panel);
}
