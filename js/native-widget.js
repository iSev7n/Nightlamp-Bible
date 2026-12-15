// Local TWA widget protocol v1. No network transport or storage changes.
const ORIGIN = 'https://isev7n.github.io';
export function connectNativeWidget(snapshot) {
  let port, nonce, last = '', busy = false;
  async function publish() {
    if (!port || busy) return;
    busy = true;
    const target = port, token = nonce;
    try {
      const data = await snapshot();
      const serialized = JSON.stringify(data);
      if (target === port && serialized !== last) {
        target.postMessage(JSON.stringify({type:'nightlamp.snapshot',version:1,nonce:token,data}));
        last = serialized;
      }
    } catch { /* Widgets must never interrupt reading. */ }
    finally { busy = false; }
  }
  window.addEventListener('message', event => {
    if (location.origin !== ORIGIN || !location.pathname.startsWith('/Nightlamp-Bible/') || window.top !== window || event.origin !== ORIGIN || event.source !== null || !event.ports[0]) return;
    let hello; try { hello = JSON.parse(event.data); } catch { return; }
    if (hello.type !== 'nightlamp.hello' || hello.version !== 1 || !/^[a-f0-9-]{36}$/.test(hello.nonce)) return;
    port?.close(); port = event.ports[0]; nonce = hello.nonce; last = '';
    port.onmessage = e => { if (e.data === 'nightlamp.refresh') { last = ''; publish(); } };
    port.start(); publish();
  });
  setInterval(publish, 3000);
  document.addEventListener('visibilitychange', publish);
  return publish;
}
