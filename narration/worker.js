// Only serve model assets from this production folder.
const local = name => new URL(name, import.meta.url).href;
const get = self.fetch.bind(self);
const report = progress => postMessage({progress});
self.fetch = async (input,opts)=>{
  const url = new URL(input.url || input, location.href);
  if(url.origin===location.origin) return get(input,opts);
  const name=url.pathname.split('/').pop();
  if(['config.json','tokenizer.json','tokenizer_config.json'].includes(name)) return get(local(name));
  if(name!=='model_quantized.onnx') throw Error('Unexpected model file '+name);
  const total=92361116;
  const bytes=new Uint8Array(total);
  let offset=0;
  for(let i=0;i<5;i++){
    report('Loading voice model · '+(i+1)+' of 5');
    const response=await get(local('model.part0'+i));
    if(!response.ok)throw Error('Missing model part '+i);
    const part=new Uint8Array(await response.arrayBuffer());
    bytes.set(part,offset); offset+=part.length;
  }
  if(offset!==total)throw Error('Incomplete model');
  report('Starting speech engine…');
  return new Response(bytes,{headers:{'Content-Length':String(total)}});
};
async function load(){
  const {KokoroTTS,env}=await import('./kokoro.web.js');
  env.wasmPaths=local('./');
  return KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm'});
}
let engine;
self.onmessage=async({data:{id,text,voice}})=>{
  try{
    engine ||= await load();
    report('Preparing narration…');
    const result=await engine.generate(text,{voice});
    const samples=result.audio.slice();
    if(!samples.length||!samples.every(Number.isFinite))throw Error('Invalid output');
    postMessage({id,samples},[samples.buffer]);
  }catch(e){postMessage({id,error:String(e)});}
};
