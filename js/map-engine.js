// Nightlamp offline geographic layers. Equirectangular display, WGS84 longitude/latitude.
export const MAP_LAYERS={terrain:'Terrain',territories:'Biblical Territories',parchment:'Parchment',outline:'Outline'};
import {scopedName} from './environment.js';
const PREF=scopedName('nightlamp-geography-layer');
export function loadMapLayer(){try{const s=localStorage.getItem(PREF);return s==='land-cover'?'territories':Object.hasOwn(MAP_LAYERS,s)?s:'terrain'}catch{return 'terrain'}}
export function saveMapLayer(layer){try{localStorage.setItem(PREF,layer)}catch{}}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const clampZoom=v=>clamp(v,8,6000);
export const clampCenter=c=>[clamp(c[0],-12,68),clamp(c[1],5,55)];
export function longitudeFactor(lat){return Math.max(.35,Math.cos(lat*Math.PI/180))}
export function viewport(center,scale,w,h){const k=longitudeFactor(center[1]);return [center[0]-w/(2*scale*k),center[1]-h/(2*scale),center[0]+w/(2*scale*k),center[1]+h/(2*scale)]}
export const overlaps=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
export function detailLevel(scale){return scale>=650?12:scale>=100?10:8}
export function visibleTiles(index,center,scale,w,h){const bounds=viewport(center,scale,w,h),level=detailLevel(scale);return index.filter(t=>t.z<=level&&overlaps(t.bounds,bounds)).sort((a,b)=>a.z-b.z)}
function bounds(rings){let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity;for(const ring of rings)for(const [x,y] of ring){west=Math.min(west,x);south=Math.min(south,y);east=Math.max(east,x);north=Math.max(north,y)}return [west,south,east,north]}
let pending;
export function loadMapData(){const get=async p=>{const r=await fetch('./'+p);if(!r.ok)throw Error('Offline map asset unavailable');return r.json()};return pending??=Promise.all([get('data/atlas/map-vectors.json'),get('data/atlas/territories-joshua.json'),get('assets/maps/detail-index.json')]).then(([world,territories,index])=>({land:world.land.map(r=>({r,b:bounds(r)})),lakes:world.lakes.map(r=>({r,b:bounds(r)})),rivers:world.rivers.map(r=>({r:[r],b:bounds([r])})),territories,index})).catch(e=>{pending=null;throw e})}
const images=new Map();
function image(file,redraw){let e=images.get(file);if(!e){const img=new Image();e={img,ready:false,failed:false,callbacks:new Set()};images.set(file,e);img.onload=()=>{e.ready=true;for(const cb of e.callbacks)cb();e.callbacks.clear()};img.onerror=()=>{e.failed=true;e.callbacks.clear()};img.src='./'+file}if(!e.ready&&!e.failed)e.callbacks.add(redraw);return e.ready?e.img:null}
function trace(g,rings,project,closed=true){for(const ring of rings){ring.forEach((p,i)=>{const [x,y]=project(...p);i?g.lineTo(x,y):g.moveTo(x,y)});if(closed)g.closePath()}}
function fillRings(g,objects,project,color,outline,width=1){g.beginPath();for(const o of objects)trace(g,o.r,project);g.fillStyle=color;g.fill('evenodd');if(outline){g.strokeStyle=outline;g.lineWidth=width;g.stroke()}}
function blit(g,img,b,project){const [x,y]=project(b[0],b[3]),[r,t]=project(b[2],b[1]);g.drawImage(img,x,y,r-x,t-y)}
export function renderBasemap(g,data,layer,center,scale,w,h,project,redraw){
 const view=viewport(center,scale,w,h),land=data.land.filter(o=>overlaps(o.b,view)),lakes=data.lakes.filter(o=>overlaps(o.b,view)),rivers=data.rivers.filter(o=>overlaps(o.b,view));
 const water=layer==='parchment'?'#b9ced1':layer==='outline'?'#b7d8e8':'#b7dbeb';
 const base=layer==='parchment'?'#e5d5b5':layer==='outline'?'#f7f1e2':'#e5dfc6';
 g.fillStyle=water;g.fillRect(0,0,w,h);fillRings(g,land,project,base);
 let level=0;
 if(layer==='terrain'||layer==='parchment'){
  g.save();g.beginPath();for(const o of land)trace(g,o.r,project);g.clip('evenodd');
  const img=image('assets/maps/'+(layer==='parchment'?'parchment':'terrain')+'.webp',redraw);if(img)blit(g,img,[-12,5,68,55],project);
  if(layer==='parchment')g.filter='sepia(.55) saturate(.65) brightness(1.05)';
  for(const tile of visibleTiles(data.index,center,scale,w,h)){const img=image(tile.file,redraw);if(img){blit(g,img,tile.bounds,project);level=Math.max(level,tile.z)}}
  g.restore();
 }
 if(layer==='territories'&&scale<=1400){g.save();g.beginPath();for(const o of land)trace(g,o.r,project);g.clip('evenodd');for(const t of data.territories.territories){if(!overlaps(bounds(t.rings),view))continue;g.beginPath();trace(g,t.rings,project);g.globalAlpha=.84;g.fillStyle=t.color;g.fill('evenodd');g.globalAlpha=1;g.strokeStyle='#897a4c';g.lineWidth=.8;g.stroke()}g.restore()}
 // Crisp water and river geometry drawn after raster, independent of zoom.
 g.beginPath();for(const o of land)trace(g,o.r,project);g.strokeStyle=layer==='parchment'?'#988b72':'#7197a0';g.lineWidth=.85;g.stroke();
 fillRings(g,lakes,project,water,'#729eab',.9);
 g.beginPath();for(const o of rivers)trace(g,o.r,project,false);g.strokeStyle='#77a7bc';g.lineWidth=scale>350?1.2:.75;g.stroke();
 return level;
}
// Declutter labels. Keep selected place first and prevent text under controls.
export function makeLabeler(g,w,h,{reserveControls=true}={}){
 const occupied=reserveControls?[{x:w-42,y:0,w:42,h:111},{x:4,y:h-38,w:125,h:38}]:[];
 return function label(name,x,y,{selected=false,font,fill='#fff9eb',stroke='#39473f',align='marker',priority=false}={}){
  g.font=font||(selected?'bold 12px':'600 11px')+' system-ui';g.textAlign='left';g.textBaseline='alphabetic';
  const tw=g.measureText(name).width;if(tw>w-12||x<0||x>w||y<0||y>h)return false;
  const positions=align==='center'?[[x-tw/2,y],[x-tw/2,y-13],[x-tw/2,y+15]]:[[x+10,y-9],[x-tw-10,y-9],[x+10,y+17],[x-tw-10,y+17],[x-tw/2,y-20],[x-tw/2,y+29]];
  let found=null;for(const [a,b] of positions){const tx=clamp(a,4,w-tw-4),ty=clamp(b,14,h-5),r={x:tx-2,y:ty-12,w:tw+4,h:15};if(!occupied.some(o=>r.x<o.x+o.w&&r.x+r.w>o.x&&r.y<o.y+o.h&&r.y+r.h>o.y)){found={tx,ty,r};break}}
  if(!found&&!(selected||priority))return false;
  if(!found){const tx=clamp(x+10,4,w-tw-4),ty=clamp(y-10,14,h-5);found={tx,ty,r:{x:tx,y:ty-12,w:tw,h:15}}}
  const {tx,ty,r}=found;occupied.push(r);if(align==='marker'&&Math.hypot(tx-x,ty-y)>25){g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty-4);g.strokeStyle='#71654b';g.lineWidth=.7;g.stroke()}
  g.lineWidth=3;g.strokeStyle=stroke;g.strokeText(name,tx,ty);g.fillStyle=fill;g.fillText(name,tx,ty);return true;
 }
}
const features=[[33,32.65,'Mediterranean Sea'],[32.75,29,'Gulf of Suez'],[35.59,32.82,'Sea of Galilee'],[35.48,31.49,'Dead Sea'],[35.55,32.2,'Jordan River'],[31.15,30.05,'Nile'],[44.35,33.5,'Tigris'],[42.5,35.5,'Euphrates']];
export function contextLabels(label,data,layer,scale,project){
 if(layer==='territories'&&scale<=1400)for(const t of data.territories.territories){const [x,y]=project(...t.label);label(t.name.toUpperCase(),x,y,{font:'bold 11px system-ui',fill:'#443821',stroke:'#fbf2d9',align:'center'})}
 for(const [lon,lat,name] of features){const [x,y]=project(lon,lat);label(name,x,y,{font:'italic 11px Georgia',fill:'#235f78',stroke:'#e1f4ff',align:'center'})}
}
export function scaleBar(g,scale,w,h){const kmPerPx=111.195/scale;const target=75*kmPerPx;const power=10**Math.floor(Math.log10(target));const km=[1,2,5,10].map(v=>v*power).filter(v=>v<=target).at(-1)||power;const px=km/kmPerPx;const text=km>=1?km+' km':Math.round(km*1000)+' m';g.font='11px system-ui';g.strokeStyle='#283941';g.lineWidth=3;g.strokeText(text,12,h-17);g.fillStyle='#fff';g.fillText(text,12,h-17);g.fillStyle='#36464d';g.fillRect(12,h-12,px,4);g.fillStyle='#fff';g.fillRect(12,h-11,px/2,2)}
export function layerCaption(layer,level,scale){if(layer==='territories')return scale>1400?'Joshua 13–19 · Zoom out for schematic boundaries':'Joshua 13–19 · Approximate tribal allotments';if(layer==='outline')return 'Modern coastline and rivers · Proposed ancient locations';return level? 'Detailed modern relief · Proposed ancient locations':'Regional overview · Detailed coverage varies by area'}
export function zoomAt(view,factor,x,y,w,h){const old=view.scale,scale=clampZoom(old*factor),k=longitudeFactor(view.center[1]),lon=view.center[0]+(x-w/2)/(old*k),lat=view.center[1]-(y-h/2)/old;const cy=lat+(y-h/2)/scale;return {center:clampCenter([lon-(x-w/2)/(scale*longitudeFactor(cy)),cy]),scale}}
export function attachMapGestures(canvas,{getView,setView,onTap,onStart=()=>{}}){
 const pointers=new Map();let state=null,moved=false;const local=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};const mid=()=>{const [a,b]=[...pointers.values()];return b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a};const distance=()=>{const [a,b]=[...pointers.values()];return b?Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])):1};
 function reset(){if(!pointers.size){state=null;return}const v=getView();state=v?.center&&v?.scale?{view:{center:[...v.center],scale:v.scale},mid:mid(),dist:distance(),count:pointers.size}:null}
 canvas.onpointerdown=e=>{if(pointers.size>=2)return;onStart();if(!pointers.size)moved=false;else moved=true;pointers.set(e.pointerId,local(e));canvas.setPointerCapture(e.pointerId);reset()};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId)||!state)return;pointers.set(e.pointerId,local(e));const m=mid(),dx=m[0]-state.mid[0],dy=m[1]-state.mid[1];if(Math.hypot(dx,dy)>4||pointers.size>1)moved=true;if(!moved)return;const v=zoomAt(state.view,pointers.size>1?distance()/state.dist:1,state.mid[0],state.mid[1],canvas.clientWidth,canvas.clientHeight);v.center=clampCenter([v.center[0]-dx/(v.scale*longitudeFactor(v.center[1])),v.center[1]+dy/v.scale]);setView(v)};
 canvas.onpointerup=e=>{if(!pointers.has(e.pointerId))return;const tap=!moved&&pointers.size===1,xy=local(e);pointers.delete(e.pointerId);reset();if(tap)onTap(...xy)};
 canvas.onpointercancel=e=>{pointers.delete(e.pointerId);moved=true;reset()};canvas.onlostpointercapture=e=>{if(pointers.delete(e.pointerId)){moved=true;reset()}};
 canvas.onwheel=e=>{e.preventDefault();const v=getView();if(!v?.scale)return;onStart();setView(zoomAt(v,e.deltaY<0?1.18:1/1.18,...local(e),canvas.clientWidth,canvas.clientHeight))};
}
