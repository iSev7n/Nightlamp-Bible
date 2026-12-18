// Release checks are independent of personal data. Updating never clears local storage or IndexedDB.
import { APP_VERSION, APP_ENV } from './environment.js';
export { APP_VERSION };

export function compareVersions(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

export function workerRequest(worker, type, timeout = 120000) {
  return new Promise((resolve, reject) => {
    if (!worker) return reject(Error('No active service worker'));
    const channel = new MessageChannel();
    const done = (error, value) => {
      clearTimeout(timer);
      channel.port1.close();
      error ? reject(error) : resolve(value);
    };
    const timer = setTimeout(() => done(Error('Worker did not respond. Retry when connected.')), timeout);
    channel.port1.onmessage = e => done(null, e.data);
    try { worker.postMessage({ type }, [channel.port2]); }
    catch (e) { done(e); }
  });
}

// Poll the controlling worker, not just registration.active. controllerchange may arrive first.
export async function waitForController(serviceWorker, version, { timeout = 30000, interval = 250, request = workerRequest } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const worker = serviceWorker.controller;
    if (worker) {
      try {
        const result = await request(worker, 'GET_VERSION', Math.min(1000, Math.max(1, deadline - Date.now())));
        if (worker === serviceWorker.controller && compareVersions(result.version, version) >= 0) return result.version;
      } catch {}
    }
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  throw Error('Activation not confirmed. Close other Nightlamp windows and retry.');
}

export function setupUpdates(reg, { flush, backup, lastBackup, safetyBackup, lastSafetyBackup } = {}) {
  const host = document.getElementById('nl-update-settings');
  if (!host) return;

  host.innerHTML = `
    <section class="nl-update-panel" aria-labelledby="nl-update-heading">
      <div class="nl-update-head">
        <div class="nl-update-brand">
          <span class="nl-update-kicker">SOFTWARE</span>
          <h4 id="nl-update-heading">Application updates</h4>
          <p>Keep Nightlamp secure, current and ready for offline reading.</p>
        </div>
        <div class="nl-update-badges">
          <span id="nl-update-channel" class="nl-update-channel">${APP_ENV.toUpperCase()} CHANNEL</span>
          <span id="nl-update-chip" class="nl-update-chip" data-state="checking">Checking…</span>
        </div>
      </div>
      <div class="nl-version-grid">
        <div class="nl-version-tile"><span>Installed</span><strong>${APP_VERSION}</strong></div>
        <div class="nl-version-tile"><span>Latest release</span><strong id="nl-available">Checking…</strong></div>
      </div>
      <p id="nl-update-status" class="nl-update-status" role="status" aria-live="polite">Checking the release channel…</p>
      <p id="nl-update-checked" class="nl-update-footnote">Automatic checks run on launch, reconnect, resume and periodically while Nightlamp is open.</p>
      <details class="nl-release-notes" id="nl-release-notes" open>
        <summary>Release notes <span id="nl-release-notes-version">2.8.0</span></summary>
        <ul id="nl-release-notes-list"><li>Loading release notes…</li></ul>
      </details>
      <p id="nl-notification-status" class="nl-update-footnote" role="status">Device notifications are optional.</p>
      <div class="nl-update-actions">
        <button class="nl-button" id="nl-check-update" type="button">Check now</button>
        <button class="nl-button" id="nl-enable-notifications" type="button">Enable notifications</button>
        <button class="nl-button primary" id="nl-install-update" type="button" hidden>Update now</button>
        <button class="nl-button" id="nl-update-export" type="button">Export backup</button>
        <button class="nl-button" id="nl-repair-cache" type="button">Repair app files</button>
      </div>
    </section>
    <section class="nl-data-panel" aria-labelledby="nl-data-heading">
      <div class="nl-data-head">
        <span class="nl-data-icon" aria-hidden="true">⌂</span>
        <div><span class="nl-update-kicker">YOUR READING DATA</span><h4 id="nl-data-heading">Local-first data protection</h4></div>
      </div>
      <p>Reading progress, streaks, plans, notes, highlights, bookmarks and preferences stay on this device. Nightlamp does not require an account or cloud storage.</p>
      <p>To move between browsers or devices, export a backup here and import it on the destination. Different browsers keep separate storage, so they cannot silently share local data.</p>
      <div class="nl-backup-status">
        <div><span>Last exported backup</span><strong id="nl-update-backup">Checking…</strong></div>
        <div><span>Local safety snapshot</span><strong id="nl-safety-backup-status">Checking…</strong></div>
      </div>
      <div class="nl-update-actions nl-data-actions">
        <button class="nl-button" id="nl-update-import" type="button">Import backup</button>
        <button class="nl-button" id="nl-update-safety-export" type="button">Download safety copy</button>
      </div>
      <p class="nl-update-footnote">Before restoring a backup, Nightlamp saves a local safety snapshot of the current device. Restore still requires your confirmation.</p>
    </section>`;

  const $ = id => document.getElementById(id);
  const status = $('nl-update-status'), available = $('nl-available'), install = $('nl-install-update');
  const checkBtn = $('nl-check-update'), repair = $('nl-repair-cache'), exportBtn = $('nl-update-export');
  const chip = $('nl-update-chip'), checkedLabel = $('nl-update-checked');
  const banner = document.createElement('section');
  banner.id = 'nl-update-banner';
  banner.className = 'nl-update-banner';
  banner.hidden = true;
  banner.setAttribute('role', 'region');
  banner.setAttribute('aria-label', 'Nightlamp software update');
  banner.innerHTML = `
    <div class="nl-update-banner-head"><span class="nl-update-banner-icon" aria-hidden="true">✦</span>
      <div><strong>Nightlamp update available</strong><small class="nl-update-banner-version"></small></div>
      <button type="button" class="nl-update-dismiss" data-update="later" aria-label="Dismiss update notice">×</button>
    </div>
    <p>A newer version is ready. Your reading data stays on this device.</p>
    <p data-update-status role="status" aria-live="polite"></p>
    <div class="nl-update-banner-actions">
      <button class="nl-button primary" type="button" data-update="install">Update now</button>
      <button class="nl-button" type="button" data-update="backup">Export backup</button>
      <button class="nl-button" type="button" data-update="later">Later</button>
    </div>`;
  document.body.append(banner);
  const bannerStatus = banner.querySelector('[data-update-status]');
  const bannerInstall = banner.querySelector('[data-update="install"]');
  const bannerVersion = banner.querySelector('.nl-update-banner-version');

  let busy = false, checking = false, dismissed = null, readyVersion = null, readyChannel = null;
  let applying = false, lastCheck = 0;
  let releaseMetadata = null;
  const CHECK_INTERVAL = 6 * 60 * 60 * 1000;
  const notificationKey = `nightlamp_update_notifications_${APP_ENV}`;
  const notificationStatus = $('nl-notification-status');
  const notificationButton = $('nl-enable-notifications');
  const releaseList = $('nl-release-notes-list');
  const releaseNotesVersion = $('nl-release-notes-version');

  function notificationEnabled() {
    try { return localStorage.getItem(notificationKey) === 'enabled'; } catch { return false; }
  }
  function refreshNotificationControl() {
    if (!('Notification' in window)) {
      notificationButton.disabled = true;
      notificationStatus.textContent = 'This browser does not support device notifications. In-app update notices remain enabled.';
      return;
    }
    if (Notification.permission === 'denied') {
      notificationButton.disabled = true;
      notificationStatus.textContent = 'Notifications are blocked by this browser. In-app update notices remain enabled.';
    } else if (notificationEnabled() && Notification.permission === 'granted') {
      notificationButton.textContent = 'Notifications enabled';
      notificationStatus.textContent = 'You will receive a device notification when a new release is detected while Nightlamp is open.';
    } else {
      notificationButton.textContent = 'Enable notifications';
      notificationStatus.textContent = 'Optional: allow device notifications when Nightlamp detects an update.';
    }
  }
  async function notifyUpdate(version) {
    if (!notificationEnabled() || !('Notification' in window) || Notification.permission !== 'granted') return;
    const key = `nightlamp_notified_${APP_ENV}_${version}`;
    try { if (localStorage.getItem(key) === '1') return; } catch {}
    try {
      if (reg?.showNotification) {
        await reg.showNotification('Nightlamp update available', {
          body: `Version ${version} is ready. Open Nightlamp to review and install it.`,
          icon: new URL('../assets/icon-192.png', import.meta.url).href,
          badge: new URL('../assets/icon-192.png', import.meta.url).href,
          tag: `nightlamp-${APP_ENV}-${version}`,
          data: { version, channel: APP_ENV }
        });
      } else {
        new Notification('Nightlamp update available', { body: `Version ${version} is ready. Open Nightlamp to review and install it.` });
      }
      try { localStorage.setItem(key, '1'); } catch {}
    } catch (error) { console.warn('Nightlamp notification unavailable', error); }
  }
  function renderReleaseNotes(metadata) {
    releaseMetadata = metadata;
    releaseNotesVersion.textContent = `v${metadata.version}`;
    releaseList.replaceChildren();
    for (const note of (Array.isArray(metadata.notes) ? metadata.notes : [])) {
      const item = document.createElement('li');
      item.textContent = String(note);
      releaseList.append(item);
    }
    if (!releaseList.children.length) {
      const item = document.createElement('li'); item.textContent = 'No release notes were published.'; releaseList.append(item);
    }
  }
  async function fetchReleaseMetadata() {
    const [manifestResponse, versionResponse] = await Promise.all([
      fetch(new URL('../release.json', import.meta.url), { cache: 'no-store' }),
      fetch(new URL('../version.json', import.meta.url), { cache: 'no-store' })
    ]);
    if (!manifestResponse.ok || !versionResponse.ok) throw Error('Release metadata is unavailable');
    const [metadata, marker] = await Promise.all([manifestResponse.json(), versionResponse.json()]);
    if (!/^\d+\.\d+\.\d+$/.test(metadata.version || '') || metadata.version !== marker.version)
      throw Error('Release manifest and version marker do not match');
    if (!['production', 'staging'].includes(metadata.channel) || metadata.channel !== APP_ENV)
      throw Error(`Release channel mismatch. This app is ${APP_ENV}; server reports ${metadata.channel || 'unknown'}. Update blocked.`);
    return metadata;
  }

  function setChip(label, state = 'idle') {
    chip.textContent = label;
    chip.dataset.state = state;
  }
  function feedback(message) {
    status.textContent = message;
    bannerStatus.textContent = message;
  }
  function setBusy(value) {
    busy = value;
    for (const button of [install, checkBtn, repair, exportBtn, ...banner.querySelectorAll('button')]) button.disabled = value;
    exportBtn.disabled = value || !backup;
    $('nl-update-safety-export').disabled = value || !safetyBackup;
  }
  function prettyDate(value) {
    if (!value) return 'Not created yet';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? 'Not available' : d.toLocaleString();
  }
  async function refreshBackup() {
    let value = null, safety = null;
    try { value = await lastBackup?.(); } catch {}
    try { safety = await lastSafetyBackup?.(); } catch {}
    $('nl-update-backup').textContent = value ? prettyDate(value) : 'No export recorded';
    $('nl-safety-backup-status').textContent = safety ? prettyDate(safety) : 'Not created yet';
    $('nl-update-safety-export').disabled = !safetyBackup || !safety;
  }
  document.addEventListener('nl-backup-exported', refreshBackup);
  document.addEventListener('nl-safety-backup-created', refreshBackup);
  refreshBackup();

  async function offer() {
    if (busy || !reg) return false;
    const worker = reg.waiting || navigator.serviceWorker.controller;
    if (!worker) return false;
    const activated = worker === navigator.serviceWorker.controller;
    let workerInfo;
    try { workerInfo = await workerRequest(worker, 'GET_VERSION', 3000); } catch { return false; }
    const version = workerInfo.version;
    if (workerInfo.channel !== APP_ENV) {
      setChip('Channel mismatch', 'error');
      feedback('A different release channel was detected. Installation is blocked to protect this environment.');
      return;
    }
    if (!version || compareVersions(version, APP_VERSION) <= 0) return;
    readyVersion = version;
    readyChannel = workerInfo.channel;
    available.textContent = version;
    install.hidden = false;
    install.textContent = bannerInstall.textContent = activated ? 'Restart Nightlamp' : 'Update now';
    setChip(activated ? 'Restart to finish' : 'Update ready', 'available');
    feedback(activated ? `Version ${version} is active. Restart Nightlamp to finish.` : `Version ${version} is ready to install.`);
    bannerVersion.textContent = `Version ${version}`;
    if (dismissed !== version) banner.hidden = false;
    notifyUpdate(version);
    return true;
  }
  function watch(worker) {
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' || worker.state === 'activated') offer();
      if (worker.state === 'redundant' && !reg.waiting) {
        setChip('Download failed', 'error');
        feedback('Update download failed. Your current version is still available. Retry when connected.');
      }
    });
  }
  async function check(manual = false) {
    if (checking || busy) return;
    if (!reg) {
      setChip('Unavailable', 'error');
      status.textContent = 'Updates require HTTPS or localhost and service worker support.';
      return;
    }
    checking = true;
    lastCheck = Date.now();
    if (manual) {
      setChip('Checking…', 'checking');
      feedback('Checking for updates…');
    }
    try {
      const metadata = await fetchReleaseMetadata();
      renderReleaseNotes(metadata);
      const version = metadata.version;
      available.textContent = version;
      checkedLabel.textContent = `Last checked ${new Date().toLocaleTimeString()} · ${metadata.channel.toUpperCase()}`;
      if (compareVersions(version, APP_VERSION) > 0) {
        setChip('Update found', 'available');
        feedback(`Version ${version} found on the ${metadata.channel} channel. Downloading update files…`);
        await notifyUpdate(version);
        if (await offer()) return;
        await reg.update();
        if (await offer()) return;
        if (reg.installing) {
          setChip('Downloading…', 'checking');
          feedback('Downloading application files. Keep Nightlamp open.');
        } else {
          setChip('Retry needed', 'error');
          feedback('No new worker is ready. Check again after deployment completes.');
        }
      } else {
        setChip('Up to date', 'current');
        feedback(`You are running the latest ${metadata.channel} release.`);
        await offer();
      }
    } catch (error) {
      setChip('Check failed', 'error');
      status.textContent = `${error.message || 'Unable to check right now.'} Your installed version and personal data are safe; retry when connected.`;
      checkedLabel.textContent = `Last attempt ${new Date().toLocaleTimeString()}`;
      await offer();
    } finally {
      checking = false;
    }
  }

  async function doBackup() {
    if (!backup) return;
    setBusy(true);
    try { await backup(); feedback('Backup export started. Confirm the file appears in your downloads.'); }
    catch (error) { feedback('Backup failed: ' + error.message); }
    finally { setBusy(false); }
  }
  async function doSafetyBackup() {
    if (!safetyBackup) return;
    setBusy(true);
    try { await safetyBackup(); feedback('Your local safety copy has been downloaded.'); }
    catch (error) { feedback(error.message); }
    finally { setBusy(false); }
  }
  async function apply() {
    if (busy || !reg) return;
    setBusy(true);
    applying = true;
    banner.hidden = false;
    bannerInstall.textContent = 'Installing…';
    try {
      feedback('Saving reading progress…');
      let timer;
      try {
        await Promise.race([
          Promise.resolve().then(() => flush?.()),
          new Promise((_, reject) => { timer = setTimeout(() => reject(Error('Saving progress timed out. Please retry.')), 10000); })
        ]);
      } finally { clearTimeout(timer); }
      const target = readyVersion || available.textContent;
      if (!/^\d+\.\d+\.\d+$/.test(target) || compareVersions(target, APP_VERSION) <= 0 || readyChannel !== APP_ENV)
        throw Error('No newer release confirmed for this channel. Check for updates again.');
      feedback('Activating update…');
      let worker = reg.waiting;
      if (!worker) {
        let current;
        try { current = await workerRequest(navigator.serviceWorker.controller, 'GET_VERSION', 1500); } catch {}
        if (!current || compareVersions(current.version, target) < 0) {
          if (!reg.installing) await reg.update();
          const deadline = Date.now() + 30000;
          while (!reg.waiting && reg.installing && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 250));
          worker = reg.waiting;
        }
      }
      if (worker) {
        const info = await workerRequest(worker, 'GET_VERSION', 3000);
        if (info.channel !== APP_ENV || compareVersions(info.version, target) < 0) throw Error('Waiting worker does not match the confirmed release.');
        try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch {}
      }
      await waitForController(navigator.serviceWorker, target);
      feedback('Update installed. Reloading…');
      location.reload();
    } catch (error) {
      applying = false;
      setBusy(false);
      bannerInstall.textContent = 'Retry update';
      setChip('Action needed', 'error');
      feedback('Update not completed: ' + error.message);
    }
  }
  async function repairCache() {
    if (busy || !reg) return;
    if (!window.confirm('Refresh application files? Personal reading data and downloaded study packs will not be deleted. Internet access is required.')) return;
    setBusy(true);
    try {
      await flush?.();
      const response = await fetch(new URL('../version.json', import.meta.url), { cache: 'no-store' });
      if (!response.ok) throw Error('Cannot reach release server');
      const { version } = await response.json();
      if (version !== APP_VERSION) {
        feedback('A different release is online. Check for updates instead.');
        return;
      }
      feedback('Repairing application files…');
      const result = await workerRequest(navigator.serviceWorker.controller, 'REPAIR_CACHE');
      if (!result.ok) throw Error(result.error);
      location.reload();
    } catch (error) {
      setChip('Repair failed', 'error');
      feedback('Repair failed. Retry when connected: ' + error.message);
    } finally { setBusy(false); }
  }

  notificationButton.onclick = async () => {
    if (!('Notification' in window)) return;
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') { try { localStorage.setItem(notificationKey, 'enabled'); } catch {} }
      else { try { localStorage.removeItem(notificationKey); } catch {} }
    } catch {}
    refreshNotificationControl();
  };
  refreshNotificationControl();
  checkBtn.onclick = () => check(true);
  install.onclick = apply;
  repair.onclick = repairCache;
  exportBtn.onclick = doBackup;
  $('nl-update-safety-export').onclick = doSafetyBackup;
  $('nl-update-import').onclick = () => document.getElementById('nl-import')?.click();
  banner.onclick = event => {
    const action = event.target.closest('[data-update]')?.dataset.update;
    if (action === 'install') apply();
    if (action === 'backup') doBackup();
    if (action === 'later') {
      dismissed = readyVersion;
      banner.hidden = true;
    }
  };

  if (!reg) {
    checkBtn.disabled = repair.disabled = true;
    setChip('Unavailable', 'error');
    status.textContent = 'Service worker unavailable. Use HTTPS or localhost.';
    return;
  }
  reg.addEventListener('updatefound', () => watch(reg.installing));
  watch(reg.installing);
  offer();

  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    if (applying) return;
    try {
      const result = await workerRequest(navigator.serviceWorker.controller, 'GET_VERSION', 3000);
      if (result.channel !== APP_ENV || compareVersions(result.version, APP_VERSION) <= 0) return;
      readyVersion = result.version;
      readyChannel = result.channel;
      available.textContent = result.version;
      install.hidden = false;
      bannerVersion.textContent = `Version ${result.version}`;
      banner.querySelector('strong').textContent = 'Nightlamp update installed';
      banner.querySelector('p').textContent = 'The new release is active. Reload Nightlamp to finish switching versions.';
      install.textContent = bannerInstall.textContent = 'Restart Nightlamp';
      setChip('Reload to finish', 'available');
      feedback(`Version ${result.version} is active. Reload to finish.`);
      banner.hidden = false;
    } catch {}
  });

  window.addEventListener('online', () => check(false));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { offer(); if (Date.now() - lastCheck > CHECK_INTERVAL) check(false); }
  });
  window.setInterval(() => {
    if (!document.hidden && navigator.onLine && (Date.now() - lastCheck > CHECK_INTERVAL || (compareVersions(available.textContent, APP_VERSION) > 0 && !readyVersion))) check(false);
  }, 60 * 1000);

  check(false);
}
