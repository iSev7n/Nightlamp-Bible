// Offline dictionary data adapted from OEWN 2025 and Webster 1913.
// Never infer a biblical sense or a Hebrew/Greek alignment from English spelling.
const root=new URL('../data/lexicon/',import.meta.url), memo=new Map();
export const normalizeWord=value=>String(value||'').normalize('NFKC').trim().toLowerCase().replaceAll('’',"'");
// .gz files are explicitly compressed offline resources, not HTTP transfer encoding.
export async function readDictionaryJSON(url){
 const response=await fetch(url);if(!response.ok)throw Error('Dictionary source unavailable');
 let data=await response.arrayBuffer();
 if(new Uint8Array(data)[0]===0x1f&&new Uint8Array(data)[1]===0x8b){
  if(typeof DecompressionStream!=='function')throw Error('This browser cannot open compressed dictionary data.');
  data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 }
 return JSON.parse(new TextDecoder().decode(data));
}
export function loadLexicon(file='index.json'){
 if(!/^(index|[a-z])\.json$/.test(file))return Promise.reject(Error('Invalid dictionary file'));
 if(!memo.has(file))memo.set(file,readDictionaryJSON(new URL(file+'.gz',root)).catch(e=>{memo.delete(file);throw e;}));
 return memo.get(file);
}
export function lexiconMatches(index,word){
 const q=normalizeWord(word);
 if(!q)return [];
 return [...new Set([...(index.heads.includes(q)?[q]:[]),...(Object.hasOwn(index.aliases,q)?index.aliases[q]:[])])];
}
export async function lookupLexicon(word,load=loadLexicon){
 const index=await load('index.json'), heads=lexiconMatches(index,word);
 return (await Promise.all(heads.map(async head=>({head,...(await load(head[0]+'.json'))[head]})))).filter(x=>x.modern?.length||x.historical?.length);
}
const pos={n:'noun',v:'verb',a:'adjective',s:'adjective',r:'adverb'};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
function section(label,rows,expanded){
 const d=el('details',null,'nl-dictionary-section');d.open=expanded;
 d.append(el('summary',label));
 const list=el('div',null,'nl-dictionary-definitions');
 for(const row of rows)list.append(row);d.append(list);return d;
}
export function renderLexicon(host,entries,{quick=false,word='',historicalFirst=false}={}){
 for(const entry of entries){
  const wrapper=el('section',null,'nl-dictionary-entry');
  if(!quick||normalizeWord(word)!==entry.head||entries.length>1)wrapper.append(el('h4',entry.head));
  let modern=entry.modern||[], historical=entry.historical||[];
  const modernText=new Set(modern.map(x=>normalizeWord(x[1]).replace(/[.\s]+$/g,'')));
  historical=historical.filter(x=>!modernText.has(normalizeWord(x).replace(/[.\s]+$/g,''))).sort((a,b)=>Number(/\[Obs\.\]/i.test(a))-Number(/\[Obs\.\]/i.test(b)));
  const rows=modern.map(([p,definition,synonyms])=>{
   const row=el('div',null,'nl-dictionary-sense');row.append(el('small',pos[p]||p),el('p',definition));
   if(synonyms?.length)row.append(el('small','Similar: '+synonyms.join(' · '),'nl-dictionary-synonyms'));return row;
  });
  const older=historical.map(t=>el('p',t));
  const showHistoric=historicalFirst&&older.length>0;
  // Use historical English first for older translations; never pretend to identify a passage's exact sense.
  if(quick){
   const primary=showHistoric||!rows.length?older:rows;
   const secondary=primary===older?rows:older;
   if(primary.length){wrapper.append(el('small',primary===older?'Historical meanings':'Definitions','nl-dictionary-synonyms'),...primary.slice(0,2));if(primary.length>2)wrapper.append(section('More meanings',primary.slice(2),false));}
   if(secondary.length)wrapper.append(section(primary===older?'Modern definitions':'Historical meanings',secondary,false));
  }else{
   if(rows.length)wrapper.append(section('Definitions',rows,true));
   if(older.length)wrapper.append(section('Historical meanings',older,!rows.length));
  }
  host.append(wrapper);
 }
}
