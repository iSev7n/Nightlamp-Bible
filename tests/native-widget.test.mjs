import test from 'node:test';
import assert from 'node:assert/strict';
import {connectNativeWidget} from '../js/native-widget.js';
test('native widget accepts only origin-scoped port and deduplicates snapshots',async()=>{
 const listeners={}; const messages=[]; const origin='https://isev7n.github.io';
 globalThis.location={origin,pathname:'/Nightlamp-Bible/'};
 globalThis.window={addEventListener:(k,f)=>listeners[k]=f};window.top=window;
 globalThis.document={addEventListener:()=>{}};
 const timer=globalThis.setInterval;globalThis.setInterval=()=>0;
 try {
 const publish=connectNativeWidget(async()=>({theme:'forest',todayRead:2}));
 const port={postMessage:m=>messages.push(JSON.parse(m)),start(){},close(){}};
 const hello={data:JSON.stringify({type:'nightlamp.hello',version:1,nonce:'12345678-1234-1234-1234-123456789abc'}),source:null,ports:[port]};
 listeners.message({...hello,origin:'https://other.example'});await publish();assert.equal(messages.length,0);
 listeners.message({...hello,origin,source:{}});await publish();assert.equal(messages.length,0);
 listeners.message({...hello,origin});await new Promise(r=>setImmediate(r));assert.equal(messages.length,1);
 assert.equal(messages[0].data.theme,'forest');await publish();assert.equal(messages.length,1);
 } finally {globalThis.setInterval=timer;}
});
