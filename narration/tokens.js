// Only serve model assets from this production folder.
const local = name => new URL(name, import.meta.url).href;
const get = self.fetch.bind(self);
const report = progress => postMessage({progress});
self.fetch = async (input,opts)=>{
  const url = new URL(input.url || input, location.href);
  if(url.origin===location.origin) return get(input,opts);
  const name=url.pathname.split('/').pop();
  if(['config.json','tokenizer.json','tokenizer_config.json'].includes(name)) return get(local(name));
  throw Error('Unexpected tokenizer request');
};
let engine;
self.onmessage=async({data:{id,text,voice}})=>{
  try{
    if(!engine){
      const {Tokenizer,KokoroTTS}=await import('./kokoro.web.js');
      const tokenizer=await Tokenizer.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX');
      engine=new KokoroTTS(null,tokenizer);
      engine.generate_from_ids=ids=>Array.from(ids.data,Number);
    }
    const ids=await engine.generate(text,{voice});
    postMessage({id,ids});
  }catch(e){postMessage({id,error:String(e)});}
};
