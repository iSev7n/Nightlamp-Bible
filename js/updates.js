// Updates are independent of personal data. No storage reset or DB migration.
export const APP_VERSION='2.7.16';
export function compareVersions(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return Math.sign(d);}return 0;}
export function workerRequest(worker,type,timeout=120000){return new Promise((resolve,reject)=>{if(!worker)return reject(Error('No active service worker'));const channel=new MessageChannel();const done=(error,value)=>{clearTimeout(timer);channel.port1.close();error?reject(error):resolve(value);};const timer=setTimeout(()=>done(Error('Worker did not respond. Retry when connected.')),timeout);channel.port1.onmessage=e=>done(null,e.data);try{worker.postMessage({type},[channel.port2]);}catch(e){done(e);}});}
// Poll the actual controlling worker, not just the registration's active slot.
// A controllerchange can occur before the page begins waiting for it.
export async function waitForController(serviceWorker, version, {timeout=30000, interval=250, request=workerRequest}={}) {
 const deadline=Date.now()+timeout;
 while(Date.now()<deadline){
  const worker=serviceWorker.controller;
  if(worker){try{const result=await request(worker,'GET_VERSION',Math.min(1000,Math.max(1,deadline-Date.now())));if(worker===serviceWorker.controller&&compareVersions(result.version,version)>=0)return result.version;}catch{}}
  await new Promise(resolve=>setTimeout(resolve,interval));
 }
 throw Error('Activation not confirmed. Close other Nightlamp windows and retry.');
}
export function setupUpdates(reg,{flush,backup,lastBackup}={}){
 const host=document.getElementById('nl-update-settings');if(!host)return;
 host.innerHTML=`<section class="nl-card nl-settings nl-update-panel"><h4>Application Updates</h4><p>Installed version <strong>${APP_VERSION}</strong></p><p>Available version <strong id="nl-available">Not checked</strong></p><p id="nl-update-status" role="status" aria-live="polite"></p><p class="nl-muted" id="nl-update-backup"></p><button class="nl-button" id="nl-check-update">Check for updates</button><button class="nl-button primary" id="nl-install-update" hidden>Update now</button><button class="nl-button" id="nl-update-export">Export backup</button><button class="nl-button" id="nl-repair-cache">Repair application cache</button><p class="nl-muted">Updates and cache repair leave personal reading data and downloaded study packs intact. Keep an exported backup in case browser storage is cleared.</p></section>`;
 const $=id=>document.getElementById(id),status=$('nl-update-status'),available=$('nl-available'),install=$('nl-install-update'),checkBtn=$('nl-check-update'),repair=$('nl-repair-cache'),exportBtn=$('nl-update-export');
 const banner=document.createElement('section');banner.id='nl-update-banner';banner.className='nl-update-banner';banner.hidden=true;banner.innerHTML='<strong>Nightlamp update available</strong><p>A new version is ready. Save any open edits before updating.</p><p data-update-status role="status" aria-live="polite"></p><small>Export a backup first if needed. Your local data stays on this device.</small><div><button class="nl-button primary" data-update="install">Update now</button><button class="nl-button" data-update="backup">Export backup</button><button class="nl-button" data-update="later">Later</button></div>';document.body.append(banner);
 const bannerStatus=banner.querySelector('[data-update-status]'), bannerInstall=banner.querySelector('[data-update="install"]');
 function feedback(message){status.textContent=message;bannerStatus.textContent=message;}
 let busy=false,checking=false,dismissed=null,readyVersion=null,hadController=!!navigator.serviceWorker?.controller,applying=false,lastCheck=0;
 async function refreshBackup(){let value;try{value=await lastBackup?.();}catch{}const text=value?'Last backup export: '+new Date(value).toLocaleString():'No backup export recorded on this device.';$('nl-update-backup').textContent=text;const label=$('nl-backup-date');if(label)label.textContent=text;}
 document.addEventListener('nl-backup-exported',refreshBackup);document.addEventListener('nl-backup-rendered',refreshBackup);refreshBackup();
 function setBusy(v){busy=v;for(const b of [install,checkBtn,repair,exportBtn,...banner.querySelectorAll('button')])b.disabled=v;exportBtn.disabled=v||!backup;}
 async function offer(){if(busy||!reg?.waiting)return;let v;try{v=(await workerRequest(reg.waiting,'GET_VERSION',3000)).version;}catch{return;}if(!v||compareVersions(v,APP_VERSION)<=0)return;readyVersion=v;available.textContent=v;install.hidden=false;feedback('Update ready to install.');if(dismissed!==v)banner.hidden=false;}
 function watch(worker){if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='installed')offer();if(worker.state==='redundant'&&!reg.waiting){status.textContent='Update download failed. Your current version is still available. Retry when connected.';}});}
 async function check(manual=false){if(checking||busy)return;if(!reg){status.textContent='Updates require HTTPS or localhost and service worker support.';return;}checking=true;lastCheck=Date.now();if(manual)status.textContent='Checking for updates…';try{const r=await fetch(new URL('../version.json',import.meta.url),{cache:'no-store'});if(!r.ok)throw Error('Version check failed');const {version}=await r.json();if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Invalid release version');available.textContent=version;if(compareVersions(version,APP_VERSION)>0){status.textContent='Downloading update…';await reg.update();await offer();if(!reg.waiting&&!reg.installing)status.textContent='New release detected. Retry shortly if the download has not started.';}else{status.textContent='You are up to date.';await offer();}}catch(e){status.textContent='Unable to check for updates. Your current version is still available.';await offer();}finally{checking=false;}}
 async function doBackup(){if(!backup)return;setBusy(true);try{await backup();status.textContent='Backup export requested. Verify the file is saved on your device.';}catch(e){status.textContent='Backup failed: '+e.message;}finally{setBusy(false);}}
 async function apply(){
  if(busy||!reg)return;
  setBusy(true);applying=true;banner.hidden=false;bannerInstall.textContent='Installing…';
  try{
   feedback('Saving reading progress…');
   let timer;try{await Promise.race([Promise.resolve().then(()=>flush?.()),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Saving progress timed out. Please retry.')),10000);})]);}finally{clearTimeout(timer);}
   const target=readyVersion||available.textContent;
   if(!/^\d+\.\d+\.\d+$/.test(target)||compareVersions(target,APP_VERSION)<=0)throw Error('No newer release confirmed. Check for updates again.');
   feedback('Activating update…');
   let worker=reg.waiting;
   if(!worker){
    // Another tab may already have activated the release.
    let current;try{current=await workerRequest(navigator.serviceWorker.controller,'GET_VERSION',1500);}catch{}
    if(!current||compareVersions(current.version,target)<0){
     if(!reg.installing)await reg.update();
     const deadline=Date.now()+30000;
     while(!reg.waiting&&reg.installing&&Date.now()<deadline)await new Promise(r=>setTimeout(r,250));
     worker=reg.waiting;
    }
   }
   if(worker){try{worker.postMessage({type:'SKIP_WAITING'});}catch{/* It may have activated concurrently; verify controller below. */}}
   await waitForController(navigator.serviceWorker,target);
   feedback('Update installed. Reloading…');location.reload();
  }catch(e){applying=false;setBusy(false);bannerInstall.textContent='Retry update';feedback('Update not completed: '+e.message);}
 }
 async function repairCache(){if(busy||!reg)return;if(!window.confirm('Refresh application files? Personal data and study packs will not be deleted. Internet access is required.'))return;setBusy(true);try{await flush?.();const r=await fetch(new URL('../version.json',import.meta.url),{cache:'no-store'});if(!r.ok)throw Error('Cannot reach release server');const {version}=await r.json();if(version!==APP_VERSION){status.textContent='A different release is online. Check for updates instead.';return;}status.textContent='Repairing application cache…';const result=await workerRequest(navigator.serviceWorker.controller,'REPAIR_CACHE');if(!result.ok)throw Error(result.error);location.reload();}catch(e){status.textContent='Repair failed. Retry when connected: '+e.message;}finally{setBusy(false);}}
 checkBtn.onclick=()=>check(true);install.onclick=apply;repair.onclick=repairCache;exportBtn.onclick=doBackup;banner.onclick=e=>{const action=e.target.closest('[data-update]')?.dataset.update;if(action==='install')apply();if(action==='backup')doBackup();if(action==='later'){dismissed=readyVersion;banner.hidden=true;}};
 if(!reg){checkBtn.disabled=repair.disabled=true;status.textContent='Service worker unavailable. Use HTTPS or localhost.';return;}
 reg.addEventListener('updatefound',()=>watch(reg.installing));watch(reg.installing);offer();
 navigator.serviceWorker.addEventListener('controllerchange',async()=>{
  if(!hadController){hadController=true;return;}
  if(applying)return; // apply() verifies the new controller and reloads once.
  try{const result=await workerRequest(navigator.serviceWorker.controller,'GET_VERSION',3000);if(compareVersions(result.version,APP_VERSION)<=0)return;readyVersion=result.version;available.textContent=result.version;}catch{return;}
  banner.hidden=false;banner.querySelector('strong').textContent='Nightlamp has updated';banner.querySelector('p').textContent='Save open edits, then reload to use the new version.';bannerInstall.textContent='Reload';feedback('New version is active.');
 });
 window.addEventListener('online',()=>check());document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastCheck>30000)check();});check();
}
