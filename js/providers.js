import { stampStudy } from './refinement.js';
import { translationStore } from "./translations.js";
import { SHARED_STUDY, sharedStudyKey, isSharedStudy, migrateStudyRows } from "./study-data.js";
/**
 * providers.js
 * -----------------------------------------------------------------------------
 * High-level data operations:
 * - Chapters (offline XML-imported translations)
 * - Bookmarks
 * - Verse styles (highlight/underline/bold/notes)
 * - Settings
 * -----------------------------------------------------------------------------
 */

import {
  stores,
  putMany,
  putOne,
  getOne,
  deleteOne,
  getAllByIndex,
  getAll
} from "./db.js";

/* ----------------------------- Keys ----------------------------- */

export function bookmarkKey(translation, book, chapter) {
  return `${translation}|${book}|${chapter}`;
}

export function verseStyleKey(translation, book, chapter, verse) {
  return sharedStudyKey(book, chapter, verse);
}

/* ----------------------------- Chapters ---------------------------- */

export async function getChapterFromStore(db, storeName, book, chapter) {
  const verses = await getAllByIndex(db, storeName, "by_book_chapter", [book, chapter]);
  return verses.sort((a, b) => a.verse - b.verse);
}

export async function getChapterKJV(db, book, chapter) {
  return getChapterFromStore(db, stores().KJV_VERSES, book, chapter);
}

/**
 * Unified chapter loader for all *offline* XML-imported translations.
 *
 * translationId values used by the app:
 * - KJV, ESV, NIV, AMP, AMPC, NVI-ES
 */
export async function getChapterOffline(db, translationId, book, chapter) {
  const store = translationStore(translationId);
  return store ? getChapterFromStore(db, store, book, chapter) : [];
}

/* -------- Legacy NIV provider cache path (optional / older builds) -------- */

export async function getChapterNIV(db, book, chapter, nivConfig) {
  const cached = await getAllByIndex(db, stores().NIV_CACHE, "by_book_chapter", [book, chapter]);
  if (cached.length) return cached.sort((a, b) => a.verse - b.verse);

  if (!navigator.onLine) return [];

  const url = `${nivConfig.proxyBaseUrl}/niv/chapter?book=${encodeURIComponent(book)}&chapter=${chapter}`;
  const res = await fetch(url, {
    headers: nivConfig.token ? { "Authorization": `Bearer ${nivConfig.token}` } : {}
  });

  if (!res.ok) throw new Error("NIV provider fetch failed");
  const payload = await res.json();

  const rows = (payload.verses || []).map(v => ({
    key: `${book}|${chapter}|${Number(v.verse)}`,
    book,
    chapter,
    verse: Number(v.verse),
    text: String(v.text || "")
  }));

  await putMany(db, stores().NIV_CACHE, rows);
  return rows;
}

/* ------------------------------ Bookmarks ------------------------------ */

export async function toggleBookmark(db, { translation, book, chapter }) {
  const key = bookmarkKey(translation, book, chapter);
  const existing = await getOne(db, stores().BOOKMARKS, key);

  if (existing) {
    await deleteOne(db, stores().BOOKMARKS, key);
    globalThis.document?.dispatchEvent(new Event('nightlamp-study-saved'));
    return false;
  }

  await putOne(db, stores().BOOKMARKS, {
    key,
    translation,
    book,
    chapter,
    savedAt: Date.now()
  });
  globalThis.document?.dispatchEvent(new Event('nightlamp-study-saved'));

  return true;
}

export async function listBookmarks(db, translation) {
  const all = await getAll(db, stores().BOOKMARKS);
  return all
    .filter(b => b.translation === translation)
    .sort((a, b) => b.savedAt - a.savedAt);
}

/* --------------------------- Verse Styles --------------------------- */

export async function saveVerseStyle(db, style) {
  const previous=await getOne(db,stores().VERSE_STYLES,sharedStudyKey(style.book,style.chapter,style.verse));
  const next={
    ...stampStudy(previous||{},style),
    key: sharedStudyKey(style.book, style.chapter, style.verse),
    translation: SHARED_STUDY,
    updatedAt: Date.now()
  };
  await putOne(db, stores().VERSE_STYLES,next);
  globalThis.document?.dispatchEvent(new Event('nightlamp-study-saved'));
  return next;
}

export async function removeVerseStyle(db, translation, book, chapter, verse) {
  const key = verseStyleKey(translation, book, chapter, verse);
  await saveVerseStyle(db, { key, book, chapter, verse, color: "none", bookmarked: false, bold: false, underline: false, note: "" });
}

export async function getStylesForChapter(db, translation, book, chapter) {
  const rows = await getAllByIndex(db, stores().VERSE_STYLES, "by_ref", [SHARED_STUDY, book, chapter]);
  const map = new Map();
  for (const r of rows) map.set(r.key, r);
  return map;
}

export async function listAllStyles(db, translation) {
  const all = await getAll(db, stores().VERSE_STYLES);
  return all
    .filter(isSharedStudy)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

// Run before rendering. Legacy data stays available for recovery in backups.
export async function migrateSharedStudy(db) {
  // Read and write within the same transaction, including when two tabs launch.
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores().VERSE_STYLES, "readwrite");
    const store = tx.objectStore(stores().VERSE_STYLES);
    const request = store.getAll();
    let count = 0;
    request.onsuccess = () => {
      try {
        const migrated = migrateStudyRows(request.result);
        count = migrated.length;
        for (const row of migrated) store.put(row);
      } catch (error) { tx.abort(); reject(error); }
    };
    tx.oncomplete = () => resolve(count);
    tx.onabort = () => reject(tx.error || new Error("Study migration aborted"));
    tx.onerror = () => reject(tx.error);
  });
}

// Old backups are converted independently, so they can restore edited records.
export async function restoreStudyRows(db, rows) {
  const migrated = migrateStudyRows(rows);
  await putMany(db, stores().VERSE_STYLES, [...rows, ...migrated]);
}

export async function listNotes(db, translation) {
  const all = await listAllStyles(db, translation);
  return all.filter(s => (s.note || "").trim().length > 0);
}

/* ------------------------------ Settings ------------------------------ */

export async function saveSetting(db, key, value) {
  await putOne(db, stores().SETTINGS, { key, value });
}

export async function loadSetting(db, key) {
  const row = await getOne(db, stores().SETTINGS, key);
  return row ? row.value : null;
}

/* ------------------------------ Dive Deeper (Offline Packs) ------------------------------ */

let _diveCrossrefs = null;
let _diveExplain = null;
let _diveTags = null;

async function loadJsonOnce(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  return await res.json();
}

function verseKey(book, chapter, verse) {
  return `${book}|${chapter}|${verse}`;
}

export async function getDiveCrossrefs(book, chapter, verse) {
  if (_diveCrossrefs === null) {
    _diveCrossrefs = (await loadJsonOnce("./data/dive_crossrefs.json")) || {};
  }
  return _diveCrossrefs[verseKey(book, chapter, verse)] || [];
}

export async function getDiveExplain(book, chapter, verse) {
  if (_diveExplain === null) {
    _diveExplain = (await loadJsonOnce("./data/dive_explain.json")) || {};
  }
  return _diveExplain[verseKey(book, chapter, verse)] || null;
}

export async function getDiveTags(book, chapter, verse) {
  if (_diveTags === null) {
    _diveTags = (await loadJsonOnce("./data/dive_tags.json")) || {};
  }
  return _diveTags[verseKey(book, chapter, verse)] || [];
}


// Commit the safety copy and all imported records in one transaction.
export async function restoreReadingBackup(db,copy,previous,colors) {
  const {SETTINGS,VERSE_STYLES,BOOKMARKS}=stores();
  const styles=[...copy.styles,...migrateStudyRows(copy.styles)];
  return new Promise((resolve,reject)=>{
    const tx=db.transaction([SETTINGS,VERSE_STYLES,BOOKMARKS],'readwrite');
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error||Error('Restore aborted'));
    const put=(key,value)=>tx.objectStore(SETTINGS).put({key,value});
    try {
      put('pre-restore-safety-backup-v1',previous);
      put('last-safety-backup',previous.createdAt);
      put('journey-v2',copy.journey);
      for(const row of styles)tx.objectStore(VERSE_STYLES).put(row);
      for(const row of copy.bookmarks)tx.objectStore(BOOKMARKS).put(row);
      if(Array.isArray(copy.noteTypes))put('note-types-v1',copy.noteTypes);
      const hp=copy.highlightPreferences;
      if(Array.isArray(hp?.favorites))put('highlight-favorites',hp.favorites);
      for(const c of colors)if(typeof hp?.labels?.[c]==='string')put('hlLabel_'+c,hp.labels[c].slice(0,60));
    } catch(err){tx.abort();reject(err);}
  });
}
