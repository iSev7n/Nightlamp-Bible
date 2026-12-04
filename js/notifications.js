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
    pending.push({ name: String(achievement.name), rarity: Object.hasOwn(rarityStyles, achievement.rarity) ? achievement.rarity : 'Common' });
    if (!playing) playNext();
}

function playNext() {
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
    setTimeout(() => {
        host.classList.remove('achievement-toast');
        host.replaceChildren();
        setTimeout(playNext, 180);
    }, duration);
}
