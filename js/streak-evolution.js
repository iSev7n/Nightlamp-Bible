// Living Flame is a pure presentation of the existing consecutive completed-day count.
const safeCount = value => Number.isFinite(Number(value)) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(value)))) : 0;
const palettes = [
  ['First Light', '#ffa379', '#ffe0a0', '#f59e42'],
  ['Blue Embers', '#75baff', '#d9f6ff', '#3388ef'],
  ['Golden Embers', '#ffcf78', '#fff4b8', '#d99823'],
  ['Rising Embers', '#ff9657', '#ffedba', '#e64b2b'],
  ['Violet Flame', '#bf98ff', '#f2ddff', '#8c55e8'],
  ['Emerald Flame', '#68e3ad', '#d9ffe8', '#259c72'],
  ['Crimson Flame', '#ff7791', '#ffd3bd', '#cf3157'],
  ['Silver Flame', '#cbd5e8', '#ffffff', '#8393bc'],
  ['Rose Gold', '#ffa8b5', '#ffe9ce', '#d47799'],
  ['Sapphire Flame', '#6d91ff', '#c7e8ff', '#3856d6'],
  ['Sunrise', '#ffb16d', '#fff0ba', '#e65d70'],
  ['Jade Glow', '#83e7be', '#efffd1', '#259778'],
  ['Amethyst', '#c6a6f5', '#fce8ff', '#7952b8'],
  ['Ocean Glass', '#6adfeb', '#d4ffff', '#2379ad'],
  ['Copper Spark', '#e7a075', '#ffe0a8', '#b95a33'],
  ['Pearl Light', '#f0e9da', '#ffffff', '#b8a8bc'],
  ['Orchid Glow', '#e79cf9', '#ffe6fa', '#ab49bc'],
  ['Arctic Flame', '#a8dffc', '#f5ffff', '#5399c4'],
  ['Honey Glow', '#f3c263', '#fff5c4', '#ad831e'],
  ['Ruby Spark', '#f36f79', '#ffe3d6', '#b82c4d'],
  ['Mint Aurora', '#a1f0cc', '#e8ffff', '#379eae'],
  ['Twilight', '#a79be8', '#f2d2fb', '#6464c5'],
  ['Amber Star', '#ffc47e', '#ffefab', '#cd7441'],
  ['Turquoise Fire', '#68dfd0', '#defcf1', '#218c9b'],
  ['Pink Dawn', '#ffb8db', '#fff1d6', '#d86ea9'],
  ['Indigo Sky', '#839bff', '#dddfff', '#5445c9'],
  ['Evergreen', '#83cc92', '#e8ffc4', '#458159'],
  ['Lavender Light', '#dad0ff', '#fff1ff', '#8d7fc9'],
  ['Coral Flame', '#ffa29b', '#ffebc7', '#e05b65'],
  ['Aquamarine', '#8be8e3', '#e2ffff', '#3ea2ba'],
  ['Topaz Fire', '#f0b565', '#fff1bc', '#c67d3e'],
  ['Moonlight', '#c3d2ff', '#f7f9ff', '#7a8cbf'],
  ['Magenta Spark', '#ee8acb', '#ffdafa', '#bd438c'],
  ['Spring Light', '#c8e88c', '#efffd0', '#78a43a'],
  ['Cerulean Glow', '#79c6ff', '#e1f4ff', '#387bd0'],
  ['Garnet Fire', '#e68b9d', '#ffe2c5', '#a74363'],
  ['Opal Flame', '#aee5ef', '#fff0ff', '#97a5ed'],
  ['Saffron Light', '#f3d36c', '#fffacb', '#c89b36'],
  ['Lilac Mist', '#d8b6f5', '#fdf0fb', '#9270cf'],
  ['Seafoam', '#9be5cb', '#f0ffe9', '#469ca0'],
  ['Autumn Flame', '#f2a36b', '#ffe0aa', '#ab5c47'],
  ['Starlit Blue', '#8facf5', '#edf6ff', '#5b6bce'],
  ['Peach Blossom', '#fac3aa', '#fff0d7', '#e080a0'],
  ['Verdant Light', '#a3dfad', '#f0ffd8', '#459d73'],
  ['Nebula', '#bd9bf0', '#ffd7f5', '#7456bc'],
  ['Candle Gold', '#ffe0a2', '#fff9db', '#cc9a47'],
  ['Glacial Spark', '#9ee8ff', '#e8ffff', '#588ecc'],
  ['Celestial Rose', '#f29db7', '#ffede0', '#bc5d93'],
  ['Peridot', '#b7df7d', '#f7ffd6', '#729f47'],
  ['Cosmic Violet', '#aa9fff', '#e4eaff', '#7043d3'],
  ['Aurora Gold', '#f7d88c', '#e5ffe7', '#c28d52'],
  ['Crown of Light', '#f9e5aa', '#ffffff', '#c3a1f4'],
  ['Everlasting Light', '#d6c9ff', '#fff6d4', '#9a89e4']
];


const milestones=[
 {day:0,name:'First Light',description:'Original two-tone flame',style:0},
 {day:7,name:'Ember Edge',description:'A thin light traces the outer flame',style:1},
 {day:28,name:'Double Flame',description:'A second, brighter inner contour',style:2},
 {day:56,name:'Spirit Flame',description:'Outer tongues of fire and richer motion',style:3},
 {day:112,name:'Radiant Flame',description:'Illuminated ribbons and pale core',style:4},
 {day:182,name:'Blazing Light',description:'Brilliant outline and flowing trails',style:5},
 {day:273,name:'Celestial Flame',description:'Luminous contours with a starlit core',style:6},
 {day:365,name:'Everlasting Light',description:'Full-year luminous golden flame',style:7}
];
function yearState(day){
  const st=milestones.filter(m=>m.day<=day).at(-1),week=Math.floor(day/7),p=day===365?['Everlasting Light','#ffe0a0','#fffbe9','#c98c38']:palettes[Math.min(week,palettes.length-1)];
  return {...st,day,week:week+1,inside:day%7,weeklyName:p[0],accent:p[1],core:p[2],outer:p[3],power:week/52};
}
// Streak count and weekly goal cycles are independent of the visual year.
function state(total){
  total = safeCount(total);
  const designDay=Math.min(total,1095);
  const year=Math.max(1,Math.ceil(designDay/365)),yearDay=designDay===0?0:(designDay-1)%365+1;
  const ever=yearState(yearDay);
  return {...ever,total,year,yearDay,yearCount:year,week:Math.floor(total/7)+1,inside:total%7,
    completedYears:Math.min(3,Math.floor(total/365)),
    checkTier:total<7?0:total<28?1:total<56?2:total<182?3:4};
}
// Fast, incremental early growth; after week four the art continues to gain
// outline/detail instead of consuming more card width.
const sizeStops=[[0,.58],[1,.62],[7,.82],[14,.93],[21,1],[28,1.02],[56,1.04],[365,1.04]];
export function flameScale(day){
  const d=Math.min(365,Math.max(0,day));
  const i=sizeStops.findIndex(([n])=>n>=d);
  if(i<=0)return sizeStops[0][1];
  const [a,x]=sizeStops[i-1],[b,y]=sizeStops[i];
  return x+(y-x)*(d-a)/(b-a);
}
const outer=[
 'M50 5 C56 29 84 41 88 68 C96 99 76 120 50 120 C24 120 8 102 10 77 C11 56 23 40 32 31 C29 48 35 59 41 62 C54 43 50 24 50 5Z',
 'M46 3 C52 30 82 34 90 63 C99 94 78 120 51 120 C23 120 7 103 12 76 C15 57 21 36 29 27 C28 49 34 60 39 61 C52 42 56 25 46 3Z',
 'M55 6 C57 35 87 42 89 71 C96 100 74 120 49 120 C23 120 8 99 10 76 C10 57 24 45 35 36 C32 51 37 59 43 62 C55 44 48 25 55 6Z'
];
const inner=[
 'M53 48 C56 65 74 76 74 94 C74 111 63 118 50 118 C35 118 26 107 27 94 C28 78 44 64 53 48Z',
 'M49 43 C55 60 74 74 76 91 C78 108 63 118 50 118 C35 118 25 106 28 92 C31 78 45 63 49 43Z',
 'M57 52 C59 70 71 78 72 95 C72 110 62 118 49 118 C36 118 27 105 27 94 C27 80 48 68 57 52Z'
];
const core=[
 'M51 77 C54 88 63 94 62 102 C62 113 57 118 50 118 C42 118 37 111 38 103 C39 94 47 87 51 77Z',
 'M48 72 C52 85 65 92 64 102 C63 112 57 118 50 118 C41 118 36 111 39 101 C42 89 49 83 48 72Z',
 'M55 80 C55 90 62 96 62 103 C61 113 56 118 49 118 C42 118 37 110 38 103 C39 95 49 88 55 80Z'
];
function morph(shapes,dur,motion){
 return motion?`<animate attributeName="d" values="${[shapes[0],shapes[1],shapes[2],shapes[0]].join(';')}" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.35;.68;1" keySplines=".42 0 .58 1;.42 0 .58 1;.42 0 .58 1"/>`:'';
}
function flame(day,id,motion){
 const e=yearState(day),level=e.style,edge=level?Math.min(3.1,.9+level*.22+e.power*.5):0;
 const fill=[1,.91,.78,.65,.44,.25,.14,.08][level];
 const outline=level===0?'none':e.accent;
 const coreFill=level>=6?'#fff9ec':e.core;
 const outerPath=`<path d="${outer[0]}" stroke="${outline}" stroke-width="${edge}" stroke-linejoin="round" fill="url(#outer-${id})" fill-opacity="${fill}">${morph(outer,2.3-level*.07,motion)}</path>`;
 const innerPath=`<path d="${inner[0]}" fill="url(#inner-${id})" stroke="${level>=2?e.core:'none'}" stroke-width="${level>=2?1+level*.15:0}" stroke-linejoin="round" fill-opacity="${[1,1,.87,.72,.47,.23,.13,.07][level]}">${morph(inner,1.7+level*.1,motion)}</path>`;
 const corePath=level>=2?`<path d="${core[0]}" fill="${level>=5?'#fff9ed':coreFill}" fill-opacity="${level>=5?[.42,.22,.09][level-5]:.7}" stroke="${level>=5?'#fff9ed':'none'}" stroke-width="${level>=5?1.3:0}">${morph(core,1.4+level*.08,motion)}</path>`:'';
 // Extra contours are fluid strands of fire, not frames or emblems.
 let strands='';
 if(level>=3){
  const left=['M14 102 C2 89 7 66 19 51 C15 70 21 74 15 83','M14 102 C5 88 1 71 17 54 C16 71 22 76 15 83','M14 102 C0 89 8 66 22 48 C15 69 22 74 15 83'];
  const right=['M83 109 C105 91 100 65 86 52 C92 73 86 83 92 92','M83 109 C101 92 105 67 91 48 C91 71 89 85 92 92','M83 109 C107 92 96 67 83 56 C92 73 83 83 92 92'];
  strands+=`<path d="${left[0]}" fill="none" stroke="${e.accent}" stroke-width="${level>=5?1.9:1.2}" stroke-linecap="round" opacity=".85">${morph(left,2.1,motion)}</path><path d="${right[0]}" fill="none" stroke="${e.accent}" stroke-width="${level>=5?1.9:1.2}" stroke-linecap="round" opacity=".85">${morph(right,2.5,motion)}</path>`;
 }
 if(level>=4)strands+=`<path d="M22 107 C6 91 16 65 28 57 M78 111 C96 99 97 80 89 67" stroke="${e.core}" stroke-width="1.05" fill="none" stroke-linecap="round" opacity=".85"/>`;
 if(level>=5)strands+=`<path d="M39 32 C37 21 42 16 40 9 M67 37 C71 29 69 22 66 16 M27 113 Q43 125 60 122" stroke="${e.accent}" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>`;
 if(level>=6)strands+=`<path d="M50 5 C56 29 84 41 88 68 C96 99 76 120 50 120 C24 120 8 102 10 77 C11 56 23 40 32 31 C29 48 35 59 41 62 C54 43 50 24 50 5Z" transform="translate(-4 -4) scale(1.08)" fill="none" stroke="${e.core}" stroke-width=".65" opacity=".82" stroke-dasharray="2 4">${morph(outer,2.3-level*.07,motion)}</path>`;
 const n=day>=7?Math.min(22,5+Math.floor(day/21)):0;
 let particles='';
 for(let i=0;i<n;i++){
   const x=12+((i*41+Math.floor(day/7)*11)%79),y=22+((i*33)%91),size=i%4===0?2:1.15;
   particles+=`<g ${motion?'class="nl-living-ember"':''} style="--dur:${2.2+i%5*.38}s;--delay:-${i*.31}s;--drift:${(i%5-2)*5}px" opacity=".72"><path d="M${x} ${y-size*2}Q${x+size*2} ${y} ${x} ${y+size}Q${x-size*1.5} ${y} ${x} ${y-size*2}Z" fill="${i%3===0?e.core:e.accent}"/></g>`;
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -9 124 141" aria-hidden="true" focusable="false"><defs><linearGradient id="outer-${id}" x1="0" x2=".6" y1="1" y2="0"><stop stop-color="${e.outer}"/><stop offset=".7" stop-color="${e.accent}"/><stop offset="1" stop-color="${level>=4?e.core:e.accent}"/></linearGradient><linearGradient id="inner-${id}" x1=".3" x2=".65" y1="1" y2="0"><stop stop-color="${coreFill}"/><stop offset="1" stop-color="${level>=3?e.accent:e.core}"/></linearGradient><radialGradient id="glow-${id}"><stop stop-color="${e.accent}" stop-opacity="${level?.23+e.power*.12:.08}"/><stop offset="1" stop-color="${e.accent}" stop-opacity="0"/></radialGradient><filter id="shine-${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${level>=5?2.8:1.6}" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><ellipse cx="50" cy="70" rx="55" ry="59" fill="url(#glow-${id})"/><g ${level?'filter="url(#shine-'+id+')"':''}>${strands}${outerPath}${innerPath}${corePath}</g>${particles}</svg>`;
}
// Nested SVGs keep the entire cluster within the single original flame footprint.
// Previously completed years retain their final golden flame. Only the new flame
// morphs continuously; the earned flames retain a soft static glow.
export function flameCluster(total,id,motion){
  const e=state(total),count=e.yearCount,group=count===1?1:count===2?.78:.63;
  let layers='';
  for(let i=0;i<count;i++){
    const day=i<count-1?365:e.yearDay;
    const scale=flameScale(day)*group;
    const w=124*scale,h=141*scale;
    // The art itself is narrower than its viewBox, so these centers yield
    // a small, intentional overlap rather than hiding half of each flame.
    const centers=count===1?[72]:count===2?[44,100]:[31,72,113];
    const x=centers[i]-w/2,y=145-h;
    const svg=flame(day,id+'-year'+(i+1),motion&&i===count-1)
      .replace('<svg xmlns="http://www.w3.org/2000/svg"',`<svg x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" overflow="visible" xmlns="http://www.w3.org/2000/svg"`);
    layers+=`<g data-flame-year="${i+1}" data-year-day="${day}" data-scale="${scale.toFixed(3)}">${svg}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 148" aria-hidden="true" focusable="false" overflow="visible" data-flame-count="${count}">${layers}</svg>`;
}
export function dayEmbers(day,index){
 // Week one has only stationary, plain checkmarks. Later weeks add
 // more independent ember trails, never movement or scaling of the circle.
 if(day<7)return '';
 const count=day<14?2:day<28?3:day<112?4:5;
 const coords=[[-3,7],[28,15],[2,25],[27,27],[15,0]];
 return Array.from({length:count},(_,i)=>{
  const [x,y]=coords[i],size=i%3===0?3:2.1;
  return `<i class="nl-check-ember" aria-hidden="true" style="--x:${x/32*100}%;--y:${y/32*100}%;--sz:${size}px;--dur:${1.9+(i+index)%4*.22}s;--delay:-${i*.39+index*.23}s;--drift:${i%2===0?-4:4}px"></i>`;
 }).join('');
}

export function streakEvolution(days) {
  const count=safeCount(days), e=state(count);
  return {...e, level:Math.floor(count/7), name:e.weeklyName, active:count>0,
    duration:1.8+(Math.floor(e.yearDay/7)%5)*.16,
    nextIn:count>=1095?0:e.yearDay===365?1:Math.min(7-e.yearDay%7,365-e.yearDay)};
}

export function evolutionStyle(e) {
  return `--flame-accent:${e.accent};--flame-core:${e.core};--flame-outer:${e.outer};--flame-duration:${e.duration}s`;
}

export function flameSvg(id) {
  return `<svg viewBox="0 0 32 40" aria-hidden="true" focusable="false"><defs><linearGradient id="nl-flame-${id}" x1="0" x2=".7" y1="1" y2="0"><stop stop-color="var(--flame-outer,#f59e42)"/><stop offset="1" stop-color="var(--flame-accent,#ffa379)"/></linearGradient></defs><path class="nl-flame-shell" fill="url(#nl-flame-${id})" d="M17 1c2 12 13 14 13 25a14 14 0 0 1-28 0c0-8 5-13 9-17-1 9 3 11 3 11 4-7 4-12 3-19Z"/><path class="nl-flame-core" fill="var(--flame-core,#ffe0a0)" d="M17 18c1 7 7 10 7 15a8 8 0 0 1-16 0c0-5 4-8 9-15Z"/></svg>`;
}


// Completed streak days drive a rolling seven-day cycle. At 7, 14, 21, ...
// the next week starts empty but today's goal remains completed.
export function renderStreakCard({count, best, todayRead, goal, done, motion=true}) {
  count=safeCount(count); best=Math.max(count,safeCount(best)); todayRead=safeCount(todayRead); goal=Math.max(1,safeCount(goal));
  const e=streakEvolution(count), progress=Math.min(100,100*todayRead/goal);
  motion=Boolean(motion) && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const next=count>=1095?'Three years · Fully evolved':e.yearDay===365?`Year ${e.year} complete · Next flame tomorrow`:`Next evolution in ${e.nextIn} day${e.nextIn===1?'':'s'}`;
  const week=Array.from({length:7},(_,i)=>`<div class="nl-cycle-day"><small>Day ${i+1}</small><span class="nl-check-wrap ${i<e.inside?'done':''}" role="img" aria-label="Cycle day ${i+1}: ${i<e.inside?'Goal complete':'Pending'}"><b class="nl-check-circle">${i<e.inside?'✓':'·'}</b>${i<e.inside?dayEmbers(count,i):''}</span></div>`).join('');
  return `<section class="nl-card nl-streak" data-evolution="${e.level}" data-check-tier="${e.checkTier}" data-week-one="${count<7}" data-active="${e.active}" data-goal-complete="${Boolean(done)}" data-motion="${motion}" style="${evolutionStyle(e)}">
    <div class="nl-eyebrow">YOUR DAILY RHYTHM</div>
    <div class="nl-streak-heading">
      <span class="nl-streak-flame" aria-hidden="true">${flameCluster(count,'streak',motion)}</span>
      <div class="nl-streak-copy"><h2>${count} day streak</h2><p>Personal best · ${best} days</p><strong class="nl-evolution-name">${e.name}</strong><small>${next}</small><small>Year ${e.year} · ${e.yearDay} / 365 days</small></div>
    </div>
    <div class="nl-line nl-cycle-label"><b>Week ${e.week}</b><span>${e.inside} of 7 days completed</span></div>
    <div class="nl-week">${week}</div>
    <div class="nl-line"><b>Today's goal</b><span>${todayRead} / ${goal} verses</span></div>
    <div class="nl-goal-track" role="progressbar" aria-label="Today's goal" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(todayRead,goal)}" style="--progress:${progress}%"><i></i><span class="nl-fire" aria-hidden="true">${flameSvg('goal')}</span></div>
  </section>`;
}
