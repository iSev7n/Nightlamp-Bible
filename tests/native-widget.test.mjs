import test from 'node:test';
import assert from 'node:assert/strict';
import {connectNativeWidget} from '../js/native-widget.js';

test('native widget accepts verified Android app origin, receives port handshake and deduplicates snapshots', async () => {
  const listeners = {};
  const messages = [];
  const pageOrigin = 'https://isev7n.github.io';
  const nativeOrigin = 'android-app://isev7n.github.io';

  globalThis.location = {origin: pageOrigin, pathname: '/Nightlamp-Bible/'};
  globalThis.window = {
    addEventListener: (name, callback) => { listeners[name] = callback; }
  };
  window.top = window;
  globalThis.document = {addEventListener: () => {}};

  const originalSetInterval = globalThis.setInterval;
  globalThis.setInterval = () => 0;

  try {
    let snapshot = {theme:'forest', todayRead:2, streak:7, booksCompleted:1, streakColor:'#75baff'};
    const publish = connectNativeWidget(async () => snapshot);
    const port = {
      onmessage: null,
      onmessageerror: null,
      postMessage: message => { const obj = JSON.parse(message); if (obj.type !== "nightlamp.ready") messages.push(obj); },
      start() {},
      close() {}
    };

    // The first TWA window event carries the transferred port; the hello
    // protocol message is delivered over that port, not in event.data.
    const transferred = {data: '', ports: [port], source: null};

    listeners.message({...transferred, origin: 'https://other.example'});
    await publish();
    assert.equal(messages.length, 0);

    // The website's HTTPS origin is not the verified Android application origin.
    listeners.message({...transferred, origin: pageOrigin});
    await publish();
    assert.equal(messages.length, 0);

    // Verified Android origin without a transferred port is rejected.
    listeners.message({...transferred, origin: nativeOrigin, ports: []});
    await publish();
    assert.equal(messages.length, 0);

    listeners.message({...transferred, origin: nativeOrigin});
    assert.equal(typeof port.onmessage, 'function');

    port.onmessage({data: JSON.stringify({
      type: 'nightlamp.hello',
      version: 1, channel: 'production',
      nonce: '12345678-1234-1234-1234-123456789abc'
    })});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(messages.length, 1);
    assert.equal(messages[0].type, 'nightlamp.snapshot');
    assert.equal(messages[0].data.theme, 'forest');
    assert.equal(messages[0].data.booksCompleted,1);
    assert.equal(messages[0].data.streakColor,'#75baff');

    port.onmessage({data: JSON.stringify({type:"nightlamp.ack",version:1,nonce:messages[0].nonce,sequence:messages[0].sequence,accepted:true})});
    await publish();
    assert.equal(messages.length, 1);
    snapshot = {...snapshot, theme:'light', streak:14, booksCompleted:2, streakColor:'#ffcf78'};
    await publish();
    assert.equal(messages.length,2);
    assert.equal(messages[1].data.booksCompleted,2);
    assert.equal(messages[1].data.streakColor,'#ffcf78');
    assert.equal(messages[1].data.theme,'light');
  } finally {
    globalThis.setInterval = originalSetInterval;
  }
});


test('native widget bridge accepts Production Pages path', async () => {
  const listeners = {};
  globalThis.location = {origin: 'https://isev7n.github.io', pathname: '/Nightlamp-Bible/'};
  globalThis.window = {addEventListener: (name, callback) => { listeners[name] = callback; }};
  window.top = window;
  globalThis.document = {addEventListener: () => {}};
  const originalSetInterval = globalThis.setInterval;
  globalThis.setInterval = () => 0;
  try {
    connectNativeWidget(async () => ({theme: 'light'}));
    const port = {onmessage:null,onmessageerror:null,postMessage(){},start(){},close(){}};
    listeners.message({data:'',ports:[port],origin:'android-app://isev7n.github.io'});
    assert.equal(typeof port.onmessage, 'function');
  } finally {
    globalThis.setInterval = originalSetInterval;
  }
});

 test('early transferred port is recovered after async initialization', async () => {
  const messages=[]; const listeners={};
  const port={postMessage:m=>messages.push(JSON.parse(m)),start(){},close(){}};
  globalThis.location={origin:'https://isev7n.github.io',pathname:'/Nightlamp-Bible/'};
  globalThis.window={addEventListener:(n,f)=>listeners[n]=f,removeEventListener(){},__nightlampEarlyListener(){},__nightlampEarlyPorts:[{origin:'android-app://isev7n.github.io',ports:[port]}]}; window.top=window;
  globalThis.document={addEventListener(){}};
  const old=setInterval; globalThis.setInterval=()=>0;
  try {connectNativeWidget(async()=>({theme:'sepia'})); assert.equal(messages[0].type,'nightlamp.ready');
    port.onmessage({data:JSON.stringify({type:'nightlamp.hello',version:1,channel:'production',nonce:'12345678-1234-1234-1234-123456789abc'})});
    await new Promise(r=>setImmediate(r)); assert.equal(messages[1].data.theme,'sepia');
  } finally {globalThis.setInterval=old;}
 });


test('staging path and wrong-channel handshake cannot send production snapshots; legacy 0.3.4 still synchronizes', async()=>{
  const listeners={},messages=[];
  globalThis.location={origin:'https://isev7n.github.io',pathname:'/Nightlamp-Bible-Staging/'};
  globalThis.window={addEventListener:(n,f)=>listeners[n]=f};window.top=window;
  globalThis.document={addEventListener(){}};
  const old=setInterval;globalThis.setInterval=()=>0;
  try{
    let data={theme:'light',streak:3};const publish=connectNativeWidget(async()=>data);
    let port={postMessage:m=>messages.push(JSON.parse(m)),start(){},close(){}};
    const event={origin:'android-app://isev7n.github.io',ports:[port]};
    listeners.message(event);assert.equal(port.onmessage,undefined);
    location.pathname='/Nightlamp-Bible/';listeners.message(event);
    assert.equal(messages[0].channel,'production');
    const hello={type:'nightlamp.hello',version:1,nonce:'12345678-1234-1234-1234-123456789abc'};
    port.onmessage({data:{...hello,channel:'staging'}});await publish();assert.equal(messages.length,1);
    // Real legacy 0.3.4 shape: no channel and no ACK.
    port.onmessage({data:hello});await new Promise(r=>setImmediate(r));assert.equal(messages.length,2);
    assert.equal(messages[1].data.streak,3);assert.equal(messages[1].channel,'production');
    await publish();assert.equal(messages.length,2);
    data={...data,theme:'sepia'};await publish();assert.equal(messages.length,3);
    assert.equal(messages[2].data.theme,'sepia');
  }finally{globalThis.setInterval=old;}
});
