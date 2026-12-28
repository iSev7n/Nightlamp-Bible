import {setupTour} from './tour.js';
import { setupSelectPickers } from './select-picker.js';
import { APP_ENV } from './environment.js';
import { normalizeReaderPosition, readReaderPosition, writeReaderPosition, visibleReaderPosition, restoreReaderPosition } from './reader-position.js';
import { setupUpdates } from './updates.js';
import { audio, audioDefaults, setupAudio } from './audio.js';
import { setupSettingsMenu, showSettingsPage } from './settings-menu.js';
import { timestampLabel, highlightDate, shareReaderVerse, speakVerse, markSpeech } from './refinement.js';
import {openStudyLibrary, setupStudyLibrary, renderPassageNotes} from "./study-library.js";
import { setupCredits } from './source-credits.js';
import { setupOriginalLanguage, openOriginalStudio } from './original-language.js';
import { setupDesign } from './design-system.js';
import { COLORS, PALETTE, ICON_COLORS, DEFAULT_LABELS, paletteFavorites, normalizeFavorites, setPalettePreferences, chooseHighlight } from "./highlight-colors.js";
import { wordStudyPatch, highlightColorsFor, wordActions, renderWordText, openInlineHighlight, closeInlineHighlight, waitInlineSave } from "./word-study.js";
import { TRANSLATIONS, translationStore } from "./translations.js";
/**
 * app.js
 * =============================================================================
 * 
 * What this file does:
 * - Initializes the app (DB, settings, service worker, UI)
 * - Loads Bible text (offline / imported XML in IndexedDB)
 * - Renders chapters + handles verse selection
 * - Manages verse styling (highlight, bold, underline, verse bookmark)
 * - Provides Notes (per-verse notes modal + Notes tab list)
 * - Provides Bookmarks (chapter bookmarks + verse bookmarks + highlights list)
 * - Provides Search (sidebar search + results overlay)
 * - Provides Timeline (quick jump eras)
 *
 * Fixes included (without changing features):
 * - Implements createDialog() locally (avoids missing import)
 * - Adds toast() helper (was referenced but not defined)
 * - Organizes code into numbered sections for easy maintenance
 *
 * =============================================================================
 * SECTION MAP
 * =============================================================================
 *  1) CONFIG / CONSTANTS
 *  2) STATE
 *  3) DOM HELPERS (never crash)
 *  4) DIALOG + TOAST (createDialog + toast)
 *  5) HIGHLIGHT LABEL HELPERS
 *  6) MAIN TABS
 *  7) TIMELINE
 *  8) SERVICE WORKER + INSTALL
 *  9) SIDEBAR (Explorer/Search) + RESPONSIVE
 * 10) THEME + APPEARANCE
 * 11) HIGHLIGHT LABELS (Smart Highlights)
 * 12) SETTINGS + TRANSLATIONS
 * 13) IMPORTS (KJV + other translations)
 * 14) BOOK/CHAPTER/VERSE SELECTS
 * 15) CHAPTER LOADING + VERSE SELECTION
 * 16) READER NAV (Prev/Next)
 * 17) SIDEBAR "GO" (jump to verse)
 * 18) OVERLAY (Search/Dive Deeper)
 * 19) NOTES MODAL (📝)
 * 20) VERSE ACTIONS (style upsert)
 * 21) VERSE TOOLBAR (bold, underline, bookmark, highlight, notes, help)
 * 22) NOTES LIST (Notes tab)
 * 23) BOOKMARKS (Bookmarks tab)
 * 24) SEARCH (Sidebar Search pane)
 * 25) QUICK TOOLS (Bookmark chapter, Copy chapter)
 * 26) BOOT (init)
 * =============================================================================
 */

import { initJourney } from "./journey.js";
import { toast } from "./notifications.js";
let journey;
let initialReadProgress = {};
const isVerseRead = key => journey ? journey.isRead(key) : Boolean(initialReadProgress[key]);
import { openDb, stores, countStore, searchTextCursor, getOne } from "./db.js";
import {
  getChapterKJV,
  getChapterNIV,
  getChapterOffline,
  toggleBookmark,
  listBookmarks,
  getStylesForChapter,
  migrateSharedStudy,
  listAllStyles,
  listNotes,
  verseStyleKey,
  saveVerseStyle,
  saveSetting,
  loadSetting,
  getDiveCrossrefs,
  getDiveExplain,
  getDiveTags,
} from "./providers.js";
import { setNetStatus, renderVerses, renderOverlayList } from "./ui.js";
import { importBibleFromXML } from "./importKJV.js";

/* =============================================================================
 * 1) CONFIG / CONSTANTS
 * ============================================================================= */

const NIV_CONFIG = { proxyBaseUrl: "https://YOUR-DOMAIN.com/api", token: "" };

// Canonical book names (must match importKJV.js mapping)
const BOOKS = [
  "Genesis","Exodus","Leviticus","Numbers","Deuteronomy",
  "Joshua","Judges","Ruth","1 Samuel","2 Samuel",
  "1 Kings","2 Kings","1 Chronicles","2 Chronicles",
  "Ezra","Nehemiah","Esther","Job","Psalms","Proverbs",
  "Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations",
  "Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah",
  "Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi",
  "Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians",
  "Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians",
  "1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter",
  "1 John","2 John","3 John","Jude","Revelation"
];

const CHAPTER_COUNTS = {
  "Genesis":50,"Exodus":40,"Leviticus":27,"Numbers":36,"Deuteronomy":34,
  "Joshua":24,"Judges":21,"Ruth":4,"1 Samuel":31,"2 Samuel":24,
  "1 Kings":22,"2 Kings":25,"1 Chronicles":29,"2 Chronicles":36,
  "Ezra":10,"Nehemiah":13,"Esther":10,"Job":42,"Psalms":150,"Proverbs":31,
  "Ecclesiastes":12,"Song of Solomon":8,"Isaiah":66,"Jeremiah":52,"Lamentations":5,
  "Ezekiel":48,"Daniel":12,"Hosea":14,"Joel":3,"Amos":9,"Obadiah":1,"Jonah":4,"Micah":7,
  "Nahum":3,"Habakkuk":3,"Zephaniah":3,"Haggai":2,"Zechariah":14,"Malachi":4,
  "Matthew":28,"Mark":16,"Luke":24,"John":21,"Acts":28,"Romans":16,"1 Corinthians":16,"2 Corinthians":13,
  "Galatians":6,"Ephesians":6,"Philippians":4,"Colossians":4,"1 Thessalonians":5,"2 Thessalonians":3,
  "1 Timothy":6,"2 Timothy":4,"Titus":3,"Philemon":1,"Hebrews":13,"James":5,"1 Peter":5,"2 Peter":3,
  "1 John":5,"2 John":1,"3 John":1,"Jude":1,"Revelation":22
};



/* ------------------------------ Timeline Data ------------------------------ */

const TIMELINE_ERAS = [
  {
    id: "creation",
    title: "Creation & Early World",
    subtitle: "Beginnings, fall, flood, and the nations",
    anchors: [
      { book: "Genesis", chapter: 1, label: "Gen 1" },
      { book: "Genesis", chapter: 3, label: "Gen 3" },
      { book: "Genesis", chapter: 6, label: "Gen 6" },
      { book: "Genesis", chapter: 11, label: "Gen 11" }
    ]
  },
  {
    id: "patriarchs",
    title: "Patriarchs",
    subtitle: "Abraham, Isaac, Jacob, and Joseph",
    anchors: [
      { book: "Genesis", chapter: 12, label: "Gen 12" },
      { book: "Genesis", chapter: 22, label: "Gen 22" },
      { book: "Genesis", chapter: 28, label: "Gen 28" },
      { book: "Genesis", chapter: 37, label: "Gen 37" }
    ]
  },
  {
    id: "exodus",
    title: "Exodus & Covenant",
    subtitle: "Deliverance, law, and worship",
    anchors: [
      { book: "Exodus", chapter: 3, label: "Ex 3" },
      { book: "Exodus", chapter: 12, label: "Ex 12" },
      { book: "Exodus", chapter: 20, label: "Ex 20" },
      { book: "Leviticus", chapter: 16, label: "Lev 16" }
    ]
  },
  {
    id: "kings",
    title: "Kings & Kingdom",
    subtitle: "United kingdom and the divided kingdoms",
    anchors: [
      { book: "1 Samuel", chapter: 16, label: "1Sa 16" },
      { book: "2 Samuel", chapter: 7, label: "2Sa 7" },
      { book: "1 Kings", chapter: 8, label: "1Ki 8" },
      { book: "2 Kings", chapter: 17, label: "2Ki 17" }
    ]
  },
  {
    id: "exile",
    title: "Exile & Return",
    subtitle: "Judgment, hope, and restoration",
    anchors: [
      { book: "Daniel", chapter: 6, label: "Dan 6" },
      { book: "Isaiah", chapter: 53, label: "Isa 53" },
      { book: "Ezra", chapter: 1, label: "Ezra 1" },
      { book: "Nehemiah", chapter: 8, label: "Neh 8" }
    ]
  },
  {
    id: "gospels",
    title: "Gospels",
    subtitle: "Life, teaching, death, and resurrection of Jesus",
    anchors: [
      { book: "Matthew", chapter: 5, label: "Mt 5" },
      { book: "Mark", chapter: 15, label: "Mk 15" },
      { book: "Luke", chapter: 24, label: "Lk 24" },
      { book: "John", chapter: 1, label: "Jn 1" }
    ]
  },
  {
    id: "church",
    title: "Early Church",
    subtitle: "Acts and the letters",
    anchors: [
      { book: "Acts", chapter: 2, label: "Acts 2" },
      { book: "Romans", chapter: 8, label: "Rom 8" },
      { book: "1 Corinthians", chapter: 13, label: "1Co 13" },
      { book: "Revelation", chapter: 21, label: "Rev 21" }
    ]
  }
];

/* ------------------------------ Smart Highlights ------------------------------ */

const DEFAULT_HL_LABELS = DEFAULT_LABELS;

/* =============================================================================
 * 2) STATE
 * ============================================================================= */

const state = {
  db: null,
  translation: "KJV",
  book: "Genesis",
  chapter: 1,
  verses: [],
  stylesMap: new Map(),
  selected: null,
  selectedKey: "",
  notesFilter: "recent",

  // Smart Highlights
  highlightFilter: "all",
  hlLabels: { ...DEFAULT_HL_LABELS }
};

/* =============================================================================
 * 3) DOM HELPERS (never crash)
 * ============================================================================= */

const $ = (id) => document.getElementById(id);

const on = (id, evt, fn) => {
  const el = $(id);
  if (!el) return false;
  el.addEventListener(evt, fn);
  return true;
};

/* =============================================================================
 * 4) DIALOG + TOAST (fixes missing createDialog + missing toast())
 * ============================================================================= */

/**
 * Uses the existing #appDialog markup in index.html.
 * Provides: dialog.show({title,message,actions?}), dialog.hide()
 */
function createDialog() {
  const root = $("appDialog");
  const titleEl = $("dialogTitle");
  const msgEl = $("dialogMsg");
  const actionsEl = $("dialogActions");
  const okBtn = $("dialogOkBtn");
  const closeBtn = $("dialogCloseBtn");

  const hide = () => {
    if (root) root.hidden = true;
  };

  const show = ({ title = "Notice", message = "", actions = null } = {}) => {
    if (!root || !titleEl || !msgEl) {
      // Fallback: never crash if dialog markup missing
      console.log("[Dialog]", title, message);
      return;
    }

    titleEl.textContent = title;
    msgEl.textContent = message;

    // Default OK action
    if (actionsEl) {
      actionsEl.innerHTML = "";

      if (Array.isArray(actions) && actions.length) {
        for (const a of actions) {
          const b = document.createElement("button");
          b.className = a.primary ? "btn primary" : "btn";
          b.textContent = a.text || "OK";
          b.addEventListener("click", () => {
            try { a.onClick?.(); } finally { hide(); }
          });
          actionsEl.appendChild(b);
        }
      } else {
        // Standard OK button
        const b = document.createElement("button");
        b.className = "btn primary";
        b.textContent = "OK";
        b.addEventListener("click", hide);
        actionsEl.appendChild(b);
      }
    }

    root.hidden = false;
  };

  // Close wiring
  if (closeBtn) closeBtn.addEventListener("click", hide);
  if (okBtn) okBtn.addEventListener("click", hide);

  if (root) {
    root.addEventListener("click", (e) => {
      if (e.target === root) hide();
    });
  }

  return { show, hide };
}

/**
 * Lightweight toast (non-blocking).
 * If toast container doesn't exist, it creates one (minimal UI impact).
 */

let dialog = null;

function popupMessage(title, message) {
  dialog?.show({ title: title || "Notice", message: message || "" });
}

function ensureSelected() {
  if (!state.selected) {
    dialog?.show({ title: "Select a Verse", message: "Select a verse first." });
    return false;
  }
  return true;
}

function updateSelectionChip() {
  const chip = $("selChip");
  if (!chip) return;
  chip.textContent = state.selected
    ? `${state.book} ${state.chapter}:${state.selected.verse}`
    : "No verse selected";
}

/* =============================================================================
 * 5) HIGHLIGHT LABEL HELPERS
 * ============================================================================= */

function hlLabel(color) {
  const c = String(color || "").toLowerCase();
  return state.hlLabels[c] || DEFAULT_HL_LABELS[c] || c || "";
}

/* =============================================================================
 * 6) MAIN TABS
 * ============================================================================= */

let readerPosition = null, readerLoading = false, readerRequest = 0;
function readerVisible(){return document.body.classList.contains('nl-bible') && !$('panelReader')?.hidden;}
function persistReaderPosition(position){
  readerPosition=position;
  try {writeReaderPosition(localStorage,position);} catch {}
}
function captureReaderPosition(){
  if(readerLoading || !readerVisible())return readerPosition;
  const position=visibleReaderPosition($('verses'),state.book,state.chapter);
  if(position)persistReaderPosition(position);
  return readerPosition;
}
function applyReaderPosition(){
  if(readerLoading || !readerVisible() || !readerPosition)return;
  restoreReaderPosition($('verses'),readerPosition);
}
function setupReaderPosition(){
  $('verses')?.addEventListener('scroll',captureReaderPosition,{passive:true});
  window.addEventListener('pagehide',captureReaderPosition);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)captureReaderPosition();});
}
async function importReaderPosition(value){
  const position=normalizeReaderPosition(value,CHAPTER_COUNTS);
  if(!position)return;
  persistReaderPosition(position);
  await openChapter(position.book,position.chapter,false,position);
}

let collectionTab = "notes";
function setMainTab(name) {
  if(name==="collection")name=collectionTab;
  if(["notes","bookmarks","highlights"].includes(name))collectionTab=name;
  closeInlineHighlight();
  if(name!=="reader")captureReaderPosition();
  if(name!=="reader")audio.stop();
  const r = name === "reader";
  const n = name === "notes";
  const b = name === "bookmarks";
  const h = name === "highlights";
  const s = name === "study";
  const collection = n || b || h;
  document.body.classList.toggle("nl-reader-view", r);
  $("collectionTabs").hidden=!collection;
  $("tabCollection").classList.toggle("active",collection);
  $("tabCollection").setAttribute("aria-selected",String(collection));

  if ($("panelReader")) $("panelReader").hidden = !r;
  if ($("panelNotes")) $("panelNotes").hidden = !n;
  if ($("panelBookmarks")) $("panelBookmarks").hidden = !b;
  if ($("panelHighlights")) $("panelHighlights").hidden = !h;
  if ($("tabHighlights")) { $("tabHighlights").classList.toggle("active", h); $("tabHighlights").setAttribute("aria-selected", String(h)); }
  if ($("panelStudy")) $("panelStudy").hidden = !s;

  if ($("tabReader")) $("tabReader").classList.toggle("active", r);
  if ($("tabNotes")) $("tabNotes").classList.toggle("active", n);
  if ($("tabBookmarks")) $("tabBookmarks").classList.toggle("active", b);
  if ($("tabStudy")) $("tabStudy").classList.toggle("active", s);

  if ($("tabReader")) $("tabReader").setAttribute("aria-selected", r ? "true" : "false");
  if ($("tabNotes")) $("tabNotes").setAttribute("aria-selected", n ? "true" : "false");
  if ($("tabBookmarks")) $("tabBookmarks").setAttribute("aria-selected", b ? "true" : "false");
  if ($("tabStudy")) $("tabStudy").setAttribute("aria-selected", s ? "true" : "false");

  if (n && $("notesListMain")) refreshNotesListInto($("notesListMain"));
  if (b && $("bookmarksListMain")) renderVerseBookmarksOnlyInto($("bookmarksListMain"));
  if (h) { populateHighlightFilterUI(); renderHighlightsOnlyInto($("highlightsListMain")); }
  if (s) mountStudyPage();
  if (r) applyReaderPosition();
}

function wireMainTabs() {
  on("tabReader", "click", () => setMainTab("reader"));
  on("tabCollection", "click", () => setMainTab("collection"));
  on("tabNotes", "click", () => setMainTab("notes"));
  on("tabBookmarks", "click", () => setMainTab("bookmarks"));
  on("tabHighlights", "click", () => setMainTab("highlights"));
  on("tabStudy", "click", () => setMainTab("study"));
}

function mountStudyPage(preserveStudy=false) {
  const mount = $("studyLibraryMain");
  if (!mount) return;
  const selected = state.selected || state.verses[0];
  const key = `${state.translation}|${state.book}|${state.chapter}|${selected?.verse || 1}`;
  if (mount.dataset.reference === key && mount.firstElementChild) return;
  const previous=preserveStudy?{
    book:mount.querySelector('.sl-book-select')?.selectedOptions[0]?.textContent,
    chapter:Number(mount.querySelector('[aria-label="Chapter"]')?.value),
    verse:Number(mount.querySelector('[aria-label="Verse"]')?.value),
    mode:mount.querySelector('.sl-tabs [aria-pressed="true"]')?.dataset.mode,
    query:mount.querySelector('[aria-label="Dictionary search"]')?.value
  }:null;
  mount.dataset.reference = key;
  openStudyLibrary({book:previous?.book||state.book, chapter:previous?.chapter||state.chapter, verse:previous?.verse||selected?.verse||1,
    mode:previous?.mode,query:previous?.query,
    translation:state.translation, text:preserveStudy?"":selected?.text || "",
    getChapter:(book,chapter)=>getChapterOffline(state.db,state.translation,book,chapter),
    openVerse:async (b,c,v)=>{setMainTab("reader");state.book=b;populateChapters();await openChapter(b,c);let row=state.verses.find(x=>x.verse===v);if(row){selectVerse(row);document.querySelector(`[data-key="${b}|${c}|${v}"]`)?.scrollIntoView({block:"center"});}},
    getText:async (book, chapter, verse) => {
      const rows = await getChapterOffline(state.db, state.translation, book, chapter);
      return rows.find(row => Number(row.verse) === Number(verse))?.text || "";
    }
  }, mount);
}

/* =============================================================================
 * 7) TIMELINE
 * ============================================================================= */

function renderTimelineInto(targetEl) {
  if (!targetEl) return;
  targetEl.innerHTML = "";

  for (const era of TIMELINE_ERAS) {
    const card = document.createElement("div");
    card.className = "t-era";

    const t = document.createElement("div");
    t.className = "t-era-title";
    t.textContent = era.title;

    const s = document.createElement("div");
    s.className = "t-era-sub";
    s.textContent = era.subtitle;

    const chips = document.createElement("div");
    chips.className = "t-chips";

    for (const a of era.anchors) {
      const chip = document.createElement("button");
      chip.className = "t-chip";
      chip.textContent = a.label;
      chip.addEventListener("click", async (e) => {
        e.stopPropagation();
        setMainTab("reader");
        await openChapter(a.book, a.chapter);
        if (isMobileLayout()) document.body.classList.remove("sidebar-drawer-open");
      });
      chips.appendChild(chip);
    }

    card.appendChild(t);
    card.appendChild(s);
    card.appendChild(chips);
    targetEl.appendChild(card);
  }
}

/* =============================================================================
 * 8) SERVICE WORKER + INSTALL
 * ============================================================================= */

async function registerServiceWorker() {
  if(globalThis.NightlampNative)return;
  if (!("serviceWorker" in navigator)) return;
  try { const localStaging = APP_ENV === "staging" && !/\/Nightlamp-Bible-Staging(?:\/|$)/i.test(location.pathname); const workerUrl = localStaging ? "./sw.js?channel=staging" : "./sw.js"; return await navigator.serviceWorker.register(workerUrl, {updateViaCache:"none"}); }
  catch(e) { console.warn("Nightlamp service worker registration failed",e); }
}

function setupInstallButton() {
  let deferredPrompt = null;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if ($("installBtn")) $("installBtn").hidden = false;
  });

  on("installBtn", "click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    if ($("installBtn")) $("installBtn").hidden = true;
  });
}

/* =============================================================================
 * 9) SIDEBAR (Explorer/Search) + RESPONSIVE
 * ============================================================================= */

function isMobileLayout() {
  return window.matchMedia("(max-width: 900px)").matches;
}

function setPane(name) {
  if ($("actExplorer")) $("actExplorer").classList.toggle("active", name === "explorer");
  if ($("actSearch")) $("actSearch").classList.toggle("active", name === "search");
  if ($("paneExplorer")) $("paneExplorer").hidden = name !== "explorer";
  if ($("paneSearch")) $("paneSearch").hidden = name !== "search";
}

function setupActivityBar() {
  const modal = $("nl-search-dialog");
  on("actSearch", "click", () => { $("paneSearch").hidden=false; modal.showModal(); $("searchInput").focus(); });
  on("nl-search-close", "click", () => modal.close());
  on("searchInput", "keydown", e => { if(e.key === "Enter") { e.preventDefault(); $("searchBtn").click(); } });
}

async function toggleSidebar() {
  if (isMobileLayout()) {
    const open = document.body.classList.toggle("sidebar-drawer-open");
    await saveSetting(state.db, "drawerOpen", open ? "1" : "0");
    return;
  }
  const hidden = document.body.classList.toggle("sidebar-hidden");
  await saveSetting(state.db, "sidebarHidden", hidden ? "1" : "0");
}

function setupSidebarCollapse() {
  on("collapseSidebarBtn", "click", toggleSidebar);

  // Click outside drawer closes it on mobile
  document.addEventListener("click", (e) => {
    if (!isMobileLayout()) return;
    if (!document.body.classList.contains("sidebar-drawer-open")) return;

    const sidebar = $("sidebar");
    const activity = document.querySelector(".activitybar");
    const toggle = $("collapseSidebarBtn");
    if (!sidebar || !activity || !toggle) return;

    const clickedInsideSidebar = sidebar.contains(e.target);
    const clickedActivity = activity.contains(e.target);
    const clickedToggle = toggle.contains(e.target);

    if (!clickedInsideSidebar && !clickedActivity && !clickedToggle) {
      document.body.classList.remove("sidebar-drawer-open");
      saveSetting(state.db, "drawerOpen", "0");
    }
  }, true);
}

async function restoreSidebarState() {
  const v = await loadSetting(state.db, "sidebarHidden");
  if (v === "1") document.body.classList.add("sidebar-hidden");

  const d = await loadSetting(state.db, "drawerOpen");
  if (d === "1") document.body.classList.add("sidebar-drawer-open");
}

/* =============================================================================
 * 10) THEME + APPEARANCE
 * ============================================================================= */

async function setupTheme() {
  const saved = await loadSetting(state.db, "theme");
  if (saved) document.documentElement.dataset.theme = saved;

  const current = document.documentElement.dataset.theme || "dark";
  if ($("themeBtn")) $("themeBtn").textContent = current === "dark" ? "🌙" : "☀️";

  on("themeBtn", "click", async () => {
    const cur = document.documentElement.dataset.theme || "dark";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    if ($("themeBtn")) $("themeBtn").textContent = next === "dark" ? "🌙" : "☀️";
    await saveSetting(state.db, "theme", next);
  });
}

function accentForVariant(v) {
  switch (v) {
    case "purple": return "#7c5cff";
    case "green": return "#2bb673";
    case "amber": return "#f2b233";
    case "rose": return "#ff4d6d";
    case "blue":
    default: return "#007acc";
  }
}

function applyAccentVariant(variant) {
  document.documentElement.style.setProperty("--accent", accentForVariant(variant));
}

function applyReaderFontSize(px) {
  const safe = Math.max(10, Math.min(30, Number(px) || 14));
  document.documentElement.style.setProperty("--reader-font-size", `${safe}px`);
}

async function restoreAppearanceSettings() {
  const variant = (await loadSetting(state.db, "themeVariant")) || "blue";
  const fontPx = (await loadSetting(state.db, "readerFontPx")) || "14";

  applyAccentVariant(variant);
  applyReaderFontSize(fontPx);

  if ($("themeVariantSelect")) $("themeVariantSelect").value = variant;
  if ($("fontSizeSelect")) $("fontSizeSelect").value = String(fontPx);
}

/* =============================================================================
 * 11) HIGHLIGHT LABELS (Smart Highlights)
 * ============================================================================= */

async function loadHighlightLabels() {
  state.hlLabels={...DEFAULT_HL_LABELS};
  for(const k of COLORS){const v=await loadSetting(state.db,`hlLabel_${k}`);if(typeof v==='string'&&v.trim())state.hlLabels[k]=v;}
  setPalettePreferences(await loadSetting(state.db,'highlight-favorites'),state.hlLabels);
}
function populateHighlightLabelsUI(){
  const host=$('studyColorsSettings');if(!host)return;host.replaceChildren();
  for(const c of PALETTE){const row=document.createElement('div');row.className='study-setting-row';
    const sw=document.createElement('span');sw.className='study-swatch ws-color-'+c.id;sw.setAttribute('aria-hidden','true');
    const label=document.createElement('label');label.textContent=c.name;const input=document.createElement('input');input.className='input';input.maxLength=60;input.dataset.studyLabel=c.id;input.value=hlLabel(c.id);label.append(input);
    const fav=document.createElement('label');fav.className='study-favorite';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.dataset.studyFavorite=c.id;checkbox.checked=paletteFavorites().includes(c.id);checkbox.addEventListener('change',()=>{if(host.querySelectorAll('[data-study-favorite]:checked').length>5){checkbox.checked=false;toast('Choose up to five favorite colors');}});fav.append(checkbox,document.createTextNode(' Favorite'));row.append(sw,label,fav);host.append(row);}
}
async function saveHighlightLabelsFromUI(){
  for(const el of document.querySelectorAll('[data-study-label]')){const k=el.dataset.studyLabel;state.hlLabels[k]=el.value.trim()||DEFAULT_LABELS[k];await saveSetting(state.db,`hlLabel_${k}`,state.hlLabels[k]);}
  const f=normalizeFavorites([...document.querySelectorAll('[data-study-favorite]:checked')].map(el=>el.dataset.studyFavorite));await saveSetting(state.db,'highlight-favorites',f);setPalettePreferences(f,state.hlLabels);
}
async function resetHighlightLabels(){state.hlLabels={...DEFAULT_HL_LABELS};for(const k of COLORS)await saveSetting(state.db,`hlLabel_${k}`,state.hlLabels[k]);await saveSetting(state.db,'highlight-favorites',COLORS.slice(0,5));setPalettePreferences(null,state.hlLabels);populateHighlightLabelsUI();}
function populateHighlightFilterUI(){const sel=$('hlFilterSelect');if(!sel)return;sel.replaceChildren(new Option('All highlight types','all'));for(const c of PALETTE)sel.add(new Option(`${c.name} · ${hlLabel(c.id)}`,c.id));sel.value=state.highlightFilter||'all';}

/* =============================================================================
 * 12) SETTINGS + TRANSLATIONS
 * ============================================================================= */

function openSettings() { if ($("settingsModal")) { audio.stop(); showSettingsPage(); $("settingsModal").hidden = false; } }
function closeSettings() { if (audio.session?.preview) audio.stop(); if ($("settingsModal")) {
    document.querySelectorAll("dialog.nl-select-picker[open]").forEach(d=>d.close());
    if ($("settingsModal").contains(document.activeElement)) document.activeElement.blur();
    $("settingsModal").hidden = true;
    document.body.classList.remove("sidebar-drawer-open");
    requestAnimationFrame(()=>window.dispatchEvent(new Event("resize")));
  } }

function translationMeta(id) {
  return TRANSLATIONS.find(t => t.id === id) || TRANSLATIONS[0];
}

async function updateBottomBarForTranslation() {
  const meta = translationMeta(state.translation);

  if ($("sbTranslation")) $("sbTranslation").textContent = meta.id;
  if ($("sbMode")) $("sbMode").textContent = meta.mode || "Offline";

  try {
    const storeName = meta.store ? meta.store() : "";
    const count = storeName ? await countStore(state.db, storeName) : 0;
    if ($("dbStatus")) {
      $("dbStatus").textContent = storeName
        ? `${storeName} (${count.toLocaleString()} verses)`
        : "IndexedDB ready";
    }
  } catch {
    // ignore
  }
}

const translationSelectors = ["translationSelect", "quickTranslationSelect"];
let translationSwitching = false;
function syncTranslationSelectors() {
  for (const id of translationSelectors) {
    const sel = $(id);
    if (sel) { sel.value = state.translation; sel.disabled = translationSwitching; }
  }
  if ($("quickTranslationLabel")) $("quickTranslationLabel").textContent = state.translation;
  $("quickTranslationBox")?.setAttribute("aria-busy", String(translationSwitching));
}
function populateTranslationSelect() {
  const languages = [...new Set(TRANSLATIONS.map(t => t.language))];
  for (const id of translationSelectors) {
    const sel = $(id);
    if (!sel) continue;
    sel.innerHTML = languages.map(language => `<optgroup label="${language}">${TRANSLATIONS.filter(t => t.language === language).map(t => `<option value="${t.id}">${t.id}</option>`).join("")}</optgroup>`).join("");
    sel.addEventListener("change", () => requestTranslation(sel.value));
  }
  syncTranslationSelectors();
}
async function requestTranslation(next) {
  if (translationSwitching || next === state.translation || !TRANSLATIONS.some(t => t.id === next)) {
    syncTranslationSelectors(); return;
  }
  translationSwitching = true;
  syncTranslationSelectors();
  try {
    await setTranslation(next);
  } catch (error) {
    console.error(error);
    dialog?.show({title: "Translation unavailable", message: "Connect to the internet to download this Bible, or try again. Your study data is unchanged."});
  } finally {
    translationSwitching = false;
    syncTranslationSelectors();
  }
}

const speechTranslations = new Set(["KJV", "ESV", "NIV", "AMP", "AMPC", "ASV", "CSB", "ENGRV", "GNT", "KJVA", "NASB", "NLT", "WEB"]);
async function ensureTranslationImported(translationId) {
  const meta = translationMeta(translationId), storeName = meta.store();
  const count = await countStore(state.db, storeName);
  const annotated = speechTranslations.has(meta.id);
  const speechRevision = ["NIV", "ESV", "NLT", "NASB", "CSB"].includes(meta.id) ? 2 : 1;
  const migrationKey = `speechXmlV${speechRevision}:${meta.id}`;
  if (count > 0 && (!annotated || await loadSetting(state.db,migrationKey))) return;
  const loading = $("nl-launch-status");
  if (loading) loading.textContent = `Preparing ${meta.id} Scripture…`;
  else dialog?.show({ title: "Preparing Scripture", message: `Downloading or importing ${meta.id} for offline reading…` });
  try {
    await importBibleFromXML(meta.xml + (annotated ? `?speech=${speechRevision}` : ""), storeName, n => {
      const message = `Importing ${meta.id}… ${n.toLocaleString()} verses`;
      if (loading) loading.textContent = message;
      else if ($("dialogMsg")) $("dialogMsg").textContent = message;
      else toast(message);
    });
    if (annotated) await saveSetting(state.db,migrationKey,true);
  } catch(error) {
    if (!count) throw error;
    console.warn("Scripture annotation refresh deferred",error);
    toast("Existing Bible retained. Reconnect to update red letters.");
  } finally {
    if (loading) loading.textContent = 'Opening Scripture…';
    else dialog?.hide();
  }
}

function setTranslationHint() {
  if ($("translationHint")) {
    const meta = translationMeta(state.translation);
    $("translationHint").textContent =
      `${meta.label} is stored locally for full offline reading.`;
  }

  if ($("sbTranslation")) $("sbTranslation").textContent = state.translation;
  if ($("sbMode")) $("sbMode").textContent = "Offline";
}

async function setTranslation(t) {
  closeInlineHighlight();
  await waitInlineSave();
  audio.stop();
  await ensureTranslationImported(t);
  const position=captureReaderPosition();
  const selectedKey=state.selectedKey;
  await saveSetting(state.db, "translation", t);
  state.translation = t;

  // Legacy tabs (if they exist in older HTML)
  if ($("tabKJV")) $("tabKJV").setAttribute("aria-selected", t === "KJV" ? "true" : "false");
  if ($("tabNIV")) $("tabNIV").setAttribute("aria-selected", t === "NIV" ? "true" : "false");

  syncTranslationSelectors();

  setTranslationHint();

  await updateBottomBarForTranslation();
  await openChapter(state.book, state.chapter,false,position);
  const selected=state.verses.find(v=>`${v.book}|${v.chapter}|${v.verse}`===selectedKey);
  if(selected && !state.selectedKey)selectVerse(selected);
  journey?.translationChanged();
  if (!$("panelStudy").hidden) { $("studyLibraryMain").dataset.reference = ""; mountStudyPage(true); }
  if (!$("panelNotes").hidden) await refreshNotesListInto($("notesListMain"));
  if (!$("panelBookmarks").hidden) await renderVerseBookmarksOnlyInto($("bookmarksListMain"));
  if (!$("panelHighlights").hidden) await renderHighlightsOnlyInto($("highlightsListMain"));
}

function setupSettings() {
  setupSettingsMenu();
  on("settingsBtn", "click", () => {
    populateHighlightLabelsUI();
    journey?.settings();
    openSettings();
  });
  on("settingsCloseBtn", "click", closeSettings);
  window.nightlampBack=()=>{
    const modal=Array.from(document.querySelectorAll('dialog[open]')).pop();
    if(modal){if(!modal.matches('.nl-update-water-dialog')||!modal.querySelector('[data-water-dismiss]').hidden)modal.close();return true;}
    if(!$("settingsModal").hidden){closeSettings();return true;}
    if(document.body.classList.contains("sidebar-drawer-open")){document.body.classList.remove("sidebar-drawer-open");return true;}
    return false;
  };

  if ($("settingsModal")) {
    $("settingsModal").addEventListener("click", (e) => {
      if (e.target === $("settingsModal")) closeSettings();
    });
  }

  populateTranslationSelect();

  // Old translation tab support
  const hasOldTabs = !!$("tabKJV") || !!$("tabNIV");
  if (hasOldTabs) {
    if ($("tabKJV")) $("tabKJV").addEventListener("click", async () => requestTranslation("KJV"));
    if ($("tabNIV")) $("tabNIV").addEventListener("click", async () => requestTranslation("NIV"));
  }

  if ($("themeVariantSelect")) {
    $("themeVariantSelect").addEventListener("change", async () => {
      const v = $("themeVariantSelect").value || "blue";
      applyAccentVariant(v);
      await saveSetting(state.db, "themeVariant", v);
    });
  }

  if ($("fontSizeSelect")) {
    $("fontSizeSelect").addEventListener("change", async () => {
      const px = $("fontSizeSelect").value || "14";
      applyReaderFontSize(px);
      await saveSetting(state.db, "readerFontPx", String(px));
    });
  }

  if ($("saveHlLabelsBtn")) {
    $("saveHlLabelsBtn").addEventListener("click", async () => {
      await saveHighlightLabelsFromUI();
      populateHighlightFilterUI();
      if (!$("panelHighlights").hidden) renderHighlightsOnlyInto($("highlightsListMain"));
      dialog?.show({ title: "Saved", message: "Highlight labels saved." });
    });
  }

  if ($("resetHlLabelsBtn")) {
    $("resetHlLabelsBtn").addEventListener("click", async () => {
      await resetHighlightLabels();
      populateHighlightFilterUI();
      toast("Highlight labels reset.");
    });
  }
}

/* =============================================================================
 * 13) IMPORTS (KJV + other translations)
 * ============================================================================= */

/* =============================================================================
 * 14) BOOK/CHAPTER/VERSEx SELECTS
 * ============================================================================= */

function maxChaptersForBook(book) {
  return CHAPTER_COUNTS[book] || 50;
}

function populateBooks() {
  const html = BOOKS.map(b => `<option value="${b}">${b}</option>`).join("");

  if ($("bookSelect")) $("bookSelect").innerHTML = html;
  if ($("topBookSelect")) $("topBookSelect").innerHTML = html;

  if ($("bookSelect")) $("bookSelect").value = state.book;
  if ($("topBookSelect")) $("topBookSelect").value = state.book;

  const onBookChanged = async (value) => {
    state.book = value;
    state.chapter = 1;
    populateChapters();
    await openChapter(state.book, state.chapter);
    if (isMobileLayout()) document.body.classList.remove("sidebar-drawer-open");
  };

  if ($("bookSelect")) $("bookSelect").addEventListener("change", async () => onBookChanged($("bookSelect").value));
  if ($("topBookSelect")) $("topBookSelect").addEventListener("change", async () => onBookChanged($("topBookSelect").value));
}

function populateChapters() {
  const max = maxChaptersForBook(state.book);
  const options =
    Array.from({ length: max }, (_, i) => i + 1)
      .map(n => `<option value="${n}">${n}</option>`)
      .join("");

  if (state.chapter > max) state.chapter = max;

  if ($("chapterSelect")) $("chapterSelect").innerHTML = options;
  if ($("topChapterSelect")) $("topChapterSelect").innerHTML = options;

  if ($("chapterSelect")) $("chapterSelect").value = String(state.chapter);
  if ($("topChapterSelect")) $("topChapterSelect").value = String(state.chapter);

  const onChapterChanged = async (value) => {
    state.chapter = Number(value);
    await openChapter(state.book, state.chapter);
    if (isMobileLayout()) document.body.classList.remove("sidebar-drawer-open");
  };

  if ($("chapterSelect")) $("chapterSelect").onchange = async () => onChapterChanged($("chapterSelect").value);
  if ($("topChapterSelect")) $("topChapterSelect").onchange = async () => onChapterChanged($("topChapterSelect").value);
}

function setVerseDropdownOptions(maxVerse) {
  const el = $("verseSelect");
  if (!el) return;

  const m = Math.max(1, Number(maxVerse) || 1);
  el.innerHTML = Array.from({ length: m }, (_, i) => i + 1)
    .map(n => `<option value="${n}">${n}</option>`)
    .join("");
  el.value = "1";
}

/* =============================================================================
 * 15) CHAPTER LOADING + VERSE SELECTION
 * ============================================================================= */

function storeForSearch(translationId) {
  return translationStore(translationId) || stores().KJV_VERSES;
}

async function openChapter(book, chapter, keepAudio=false, resume=null) {
  closeInlineHighlight();
  const request=++readerRequest;
  readerLoading=true;
  const position=resume?.book===book && resume?.chapter===chapter ? resume : {book,chapter,verse:1,offset:0,updatedAt:new Date().toISOString()};
  if(!keepAudio)audio.stop();
  journey?.resetReader();
  state.book = book;
  state.chapter = chapter;

  populateChapters();
  if ($("bookSelect")) $("bookSelect").value = book;
  if ($("topBookSelect")) $("topBookSelect").value = book;
  if ($("chapterSelect")) $("chapterSelect").value = String(chapter);
  if ($("topChapterSelect")) $("topChapterSelect").value = String(chapter);

  if ($("titleBook")) $("titleBook").textContent = book;
  if ($("titleChapter")) $("titleChapter").textContent = String(chapter);

  if ($("verses")) $("verses").innerHTML = `<div class="hint">Loading chapter…</div>`;

  state.selected = null;
  state.selectedKey = "";
  updateSelectionChip();

  let verses = [];
  try {
    if (typeof getChapterOffline === "function") {
      verses = await getChapterOffline(state.db, state.translation, book, chapter);
    } else {
      // Legacy fallback path
      verses =
        state.translation === "KJV"
          ? await getChapterKJV(state.db, book, chapter)
          : await getChapterNIV(state.db, book, chapter, NIV_CONFIG);
    }
  } catch {
    if(request!==readerRequest)return;
    readerLoading=false;
    if ($("verses")) {
      $("verses").innerHTML =
        `<div class="hint">Could not load chapter. ${navigator.onLine ? "Check translation import/settings." : "You are offline."}</div>`;
    }
    return;
  }

  if(request!==readerRequest)return;
  if (!verses.length) {
    readerLoading=false;
    if ($("verses")) $("verses").innerHTML = `<div class="hint">No verses available for this chapter.</div>`;
    setVerseDropdownOptions(1);
    return;
  }

  const maxVerse = verses[verses.length - 1]?.verse || verses.length || 1;
  setVerseDropdownOptions(maxVerse);

  const stylesMap = await getStylesForChapter(state.db, state.translation, book, chapter);
  if(request!==readerRequest)return;
  state.stylesMap=stylesMap;

  const merged = verses.map(v => ({
    ...v,
    translation: state.translation,
    style: state.stylesMap.get(verseStyleKey(state.translation, v.book, v.chapter, v.verse)) || null
  }));

  state.verses = merged;

  const versesEl = $("verses");
  if (versesEl) {
    renderVerses(versesEl, merged, {
      selectedKey: state.selectedKey,
      isRead: isVerseRead,
      onSelect: (v) => selectVerse(v)
    });
  }

  persistReaderPosition(position);
  readerLoading=false;
  if(readerVisible()){
    versesEl.scrollTop=0;
    if(resume)applyReaderPosition();
    captureReaderPosition();
  }
  syncToolbarActiveStates();
}

function startReaderAudio(v){
 const p=journey?.audioPrefs()||audioDefaults;
 audio.start([v,...(p.audioChapter?state.verses.filter(x=>x.verse>v.verse):[])],state.translation,{reader:true,onVerse:row=>{
  const prefs=journey?.audioPrefs()||audioDefaults;const key=`${row.book}|${row.chapter}|${row.verse}`;
  if(prefs.follow){if(state.selectedKey!==key)closeInlineHighlight();state.selected=state.verses.find(x=>x.verse===row.verse)||row;state.selectedKey=key;updateSelectionChip();syncToolbarActiveStates();document.querySelectorAll('#verses .verse').forEach(el=>el.classList.toggle('selected',el.dataset.key===key));}
  if(prefs.autoScroll){[...document.querySelectorAll('#verses [data-key]')].find(el=>el.dataset.key===key)?.scrollIntoView({block:'center',behavior:'auto'});}
 },nextChapter:p.audioChapter?async valid=>{const b=state.book,c=state.chapter;if(c>=maxChaptersForBook(b)||!valid())return;await openChapter(b,c+1,true);if(valid()&&state.verses.length&&state.verses[0].chapter===c+1)startReaderAudio(state.verses[0]);}:null});
}
function selectVerse(v) {
  if(audio.session?.reader&&audio.session.status!=='complete'){const current=audio.session.rows[audio.session.index];if(current.verse!==v.verse){state.selected=v;state.selectedKey=`${v.book}|${v.chapter}|${v.verse}`;updateSelectionChip();syncToolbarActiveStates();document.querySelectorAll('#verses .verse').forEach(el=>el.classList.toggle('selected',el.dataset.key===state.selectedKey));startReaderAudio(v);return;}}
  const key = `${v.book}|${v.chapter}|${v.verse}`;

  if(state.selectedKey===key){state.selected=null;state.selectedKey='';}else{state.selected=state.verses.find(x=>`${x.book}|${x.chapter}|${x.verse}`===key)||v;state.selectedKey=key;}
  updateSelectionChip();
  document.querySelectorAll('#verses .verse').forEach(el=>el.classList.toggle('selected',el.dataset.key===state.selectedKey));

  syncToolbarActiveStates();
}

function syncToolbarActiveStates() {
  const st = state.selected?.style || null;
  const highlightColors = ICON_COLORS;
  const states = {
    boldBtn: !!st?.bold,
    underlineBtn: !!st?.underline,
    verseBookmarkBtn: !!st?.bookmarked,
    highlightBtn: (!!st?.color && st.color !== 'none') || highlightColorsFor(st,state.translation).length > 0
  };
  for (const [id, active] of Object.entries(states)) {
    const button = $(id);
    if (!button) continue;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  const heart = $("verseBookmarkBtn");
  if (heart) {
    const label = st?.bookmarked ? 'Remove saved verse' : 'Save verse';
    heart.title = label;
    heart.setAttribute('aria-label', label);
  }
  const pen = $("highlightBtn");
  if (pen) {
    pen.style.setProperty('--highlight-icon-color', highlightColors[st?.color] || highlightColors[highlightColorsFor(st,state.translation)[0]] || '#e6b94d');
  }
}

/* =============================================================================
 * 16) READER NAV (Prev/Next)
 * ============================================================================= */

function setupNavigation() {
  on("topPrevBtn", "click", async () => {
    state.chapter = Math.max(1, state.chapter - 1);
    if ($("chapterSelect")) $("chapterSelect").value = String(state.chapter);
    if ($("topChapterSelect")) $("topChapterSelect").value = String(state.chapter);
    await openChapter(state.book, state.chapter);
  });

  on("topNextBtn", "click", async () => {
    const max = maxChaptersForBook(state.book);
    state.chapter = Math.min(max, state.chapter + 1);
    if ($("chapterSelect")) $("chapterSelect").value = String(state.chapter);
    if ($("topChapterSelect")) $("topChapterSelect").value = String(state.chapter);
    await openChapter(state.book, state.chapter);
  });
}

/* =============================================================================
 * 17) SIDEBAR "GO" (jump to verse)
 * ============================================================================= */

function setupGoButton() {
  const go = async () => {
    const b = $("bookSelect") ? $("bookSelect").value : state.book;
    const c = $("chapterSelect") ? Number($("chapterSelect").value) : state.chapter;
    const vNum = $("verseSelect") ? Number($("verseSelect").value || 1) : 1;

    if (b !== state.book || c !== state.chapter) {
      await openChapter(b, c);
    }

    const verse = state.verses.find(v => v.verse === vNum) || null;
    if (verse) {
      selectVerse(verse);
      const el = document.querySelector(`[data-key="${state.selectedKey}"]`);
      if (el) el.scrollIntoView({ behavior: "auto", block: "center" });
    }
  };

  on("goBtn", "click", go);

  ["bookSelect", "chapterSelect", "verseSelect"].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter") go();
    });
  });
}

/* =============================================================================
 * 18) OVERLAY (Search/Dive Deeper)
 * ============================================================================= */

function openOverlay(title) {
  if ($("overlayBody")) $("overlayBody")._diveToken=null;
  if ($("overlayTitle")) $("overlayTitle").textContent = title;
  if ($("resultsOverlay")) $("resultsOverlay").hidden = false;
}

function closeOverlay() {
  if ($("overlayBody")) $("overlayBody")._diveToken=null;
  if ($("resultsOverlay")) $("resultsOverlay").hidden = true;
  if ($("overlayBody")) $("overlayBody").innerHTML = "";
}

function setupOverlayClose() {
  on("overlayCloseBtn", "click", closeOverlay);
  if ($("resultsOverlay")) {
    $("resultsOverlay").addEventListener("click", (e) => {
      if (e.target === $("resultsOverlay")) closeOverlay();
    });
  }
}

/* ------------------------------ Dive Deeper (?) ------------------------------ */

function openDiveDeeperForSelected(){
  if (!state.selected) {
    popupMessage("No Verse Selected", "Select a verse first.");
    return;
  }

  const v = state.selected;
  openOverlay("Dive Deeper");

  const body = $("overlayBody");
  if (!body) return;
  body.innerHTML = "";
  const diveToken=Symbol();body._diveToken=diveToken;

  // Helper to add a standard card
  const addCard = (title, contentNode) => {
    if(body._diveToken!==diveToken || $("resultsOverlay").hidden)return;
    const card = document.createElement("div");
    card.className = "list-item dive-card";

    const t = document.createElement("div");
    t.className = "list-title";
    t.textContent = title;

    const s = document.createElement("div");
    s.className = "list-sub";
    if (typeof contentNode === "string") {
      s.textContent = contentNode;
    } else {
      s.appendChild(contentNode);
    }

    card.appendChild(t);
    card.appendChild(s);
    body.appendChild(card);
  };

  // 1) Header: selected verse
  {
    const wrap = document.createElement("div");

    const title = document.createElement("div");
    title.style.fontWeight = "900";
    title.textContent = `${state.translation} · ${v.book} ${v.chapter}:${v.verse}`;

    const verseText = document.createElement("div");
    verseText.style.marginTop = "6px";
    verseText.textContent = v.text;

    wrap.appendChild(title);
    wrap.appendChild(verseText);

    addCard("Selected Verse", wrap);
  }

  const libraryButton = document.createElement("button");
  libraryButton.className = "btn";
  libraryButton.textContent = "Study Library · Notes & Dictionary";
  libraryButton.onclick = () => openStudyLibrary({...v,translation:state.translation,getChapter:(b,c)=>getChapterOffline(state.db,state.translation,b,c)});
  const studyActions=document.createElement('div');studyActions.className='dive-actions';studyActions.append(libraryButton);
  const originalButton=document.createElement('button');originalButton.className='btn';originalButton.textContent='Original language';originalButton.onclick=()=>openOriginalStudio({...v,translation:state.translation,word:'',verseText:v.text});studyActions.append(originalButton);body.append(studyActions);
  const passage=document.createElement('div');passage.className='dive-passage';addCard('Passage studies',passage);renderPassageNotes(passage,v);

  // 2) Context (automatic): previous + next in the same chapter
  {
    const prev = state.verses.find(x => x.verse === v.verse - 1) || null;
    const next = state.verses.find(x => x.verse === v.verse + 1) || null;

    const wrap = document.createElement("div");

    const mkLine = (label, item) => {
      const line = document.createElement("div");
      line.style.marginTop = "8px";
      if (!item) {
        line.textContent = `${label}: (none)`;
        return line;
      }
      line.textContent = `${label} (${item.verse}): ${item.text}`;
      return line;
    };

    wrap.appendChild(mkLine("Previous", prev));
    wrap.appendChild(mkLine("Next", next));

    addCard("Context (Nearby Verses)", wrap);
  }

  // 3) Tags/Themes (starter pack)
  (async () => {
    const tags = await getDiveTags(v.book, v.chapter, v.verse);

    if (tags && tags.length) {
      const wrap = document.createElement("div");
      wrap.textContent = tags.join(" • ");
      addCard("Themes", wrap);
    }

    // 4) Study Helper (starter pack)
    const explain = await getDiveExplain(v.book, v.chapter, v.verse);
    if (explain) {
      const wrap = document.createElement("div");

      if (explain.plain) {
        const p = document.createElement("div");
        p.textContent = explain.plain;
        wrap.appendChild(p);
      }

      if (Array.isArray(explain.points) && explain.points.length) {
        const ul = document.createElement("ul");
        ul.style.margin = "10px 0 0 18px";
        for (const pt of explain.points) {
          const li = document.createElement("li");
          li.textContent = pt;
          ul.appendChild(li);
        }
        wrap.appendChild(ul);
      }

      if (Array.isArray(explain.questions) && explain.questions.length) {
        const qTitle = document.createElement("div");
        qTitle.style.marginTop = "10px";
        qTitle.style.fontWeight = "900";
        qTitle.textContent = "Reflection";
        wrap.appendChild(qTitle);

        const ul = document.createElement("ul");
        ul.style.margin = "8px 0 0 18px";
        for (const q of explain.questions) {
          const li = document.createElement("li");
          li.textContent = q;
          ul.appendChild(li);
        }
        wrap.appendChild(ul);
      }

      addCard("Study Helper", wrap);
    }

    // 5) Related verses (starter pack) - clickable
    const refs = await getDiveCrossrefs(v.book, v.chapter, v.verse);
    if (refs && refs.length) {
      const wrap = document.createElement("div");

      for (const r of refs) {
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.gap = "10px";
        row.style.alignItems = "center";
        row.style.marginTop = "10px";
        row.style.flexWrap = "wrap";

        const label = document.createElement("div");
        label.style.fontWeight = "900";
        label.textContent = `${r.book} ${r.chapter}:${r.verse}`;

        const note = document.createElement("div");
        note.style.opacity = ".9";
        note.textContent = r.note || "";

        const btn = document.createElement("button");
        btn.className = "btn";
        btn.textContent = "Open";
        btn.addEventListener("click", async () => {
          closeOverlay();
          setMainTab("reader");
          await openChapter(r.book, r.chapter);

          const vv = state.verses.find(x => x.verse === Number(r.verse));
          if (vv) {
            selectVerse(vv);
            const el = document.querySelector(`[data-key="${state.selectedKey}"]`);
            if (el) el.scrollIntoView({ behavior: "auto", block: "center" });
          }
        });

        row.appendChild(label);
        if (r.note) row.appendChild(note);
        row.appendChild(btn);

        wrap.appendChild(row);
      }

      addCard("Related Verses", wrap);
    } else {
      addCard("Related Verses", "No cross references for this verse yet.");
    }
  })();
}

/* =============================================================================
 * 19) NOTES MODAL (📝)
 * ============================================================================= */

const defaultNoteTypes=[{id:'study',label:'Study'},{id:'research',label:'Research'},{id:'personal',label:'Personal'}];
let noteTypes=defaultNoteTypes.map(t=>({...t}));
function noteTypeId(id){id=id||'study';return noteTypes.some(t=>t.id===id)?id:'uncategorized'}
function noteTypeLabel(id){return noteTypes.find(t=>t.id===noteTypeId(id))?.label||'Uncategorized'}
function populateNoteTypeChoices(){for(const [id,filter] of [['noteTypeSelect',false],['notesTypeFilter',true]]){const el=$(id);if(!el)continue;let old=el.value;el.replaceChildren();for(const t of [...(filter?[{id:'all',label:'All types'}]:[]),...noteTypes,{id:'uncategorized',label:'Uncategorized'}]){let o=document.createElement('option');o.value=t.id;o.textContent=t.label;el.append(o)}if([...el.options].some(o=>o.value===old))el.value=old;}}
function renderNoteTypes(){const list=$("noteTypesList");if(!list)return;list.replaceChildren();for(const t of noteTypes){let row=document.createElement('div');row.className='nl-type-row';let input=document.createElement('input');input.className='input';input.maxLength=40;input.value=t.label;input.setAttribute('aria-label','Rename '+t.label);let rename=document.createElement('button');rename.className='btn';rename.textContent='Save';rename.onclick=async()=>{let name=input.value.trim();if(!name||name.toLowerCase()==='uncategorized'||noteTypes.some(x=>x.id!==t.id&&x.label.toLowerCase()===name.toLowerCase())){$('noteTypesMessage').textContent='Enter a unique note type.';return;}t.label=name;await storeNoteTypes()};let remove=document.createElement('button');remove.className='btn';remove.textContent='×';remove.setAttribute('aria-label','Remove '+t.label+' category (keeps notes)');remove.onclick=async()=>{noteTypes=noteTypes.filter(x=>x.id!==t.id);await storeNoteTypes()};row.append(input,rename,remove);list.append(row)}}
async function storeNoteTypes(){await saveSetting(state.db,'note-types-v1',noteTypes);if(!['all','recent','fav','uncategorized'].includes(state.notesFilter)&&!noteTypes.some(t=>t.id===state.notesFilter))state.notesFilter='all';populateNoteTypeChoices();renderNoteTypes();$('noteTypesMessage').textContent='Note types saved. Existing notes are preserved.';if(! $('panelNotes').hidden)await refreshNotesListInto($('notesListMain'));}
async function reloadNoteTypes(){let saved=await loadSetting(state.db,'note-types-v1');if(Array.isArray(saved))noteTypes=saved.filter(t=>typeof t?.id==='string'&&typeof t?.label==='string'&&t.id!=='uncategorized');populateNoteTypeChoices();renderNoteTypes()}

function openNoteModalForSelected() {
  if (!ensureSelected()) return;

  const v = state.selected;
  const st = v.style || {};

  if ($("noteRef")) $("noteRef").textContent = `${state.translation} · ${v.book} ${v.chapter}:${v.verse}`;
  if ($("notePreview")) $("notePreview").textContent = v.text;
  $("noteTimestamp").textContent=st.note?.trim()?timestampLabel(st,"note"):"";

  if ($("noteFavoriteToggle")) $("noteFavoriteToggle").checked = !!st.noteFavorite;
  if ($("noteTypeSelect")) { populateNoteTypeChoices(); $("noteTypeSelect").value = noteTypeId(st.noteType); }
  if ($("noteText")) $("noteText").value = st.note || "";

  if ($("noteModal")) $("noteModal").hidden = false;
}

function closeNoteModal() {
  if ($("noteModal")) $("noteModal").hidden = true;
}

function setupNoteModal() {
  on("noteCloseBtn", "click", closeNoteModal);

  if ($("noteModal")) {
    $("noteModal").addEventListener("click", (e) => {
      if (e.target === $("noteModal")) closeNoteModal();
    });
  }

  on("saveNoteBtn", "click", async () => {
    if (!ensureSelected()) return;

    const note = $("noteText") ? $("noteText").value : "";
    const noteType = $("noteTypeSelect") ? $("noteTypeSelect").value : "study";
    const noteFavorite = $("noteFavoriteToggle") ? $("noteFavoriteToggle").checked : false;

    await upsertSelectedStyle({ note, noteType, noteFavorite });
    closeNoteModal();

    if ($("panelNotes") && !$("panelNotes").hidden && $("notesListMain")) {
      refreshNotesListInto($("notesListMain"));
    }
  });

  on("removeNoteBtn", "click", async () => {
    if (!ensureSelected()) return;

    await upsertSelectedStyle({ note: "", noteType: "study", noteFavorite: false });
    closeNoteModal();

    if ($("panelNotes") && !$("panelNotes").hidden && $("notesListMain")) {
      refreshNotesListInto($("notesListMain"));
    }
  });
}

/* =============================================================================
 * 20) VERSE ACTIONS (style upsert)
 * ============================================================================= */

function openReaderHighlight(v){
 if(!v)return;
 const ref=`${v.book}|${v.chapter}|${v.verse}`,translation=state.translation;
 if(state.selectedKey!==ref)selectVerse(v);
 v=state.selected;if(!v)return;
 const row=[...$('verses').querySelectorAll('.verse')].find(el=>el.dataset.key===ref),text=row?.querySelector('.verse-text');
 const k=verseStyleKey(translation,v.book,v.chapter,v.verse);
 openInlineHighlight({host:row?.querySelector('.nl-inline-verse-body'),text,verse:v,translation,style:v.style,getStyle:()=>getOne(state.db,stores().VERSE_STYLES,k),
  save:async value=>{const latest=await getOne(state.db,stores().VERSE_STYLES,k)||{key:k,book:v.book,chapter:v.chapter,verse:v.verse};const next=await saveVerseStyle(state.db,{...latest,color:value.color,wordStudy:wordStudyPatch(latest,translation,v.text,value.marks)});if(state.translation===translation&&state.book===v.book&&state.chapter===v.chapter){state.stylesMap.set(k,next);state.verses=state.verses.map(x=>x.verse===v.verse?{...x,style:next}:x);if(state.selectedKey===ref)state.selected=state.verses.find(x=>x.verse===v.verse);syncToolbarActiveStates();}journey?.study();return next;},
  paint:next=>{if(!row.isConnected)return;renderWordText(text,v.text,next,translation);markSpeech(text,v,translation);for(const c of COLORS)row.classList.toggle('hl-'+c,next.color===c);},onOpen:panel=>journey?.highlightOpened(v,panel),onError:()=>toast('Unable to save highlight')});
}

async function upsertSelectedStyle(patch) {
  if (!ensureSelected()) return;
  const ref=state.selectedKey,translation=state.translation;closeInlineHighlight();await waitInlineSave();if(state.selectedKey!==ref||state.translation!==translation)return;

  const v = state.selected;
  const key = verseStyleKey(state.translation, v.book, v.chapter, v.verse);

  const current =
    state.stylesMap.get(key) || {
      key,
      translation: "SHARED",
      book: v.book,
      chapter: v.chapter,
      verse: v.verse,
      color: "none",
      underline: false,
      bold: false,
      bookmarked: false,
      note: "",
      noteType: "study",
      noteFavorite: false
    };

  const next = await saveVerseStyle(state.db, { ...current, ...patch, updatedAt: Date.now() });
  journey?.study();

  // Update cache maps
  state.stylesMap.set(key, next);

  // Patch verses list
  state.verses = state.verses.map((x) => {
    if (x.book === v.book && x.chapter === v.chapter && x.verse === v.verse) {
      return { ...x, style: next };
    }
    return x;
  });

  // Patch selected
  state.selected = { ...state.selected, style: next };

  // Re-render so UI reflects updates (badges, highlights, etc.)
  const versesEl = $("verses");
  if (versesEl) {
    renderVerses(versesEl, state.verses, {
      selectedKey: state.selectedKey,
      isRead: isVerseRead,
      onSelect: (vv) => selectVerse(vv)
    });
  }

  syncToolbarActiveStates();
}

/* =============================================================================
 * 21) VERSE TOOLBAR (bold, underline, bookmark, highlight, notes, help)
 * ============================================================================= */

function setupVerseToolbar() {
  on('verseShareBtn','click',()=>{if(ensureSelected())shareReaderVerse(state.selected,state.translation,toast);});
  on('verseListenBtn','click',()=>{const s=audio.session;if(s?.reader&&s.status!=='complete'&&(!state.selected||s.rows[s.index].verse===state.selected.verse)){audio.toggle();return;}if(ensureSelected())startReaderAudio(state.selected);});
  on("boldBtn", "click", async () => {
    if (!ensureSelected()) return;
    await upsertSelectedStyle({ bold: !state.selected.style?.bold });
  });

  on("underlineBtn", "click", async () => {
    if (!ensureSelected()) return;
    await upsertSelectedStyle({ underline: !state.selected.style?.underline });
  });

  on("verseBookmarkBtn", "click", async () => {
    if (!ensureSelected()) return;
    const saved = !state.selected.style?.bookmarked;
    await upsertSelectedStyle({ bookmarked: saved });
    toast(saved ? "Verse saved" : "Verse removed from Saved");
  });

  on("highlightBtn", "click", () => {if(ensureSelected())openReaderHighlight(state.selected);});
  $('verses')?.addEventListener('verse-highlight-open',e=>openReaderHighlight(e.detail.verse));
  $('verses')?.addEventListener('word-study-longpress',async e=>{if(document.body.classList.contains('nl-quiet'))return;const {verse,index}=e.detail;closeInlineHighlight();if(state.selectedKey!==`${verse.book}|${verse.chapter}|${verse.verse}`)selectVerse(verse);await wordActions(verse,state.translation,index);});

  on("noteBtn", "click", openNoteModalForSelected);
  on("verseHelpBtn", "click", openDiveDeeperForSelected);

  // Legacy ID support if present
  on("helpBtn", "click", openDiveDeeperForSelected);
}

/* =============================================================================
 * 22) NOTES LIST (Notes tab)
 * ============================================================================= */

function showStudyHint(target,items,buttonId,filtered=false){
  const hint=document.createElement('div');
  hint.className='hint nl-study-hint';
  const button=$(buttonId);
  const symbol=button.querySelector('svg').cloneNode(true);
  symbol.removeAttribute('aria-hidden');
  symbol.setAttribute('role','img');
  symbol.setAttribute('aria-label',button.title.split(' selected')[0].split(' (')[0]);
  hint.append(filtered ? `No ${items} match this filter.` : `No ${items} yet. Select a verse and tap `);
  if(!filtered)hint.append(symbol,'.');
  target.replaceChildren(hint);
}

async function refreshNotesListInto(targetEl) {
  if (!targetEl) return;

  const all = await listNotes(state.db, state.translation);

  let filtered = all;
  if (state.notesFilter === "fav") filtered = all.filter((n) => !!n.noteFavorite);
  if (!["all","recent","fav"].includes(state.notesFilter)) filtered = all.filter(n => noteTypeId(n.noteType) === state.notesFilter);

  filtered = filtered.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const limit = state.notesFilter === "recent" ? 50 : 500;
  const shown = filtered.slice(0, limit);

  targetEl.innerHTML = "";

  if (!shown.length) {
    showStudyHint(targetEl,'notes','noteBtn',all.length>0);
    return;
  }

  for (const n of shown) {
    const card = document.createElement("div");
    card.className = "list-item";

    const t = document.createElement("div");
    t.className = "list-title";
    t.textContent = `${n.book} ${n.chapter}:${n.verse} • ${noteTypeLabel(n.noteType)}${
      n.noteFavorite ? " • ★" : ""
    }`;

    const s = document.createElement("div");
    s.className = "list-sub";
    s.textContent = (n.note || "").trim();
    const stamp=document.createElement("small");stamp.className="nl-study-stamp";stamp.textContent=timestampLabel(n,"note");

    const actions = document.createElement("div");
    actions.className = "list-actions";

    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = "Open";
    btn.addEventListener("click", async () => {
      setMainTab("reader");
      await openChapter(n.book, n.chapter);

      const vv = state.verses.find((x) => x.verse === n.verse);
      if (!vv) { toast("This verse is not available in the selected translation."); return; }
      selectVerse(vv);
      $("verses").querySelector(`[data-key="${n.book}|${n.chapter}|${n.verse}"]`)?.scrollIntoView({block:"center",behavior:"auto"});
      captureReaderPosition();
      openNoteModalForSelected();
    });

    actions.appendChild(btn);
    card.appendChild(t);
    card.appendChild(s);
    card.appendChild(stamp);
    card.appendChild(actions);
    targetEl.appendChild(card);
  }
}

function setupNotesPanel() {
  if ($("notesAllBtn")) {
    $("notesAllBtn").addEventListener("click", async () => {
      state.notesFilter = "all";
    if ($("notesTypeFilter")) $("notesTypeFilter").value="all";
      if ($("notesListMain")) await refreshNotesListInto($("notesListMain"));
    });
  }

  on("notesRecentBtn", "click", async () => {
    state.notesFilter = "recent";
    if ($("notesTypeFilter")) $("notesTypeFilter").value="all";
    if ($("notesListMain")) await refreshNotesListInto($("notesListMain"));
  });

  on("notesFavBtn", "click", async () => {
    state.notesFilter = "fav";
    if ($("notesTypeFilter")) $("notesTypeFilter").value="all";
    if ($("notesListMain")) await refreshNotesListInto($("notesListMain"));
  });

  on("notesTypeFilter", "change", async () => {state.notesFilter=$("notesTypeFilter").value;await refreshNotesListInto($("notesListMain"));});
  on("manageNoteTypesBtn", "click", () => { $("settingsBtn").click(); showSettingsPage("note-types"); $("noteTypesSettings").open=true; $("noteTypesSettings").scrollIntoView({block:"start"}); });
  on("addNoteTypeBtn", "click", async () => {let input=$("newNoteType"), name=input.value.trim(); if(!name||noteTypes.some(t=>t.label.toLowerCase()===name.toLowerCase())||name.toLowerCase()==='uncategorized'){ $("noteTypesMessage").textContent="Enter a unique note type.";return;} noteTypes.push({id:'custom-'+(crypto.randomUUID?.()||Date.now().toString(36)),label:name}); input.value=''; await storeNoteTypes(); });
}

/* =============================================================================
 * 23) BOOKMARKS (Bookmarks tab)
 * ============================================================================= */

async function renderChapterBookmarksInto(targetEl) {
  if (!targetEl) return;

  const items = await listBookmarks(state.db, state.translation);
  targetEl.innerHTML = "";

  if (!items.length) {
    targetEl.innerHTML = `<div class="hint">No chapter bookmarks yet.</div>`;
    return;
  }

  for (const b of items) {
    const card = document.createElement("div");
    card.className = "list-item";

    const t = document.createElement("div");
    t.className = "list-title";
    t.textContent = `${b.book} ${b.chapter}`;

    const s = document.createElement("div");
    s.className = "list-sub";
    s.textContent = `Saved: ${new Date(b.savedAt).toLocaleString()}`;

    const actions = document.createElement("div");
    actions.className = "list-actions";

    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = "Open";
    btn.addEventListener("click", async () => {
      setMainTab("reader");
      await openChapter(b.book, b.chapter);
    });

    actions.appendChild(btn);
    card.appendChild(t);
    card.appendChild(s);
    card.appendChild(actions);
    targetEl.appendChild(card);
  }
}

async function renderVerseBookmarksOnlyInto(targetEl) {
  if (!targetEl) return;

  const items = await listAllStyles(state.db, state.translation);
  const filtered = items
    .filter((s) => !!s.bookmarked)
    .sort((a, b) => (b.savedCreatedAt || 0) - (a.savedCreatedAt || 0));

  targetEl.innerHTML = "";

  if (!filtered.length) {
    showStudyHint(targetEl,'saved verses','verseBookmarkBtn');
    return;
  }

  for (const s of filtered.slice(0, 500)) {
    const card = document.createElement("div");
    card.className = "list-item";

    const t = document.createElement("div");
    t.className = "list-title";
    t.textContent = `${s.book} ${s.chapter}:${s.verse}`;

    const sub = document.createElement("div");
    sub.className = "list-sub";
    sub.textContent = timestampLabel(s,"saved");

    const actions = document.createElement("div");
    actions.className = "list-actions";

    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = "Open";
    btn.addEventListener("click", async () => {
      setMainTab("reader");
      await openChapter(s.book, s.chapter);

      const vv = state.verses.find((x) => x.verse === s.verse);
      if (vv) { selectVerse(vv); $("verses").querySelector(`[data-key="${s.book}|${s.chapter}|${s.verse}"]`)?.scrollIntoView({block:"center"}); }
    });

    actions.appendChild(btn);
    card.appendChild(t);
    card.appendChild(sub);
    card.appendChild(actions);
    targetEl.appendChild(card);
  }
}

async function renderHighlightsOnlyInto(targetEl) {
  if (!targetEl) return;

  const items = await listAllStyles(state.db, state.translation);

  let filtered = items.filter((s) => (s.color && s.color !== "none") || highlightColorsFor(s,state.translation).length);
  const hasHighlights=filtered.length>0;
  if (state.highlightFilter && state.highlightFilter !== "all") {
    filtered = filtered.filter((s) => String(s.color).toLowerCase() === state.highlightFilter || highlightColorsFor(s,state.translation).includes(state.highlightFilter));
  }

  filtered.sort((a,b)=>(highlightDate(b,state.translation)||0)-(highlightDate(a,state.translation)||0));

  targetEl.innerHTML = "";

  if (!filtered.length) {
    showStudyHint(targetEl,'highlights','highlightBtn',hasHighlights);
    return;
  }

  for (const s of filtered.slice(0, 500)) {
    const card = document.createElement("div");
    card.className = "list-item";

    const t = document.createElement("div");
    t.className = "list-title";
    t.textContent = `${s.book} ${s.chapter}:${s.verse}`;

    const sub = document.createElement("div");
    sub.className = "list-sub";
    const wordColors=highlightColorsFor(s,state.translation);
    sub.textContent = [s.color && s.color!=="none" ? `Verse: ${hlLabel(s.color)}` : "", wordColors.length ? `Words (${state.translation}): ${wordColors.map(hlLabel).join(", ")}` : ""].filter(Boolean).join(" · ");

    const stamp=document.createElement('small');
    stamp.className='nl-study-stamp';
    stamp.textContent=timestampLabel(s,'highlight',state.translation);
    sub.append(stamp);
    const actions = document.createElement("div");
    actions.className = "list-actions";

    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = "Open";
    btn.addEventListener("click", async () => {
      setMainTab("reader");
      await openChapter(s.book, s.chapter);

      const vv = state.verses.find((x) => x.verse === s.verse);
      if (vv) {selectVerse(vv); requestAnimationFrame(()=>$ ("verses").querySelector(`[data-key="${s.book}|${s.chapter}|${s.verse}"]`)?.scrollIntoView({block:"center"}));}
    });

    actions.appendChild(btn);
    card.appendChild(t);
    card.appendChild(sub);
    card.appendChild(actions);
    targetEl.appendChild(card);
  }
}

function setupBookmarksPanel() {
  on("hlFilterSelect", "change", async () => {state.highlightFilter=$("hlFilterSelect").value||"all";await renderHighlightsOnlyInto($("highlightsListMain"));});
}

/* =============================================================================
 * 24) SEARCH (Sidebar Search pane)
 * ============================================================================= */

function setupSearch() {
  on("searchBtn", "click", async () => {
    const q = $("searchInput") ? $("searchInput").value.trim() : "";
    if (!q) return;

    if ($("searchStatus")) $("searchStatus").textContent = "Searching…";

    const storeName = storeForSearch(state.translation);
    journey?.search(q);
    const hits = await searchTextCursor(state.db, storeName, q, 120);

    if ($("searchStatus")) $("searchStatus").textContent = `${hits.length} result(s)`;
    $("nl-search-dialog").close();
    openOverlay("Search Results");

    const body = $("overlayBody");
    if (!body) return;

    renderOverlayList(
      body,
      hits.map((h) => ({
        title: `${h.book} ${h.chapter}:${h.verse}`,
        subtitle: h.text,
        actionText: "Open",
        onAction: async () => {
          closeOverlay();
          document.querySelector('#nl-nav [data-page="bible"]')?.click();
          setMainTab("reader");
          state.book=h.book; populateChapters();
          await openChapter(h.book, h.chapter);
          const row=state.verses.find(v=>v.verse===h.verse); if(row) { selectVerse(row); $("verses").querySelector(`[data-key="${h.book}|${h.chapter}|${h.verse}"]`)?.scrollIntoView({block:"center"}); }
        }
      }))
    );
  });

  on("clearSearchBtn", "click", () => {
    if ($("searchInput")) $("searchInput").value = "";
    if ($("searchStatus")) $("searchStatus").textContent = "";
  });
}

/* =============================================================================
 * 26) BOOT
 * ============================================================================= */

async function init() {
  if (/\/Nightlamp-Bible-Staging(?:\/|$)/i.test(location.pathname)) { document.body.textContent = "This production build must not be installed at the staging path."; return; }
  const updateRegistration = registerServiceWorker();
  setupInstallButton();

  state.db = await openDb();
  await migrateSharedStudy(state.db);

  if ($("netStatus")) setNetStatus($("netStatus"));
  if ($("dbStatus")) $("dbStatus").textContent = "IndexedDB ready";

  // Create dialog helper (now that DOM exists)
  dialog = createDialog();

  await setupTheme();

  // Load saved translation
  const savedT = await loadSetting(state.db, "translation");
  if (TRANSLATIONS.some(t => t.id === savedT)) state.translation = savedT;

  // Load highlight label customizations
  await loadHighlightLabels();
  await reloadNoteTypes();

  setTranslationHint();

  setupActivityBar();
  setPane("explorer");

  setupOverlayClose();
  setupAudio({getPrefs:()=>journey?.audioPrefs()||audioDefaults,setPrefs:p=>journey?.setAudioPrefs(p),getTranslation:()=>state.translation,notice:toast});
  setupSettings();
  setupOriginalLanguage();
  setupStudyLibrary(()=>({book:state.book,chapter:state.chapter,verse:state.selected?.verse||1,translation:state.translation,getChapter:(b,c)=>getChapterOffline(state.db,state.translation,b,c)}));
  setupCredits();

  setupSidebarCollapse();
  await restoreSidebarState();

  // Sidebar close button in the sidebar itself
  on("sidebarCloseBtn", "click", async () => {
    if (isMobileLayout()) {
      document.body.classList.remove("sidebar-drawer-open");
      await saveSetting(state.db, "drawerOpen", "0");
    } else {
      document.body.classList.add("sidebar-hidden");
      await saveSetting(state.db, "sidebarHidden", "1");
    }
  });

  wireMainTabs();
  setMainTab("reader");

  // Import the selected translation (KJV by default)
  await ensureTranslationImported(state.translation);

  // Appearance settings (accent + font size)
  await restoreAppearanceSettings();

  // Populate settings UI bits
  populateHighlightLabelsUI();
  populateHighlightFilterUI();

  populateBooks();
  populateChapters();

  setupNavigation();
  setupVerseToolbar();
  setupNoteModal();
  setupGoButton();
  setupNotesPanel();
  setupBookmarksPanel();
  setupSearch();

  await updateBottomBarForTranslation();

  try {readerPosition=readReaderPosition(localStorage,CHAPTER_COUNTS);} catch {}
  if(readerPosition){state.book=readerPosition.book;state.chapter=readerPosition.chapter;}
  setupReaderPosition();
  try { initialReadProgress = (await loadSetting(state.db,"journey-v2"))?.read || {}; } catch {}
  await openChapter(state.book, state.chapter,false,readerPosition);

  try {
    journey = await initJourney({db:state.db, openBibleTab:setMainTab, beforeLeaveBible:captureReaderPosition, readerPosition: captureReaderPosition, restoreReaderPosition:importReaderPosition, refresh:async()=>{ await openChapter(readerPosition?.book||state.book,readerPosition?.chapter||state.chapter,false,readerPosition); if (!$("panelNotes").hidden) await refreshNotesListInto($("notesListMain")); if (!$("panelBookmarks").hidden) await renderVerseBookmarksOnlyInto($("bookmarksListMain")); if (!$("panelHighlights").hidden) await renderHighlightsOnlyInto($("highlightsListMain")); }, reloadNoteTypes, reloadHighlightPreferences:async()=>{await loadHighlightLabels();populateHighlightLabelsUI();populateHighlightFilterUI();}, noteTypeOptions:()=>[...noteTypes,{id:'uncategorized',label:'Uncategorized'}], translation:()=>state.translation, open:async (b,c,v)=>{setMainTab("reader");state.book=b;populateChapters();await openChapter(b,c);let row=state.verses.find(x=>x.verse===v);if(row){selectVerse(row);document.querySelector(`[data-key="${b}|${c}|${v}"]`)?.scrollIntoView({block:"center"});}}});
    journey.refreshReadShading();
    initialReadProgress = {};
    $("nl-nav").hidden=false;
  } catch(e) { console.error("Journey initialization failed",e); toast("Journey unavailable; Bible reader remains available."); }

  updateRegistration.then(reg => setupUpdates(reg, {
    flush:()=>{captureReaderPosition();return journey?.flush();},
    backup:journey?()=>journey.exportBackup():null,
    lastBackup:()=>loadSetting(state.db,"last-backup-export"),
    safetyBackup:journey?()=>journey.exportSafetyBackup():null,
    lastSafetyBackup:()=>loadSetting(state.db,"last-safety-backup")
  })).catch(console.warn);
  window.addEventListener("resize", () => {
    if (!isMobileLayout()) {
      document.body.classList.remove("sidebar-drawer-open");
    }
  });
}

init().then(() => {
  const splash = $("nl-launch");
  document.body.classList.remove("nl-starting");
  splash.setAttribute("aria-hidden", "true");
  splash.classList.add("finished");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) splash.remove();
  else setTimeout(() => splash.remove(), 200);
  setTimeout(()=>setupTour(journey),250);
}).catch(error => {
  console.error("Nightlamp startup failed", error);
  window.launchError();
});

setupDesign();
setupSelectPickers();
