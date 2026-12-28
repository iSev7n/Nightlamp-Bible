// Update only reading typography, without rebuilding settings or republishing the theme.
export function syncReadingTextSizes(p,doc=document){
 const bible=p.bibleSize+'px',scroll=p.size+'px';
 doc.documentElement.style.setProperty('--reader-font-size',bible);
 doc.documentElement.style.setProperty('--verse-size',scroll);
 for(const node of doc.querySelectorAll('.nl-scroll')) node.style.setProperty('--verse-size',scroll);
 for(const [id,value] of [['nl-bible-size',bible],['nl-size',scroll]]){
  const out=doc.getElementById(id);
  if(out&&out.textContent!==value) out.textContent=value;
 }
 const preview=doc.getElementById('nl-bible-preview');
 if(preview){preview.style.fontSize=bible;preview.style.fontFamily=p.font;}
}
export function renderReadingSettings(p,esc,btn){
 const sel=(k,options)=>`<select data-pref="${k}">${options.map(([v,l])=>`<option value="${esc(v)}" ${String(p[k])===String(v)?'selected':''}>${l}</option>`).join('')}</select>`;
 const toggle=(k,label,description='')=>`<label class="nl-switch-row"><span class="nl-setting-copy"><strong>${label}</strong>${description?`<small>${description}</small>`:''}</span><input type="checkbox" role="switch" class="nl-switch" aria-label="${label}" data-pref="${k}" ${p[k]?'checked':''}></label>`;
 return `
 <section class="nl-card nl-settings" data-settings-section="appearance"><h2>Look &amp; feel</h2>
 <label>Theme ${sel('theme',['nightlamp','midnight','amoled','sepia','light','forest','dark'].map(v=>[v,v[0].toUpperCase()+v.slice(1)]))}</label>
 <label>Font ${sel('font',[['Georgia','Classic serif'],['Arial','Modern sans-serif'],['monospace','Monospace'],['Verdana','Accessible sans-serif']])}</label>
 <label>Bible text size <output id="nl-bible-size">${p.bibleSize}px</output><input aria-label="Bible text size" type="range" min="12" max="26" value="${p.bibleSize}" data-pref="bibleSize"></label>
 <label>Scroll text size <output id="nl-size">${p.size}px</output><input aria-label="Scroll text size" type="range" min="16" max="32" value="${p.size}" data-pref="size"></label>
 <div class="nl-size-previews"><div class="nl-size-preview-card"><div class="nl-size-preview-label">BIBLE PREVIEW</div><div id="nl-bible-preview" class="nl-bible-preview">¹ In the beginning God created the heaven and the earth.</div></div>
 <div id="nl-preview" class="nl-scroll ${esc(p.theme)}"><div class="nl-verse"><small>SCROLL PREVIEW</small><div class="nl-scripture">Thy word is a lamp unto my feet, and a light unto my path.</div></div></div></div>
 </section><section class="nl-card nl-settings" data-settings-section="reading"><h2>Reading preferences</h2>
 ${toggle('redLetters','Words of Jesus in red','Available where the translation includes red-letter annotations.')}
 ${toggle('numbers','Verse numbers','Show verse numbers in Bible and Scroll.')}</section>
 <details class="nl-card nl-settings" data-settings-section="reading" open><summary>Scroll preferences</summary>
 <label>Text alignment ${sel('align',[['center','Centered'],['left','Left']])}</label><label>Verse transitions ${sel('motion',[['instant','Instant'],['smooth','Smooth'],['fade','Fade']])}</label>
 ${toggle('hide','Dim Scroll controls','Keep controls subtle until you interact.')}${btn('Reset appearance','reset-prefs')}</details>
 <section class="nl-card nl-settings nl-quiet-feature" data-settings-section="quiet"><div class="nl-settings-kicker">A LITTLE LESS. A LITTLE CALMER.</div><h2>Just you and the Word.</h2>
 <p class="nl-muted">Read, highlight and save verses without navigation bars, goals or celebrations. Your existing progress stays saved; tracking pauses while Quiet Place is on.</p>
 ${toggle('quietMode','Quiet Place','Switch to the distraction-free reader.')}${toggle('quietNumbers','Verse numbers','Keep references visible, or let the text flow.')}
 <p class="nl-settings-footnote">Use the gear in the reader to return here at any time.</p></section>
 <section class="nl-card nl-settings" data-settings-section="goals"><h2>Your daily rhythm</h2><label>Daily verse goal <input type="number" min="1" max="500" data-pref="goal" value="${p.goal}"></label>
 <p class="nl-settings-footnote">Bible and Scroll count toward one goal. Changes apply tomorrow if today's reading has begun.</p>
 ${toggle('goalCelebration','Daily goal celebration','A short animation when you reach your goal.')}${toggle('streakMotion','Streak animations','Animate your flame and completed days.')}${toggle('animations','Achievement notifications','Celebrate reading milestones as you go.')}</section>
 <section class="nl-card nl-settings" data-settings-section="goals"><h2>Celebration sounds</h2>
 ${toggle('achievementSound','Achievement sound','Play a sound for new milestones.')}
 <label>Achievement volume <output id="nl-achievement-volume">${p.achievementVolume}%</output><input aria-label="Achievement volume" type="range" min="0" max="100" step="5" data-pref="achievementVolume" value="${p.achievementVolume}"></label>
 ${toggle('completionSound','Completion sound','Play a sound when finishing a goal or daily lesson.')}
 <label>Completion volume <output id="nl-completion-volume">${p.completionVolume}%</output><input aria-label="Completion volume" type="range" min="0" max="100" step="5" data-pref="completionVolume" value="${p.completionVolume}"></label>
 <p class="nl-settings-footnote">Quiet Place silences celebrations. Your device's reduced-motion preference is respected.</p></section>
 <section class="nl-card nl-settings" data-settings-section="backup"><h2>Keep your reading history safe</h2>${globalThis.NightlampNative?.previousReader?'<button class="nl-button" data-transfer>Bring history from the previous reader</button>':''}<p class="nl-muted">Save a copy of your progress, notes, highlights and preferences to your device.</p>${btn('Export backup','export','primary')}<p id="nl-backup-date" class="nl-settings-footnote"></p></section>
 <details class="nl-card nl-settings" data-settings-section="backup"><summary>Restore a backup</summary><p class="nl-muted">Choose a Nightlamp backup. You will be asked before existing progress is replaced.</p><label>Backup file<input type="file" id="nl-import" accept="application/json"></label></details>`;
}
