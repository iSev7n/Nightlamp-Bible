import test from 'node:test';
import assert from 'node:assert/strict';
import {connectNativeWidget} from '../js/native-widget.js';

test('native widget accepts an origin-scoped port and deduplicates snapshots', async () => {
  const listeners = {};
  const messages = [];
  const origin = 'https://isev7n.github.io';

  globalThis.location = {origin, pathname: '/Nightlamp-Bible/'};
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
      postMessage: message => messages.push(JSON.parse(message)),
      start() {},
      close() {}
    };
    const hello = {
      data: JSON.stringify({
        type: 'nightlamp.hello',
        version: 1,
        nonce: '12345678-1234-1234-1234-123456789abc'
      }),
      source: {},
      ports: [port]
    };

    // A different origin must not be accepted.
    listeners.message({...hello, origin: 'https://other.example'});
    await publish();
    assert.equal(messages.length, 0);

    // A same-origin message without a transferred port must not be accepted.
    listeners.message({...hello, origin, ports: []});
    await publish();
    assert.equal(messages.length, 0);

    // A same-origin native message with a transferred port is accepted,
    // regardless of whether Chrome exposes a WindowProxy in event.source.
    listeners.message({...hello, origin});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(messages.length, 1);
    assert.equal(messages[0].data.theme, 'forest');

    await publish();
    assert.equal(messages.length, 1);
  } finally {
    globalThis.setInterval = originalSetInterval;
  }
});
