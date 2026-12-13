import {renderAudioSettings,audio} from './audio.js';
const $=id=>document.getElementById(id);
const groups=[
 ['reading','Reading','Translation, theme and text size','book','YOUR READING EXPERIENCE'],
 ['quiet','Quiet Place','A simpler space for Scripture','quiet','YOUR READING EXPERIENCE'],
 ['audio','Audio & Narration','Voice, speed and playback','audio','YOUR READING EXPERIENCE'],
 ['goals','Goals & Celebrations','Daily rhythm, animations and sounds','bell','MAKE IT YOURS'],
 ['study','Study Tools','Resources, notes and highlight colors','study','MAKE IT YOURS'],
 ['backup','Your Data','Back up or restore your reading history','data','APP & DATA'],
 ['about','About & Updates','App version, updates and sources','info','APP & DATA']
];
const paths={book:'<path d="M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14"/>',quiet:'<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z"/>',audio:'<path d="M3 14v-2a9 9 0 0 1 18 0v2M3 13h4v7H3zM17 13h4v7h-4z"/>',bell:'<path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 21h4"/>',study:'<path d="m3 9 9-5 9 5-9 5zM6 11v6l6 3 6-3v-6"/>',data:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>'};
let page='';
export function enhanceSettingsSwitches(root=$('settingsModal')){
 if(!root)return;
 for(const input of root.querySelectorAll('input[type="checkbox"][data-pref],input[type="checkbox"][data-audio-pref]')){
  input.setAttribute('role','switch');input.classList.add('nl-switch');input.closest('label')?.classList.add('nl-switch-row');
 }
}
export function refreshSettingsMenu(){
 const modal=$('settingsModal'),body=modal?.querySelector('.overlay-body');if(!body||!$('nl-settings-menu'))return;
 const content=$('nl-settings-content');
 for(const el of content.children)el.hidden=el.dataset.settingsSection!==page;
 content.hidden=!['reading','quiet','goals','backup'].includes(page);
 for(const el of body.children){
  if([content,$('nl-settings-menu'),$('nl-audio-settings')].includes(el))continue;
  const group=el.querySelector('#translationSelect')?'reading':el.querySelector('#nightlampCredits')?'about':el.tagName==='DETAILS'?'study':'';
  el.hidden=!group||page!==group;
  if(group==='about'&&page==='about')el.open=true;
 }
 const quiet=document.body.classList.contains('nl-quiet');
 for(const b of $('nl-settings-menu').querySelectorAll('[data-settings-page]'))b.hidden=quiet&&['goals','audio','study'].includes(b.dataset.settingsPage);
 for(const section of $('nl-settings-menu').querySelectorAll('.nl-settings-group'))section.hidden=![...section.querySelectorAll('button')].some(b=>!b.hidden);
 const badge=$('nl-quiet-badge');if(badge)badge.textContent=quiet?'On':'Off';
 $('nl-settings-menu').hidden=!!page;$('nl-audio-settings').hidden=page!=='audio';$('nl-settings-back').hidden=!page;
 modal.querySelector('.overlay-title').textContent=groups.find(g=>g[0]===page)?.[1]||'Settings';enhanceSettingsSwitches();
}
export function showSettingsPage(next=''){
 if(page==='audio'&&next!=='audio'&&audio.session?.preview)audio.stop();page=next;refreshSettingsMenu();
 if(page==='audio'){renderAudioSettings($('nl-audio-settings'));enhanceSettingsSwitches();}
 $('settingsModal').querySelector('.overlay-body').scrollTop=0;
}
export function setupSettingsMenu(){
 const modal=$('settingsModal'),body=modal.querySelector('.overlay-body'),head=modal.querySelector('.overlay-head');
 const back=document.createElement('button');back.id='nl-settings-back';back.className='iconbtn nl-ui-icon';back.setAttribute('aria-label','Back to settings');back.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>';back.hidden=true;head.prepend(back);back.onclick=()=>{showSettingsPage();$('nl-settings-menu').querySelector('button:not([hidden])')?.focus();};
 const menu=document.createElement('div');menu.id='nl-settings-menu';
 menu.innerHTML='<p class="nl-settings-intro">Make room for the way you read.</p>'+[...new Set(groups.map(g=>g[4]))].map(section=>`<section class="nl-settings-group"><h2>${section}</h2><div class="nl-settings-links">${groups.filter(g=>g[4]===section).map(([id,title,sub,icon])=>`<button class="nl-settings-link" data-settings-page="${id}"><span class="nl-settings-symbol"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[icon]}</svg></span><span class="nl-settings-link-copy"><strong>${title}</strong><small>${sub}</small></span>${id==='quiet'?'<span id="nl-quiet-badge" class="nl-settings-badge">Off</span>':''}<svg class="nl-settings-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`).join('')}</div></section>`).join('');
 body.prepend(menu);menu.onclick=e=>{const p=e.target.closest('[data-settings-page]')?.dataset.settingsPage;if(p){showSettingsPage(p);back.focus();}};
 const audioHost=document.createElement('div');audioHost.id='nl-audio-settings';audioHost.hidden=true;body.append(audioHost);
 new MutationObserver(()=>enhanceSettingsSwitches()).observe(body,{childList:true,subtree:true});showSettingsPage();
}
