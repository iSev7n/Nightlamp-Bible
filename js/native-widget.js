// Local TWA widget protocol v1. No network transport or storage changes.
const ORIGIN = 'https://isev7n.github.io';

export function connectNativeWidget(snapshot) {
  let port = null;
  let nonce = null;
  let last = '';
  let busy = false;

  function setStatus(state, detail = '') {
    const status = { state, detail, at: new Date().toISOString() };
    window.__nightlampNativeBridgeStatus = status;
    console.info('[NightlampNative]', state, detail);
  }

  async function publish() {
    if (!port || busy) return;
    busy = true;

    const target = port;
    const token = nonce;

    try {
      const data = await snapshot();
      const serialized = JSON.stringify(data);

      if (target === port && serialized !== last) {
        target.postMessage(JSON.stringify({
          type: 'nightlamp.snapshot',
          version: 1,
          nonce: token,
          data
        }));
        last = serialized;
        setStatus('snapshot-sent', 'Widget data sent to Android');
      }
    } catch (error) {
      setStatus('snapshot-error', String(error?.message || error));
    } finally {
      busy = false;
    }
  }

  window.addEventListener('message', event => {
    // TWA postMessage events are delivered with a transferred MessagePort.
    // Do not require event.source === null: Chrome's implementation details
    // can vary, while the verified origin, page scope, port and nonce are
    // the security checks this protocol relies on.
    if (location.origin !== ORIGIN ||
        !location.pathname.startsWith('/Nightlamp-Bible/') ||
        window.top !== window) {
      return;
    }

    if (event.origin !== ORIGIN) {
      setStatus('message-rejected', 'Unexpected sender origin');
      return;
    }

    const channelPort = event.ports && event.ports[0];
    if (!channelPort) {
      setStatus('message-rejected', 'No transferred message port');
      return;
    }

    let hello;
    try {
      hello = JSON.parse(event.data);
    } catch {
      setStatus('message-rejected', 'Handshake was not valid JSON');
      return;
    }

    if (hello.type !== 'nightlamp.hello' ||
        hello.version !== 1 ||
        typeof hello.nonce !== 'string' ||
        !/^[a-f0-9-]{36}$/i.test(hello.nonce)) {
      setStatus('message-rejected', 'Handshake type, version or nonce was invalid');
      return;
    }

    try {
      port?.close();
      port = channelPort;
      nonce = hello.nonce;
      last = '';

      port.onmessage = messageEvent => {
        if (messageEvent.data === 'nightlamp.refresh') {
          last = '';
          publish();
        }
      };
      port.onmessageerror = () => {
        setStatus('port-error', 'MessagePort could not deserialize a message');
      };
      port.start();

      setStatus('channel-connected', 'Android handshake accepted');
      publish();
    } catch (error) {
      setStatus('channel-error', String(error?.message || error));
    }
  });

  setInterval(publish, 3000);
  document.addEventListener('visibilitychange', publish);
  setStatus('waiting-for-android', 'Waiting for the native TWA handshake');

  return publish;
}
