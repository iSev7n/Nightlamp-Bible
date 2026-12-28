import { openStudyLibrary } from './study-library.js';
import { streakEvolution, renderStreakCard } from './streak-evolution.js';
import { lifetimeCompletion } from './reading-activity.js';
import { connectNativeWidget } from './native-widget.js';
import {renderReadingSettings,syncReadingTextSizes} from './settings-layout.js';
import { ReaderPace, ReadingSession, readingSeconds, readingTarget, visibleVerse, dailyArtworkIndex } from './reading-session.js';
import { isComingSoon, planTabMatches, comingSoonButton } from './plan-availability.js';
import { attachScrollGesture } from './scroll-gesture.js';
import { refreshSettingsMenu } from './settings-menu.js';
import { audio, audioDefaults } from './audio.js';
import { shuffled, countRead, shareVerse, copyScriptureText, speakVerse, extraIcons, markSpeech } from './refinement.js';
import { icon } from './design-system.js';
import { COLORS, ICON_COLORS, chooseHighlight, paletteFavorites } from "./highlight-colors.js";
import { editWords, wordStudyPatch, renderWordText, highlightColorsFor, WORD_COLORS, bindWordLongPress, wordActions, wordMarks, applyWordPatch, openInlineHighlight, closeInlineHighlight, inlineHighlightOpen, waitInlineSave } from "./word-study.js";
import { toast as notice, achievementToast, setupAchievementSounds, stopAchievementSound, playCompletionSound, stopCompletionSound } from './notifications.js';
import { getChapterOffline, loadSetting, saveSetting, verseStyleKey, saveVerseStyle, listAllStyles, restoreReadingBackup } from './providers.js';
import { getAll, getOne, stores } from './db.js';
const $ = id => document.getElementById(id), key = v => `${v.book}|${v.chapter}|${v.verse}`;
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));
const date = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shift = (s, n) => {
    let [y, m, d] = s.split('-').map(Number);
    return date(new Date(y, m - 1, d + n, 12));
};
const bar = (n, t) => `<div class="nl-bar"><i style="width:${Math.min(100, 100 * n / Math.max(1, t))}%"></i></div>`;
function themedInput(title, { message = '', value = '', options = null, confirmOnly = false } = {}) {
    return new Promise(resolve => {
        const d = $('nl-input-dialog'), f = $('nl-input-form'), field = $('nl-input-field');
        if (d.open) {
            resolve(null);
            return;
        }
        $('nl-input-title').textContent = title;
        $('nl-input-message').textContent = message;
        field.replaceChildren();
        let input = null;
        if (!confirmOnly) {
            input = document.createElement(options ? 'select' : 'textarea');
            input.className = 'input';
            input.setAttribute('aria-label', title);
            if (options) {
                for (const b of options) {
                    let o = document.createElement('option');
                    o.value = o.textContent = b;
                    input.append(o);
                }
            }
            else {
                input.rows = 4;
            }
            input.value = value;
            field.append(input);
        }
        let answer = null;
        f.onsubmit = e => {
            e.preventDefault();
            answer = confirmOnly ? true : input.value;
            d.close();
        };
        $('nl-input-cancel').onclick = $('nl-input-close').onclick = () => d.close();
        d.onclose = () => {
            resolve(answer);
        };
        d.showModal();
        (input || $('nl-input-cancel')).focus();
    });
}
const defaults = {
    quietMode: false,
    quietNumbers: true,
    goalCelebration: true,
    streakMotion: true,
    redLetters:false,
    ...audioDefaults,
    size: 28,
    bibleSize: 18,
    font: 'Georgia',
    theme: 'nightlamp',
    spacing: 1.65,
    weight: 400,
    align: 'center',
    accent: '#d5b477',
    motion: 'fade',
    numbers: true,
    hide: false,
    animations: true,
    achievementSound: true,
    achievementVolume: 80,
    completionSound: true,
    completionVolume: 80,
    goal: 10
};
const blank = () => ({
    prefs: { ...defaults },
    read: {},
    cycle: {},
    days: {},
    earned: {},
    plans: {},
    searches: {},
    translations: {},
    seconds: 0,
    rounds: 0,
    position: 0,
    best: 0,
    special: {}
});
const tier = (i, n) => ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Eternal'][Math.min(6, Math.floor(i * 7 / n))];
// Scroll action icons: SVGs inherit the button's currentColor.
const actionIcons = { ...extraIcons, "daily-share":extraIcons.share,"daily-listen":extraIcons.listen,
    bookmark: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>',
    highlight: '<path d="m9 15 9-9 3 3-9 9H9zM9 15l-5 5h5M3 22h18"/>',
    note: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    geography: '<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',
    context: '<path d="M12 7c-3-3-7-3-10-2v14c3-1 7-1 10 2 3-3 7-3 10-2V5c-3-1-7-1-10 2Zm0 0v14"/>'
};
const actionLabels = { "daily-copy":"Copy verse", "daily-share":"Share verse", "daily-listen":"Read aloud / stop", share: "Share verse", listen: "Read aloud / stop",
    bookmark: 'Save verse',
    highlight: 'Highlight verse',
    note: 'Write note',
    copy: 'Copy verse',
    geography: 'Scripture Geography',
    context: 'Read in context'
};
function scrollActionButton(action) {
    const label = actionLabels[action];
    const toggle = action === 'bookmark' || action === 'highlight';
    return `<button type="button" class="nl-button nl-icon-action scripture-action" data-action="${action}" title="${label}" aria-label="${label}" ${toggle ? 'aria-pressed="false"' : ''}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${actionIcons[action === 'daily-copy' ? 'copy' : action]}</svg></button>`;
}
function updateActionIcons(style, translation, verse) {
    const scripture = document.querySelector('#nl-page #nl-stage .nl-scripture');
    if (scripture) {
        if (verse) {const el=scripture.querySelector('.nl-word-text');renderWordText(el,verse.text,style,translation);markSpeech(el,verse,translation);}
        scripture.classList.toggle('nl-shared-bold', Boolean(style?.bold));
        scripture.classList.toggle('nl-shared-underline', Boolean(style?.underline));
        for (const color of WORD_COLORS) scripture.classList.toggle('nl-whole-'+color, style?.color===color);
    }
    const colors = ICON_COLORS;
    const heart = document.querySelector('#nl-page .nl-actions [data-action="bookmark"]');
    const pen = document.querySelector('#nl-page .nl-actions [data-action="highlight"]');
    const noteButton = document.querySelector('#nl-page [data-action="note"]');
    if (heart) {
        const active = !!style?.bookmarked;
        heart.setAttribute('aria-pressed', String(active));
        heart.setAttribute('aria-label', active ? 'Remove saved verse' : 'Save verse');
        heart.title = active ? 'Remove saved verse' : 'Save verse';
    }
    if (pen) {
        const active = (!!style?.color && style.color !== 'none') || highlightColorsFor(style,translation).length>0;
        pen.setAttribute('aria-pressed', String(active));
        pen.setAttribute('aria-label', active ? 'Remove or change highlight' : 'Highlight verse');
        pen.title = active ? 'Highlighted verse' : 'Highlight verse';
        pen.style.setProperty('--highlight-icon-color', colors[style?.color] || colors[highlightColorsFor(style,translation)[0]] || '#e6b94d');
    }
    if (noteButton) {
        const active = Boolean(style?.note?.trim());
        noteButton.classList.toggle('has-note', active);
        noteButton.setAttribute('aria-pressed', String(active));
        noteButton.setAttribute('aria-label', active ? 'Edit note' : 'Add note');
        noteButton.title = active ? 'Edit saved note' : 'Add note';
    }
}
function metricIcon(name, color) {
    return `<span class="nl-metric-icon" style="--metric-color:${color}">${icon(name)}</span>`;
}
export async function initJourney(ctx) {
    const { db } = ctx;
    const [canon, plans] = await Promise.all(['canon', 'plans'].map(async (f) => {
        let r = await fetch(`./data/${f}.json`);
        if (!r.ok)
            throw Error(f);
        return r.json();
    }));
    const books = Object.keys(canon), refs = books.flatMap(b => Object.entries(canon[b]).flatMap(([c, vs]) => vs.map(v => `${b}|${c}|${v}`))), refSet = new Set(refs), refIndex = new Map(refs.map((r, i) => [r, i]));
    let old = await loadSetting(db, 'journey-v2'), s = { ...blank(), ...old, prefs: { ...defaults, ...old?.prefs } }, page = 'home', mode = 'sequential', queue = refs, pos = Math.min(s.position, refs.length - 1), planId = null, planDay = 0, current = null, token = 0, lastInput = Date.now(), lastSave = 0, study = {}, filter = 'All', book = books[0], testament = 'old', planFilter = 'All', planQuery = '', achievementQuery = '', rarityFilter = 'All', earnedFilter = 'Unlocked', busy = false, journeyView = 'overview', persist = Promise.resolve();
    s.prefs.size = Math.min(32, Math.max(16, Number(s.prefs.size) || 28));
    s.prefs.bibleSize = Math.min(26, Math.max(12, Number(s.prefs.bibleSize) || 18));
    s.scrollModes ??= {}; let customBook = s.customBook || books[0];
    let planTab = 'discover', activityPeriod = 7;
    const root = $('nl-page'), nav = $('nl-nav');
    const indicator = document.createElement('span');
    indicator.id='nl-position-hint';
    indicator.setAttribute('aria-hidden','true');
    root.after(indicator);
    root.classList.add('nl-overlay-scroll');
    const touchLayout=matchMedia('(pointer:coarse), (hover:none)');
    let fadeTimer;
    root.addEventListener('scroll',()=>{
        if(!touchLayout.matches || root.hidden)return;
        const height=root.clientHeight, range=root.scrollHeight-height;
        if(range<=0 || height<48)return;
        const length=Math.min(68,Math.max(28,height*height/root.scrollHeight),height-8);
        const progress=Math.max(0,Math.min(1,root.scrollTop/range));
        const y=root.getBoundingClientRect().top+4+progress*(height-8-length);
        indicator.style.height=length+'px';
        indicator.style.transform='translateY('+y+'px)';
        indicator.classList.add('moving');
        clearTimeout(fadeTimer);
        fadeTimer=setTimeout(()=>indicator.classList.remove('moving'),550);
    },{passive:true});
    let idleTimer, lessonView = null;
    function wakeControls() {
        let el = root.querySelector('.nl-scroll');
        if (!el)
            return;
        el.classList.remove('controls-idle');
        if(mode==='plan'){clearTimeout(idleTimer);return;}
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            if(!el.isConnected || page!=='scroll')return;
            if (el.querySelector('.nl-actions :focus-visible, .nl-scroll-top :focus') || document.querySelector('dialog[open]') || !$('settingsModal').hidden) {
                wakeControls();
                return;
            }
            el.classList.add('controls-idle');
        }, 3500);
    }
    ;
    for (const event of ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin', 'focusout'])
        root.addEventListener(event, wakeControls, { passive: true });
    Object.assign(s.prefs, { spacing: 1.65, weight: 400, accent: '#d5b477' });
    let protectionTimer,dirty=false,protecting=false;
    const scheduleProtection=()=>{
        dirty=true;
        if(!protectionTimer)protectionTimer=setTimeout(()=>protect().catch(()=>notice('Recovery copy failed. Export a backup.')),8000);
    };
    const save = () => {
        let snapshot = structuredClone(s);
        persist = persist.catch(() => {
        }).then(() => saveSetting(db, 'journey-v2', snapshot)).then(scheduleProtection).catch(e => {
            console.error(e);
            notice('Could not save progress. Check browser storage.');
        });
        return persist;
    };
    const today = () => s.days[date()] ??= { refs: {}, seconds: 0, goal: s.prefs.goal, done: false };
    function streak() {
        let d = date();
        if (!s.days[d]?.done)
            d = shift(d, -1);
        let n = 0;
        while (s.days[d]?.done) {
            n++;
            d = shift(d, -1);
        }
        return n;
    }
    function stats() {
        let chapter = {}, bc = {}, completed = 0;
        for (let b of books) {
            bc[b] = 0;
            for (let [c, vs] of Object.entries(canon[b])) {
                let n = vs.filter(v => s.cycle[`${b}|${c}|${v}`]).length;
                chapter[`${b}|${c}`] = n;
                if (n === vs.length) {
                    bc[b]++;
                    completed++;
                }
            }
        }
        let completeBooks = books.filter(b => bc[b] === Object.keys(canon[b]).length);
        return {
            chapter,
            bc,
            completed,
            completeBooks,
            unique: Object.keys(s.read).length,
            active: Object.values(s.days).filter(d => Object.keys(d.refs).length).length,
            plans: plans.filter(p => s.plans[p.id]?.done?.length === p.days.length),
            planDays: Object.values(s.plans).reduce((a, p) => a + p.done.length, 0)
        };
    }
    const A = [];
    const add = (id, name, cat, target, metric, rarity = 'Common', desc = '') => A.push({
        id,
        name,
        cat,
        target,
        metric,
        rarity,
        desc: desc || `${target.toLocaleString()} ${cat.toLowerCase()}`
    });
    const series = (cat, targets, names, fn, unit) => targets.forEach((t, i) => add(`${cat}-${i}`, names[i] || `${cat} ${t}`, cat, t, fn, tier(i, targets.length), `${t.toLocaleString()} ${unit}`));
    series('Streaks', [1, 3, 7, 14, 21, 30, 40, 50, 60, 75, 90, 100, 120, 180, 270, 365, 500, 730, 1000, 1825], ['Let There Be Light', 'On the Third Day', 'Seven Days of Creation', 'Rooted', 'Growing in the Word', 'Daily Bread', 'Through the Wilderness', 'Pentecost', 'Steady Steps', 'Unshaken', 'A Season of Scripture', 'Century of Days', 'Deepening Roots', 'Firm Foundation', 'A Steady Lamp', 'A Year in the Word', 'Ever Burning', 'Two Years of Light', 'Unquenchable', 'A Lifetime of Light'], () => s.best, 'consecutive daily goals');
    series('Scripture', [1, 10, 25, 50, 100, 250, 500, 750, 1000, 1500, 2500, 5000, 7500, 10000, 15000, 20000, 25000, 30000, 31102, 62204], ['The First Seed', 'Lamp Unto My Feet', 'Seeking Truth', 'The Good Soil', 'Planted by the Water', 'Living Water', 'Deep Roots', 'The Growing Lamp', 'Sword of the Spirit', 'Hidden Treasure', 'A Steady Reader', 'Abiding in the Word', 'Fields of Scripture', 'A Rich Harvest', 'Streams of Wisdom', 'The Harvest', 'Journey On', 'Nearing the Finish', 'From Alpha to Omega', 'Returning to the Word'], x => x.unique + (s.rounds >= 2 ? 31102 : 0), 'distinct canonical verses (last milestone requires two completed journeys)');
    series('Chapters', [1, 5, 10, 25, 50, 100, 250, 500, 1000, 1189], ['A New Chapter', 'Understanding', 'The Disciple’s Journey', 'Foundation Builder', 'Pursuing Wisdom', 'Steadfast', 'Well Rooted', 'Immersed', 'Written on the Heart', 'Every Chapter'], x => x.completed, 'completed chapters in a journey');
    books.forEach((b, i) => add(`book-${i}`, ({
        Genesis: 'The Beginning',
        Exodus: 'Out of Egypt',
        Psalms: 'Songs of Praise',
        Proverbs: 'The Wise Builder',
        Revelation: 'The Revelation'
    })[b] || `Book of ${b}`, 'Books', Object.keys(canon[b]).length, x => x.bc[b], Object.keys(canon[b]).length >= 40 ? 'Epic' : Object.keys(canon[b]).length >= 15 ? 'Rare' : 'Uncommon', `Complete ${b}`));
    for (let [label, metric, ts, names] of [['notes', 'notes', [1, 10, 25, 50, 100, 250], ['First Reflection', 'The Scribe', 'Thoughtful Reader', 'The Journal', 'Words of Reflection', 'The Chronicler']], ['highlights', 'highlights', [1, 25, 100, 500], ['Illuminated', 'Marked for Remembrance', 'A Colorful Journey', 'Marked Words']], ['bookmarks', 'bookmarks', [1, 25, 100], ['Remember This', 'Treasured Words', 'The Collector']], ['searches', 'searches', [25, 100], ['Ask, Seek, Knock', 'The Berean']]])
        ts.forEach((t, i) => add(`${label}-${i}`, names[i], 'Study', t, () => metric === 'searches' ? Object.keys(s.searches).length : study[metric] || 0, tier(i, ts.length), `${t} distinct ${label === 'bookmarks' ? 'saved verses' : label}`));
    series('Reading time', [5, 15, 30, 60, 300, 600, 1500, 3000, 6000, 60000], ['A Quiet Moment', 'Time with the Word', 'Be Still', 'An Hour of Light', 'The Quiet Place', 'In His Presence', 'Devoted', 'The Watchman', 'A Hundred Hours', 'A Thousand Hours'], () => Math.floor(s.seconds / 60), 'active reading minutes');
    series('Active days', [1, 10, 25, 50, 100, 250, 365, 500, 1000, 2000], ['The Journey Begins', 'Returning', 'A Growing Habit', 'Persistent', 'The Pilgrim', 'Faithful Pursuit', 'A Year of Moments', 'Enduring', 'A Thousand Days', 'Still Seeking'], x => x.active, 'days with qualifying reading');
    add('plan-start', 'A Plan with Purpose', 'Plans', 1, () => Object.keys(s.plans).length, 'Common', 'Start a plan');
    add('plan-day', 'First Steps', 'Plans', 1, x => x.planDays, 'Common', 'Complete a plan day');
    [1, 3, 5, 10, 20, 30, 40].forEach((n, i) => add(`plans-${n}`, ['A Journey Completed', 'The Seeker', 'The Student', 'Growing Roots', 'The Disciple', 'A Heart for Scripture', 'The Completionist'][i], 'Plans', n, x => x.plans.length, tier(i, 7), `Complete ${n} distinct plans`));
    [7, 30, 90, 365].forEach((n, i) => add(`plan-length-${n}`, `${n} Days of Purpose`, 'Plans', 1, x => x.plans.some(p => p.days.length === n) ? 1 : 0, tier(i, 4), `Finish a ${n}-day plan`));
    add('plan-categories', 'Exploring the Word', 'Plans', 5, x => new Set(x.plans.map(p => p.category)).size, 'Epic', 'Complete plans from five categories');
    add('plan-days-100', 'A Hundred Steps', 'Plans', 100, x => x.planDays, 'Legendary', 'Complete 100 plan days');
    const groups = [['The Law', 0, 5], ['History', 5, 17], ['Wisdom Books', 17, 22], ['Major Prophets', 22, 27], ['Minor Prophets', 27, 39], ['The Prophets', 22, 39], ['Four Witnesses', 39, 43], ['Paul’s Letters', 44, 57], ['General Epistles', 57, 65], ['New Testament Letters', 44, 65], ['Old Testament', 0, 39], ['New Testament', 39, 66], ['All Scripture', 0, 66], ['Gospels and Acts', 39, 44]];
    groups.forEach(([n, a, b], i) => add(`group-${i}`, n, 'Collections', b - a, x => books.slice(a, b).filter(v => x.completeBooks.includes(v)).length, 'Legendary', i === 12 ? 'Complete all 66 books of the Bible' : i === 10 ? 'Complete all 39 Old Testament books' : i === 11 ? 'Complete all 27 New Testament books' : `Complete all ${b - a} books in ${n}`));
    const special = [['New Mercies', () => s.special.early ? 1 : 0, 1, 'Complete goal before 6 AM'], ['Midnight Oil', () => s.special.midnight ? 1 : 0, 1, 'Complete goal between midnight and 3 AM'], ['Different Perspectives', () => Math.max(0, ...Object.values(s.translations).map(v => Object.keys(v).length)), 3, 'Read one verse in three translations'], ['The Translator', () => Object.values(s.translations).some(v => Object.keys(v).length >= 6) ? 1 : 0, 1, 'Read one verse in six translations'], ['Longest Chapter', x => x.chapter['Psalms|119'], canon.Psalms['119'].length, 'Complete Psalm 119'], ['Shortest Chapter', x => x.chapter['Psalms|117'], canon.Psalms['117'].length, 'Complete Psalm 117'], ['Welcome Back', () => s.special.back ? 1 : 0, 1, 'Read after seven inactive days'], ['A Fresh Start', () => s.special.restart ? 1 : 0, 1, 'Reach seven days after a broken streak'], ['A Season of Wisdom', () => s.special.wisdom ? 1 : 0, 1, 'Finish Wisdom for Everyday Life within 31 days'], ['Story of Redemption', x => ['Genesis', 'John', 'Revelation'].filter(b => x.completeBooks.includes(b)).length, 3, 'Complete Genesis, John and Revelation'], ['Second Journey', () => s.rounds, 2, 'Finish two Bible journeys'], ['Five Journeys', () => s.rounds, 5, 'Finish five Bible journeys'], ['First Weekend', () => Object.keys(s.days).some(d => s.days[d].done && new Date(d + 'T12:00:00').getDay() === 6 && s.days[shift(d, 1)]?.done) ? 1 : 0, 1, 'Complete goals on Saturday and Sunday'], ['A Full Week', () => Object.values(s.days).filter(d => d.done).length, 7, 'Complete seven daily goals'], ['A Month of Goals', () => Object.values(s.days).filter(d => d.done).length, 30, 'Complete 30 daily goals'], ['A Year of Goals', () => Object.values(s.days).filter(d => d.done).length, 365, 'Complete 365 daily goals'], ['Short Books', x => ['Obadiah', 'Philemon', '2 John', '3 John', 'Jude'].filter(b => x.completeBooks.includes(b)).length, 5, 'Complete all five single-chapter books'], ['Verse Explorer', () => Object.keys(s.translations).length, 100, 'Read 100 distinct verses in Scroll or Bible'], ['A Long Session', () => Math.max(0, ...Object.values(s.days).map(d => Math.floor(d.seconds / 60))), 60, 'Read for 60 active minutes in one day'], ['Full Circle', () => s.rounds, 1, 'Finish your first Bible journey']];
    special.forEach(([n, f, t, d], i) => add(`special-${i}`, n, 'Special', t, f, 'Epic', d));
    setupAchievementSounds(() => s.prefs);
    if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
        window.testAchievement = (rarity = 'Common') => {
            const example = A.find(a => a.name === rarity) || A.find(a => a.rarity === rarity);
            if (example) achievementToast(example);
            else notice('Unknown achievement rarity');
        };
    }
    function unlock() {
        if (s.prefs.quietMode) return;
        let x = stats(), fresh = [];
        for (let a of A) {
            if (!s.earned[a.id] && a.metric(x) >= a.target) {
                s.earned[a.id] = new Date().toISOString();
                fresh.push(a);
            }
        }
        if (fresh.length && s.prefs.animations && !s.prefs.quietMode)
            fresh.forEach(achievementToast);
    }
    async function refreshStudy() {
        let rows = await listAllStyles(db);
        let unique = (r) => new Set(r.map(v => key(v))).size;
        study = { notes: unique(rows.filter(v => v.note?.trim())), highlights: unique(rows.filter(v => (v.color && v.color !== 'none') || Object.keys(v.wordStudy||{}).some(t=>highlightColorsFor(v,t).length))), bookmarks: new Set(rows.filter(v => v.bookmarked).map(key)).size };
        unlock();
        save();
    }
    const isRead = ref => Boolean(s.read[ref]);
    function refreshReadShading(){for(const row of $('verses').querySelectorAll('.verse'))row.classList.toggle('nl-read-saved',isRead(row.dataset.key));}
    function record(v, dialog = null) {
        if (s.prefs.quietMode) return;
        let r = key(v);
        if (!refSet.has(r))
            return;
        let d = today();
        if (!d.refs[r]) {
            let previous = Object.keys(s.days).filter(k => k !== date() && Object.keys(s.days[k].refs).length).sort().at(-1);
            if (previous && shift(previous, 8) <= date())
                s.special.back = true;
            d.refs[r] = true;
        }
        s.read[r] = true;
        for(const row of $('verses').querySelectorAll('.verse'))if(row.dataset.key===r)row.classList.add('nl-read-saved');
        s.cycle[r] = true;
        (s.translations[r] ??= {})[ctx.translation()] = true;
        if (!d.done && Object.keys(d.refs).length >= d.goal) {
            d.done = true;
            let h = new Date().getHours();
            if (h < 6)
                s.special.early = true;
            if (h < 3)
                s.special.midnight = true;
            let n = streak();
            if (n === 7 && s.best >= 7)
                s.special.restart = true;
            s.best = Math.max(n, s.best);
            if (s.prefs.goalCelebration) {
                // A native modal covers the celebration until it closes.
                const celebrate=()=>celebrateLessonDay(n, true);
                if(dialog?.open) dialog.addEventListener('close',celebrate,{once:true});
                else celebrate();
            }
        }
        if (Object.keys(s.cycle).length === refs.length && !s.cycleComplete) {
            s.rounds++;
            s.cycleComplete = true;
        }
        unlock();
        save();
        updateScrollProgress();
    }
    function highlightOpened(v, dialog) {
        if (page !== 'bible' || s.prefs.quietMode || !dialog.open) return;
        const ref=key(v);
        if (!refSet.has(ref)) return;
        stopReading();
        const day=today();
        if (!day.refs[ref] || !s.cycle[ref] || !s.translations[ref]?.[ctx.translation()]) record(v, dialog);
        traditional.add(ref);
        for (const row of $('verses').querySelectorAll('.verse')) {
            if (row.dataset.key === ref) row.classList.add('nl-read-today');
        }
    }
    function planProgress(p, i) {
        let st = s.plans[p.id], d = p.days[i];
        return { n: st?.done?.includes(i)?d.length:d.filter(r => st?.read?.[`${i}|${r}`]).length, total: d.length };
    }
    function nextDay(p) {
        return p.days.findIndex((_, i) => !s.plans[p.id]?.done?.includes(i));
    }
    function dayAllowed(p,i){const done=s.plans[p.id]?.done||[];return !isComingSoon(p)&&Number.isInteger(i)&&i>=0&&i<p.days.length&&(done.includes(i)||p.days.slice(0,i).every((_,j)=>done.includes(j)));}
    function lessonEntry(){const st=s.plans[planId];return (st.devotions??={})[planDay]??={answers:['','',''],step:0,question:0};}
    function planSummary(p) {
        let st = s.plans[p.id], i = nextDay(p);
        if (i < 0)
            return '<p>Plan completed!</p>';
        let { n, total } = planProgress(p, i);
        return `<div class="nl-plan-status"><b>Day ${i + 1} of ${p.days.length}</b><span>${n} / ${total} verses read</span>${bar(n, total)}<small>${st.done.length} / ${p.days.length} days completed${n === total ? ' · Reflection ready' : ''}</small></div>`;
    }
    function updatePlanProgress() {
        if (mode !== 'plan' || page !== 'scroll')
            return;
        let p = plans.find(x => x.id === planId);
        if (!p)
            return;
        let { n, total } = planProgress(p, planDay), el = $('nl-plan-progress');
        if (el)
            el.innerHTML = `<div class="nl-line"><small>Day ${planDay + 1} · ${n} of ${total} verses read</small><small>${Math.round(n / total * 100)}%</small></div>${bar(n, total)}`;
        let b = root.querySelector('[data-action=finish-day]');
        if (b) {
            b.hidden = pos !== queue.length-1 || n !== total;
            b.textContent = p.lessons[planDay].understanding ? 'Continue to understanding →' : 'Continue to reflection →';
        }
        const missing=root.querySelector('#nl-unread-hint');
        if(missing)missing.hidden=pos!==queue.length-1||n===total;

    }
    function markPlanRead() {
        if (mode !== 'plan' || !current)
            return;
        let st = s.plans[planId];
        if (!st || st.done.includes(planDay))
            return;
        st.read ??= {};
        let r = queue[pos];
        if (!st.read[`${planDay}|${r}`]) {
            st.read[`${planDay}|${r}`] = true;
            current.counted = true;
            record({ ...current.v, book: r.split('|')[0], chapter: +r.split('|')[1], verse: +r.split('|')[2] });
            save();
        }
        let el = $('nl-read-state');
        if (el)
            el.textContent = '✓ Read';
        updatePlanProgress();
    }
    function updateScrollProgress() {
        let el = $('nl-scroll-progress');
        if (el) {
            let d = today();
            el.textContent = `${Object.keys(d.refs).length}/${d.goal} today · ${streak()} day streak`;
        }
    }
    const btn = (label, action, cls = '') => {
        let back = label.startsWith('←') || label === 'Back to plan';
        return `<button class="nl-button ${cls} ${back ? 'nl-back-icon nl-ui-icon' : ''}" data-action="${action}" ${back ? `aria-label="${esc(label.replace('← ', 'Back to ').replace('Back to Back', 'Back'))}" title="${esc(label)}"` : ''}>${back ? icon('back') : label}</button>`;
    };
    const head = (label, title, sub) => `<div class="nl-eyebrow">${label}</div><h1>${title}</h1><p class="nl-muted">${sub}</p>`;
    let disposeScrollGesture = null;
    function show(p, refresh = true) {
        closeInlineHighlight();
        if(s.prefs.quietMode) p='bible';
        if(page==='bible' && p!=='bible')ctx.beforeLeaveBible?.();
        disposeScrollGesture?.(); disposeScrollGesture = null;
        if(page!==p)audio.stop();
        page = p;
        lessonView = p==='scroll'&&mode==='plan'?'read':null;
        token++;
        current = null;
        document.body.classList.toggle('nl-bible', p === 'bible');
        document.body.classList.toggle('nl-scroll-page', p === 'scroll');
        clearTimeout(idleTimer);
        root.hidden = p === 'bible';
        if (p === 'journey')
            journeyView = 'overview';
        nav.querySelectorAll('button').forEach(b => {
            b.classList.toggle('active', b.dataset.page === p);
            b.setAttribute('aria-current', b.dataset.page === p ? 'page' : 'false');
        });
        if (p === 'bible') {
            if (refresh) ctx.refresh?.().catch(console.error);
            return;
        }
        root.scrollTop = 0;
        render();
    }
    function render() {
        if (page === 'home')
            home();
        else if (page === 'scroll')
            scroll();
        else if (page === 'plans')
            renderPlans();
        else if (page === 'journey')
            journey();
    }
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { if (page === 'home') home(); });
    function home() {
        const count = streak();
        let x = stats(), d = today(), n = Object.keys(d.refs).length, next = A.find(a => a.cat === 'Streaks' && !s.earned[a.id]), active = plans.find(p => !isComingSoon(p) && s.plans[p.id] && s.plans[p.id].done.length < p.days.length);
        root.innerHTML = `<div class="nl-wrap">${head('', 'Welcome back.', 'A new day. A new opportunity in the Word.')}${renderStreakCard({count, best:s.best, todayRead:n, goal:d.goal, done:d.done,
            motion:s.prefs.streakMotion !== false
        })}<section class="nl-hero" style="--journey-image:url('${esc(new URL(`./assets/journey/day-${String(dailyArtworkIndex()).padStart(2,'0')}.webp`,document.baseURI).href)}')"><div class="nl-eyebrow">CONTINUE YOUR JOURNEY</div><h2>Salvation Scroll</h2><p>Continue from ${esc(refs[s.position]?.replace(/\|(\d+)\|(\d+)/, ' $1:$2') || 'Genesis 1:1')} · ${esc(ctx.translation())}</p>${btn('Continue reading →', 'continue', 'primary')}</section><section class="nl-card nl-home-library"><h2>My Bible</h2><div class="nl-home-shortcuts">${[['notes','Notes','notes'],['bookmarks','Saved','heart'],['highlights','Highlights','highlight'],['study','Study','book']].map(([target,label,symbol])=>`<button type="button" class="nl-home-shortcut" data-action="bible-tab:${target}">${symbol==='heart'?'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>':symbol==='highlight'?'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 15 9-9 3 3-9 9H9zM9 15l-5 5h5M3 22h18"/></svg>':icon(symbol)}<span>${label}</span></button>`).join('')}</div></section><div class="nl-grid two"><section class="nl-card"><small>BIBLE JOURNEY</small><h2>${(100 * Object.keys(s.cycle).length / refs.length).toFixed(1)}%</h2>${bar(Object.keys(s.cycle).length, refs.length)}${btn('Explore journey', 'journey')}</section><section class="nl-card"><small>ACHIEVEMENTS</small><h2>${Object.keys(s.earned).length} / ${A.length}</h2>${bar(Object.keys(s.earned).length, A.length)}${btn('View collection', 'achievements')}</section></div>${dailyCard()}${active ? `<section class="nl-card nl-plan-cover" style="--plan-image:url(./${esc(active.artwork)})"><small>ACTIVE PLAN</small><h2>${esc(active.title)}</h2>${planSummary(active)}${btn('Continue plan', 'resume:' + active.id, 'primary')}</section>` : `<section class="nl-card"><h2>Find Scripture for your season.</h2>${btn('Explore reading plans', 'plans')}</section>`}${next ? `<section class="nl-card"><small>NEXT STREAK MILESTONE</small><h3>${next.name}</h3>${bar(s.best, next.target)}<p>${s.best} / ${next.target} days</p></section>` : ''}<p class="nl-muted">Your progress celebrates reading habits, not your standing with God.</p></div>`;
    }
    const dailyRefs = ['Psalms|119|105', 'John|14|27', 'Philippians|4|13', 'Psalms|46|10', 'Matthew|11|28', 'Isaiah|41|10', 'Romans|8|1', 'Proverbs|3|5', 'Psalms|118|24', 'Romans|8|28', 'John|3|16', 'Psalms|23|1', 'James|1|5', 'Hebrews|11|1'];
    function dailyRef() {
        let n = Math.floor(Date.parse(date() + 'T00:00:00Z') / 86400000);
        return dailyRefs[(n % dailyRefs.length + dailyRefs.length) % dailyRefs.length];
    }
    function dailyCard() {
        let r = dailyRef(), [b, c, v] = r.split('|');
        queueMicrotask(async () => {
            try {
                let row = await fetchVerse(r), el = $('nl-daily-text');
                if (el && el.dataset.ref === r)
                    {el.textContent = row?.text || 'Open Scripture to read today’s verse.'; if(row)markSpeech(el,row,ctx.translation());}
            }
            catch {
            }
        });
        return `<section class="nl-card nl-daily"><div class="nl-eyebrow">VERSE OF THE DAY</div><p id="nl-daily-text" data-ref="${r}">Loading Scripture…</p><small>${esc(b)} ${c}:${v} · ${esc(ctx.translation())}</small><div class="nl-line nl-daily-actions">${btn('Read in context', 'daily-context')}${scrollActionButton('daily-copy')}${scrollActionButton('daily-share')}${scrollActionButton('daily-listen')}</div></section>`;
    }
    async function fetchVerse(r, translation=ctx.translation()) {
        let [b, c, v] = r.split('|');
        let rows = await getChapterOffline(db, translation, b, +c);
        return rows.find(x => x.verse === +v) || null;
    }
    const modeKey = () => mode === 'custom' ? 'custom:'+customBook : mode;
    function modeState(k=modeKey()){return s.scrollModes[k] ??= {read:{},ref:null};}
    function remember(){if(document.getElementById("nl-tour"))return;if(mode==='plan'){const e=lessonEntry();e.location='read';e.verse=pos;save();return;}const st=modeState();st.ref=queue[pos]||null;s.lastScrollMode=mode;if(mode==='sequential')s.position=pos;save();}
    async function resumeMode(m, choose=false){
      if(m==='custom' && choose){const b=await themedInput('Choose a Bible book',{options:books,value:customBook});if(!books.includes(b)){if(page==='scroll')scroll();return;}customBook=b;s.customBook=b;}
      let q=refs;
      if(!['sequential','discover','jesus','saved','custom'].includes(m))m='sequential';
      if(m==='discover'){const st=modeState('discover');if(!Array.isArray(st.queue)||st.queue.length!==refs.length)st.queue=shuffled(refs,s.read);q=st.queue;}
      if(m==='jesus')q=[...new Set((plans.find(p=>p.id==='p2')?.days || []).flat())];
      if(m==='custom')q=refs.filter(r=>r.startsWith(customBook+'|'));
      if(m==='saved')q=[...new Set((await listAllStyles(db)).filter(v=>v.bookmarked).map(key))];
      const st=modeState(m==='custom'?'custom:'+customBook:m);setQueue(m,q,Math.max(0,st.ref?q.indexOf(st.ref):m==='sequential'?s.position:0));
    }
    function setQueue(m, q, p = 0) {
        if (m === 'plan' && isComingSoon(planId)) { notice('Coming Soon'); return; }
        audio.stop();
        mode = m;
        queue = q;
        pos = Math.min(p, Math.max(0, q.length - 1));
        remember();
        show('scroll');
    }
    let pendingScrollAudio = null, scrollHandoff = null;
    async function scrollRows(v){
        if(!s.prefs.audioChapter)return [v];
        const chapter=await getChapterOffline(db,ctx.translation(),v.book,v.chapter);
        return [v,...chapter.filter(x=>x.verse>v.verse)];
    }
    function followScroll(row){
        if(page!=='scroll'||!s.prefs.follow||queue[pos]===key(row))return;
        const i=queue.indexOf(key(row));
        // Keep a curated selection intact when its chapter includes other verses.
        if(i<0)return;
        pos=i;
        scroll(true).catch(console.warn);
    }
    async function scroll(fromAudio=false) {
        closeInlineHighlight();
        disposeScrollGesture?.(); disposeScrollGesture = null;
        const session = audio.session;
        if (session?.scroll && fromAudio!==true) {
            if (pendingScrollAudio?.session !== session) {
                pendingScrollAudio = {session, autoplay:session.status === 'playing'};
                if (session.status === 'playing') audio.toggle();
            }
        } else pendingScrollAudio = null;
        remember();
        let t = ++token;
        current = null;
        let r = queue[pos];
        let p = s.prefs;
        root.innerHTML = `<div class="nl-scroll ${esc(p.theme)} ${p.hide && mode!=='plan' ? 'minimal' : ''} ${mode==='plan'?'nl-plan-reading':''}" style="--verse-size:${p.size}px;--verse-font:${esc(p.font)};--verse-line:${p.spacing};--verse-weight:${p.weight};--verse-align:${p.align};--gold:var(--nl-gold)"><div class="nl-scroll-top"><div class="nl-line"><label>Mode <select id="nl-mode"><option value="sequential">Continue reading</option><option value="discover">Discover Scripture</option><option value="jesus">Jesus and His Teachings</option><option value="saved">Saved Scripture</option><option value="custom">Custom book</option>${mode === 'plan' ? '<option value="plan">Daily plan</option>' : ''}</select></label><small id="nl-scroll-progress"></small></div>${mode === 'plan' ? '<div id="nl-plan-progress"></div>' : ''}</div><div id="nl-stage" class="nl-stage" tabindex="0" aria-label="Scripture; swipe or use arrow keys"><div class="nl-verse"><small>LOADING</small></div></div><div class="nl-scroll-bottom"><div class="nl-actions">${scrollActionButton('bookmark')}${scrollActionButton('highlight')}${scrollActionButton('note')}${scrollActionButton('copy')}${scrollActionButton('context')}${scrollActionButton('geography')}${scrollActionButton('share')}${scrollActionButton('listen')}</div><small id="nl-position">${mode==='plan'?`${pos+1} / ${queue.length}`:`${countRead(queue,mode==='sequential'?s.read:modeState().read)} / ${queue.length} read`}</small>${!s.swipeSeen ? `<div class="nl-swipe-hint" role="status"><span>↑</span> Swipe up for the next verse · down to go back ${btn('Got it', 'dismiss-swipe')}</div>` : ''}${mode === 'plan' ? `<div class="nl-plan-controls">${btn('← Back', 'lesson-back')}<button class="nl-button primary" data-action="finish-day" hidden>Continue to understanding →</button><small id="nl-unread-hint" hidden>Some verses are unread. Swipe back to review them.</small></div>` : ''}</div></div>`;
        $('nl-mode').value = mode;
        if(mode==='custom'){const opt=document.createElement('option');opt.value='custom';opt.textContent='Custom book';$('nl-mode').querySelector('option[value=custom]').value='choose-custom';$('nl-mode').querySelector('option[value=choose-custom]').textContent='Choose another book…';$('nl-mode').append(opt);$('nl-mode').value='custom';$('nl-mode').querySelector('option[value=custom]').textContent='Custom book · '+customBook;}
        wakeControls();
        updateScrollProgress();
        updatePlanProgress();
        let stage = $('nl-stage');
        let y = 0, startTop = 0;
        const edge = (direction, top = stage.scrollTop) => direction > 0 ? top + stage.clientHeight >= stage.scrollHeight - 3 : top <= 3;
        stage.addEventListener('touchstart', e => {
            y = e.touches[0].clientY;
            startTop = stage.scrollTop;
        }, { passive: true });
        stage.addEventListener('touchend', e => {
            let dy = y - e.changedTouches[0].clientY;
            if (!inlineHighlightOpen() && !stage.classList.contains('nl-drag-ready') && Math.abs(dy) > 55 && edge(dy > 0 ? 1 : -1, startTop))
                move(dy > 0 ? 1 : -1);
        }, { passive: true });
        stage.addEventListener('wheel', e => {
            if(inlineHighlightOpen())return;
            if (stage.classList.contains('nl-drag-active')) { e.preventDefault(); return; }
            if (!edge(e.deltaY > 0 ? 1 : -1))
                return;
            e.preventDefault();
            if (Date.now() - lastWheel > 400 && Math.abs(e.deltaY) > 8) {
                lastWheel = Date.now();
                move(e.deltaY > 0 ? 1 : -1);
            }
        }, { passive: false });
        if (!r) {
            stage.innerHTML = '<p>No verses in this selection.</p>';
            return;
        }
        const handoff=scrollHandoff;scrollHandoff=null;
        const cached=handoff?.ref===r&&handoff.translation===ctx.translation()?handoff:null;
        let v = cached?.row || await fetchVerse(r);
        if (t !== token || page !== 'scroll')
            return;
        if (!v) {
            if (audio.session?.scroll) audio.stop();
            pendingScrollAudio = null;
            stage.innerHTML = '<p>This verse is absent in the selected translation. Swipe to another verse or switch translation in Settings.</p>';
            return;
        }
        let st = cached ? cached.style : await getOne(db, stores().VERSE_STYLES, verseStyleKey(ctx.translation(), v.book, v.chapter, v.verse));
        if (t !== token)
            return;
        stage.innerHTML = `<div class="nl-verse ${p.motion === 'fade' && !cached ? 'fade' : ''}"><small>${esc(v.book)} ${v.chapter}:${v.verse} · ${esc(ctx.translation())}</small><div class="nl-scripture"><sup ${p.numbers ? '' : 'hidden'}>${v.verse}</sup> <span class="nl-word-text">${esc(v.text)}</span></div><small id="nl-read-state">Reading…</small></div>`;
        updateActionIcons(st,ctx.translation(),v);
        const translation=ctx.translation(), previews=new Map(), preloaded=new Map();
        const allowed=()=>t===token&&page==='scroll'&&!inlineHighlightOpen()&&!busy&&$('settingsModal').hidden&&!document.querySelector('dialog[open]');
        disposeScrollGesture=attachScrollGesture(stage,{previews,canMove:dir=>pos+dir>=0&&pos+dir<queue.length,commit:dir=>{scrollHandoff=preloaded.get(dir)||null;move(dir);},boundary:dir=>{if(mode==='plan'&&dir===1)move(dir);},allowed});
        // Previews are inert, use the same typography and never enter current/read state.
        for(const dir of [-1,1]){
            const adjacent=queue[pos+dir];if(!adjacent)continue;
            const preview=document.createElement('div');preview.className='nl-drag-preview';preview.inert=true;preview.setAttribute('aria-hidden','true');
            preview.innerHTML='<div class="nl-verse"><small>Loading Scripture…</small></div>';stage.append(preview);previews.set(dir,preview);
            fetchVerse(adjacent,translation).then(async row=>{
                if(!row){if(t===token)preview.textContent='Verse unavailable in this translation.';return;}
                const style=await getOne(db,stores().VERSE_STYLES,verseStyleKey(translation,row.book,row.chapter,row.verse));
                if(t!==token||!preview.isConnected)return;
                preloaded.set(dir,{ref:adjacent,translation,row,style});
                preview.innerHTML=`<div class="nl-verse"><small>${esc(row.book)} ${row.chapter}:${row.verse} · ${esc(translation)}</small><div class="nl-scripture"><sup ${p.numbers?'':'hidden'}>${row.verse}</sup> <span class="nl-word-text"></span></div><small>${(mode==='plan'?s.plans[planId]?.read?.[`${planDay}|${adjacent}`]:mode==='sequential'?s.read[adjacent]:modeState().read[adjacent])?'✓ Read':'Reading…'}</small></div>`;
                const text=preview.querySelector('.nl-word-text'),scripture=preview.querySelector('.nl-scripture');renderWordText(text,row.text,style,translation);markSpeech(text,row,translation);scripture.classList.toggle('nl-shared-bold',!!style?.bold);scripture.classList.toggle('nl-shared-underline',!!style?.underline);for(const color of WORD_COLORS)scripture.classList.toggle('nl-whole-'+color,style?.color===color);
            }).catch(console.warn);
        }
        current = { v, day: date(), credited: false, elapsed: 0, required: readingSeconds(v.text), counted: mode === 'plan' ? !!(s.plans[planId]?.done?.includes(planDay)||s.plans[planId]?.read?.[`${planDay}|${r}`]) : !!(mode==='sequential'?s.read[r]:modeState().read[r]) };
        if (current.counted)
            $('nl-read-state').textContent = '✓ Read';
        updatePlanProgress();
        if (pendingScrollAudio?.session === audio.session && audio.session?.scroll) {
            const rows=await scrollRows(v);
            if(t!==token||session!==audio.session||!pendingScrollAudio)return;
            const {autoplay} = pendingScrollAudio;
            pendingScrollAudio = null;
            audio.retarget(v,autoplay,rows);
        }
    }
    let lastWheel = 0;
    function move(n) {
        if(inlineHighlightOpen())return;
        if (page !== 'scroll' || busy || $('nl-stage')?.classList.contains('nl-drag-active') || !$('settingsModal').hidden || document.querySelector('dialog[open]'))
            return;
        let i = pos + n;
        if (i < 0 || i >= queue.length) {
            if (mode === 'plan') {if(i<0)action('lesson-back').catch(console.error);else action('finish-day').catch(console.error);return;}
            notice(i < 0 ? 'Beginning of selection' : 'End of selection');
            return;
        }
        pos = i;
        if (!s.swipeSeen) {
            s.swipeSeen = true;
            save();
        }
        scroll();
    }
    function renderPlans() {
        let cats = ['All', ...new Set(plans.map(p => p.category))];
        let p = plans.find(x => x.id === planId);
        if (p && isComingSoon(p)) { planId = null; return renderPlans(); }
        if (p) {
            let st = s.plans[p.id], done = st?.done || [];
            root.innerHTML = `<div class="nl-wrap">${btn('← All plans', 'all-plans')}<img class="nl-detail-art" src="./${esc(p.artwork)}" alt="">${head(esc(p.category), esc(p.title), `${p.days.length} days · ${p.days.reduce((a, d) => a + d.length, 0).toLocaleString()} verses`)}${p.description ? `<p class="nl-lesson-text">${esc(p.description)}</p>` : ''}${p.category === 'Emotional wellbeing' ? '<p class="nl-muted">Scripture for encouragement, not a substitute for mental health care.</p>' : ''}<section class="nl-card">${bar(done.length, p.days.length)}<p>${done.length} of ${p.days.length} days completed</p>${st ? '' : btn('Start plan', 'start-plan', 'primary')}</section><div class="nl-daylist">${p.days.map((d, i) => `<section class="nl-card nl-line"><div><b>${done.includes(i) ? '✓ ' : ''}Day ${i + 1}</b>${p.lessons[i].title !== `Day ${i+1}` ? `<p>${esc(p.lessons[i].title)}</p>` : ''}<p class="nl-muted">${esc(d[0].replaceAll('|', ' '))} · ${d.length} verses</p>${st ? `<small>${planProgress(p, i).n} of ${d.length} verses read</small>${bar(planProgress(p, i).n, d.length)}` : ''}</div>${dayAllowed(p,i)?btn(done.includes(i) ? 'Review' : planProgress(p, i).n === d.length ? 'Continue' : planProgress(p, i).n ? 'Continue' : 'Read', 'day:' + i):'<button class="nl-button" disabled>🔒 Locked</button>'}</section>`).join('')}</div></div>`;
            return;
        }
        root.innerHTML = `<div class="nl-wrap">${head('GUIDED SCRIPTURE', 'Find a plan', 'Find Scripture for your season of life.')}<div class="nl-ach-tabs nl-plan-tabs">${['active', 'discover', 'completed'].map(t => btn(t[0].toUpperCase() + t.slice(1), 'plan-tab:' + t, planTab === t ? 'primary' : '')).join('')}</div><div class="nl-filters"><select id="nl-plan-filter" aria-label="Plan category">${cats.map(c => `<option ${c === planFilter ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div><div class="nl-grid two nl-plan-grid ${planTab === 'active' ? 'active-plans' : ''}">${plans.filter(p => planTabMatches(p, s.plans[p.id], planTab) && (planFilter === 'All' || p.category === planFilter) && p.title.toLowerCase().includes(planQuery.toLowerCase())).map((p, i) => `<section class="nl-card nl-plan nl-plan-cover" style="--plan-image:url(./${esc(p.artwork)})"><small>${esc(p.category)} · ${p.days.length} days</small><h3>${esc(p.title)}</h3>${!isComingSoon(p) && s.plans[p.id] ? planSummary(p) : ''}${isComingSoon(p) ? comingSoonButton() : planTab === 'active' ? `<div class="nl-plan-card-actions">${btn('Continue plan', 'resume:' + p.id, 'primary')}${btn('Details', 'plan:' + p.id)}</div>` : btn('Explore plan', 'plan:' + p.id)}</section>`).join('') || '<p class="nl-muted">No matching plans in this section.</p>'}</div></div>`;
    }
    function activityCards(x) {
        const lifetime = lifetimeCompletion(canon, s.read);
        let days = Array.from({ length: activityPeriod }, (_, i) => shift(date(), i - activityPeriod + 1)), counts = days.map(d => Object.keys(s.days[d]?.refs || {}).length), max = Math.max(1, ...counts), total = counts.reduce((a, b) => a + b, 0);
        const tiles = [
            ['flame', streakEvolution(streak()).accent, 'Current streak', streak() + ' days'],
            ['trophy', '#ffcf78', 'Longest streak', s.best + ' days'],
            ['clock', '#98ccff', 'Time in Scripture', Math.floor(s.seconds / 3600) + 'h ' + Math.floor(s.seconds / 60) % 60 + 'm'],
            ['calendarCheck', '#8cdec5', 'Active days', x.active],
            ['bookmark', '#d8adff', 'Unique verses', x.unique.toLocaleString()],
            ['dictionary', '#a2b6ff', 'Books completed', lifetime.booksCompleted],
            ['clipboardCheck', '#9fe3a6', 'Plans completed', x.plans.length],
            ['book', '#ffc0ce', 'Chapters read', lifetime.chaptersRead.toLocaleString()]
        ];
        let calDays = Array.from({ length: 91 }, (_, i) => shift(date(), i - 90));
        return `<h2>Reading activity</h2><div class="nl-grid two nl-metrics">${tiles.map(([name, color, label, value]) => `<section class="nl-card">${metricIcon(name, color)}<strong>${value}</strong><small>${label}</small></section>`).join('')}</div><section class="nl-card"><div class="nl-line"><b>Verses read</b><div class="nl-ach-tabs">${btn('Week', 'activity:7', activityPeriod === 7 ? 'primary' : '')}${btn('Month', 'activity:30', activityPeriod === 30 ? 'primary' : '')}</div></div><h2>${total.toLocaleString()} <small>verses</small></h2><div class="nl-chart-frame"><div class="nl-chart" data-days="${activityPeriod}" data-digits="${String(max).length}" role="img" aria-label="${days.map((d, i) => d + ': ' + counts[i]).join('; ')}">${counts.map((n, i) => `<div class="nl-chart-col"><span class="nl-chart-bar ${i === counts.length - 1 ? 'today' : ''}" style="height:${(n ? Math.max(1, n / max * 100) : 0)}%" title="${days[i]}: ${n} verses"><span class="nl-chart-count">${n}</span></span><small>${activityPeriod === 7 ? new Date(days[i] + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' }) : days[i].slice(-2)}</small></div>`).join('')}</div></div><small>Daily distinct verses · ${activityPeriod} days</small></section><section class="nl-card"><h3>Scripture calendar</h3><p class="nl-muted">Last 13 weeks · gold marks a completed goal</p><div class="nl-calendar">${calDays.map(d => {
            let n = Object.keys(s.days[d]?.refs || {}).length;
            const done=!!s.days[d]?.done;
            const label=`${d}: ${n} verses${done?' · Goal met':''}`;
            return `<button class="heat${n ? Math.min(4, Math.ceil(n / 5)) : 0} ${done ? 'goal-done' : ''}" data-action="calendar:${d}" aria-label="${label}" title="${label}">${done?'✓':''}</button>`;
        }).join('')}</div><div class="nl-line"><small>Less ▪ More</small><small>Gold · goal met</small></div></section>`;
    }
    function journey() {
        let x = stats(), aCount = Object.keys(s.earned).length;
        let b = book, total = Object.keys(canon[b]).length;
        let back = btn('← Journey', 'journey-overview');
        let content = '';
        if (journeyView === 'overview')
            content = `${head('YOUR JOURNEY', 'Every step matters.', 'Choose a collection to explore.')}<div class="nl-grid journey-menu"><button class="nl-card nl-tile" data-action="journey-books"><small>BIBLE COMPLETION</small><h2>${(Object.keys(s.cycle).length / refs.length * 100).toFixed(1)}%</h2>${bar(Object.keys(s.cycle).length, refs.length)}<p>${x.completeBooks.length}/66 books · ${x.completed}/1,189 chapters</p><span>Explore books →</span></button><button class="nl-card nl-tile" data-action="achievements"><small>ACHIEVEMENTS</small><h2>${aCount} / ${A.length}</h2>${bar(aCount, A.length)}<p>Collect milestones at your own pace.</p><span>View collection →</span></button></div>${activityCards(x)}`;
        else if (journeyView === 'books')
            content = `${back}${head('BIBLE JOURNEY', 'Bible completion', 'Select a book to explore its chapters.')}<section class="nl-card"><h2>Bible completion · ${(Object.keys(s.cycle).length / refs.length * 100).toFixed(1)}%</h2>${bar(Object.keys(s.cycle).length, refs.length)}<p>${s.rounds} completed Bible journeys</p>${s.cycleComplete ? btn('Begin another journey', 'new-cycle') : ''}<div class="nl-filters">${btn('Old Testament', 'ot', testament === 'old' ? 'primary' : '')}${btn('New Testament', 'nt', testament === 'new' ? 'primary' : '')}</div><div class="nl-books">${(testament === 'old' ? books.slice(0, 39) : books.slice(39)).map(v => `<button data-action="book:${books.indexOf(v)}" class="${v === b ? 'selected' : ''}">${esc(v)}${bar(x.bc[v], Object.keys(canon[v]).length)}<small>${x.bc[v]}/${Object.keys(canon[v]).length}</small></button>`).join('')}</div></section>`;
        else if (journeyView === 'chapters')
            content = `${btn('← All books', 'journey-books')}<section class="nl-card"><h2>${esc(b)}</h2><p>${x.bc[b]} of ${total} chapters completed</p><div class="nl-chapters">${Object.entries(canon[b]).map(([c, vs]) => `<button class="${x.chapter[b + '|' + c] === vs.length ? 'done' : x.chapter[b + '|' + c] ? 'partial' : ''}" title="${x.chapter[b + '|' + c]}/${vs.length} verses" data-action="chapter:${c}">${c}</button>`).join('')}</div><small>Gold = partial · Green = complete · Select a chapter to read.</small></section>`;
        else if (journeyView === 'achievements')
            content = `${back}${head('YOUR COLLECTION', 'Achievements', 'Explore milestones and their requirements.')}<section class="nl-card" id="nl-achievements"><h2>Achievements · ${aCount}/${A.length}</h2>${bar(aCount, A.length)}<div class="nl-ach-tabs">${btn(`Earned (${aCount})`, 'earned-tab:Unlocked', earnedFilter === 'Unlocked' ? 'primary' : '')}${btn(`Locked (${A.length - aCount})`, 'earned-tab:Locked', earnedFilter === 'Locked' ? 'primary' : '')}</div><div class="nl-filters nl-ach-tools"><details class="nl-ach-filterbox" ${filter !== 'All' || rarityFilter !== 'All' ? 'open' : ''}><summary>Filters${filter !== 'All' || rarityFilter !== 'All' ? ' •' : ''}</summary><label>Category <select id="nl-ach-filter" aria-label="Achievement category">${['All', ...new Set(A.map(a => a.cat))].map(c => `<option ${filter === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label>Rarity <select id="nl-rarity" aria-label="Rarity">${['All', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Eternal'].map(c => `<option ${rarityFilter === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label></details><input id="nl-ach-query" aria-label="Search achievements" placeholder="Search" value="${esc(achievementQuery)}"></div><div class="nl-grid medals">${A.filter(a => (filter === 'All' || a.cat === filter) && (rarityFilter === 'All' || a.rarity === rarityFilter) && (earnedFilter === 'All' || (earnedFilter === 'Unlocked') === !!s.earned[a.id]) && a.name.toLowerCase().includes(achievementQuery.toLowerCase())).map((a, i) => {
                let earned = s.earned[a.id], v = Math.min(a.target, a.metric(x));
                return `<article class="nl-medal ${a.rarity.toLowerCase()} ${earned ? 'earned' : 'locked'}"><div class="nl-emblem"><svg viewBox="0 0 80 88" aria-hidden="true"><path d="M40 3 71 20 67 58 Q60 73 40 85 20 73 13 58 9 20Z"/><path d="M40 11 63 25 60 55 Q55 66 40 77 25 66 20 55 17 25Z"/><text x="40" y="52" text-anchor="middle">${earned ? ({
                    Streaks: '✦',
                    Scripture: '✝',
                    Chapters: '▤',
                    Books: '▣',
                    Study: '✎',
                    Plans: '◇',
                    Collections: '♜'
                }[a.cat] || '★') : '◇'}</text></svg></div><small>${a.rarity}</small><b>${esc(a.name)}</b><p>${esc(a.desc)}</p>${bar(earned ? a.target : v, a.target)}<small>${earned ? 'Unlocked ' + earned.slice(0, 10) : `${v.toLocaleString()} / ${a.target.toLocaleString()}`}</small></article>`;
            }).join('') || '<p class="nl-muted">No achievements in this collection yet.</p>'}</div></section>`;
        root.innerHTML = `<div class="nl-wrap">${content}</div>`;
    }
    function applyAppearance() {
        let p = s.prefs, el = document.documentElement;
        document.body.classList.toggle('nl-quiet', !!p.quietMode);
        document.body.classList.toggle('nl-streak-motion-off', p.streakMotion === false);
        if (p.quietMode) $('panelReader').querySelector('.nav-right').append(quietSettings);
        else quietSettings.remove();
        document.body.classList.toggle('nl-quiet-no-numbers', !p.quietNumbers);
        if(p.quietMode){stopAchievementSound();stopCompletionSound();audio.stop();document.querySelector('.nl-day-celebration')?.remove();}
        el.dataset.nlTheme = p.theme;
        globalThis.NightlampNative?.theme?.(p.theme);
        document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(el).getPropertyValue('--nl-bg').trim() || '#15121f');
        const lightPalette = ['light', 'sepia'].includes(p.theme);
        el.dataset.theme = lightPalette ? 'light' : 'dark';
        // Explicit `only` color-scheme prevents Chromium/Android from force-darkening
        // the app's hand-authored theme colors when the device itself is in Dark mode.
        el.style.colorScheme = 'only light';
        document.dispatchEvent(new Event('nightlamp-theme-changed'));
        syncReadingTextSizes(p);
        el.style.setProperty('--verse-font', p.font);
        el.style.setProperty('--verse-align', p.align);
        el.style.removeProperty('--accent');
        el.classList.toggle("nl-red-letters",!!p.redLetters);
        el.classList.toggle('nl-hide-numbers', p.quietMode ? !p.quietNumbers : !p.numbers);
        for (let node of document.querySelectorAll('.nl-scroll')) {
            node.classList.remove('nightlamp', 'midnight', 'amoled', 'sepia', 'light', 'forest', 'dark');
            node.classList.add(p.theme);
            node.style.setProperty('--verse-font', p.font);
            node.style.setProperty('--verse-align', p.align);
            node.style.setProperty('--verse-line', '1.65');
            node.style.setProperty('--verse-weight', '400');
            node.style.removeProperty('--gold');
            if (node.id !== 'nl-preview')
                node.classList.toggle('minimal', p.hide);
        }
        let num = root.querySelector('.nl-scripture sup');
        if (num)
            num.hidden = !p.numbers;

    }
    function settings() {
        let p = s.prefs;
        $('nl-settings-content').innerHTML = renderReadingSettings(p,esc,btn);
        applyAppearance();
        refreshSettingsMenu();
        document.dispatchEvent(new Event("nl-backup-rendered"));
    }
    function changePref(el, live = false) {
        let k = el.dataset.pref, v = el.type === 'checkbox' ? el.checked : ['size', 'bibleSize', 'goal', 'achievementVolume', 'completionVolume'].includes(k) ? Number(el.value) : el.value;
        if (k === 'size' || k === 'bibleSize') {
            let [lo, hi, def] = k === 'size' ? [16, 32, 28] : [12, 26, 18];
            v = Math.max(lo, Math.min(hi, v || def));
        }
        if (k === 'goal') {
            v = Math.max(1, Math.min(500, Math.round(v) || 10));
            el.value = v;
            let d = s.days[date()];
            if (d && !Object.keys(d.refs).length)
                d.goal = v;
        }
        if (k === 'achievementVolume') {
            v = Math.max(0, Math.min(100, Number(v) || 0));
            $('nl-achievement-volume').textContent = `${v}%`;
        }
        if (k === 'completionVolume') {
            v = Math.max(0, Math.min(100, Number(v) || 0));
            $('nl-completion-volume').textContent = `${v}%`;
        }
        s.prefs[k] = v;
        if(k==='quietMode'){
            audio.stop();traditional.clear();stopReading();
            if(v){document.getElementById('tabReader').click();show('bible');}else show('bible',false);
        }
        if (['completionSound','completionVolume'].includes(k) && !v) stopCompletionSound();
        if ((k === 'achievementSound' || k === 'animations' || k === 'achievementVolume') && !v) stopAchievementSound({ achievementOnly: true });
        if (k === 'size' || k === 'bibleSize') {
            syncReadingTextSizes(s.prefs);
            if (!live) save();
            return;
        }
        applyAppearance();
        if(k==='theme'){
            document.querySelectorAll('dialog.nl-select-picker[open]').forEach(d=>d.close());
            requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));});
        }
        if (k === 'streakMotion' && page === 'home') home();
        save();
    }
    let devotionalStep = 0;
    function devotion(p, i) { return p.lessons[i]; }
    function lessonStepIcon(label, complete) {
        const paths = {
            Read: '<path d="M12 7v14M12 7C9 4 5 4 2 5v14c4-1 7 0 10 2 3-2 6-3 10-2V5c-3-1-7-1-10 2Z"/>',
            Understand: '<path d="M9 18h6M10 22h4M9 15c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7Z"/>',
            Reflect: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8A8.5 8.5 0 0 1 12.5 20a8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8Z"/>',
            Pray: '<path d="M12 21 3.5 12.5a5 5 0 0 1 7-7L12 7l1.5-1.5a5 5 0 0 1 7 7Z"/>',
            Encourage: '<path d="M3 18h18M2 22h20M7 18a5 5 0 0 1 10 0M12 2v7M4 10l3 3M20 10l-3 3M9 5l3-3 3 3"/>'
        };
        return `<svg class="nl-dev-step-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${complete ? '<path d="m5 12 4 4L19 6"/>' : (paths[label] || '')}</svg>`;
    }
    function renderLessonIntro(p) {
        const d=devotion(p,planDay), e=lessonEntry();lessonView='intro';e.location='intro';save();
        root.innerHTML=`<div class="nl-wrap nl-devotion">${head(esc(p.title),esc(d.title),`Day ${planDay+1}${d.estimatedMinutes?` · ${d.estimatedMinutes} min`:''}`)}<section class="nl-card"><img class="nl-lesson-art" src="./${esc(d.artwork || p.artwork)}" alt="" decoding="async"><h2>Before you read</h2><p class="nl-lesson-text">${esc(d.introduction||'Read the Scripture for today slowly and consider its message.')}</p></section><div class="nl-dev-actions">${btn('← Back','back-plan')}${btn('Read Scripture →','lesson-read','primary')}</div></div>`;root.scrollTop=0;
        const art = root.querySelector('.nl-lesson-art');
        art?.addEventListener('error', () => {
            if (d.artwork && art.getAttribute('src') !== './' + p.artwork) art.src = './' + p.artwork;
            else art.hidden = true;
        });
    }
    function renderDevotion() {
        let p=plans.find(x=>x.id===planId),st=s.plans[planId],d=devotion(p,planDay),entry=lessonEntry();
        entry.answers??=['','',''];let step=devotionalStep=Math.max(d.understanding?-1:0,Math.min(2,devotionalStep)),q=entry.question=Math.max(0,Math.min(2,Number(entry.question)||0));
        entry.maxStep=Math.max(entry.maxStep??-1,step);entry.step=step;entry.location='dev';lessonView='dev';save();
        const done=st.done.includes(planDay), stages=[[-2,'Read'],...(d.understanding?[[-1,'Understand']]:[]),[0,'Reflect'],[1,'Pray'],[2,'Encourage']];
        const content=step===-1?`<h2>Understanding the message</h2><p class="nl-lesson-text">${esc(d.understanding)}</p>${d.keyTruth?`<div class="nl-dev-goal"><small>KEY TRUTH</small><p>${esc(d.keyTruth)}</p></div>`:''}`:step===0?`<div class="nl-eyebrow">QUESTION ${q+1} OF 3</div><div class="nl-reflect-dots">${[0,1,2].map(i=>`<span class="${i<=q?'done':''}"></span>`).join('')}</div><h2>Reflect on the Word</h2><p class="nl-reflect-question">${esc(d.questions[q])}</p><details class="nl-reflect-answer" ${entry.answers[q]?'open':''}><summary>Write a private response (optional)</summary><textarea aria-label="Reflection response" data-reflection="${q}" rows="4" placeholder="Your thoughts…">${esc(entry.answers[q]||'')}</textarea><small>Saved on this device automatically.</small></details>`:step===1?`<h2>A prayer for today</h2><p class="nl-dev-prayer">${esc(d.prayer)}</p>`:`<h2>A word of encouragement</h2><p>${esc(d.encouragement)}</p><div class="nl-dev-goal"><small>TODAY’S GOAL</small><p>${esc(d.goal)}</p></div>`;
        root.innerHTML=`<div class="nl-wrap nl-devotion">${head(esc(p.title),`Day ${planDay+1} · ${['Understand','Reflect','Pray','Take the next step'][step+1]}`,`${esc(d.title)} · ${done?'✓ Day completed · Review':'Scripture reading complete'}`)}<div class="nl-dev-steps">${stages.map(([i,label])=>{const complete=done||i===-2||i<entry.maxStep;return `<button data-action="${i===-2?'dev-read':'dev-stage:'+i}" class="${step===i?'active ':''}${complete?'done':''}" ${i>entry.maxStep&&!done?'disabled':''}>${lessonStepIcon(label, complete)}<span>${label}</span></button>`;}).join('')}</div><section class="nl-card ${step===0?'nl-reflect-single':''}">${content}</section><div class="nl-dev-actions">${btn('← Back','dev-back')}${btn(step===-1?'Continue to reflection →':step===0?(q<2?'Next question →':'Continue to prayer →'):step===1?'Continue to encouragement →':done?'Return to plan':'Complete day ✓','dev-next','primary')}</div></div>`;root.scrollTop=0;
    }
    const buildBackupPayload = async () => ({
        format: 'nightlamp-2',
        backupVersion: 2,
        appVersion: '2.9.4',
        createdAt: new Date().toISOString(),
        origin: location.origin,
        readerPosition: ctx.readerPosition?.(),
        journey: s,
        styles: await getAll(db, stores().VERSE_STYLES),
        bookmarks: await getAll(db, stores().BOOKMARKS),
        noteTypes: await loadSetting(db, 'note-types-v1'),
        highlightPreferences: {favorites:paletteFavorites(),labels:Object.fromEntries(await Promise.all(COLORS.map(async c=>[c,await loadSetting(db,`hlLabel_${c}`)])))}
    });
    async function protect(force=false){
        clearTimeout(protectionTimer);protectionTimer=null;
        if(protecting){scheduleProtection();return;}
        if(!dirty&&!force)return;
        protecting=true;dirty=false;
        try{
            const copy=await buildBackupPayload();
            const last=await loadSetting(db,'auto-recovery');
            if(last && last.createdAt.slice(0,10)!==copy.createdAt.slice(0,10))
                await saveSetting(db,'previous-recovery',last);
            await saveSetting(db,'auto-recovery',copy);
            if(globalThis.NightlampNative?.protect){
                if(!NightlampNative.protect(JSON.stringify(copy)))throw Error('Android recovery failed');
            }
        }finally{protecting=false;}
    }
    document.addEventListener('nightlamp-study-saved',scheduleProtection);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)protect().catch(console.warn);});
    document.addEventListener('click',async e=>{
        const key=e.target.closest('[data-recovery-key]')?.dataset.recoveryKey;
        if(!['auto-recovery','previous-recovery'].includes(key))return;
        try{
            const copy=await loadSetting(db,key);
            if(!copy){notice('No copy available yet.');return;}
            await downloadBackupPayload(copy,key==='auto-recovery'?'nightlamp-auto':'nightlamp-previous');
        }catch{notice('Recovery export canceled or failed.');}
    });
    let resolveExport;
    globalThis.nightlampExported=ok=>{resolveExport?.(ok);resolveExport=null;};
    const downloadBackupPayload = async (payload, prefix='nightlamp') => {
        if(globalThis.NightlampNative?.exportJson){
            if(resolveExport)throw Error('Export already open');
            const saved=await new Promise(resolve=>{
                resolveExport=resolve;
                if(!NightlampNative.exportJson(prefix+'-'+date()+'.json',JSON.stringify(payload)))globalThis.nightlampExported(false);
            });
            if(!saved)throw Error('Backup not saved');
            return;
        }
        const url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `${prefix}-${date()}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    const exportBackup = async () => {
        await save();
        const payload = await buildBackupPayload();
        await downloadBackupPayload(payload);
        await saveSetting(db, "last-backup-export", new Date().toISOString());
        document.dispatchEvent(new Event("nl-backup-exported"));
    };
    const exportSafetyBackup = async () => {
        const payload = await loadSetting(db, 'pre-restore-safety-backup-v1');
        if (!payload) throw Error('No local safety snapshot is available yet.');
        await downloadBackupPayload(payload, 'nightlamp-safety');
    };
    // A new devotional day earns a short, theme-aware celebration.
    function celebrateLessonDay(day, goal = false) {
        if(s.prefs.quietMode)return;
        document.querySelector('.nl-day-celebration')?.remove();
        const overlay = document.createElement('div');
        overlay.className = 'nl-day-celebration';
        const evolution = goal && day > 0 && (day % 7 === 0 || [365,366,730,731,1095].includes(day)) ? streakEvolution(day) : null;
        if (evolution) {
            overlay.style.setProperty('--seal', evolution.accent);
            overlay.style.setProperty('--seal-ink', '#15121f');
            overlay.style.setProperty('--spark', evolution.core);
        }

        overlay.setAttribute('role', 'status');
        overlay.innerHTML = `<div class="nl-day-celebration-inner">
            <svg viewBox="0 0 160 160" aria-hidden="true">
                <circle class="nl-day-ring" cx="80" cy="80" r="58"/>
                <path class="nl-day-seal" d="M132.20,80.00 L132.07,81.36 L131.70,82.71 L131.10,84.02 L130.32,85.29 L129.40,86.50 L128.40,87.67 L127.37,88.78 L126.36,89.86 L125.45,90.91 L124.65,91.96 L124.02,93.04 L123.56,94.15 L123.28,95.32 L123.16,96.57 L123.18,97.89 L123.30,99.28 L123.48,100.74 L123.66,102.25 L123.79,103.78 L123.82,105.30 L123.71,106.78 L123.42,108.20 L122.93,109.50 L122.23,110.68 L121.33,111.71 L120.23,112.58 L118.98,113.29 L117.60,113.86 L116.14,114.30 L114.65,114.65 L113.16,114.94 L111.72,115.23 L110.35,115.54 L109.09,115.93 L107.95,116.42 L106.92,117.05 L106.00,117.83 L105.18,118.77 L104.42,119.85 L103.70,121.05 L102.99,122.33 L102.25,123.66 L101.45,124.97 L100.58,126.23 L99.62,127.36 L98.55,128.33 L97.39,129.10 L96.13,129.65 L94.79,129.95 L93.40,130.01 L91.97,129.85 L90.52,129.49 L89.08,128.99 L87.67,128.40 L86.29,127.76 L84.95,127.14 L83.67,126.59 L82.42,126.17 L81.20,125.89 L80.00,125.80 L78.80,125.89 L77.58,126.17 L76.33,126.59 L75.05,127.14 L73.71,127.76 L72.33,128.40 L70.92,128.99 L69.48,129.49 L68.03,129.85 L66.60,130.01 L65.21,129.95 L63.87,129.65 L62.61,129.10 L61.45,128.33 L60.38,127.36 L59.42,126.23 L58.55,124.97 L57.75,123.66 L57.01,122.33 L56.30,121.05 L55.58,119.85 L54.82,118.77 L54.00,117.83 L53.08,117.05 L52.05,116.42 L50.91,115.93 L49.65,115.54 L48.28,115.23 L46.84,114.94 L45.35,114.65 L43.86,114.30 L42.40,113.86 L41.02,113.29 L39.77,112.58 L38.67,111.71 L37.77,110.68 L37.07,109.50 L36.58,108.20 L36.29,106.78 L36.18,105.30 L36.21,103.78 L36.34,102.25 L36.52,100.74 L36.70,99.28 L36.82,97.89 L36.84,96.57 L36.72,95.32 L36.44,94.15 L35.98,93.04 L35.35,91.96 L34.55,90.91 L33.64,89.86 L32.63,88.78 L31.60,87.67 L30.60,86.50 L29.68,85.29 L28.90,84.02 L28.30,82.71 L27.93,81.36 L27.80,80.00 L27.93,78.64 L28.30,77.29 L28.90,75.98 L29.68,74.71 L30.60,73.50 L31.60,72.33 L32.63,71.22 L33.64,70.14 L34.55,69.09 L35.35,68.04 L35.98,66.96 L36.44,65.85 L36.72,64.68 L36.84,63.43 L36.82,62.11 L36.70,60.72 L36.52,59.26 L36.34,57.75 L36.21,56.22 L36.18,54.70 L36.29,53.22 L36.58,51.80 L37.07,50.50 L37.77,49.32 L38.67,48.29 L39.77,47.42 L41.02,46.71 L42.40,46.14 L43.86,45.70 L45.35,45.35 L46.84,45.06 L48.28,44.77 L49.65,44.46 L50.91,44.07 L52.05,43.58 L53.08,42.95 L54.00,42.17 L54.82,41.23 L55.58,40.15 L56.30,38.95 L57.01,37.67 L57.75,36.34 L58.55,35.03 L59.42,33.77 L60.38,32.64 L61.45,31.67 L62.61,30.90 L63.87,30.35 L65.21,30.05 L66.60,29.99 L68.03,30.15 L69.48,30.51 L70.92,31.01 L72.33,31.60 L73.71,32.24 L75.05,32.86 L76.33,33.41 L77.58,33.83 L78.80,34.11 L80.00,34.20 L81.20,34.11 L82.42,33.83 L83.67,33.41 L84.95,32.86 L86.29,32.24 L87.67,31.60 L89.08,31.01 L90.52,30.51 L91.97,30.15 L93.40,29.99 L94.79,30.05 L96.13,30.35 L97.39,30.90 L98.55,31.67 L99.62,32.64 L100.58,33.77 L101.45,35.03 L102.25,36.34 L102.99,37.67 L103.70,38.95 L104.42,40.15 L105.18,41.23 L106.00,42.17 L106.92,42.95 L107.95,43.58 L109.09,44.07 L110.35,44.46 L111.72,44.77 L113.16,45.06 L114.65,45.35 L116.14,45.70 L117.60,46.14 L118.98,46.71 L120.23,47.42 L121.33,48.29 L122.23,49.32 L122.93,50.50 L123.42,51.80 L123.71,53.22 L123.82,54.70 L123.79,56.22 L123.66,57.75 L123.48,59.26 L123.30,60.72 L123.18,62.11 L123.16,63.43 L123.28,64.68 L123.56,65.85 L124.02,66.96 L124.65,68.04 L125.45,69.09 L126.36,70.14 L127.37,71.22 L128.40,72.33 L129.40,73.50 L130.32,74.71 L131.10,75.98 L131.70,77.29 L132.07,78.64Z"/>
                <path class="nl-day-check" d="M56 80l16 16 32-34"/>
                ${[[25,33],[133,28],[142,100],[31,126],[112,122]].map(([x,y],i)=>`<path class="nl-day-spark" style="--spark-delay:${i*90}ms" d="M${x} ${y-8}l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5Z"/>`).join('')}
            </svg>
            <strong>${evolution ? evolution.name + ' unlocked!' : goal ? "Today’s goal complete!" : `Day ${day} completed!`}</strong>
            <span>${goal ? `${today().goal} verses · ${day} day${day===1?'':'s'} of faithful reading` : 'Keep walking in the Word.'}</span>
        </div>`;
        document.body.append(overlay);
        playCompletionSound();
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        setTimeout(() => overlay.remove(), reduced ? 1800 : 4833);
    }

    window.testLessonDay = (day = 1) => celebrateLessonDay(Math.max(1, Math.floor(Number(day) || 1)));

    async function action(a, wordIndex=null) {
        if(a==='lesson-back'){const p=plans.find(x=>x.id===planId);if(pos>0){pos--;scroll();}else{show('plans');renderLessonIntro(p);}return;}
        if (a === 'back-plan') {
            show('plans');
            return;
        }
        if (a.startsWith('resume:')) {
            if (isComingSoon(a.slice(7))) { notice('Coming Soon'); return; }
            planId = a.slice(7);
            let p = plans.find(x => x.id === planId);
            let i = nextDay(p);
            if (i >= 0) {
                await action('day:' + i);
            }
            else
                show('plans');
            return;
        }
        if(a==='dev-read'){const p=plans.find(x=>x.id===planId);if(p&&dayAllowed(p,planDay))setQueue('plan',p.days[planDay],0);return;}
        if(a.startsWith('dev-stage:')){const entry=s.plans[planId].devotions[planDay];const target=+a.split(':')[1];if(target>(entry.maxStep??-1)&&!s.plans[planId].done.includes(planDay))return;devotionalStep=target;entry.step=devotionalStep;save();renderDevotion();return;}
        if (a === 'dev-back' || a === 'dev-next') {
            let p = plans.find(x => x.id === planId), st = s.plans[planId];
            if (!p || !st || !dayAllowed(p,planDay) || planProgress(p, planDay).n !== p.days[planDay].length)
                return;
            let entry = st.devotions[planDay];
            entry.question ??= 0;
            if (a === 'dev-back') {
                if(devotionalStep===-1||(devotionalStep===0&&entry.question===0&&!p.lessons[planDay].understanding)){setQueue('plan',p.days[planDay],p.days[planDay].length-1);return;}
                if(devotionalStep===0&&entry.question===0)devotionalStep=-1;
                else if (devotionalStep === 0)
                    entry.question = Math.max(0, entry.question - 1);
                else {
                    devotionalStep--;
                    if (devotionalStep === 0)
                        entry.question = 2;
                }
            }
            else if (devotionalStep === 0 && entry.question < 2) {
                entry.question++;
            }
            else if (devotionalStep < 2)
                devotionalStep++;
            else {
                if(st.done.includes(planDay)){show('plans');return;}
                if (!st.done.includes(planDay))
                    st.done.push(planDay);
                if (p.title === 'Wisdom for Everyday Life' && st.done.length === p.days.length && date() <= shift(st.started, 30))
                    s.special.wisdom = true;
                const completedDay = planDay + 1;
                celebrateLessonDay(completedDay);
                unlock();
                await save();
                show('plans');
                return;
            }
            st.devotions[planDay].step = devotionalStep;
            entry.maxStep=Math.max(entry.maxStep??-1,devotionalStep);
            save();
            renderDevotion();
            return;
        }
        if (a === 'dismiss-swipe') {
            s.swipeSeen = true;
            save();
            root.querySelector('.nl-swipe-hint')?.remove();
            return;
        }
        if (a.startsWith('plan-tab:')) {
            planTab = a.split(':')[1];
            renderPlans();
            return;
        }
        if (a.startsWith('activity:')) {
            activityPeriod = +a.split(':')[1];
            let top = root.scrollTop;
            journey();
            root.scrollTop = top;
            return;
        }
        if (a.startsWith('calendar:')) {
            let d = a.slice(9);
            notice(d + ' · ' + Object.keys(s.days[d]?.refs || {}).length + ' verses' + (s.days[d]?.done ? ' · Goal met' : ''));
            return;
        }
        if (a === 'daily-context') {
            let [b, c, v] = dailyRef().split('|');
            show('bible', false);
            await ctx.open(b, +c, +v);
            return;
        }
        if(a==='daily-share'||a==='daily-listen'){const v=await fetchVerse(dailyRef());if(v)await (a==='daily-share'?shareVerse:speakVerse)(v,ctx.translation(),notice);return;}
        if (a === 'daily-copy') {
            let v = await fetchVerse(dailyRef());
            if (v) {
                try {
                    await copyScriptureText(v.text + ' — ' + v.book + ' ' + v.chapter + ':' + v.verse + ' (' + ctx.translation() + ')',notice,'Copied verse');
                }
                catch {
                    notice('Clipboard unavailable');
                }
            }
            return;
        }
        if (a.startsWith('earned-tab:')) {
            earnedFilter = a.split(':')[1];
            journey();
            return;
        }
        if (a.startsWith('bible-tab:')) {
            const target=a.slice(10);
            if(['notes','bookmarks','highlights','study'].includes(target)){
                show('bible',false);
                ctx.openBibleTab?.(target);
            }
            return;
        }
        if (a === 'continue') {
            await resumeMode('sequential');
            return;
        }
        if (a === 'settings') {
            $('settingsBtn').click();
            return;
        }
        if (['journey', 'plans'].includes(a)) {
            if (a === 'plans')
                planId = null;
            show(a);
            return;
        }
        if (['achievements', 'journey-overview', 'journey-books', 'journey-activity'].includes(a)) {
            if (page !== 'journey')
                show('journey');
            journeyView = ({ 'achievements': 'achievements', 'journey-overview': 'overview', 'journey-books': 'books', 'journey-activity': 'activity' })[a];
            root.scrollTop = 0;
            journey();
            return;
        }
        if (a === 'return-scroll') {
            show('scroll');
            return;
        }
        if (a === 'prev' || a === 'next') {
            move(a === 'prev' ? -1 : 1);
            return;
        }
        if (a === 'ot' || a === 'nt') {
            testament = a === 'ot' ? 'old' : 'new';
            book = testament === 'old' ? books[0] : books[39];
            journey();
            return;
        }
        if (a.startsWith('book:')) {
            book = books[+a.split(':')[1]];
            journeyView = 'chapters';
            root.scrollTop = 0;
            journey();
            return;
        }
        if (a.startsWith('chapter:')) {
            let r = `${book}|${a.split(':')[1]}|${canon[book][a.split(':')[1]][0]}`;
            setQueue('sequential', refs, refIndex.get(r));
            return;
        }
        if (a === 'new-cycle') {
            if (s.cycleComplete && await themedInput('Begin another journey?', { message: 'Lifetime achievements are kept.', confirmOnly: true })) {
                s.cycle = {};
                s.cycleComplete = false;
                save();
                journey();
            }
            return;
        }
        if (a.startsWith('plan:')) {
            if (isComingSoon(a.split(':')[1])) { notice('Coming Soon'); return; }
            planId = a.split(':')[1];
            show('plans');
            return;
        }
        if (a === 'all-plans') {
            planId = null;
            renderPlans();
            return;
        }
        if (a === 'start-plan') {
            if (isComingSoon(planId)) { notice('Coming Soon'); return; }
            s.plans[planId] ??= { started: date(), done: [], read: {} };
            unlock();
            save();
            renderPlans();
            return;
        }
        if(a.startsWith('day:')){
            const p=plans.find(x=>x.id===planId),i=Number(a.split(':')[1]);if(!p||!dayAllowed(p,i)){notice('Complete the previous lesson first.');return;}
            const st=s.plans[planId]??={started:date(),done:[],read:{}};st.read??={};planDay=i;const e=lessonEntry(),first=p.days[i].findIndex(r=>!st.read[`${i}|${r}`]);unlock();save();
            if(e.location==='intro'||(!e.location&&first===0&&!st.done.includes(i)&&p.lessons[i].introduction&&!p.days[i].some(r=>st.read[`${i}|${r}`]))){show('plans');renderLessonIntro(p);}
            else if(e.location==='read'){setQueue('plan',p.days[i],Math.max(0,Number(e.verse)||0));}
            else if(first<0||st.done.includes(i)){devotionalStep=e.location==='dev'||e.maxStep!==undefined?e.step??0:p.lessons[i].understanding?-1:0;show('plans');renderDevotion();}
            else setQueue('plan',p.days[i],Math.max(0,first));return;
        }
        if(a==='lesson-read'){const p=plans.find(x=>x.id===planId);if(dayAllowed(p,planDay))setQueue('plan',p.days[planDay],0);return;}
        if(a==='finish-day'){
            const p=plans.find(x=>x.id===planId);if(page!=='scroll'||mode!=='plan'||!p||!dayAllowed(p,planDay)||pos!==queue.length-1||planProgress(p,planDay).n!==p.days[planDay].length)return;
            devotionalStep=p.lessons[planDay].understanding?-1:0;show('plans');renderDevotion();return;
        }
        if (a === 'reset-prefs') {
            s.prefs = { ...defaults, quietMode:s.prefs.quietMode, quietNumbers:s.prefs.quietNumbers, goalCelebration:s.prefs.goalCelebration, streakMotion:s.prefs.streakMotion, ...Object.fromEntries(Object.keys(audioDefaults).map(k=>[k,s.prefs[k]])), goal: s.prefs.goal, animations: s.prefs.animations, achievementSound: s.prefs.achievementSound, achievementVolume: s.prefs.achievementVolume, completionSound: s.prefs.completionSound, completionVolume: s.prefs.completionVolume };
            save();
            settings();
            return;
        }
        if (a === 'export') { try{await exportBackup();notice('Backup exported');}catch{notice('Backup canceled or failed');} return; }
        if (!current)
            return;
        let v = current.v;
        if(a==='share'){await shareVerse(v,ctx.translation(),notice);return;}
        if(a==='listen'){
            const session=audio.session;
            const row=session?.rows[session.index];
            if(session?.scroll && session.status!=='complete' && session.translation===ctx.translation() && row?.book===v.book && row.chapter===v.chapter && row.verse===v.verse) audio.toggle();
            else {
                const at=token, lang=ctx.translation();
                const rows=await scrollRows(v);
                if(at===token&&page==='scroll'&&lang===ctx.translation()&&session===audio.session)
                    audio.start(rows,lang,{scroll:true,onVerse:followScroll});
            }
            return;
        }
        if (a === 'copy') {
            try {
                await copyScriptureText(`${v.text} — ${v.book} ${v.chapter}:${v.verse} (${ctx.translation()})`,notice,'Copied verse');
            }
            catch {
                notice('Clipboard unavailable');
            }
            return;
        }
        if (a === 'geography') {
            openStudyLibrary({...v,mode:'Geography',translation:ctx.translation(),motion:s.prefs.animations,getChapter:(b,c)=>getChapterOffline(db,ctx.translation(),b,c),openVerse:async(b,c,n)=>{show('bible',false);await ctx.open(b,c,n);}});
            return;
        }
        if (a === 'context') {
            show('bible', false);
            await ctx.open(v.book, v.chapter, v.verse);
            return;
        }
        const actionTranslation=ctx.translation();await waitInlineSave();if(current?.v!==v||ctx.translation()!==actionTranslation)return;
        let k = verseStyleKey(ctx.translation(), v.book, v.chapter, v.verse);
        let st = await getOne(db, stores().VERSE_STYLES, k) || {
            key: k,
            translation: "SHARED",
            book: v.book,
            chapter: v.chapter,
            verse: v.verse,
            color: 'none',
            note: '',
            noteType: 'study',
            bookmarked: false
        };
        if (a === 'bookmark')
            st.bookmarked = !st.bookmarked;
        else if (a === 'highlight' || a === 'word-shortcut') {
            const translation=ctx.translation();if(current?.v!==v)return;
            if(a==='word-shortcut'){closeInlineHighlight();await wordActions(v,translation,wordIndex);return;}
            const host=root.querySelector('#nl-stage > .nl-verse'),text=host?.querySelector('.nl-word-text');
            openInlineHighlight({host,text,verse:v,translation,style:st,getStyle:()=>getOne(db,stores().VERSE_STYLES,k),
              save:async value=>{const latest=await getOne(db,stores().VERSE_STYLES,k)||st;const next=await saveVerseStyle(db,{...latest,color:value.color,wordStudy:wordStudyPatch(latest,translation,v.text,value.marks)});await refreshStudy();return next;},
              paint:next=>{if(current?.v===v&&ctx.translation()===translation)updateActionIcons(next,translation,v);},onError:()=>notice('Unable to save highlight')});return;
        }
        else if (a === 'note') {
            let n = await themedInput('Personal reflection', { value: st.note || '' });
            if (n === null)
                return;
            st.note = n;
            let types = ctx.noteTypeOptions?.() || [{ id: 'study', label: 'Study' }];
            let chosen = await themedInput('Note type', { options: types.map(t => t.label), value: types.find(t => t.id === st.noteType)?.label || 'Uncategorized' });
            if (chosen === null)
                return;
            st.noteType = types.find(t => t.label === chosen)?.id || 'uncategorized';
        }
        else
            return;
        st.updatedAt = Date.now();
        st=await saveVerseStyle(db, st);
        await refreshStudy();
        if (a === 'bookmark') notice(st.bookmarked ? 'Verse saved' : 'Verse removed from Saved');
        else if (a === 'highlight') notice(st.color !== 'none' ? 'Verse highlighted' : 'Highlight removed');
        else if (a === 'word-study') notice('Word formatting saved');
        else if (a === 'note') notice('Note saved');
        if (page === 'scroll' && current?.v === v)
            updateActionIcons(st,ctx.translation(),v);
    }
    nav.addEventListener('click', e => {
        let p = e.target.closest('[data-page]')?.dataset.page;
        if (!p)
            return;
        if (p === 'scroll')
            resumeMode(s.lastScrollMode || 'sequential').catch(console.error);
        else {
            if (p === 'plans' && page==='plans' && !lessonView) planId = null;
            show(p);
        }
    });
    root.addEventListener('pointerdown', e=>{const el=e.target.closest('.nl-word-text');if(el&&!el.onpointerdown){bindWordLongPress(el,index=>action('word-shortcut',index).catch(console.error));el.onpointerdown(e);}});
    let lastHighlightTap=null;
    root.addEventListener('click', e => {
        const scripture=e.target.closest('#nl-stage > .nl-verse .nl-scripture');if(scripture&&current&&!inlineHighlightOpen()){const now=Date.now();if(lastHighlightTap?.v===current.v&&now-lastHighlightTap.time<=330){lastHighlightTap=null;action('highlight').catch(console.error);}else lastHighlightTap={v:current.v,time:now};}
        let a = e.target.closest('[data-action]')?.dataset.action;
        if (a)
            action(a).catch(err => {
                console.error(err);
                notice('Unable to complete action');
            });
    });
    root.addEventListener('input', e => {
        if (e.target.dataset.reflection !== undefined) {
            s.plans[planId].devotions[planDay].answers[+e.target.dataset.reflection] = e.target.value;
            save();
            return;
        }
        if (['size', 'bibleSize'].includes(e.target.dataset.pref))
            changePref(e.target, true);
        if (e.target.dataset.pref === 'achievementVolume') $('nl-achievement-volume').textContent = `${e.target.value}%`;
        if (e.target.dataset.pref === 'completionVolume') $('nl-completion-volume').textContent = `${e.target.value}%`;
    });
    const onChange = async (e) => {
        let el = e.target;
        if (el.dataset.pref) {
            changePref(el);
            return;
        }
        if (el.id === 'nl-plan-query') {
            planQuery = el.value;
            renderPlans();
        }
        if (el.id === 'nl-plan-filter') {
            planFilter = el.value;
            renderPlans();
        }
        if (el.id === 'nl-ach-filter') {
            filter = el.value;
            journey();
            root.scrollTop = 0;
        }
        if (el.id === 'nl-rarity') {
            rarityFilter = el.value;
            journey();
            root.scrollTop = 0;
        }
        if (el.id === 'nl-earned') {
            earnedFilter = el.value;
            journey();
            root.scrollTop = 0;
        }
        if (el.id === 'nl-ach-query') {
            achievementQuery = el.value;
            journey();
            root.scrollTop = 0;
        }
        if (el.id === 'nl-mode') {
            let m=el.value; if(m==='plan')return; await resumeMode(m==='choose-custom'?'custom':m,m==='custom'||m==='choose-custom');
        }
        if (el.id === 'nl-import' && el.files[0]) {
            try {
                const file=el.files[0];el.value='';
                if(file.size>64000000)throw Error('Backup too large');
                let o = JSON.parse(await file.text());
                if (o.format !== 'nightlamp-2' || !o.journey || !o.journey.prefs || !o.journey.days || !o.journey.read || !o.journey.cycle || !Array.isArray(o.styles) || !Array.isArray(o.bookmarks))
                    throw Error('Invalid backup');
                if(typeof o.createdAt!=='string' || !Number.isFinite(Date.parse(o.createdAt)) ||
                   [o.journey.days,o.journey.read,o.journey.cycle,o.journey.prefs,o.journey.plans].some(item=>!item||typeof item!=='object'||Array.isArray(item)) ||
                   [...o.styles,...o.bookmarks].some(item=>!item||typeof item.key!=='string'))throw Error('Invalid record');
                if(Object.values(o.journey.days).some(day=>!day?.refs||typeof day.refs!=='object') ||
                    (o.journey.prefs.theme && !['nightlamp','midnight','amoled','sepia','light','forest','dark'].includes(o.journey.prefs.theme)))throw Error('Invalid settings');
                const summary=Object.keys(o.journey.days).length+' days recorded, '+o.bookmarks.length+' bookmarks and '+o.styles.length+' study records. ';
                const backupWhen = o.createdAt ? new Date(o.createdAt).toLocaleString() : 'date not recorded';
                const backupFrom = o.appVersion || 'an earlier Nightlamp release';
                if (!await themedInput('Review backup restore', { message: `Backup from ${backupFrom} · ${backupWhen}. ${summary}Restore will replace journey progress and merge saved study records and bookmarks. Nightlamp first saves a local safety snapshot of this device.`, confirmOnly: true }))
                    return;
                // Preserve the current device state before any imported record is written.
                await save();
                const safetySnapshot = await buildBackupPayload();
                await restoreReadingBackup(db,o,safetySnapshot,COLORS);
                document.dispatchEvent(new Event('nl-safety-backup-created'));
                s = { ...blank(), ...o.journey, scrollModes:o.journey.scrollModes||{}, prefs: { ...defaults, ...o.journey.prefs } };
                s.prefs.size = Math.min(32, Math.max(16, Number(s.prefs.size) || 28));
                s.prefs.bibleSize = Math.min(26, Math.max(12, Number(s.prefs.bibleSize) || 18));
                refreshReadShading();
                await save();
                if(Array.isArray(o.noteTypes))await ctx.reloadNoteTypes?.();
                if(o.highlightPreferences)await ctx.reloadHighlightPreferences?.();
                await refreshStudy();
                settings();
                if(s.prefs.quietMode){$('tabReader').click();show('bible');}
                if(o.readerPosition)await ctx.restoreReaderPosition?.(o.readerPosition);
                document.dispatchEvent(new Event('nightlamp-import-ok'));notice('Backup restored');
            }
            catch (err) {
                notice('Invalid or unreadable backup');
            }
        }
    };
    root.addEventListener('change', onChange);
    $('nl-settings-content').addEventListener('change', onChange);
    $('nl-settings-content').addEventListener('input', e => {
        if (['size', 'bibleSize'].includes(e.target.dataset.pref))
            changePref(e.target, true);
        if (e.target.dataset.pref === 'achievementVolume') $('nl-achievement-volume').textContent = `${e.target.value}%`;
        if (e.target.dataset.pref === 'completionVolume') $('nl-completion-volume').textContent = `${e.target.value}%`;
    });
    $('nl-settings-content').addEventListener('click', e => {
        let a = e.target.closest('[data-action]')?.dataset.action;
        if (a)
            action(a).catch(console.error);
    });
    document.addEventListener('keydown', e => {
        lastInput = Date.now();
        if (page === 'scroll' && $('settingsModal').hidden && !document.querySelector('dialog[open]') && !['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.target.tagName) && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(e.key)) {
            let stage = $('nl-stage'), dir = ['ArrowDown', 'PageDown'].includes(e.key) ? 1 : -1;
            if (!stage)
                return;
            e.preventDefault();
            if (dir > 0 ? stage.scrollTop + stage.clientHeight < stage.scrollHeight - 3 : stage.scrollTop > 3) {
                stage.scrollBy({ top: dir * (e.key.startsWith('Page') ? stage.clientHeight * .85 : 80), behavior: 'auto' });
            }
            else
                move(dir);
        }
    });
    for (let ev of ['pointerdown', 'wheel', 'touchstart', 'scroll'])
        document.addEventListener(ev, () => lastInput = Date.now(), { passive: true, capture: true });
    let traditional = new Set(), readerSession = new ReadingSession(), lastTick=Date.now(), lastMotion=0, trackingDay=date(), artworkDay=date();
    const pace=new ReaderPace();
    function stopReading(){readerSession.reset();pace.interrupt();}
    $('verses').addEventListener('click',e=>{
        const row=e.target.closest('.verse');
        if(!row || s.prefs.quietMode)return;
        pace.interrupt();
        if(readerSession.key!==row.dataset.key)readerSession.reset();
    },true);
    for(const event of ['wheel','touchmove','scroll']) document.addEventListener(event,()=>{lastMotion=Date.now();}, {passive:true,capture:true});
    const addTime=()=>{s.seconds++;today().seconds++;};
    document.addEventListener('visibilitychange',()=>{stopReading();lastTick=Date.now();if(document.hidden)save();});
    const quietSettings=document.createElement('button');
    quietSettings.id='nl-quiet-settings';quietSettings.className='toolbtn reader-icon-action scripture-action';
    quietSettings.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9.5 3-.5 2.5-2 1.2-2.4-.8-2 3.4 1.9 1.7v2l-1.9 1.7 2 3.4 2.4-.8 2 1.2.5 2.5h5l.5-2.5 2-1.2 2.4.8 2-3.4-1.9-1.7v-2l1.9-1.7-2-3.4-2.4.8-2-1.2-.5-2.5z"/><circle cx="12" cy="12" r="3"/></svg>';
    quietSettings.setAttribute('aria-label','Settings');quietSettings.title='Settings';
    quietSettings.onclick=()=>$('settingsBtn').click();
    setInterval(() => {
        const now=Date.now(), gap=now-lastTick;lastTick=now;
        if(artworkDay!==date()){artworkDay=date();if(page==='home')home();}
        if(trackingDay!==date()){trackingDay=date();traditional.clear();stopReading();}
        if(s.prefs.quietMode || document.hidden || !document.hasFocus() || gap>1500 || document.querySelector('dialog[open],.overlay:not([hidden]),#appDialog:not([hidden]),#noteModal:not([hidden])') || now-lastInput>90000 ){stopReading();return;}
        if(now-lastMotion<800){
            if(page==='bible')readerSession.pause(now);
            else stopReading();
            return;
        }
        if(page==='scroll' && current && !$('nl-stage')?.classList.contains('nl-drag-active')){
            stopReading();
            if(current.day!==date()){current.day=date();current.elapsed=0;current.credited=false;}
            addTime();current.elapsed++;
            if(!current.credited && current.elapsed>=current.required){
                current.credited=true;current.counted=true;
                if(mode==='plan')markPlanRead();
                else{modeState().read[queue[pos]]=true;record(current.v);const el=$('nl-position');if(el)el.textContent=`${countRead(queue,mode==='sequential'?s.read:modeState().read)} / ${queue.length} read`;}
                const el=$('nl-read-state');if(el)el.textContent='✓ Read';
            }
        }else if(page==='bible' && !$('panelReader').hidden){
            const bounds=$('verses').getBoundingClientRect(), viewport={top:Math.max(0,bounds.top),bottom:Math.min(innerHeight,bounds.bottom)};
            const candidates=[...document.querySelectorAll('#verses .verse')].filter(el=>visibleVerse(el.getBoundingClientRect(),viewport));
            pace.observe(candidates,now,lastMotion);
            if(candidates.length)addTime();
            const day=today();
            for(const row of candidates){
                const ref=row.dataset.key;
                if(day.refs[ref] && s.translations[ref]?.[ctx.translation()] && s.cycle[ref])traditional.add(ref);
                row.classList.toggle('nl-read-today',!!day.refs[ref]);
            }
            const el=readingTarget(candidates,traditional);
            if(el && readerSession.tick(el.dataset.key,el.querySelector('.verse-text').textContent,now,pace.wpm)){
                traditional.add(el.dataset.key);readerSession.reset();
                const [book,chapter,verse]=el.dataset.key.split('|');record({book,chapter:+chapter,verse:+verse});
                el.classList.toggle('nl-read-today',!!day.refs[el.dataset.key]);
                // Start the next visible verse at this boundary, with zero credit.
                const next=readingTarget(candidates,traditional);
                if(next)readerSession.tick(next.dataset.key,next.querySelector('.verse-text').textContent,now,pace.wpm);
            }else if(!el)readerSession.reset();
        }else stopReading();
        if(now-lastSave>15000){lastSave=now;unlock();save();}
    },1000);
    window.addEventListener('pagehide', save);
    connectNativeWidget(async () => {
        const day = date(), translation = ctx.translation(), ref = dailyRef();
        const verse = await fetchVerse(ref, translation).catch(() => null);
        if (day !== date() || translation !== ctx.translation()) throw Error('Snapshot changed');
        const x = stats();
        const d = today(), active = plans.find(p => !isComingSoon(p) && s.plans[p.id] && nextDay(p) >= 0);
        const i = active ? nextDay(active) : -1;
        const [b,c,v] = ref.split('|');
        return { day, theme:s.prefs.theme, translation, reference:`${b} ${c}:${v}`, verse:verse?.text || '',
          todayRead:Object.keys(d.refs).length, goal:d.goal, streak:streak(), best:s.best,
          timeInScripture:Math.floor(s.seconds/60), activeDays:x.active, uniqueVerses:x.unique, bibleJourneys:s.rounds, plansCompleted:x.plans.length, ...lifetimeCompletion(canon, s.read), streakColor:streakEvolution(streak()).accent,
          completion:Math.min(100,100*Object.keys(s.cycle).length/refs.length), achievements:Object.keys(s.earned).length, achievementTotal:A.length,
          plan:active ? {title:active.title, day:i+1, totalDays:active.days.length, ...planProgress(active,i)} : null };
    });
    if(old)scheduleProtection();
    await refreshStudy();
    settings();
    if(s.prefs.quietMode)$('tabReader').click();
    show(s.prefs.quietMode?'bible':'home');
    return {
        settings,
        isRead, refreshReadShading,
        flush: async()=>{await save();await protect(true);},
        exportBackup,
        exportSafetyBackup,
        audioChapter:()=>!!s.prefs.audioChapter,
        audioPrefs:()=>({...audioDefaults,...Object.fromEntries(Object.keys(audioDefaults).map(k=>[k,s.prefs[k]??audioDefaults[k]]))}),
        setAudioPrefs:patch=>{Object.assign(s.prefs,patch);save();},
        translationChanged: () => {
            audio.stop();
            if (page === 'scroll')
                scroll();
            if (page === 'home')
                home();
        },
        study: refreshStudy,
        search: q => {
            s.searches[q.trim().toLowerCase()] = true;
            unlock();
            save();
        },
        highlightOpened,
        tourPage: target=>{
            if(target==='study'){show('bible',false);ctx.openBibleTab('study');return;}
            if(target==='bible'||!document.getElementById('panelStudy').hidden)ctx.openBibleTab('reader');
            show(target,false);
        },
        resetReader: () => {traditional.clear();stopReading();}
    };
}
