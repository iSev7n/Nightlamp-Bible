// One foreground reading clock shared by Bible and Scroll.
export const readingSeconds = text => Math.max(3, Math.min(45, Math.ceil(String(text).trim().split(/\s+/).filter(Boolean).length / 4)));
export function dailyArtworkIndex(now = new Date()) {
  const days = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  return ((days % 30) + 30) % 30 + 1;
}
export function visibleVerse(rect, viewport) {
  return rect.height > 0 && Math.min(rect.bottom, viewport.bottom) - Math.max(rect.top, viewport.top) >= Math.min(rect.height * .65, 150);
}
// A visible selection pins reading to that verse. Without one, follow the text
// in reading order, one dwell interval at a time.
export function readingTarget(candidates, completed) {
  const selected = candidates.find(el=>el.classList.contains('selected'));
  if(selected)return completed.has(selected.dataset.key)?null:selected;
  return candidates.find(el=>!completed.has(el.dataset.key)) || null;
}
// Only overlapping, forward movements after a sustained pause can inform pace.
// Estimates stay in memory. Movement never grants credit by itself.
const words = text => text.trim().split(/\s+/).filter(Boolean).length;
export class ReaderPace {
  samples = [];
  wpm = 240;
  interrupt(){this.anchor=null;}
  observe(rows, now, lastMotion) {
    if(!rows.length || rows.some(row=>row.classList.contains('selected'))) {
      this.interrupt();
      return;
    }
    const first=rows[0].dataset.key, previous=this.anchor;
    if(previous && previous.rows[0].dataset.key===first){
      previous.stableUntil=now;
      return;
    }
    this.anchor={rows, since:now, stableUntil:now};
    if(!previous || lastMotion<=previous.since || previous.stableUntil-previous.since<2000 || now-previous.stableUntil>3000)return;
    const passed=previous.rows.findIndex(row=>row.dataset.key===first);
    const seconds=(now-previous.since)/1000;
    if(passed<1 || seconds<3 || seconds>45)return;
    const count=previous.rows.slice(0,passed).reduce((n,row)=>n+words(row.querySelector('.verse-text').textContent),0);
    const rate=count*60/seconds;
    if(rate<60 || rate>420)return;
    this.samples.push(rate);
    if(this.samples.length>5)this.samples.shift();
    if(this.samples.length<3)return;
    const sorted=[...this.samples].sort((a,b)=>a-b);
    const median=sorted[Math.floor((sorted.length-1)/2)];
    this.wpm=Math.max(240,Math.min(360,median));
  }
}
export class ReadingSession {
  constructor(){this.reset();}
  reset(){this.pausedAt=null;this.key=null;this.elapsed=0;this.last=0;}
  // A small adjustment pauses the clock. Long motion discards the target.
  pause(now){
    if(!this.key)return;
    this.pausedAt ??= this.last;
    if(now-this.pausedAt>3000)this.reset();
  }
  tick(key, text, now, wpm=240) {
    if(this.pausedAt!=null && now-this.pausedAt<=3000)this.last=now;
    this.pausedAt=null;
    if(this.key!==key || now-this.last>1500 || now<this.last){this.key=key;this.elapsed=0;this.last=now;return false;}
    this.elapsed += (now-this.last)/1000;this.last=now;
    return this.elapsed >= Math.max(2, Math.min(45, words(text)*60/wpm));
  }
}
