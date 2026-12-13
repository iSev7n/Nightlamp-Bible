// Shared offline notifications for Reader, Scroll and Journey.
const rarityStyles = {
    Common: ['#c4cbd5', 4200, 8, 1.08],
    Uncommon: ['#68df9b', 4500, 12, 1.12],
    Rare: ['#79baff', 4800, 18, 1.16],
    Epic: ['#c69aff', 5200, 24, 1.20],
    Legendary: ['#ffd078', 5800, 32, 1.25],
    Mythic: ['#ff788d', 6200, 40, 1.30],
    Eternal: ['#72f5e4', 6800, 48, 1.34]
};
let standardTimer;
let pending = [];
let playing = false;
const soundFiles = ['unlock.mp3', 'unlock2.mp3'];
export const achievementSoundFile = rarity => soundFiles[['Legendary','Mythic','Eternal'].includes(rarity) ? 1 : 0];
let soundPrefs = () => ({achievementSound:true, achievementVolume:80, animations:true});
let context, buffers = new Map(), activeSound, activeMedia;
const soundUrl = file => new URL(`../assets/audio/${file}`, import.meta.url);
const warnSound = error => console.warn("Nightlamp achievement audio:", error);
let soundGeneration = 0;
let completionUntil = 0;
let completionActive = false;
let soundSetup = false;
function getBuffer(file) {
    if (!buffers.has(file)) {
        const request = fetch(soundUrl(file))
            .then(response => { if (!response.ok) throw Error('Sound unavailable'); return response.arrayBuffer(); })
            .then(bytes => context.decodeAudioData(bytes));
        buffers.set(file, request);
        request.catch(() => { if (buffers.get(file) === request) buffers.delete(file); });
    }
    return buffers.get(file);
}
export function setupAchievementSounds(getPrefs) {
    soundPrefs = getPrefs;
    if (soundSetup || typeof document === 'undefined') return;
    soundSetup = true;
    // Unlock the Web Audio context only in a trusted user gesture. Never play a test sound.
    const prime = () => {
        try {
            const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
            if (!AudioContext) return;
            context ||= new AudioContext();
            if (context.state !== 'running') context.resume().catch(warnSound);
            for (const file of [...soundFiles, 'daycomplete.mp3']) getBuffer(file).catch(warnSound);
        } catch (error) { warnSound(error); }
    };
    document.addEventListener('pointerup', prime, {capture:true, passive:true});
    document.addEventListener('keydown', prime, {capture:true});
    document.addEventListener('click', prime, {capture:true, passive:true});
    globalThis.addEventListener('pagehide', stopAchievementSound);
}
export function stopAchievementSound(options = {}) {
    if (options.achievementOnly && completionActive) return;
    soundGeneration++;
    if (activeSound) { try { activeSound.stop(); } catch {} activeSound = null; }
    if (activeMedia) { activeMedia.pause(); activeMedia = null; }
}
function soundVolume(generation) {
    const prefs = soundPrefs();
    if(prefs.quietMode)return 0;
    if (generation !== soundGeneration) return 0;
    if (completionActive) return prefs.completionSound === false ? 0 : Math.max(0, Math.min(100, Number(prefs.completionVolume ?? 80) || 0)) / 100;
    if (prefs.achievementSound === false || prefs.animations === false) return 0;
    return Math.max(0, Math.min(100, Number(prefs.achievementVolume ?? 80) || 0)) / 100;
}
async function playMedia(file, generation) {
    const volume = soundVolume(generation);
    if (!volume) return;
    try {
        const media = new Audio(soundUrl(file).href);
        media.volume = volume;
        activeMedia = media;
        media.onended = () => { if (activeMedia === media) activeMedia = null; };
        await media.play();
        if (generation !== soundGeneration) media.pause();
    } catch (error) {
        if (generation === soundGeneration) { activeMedia = null; warnSound(error); }
    }
}
async function playSound(file) {
    const generation = soundGeneration;
    if (!soundVolume(generation)) return;
    // Use Web Audio when primed; otherwise try ordinary media playback.
    // A browser may permit one path but not the other.
    if (context?.state === 'running') {
        try {
            const buffer = await getBuffer(file);
            const volume = soundVolume(generation);
            if (!volume) return;
            if (context.state === 'running') {
                const source = context.createBufferSource(), gain = context.createGain();
                source.buffer = buffer; gain.gain.value = volume;
                source.connect(gain); gain.connect(context.destination);
                source.onended = () => { source.disconnect(); gain.disconnect(); if (activeSound === source) activeSound = null; };
                source.start();
                activeSound = source;
                return;
            }
        } catch (error) { warnSound(error); }
    }
    await playMedia(file, generation);
}

export function playCompletionSound() {
    stopAchievementSound();
    completionActive = true;
    completionUntil = Date.now() + 5000;
    const generation = soundGeneration;
    void playSound('daycomplete.mp3');
    setTimeout(() => {
        if (generation === soundGeneration) stopAchievementSound();
        if (Date.now() >= completionUntil) completionActive = false;
    }, 5000);
}
export function stopCompletionSound() {
    if (completionActive) stopAchievementSound();
}
async function playAchievementSound(rarity) {
    if (Date.now() < completionUntil) return;
    completionActive = false;
    stopAchievementSound();
    await playSound(achievementSoundFile(rarity));
}

export function toast(message = '') {
    const text = String(message || '').trim();
    if (!text) return;
    let host = document.getElementById('toastHost');
    if (!host) {
        host = document.createElement('div');
        host.id = 'toastHost';
        host.setAttribute('role', 'status');
        host.setAttribute('aria-live', 'polite');
        document.body.appendChild(host);
    }
    clearTimeout(standardTimer);
    const item = document.createElement('div');
    item.className = 'nl-standard-toast';
    item.textContent = text;
    host.replaceChildren(item);
    standardTimer = setTimeout(() => item.remove(), 2000);
}

export function achievementToast(achievement) {
    if(soundPrefs().quietMode)return;
    pending.push({ name: String(achievement.name), rarity: Object.hasOwn(rarityStyles, achievement.rarity) ? achievement.rarity : 'Common' });
    if (!playing) playNext();
}

function playNext() {
    if(soundPrefs().quietMode){pending=[];playing=false;return;}
    if (Date.now() < completionUntil) { playing = true; setTimeout(playNext, completionUntil - Date.now() + 20); return; }
    const next = pending.shift();
    if (!next) { playing = false; return; }
    playing = true;
    const host = document.getElementById('nl-notice');
    if (!host) { pending = []; playing = false; return; }
    const [color, duration, glow, pulse] = rarityStyles[next.rarity];
    host.classList.remove('achievement-toast');
    host.replaceChildren();
    host.style.setProperty('--achievement-color', color);
    host.style.setProperty('--achievement-duration', `${duration}ms`);
    host.style.setProperty('--achievement-glow', `${glow}px`);
    host.style.setProperty('--achievement-pulse', pulse);
    host.dataset.rarity = next.rarity.toLowerCase();
    host.innerHTML = `<div class="achievement-toast-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v7a5 5 0 0 1-10 0zM7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4"/></svg></div><div class="achievement-toast-content"><div class="achievement-toast-title"></div><div class="achievement-toast-name"></div></div>`;
    host.querySelector('.achievement-toast-title').textContent = `${next.rarity.toUpperCase()} ACHIEVEMENT UNLOCKED`;
    host.querySelector('.achievement-toast-name').textContent = next.name;
    void host.offsetWidth;
    host.classList.add('achievement-toast');
    void playAchievementSound(next.rarity);
    setTimeout(() => {
        if (!completionActive) stopAchievementSound();
        host.classList.remove('achievement-toast');
        host.replaceChildren();
        setTimeout(playNext, 180);
    }, duration);
}
