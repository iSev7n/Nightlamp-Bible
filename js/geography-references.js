// Indexed source records: OpenBible.info geocoding, source-specific IDs and verse lists.
let memo;
export async function loadReferencePlaces(){
 return memo??=fetch('./data/atlas/reference-places.json').then(r=>{if(!r.ok)throw Error('Scripture location index unavailable');return r.json()}).catch(e=>{memo=null;throw e});
}
export const refText=r=>r[0]+' '+r[1]+':'+r[2];
export const isRegion=p=>p.types?.some(t=>/region|territory|country|province|desert|wilderness|valley|river|sea|lake|mountain range|body of water/i.test(t));
export function chapterReferences(places,book,chapter){
 return places.flatMap(p=>{const refs=p.refs.filter(r=>r[0]===book&&r[1]===Number(chapter));return refs.length?[{p,refs}]:[]}).sort((a,b)=>a.refs[0][2]-b.refs[0][2]||a.p.n.localeCompare(b.p.n));
}
export function resolveStoryPlace(id,book,chapter,start,end,places,atlasById){
 if(id.startsWith('ob:'))return places.find(p=>p.id===id);
 const candidates=places.filter(p=>p.atlasIds.includes(id));
 const match=candidates.filter(p=>p.refs.some(r=>r[0]===book&&r[1]===Number(chapter)&&r[2]>=start&&r[2]<=end));
 if(match.length===1)return match[0];
 if(match.length>1)return null; // do not silently choose among source identities
 if(candidates.length===1)return candidates[0];
 return candidates.length?null:atlasById.get(id);
}
export function eventMatches(e,v){return e.mentions?e.mentions.some(r=>r[2]===v):v>=e.start&&v<=e.end;}
export function relatedReferences(p,book,chapter,verse,limit=8){
 const refs=p.refs||[];
 const local=refs.filter(r=>r[0]===book&&r[1]===chapter&&r[2]!==verse);
 const other=refs.filter(r=>r[0]!==book||r[1]!==chapter).sort((a,b)=>Number(b[0]===book)-Number(a[0]===book)||(a[0]===book&&b[0]===book?Math.abs(a[1]-chapter)-Math.abs(b[1]-chapter):0));
 return [...local,...other].slice(0,limit);
}

export const inRegionalMap=c=>Boolean(c&&c[1]>=-12&&c[1]<=68&&c[2]>=5&&c[2]<=55);
