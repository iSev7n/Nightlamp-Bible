import { openStudyLibrary } from './study-library.js';
import { iconButton, confirmThemed } from './design-system.js';
import { wordStudyContext, originalLanguagePanel } from './original-language.js';
// Translation-local formatting, stored inside the shared verse record for backup compatibility.
import { TRANSLATIONS } from './translations.js';
import { COLORS, paletteButtons } from './highlight-colors.js';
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
 el.onpointerdown=e=>{const word=e.target.closest('[data-word-index]');suppress=false;cancel();if(!word||e.button!==0||e.isPrimary===false)return;start={x:e.clientX,y:e.clientY};timer=setTimeout(()=>{if(!el.isConnected||document.querySelector('dialog[open]'))return;suppress=true;start=null;globalThis.getSelection?.()?.removeAllRanges();open(Number(word.dataset.wordIndex));},550);};
 el.onpointermove=e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)cancel();};
 el.onpointerup=el.onpointercancel=el.onpointerleave=cancel;
 el.oncontextmenu=e=>{if(e.target.closest('[data-word-index]'))e.preventDefault();};
 el.onclick=e=>{if(suppress){e.preventDefault();e.stopPropagation();suppress=false;}};
}
export function wordActions(verse,translation,index,style,onSave) {
 return new Promise(resolve=>{
  const word=tokenize(verse.text,translation).filter(t=>t.word)[index]?.text;
  if(!word){resolve(null);return;}
  const d=document.createElement('dialog');d.className='ws-dialog study-picker quick-word';d.setAttribute('aria-label','Quick word study');
  d.innerHTML=`<div class="ws-shell"><div class="nl-quick-head">${iconButton('close','Close','data-close')}</div><div class="nl-quick-preview"><h2></h2><p class="ws-ref"></p></div><div class="nl-quick-actions">${iconButton('bold','Bold','data-bold aria-pressed="false"')}${iconButton('underline','Underline','data-underline aria-pressed="false"')}${iconButton('copy','Copy word','data-copy')}${iconButton('close','Remove highlight color','data-clear')}</div><div class="study-swatches"></div><button type="button" data-more>All 15 colors</button><p class="nl-quick-status" role="status">Changes save automatically</p></div>`;
  const preview=d.querySelector('h2');preview.textContent=word;d.querySelector('.ws-ref').textContent=`${verse.book} ${verse.chapter}:${verse.verse} · ${translation}`;
  let marks=wordMarks(style,translation,verse.text),expanded=false,saving=false;
  const status=d.querySelector('.nl-quick-status'),shell=d.querySelector('.ws-shell');
  const links=originalLanguagePanel(wordStudyContext(verse,translation,index,word));
  const library=document.createElement('button');library.type='button';library.className='nl-button nl-ol-launch';library.textContent='Study Library →';library.onclick=()=>{if(saving)return;d.close();openStudyLibrary({...verse,translation});};links.append(library);shell.append(links);
  d.addEventListener('contextmenu',e=>e.preventDefault());globalThis.getSelection?.()?.removeAllRanges();
  const redraw=()=>{preview.className='';decorate(preview,marks[index]);for(const k of ['bold','underline'])d.querySelector(`[data-${k}]`).setAttribute('aria-pressed',String(!!marks[index]?.[k]));d.querySelectorAll('.study-swatch').forEach(b=>{const active=b.dataset.color===marks[index]?.color;b.setAttribute('aria-pressed',String(active));});};
  const apply=async patch=>{if(saving)return;const next=applyWordPatch(marks,[index],patch);if(JSON.stringify(next)===JSON.stringify(marks))return;saving=true;d.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='Saving…';try{await onSave(next);marks=next;status.textContent='Saved';redraw();}catch(err){console.error(err);status.textContent='Unable to save. Try again.';}finally{saving=false;d.querySelectorAll('button').forEach(b=>b.disabled=false);}};
  const draw=()=>{paletteButtons(d.querySelector('.study-swatches'),c=>apply({color:c}),{all:expanded,clear:false});d.querySelector('[data-more]').textContent=expanded?'Favorite colors':'All 15 colors';redraw();};
  d.querySelector('[data-more]').onclick=()=>{expanded=!expanded;draw();};d.querySelector('[data-bold]').onclick=()=>apply({bold:!marks[index]?.bold});d.querySelector('[data-underline]').onclick=()=>apply({underline:!marks[index]?.underline});d.querySelector('[data-clear]').onclick=()=>apply({color:null});d.querySelector('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(word);status.textContent='Copied';}catch{status.textContent='Clipboard unavailable';}};
  d.querySelector('[data-close]').onclick=()=>{if(!saving)d.close();};d.addEventListener('cancel',e=>{if(saving)e.preventDefault();});d.addEventListener('close',()=>{d.remove();resolve(null);},{once:true});document.body.append(d);draw();d.showModal();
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
