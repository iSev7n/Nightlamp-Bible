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
    const publish = connectNativeWidget(async () => ({theme: 'forest', todayRead: 2}));
    const port = {
      onmessage: null,
      onmessageerror: null,
      postMessage: message => messages.push(JSON.parse(message)),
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
      version: 1,
      nonce: '12345678-1234-1234-1234-123456789abc'
    })});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(messages.length, 1);
    assert.equal(messages[0].type, 'nightlamp.snapshot');
    assert.equal(messages[0].data.theme, 'forest');

    await publish();
    assert.equal(messages.length, 1);
  } finally {
    globalThis.setInterval = originalSetInterval;
  }
});
