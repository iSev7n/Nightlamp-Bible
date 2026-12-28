// One theme-aware picker for existing and dynamically created single-select controls.
// The original select remains the source of truth for values, validation, forms and events.
import {icon} from './design-system.js';
const titles={bookSelect:'Book',topBookSelect:'Book',chapterSelect:'Chapter',topChapterSelect:'Chapter',verseSelect:'Verse',quickTranslationSelect:'Bible translation',translationSelect:'Bible translation',noteTypeSelect:'Note type',notesTypeFilter:'Note type',hlFilterSelect:'Highlight type'};
const tick='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
export function pickerGroups(select) {
 const groups=[];
 for(const node of select.children){
  if(node.tagName==='OPTGROUP'&&!node.hidden)groups.push({label:node.label,options:[...node.children].filter(o=>o.tagName==='OPTION'&&!o.hidden)});
  else if(node.tagName==='OPTION'&&!node.hidden){
   if(!groups.length||groups.at(-1).label)groups.push({label:'',options:[]});
   groups.at(-1).options.push(node);
  }
 }
 return groups.filter(g=>g.options.length);
}
export function optionUnavailable(option){return !!(option.disabled||option.parentElement?.tagName==='OPTGROUP'&&option.parentElement.disabled);}
export function pickerTitle(select){
 const direct=select.getAttribute('aria-label')||titles[select.id]||select.getAttribute('title');
 if(direct)return direct;
 const label=select.labels?.[0];
 if(label){const copy=label.cloneNode(true);copy.querySelectorAll('select,input,button,textarea').forEach(n=>n.remove());const text=copy.textContent.trim();if(text)return text;}
 return 'Choose an option';
}
export function commitPickerChoice(select,option){
 if(!select.isConnected||select.disabled||optionUnavailable(option)||![...select.options].includes(option)||select.selectedIndex===option.index)return false;
 select.selectedIndex=option.index;
 select.dispatchEvent(new Event('input',{bubbles:true}));
 select.dispatchEvent(new Event('change',{bubbles:true}));
 return true;
}
let active=null,ready=false;
const proxies=new WeakMap();
function openPicker(select,trigger){
 if(active||!select.isConnected||select.disabled||select.multiple||select.size>1)return;
 const groups=pickerGroups(select);if(!groups.length)return;
 const translation=['quickTranslationSelect','translationSelect'].includes(select.id);
 const numeric=groups.length===1&&groups[0].options.length>7&&groups[0].options.every(o=>/^\d+$/.test(o.textContent.trim()));
 const d=el('dialog','nl-dialog nl-select-picker');
 d.setAttribute('aria-label',pickerTitle(select));
 d.dataset.kind=translation?'translation':numeric?'numeric':'list';
 const head=el('header','nl-picker-head'),title=el('h2','',pickerTitle(select));
 const close=el('button','nl-ui-icon');close.type='button';close.setAttribute('aria-label','Close');close.innerHTML=icon('close');close.onclick=()=>d.close();
 head.append(title,close);
 const body=el('div','nl-picker-body');d.append(head,body);
 // Search only where it earns its space, such as 66 books or many installed voices.
 if(!translation&&!numeric&&groups.reduce((n,g)=>n+g.options.length,0)>25){
  const search=el('input','nl-picker-search');search.type='search';search.placeholder='Search options';search.setAttribute('aria-label','Search options');
  head.after(search);search.addEventListener('input',()=>{
   const q=search.value.trim().toLocaleLowerCase();
   for(const b of body.querySelectorAll('.nl-picker-option'))b.hidden=!b.textContent.toLocaleLowerCase().includes(q);
   for(const section of body.querySelectorAll('.nl-picker-section'))section.hidden=![...section.querySelectorAll('.nl-picker-option')].some(b=>!b.hidden);
  });
 }
 let selectedButton=null;
 function addOption(option,parent,compact=false,language=''){
  const b=el('button','nl-picker-option');b.type='button';
  b.disabled=optionUnavailable(option);b.setAttribute('aria-pressed',String(option.selected));
  const copy=el('span','nl-picker-option-copy');
  copy.append(el('span','nl-picker-option-label',compact?option.value:option.textContent.trim()));
  if(language)copy.append(el('small','nl-picker-language',language));
  b.append(copy);
  if(option.selected){const check=el('span','nl-picker-check');check.innerHTML=tick;b.append(check);selectedButton=b;}
  b.onclick=()=>{if(b.disabled)return;d.close();commitPickerChoice(select,option);};
  parent.append(b);
 }
 function section(label,cls=''){
  const s=el('section','nl-picker-section');if(label)s.append(el('h3','',label));
  const list=el('div','nl-picker-list '+cls);s.append(list);body.append(s);return list;
 }
 if(translation){
  const english=groups.find(g=>g.label==='English');
  if(english){const grid=section('English','nl-picker-translations');for(const o of english.options)addOption(o,grid,true);}
  const other=groups.filter(g=>g!==english);
  if(other.length){const grid=section('Other languages','nl-picker-languages');for(const g of other)for(const o of g.options)addOption(o,grid,true,g.label);}
 }else for(const g of groups){const list=section(g.label,numeric?'nl-picker-numeric':'');for(const o of g.options)addOption(o,list);}
 active=d;
 trigger.setAttribute('aria-expanded','true');
 d.addEventListener('close',()=>{
  if(active===d)active=null;
  trigger.setAttribute('aria-expanded','false');
  d.remove();
  if(trigger.isConnected&&!trigger.disabled&&!trigger.closest('[hidden]')&&select.dataset.pref!=='theme')trigger.focus({preventScroll:true});
  else trigger.blur();
 },{once:true});
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
 document.body.append(d);
 try{d.showModal();}catch(error){active=null;trigger.setAttribute('aria-expanded','false');d.remove();console.warn('Nightlamp picker could not open',error);}
 // Start with the selected option visible. The translation grid remains at its top.
 if(selectedButton&&!translation)selectedButton.scrollIntoView({block:'nearest'});
 if(selectedButton&&!selectedButton.disabled)selectedButton.focus({preventScroll:true});else close.focus({preventScroll:true});
}
// Native selects remain visible and own the value. A real HTML button is the
// hit target (including on Android), so neither native picker nor pointer-cancel
// interception can swallow a tap. The button shares the same layout box.
function syncProxy(select,button){
 const disabled=select.disabled||!select.options.length;
 if(button.disabled!==disabled)button.disabled=disabled;
 const label=pickerTitle(select)+': '+(select.selectedOptions[0]?.textContent.trim()||'Choose an option');
 if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
}
function enhance(select){
 if(proxies.has(select)||select.multiple||select.size>1||!select.isConnected)return;
 const quick=select.id==='quickTranslationSelect';
 const parent=select.parentElement;if(!parent)return;
 const button=el('button','nl-select-trigger');button.type='button';
 button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');
 const wrap=quick?parent:el('span','nl-select-wrap');
 if(!quick){parent.insertBefore(wrap,select);wrap.append(select);}
 wrap.append(button);
 select.classList.add('nl-picker-native');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
 proxies.set(select,button);
 const sync=()=>syncProxy(select,button);
 sync();
 select.addEventListener('input',sync);select.addEventListener('change',sync);
 button.addEventListener('focus',sync);
 button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();sync();if(!button.disabled)openPicker(select,button);});
 button.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();sync();if(!button.disabled)openPicker(select,button);}});
}
export function setupSelectPickers(){
 if(ready)return;ready=true;
 function scan(node){if(node.nodeType!==1)return;if(node.matches('select'))enhance(node);node.querySelectorAll('select').forEach(enhance);}
 scan(document.documentElement);
 // Handle dynamically rendered views and option lists, without replacing the
 // actual source elements or observing every unrelated text change.
 let syncQueued=false;
 const observer=new MutationObserver(records=>{
  for(const r of records){
   const element=r.target.nodeType===1?r.target:r.target.parentElement;
   const select=element?.closest('select');
   if(select){enhance(select);const button=proxies.get(select);if(button)syncProxy(select,button);}
   if(r.type==='childList')for(const node of r.addedNodes)scan(node);
  }
  if(active&&!active.isConnected)active=null;
  // Programmatic .value assignments do not emit change events; after a render
  // refresh accessible button names without altering the native visible values.
  if(!syncQueued){syncQueued=true;requestAnimationFrame(()=>{syncQueued=false;for(const s of document.querySelectorAll('select.nl-picker-native')){const b=proxies.get(s);if(b)syncProxy(s,b);}});}
 });
 observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','selected','hidden','label'],characterData:true});
}
