import { icon, iconButton } from './design-system.js';
// Stable palette IDs: never rename the original five (saved study data uses them).
export const PALETTE = [
 ['gold','Gold','#f6d477','#e6b94d','Promise'],['mint','Mint','#8ce3cf','#41cbb4','Command'],['lav','Lavender','#cbb4ff','#a88aff','Prophecy'],['rose','Rose','#ffacc0','#f05b83','Warning'],['sky','Sky','#a6d5ff','#72b8ed','Fulfillment'],
 ['lemon','Lemon','#fff176','#d5c332'],['orange','Orange','#ffb366','#f18b33'],['coral','Coral','#ff8079','#f16c62'],['red','Red','#ff5252','#f04747'],['peach','Peach','#ffd0ad','#e6a77c'],['lime','Lime','#c3ed80','#a4d64d'],['green','Green','#74cc78','#58b962'],['teal','Teal','#49bcb7','#35aaa5'],['blue','Blue','#719aff','#678cff'],['silver','Silver','#c5cbd3','#a4aebc']
].map(([id,name,hex,icon,label])=>({id,name,hex,icon,label:label||name}));
export const COLORS=PALETTE.map(c=>c.id);
export const ICON_COLORS=Object.fromEntries(PALETTE.map(c=>[c.id,c.icon]));
export const DEFAULT_LABELS=Object.fromEntries(PALETTE.map(c=>[c.id,c.label]));
export const colorInfo=id=>PALETTE.find(c=>c.id===id);
export function normalizeFavorites(value){return Array.isArray(value)?[...new Set(value.filter(c=>COLORS.includes(c)))].slice(0,5):COLORS.slice(0,5);}
let favorites=normalizeFavorites(null), labels={...DEFAULT_LABELS};
export function setPalettePreferences(f,l){favorites=normalizeFavorites(f);labels={...DEFAULT_LABELS,...l};}
export function paletteFavorites(){return [...favorites];}
export function colorLabel(id){const c=colorInfo(id);return c?`${c.name}${labels[id]&&labels[id]!==c.name?' · '+labels[id]:''}`:'No color';}
export function installPaletteCSS(){const style=document.createElement('style');style.id='study-palette-css';style.textContent=PALETTE.map(c=>`.ws-color-${c.id}{background:${c.hex}!important;color:#172027!important}.verse.hl-${c.id}{background:color-mix(in srgb,${c.hex} 17%,transparent);border-color:color-mix(in srgb,${c.icon} 55%,transparent)}.nl-scripture.nl-whole-${c.id} .nl-word-text{background:color-mix(in srgb,${c.hex} 23%,transparent)} `).join('\n');document.head.append(style);}
if(typeof document!=='undefined') installPaletteCSS();
export function paletteButtons(container,onChoose,{all=false,clear=true}={}){
 container.replaceChildren();const ids=all?COLORS:favorites;
 for(const id of ids){const c=colorInfo(id),b=document.createElement('button');b.type='button';b.className='study-swatch ws-color-'+id;b.dataset.color=id;b.title=colorLabel(id);b.setAttribute('aria-label',b.title);b.onclick=()=>onChoose(id);container.append(b);}
 if(clear){const b=document.createElement('button');b.type='button';b.className='study-swatch study-clear';b.innerHTML=icon('close');b.title='Remove highlight color';b.setAttribute('aria-label',b.title);b.onclick=()=>onChoose('none');container.append(b);}
}
export function chooseHighlight(){return new Promise(resolve=>{const d=document.createElement('dialog');d.className='ws-dialog study-picker';d.setAttribute('aria-label','Highlight Scripture');d.innerHTML=`<div class="ws-shell"><div class="nl-dialog-head"><h2>Highlight verse</h2>${iconButton('close','Close','data-cancel')}</div><p class="ws-ref">Favorite colors</p><div class="study-swatches"></div><button type="button" data-more>All 15 colors</button><button type="button" data-words>Word by Word Highlights →</button></div>`;let result=null,expanded=false;const finish=v=>{result=v;d.close();};const draw=()=>{paletteButtons(d.querySelector('.study-swatches'),finish,{all:expanded});d.querySelector('.ws-ref').textContent=expanded?'All colors':'Favorite colors';d.querySelector('[data-more]').textContent=expanded?'Favorite colors':'All 15 colors';};d.querySelector('[data-more]').onclick=()=>{expanded=!expanded;draw();};d.querySelector('[data-words]').onclick=()=>finish('words');d.querySelector('[data-cancel]').onclick=()=>d.close();d.addEventListener('close',()=>{d.remove();resolve(result);},{once:true});document.body.append(d);draw();d.showModal();});}
