// One committed page per gesture. Preview pages never update reading state.
export function snapDirection(dy, velocity, height) {
  if (Math.abs(dy) >= height * .25 || (Math.abs(dy) >= 24 && Math.abs(velocity) >= .55 && Math.sign(dy) === Math.sign(velocity))) return dy < 0 ? 1 : -1;
  return 0;
}
export function dragOffset(dy,height,available) {
  return available ? Math.max(-height,Math.min(height,dy)) : Math.sign(dy)*Math.min(height*.18,Math.abs(dy)*.28);
}
export function attachScrollGesture(stage,{previews,canMove,commit,allowed,boundary=()=>{}}) {
  const card=stage.firstElementChild;
  let g=null, settling=false, timer, disposed=false;
  const height=()=>Math.max(1,stage.clientHeight);
  const fit=()=>{if(!g&&!settling)stage.classList.toggle('nl-drag-ready',card.offsetHeight<=stage.clientHeight+2);};
  const observer=new ResizeObserver(fit);observer.observe(stage);observer.observe(card);fit();
  function paint(offset){
    card.style.transform=`translate3d(0,${offset}px,0)`;
    for(const [dir,p] of previews){p.style.transform=`translate3d(0,${dir*height()+offset}px,0)`;if(!settling||offset!==0)p.style.visibility=offset*dir<0?'visible':'hidden';}
  }
  function clear(){stage.classList.remove('nl-drag-active','nl-drag-settling');card.style.transform='';card.style.transition='';for(const p of previews.values()){p.style.transform='';p.style.transition='';p.style.visibility='hidden';}settling=false;fit();}
  function down(e){if(disposed||settling||g||!allowed()||!stage.classList.contains('nl-drag-ready')||!e.isPrimary||e.button!==0||e.target.closest('button,input,textarea,select,a'))return;g={id:e.pointerId,x:e.clientX,y:e.clientY,lastY:e.clientY,lastT:e.timeStamp,velocity:0,drag:false,dy:0};}
  function move(e){if(!g||g.id!==e.pointerId)return;if(!allowed()){finish(e,true);return;}const dy=e.clientY-g.y,dx=e.clientX-g.x;if(!g.drag){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)){g=null;return;}if(Math.abs(dy)<=10)return;g.drag=true;stage.classList.add('nl-drag-active');try{stage.setPointerCapture(e.pointerId);}catch(error){if(error.name!=='NotFoundError'&&error.name!=='InvalidPointerId')throw error;g=null;clear();return;}globalThis.getSelection?.()?.removeAllRanges();}const dt=e.timeStamp-g.lastT;if(dt>0){g.velocity=(e.clientY-g.lastY)/dt;g.lastT=e.timeStamp;g.lastY=e.clientY;}g.dy=dy;paint(dragOffset(dy,height(),canMove(dy<0?1:-1)));if(e.cancelable)e.preventDefault();}
  // Firefox may invalidate the pointer before pointerup/cancel cleanup.
  function release(id){try{if(stage.hasPointerCapture(id))stage.releasePointerCapture(id);}catch(error){if(error.name!=='NotFoundError'&&error.name!=='InvalidPointerId')throw error;}}
  function finish(e,cancel=false){if(!g||g.id!==e.pointerId)return;const old=g;g=null;if(!old.drag)return;release(old.id);const dy=cancel?old.dy:e.clientY-old.y;const velocity=e.timeStamp-old.lastT>100?0:old.velocity;let dir=cancel||!allowed()?0:snapDirection(dy,velocity,height());const edgeDir=dir&&!canMove(dir)?dir:0;if(edgeDir)dir=0;settling=true;stage.classList.add('nl-drag-settling');const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:250;for(const p of [card,...previews.values()])p.style.transition=`transform ${duration}ms cubic-bezier(.2,.75,.25,1)`;paint(-dir*height());timer=setTimeout(()=>{if(disposed)return;clear();if(allowed()){if(dir)commit(dir);else if(edgeDir)boundary(edgeDir);}},duration);}
  const up=e=>finish(e),cancel=e=>finish(e,true),leave=e=>{if(g&&!g.drag&&g.id===e.pointerId)g=null;},lost=e=>{if(e.target===stage)cancel(e);};
  stage.addEventListener('pointerdown',down);stage.addEventListener('pointermove',move);stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',cancel);stage.addEventListener('lostpointercapture',lost);stage.addEventListener('pointerleave',leave);
  return ()=>{disposed=true;clearTimeout(timer);observer.disconnect();for(const [name,fn] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',cancel],['lostpointercapture',lost],['pointerleave',leave]])stage.removeEventListener(name,fn);const old=g;g=null;if(old?.drag)release(old.id);clear();};
}
