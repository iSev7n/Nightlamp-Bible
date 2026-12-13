import { audio } from './audio.js';
import { TRANSLATIONS } from './translations.js';
export function stampStudy(previous={}, next, now=Date.now()) {
 const out={...next};
 for(const [prefix,active,changed] of [['note',!!next.note?.trim(),previous.note?.trim()!==next.note?.trim()],['saved',!!next.bookmarked,previous.bookmarked!==next.bookmarked]]) {
  const was=prefix==='note'?!!previous.note?.trim():!!previous.bookmarked;
  out[prefix+'CreatedAt']=active?(was?previous[prefix+'CreatedAt']||null:now):null;
  out[prefix+'UpdatedAt']=active?(changed||!was?now:previous[prefix+'UpdatedAt']||null):null;
 }
 const colored=c=>!!c && c!=='none';
 const words=r=>Object.values(r?.marks||{}).some(m=>colored(m?.color));
 out.highlightCreatedAt=colored(next.color)?(colored(previous.color)?previous.highlightCreatedAt||null:now):null;
 out.wordHighlightDates={};
 for(const [translation,record] of Object.entries(next.wordStudy||{})){
  if(words(record))out.wordHighlightDates[translation]=words(previous.wordStudy?.[translation])?previous.wordHighlightDates?.[translation]||null:now;
 }
 return out;
}
export function highlightDate(row,translation){
 const dates=[];
 if(row.color && row.color!=='none')dates.push(row.highlightCreatedAt);
 if(Object.hasOwn(row.wordHighlightDates||{},translation))dates.push(row.wordHighlightDates[translation]);
 return dates.length && dates.every(Boolean)?Math.min(...dates):null;
}
export function timestampLabel(row,prefix,translation){
 const fmt=n=>n?new Date(n).toLocaleString():'Unknown (older entry)';
 if(prefix==='highlight')return 'Highlighted: '+fmt(highlightDate(row,translation));
 const added=row[prefix+'CreatedAt'],updated=row.noteUpdatedAt;
 const edited=prefix==='note' && updated && updated>(added||0);
 return 'Added: '+fmt(added)+(edited?' · Updated: '+fmt(updated):'');
}
export function shuffled(refs,read={},random=Math.random){const q=[...refs];for(let i=q.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[q[i],q[j]]=[q[j],q[i]];}return q.filter(r=>!read[r]).concat(q.filter(r=>read[r]));}
export function countRead(queue,read){return new Set(queue.filter(r=>read[r])).size;}
export function shareText(v,t){return `${v.text}\n— ${v.book} ${v.chapter}:${v.verse} (${t})`;}
export async function shareVerse(v,t,notice){const text=shareText(v,t);try{if(navigator.share){await navigator.share({text});return;}await navigator.clipboard.writeText(text);notice('Sharing unavailable; verse copied');}catch(e){if(e.name!=='AbortError')notice('Sharing unavailable on this device');}}
export function speakVerse(v,t,notice,following=[]){const s=audio.session;if(s&&s.translation===t&&s.rows[s.index].book===v.book&&s.rows[s.index].chapter===v.chapter&&s.rows[s.index].verse===v.verse){audio.toggle();return;}audio.start([v,...following],t);}

export const extraIcons={share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4m-6.6 7 6.6 4"/>',listen:'<path d="M3 9v6h4l5 4V5L7 9zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>'};
// Speech offsets are imported from translation-specific XML, not guessed at runtime.
export function speechRanges(v) {
  return (Array.isArray(v.speech)?v.speech:[]).filter(r=>Array.isArray(r)&&r.length===2&&r.every(Number.isInteger)&&r[0]>=0&&r[0]<r[1]&&r[1]<=v.text.length);
}
export function speechRange(v){return speechRanges(v)[0]||null;}
export function markSpeech(el,v,t){
  if(!el || el.textContent!==v.text)return;
  const ranges=speechRanges(v); if(!ranges.length)return;
  let offset=0;
  function walk(parent){
    for(const node of [...parent.childNodes]){
      if(node.nodeType===1){walk(node);continue;}
      if(node.nodeType!==3)continue;
      const value=node.textContent, start=offset;offset+=value.length;
      const cuts=new Set([0,value.length]);
      for(const [a,b] of ranges){if(a>start&&a<offset)cuts.add(a-start);if(b>start&&b<offset)cuts.add(b-start);}
      const sorted=[...cuts].sort((a,b)=>a-b), pieces=[];
      for(let i=1;i<sorted.length;i++){
        const a=sorted[i-1],b=sorted[i],part=value.slice(a,b);
        if(ranges.some(([l,r])=>start+a>=l&&start+b<=r)){
          const span=document.createElement('span');span.className='nl-jesus-word';span.textContent=part;pieces.push(span);
        }else pieces.push(document.createTextNode(part));
      }
      if(pieces.length)node.replaceWith(...pieces);
    }
  }
  walk(el);
}
