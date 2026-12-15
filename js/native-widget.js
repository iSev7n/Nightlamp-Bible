// Local TWA widget protocol v1. Android transfers the MessagePort first;
// subsequent protocol messages (including nightlamp.hello) arrive on that port.
const PAGE_ORIGIN = 'https://isev7n.github.io';
const NATIVE_APP_ORIGIN = 'android-app://isev7n.github.io';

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
    if (!port || !nonce || busy) return;
    busy = true;
    const target = port;
    const token = nonce;
    try {
      const data = await snapshot();
      const serialized = JSON.stringify(data);
      if (target === port && serialized !== last) {
        target.postMessage(JSON.stringify({
          type: 'nightlamp.snapshot', version: 1, nonce: token, data
        }));
        last = serialized;
        setStatus('snapshot-sent', 'Widget snapshot sent through the native MessagePort');
      }
    } catch (error) {
      setStatus('snapshot-error', String(error?.message || error));
    } finally {
      busy = false;
    }
  }

  function handleNativeMessage(messageEvent) {
    let hello;
    try {
      hello = typeof messageEvent.data === 'string'
        ? JSON.parse(messageEvent.data)
        : messageEvent.data;
    } catch {
      setStatus('message-rejected', 'Native handshake was not valid JSON');
      return;
    }
    if (!hello || hello.type !== 'nightlamp.hello' || hello.version !== 1 ||
        typeof hello.nonce !== 'string' || !/^[a-f0-9-]{36}$/i.test(hello.nonce)) {
      setStatus('message-rejected', 'Handshake type, version or nonce was invalid');
      return;
    }

    nonce = hello.nonce;
    last = '';
    setStatus('channel-connected', 'Android handshake accepted over transferred MessagePort');
    publish();
  }

  window.addEventListener('message', event => {
    if (location.origin !== PAGE_ORIGIN ||
        !location.pathname.startsWith('/Nightlamp-Bible/') ||
        window.top !== window) return;

    // Chrome identifies the verified Android application using the
    // android-app:// origin declared through Digital Asset Links.
    if (event.origin !== NATIVE_APP_ORIGIN) {
      setStatus('message-rejected', `Unexpected sender origin: ${event.origin || '(empty)'}`);
      return;
    }

    // The initial TWA window message transfers the port and normally has
    // empty event.data. Android's first postMessage is delivered ON the port.
    const incomingPort = event.ports && event.ports[0];
    if (!incomingPort) {
      setStatus('message-rejected', 'TWA message did not transfer a MessagePort');
      return;
    }

    try {
      port?.close();
      port = incomingPort;
      nonce = null;
      last = '';
      port.onmessage = handleNativeMessage;
      port.onmessageerror = () => setStatus('port-error', 'MessagePort could not deserialize a message');
      port.start();
      setStatus('port-received', 'Verified Android MessagePort received; awaiting handshake');
    } catch (error) {
      setStatus('channel-error', String(error?.message || error));
    }
  });

  setInterval(publish, 3000);
  document.addEventListener('visibilitychange', publish);
  setStatus('waiting-for-android', 'Waiting for the native TWA MessagePort');
  return publish;
}
