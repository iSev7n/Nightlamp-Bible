// Release checks are independent of personal data. Updating never clears local storage or IndexedDB.
import { APP_VERSION, APP_ENV } from './environment.js';
import { createUpdateAnimation } from './update-animation.js';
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
export async function waitForController(serviceWorker, version, { timeout = 30000, interval = 250, request = workerRequest, channel } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const worker = serviceWorker.controller;
    if (worker) {
      try {
        const result = await request(worker, 'GET_VERSION', Math.min(1000, Math.max(1, deadline - Date.now())));
        if (worker === serviceWorker.controller && compareVersions(result.version, version) >= 0 && (!channel || result.channel===channel)) return result.version;
      } catch {}
    }
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  throw Error('Activation not confirmed. Close other Nightlamp windows and retry.');
}

// Separate, file-count based progress for each stage. No estimates or timer-driven percentage.
export function progressModel(p){
 const percent=p.total>0?Math.max(0,Math.min(100,Math.floor(100*p.done/p.total))):null;
 const labels={preparing:'Preparing update',downloading:'Downloading files',verifying:'Verifying files',installing:'Installing update',complete:'Files ready — Install now',error:'Update interrupted'};
 const stage=p.stage;
 return {label:(labels[stage]||'Preparing update')+(['downloading','installing'].includes(stage)&&percent!==null?' — '+percent+'%':''),download:stage==='downloading'?percent:['verifying','installing','complete'].includes(stage)?100:null,install:stage==='installing'?percent:stage==='complete'?100:null,count:['downloading','installing'].includes(stage)&&p.total>0?p.done+' / '+p.total+' files':'',active:['preparing','downloading','verifying','installing'].includes(stage)};
}
function progressMarkup(){
 return '<div class="nl-install-progress" hidden><div class="nl-install-stage" role="status"></div><div class="nl-install-line"><span>Download</span><span data-percent="download">—</span></div><div class="nl-install-track" data-track="download" role="progressbar" aria-label="Download progress" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="nl-install-line"><span>Install</span><span data-percent="install">—</span></div><div class="nl-install-track" data-track="install" role="progressbar" aria-label="Installation progress" aria-valuemin="0" aria-valuemax="100"><i></i></div><small class="nl-install-count"></small></div>';
}
function paintProgress(host,p){
 const model=progressModel(p);host.hidden=false;host.dataset.stage=p.stage;
 host.querySelector('.nl-install-stage').textContent=model.label;
 host.querySelector('.nl-install-count').textContent=model.count;
 for(const kind of ['download','install']){
  const value=model[kind],track=host.querySelector('[data-track="'+kind+'"]');
  host.querySelector('[data-percent="'+kind+'"]').textContent=value===null?'—':value+'%';
  if(value===null)track.removeAttribute('aria-valuenow');else track.setAttribute('aria-valuenow',value);
  track.firstElementChild.style.width=(value??0)+'%';
 }
 return model;
}

export function setupUpdates(reg, { flush, backup, lastBackup, safetyBackup, lastSafetyBackup } = {}) {
  const host = document.getElementById('nl-update-settings');
  if (!host) return;

  host.innerHTML = `
    <section class="nl-update-panel" data-settings-view="software" aria-labelledby="nl-update-heading">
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
      ${progressMarkup()}
      <p id="nl-update-checked" class="nl-update-footnote">Automatic checks run on launch, reconnect, resume and periodically while Nightlamp is open.</p>
      <p id="nl-notification-status" class="nl-update-footnote" role="status">Device notifications are optional.</p>
      <div class="nl-update-actions">
        <button class="nl-button" id="nl-check-update" type="button">Check now</button>
        <button class="nl-button" id="nl-enable-notifications" type="button">Enable notifications</button>
        <button class="nl-button primary" id="nl-install-update" type="button" hidden>Install now</button>
        <button class="nl-button" id="nl-update-export" type="button">Export backup</button>
        <button class="nl-button" id="nl-repair-cache" type="button">Repair app files</button>
      </div>
    </section>
    <section class="nl-card nl-settings" data-settings-view="release-notes">
      <details class="nl-release-notes" id="nl-release-notes" open>
        <summary>Latest release <span id="nl-release-notes-version">2.9.3</span></summary>
        <ul id="nl-release-notes-list"><li>Loading release notes…</li></ul>
      </details>
    </section>
    <section class="nl-data-panel" data-settings-view="recovery" aria-labelledby="nl-data-heading">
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
      <h4>Automatic recovery</h4>
      <p>Download a recent copy before restoring it in Backup &amp; Restore. Clearing site data can erase browser copies.</p>
      <div class="nl-update-actions">
        <button class="nl-button" data-recovery-key="auto-recovery">Latest copy</button>
        <button class="nl-button" data-recovery-key="previous-recovery">Previous day</button>
        ${globalThis.NightlampNative?.recover?'<button class="nl-button" id="nl-phone-copy">Android safety copy</button>':''}
      </div>
      <p id="nl-recovery-feedback"  class="nl-update-footnote" role="status"></p>
      <p class="nl-update-footnote">Before restoring a backup, Nightlamp saves a local safety snapshot of the current device. Restore still requires your confirmation.</p>
    </section>`;

  document.dispatchEvent(new Event("nl-update-settings-rendered"));
  const $ = id => document.getElementById(id);
  const status = $('nl-update-status'), available = $('nl-available'), install = $('nl-install-update');
  const checkBtn = $('nl-check-update'), repair = $('nl-repair-cache'), exportBtn = $('nl-update-export');
  const chip = $('nl-update-chip'), checkedLabel = $('nl-update-checked');
  const banner = document.createElement('dialog');
  banner.id = 'nl-update-banner';
  banner.className = 'nl-update-banner';
  banner.hidden = true;
  banner.setAttribute('aria-modal', 'true');
  banner.setAttribute('aria-label', 'Nightlamp software update');
  banner.innerHTML = `
    <div class="nl-update-banner-head"><span class="nl-update-banner-icon" aria-hidden="true"><img src="./assets/logo.png" alt=""></span>
      <div><strong>Update available</strong><small class="nl-update-banner-version"></small></div>
      <button type="button" class="nl-update-dismiss" data-update="later" aria-label="Later">×</button>
    </div>
    <p>A new version of Nightlamp is ready. Would you like to install it now or later?</p>
    <small>Your reading data stays on this device.</small>
    <div class="nl-update-banner-actions">
      <button class="nl-button" type="button" data-update="later">Later</button>
      <button class="nl-button primary" type="button" data-update="install">Install now</button>
    </div>`;
  document.body.append(banner);
  const bannerVersion = banner.querySelector('.nl-update-banner-version');
  const progressHost=host.querySelector('.nl-install-progress');
  const animation=createUpdateAnimation();
  let busy=false,checking=false,readyVersion=null,readyChannel=null,applying=false,lastCheck=0,releaseMetadata=null;
  let progressWorker=null,lastSequence=0,progressStage=null,progressVersion=null,lastProgress=null;
  const dismissedKey=`nightlamp_update_later_${APP_ENV}`;
  let dismissed=null;
  try{dismissed=sessionStorage.getItem(dismissedKey);}catch{}
  function hideOffer(){if(banner.open)banner.close();banner.hidden=true;}
  function showOffer(version){
    if(!version||dismissed===version||applying||busy||banner.open)return;
    bannerVersion.textContent='Nightlamp '+version;
    // Never cover another open dialog, e.g. an unsaved note.
    if(document.querySelector('dialog[open]'))return;
    banner.hidden=false;banner.showModal();
  }
  function later(){dismissed=readyVersion||progressVersion||available.textContent;try{sessionStorage.setItem(dismissedKey,dismissed);}catch{}hideOffer();}
  banner.addEventListener('cancel',e=>{e.preventDefault();later();});
  function receiveProgress(p,worker){
    if(!p||p.type!=='NL_UPDATE_PROGRESS'||p.channel!==APP_ENV||compareVersions(p.version,APP_VERSION)<=0)return;
    if(worker&&worker!==reg?.installing&&worker!==reg?.waiting&&worker!==navigator.serviceWorker.controller&&worker!==progressWorker)return;
    if(worker!==progressWorker){progressWorker=worker;lastSequence=0;}
    if(p.sequence<=lastSequence)return;
    lastSequence=p.sequence;progressStage=p.stage;progressVersion=p.version;lastProgress=p;
    const model=paintProgress(progressHost,p);
    readyVersion=p.version;readyChannel=p.channel;available.textContent=p.version;
    // Background preparation can update Settings, never open a progress modal.
    if(applying&&p.stage!=='error')animation.progress(p,p.stage==='complete'?'Activating update':model.label);
    if(model.active){setChip(model.label,'checking');feedback('Preparing files in the background. You can continue reading.');install.hidden=false;}
    else if(p.stage==='error'){setChip('Retry needed','error');feedback(/quota|storage/i.test(p.error||'')?'Not enough browser storage. Free space and retry. Your current release is retained.':'Update interrupted. Your current release is retained. Retry when connected.');install.hidden=false;}
    else{setChip('Update ready','available');feedback('Files are ready. Install when convenient.');offer();}
  }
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
    if(progressVersion!==version||progressStage!=='complete'){
      try{const p=await workerRequest(worker,'GET_PROGRESS',1200);
        if(p?.stage==='complete'&&p.version===version&&p.channel===APP_ENV){
          progressStage='complete';progressVersion=version;lastProgress=p;paintProgress(progressHost,p);
        }
      }catch{}
    }
    readyVersion=version;readyChannel=workerInfo.channel;available.textContent=version;
    install.hidden=false;install.textContent='Install now';
    setChip(activated?'Reload to finish':'Update ready','available');
    feedback(activated?`Version ${version} is active. Reload to finish.`:`Version ${version} is ready to install.`);
    showOffer(version);notifyUpdate(version);return true;
  }
  function watch(worker) {
    if (!worker) return;
    if(worker!==progressWorker){progressWorker=worker;lastSequence=0;}
    workerRequest(worker,'GET_PROGRESS',1800).then(p=>receiveProgress(p,worker)).catch(()=>{});
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' || worker.state === 'activated') offer();
      if (worker.state === 'redundant' && !reg.waiting && (readyVersion || (releaseMetadata && compareVersions(releaseMetadata.version,APP_VERSION)>0) || progressStage)) {
        if(progressStage==='error')return;
        progressStage='error';install.hidden=false;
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
      dismissed=null;try{sessionStorage.removeItem(dismissedKey);}catch{}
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
        readyVersion=version;readyChannel=metadata.channel;install.hidden=false;install.textContent='Install now';
        setChip('Update found', 'available');
        showOffer(version);
        feedback(`Version ${version} found on the ${metadata.channel} channel. Downloading update files…`);
        await notifyUpdate(version);
        if (await offer()) return;
        if(!reg.installing&&!reg.waiting)await reg.update();
        if (await offer()) return;
        if (reg.installing && !['preparing','downloading','verifying','installing'].includes(progressStage)) {
          setChip('Downloading…', 'checking');
          feedback('Downloading application files. Keep Nightlamp open.');
        } else if(!reg.installing&&!reg.waiting) {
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
    try { await safetyBackup(); $('nl-recovery-feedback').textContent='Your local safety copy has been downloaded.'; }
    catch (error) { $('nl-recovery-feedback').textContent=error.message; }
    finally { setBusy(false); }
  }
  async function apply() {
    if(busy||!reg)return;
    const target=readyVersion||available.textContent;
    if(!/^\d+\.\d+\.\d+$/.test(target)||compareVersions(target,APP_VERSION)<=0||readyChannel!==APP_ENV){
      feedback('No newer release confirmed for this channel. Check for updates again.');return;
    }
    setBusy(true);applying=true;hideOffer();
    const initial=lastProgress?.version===target&&lastProgress.stage!=='error'?lastProgress:{stage:'preparing'};
    animation.show(initial,initial.stage==='complete'?'Activating update':progressModel(initial).label);
    try{
      let timer;
      try{await Promise.race([Promise.resolve().then(()=>flush?.()),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Saving progress timed out. Please retry.')),10000);})]);}
      finally{clearTimeout(timer);}
      let worker=reg.waiting;
      if(!worker){
        let current;try{current=await workerRequest(navigator.serviceWorker.controller,'GET_VERSION',1500);}catch{}
        if(!current||compareVersions(current.version,target)<0){
          if(!reg.installing)await reg.update();
          const deadline=Date.now()+300000;
          while(!reg.waiting&&reg.installing&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,250));
          worker=reg.waiting;
          if(!worker){
            const active=await workerRequest(navigator.serviceWorker.controller,'GET_VERSION',3000).catch(()=>null);
            if(!active||active.channel!==APP_ENV||compareVersions(active.version,target)<0)throw Error('Update files are not ready. Retry when connected.');
          }
        }
      }
      animation.progress({stage:'activating'},'Activating update');
      if(worker){
        const info=await workerRequest(worker,'GET_VERSION',3000);
        if(info.channel!==APP_ENV||compareVersions(info.version,target)<0)throw Error('Waiting worker does not match the confirmed release.');
        worker.postMessage({type:'SKIP_WAITING'});
      }
      await waitForController(navigator.serviceWorker,target,{channel:APP_ENV});
      feedback('Update installed. Reloading…');
      await animation.finish();
      location.reload();
    }catch(error){
      applying=false;setBusy(false);install.hidden=false;install.textContent='Retry update';
      setChip('Action needed','error');feedback('Update not completed: '+error.message);
      animation.fail('Update interrupted. Please try again in Software updates.');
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
  banner.onclick=event=>{
    const action=event.target.closest('[data-update]')?.dataset.update;
    if(action==='install')apply();
    if(action==='later')later();
  };

  if(globalThis.NightlampNative?.updateReader){
    notificationButton.hidden=true;$('nl-notification-status').hidden=true;
    checkedLabel.textContent='Checks the Nightlamp GitHub site for compatible reader updates. Bible data and voices remain bundled.';
    repair.textContent='Use bundled reader';
    $('nl-phone-copy').onclick=()=>NightlampNative.recover();
    let nativeAction='';
    const launch=async action=>{
        if(nativeAction)return;
        nativeAction=action;
        checkBtn.disabled=repair.disabled=install.disabled=true;
        if(action==='install')animation.show({stage:'preparing'},'Saving reading progress…');
        if(action!=='check') {
          try{await flush();}catch{
            nativeAction='';
            checkBtn.disabled=repair.disabled=install.disabled=false;
            status.textContent='Backup failed. Export your data before updating.';
            if(action==='install')animation.fail(status.textContent);
            return;
          }
        }
        status.textContent='Working…';
        if(action==='install')animation.progress({stage:'native-wait'},'Downloading and checking the update…');
        try{NightlampNative.updateReader(action);}catch{window.nightlampUpdate('error','');}
    };
    window.nightlampUpdate=async (state,v)=>{
        if(nativeAction==='install'){
          if(state==='pending')await animation.finish('Update saved. Reopen Nightlamp to finish.');
          else if(state==='error')animation.fail('Update interrupted. Check your connection and try Check now again.');
          else animation.hide();
        }
        nativeAction='';
        checkBtn.disabled=repair.disabled=install.disabled=false;
        install.hidden=state!=='available';
        available.textContent=v||'—';
        setChip(({available:'Update ready',current:'Up to date',error:'Update interrupted',pending:'Ready'})[state]||'Nightlamp',state==='error'?'error':'available');
        status.textContent=({current:'The installed reader is current.',available:'A compatible reader is available.',error:'Update unavailable. Your current reader is still installed.',pending:'Saved. Close and reopen Nightlamp to finish.'})[state];
    };
    install.onclick=()=>launch('install');
    repair.onclick=()=>launch('reset');
    checkBtn.onclick=()=>launch('check');
    setChip('Android','available');available.textContent='—';status.textContent='Tap Check now for a reader update.';
    return;
  }
  if (!reg) {
    checkBtn.disabled = repair.disabled = true;
    setChip('Unavailable', 'error');
    status.textContent = 'Service worker unavailable. Use HTTPS or localhost.';
    return;
  }
  navigator.serviceWorker.addEventListener('message',event=>receiveProgress(event.data,event.source));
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
      install.textContent='Install now';
      setChip('Reload to finish','available');
      feedback(`Version ${result.version} is active. Reload to finish.`);
      showOffer(result.version);
    } catch {}
  });

  window.addEventListener('online', () => check(false));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { offer(); if (readyVersion)showOffer(readyVersion); if (Date.now() - lastCheck > CHECK_INTERVAL) check(false); }
  });
  window.setInterval(() => {
    if(!document.hidden&&readyVersion)showOffer(readyVersion);
    if (!document.hidden && navigator.onLine && (Date.now() - lastCheck > CHECK_INTERVAL || (compareVersions(available.textContent, APP_VERSION) > 0 && !readyVersion))) check(false);
  }, 60 * 1000);

  check(false);
}
