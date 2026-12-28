import {renderAudioSettings,audio} from './audio.js';
import {icon} from './design-system.js';
const $=id=>document.getElementById(id);
const groups={
 '':[
 ['READING EXPERIENCE',[['appearance','Appearance & Text','Theme, font and text sizes','palette'],['reading','Bible & Scroll','Translation and reading preferences','book'],['quiet','Quiet Place','Distraction-free reading','quiet'],['audio','Audio & Narration','Voice, speed and playback','audio']]],
 ['CUSTOMIZATION',[['goals','Goals & Celebrations','Daily goal, animations and sounds','flame'],['study','Study Tools','Resources, note categories and highlight colors','dictionary']]],
 ['HELP',[['howto','How to use Nightlamp','Guided tour and reading tips','info']]],
 ['APP & DATA',[['backup','Your Data','Back up, restore and recover reading history','data'],['about','About & Updates','Software, offline resources and licenses','info']]]],
 study:[['STUDY RESOURCES',[['study-library','Study Library','Dictionary, notes, people and themes','dictionary'],['original-language','Original-language study','Hebrew and Greek lexicon','book']]],['PERSONALIZE',[['note-types','Note categories','Add or organize note types','notes'],['highlight-colors','Highlight colors','Meanings and favorites','palette']]]],
 backup:[['READING DATA',[['backup-files','Backup & Restore','Export or import your reading history','data'],['recovery','Data recovery','Local safety snapshot and protection','clock']]]],
 about:[['SOFTWARE',[['software','Software updates','Check and install releases','info'],['release-notes','Release notes','What changed by version','notes'],['offline','Offline resources','Bible and study downloads','dictionary']]],['INFORMATION',[['recovery','Data recovery','Safety copies and recovery','data'],['licenses','Sources & licenses','Resource attribution and permissions','book'],['about-app','About Nightlamp','Version and application information','info']]]],
 offline:[['OFFLINE RESOURCES',[['reading','Bible translations','Translations are stored after selection','book'],['study-library','Study Library','Download study resources','dictionary'],['original-language','Original-language pack','Download Hebrew and Greek data','book'],['software','Repair app files','Repair from software updates','info']]]]
};
const custom={
 quiet:'<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z"/>',
 audio:'<path d="M3 14v-2a9 9 0 0 1 18 0v2M3 13h4v7H3zM17 13h4v7h-4z"/>',
 data:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0"/>'
};
const svg=name=>custom[name]?'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+custom[name]+'</svg>':icon(name);
const labels=new Map();
for(const group of Object.values(groups))for(const [,rows] of group)for(const [id,title] of rows)if(!labels.has(id))labels.set(id,title);
let page='',trail=[];
export function enhanceSettingsSwitches(root=$('settingsModal')){
 if(!root)return;
 for(const input of root.querySelectorAll('input[type="checkbox"][data-pref],input[type="checkbox"][data-audio-pref]')){
  input.setAttribute('role','switch');input.classList.add('nl-switch');input.closest('label')?.classList.add('nl-switch-row');
 }
}
function menuMarkup(groupsForPage){
 return groupsForPage.map(([section,rows])=>'<section class="nl-settings-group"><h2>'+section+'</h2><div class="nl-settings-links">'+rows.map(([id,title,sub,symbol])=>'<button type="button" class="nl-settings-link" data-settings-page="'+id+'"><span class="nl-settings-symbol">'+svg(symbol)+'</span><span class="nl-settings-link-copy"><strong>'+title+'</strong><small>'+sub+'</small></span>'+(id==='quiet'?'<span id="nl-quiet-badge" class="nl-settings-badge">Off</span>':'')+'<svg class="nl-settings-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>').join('')+'</div></section>').join('');
}
export function refreshSettingsMenu(){
 const modal=$('settingsModal'),body=modal?.querySelector('.overlay-body'),menu=$('nl-settings-menu');if(!body||!menu)return;
 const content=$('nl-settings-content'),updates=$('nl-update-settings');
 const contentPage=page==='backup-files'?'backup':page;
 // Keep the real, persistent controls mounted; only visibility changes.
 for(const el of content.children)el.hidden=el.dataset.settingsSection!==contentPage;
 content.hidden=!['appearance','reading','quiet','goals','backup-files'].includes(page);
 for(const el of body.querySelectorAll('[data-settings-view]')){
   const visible=el.dataset.settingsView.split(' ').includes(page);
   el.hidden=!visible;
   if(visible&&el.tagName==='DETAILS')el.open=true;
 }
 updates.hidden=!['software','release-notes','recovery'].includes(page);
 $('nl-audio-settings').hidden=page!=='audio';
 menu.hidden=!groups[page];
 if(menu.dataset.page!==page){
   menu.dataset.page=page;
   menu.innerHTML=groups[page]?menuMarkup(groups[page]):'';
 }
 const quiet=document.body.classList.contains('nl-quiet');
 for(const b of menu.querySelectorAll('[data-settings-page]'))b.hidden=quiet&&['goals','audio','study'].includes(b.dataset.settingsPage);
 for(const section of menu.querySelectorAll('.nl-settings-group'))section.hidden=![...section.querySelectorAll('button')].some(b=>!b.hidden);
 const badge=$('nl-quiet-badge');if(badge)badge.textContent=quiet?'On':'Off';
 $('nl-settings-back').hidden=!page;
 modal.querySelector('.overlay-title').textContent=labels.get(page)||'Settings';
 enhanceSettingsSwitches();
}
export function showSettingsPage(next=''){
 if(next===''){trail=[];}
 else if(next!==page){trail.push(page);}
 activate(next);
}
function activate(next){
 if(page==='audio'&&next!=='audio'&&audio.session?.preview)audio.stop();
 page=next;refreshSettingsMenu();
 if(page==='audio'){renderAudioSettings($('nl-audio-settings'));enhanceSettingsSwitches();}
 $('settingsModal').querySelector('.overlay-body').scrollTop=0;
}
export function setupSettingsMenu(){
 const modal=$('settingsModal'),body=modal.querySelector('.overlay-body'),head=modal.querySelector('.overlay-head');
 const back=document.createElement('button');back.id='nl-settings-back';back.className='iconbtn nl-ui-icon';back.setAttribute('aria-label','Back');back.innerHTML=icon('back');back.hidden=true;head.prepend(back);
 back.onclick=()=>{activate(trail.pop()||'');const target=$('nl-settings-menu').querySelector('button:not([hidden])');if(target)target.focus();else if(!back.hidden)back.focus();};
 const menu=document.createElement('div');menu.id='nl-settings-menu';
 // The About hub shows the version card first, followed by its navigation.
 body.insertBefore(menu,$('nl-update-settings'));
 menu.onclick=e=>{const p=e.target.closest('[data-settings-page]')?.dataset.settingsPage;if(p){showSettingsPage(p);back.focus();}};
 const audioHost=document.createElement('div');audioHost.id='nl-audio-settings';audioHost.hidden=true;body.append(audioHost);
 document.addEventListener('nl-update-settings-rendered',refreshSettingsMenu);
 new MutationObserver(()=>enhanceSettingsSwitches()).observe(body,{childList:true,subtree:true});
 showSettingsPage();
}
