// Approved 2.8.8 two-wave water fill. Only reported worker milestones drive the target level.
export function overallUpdateProgress(p){
 const fraction=p?.total>0?Math.max(0,Math.min(1,p.done/p.total)):0;
 switch(p?.stage){
  case 'downloading':return Math.floor(fraction*70);
  case 'verifying':return 70;
  case 'installing':return 75+Math.floor(fraction*21);
  case 'complete':case 'activating':return 96;
  case 'activated':return 100;
  default:return 0;
 }
}
export function wavePath(y,t,amp,phase,direction){
 let d='';
 for(let x=-4;x<=244;x+=2){
  const yy=y+amp*Math.sin(x/43+direction*t*2.45+phase);
  d+=(x===-4?'M':'L')+x+' '+yy.toFixed(2);
 }
 return d+'L244 260H-4Z';
}
export function waterLayers(p,t,reduced=false){
 const envelope=Math.max(0,Math.min(1,p/5,(100-p)/5));
 const amplitude=reduced?0:8.5*envelope;
 const level=p===0?250:p===100?-10:240*(1-p/100);
 return {front:wavePath(level,t,amplitude,0,1),rear:wavePath(level-2*envelope,t,amplitude*.85,2.5,-1)};
}
export function createUpdateAnimation(){
 const d=document.createElement('dialog');d.className='nl-update-water-dialog';d.setAttribute('aria-label','Installing Nightlamp');
 d.innerHTML=`<div class="nl-update-water-body">
  <div class="nl-update-water-icon"><svg viewBox="0 0 240 240" aria-hidden="true">
   <defs><clipPath id="nl-water-icon-clip"><rect width="240" height="240" rx="60"/></clipPath>
   <linearGradient id="nl-water-front" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#69a9ec" stop-opacity=".54"/><stop offset="1" stop-color="#4375d9" stop-opacity=".48"/></linearGradient>
   <linearGradient id="nl-water-rear" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d2f5ff" stop-opacity=".84"/><stop offset="1" stop-color="#a8dfff" stop-opacity=".68"/></linearGradient>
   <mask id="nl-water-crest" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240"><rect width="240" height="240" fill="black"/><path data-water="rear-mask" fill="white"/><path data-water="front-mask" fill="black"/></mask></defs>
   <g clip-path="url(#nl-water-icon-clip)"><image href="./assets/icon-512.png" width="240" height="240"/><rect width="240" height="240" fill="url(#nl-water-rear)" mask="url(#nl-water-crest)"/><path data-water="front" fill="url(#nl-water-front)"/><rect x="1" y="1" width="238" height="238" rx="59" fill="none" stroke="#f9e8ff" stroke-opacity=".27" stroke-width="2"/></g>
   </svg><span class="nl-water-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 12 4 4L19 6"/></svg></span></div>
   <div class="nl-water-percent" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">0%</div><div class="nl-water-stage" role="status">Preparing update</div><button type="button" class="nl-button" data-water-dismiss hidden>Close</button>
 </div>`;
 document.body.append(d);
 const q=s=>d.querySelector(s);
 const counter=q('.nl-water-percent'),stage=q('.nl-water-stage'),close=q('[data-water-dismiss]');
 const front=q('[data-water="front"]'),frontMask=q('[data-water="front-mask"]'),rearMask=q('[data-water="rear-mask"]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let target=0,level=0,raf=0,last=0;
 function draw(t){const paths=waterLayers(level,t/1000,reduced);front.setAttribute('d',paths.front);frontMask.setAttribute('d',paths.front);rearMask.setAttribute('d',paths.rear);}
 function tick(t){if(!d.open){raf=0;return;}const dt=Math.min(64,t-(last||t));last=t;level=reduced?target:Math.min(target,level+dt*.17);draw(t);raf=requestAnimationFrame(tick);}
 function set(p,label){
   if(p?.stage==='native-wait'){
     // The Android bridge only reports completion. Waves show activity without a percentage.
     target=42;counter.textContent='';counter.removeAttribute('aria-valuenow');stage.textContent=label;return;
   }
   target=Math.max(target,overallUpdateProgress(p));counter.textContent=target+'%';counter.setAttribute('aria-valuenow',target);stage.textContent=label;}
 function hide(){cancelAnimationFrame(raf);raf=0;if(d.open)d.close();}
 d.addEventListener('cancel',e=>e.preventDefault());
 close.onclick=hide;
 return {
  show(p={stage:'preparing'},label='Preparing update'){target=level=last=0;d.classList.remove('complete','fading');close.hidden=true;set(p,label);draw(0);if(!d.open)d.showModal();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);},
  progress:set,
  fail(message){stage.textContent=message;close.hidden=false;},
  async finish(label='Update complete'){set({stage:'activated'},label);d.classList.add('complete');await new Promise(r=>setTimeout(r,reduced?200:1000));d.classList.add('fading');await new Promise(r=>setTimeout(r,reduced?0:260));hide();},
  hide
 };
}
