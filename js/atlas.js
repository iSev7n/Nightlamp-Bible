import {icon} from './design-system.js';
import {MAP_LAYERS,loadMapData,loadMapLayer,saveMapLayer,renderBasemap,makeLabeler,contextLabels,scaleBar,layerCaption,attachMapGestures,clampZoom,longitudeFactor} from './map-engine.js';
import {loadReferencePlaces,chapterReferences,relatedReferences,refText,isRegion,inRegionalMap} from './geography-references.js';
let packPromise;
const getPack=()=>packPromise??=Promise.all(['places','names','eponyms','world'].map(async f=>{const r=await fetch('./data/atlas/'+f+'.json');if(!r.ok)throw Error('Atlas data unavailable');return r.json()}));
const elt=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const btn=(label,fn,ic)=>{const b=elt('button','nl-button');b.type='button';if(ic)b.innerHTML=icon(ic);b.append(document.createTextNode(label));b.onclick=fn;return b};
const fmt=r=>r?r[0]+' '+r[1]+':'+r[2]:'No registry reference';
function line(a,b){const e=elt('div','atlas-line');e.append(elt('span','',a),elt('span','',b));return e}
function row(title,subtitle,fn,ic='pin'){const b=elt('button','atlas-row');b.type='button';b.innerHTML=icon(ic);const d=elt('div');d.append(elt('strong','',title),elt('small','',subtitle));b.append(d);b.onclick=fn;return b}
function link(label,url){const a=elt('a','',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
export async function renderAtlas(host,context){
 const wrap=elt('section','atlas-wrap');host.replaceChildren(wrap);wrap.append(elt('p','atlas-muted','Loading Biblical Atlas…'));
 let data,referencePlaces,mapData;try{[data,referencePlaces,mapData]=await Promise.all([getPack(),loadReferencePlaces(),loadMapData()])}catch(e){wrap.textContent=e.message;return}
 if(!wrap.isConnected)return;
 const [,names,tribes,world]=data;const places=referencePlaces;const passagePlaces=chapterReferences(places,context.book,context.chapter);
 let mode='map',query='',selected=passagePlaces.find(x=>x.refs.some(r=>r[2]===context.verse))?.p||passagePlaces[0]?.p||places.find(p=>p.n==='Jerusalem'),ci=0,center=[35.05,32.35],zoom=128,limit=40,activeName=null,activeTribe=null,draw=()=>{},layer=loadMapLayer();
 wrap.replaceChildren();host.scrollTop=0;if(inRegionalMap(selected?.c[0]))center=[selected.c[0][1],selected.c[0][2]];
 if(context.back){const back=btn('Passage geography',context.back,'back');back.classList.add('atlas-back');wrap.append(back)}
 const heading=elt('div','atlas-title');heading.innerHTML=icon('atlas');const h=elt('div');h.append(elt('h2','','Biblical Atlas'),elt('p','atlas-muted','Places, names and tribes'));heading.append(h);
 const contextCard=elt('div','atlas-card');contextCard.append(elt('div','nl-eyebrow','Current passage'),elt('strong','',context.book+' '+context.chapter+':'+context.verse));
 const matches=passagePlaces.map(x=>x.p);
 if(matches.length){contextCard.append(elt('p','atlas-muted','Places referenced in this chapter:'));const choices=elt('div','atlas-actions');matches.slice(0,6).forEach(p=>choices.append(btn(p.n,()=>pick(p))));contextCard.append(choices)}
 else contextCard.append(elt('p','atlas-muted','Search the atlas to explore related locations.'));
 const search=elt('label','atlas-search');search.innerHTML=icon('search');const input=elt('input');input.placeholder='Search places, names or tribes';input.setAttribute('aria-label','Search Atlas');input.type='search';search.append(input);
 const tabbar=elt('div','atlas-tabs');const body=elt('div','atlas-wrap');const credits=elt('details','atlas-credits');credits.append(elt('summary','','Atlas sources & information'));const cr=elt('p');cr.append('Data adapted from ',link('Atlas Biblica','https://github.com/Gutenback/atlas-biblica-data'),' (CC BY 4.0), STEPBible and OpenBible.info (CC BY 4.0). Natural Earth basemap (public domain). Modern coastline, not ancient boundaries. ',link('Attribution','./data/atlas/ATTRIBUTION.md'));credits.append(cr);
 wrap.append(heading,contextCard,search,tabbar,body);
 const tabs=[['map','Map','atlas'],['places','Places','pin'],['names','Names','people'],['tribes','Tribes','route']];
 for(const [key,label,ic] of tabs){const b=btn(label,()=>{mode=key;limit=40;render()},ic);b.dataset.mode=key;tabbar.append(b)}
 function pick(p){selected=p;ci=0;mode='map';query='';input.value='';if(inRegionalMap(p.c[0])){center=[p.c[0][1],p.c[0][2]];zoom=180}render()}
 input.oninput=()=>{query=input.value.trim().toLowerCase();limit=40;activeName=null;activeTribe=null;render()};
 function item(p){const r=row(p.n, p.refs.length+' Scripture references · '+(p.types.join(', ')||'Place')+(p.c.length?'':' · Unlocated'),()=>pick(p));if(p===selected)r.classList.add('active');return r}
 function render(){
  for(const b of tabbar.children)b.classList.toggle('active',b.dataset.mode===mode);body.replaceChildren();
  const filtered=places.filter(p=>!query||[p.n,p.sourceName,p.id,...p.c.map(c=>c[0])].some(v=>v.toLowerCase().includes(query)));
  if(mode==='map'){
   if(query&&filtered.length&&!filtered.includes(selected)){selected=filtered[0];ci=0;if(inRegionalMap(selected.c[0]))center=[selected.c[0][1],selected.c[0][2]]}
   const mapHead=elt('div','geo-maphead');const layerSelect=elt('select','geo-layer');layerSelect.setAttribute('aria-label','Atlas map layer');for(const [k,n] of Object.entries(MAP_LAYERS)){const o=elt('option','',n);o.value=k;layerSelect.append(o)}layerSelect.value=layer;layerSelect.onchange=()=>{layer=layerSelect.value;saveMapLayer(layer);territoryDetails.hidden=layer!=='territories';draw()};mapHead.append(elt('strong','','Atlas map'),layerSelect);body.append(mapHead);
   const map=elt('div','atlas-map'),canvas=elt('canvas'),controls=elt('div','atlas-map-controls'),caption=elt('div','atlas-map-caption','Modern coastline · Tap a marker · Drag to pan');map.append(canvas,controls);body.append(map,caption);const territoryDetails=elt('details','geo-references geo-territories');territoryDetails.hidden=layer!=='territories';territoryDetails.append(elt('summary','','Tribal allotments · Joshua 13–19'));const tlist=elt('div','geo-ref-list');for(const t of mapData.territories.territories){const ch=Number(t.reference.match(/Joshua (\d+)/)?.[1]||13),v=Number(t.reference.match(/:(\d+)/)?.[1]||1);tlist.append(btn(t.name+' · '+t.reference,()=>context.openVerse?context.openVerse('Joshua',ch,v):context.navigate?.('Joshua',ch,v)))}territoryDetails.append(tlist,elt('p','atlas-muted','Approximate allotments, not historical proof of control.'));body.append(territoryDetails);
   const zoomBy=a=>{zoom=clampZoom(zoom*a);draw()};const ctrl=(label,ic,fn)=>{const b=btn('',fn,ic);b.setAttribute('aria-label',label);b.title=label;return b};controls.append(ctrl('Zoom in','plus',()=>zoomBy(1.4)),ctrl('Zoom out','minus',()=>zoomBy(.714)),ctrl('Center on selected location','locate',()=>{center=inRegionalMap(selected?.c[ci])?[selected.c[ci][1],selected.c[ci][2]]:[35.05,32.35];zoom=128;draw()}));
   let hits=[];const g=canvas.getContext('2d');
   draw=()=>{if(!canvas.isConnected)return;const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr;g.setTransform(dpr,0,0,dpr,0,0);
    const factor=longitudeFactor(center[1]);const project=(x,y)=>[w/2+(x-center[0])*zoom*factor,h/2-(y-center[1])*zoom];const level=renderBasemap(g,mapData,layer,center,zoom,w,h,project,draw);caption.textContent=layerCaption(layer,level,zoom);
    hits=[];let occupied=new Set();const labels=[];
    function marker(p,index,chosen){const c=p.c[index];if(!inRegionalMap(c))return;const [x,y]=project(c[1],c[2]);if(x<3||x>w-3||y<4||y>h-4)return;const cell=Math.floor(x/22)+','+Math.floor(y/22);if(!chosen&&occupied.has(cell))return;occupied.add(cell);hits.push({x,y,p,index});g.beginPath();g.arc(x,y,chosen?7:3.5,0,Math.PI*2);g.fillStyle=chosen?'#ffe1a4':index>0?'#566d62':'#d2ad6e';g.fill();g.strokeStyle='#35483c';g.lineWidth=1.4;g.stroke();if(chosen||query||zoom>250)labels.push({name:chosen?p.n:index?c[0]:p.n,x,y,chosen})}

    if(selected&&filtered.includes(selected))marker(selected,ci,true);
    filtered.forEach(p=>{if(p!==selected)marker(p,0,false)});
    if(selected&&filtered.includes(selected))selected.c.forEach((_,i)=>{if(i!==ci)marker(selected,i,false)});const label=makeLabeler(g,w,h);for(const p of labels)label(p.name,p.x,p.y,{selected:p.chosen});contextLabels(label,mapData,layer,zoom,project);scaleBar(g,zoom,w,h);
   };
   attachMapGestures(canvas,{getView:()=>({center,scale:zoom}),setView:v=>{center=v.center;zoom=v.scale;draw()},onTap:(x,y)=>{const hit=hits.map(a=>({...a,d:Math.hypot(a.x-x,a.y-y)})).filter(a=>a.d<16).sort((a,b)=>a.d-b.d)[0];if(hit){selected=hit.p;ci=hit.index;render()}}});
   requestAnimationFrame(draw);
   if(filtered.length&&selected&&filtered.includes(selected)){const p=selected,c=p.c[ci];const detail=elt('section','atlas-card');detail.append(elt('div','nl-eyebrow',p.types.join(' · ')||'Place'),elt('h2','',p.n),line('Scripture references',String(p.refs.length)));
    if(c)detail.append(line(isRegion(p)?'Representative point':'Proposed site',c[0]),line('Coordinates',c[2].toFixed(4)+'°, '+c[1].toFixed(4)+'°'),elt('p','atlas-muted',isRegion(p)?'Shows the general area, not an ancient boundary or precise event location.':c[3]?'Leading source proposal; not necessarily certain.':'Alternative proposal.'));
    else detail.append(elt('p','atlas-muted','No coordinates supplied for this location.'));if(c&&!inRegionalMap(c))detail.append(elt('p','atlas-muted','This proposal is outside the bundled regional map.'));
    if(p.c.length>1){detail.append(elt('h3','','Location identifications'));p.c.forEach((a,i)=>{const b=row(a[0],a[3]?'Source-preferred record':'Additional proposal',()=>{ci=i;if(inRegionalMap(a)){center=[a[1],a[2]];zoom=Math.max(zoom,350)}render()});if(i===ci)b.classList.add('active');detail.append(b)})}
    const actions=elt('div','atlas-actions');const current=p.refs.find(r=>r[0]===context.book&&r[1]===context.chapter&&r[2]===context.verse)||p.refs.find(r=>r[0]===context.book&&r[1]===context.chapter)||p.ref;if(context.openVerse&&current)actions.append(btn('Open Scripture',()=>context.openVerse(...current.slice(0,3)),'book'));detail.append(actions);
    const related=elt('details','geo-references');related.open=true;related.append(elt('summary','','Related Scripture · '+p.refs.length));const list=elt('div','geo-ref-list');let refs=relatedReferences(p,context.book,context.chapter,0,Infinity);const add=r=>list.append(btn(refText(r),()=>context.openVerse?context.openVerse(...r.slice(0,3)):context.navigate?.(...r.slice(0,3))));refs.slice(0,8).forEach(add);related.append(list);if(refs.length>8){let shown=8;const more=btn('More references',()=>{refs.slice(shown,shown+40).forEach(add);shown+=40;if(shown>=refs.length)more.remove()});related.append(more)}detail.append(related);body.append(detail);
   }
  }
  if(mode==='map'||mode==='places'){body.append(elt('div','atlas-muted',filtered.length+' place records'+(mode==='map'?' · map markers grouped visually':'')));const list=elt('div','atlas-results');const prioritized=query?filtered:[...filtered].sort((a,b)=>Number(b===selected)-Number(a===selected)||a.n.localeCompare(b.n));prioritized.slice(0,limit).forEach(p=>list.append(item(p)));if(filtered.length>limit)list.append(btn('Show more',()=>{limit+=40;render()}));if(!filtered.length)list.append(elt('p','atlas-muted','No matching locations.'));body.append(list)}
  if(mode==='names'){const rows=names.filter(n=>!query||n.n.toLowerCase().includes(query));body.append(elt('p','atlas-muted',rows.length+' name records'));for(const n of rows.slice(0,limit)){const card=elt('div','atlas-card');card.append(row(n.n,n.c.length+' distinct identities',()=>{activeName=activeName===n?null:n;render()},'people'));if(activeName===n){for(const c of n.c){const matches=places.filter(p=>p.atlasIds.includes(c.id));const d=elt('div','atlas-card');d.append(elt('strong','',c.label),elt('small','',c.kind+' · '+(c.ref||'')+' · '+(c.verses??0)+' verse records'),elt('p','atlas-muted',c.description||''));for(const p of matches)d.append(btn(matches.length===1?'Locate on map':'Locate '+p.n+' ('+p.types.join(', ')+')',()=>pick(p),'pin'));card.append(d)}}body.append(card)}if(rows.length>limit)body.append(btn('Show more',()=>{limit+=40;render()}))}
  if(mode==='tribes'){const grouped=Map.groupBy?Map.groupBy(tribes,t=>t.name):new Map([...new Set(tribes.map(t=>t.name))].map(n=>[n,tribes.filter(t=>t.name===n)]));body.append(elt('p','atlas-muted','Explore the person, descendants and territory as separate biblical identities.'));for(const [n,rows] of grouped){if(query&&!n.toLowerCase().includes(query))continue;const card=elt('div','atlas-card');card.append(row(n,'Ancestor · people · territory',()=>{activeTribe=activeTribe===n?null:n;render()},'people'));if(activeTribe===n){const ancestor=elt('div','atlas-card');ancestor.append(elt('div','nl-eyebrow','Person'),elt('strong','',n));card.append(ancestor);for(const t of rows){const d=elt('div','atlas-card');d.append(elt('div','nl-eyebrow',t.sense),elt('strong','',t.label),elt('p','atlas-muted',t.reason||''));card.append(d)}}body.append(card)}}
 }
 render();
}
