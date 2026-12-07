import { attachScrollGesture } from './scroll-gesture.js';
import { refreshSettingsMenu } from './settings-menu.js';
import { audio, audioDefaults } from './audio.js';
import { shuffled, countRead, shareVerse, speakVerse, extraIcons, markSpeech } from './refinement.js';
import { icon } from './design-system.js';
import { COLORS, ICON_COLORS, chooseHighlight, paletteFavorites } from "./highlight-colors.js";
import { editWords, wordStudyPatch, renderWordText, highlightColorsFor, WORD_COLORS, bindWordLongPress, wordActions, wordMarks, applyWordPatch } from "./word-study.js";
import { toast as notice, achievementToast, setupAchievementSounds, stopAchievementSound } from './notifications.js';
import { getChapterOffline, loadSetting, saveSetting, verseStyleKey, saveVerseStyle, listAllStyles, restoreStudyRows } from './providers.js';
import { getAll, getOne, putMany, stores } from './db.js';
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
const goalBar = (n, t) => `<div class="nl-goal-track" role="progressbar" aria-label="Today's goal" aria-valuemin="0" aria-valuemax="${t}" aria-valuenow="${Math.min(n, t)}" style="--progress:${Math.min(100, 100 * n / Math.max(1, t))}%"><i></i><span class="nl-fire" aria-hidden="true"><svg viewBox="0 0 32 40"><path fill="#f59e42" d="M17 1c2 12 13 14 13 25a14 14 0 0 1-28 0c0-8 5-13 9-17-1 9 3 11 3 11 4-7 4-12 3-19Z"/><path fill="#ffe0a0" d="M17 18c1 7 7 10 7 15a8 8 0 0 1-16 0c0-5 4-8 9-15Z"/></svg></span></div>`;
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
const devotionalTopics = {
    "p1": ["receive Your peace", "respond to worry with prayer"],
    "p2": ["follow Jesus closely", "practice His teaching"],
    "p3": ["trust You in fear", "take a wise step despite fear"],
    "p4": ["bring my anxieties to You", "seek support and practice trust"],
    "p5": ["remember Your care in sorrow", "take a gentle step and reach out for support"],
    "p6": ["discern Your direction", "serve someone with my gifts"],
    "p7": ["receive Your forgiveness", "respond to others with mercy"],
    "p8": ["recognize anger wisely", "pause and respond gently"],
    "p9": ["recognize temptation", "choose a healthier response"],
    "p10": ["remember Your grace", "reject shame and seek reconciliation"],
    "p11": ["rest in Your grace", "serve from gratitude rather than striving"],
    "p12": ["grow in trust", "act in faith"],
    "p13": ["speak honestly in prayer", "make time to pray"],
    "p14": ["trust Your timing", "practice patience"],
    "p15": ["wait with hope", "remain faithful in the ordinary"],
    "p16": ["depend on Your strength", "ask for help when needed"],
    "p17": ["recognize pride", "listen before speaking"],
    "p18": ["learn humility", "serve without seeking recognition"],
    "p19": ["recognize Your provision", "practice gratitude"],
    "p20": ["bring my grief to You", "make room for grief and seek comfort"],
    "p21": ["remember Your presence", "connect with someone trustworthy"],
    "p22": ["seek You honestly", "continue in prayer even when feelings change"],
    "p23": ["stand firm in truth", "respond to difficulty with faith and wisdom"],
    "p24": ["understand Your armor", "practice truth and peace"],
    "p25": ["grow in the fruit of the Spirit", "practice the virtue described in the passage"],
    "p26": ["know Your character", "remember what this passage reveals about You"],
    "p27": ["listen to the Holy Spirit", "respond with love and discernment"],
    "p28": ["love my family faithfully", "serve my spouse with kindness"],
    "p29": ["love my family faithfully", "serve my spouse with kindness"],
    "p30": ["guide children with love", "model the teaching in this passage"],
    "p31": ["honor my spouse", "practice patient and loving communication"],
    "p32": ["lead with humility", "serve those entrusted to me"],
    "p33": ["seek Your wisdom", "make one wise decision"],
    "p34": ["understand Jesus’ parables", "apply the lesson of the story"],
    "p35": ["recognize Jesus’ compassion and authority", "show compassion to someone"],
    "p36": ["understand salvation through Christ", "respond to Your grace with faith"],
    "p37": ["understand Your promises in context", "remember Your faithfulness"],
    "p38": ["grow as a disciple", "practice one step of discipleship"],
    "p39": ["understand the New Testament", "apply what the passage teaches"],
    "p40": ["understand the story of Scripture", "respond faithfully to today’s passage"]
};
const defaults = {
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
    context: '<path d="M12 7c-3-3-7-3-10-2v14c3-1 7-1 10 2 3-3 7-3 10-2V5c-3-1-7-1-10 2Zm0 0v14"/>'
};
const actionLabels = { "daily-copy":"Copy verse", "daily-share":"Share verse", "daily-listen":"Read aloud / stop", share: "Share verse", listen: "Read aloud / stop",
    bookmark: 'Save verse',
    highlight: 'Highlight verse',
    note: 'Write note',
    copy: 'Copy verse',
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
    let idleTimer;
    function wakeControls() {
        let el = root.querySelector('.nl-scroll');
        if (!el)
            return;
        el.classList.remove('controls-idle');
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            if (!el.querySelector('.nl-actions:focus-visible, .nl-actions :focus-visible') && !document.querySelector('dialog[open]'))
                el.classList.add('controls-idle');
        }, 3500);
    }
    ;
    for (const event of ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin'])
        root.addEventListener(event, wakeControls, { passive: true });
    Object.assign(s.prefs, { spacing: 1.65, weight: 400, accent: '#d5b477' });
    const save = () => {
        let snapshot = structuredClone(s);
        persist = persist.catch(() => {
        }).then(() => saveSetting(db, 'journey-v2', snapshot)).catch(e => {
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
        let x = stats(), fresh = [];
        for (let a of A) {
            if (!s.earned[a.id] && a.metric(x) >= a.target) {
                s.earned[a.id] = new Date().toISOString();
                fresh.push(a);
            }
        }
        if (fresh.length && s.prefs.animations)
            fresh.forEach(achievementToast);
    }
    async function refreshStudy() {
        let rows = await listAllStyles(db);
        let unique = (r) => new Set(r.map(v => key(v))).size;
        study = { notes: unique(rows.filter(v => v.note?.trim())), highlights: unique(rows.filter(v => (v.color && v.color !== 'none') || Object.keys(v.wordStudy||{}).some(t=>highlightColorsFor(v,t).length))), bookmarks: new Set(rows.filter(v => v.bookmarked).map(key)).size };
        unlock();
        save();
    }
    function record(v) {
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
        }
        if (Object.keys(s.cycle).length === refs.length && !s.cycleComplete) {
            s.rounds++;
            s.cycleComplete = true;
        }
        unlock();
        save();
        updateScrollProgress();
    }
    function planProgress(p, i) {
        let st = s.plans[p.id], d = p.days[i];
        return { n: st?.done?.includes(i)?d.length:d.filter(r => st?.read?.[`${i}|${r}`]).length, total: d.length };
    }
    function nextDay(p) {
        return p.days.findIndex((_, i) => !s.plans[p.id]?.done?.includes(i));
    }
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
            b.textContent = n === total ? (s.plans[planId].done.includes(planDay)?'Return to review →':'Continue to reflection →') : 'Continue reading';
            b.classList.toggle('primary', n === total);
        }
        let m = root.querySelector('[data-action=mark-plan-read]');
        if (m) {
            m.textContent = (s.plans[planId].done.includes(planDay)||s.plans[planId].read[`${planDay}|${queue[pos]}`]) ? '✓ Verse read' : 'Mark verse as read';
            m.disabled = !current || s.plans[planId].done.includes(planDay) || !!s.plans[planId].read[`${planDay}|${queue[pos]}`];
        }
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
        disposeScrollGesture?.(); disposeScrollGesture = null;
        if(page!==p)audio.stop();
        page = p;
        token++;
        current = null;
        document.body.classList.toggle('nl-bible', p === 'bible');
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
    function home() {
        let x = stats(), d = today(), n = Object.keys(d.refs).length, next = A.find(a => a.cat === 'Streaks' && !s.earned[a.id]), active = plans.find(p => s.plans[p.id] && s.plans[p.id].done.length < p.days.length);
        root.innerHTML = `<div class="nl-wrap">${head('', 'Welcome back.', 'A new day. A new opportunity in the Word.')}<section class="nl-card nl-streak"><div class="nl-eyebrow">YOUR DAILY RHYTHM</div><h2>✦ ${streak()} day streak</h2><p>Personal best · ${s.best} days</p><div class="nl-week">${Array.from({ length: 7 }, (_, i) => {
            let day = shift(date(), i - 6);
            return `<div><small>${new Date(day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' })}</small><span class="${s.days[day]?.done ? 'done' : ''}">${s.days[day]?.done ? '✓' : '<i aria-hidden="true"></i>'}</span></div>`;
        }).join('')}</div><div class="nl-line"><b>Today's goal</b><span>${n} / ${d.goal} verses</span></div>${goalBar(n, d.goal)}</section><section class="nl-hero"><div class="nl-eyebrow">CONTINUE YOUR JOURNEY</div><h2>Salvation Scroll</h2><p>Continue from ${esc(refs[s.position]?.replace(/\|(\d+)\|(\d+)/, ' $1:$2') || 'Genesis 1:1')} · ${esc(ctx.translation())}</p>${btn('Continue reading →', 'continue', 'primary')}</section><div class="nl-grid two"><section class="nl-card"><small>BIBLE JOURNEY</small><h2>${(100 * Object.keys(s.cycle).length / refs.length).toFixed(1)}%</h2>${bar(Object.keys(s.cycle).length, refs.length)}${btn('Explore journey', 'journey')}</section><section class="nl-card"><small>ACHIEVEMENTS</small><h2>${Object.keys(s.earned).length} / ${A.length}</h2>${bar(Object.keys(s.earned).length, A.length)}${btn('View collection', 'achievements')}</section></div>${dailyCard()}${active ? `<section class="nl-card nl-plan-cover" style="--plan-image:url(./assets/plans/${active.id}.webp)"><small>ACTIVE PLAN</small><h2>${esc(active.title)}</h2>${planSummary(active)}${btn('Continue plan', 'resume:' + active.id, 'primary')}</section>` : `<section class="nl-card"><h2>Find Scripture for your season.</h2>${btn('Explore reading plans', 'plans')}</section>`}${next ? `<section class="nl-card"><small>NEXT STREAK MILESTONE</small><h3>${next.name}</h3>${bar(s.best, next.target)}<p>${s.best} / ${next.target} days</p></section>` : ''}<p class="nl-muted">Your progress celebrates reading habits, not your standing with God.</p></div>`;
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
    function remember(){if(mode==='plan')return;const st=modeState();st.ref=queue[pos]||null;s.lastScrollMode=mode;if(mode==='sequential')s.position=pos;save();}
    async function resumeMode(m, choose=false){
      if(m==='custom' && choose){const b=await themedInput('Choose a Bible book',{options:books,value:customBook});if(!books.includes(b)){scroll();return;}customBook=b;s.customBook=b;}
      let q=refs;
      if(!['sequential','discover','jesus','saved','custom'].includes(m))m='sequential';
      if(m==='discover'){const st=modeState('discover');if(!Array.isArray(st.queue)||st.queue.length!==refs.length)st.queue=shuffled(refs,s.read);q=st.queue;}
      if(m==='jesus')q=[...new Set(plans[1].days.flat())];
      if(m==='custom')q=refs.filter(r=>r.startsWith(customBook+'|'));
      if(m==='saved')q=[...new Set((await listAllStyles(db)).filter(v=>v.bookmarked).map(key))];
      const st=modeState(m==='custom'?'custom:'+customBook:m);setQueue(m,q,Math.max(0,st.ref?q.indexOf(st.ref):m==='sequential'?s.position:0));
    }
    function setQueue(m, q, p = 0) {
        audio.stop();
        mode = m;
        queue = q;
        pos = Math.min(p, Math.max(0, q.length - 1));
        remember();
        show('scroll');
    }
    let pendingScrollAudio = null, scrollHandoff = null;
    async function scroll() {
        disposeScrollGesture?.(); disposeScrollGesture = null;
        const session = audio.session;
        if (session?.scroll) {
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
        root.innerHTML = `<div class="nl-scroll ${esc(p.theme)} ${p.hide ? 'minimal' : ''}" style="--verse-size:${p.size}px;--verse-font:${esc(p.font)};--verse-line:${p.spacing};--verse-weight:${p.weight};--verse-align:${p.align};--gold:var(--nl-gold)"><div class="nl-scroll-top"><div class="nl-line"><label>Mode <select id="nl-mode"><option value="sequential">Continue reading</option><option value="discover">Discover Scripture</option><option value="jesus">Jesus and His Teachings</option><option value="saved">Saved Scripture</option><option value="custom">Custom book</option>${mode === 'plan' ? '<option value="plan">Daily plan</option>' : ''}</select></label><small id="nl-scroll-progress"></small></div>${mode === 'plan' ? '<div id="nl-plan-progress"></div>' : ''}</div><div id="nl-stage" class="nl-stage" tabindex="0" aria-label="Scripture; swipe or use arrow keys"><div class="nl-verse"><small>LOADING</small></div></div><div class="nl-scroll-bottom"><div class="nl-actions">${scrollActionButton('bookmark')}${scrollActionButton('highlight')}${scrollActionButton('note')}${scrollActionButton('copy')}${scrollActionButton('context')}${scrollActionButton('share')}${scrollActionButton('listen')}</div><small id="nl-position">${mode==='plan'?`${pos+1} / ${queue.length}`:`${countRead(queue,mode==='sequential'?s.read:modeState().read)} / ${queue.length} read`}</small>${!s.swipeSeen ? `<div class="nl-swipe-hint" role="status"><span>↑</span> Swipe up for the next verse · down to go back ${btn('Got it', 'dismiss-swipe')}</div>` : ''}${mode === 'plan' ? `<div class="nl-plan-controls">${btn('Back to plan', 'back-plan')}${btn('Mark verse as read', 'mark-plan-read')}${btn('Continue reading', 'finish-day')}</div>` : ''}</div></div>`;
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
            if (!stage.classList.contains('nl-drag-ready') && Math.abs(dy) > 55 && edge(dy > 0 ? 1 : -1, startTop))
                move(dy > 0 ? 1 : -1);
        }, { passive: true });
        stage.addEventListener('wheel', e => {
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
        const allowed=()=>t===token&&page==='scroll'&&!busy&&$('settingsModal').hidden&&!document.querySelector('dialog[open]');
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
        current = { v, elapsed: 0, required: Math.max(3, Math.min(45, Math.ceil(v.text.split(/\s+/).length / 4))), counted: mode === 'plan' ? !!(s.plans[planId]?.done?.includes(planDay)||s.plans[planId]?.read?.[`${planDay}|${r}`]) : !!(mode==='sequential'?s.read[r]:modeState().read[r]) };
        if (current.counted)
            $('nl-read-state').textContent = '✓ Read';
        updatePlanProgress();
        if (pendingScrollAudio?.session === audio.session && audio.session?.scroll) {
            const {autoplay} = pendingScrollAudio;
            pendingScrollAudio = null;
            audio.retarget(v,autoplay);
        }
    }
    let lastWheel = 0;
    function move(n) {
        if (page !== 'scroll' || busy || $('nl-stage')?.classList.contains('nl-drag-active') || !$('settingsModal').hidden || document.querySelector('dialog[open]'))
            return;
        let i = pos + n;
        if (i < 0 || i >= queue.length) {
            if (i >= queue.length && mode === 'plan') {
                action('finish-day').catch(console.error);
                return;
            }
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
        if (p) {
            let st = s.plans[p.id], done = st?.done || [];
            root.innerHTML = `<div class="nl-wrap">${btn('← All plans', 'all-plans')}<img class="nl-detail-art" src="./assets/plans/${p.id}.webp" alt="">${head(esc(p.category), esc(p.title), `${p.days.length} days · ${p.days.reduce((a, d) => a + d.length, 0).toLocaleString()} verses`)}${p.category === 'Emotional wellbeing' ? '<p class="nl-muted">Scripture for encouragement, not a substitute for mental health care.</p>' : ''}<section class="nl-card">${bar(done.length, p.days.length)}<p>${done.length} of ${p.days.length} days completed</p>${st ? '' : btn('Start plan', 'start-plan', 'primary')}</section><div class="nl-daylist">${p.days.map((d, i) => `<section class="nl-card nl-line"><div><b>${done.includes(i) ? '✓ ' : ''}Day ${i + 1}</b><p class="nl-muted">${esc(d[0].replaceAll('|', ' '))} · ${d.length} verses</p>${st ? `<small>${planProgress(p, i).n} of ${d.length} verses read</small>${bar(planProgress(p, i).n, d.length)}` : ''}</div>${btn(done.includes(i) ? 'Review' : planProgress(p, i).n === d.length ? 'Reflect' : planProgress(p, i).n ? 'Continue' : 'Read', 'day:' + i)}</section>`).join('')}</div></div>`;
            return;
        }
        root.innerHTML = `<div class="nl-wrap">${head('GUIDED SCRIPTURE', 'Find a plan', 'Find Scripture for your season of life.')}<div class="nl-ach-tabs nl-plan-tabs">${['active', 'discover', 'completed'].map(t => btn(t[0].toUpperCase() + t.slice(1), 'plan-tab:' + t, planTab === t ? 'primary' : '')).join('')}</div><div class="nl-filters"><select id="nl-plan-filter" aria-label="Plan category">${cats.map(c => `<option ${c === planFilter ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div><div class="nl-grid two nl-plan-grid ${planTab === 'active' ? 'active-plans' : ''}">${plans.filter(p => (planTab === 'discover' ? !s.plans[p.id] : planTab === 'active' ? s.plans[p.id] && s.plans[p.id].done.length < p.days.length : s.plans[p.id]?.done.length === p.days.length) && (planFilter === 'All' || p.category === planFilter) && p.title.toLowerCase().includes(planQuery.toLowerCase())).map((p, i) => `<section class="nl-card nl-plan nl-plan-cover" style="--plan-image:url(./assets/plans/${p.id}.webp)"><small>${esc(p.category)} · ${p.days.length} days</small><h3>${esc(p.title)}</h3>${s.plans[p.id] ? planSummary(p) : ''}${planTab === 'active' ? `<div class="nl-plan-card-actions">${btn('Continue plan', 'resume:' + p.id, 'primary')}${btn('Details', 'plan:' + p.id)}</div>` : btn('Explore plan', 'plan:' + p.id)}</section>`).join('') || '<p class="nl-muted">No matching plans in this section.</p>'}</div></div>`;
    }
    function activityCards(x) {
        let days = Array.from({ length: activityPeriod }, (_, i) => shift(date(), i - activityPeriod + 1)), counts = days.map(d => Object.keys(s.days[d]?.refs || {}).length), max = Math.max(1, ...counts), total = counts.reduce((a, b) => a + b, 0);
        let tiles = [['🔥', 'Current streak', streak() + ' days'], ['✦', 'Longest streak', s.best + ' days'], ['◷', 'Time in Scripture', Math.floor(s.seconds / 3600) + 'h ' + Math.floor(s.seconds / 60) % 60 + 'm'], ['▦', 'Active days', x.active], ['▤', 'Unique verses', x.unique.toLocaleString()], ['✓', 'Bible journeys', s.rounds]];
        let calDays = Array.from({ length: 91 }, (_, i) => shift(date(), i - 90));
        return `<h2>Reading activity</h2><div class="nl-grid two nl-metrics">${tiles.map(([icon, label, value]) => `<section class="nl-card"><span class="nl-metric-icon">${icon}</span><strong>${value}</strong><small>${label}</small></section>`).join('')}</div><section class="nl-card"><div class="nl-line"><b>Verses read</b><div class="nl-ach-tabs">${btn('Week', 'activity:7', activityPeriod === 7 ? 'primary' : '')}${btn('Month', 'activity:30', activityPeriod === 30 ? 'primary' : '')}</div></div><h2>${total.toLocaleString()} <small>verses</small></h2><div class="nl-chart" role="img" aria-label="${days.map((d, i) => d + ': ' + counts[i]).join('; ')}">${counts.map((n, i) => `<div class="nl-chart-col"><span class="nl-chart-bar ${i === counts.length - 1 ? 'today' : ''}" style="height:${(n ? Math.max(1, n / max * 100) : 0)}%" title="${days[i]}: ${n} verses"></span><small>${activityPeriod === 7 ? new Date(days[i] + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' }) : i % 5 === 0 ? days[i].slice(-2) : ''}</small></div>`).join('')}</div><small>Daily distinct verses · ${activityPeriod} days</small></section><section class="nl-card"><h3>Scripture calendar</h3><p class="nl-muted">Last 13 weeks · gold marks a completed goal</p><div class="nl-calendar">${calDays.map(d => {
            let n = Object.keys(s.days[d]?.refs || {}).length;
            return `<button class="heat${n ? Math.min(4, Math.ceil(n / 5)) : 0} ${s.days[d]?.done ? 'goal-done' : ''}" data-action="calendar:${d}" aria-label="${d}: ${n} verses" title="${d}: ${n} verses"></button>`;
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
        el.dataset.nlTheme = p.theme;
        document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(el).getPropertyValue('--nl-bg').trim() || '#15121f');
        el.dataset.theme = ['light', 'sepia'].includes(p.theme) ? 'light' : 'dark';
        el.style.setProperty('--reader-font-size', p.bibleSize + 'px');
        el.style.setProperty('--verse-size', p.size + 'px');
        el.style.setProperty('--verse-font', p.font);
        el.style.setProperty('--verse-align', p.align);
        el.style.removeProperty('--accent');
        el.classList.toggle("nl-red-letters",!!p.redLetters);
        el.classList.toggle('nl-hide-numbers', !p.numbers);
        for (let node of document.querySelectorAll('.nl-scroll')) {
            node.classList.remove('nightlamp', 'midnight', 'amoled', 'sepia', 'light', 'forest', 'dark');
            node.classList.add(p.theme);
            node.style.setProperty('--verse-size', p.size + 'px');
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
        let out = $('nl-size');
        if (out)
            out.textContent = p.size + 'px';
        let bo = $('nl-bible-size');
        if (bo)
            bo.textContent = p.bibleSize + 'px';
        let bp = $('nl-bible-preview');
        if (bp) {
            bp.style.fontSize = p.bibleSize + 'px';
            bp.style.fontFamily = p.font;
        }
    }
    function settings() {
        let p = s.prefs;
        const sel = (k, opts) => `<select data-pref="${k}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(p[k]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
        $('nl-settings-content').innerHTML = `<section class="nl-card nl-settings"><h2>Reading appearance</h2><div id="nl-preview" class="nl-scroll ${esc(p.theme)}"><div class="nl-verse"><small>PSALM 119:105 · KJV</small><div class="nl-scripture">Thy word is a lamp unto my feet, and a light unto my path.</div></div></div><label>Scroll font size <output id="nl-size">${p.size}px</output><input type="range" min="16" max="32" value="${p.size}" data-pref="size"></label><label>Bible font size <output id="nl-bible-size">${p.bibleSize}px</output><input type="range" min="12" max="26" value="${p.bibleSize}" data-pref="bibleSize"></label><div id="nl-bible-preview" class="nl-bible-preview">¹ In the beginning God created the heaven and the earth.</div><label><input type="checkbox" data-pref="redLetters" ${p.redLetters?"checked":""}> Words of Jesus in red</label><small>Expanded KJV, KJVA, NIV, ESV, NLT, NASB and CSB coverage. Some speech boundaries remain unverified; other translations have limited or no annotations.</small><label>Theme ${sel('theme', ['nightlamp', 'midnight', 'amoled', 'sepia', 'light', 'forest', 'dark'].map(v => [v, v[0].toUpperCase() + v.slice(1)]))}</label></section><details class="nl-card nl-settings"><summary>Advanced appearance</summary><label>Font ${sel('font', [['Georgia', 'Classic serif'], ['Arial', 'Modern sans-serif'], ['monospace', 'Monospace'], ['Verdana', 'Accessible sans-serif']])}</label><label>Scroll alignment ${sel('align', [['center', 'Centered'], ['left', 'Left']])}</label><label>Animation ${sel('motion', [['instant', 'Instant'], ['smooth', 'Smooth'], ['fade', 'Fade']])}</label><label><input type="checkbox" data-pref="numbers" ${p.numbers ? 'checked' : ''}> Show verse numbers</label><label><input type="checkbox" data-pref="hide" ${p.hide ? 'checked' : ''}> Minimal Scroll controls (dim until interaction)</label>${btn('Reset appearance', 'reset-prefs')}</details><details class="nl-card nl-settings"><summary>Daily goals &amp; notifications</summary><label><input type="checkbox" data-pref="animations" ${p.animations ? 'checked' : ''}> Achievement notifications</label><label><input type="checkbox" data-pref="achievementSound" ${p.achievementSound ? 'checked' : ''}> Achievement sound</label><label>Sound volume <output id="nl-achievement-volume">${Math.max(0,Math.min(100,Number(p.achievementVolume)||0))}%</output><input type="range" min="0" max="100" step="5" data-pref="achievementVolume" value="${Math.max(0,Math.min(100,Number(p.achievementVolume)||0))}"></label><small>Legendary, Mythic and Eternal achievements use a special sound. Sounds follow achievement notifications and may require a tap to enable audio.</small><label>Daily verse goal <input type="number" min="1" max="500" data-pref="goal" value="${p.goal}"></label><small>Goal changes apply tomorrow if today's reading has begun.</small></details><details class="nl-card nl-settings"><summary>Backup &amp; restore</summary>${btn('Export backup', 'export')}<p id="nl-backup-date" class="nl-muted"></p><label>Restore backup<input type="file" id="nl-import" accept="application/json"></label></details>`;
        applyAppearance();
        refreshSettingsMenu();
        document.dispatchEvent(new Event("nl-backup-rendered"));
    }
    function changePref(el) {
        let k = el.dataset.pref, v = el.type === 'checkbox' ? el.checked : ['size', 'bibleSize', 'goal', 'achievementVolume'].includes(k) ? Number(el.value) : el.value;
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
        s.prefs[k] = v;
        if ((k === 'achievementSound' || k === 'animations' || k === 'achievementVolume') && !v) stopAchievementSound();
        applyAppearance();
        save();
    }
    let devotionalStep = 0;
    function devotion(p, i) {
        let d = p.days[i], ref = r => r.replace(/\|(\d+)\|(\d+)/, ' $1:$2');
        let t = devotionalTopics[p.id] || ['listen to your Word', 'put your teaching into practice'];
        let first = ref(d[0]), last = ref(d.at(-1));
        let questions = [`What does ${first} teach you about God, people, or the situation described?`, `Compare ${first} and ${last}. How do these verses challenge or encourage you as you explore ${p.title.toLowerCase()}?`, `What specific response to this passage could you put into practice today?`];
        let prayer = `Father, thank You for the Scripture I have read today. Help me to ${t[0]}. Give me wisdom to understand this passage in its context and grace to ${t[1]}. Lead me in love and faith through Jesus Christ. Amen.`;
        let encouragement = 'Your time in Scripture is an opportunity to grow, not a test of your worth. Take one small step today and trust God with the rest.';
        let goal = `Choose one practical way to ${t[1]} today. Return to ${first} and reflect on it before the day ends.`;
        if (p.id === 'p1' && i === 0) {
            questions = ['In John 14:25–27, what is different about the peace Jesus gives compared with the peace the world offers?', 'How does Jesus’ instruction not to let your heart be troubled (John 14:27) speak to something you are facing?', 'Philippians 4:4 calls us to rejoice in the Lord. What is one reason you can rejoice today, even if your circumstances have not changed?'];
            prayer = 'Lord Jesus, thank You for giving a peace that the world cannot give. Remind me of Your words through the Holy Spirit when my heart is troubled. Help me trust You in uncertainty and rejoice in You today. Amen.';
            encouragement = 'You do not have to have everything figured out to receive the peace Jesus offers. You can bring your worries to Him exactly as you are.';
            goal = 'Take five quiet minutes today to pray about one worry, then reread John 14:27.';
        }
        return { questions, prayer, encouragement, goal };
    }
    function renderDevotion() {
        let p = plans.find(x => x.id === planId), st = s.plans[planId], d = devotion(p, planDay);
        let entry = (st.devotions ??= {})[planDay] ??= { answers: ['', '', ''], step: 0, question: 0 };
        entry.answers ??= ['', '', ''];
        let step = devotionalStep = Math.max(0, Math.min(2, devotionalStep)), q = entry.question = Math.max(0, Math.min(2, Number(entry.question) || 0));
        entry.maxStep=Math.max(entry.maxStep||0,step);
        root.innerHTML = `<div class="nl-wrap nl-devotion">${btn('← Back to plan', 'back-plan')}${head(esc(p.title), `Day ${planDay + 1} · ${['Reflect', 'Pray', 'Take the next step'][step]}`, st.done.includes(planDay)?'✓ Day completed · Review':'Scripture reading complete')}<div class="nl-dev-steps">${btn('✓ Read','dev-read')}${['Reflect', 'Pray', 'Encouragement'].map((v, i) => `<button data-action="dev-stage:${i}" class="${i === step ? 'active' : i < entry.maxStep || st.done.includes(planDay) ? 'done' : ''}" ${i>entry.maxStep&&!st.done.includes(planDay)?'disabled':''}>${i < entry.maxStep || st.done.includes(planDay) ? '✓ ' : ''}${v}</button>`).join('')}</div><section class="nl-card ${step === 0 ? 'nl-reflect-single' : ''}">${step === 0 ? `<div class="nl-eyebrow">QUESTION ${q + 1} OF 3</div><div class="nl-reflect-dots">${[0, 1, 2].map(i => `<span class="${i <= q ? 'done' : ''}"></span>`).join('')}</div><h2>Reflect on the Word</h2><p class="nl-reflect-question">${esc(d.questions[q])}</p><details class="nl-reflect-answer" ${entry.answers[q] ? 'open' : ''}><summary>Write a private response (optional)</summary><textarea aria-label="Reflection response" data-reflection="${q}" rows="4" placeholder="Your thoughts…">${esc(entry.answers[q] || '')}</textarea><small>Saved on this device automatically.</small></details>` : step === 1 ? `<h2>A prayer for today</h2><p class="nl-dev-prayer">${esc(d.prayer)}</p>` : `<h2>A word of encouragement</h2><p>${esc(d.encouragement)}</p><div class="nl-dev-goal"><small>TODAY’S GOAL</small><p>${esc(d.goal)}</p></div>`}</section><div class="nl-dev-actions">${step || q ? btn('← Back', 'dev-back') : ''}${btn(step === 0 ? (q < 2 ? 'Next question →' : 'Continue to prayer →') : step === 1 ? 'Continue to encouragement →' : st.done.includes(planDay)?'Return to plan':'Complete day ✓', 'dev-next', 'primary')}</div></div>`;
        root.scrollTop = 0;
    }
    const exportBackup = async () => {
            await save();
            let payload = {
                format: 'nightlamp-2',
                journey: s,
                styles: await getAll(db, stores().VERSE_STYLES),
                bookmarks: await getAll(db, stores().BOOKMARKS),
                noteTypes: await loadSetting(db, 'note-types-v1'),
                highlightPreferences: {favorites:paletteFavorites(),labels:Object.fromEntries(await Promise.all(COLORS.map(async c=>[c,await loadSetting(db,`hlLabel_${c}`)])))}
            };
            let url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
            let link = document.createElement('a');
            link.href = url;
            link.download = `nightlamp-${date()}.json`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
            await saveSetting(db, "last-backup-export", new Date().toISOString());
            document.dispatchEvent(new Event("nl-backup-exported"));
    };
    async function action(a, wordIndex=null) {
        if (a === 'mark-plan-read') {
            markPlanRead();
            return;
        }
        if (a === 'back-plan') {
            show('plans');
            return;
        }
        if (a.startsWith('resume:')) {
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
        if(a==='dev-read'){const p=plans.find(x=>x.id===planId);setQueue('plan',p.days[planDay]);return;}
        if(a.startsWith('dev-stage:')){const entry=s.plans[planId].devotions[planDay];const target=+a.split(':')[1];if(target>(entry.maxStep||0)&&!s.plans[planId].done.includes(planDay))return;devotionalStep=target;entry.step=devotionalStep;save();renderDevotion();return;}
        if (a === 'dev-back' || a === 'dev-next') {
            let p = plans.find(x => x.id === planId), st = s.plans[planId];
            if (!p || !st || planProgress(p, planDay).n !== p.days[planDay].length)
                return;
            let entry = st.devotions[planDay];
            entry.question ??= 0;
            if (a === 'dev-back') {
                if (devotionalStep === 0)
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
                unlock();
                await save();
                show('plans');
                notice('Day completed. Keep walking in the Word!');
                return;
            }
            st.devotions[planDay].step = devotionalStep;
            entry.maxStep=Math.max(entry.maxStep||0,devotionalStep);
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
                    await navigator.clipboard.writeText(v.text + ' — ' + v.book + ' ' + v.chapter + ':' + v.verse + ' (' + ctx.translation() + ')');
                    notice('Copied verse');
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
            s.plans[planId] ??= { started: date(), done: [], read: {} };
            unlock();
            save();
            renderPlans();
            return;
        }
        if (a.startsWith('day:')) {
            let p = plans.find(x => x.id === planId);
            s.plans[planId] ??= { started: date(), done: [], read: {} };
            planDay = +a.split(':')[1];
            let st = s.plans[planId];
            st.read ??= {};
            unlock();
            save();
            let first = p.days[planDay].findIndex(r => !st.read[`${planDay}|${r}`]);
            if (first < 0 || st.done.includes(planDay)) {
                devotionalStep = st.devotions?.[planDay]?.step || 0;
                show('plans');
                renderDevotion();
            }
            else
                setQueue('plan', p.days[planDay], Math.max(0, first));
            return;
        }
        if (a === 'finish-day') {
            let p = plans.find(x => x.id === planId), st = s.plans[planId];
            let first = p.days[planDay].findIndex(r => !st.read[`${planDay}|${r}`]);
            if (first >= 0 && !st.done.includes(planDay)) {
                if (first === pos) {
                    notice('Read this verse, then tap Mark verse as read.');
                    return;
                }
                pos = first;
                scroll();
                notice('Continuing with the next unread verse.');
                return;
            }
            devotionalStep = st.devotions?.[planDay]?.step || 0;
            show('plans');
            renderDevotion();
            return;
        }
        if (a === 'reset-prefs') {
            s.prefs = { ...defaults, ...Object.fromEntries(Object.keys(audioDefaults).map(k=>[k,s.prefs[k]])), goal: s.prefs.goal, animations: s.prefs.animations, achievementSound: s.prefs.achievementSound, achievementVolume: s.prefs.achievementVolume };
            save();
            settings();
            return;
        }
        if (a === 'export') { await exportBackup(); return; }
        if (!current)
            return;
        let v = current.v;
        if(a==='share'){await shareVerse(v,ctx.translation(),notice);return;}
        if(a==='listen'){
            const session=audio.session;
            const row=session?.rows[session.index];
            if(session?.scroll && session.translation===ctx.translation() && row?.book===v.book && row.chapter===v.chapter && row.verse===v.verse) audio.toggle();
            else audio.start([v],ctx.translation(),{scroll:true});
            return;
        }
        if (a === 'copy') {
            try {
                await navigator.clipboard.writeText(`${v.text} — ${v.book} ${v.chapter}:${v.verse} (${ctx.translation()})`);
                notice('Copied verse');
            }
            catch {
                notice('Clipboard unavailable');
            }
            return;
        }
        if (a === 'context') {
            show('bible', false);
            await ctx.open(v.book, v.chapter, v.verse);
            return;
        }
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
            const translation=ctx.translation();
            const choice=a==='word-shortcut'?'words':await chooseHighlight();
            if(choice===null || current?.v!==v || ctx.translation()!==translation) return;
            if(choice==='words') {
                if(wordIndex!==null){await wordActions(v,translation,wordIndex,st,async marks=>{if(current?.v!==v||ctx.translation()!==translation)throw Error('Selection changed');const latest=await getOne(db,stores().VERSE_STYLES,k)||st;const next={...latest,wordStudy:wordStudyPatch(latest,translation,v.text,marks),updatedAt:Date.now()};await saveVerseStyle(db,next);st=next;await refreshStudy();updateActionIcons(next,translation,v);});return;}
                const marks=await editWords(v,st,translation);
                if(marks===null || current?.v!==v || ctx.translation()!==translation) return;
                st.wordStudy=wordStudyPatch(st,translation,v.text,marks);
                a='word-study';
            } else st.color=choice;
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
            if (p === 'plans')
                planId = null;
            show(p);
        }
    });
    root.addEventListener('pointerdown', e=>{const el=e.target.closest('.nl-word-text');if(el&&!el.onpointerdown){bindWordLongPress(el,index=>action('word-shortcut',index).catch(console.error));el.onpointerdown(e);}});
    root.addEventListener('click', e => {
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
            changePref(e.target);
        if (e.target.dataset.pref === 'achievementVolume') $('nl-achievement-volume').textContent = `${e.target.value}%`;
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
                let o = JSON.parse(await el.files[0].text());
                if (o.format !== 'nightlamp-2' || !o.journey || !o.journey.prefs || !o.journey.days || !o.journey.read || !o.journey.cycle || !Array.isArray(o.styles) || !Array.isArray(o.bookmarks))
                    throw Error('Invalid backup');
                if (!await themedInput('Restore backup?', { message: 'Replace journey progress with this backup?', confirmOnly: true }))
                    return;
                await restoreStudyRows(db, o.styles);
                await putMany(db, stores().BOOKMARKS, o.bookmarks);
                if (Array.isArray(o.noteTypes)) {
                    await saveSetting(db, 'note-types-v1', o.noteTypes);
                    await ctx.reloadNoteTypes?.();
                }
                if(o.highlightPreferences){const hp=o.highlightPreferences;if(Array.isArray(hp.favorites))await saveSetting(db,'highlight-favorites',hp.favorites);for(const c of COLORS)if(typeof hp.labels?.[c]==='string')await saveSetting(db,`hlLabel_${c}`,hp.labels[c].slice(0,60));await ctx.reloadHighlightPreferences?.();}
                s = { ...blank(), ...o.journey, scrollModes:o.journey.scrollModes||{}, prefs: { ...defaults, ...o.journey.prefs } };
                s.prefs.size = Math.min(32, Math.max(16, Number(s.prefs.size) || 28));
                s.prefs.bibleSize = Math.min(26, Math.max(12, Number(s.prefs.bibleSize) || 18));
                await save();
                await refreshStudy();
                settings();
                notice('Backup restored');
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
            changePref(e.target);
        if (e.target.dataset.pref === 'achievementVolume') $('nl-achievement-volume').textContent = `${e.target.value}%`;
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
    let traditional = new Map();
    setInterval(() => {
        if (document.hidden || document.querySelector('dialog[open]') || !$('settingsModal').hidden || Date.now() - lastInput > 90000)
            return;
        if (page === 'scroll' && current && !$('nl-stage')?.classList.contains('nl-drag-active')) {
            if(mode==='plan'&&s.plans[planId]?.done?.includes(planDay))return;
            s.seconds++;
            today().seconds++;
            current.elapsed++;
            if (!current.counted && current.elapsed >= current.required) {
                current.counted = true;
                if (mode === 'plan') {
                    markPlanRead();
                }
                else {
                    modeState().read[queue[pos]]=true; record(current.v); const el=$('nl-position');if(el)el.textContent=`${countRead(queue,mode==='sequential'?s.read:modeState().read)} / ${queue.length} read`;
                }
                let el = $('nl-read-state');
                if (el)
                    el.textContent = '✓ Read';
            }
            else if (current.counted && mode === 'plan' && !s.plans[planId].done.includes(planDay) && !s.plans[planId].read[`${planDay}|${queue[pos]}`]) {
                markPlanRead();
            }
        }
        else if (page === 'bible' && !$('panelReader').hidden && !document.querySelector('#settingsModal:not([hidden]),#appDialog:not([hidden]),#noteModal:not([hidden])')) {
            let candidates = [...document.querySelectorAll('#verses .verse')].filter(el => {
                let r = el.getBoundingClientRect();
                return r.height > 0 && Math.min(r.bottom, innerHeight - 66) - Math.max(r.top, document.querySelector('#verses').getBoundingClientRect().top) >= Math.min(r.height * .65, 150);
            });
            let el = candidates.find(e => !traditional.get(e.dataset.key)?.counted);
            if (el) {
                s.seconds++;
                today().seconds++;
                let k = el.dataset.key, item = traditional.get(k) || { elapsed: 0 };
                item.elapsed++;
                traditional.set(k, item);
                if (item.elapsed >= Math.max(3, Math.min(45, Math.ceil(el.querySelector('.verse-text').textContent.split(/\s+/).length / 4)))) {
                    item.counted = true;
                    let [b, c, v] = k.split('|');
                    record({ book: b, chapter: +c, verse: +v });
                }
            }
        }
        if (Date.now() - lastSave > 15000) {
            lastSave = Date.now();
            unlock();
            save();
        }
    }, 1000);
    window.addEventListener('pagehide', save);
    await refreshStudy();
    settings();
    show('home');
    return {
        settings,
        flush: save,
        exportBackup,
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
        resetReader: () => traditional.clear()
    };
}
