export const voices={af_heart:'Heart · US',am_michael:'Michael · US',bf_emma:'Emma · UK',bm_george:'George · UK'};
const direct=!!globalThis.NightlampNative?.render;
export let native=direct;
if(direct)globalThis.nightlampReady=id=>complete(id);
let send=null,parts=[],workerNative=false;
// Only the verified production TWA port can supply a native renderer.
export function connectVoice(transport){
  if(direct)return;
  if(send&&job?.android)release();
  send=transport;native=!!send;
  const label=globalThis.document?.getElementById?.('nl-engine');
  if(label)label.textContent=native?'ANDROID · ON DEVICE':'BROWSER';
}
export function receiveVoice({id,part,pcm,last,error}){
  if(!job?.android||id!==job.id)return;
  if(error||part!==parts.length||part>256||typeof pcm!=='string'||pcm.length>24000){
    release();return;
  }
  parts.push(pcm);
  if(last)complete(id);
}
function complete(id){
  if(!job||job.id!==id)return;
  const current=job;job=null;clearTimeout(current.timer);
  try{
    const bytes=atob(direct?NightlampNative.take(id):parts.join(''));parts=[];
    if(!bytes.length||bytes.length%2)throw Error('Invalid speech');
    const samples=new Float32Array(bytes.length/2);
    for(let i=0;i<samples.length;i++)
      samples[i]=((bytes.charCodeAt(2*i)|(bytes.charCodeAt(2*i+1)<<8))<<16>>16)/32768;
    current.resolve(samples);
  }catch(e){current.reject(e);}
};
let worker,ctx,src,job,idle,serial=0,epoch=0;
function release(){
  clearTimeout(idle);
  worker?.terminate(); worker=null;
  if(job){if(job.android)try{if(direct)NightlampNative.cancel();else send?.({cancel:true,id:job.id});}catch{}parts=[];clearTimeout(job.timer);job.reject(Error('Canceled'));job=null;}
}
export function cancelSpeech(stopWorker=true){
  epoch++;
  if(src){src.onended=null;src.stop();src.disconnect();src=null;}
  if(stopWorker && job)release();
  clearTimeout(idle);
  if(ctx||worker)idle=setTimeout(()=>{release();ctx?.close().catch(()=>{});ctx=null;},60000);
}
function split(text){
  const result=[];
  let rest=text.trim();
  while(rest.length>155){
    const head=rest.slice(0,155);
    const at=Math.max(head.lastIndexOf('; '),head.lastIndexOf(', '),head.lastIndexOf('. '));
    const end=at>60?at+1:head.lastIndexOf(' ')>0?head.lastIndexOf(' '):155;
    result.push(rest.slice(0,end));rest=rest.slice(end).trim();
  }
  if(rest)result.push(rest);
  return result;
}
function prepare(text,voice,progress){
  if(worker&&workerNative!==native)release();
  if(!worker){
    workerNative=native;
    worker=new Worker(new URL(native?'../narration/tokens.js':'../narration/worker.js',import.meta.url),{type:'module'});
    worker.onerror=worker.onmessageerror=()=>release();
    worker.onmessage=({data})=>{
      if(!job)return;
      if(data.progress){job.progress(data.progress);return;}
      if(data.id!==job.id)return;
      if(data.ids){
        try{parts=[];if(direct)NightlampNative.render(job.id,job.voice,JSON.stringify(data.ids));else send({id:job.id,voice:job.voice,ids:data.ids});}
        catch(e){release();}
        return;
      }
      clearTimeout(job.timer);
      const current=job;job=null;
      if(data.error){current.reject(Error(data.error));release();return;}
      current.resolve(data.samples);
    };
  }
  const key=JSON.stringify([text,voice]);
  if(job?.key===key){job.progress=progress;return job.promise;}
  if(job)throw Error('Voice busy');
  const id=++serial;
  const promise=new Promise((resolve,reject)=>{
    job={android:native,key,id,voice,resolve,reject,progress,timer:setTimeout(release,native?45000:150000)};
    worker.postMessage({id,text:text.replace(/\bLORD\b/g,'Lord').replace(/\bGOD\b/g,'God'),voice});
  });
  return promise;
}
let ahead;
export async function speakLocal({text,next,voice,rate,volume,progress,playing,done,fail}){
  const token=epoch, started=performance.now();
  clearTimeout(idle);
  try{
    if(!Object.hasOwn(voices,voice))throw Error('Unknown voice');
    ctx ||= new AudioContext();
    if(ctx.state!=='running')await Promise.race([ctx.resume(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Tap Play to enable audio')),5000))]);
    if(epoch!==token)return;
    const chunks=split(text);
    if(!chunks.length)throw Error('Empty verse');
    const part=async i=>{
      if(epoch!==token)return;
      const phrase=chunks[i],key=JSON.stringify([phrase,voice]);
      progress('Preparing '+voices[voice].split(' ')[0]+'…');
      const ready=ahead?.key===key?ahead:null;
      ahead=null;
      if(!ready&&job)release();
      if(ready&&job)job.progress=progress;
      const pcm=await (ready?.promise||prepare(phrase,voice,progress));
      if(epoch!==token)return;
      if(!pcm||ctx.state!=='running')throw Error('Audio interrupted');
      const buffer=ctx.createBuffer(1,pcm.length,24000);
      buffer.copyToChannel(pcm,0);
      const output=ctx.createGain();output.gain.value=volume;output.connect(ctx.destination);
      src=ctx.createBufferSource();src.buffer=buffer;src.playbackRate.value=rate;src.connect(output);
      src.onended=()=>{
        if(epoch!==token)return;
        src.disconnect();src=null;output.disconnect();
        if(i+1<chunks.length)part(i+1).catch(error);
        else{idle=setTimeout(release,60000);done();}
      };
      src.start();
      playing((performance.now()-started)/1000,buffer.duration/rate);
      const following=chunks[i+1]||(next&&split(next)[0]);
      if(following)ahead={key:JSON.stringify([following,voice]),promise:prepare(following,voice,()=>{}).catch(()=>null)};
    };
    await part(0);
  }catch(e){error(e);}
  function error(e){if(epoch===token){release();fail(e);}}
}
export function resetLocal(){ahead=null;cancelSpeech();}
