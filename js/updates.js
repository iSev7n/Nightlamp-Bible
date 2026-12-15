// Release checks are independent of personal data. Updating never clears local storage or IndexedDB.
export const APP_VERSION = '2.7.26';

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
        <span id="nl-update-chip" class="nl-update-chip" data-state="checking">Checking…</span>
      </div>
      <div class="nl-version-grid">
        <div class="nl-version-tile"><span>Installed</span><strong>${APP_VERSION}</strong></div>
        <div class="nl-version-tile"><span>Latest release</span><strong id="nl-available">Checking…</strong></div>
      </div>
      <p id="nl-update-status" class="nl-update-status" role="status" aria-live="polite">Checking the release channel…</p>
      <p id="nl-update-checked" class="nl-update-footnote">Update checks run when Nightlamp opens and periodically while online.</p>
      <div class="nl-update-actions">
        <button class="nl-button" id="nl-check-update" type="button">Check now</button>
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

  let busy = false, checking = false, dismissed = null, readyVersion = null;
  let hadController = !!navigator.serviceWorker?.controller, applying = false, lastCheck = 0;
  const CHECK_INTERVAL = 6 * 60 * 60 * 1000;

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
    if (busy || !reg?.waiting) return;
    let version;
    try { version = (await workerRequest(reg.waiting, 'GET_VERSION', 3000)).version; } catch { return; }
    if (!version || compareVersions(version, APP_VERSION) <= 0) return;
    readyVersion = version;
    available.textContent = version;
    install.hidden = false;
    setChip('Update ready', 'available');
    feedback(`Version ${version} is ready to install.`);
    bannerVersion.textContent = `Version ${version}`;
    if (dismissed !== version) banner.hidden = false;
  }
  function watch(worker) {
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') offer();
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
      const response = await fetch(new URL('../version.json', import.meta.url), { cache: 'no-store' });
      if (!response.ok) throw Error('Version check failed');
      const { version } = await response.json();
      if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Invalid release version');
      available.textContent = version;
      checkedLabel.textContent = `Last checked ${new Date().toLocaleTimeString()}`;
      if (compareVersions(version, APP_VERSION) > 0) {
        setChip('Update found', 'available');
        feedback(`Version ${version} found. Downloading update files…`);
        await reg.update();
        await offer();
        if (!reg.waiting && !reg.installing) feedback('New release detected. The download will start when the connection is ready.');
      } else {
        setChip('Up to date', 'current');
        feedback('You are running the latest release.');
        await offer();
      }
    } catch (error) {
      setChip('Check failed', 'error');
      status.textContent = 'Unable to check right now. Your installed version and personal data are safe; retry when connected.';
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
      if (!/^\d+\.\d+\.\d+$/.test(target) || compareVersions(target, APP_VERSION) <= 0)
        throw Error('No newer release confirmed. Check for updates again.');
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
    if (!hadController) { hadController = true; return; }
    if (applying) return;
    try {
      const result = await workerRequest(navigator.serviceWorker.controller, 'GET_VERSION', 3000);
      if (compareVersions(result.version, APP_VERSION) <= 0) return;
      readyVersion = result.version;
      available.textContent = result.version;
      install.hidden = false;
      bannerVersion.textContent = `Version ${result.version}`;
      banner.querySelector('strong').textContent = 'Nightlamp update installed';
      banner.querySelector('p').textContent = 'The new release is active. Reload Nightlamp to finish switching versions.';
      bannerInstall.textContent = 'Reload Nightlamp';
      setChip('Reload to finish', 'available');
      feedback(`Version ${result.version} is active. Reload to finish.`);
      banner.hidden = false;
    } catch {}
  });

  window.addEventListener('online', () => check(false));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - lastCheck > CHECK_INTERVAL) check(false);
  });
  window.setInterval(() => {
    if (!document.hidden && navigator.onLine && Date.now() - lastCheck > CHECK_INTERVAL) check(false);
  }, 15 * 60 * 1000);

  check(false);
}
