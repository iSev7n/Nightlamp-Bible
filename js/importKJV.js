/**
 * importKJV.js
 * -----------------------------------------------------------------------------
 * Robust XML importer for files shaped like:
 *
 * <bible>
 *   <testament>
 *     <book number="1">
 *       <chapter number="1">
 *         <verse number="1">Text...</verse>
 *
 * The XML you provided uses book "number" instead of book "name".
 * We map book numbers (1..66) to canonical names used by the app.
 * -----------------------------------------------------------------------------
 */

import { openDb, stores, putMany } from "./db.js";

// Canonical book names (must match app.js BOOKS list)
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

const BOOK_IDS = {
  "gn": 1,
  "ex": 2,
  "lv": 3,
  "nm": 4,
  "dt": 5,
  "js": 6,
  "jz": 7,
  "rt": 8,
  "1sm": 9,
  "2sm": 10,
  "1rs": 11,
  "2rs": 12,
  "1cr": 13,
  "2cr": 14,
  "ed": 15,
  "ne": 16,
  "et": 17,
  "jó": 18,
  "sl": 19,
  "pv": 20,
  "ec": 21,
  "ct": 22,
  "is": 23,
  "jr": 24,
  "lm": 25,
  "ez": 26,
  "dn": 27,
  "os": 28,
  "jl": 29,
  "am": 30,
  "ob": 31,
  "jn": 32,
  "mq": 33,
  "na": 34,
  "hc": 35,
  "sf": 36,
  "ag": 37,
  "zc": 38,
  "ml": 39,
  "mt": 40,
  "mc": 41,
  "lc": 42,
  "jo": 43,
  "atos": 44,
  "rm": 45,
  "1co": 46,
  "2co": 47,
  "gl": 48,
  "ef": 49,
  "fp": 50,
  "cl": 51,
  "1ts": 52,
  "2ts": 53,
  "1tm": 54,
  "2tm": 55,
  "tt": 56,
  "fm": 57,
  "hb": 58,
  "tg": 59,
  "1pe": 60,
  "2pe": 61,
  "1jo": 62,
  "2jo": 63,
  "3jo": 64,
  "jd": 65,
  "ap": 66,
  "jud": 7,
  "1kgs": 11,
  "2kgs": 12,
  "1ch": 13,
  "2ch": 14,
  "ezr": 15,
  "job": 18,
  "ps": 19,
  "prv": 20,
  "so": 22,
  "ho": 28,
  "mi": 33,
  "hk": 35,
  "zp": 36,
  "hg": 37,
  "mk": 41,
  "lk": 42,
  "act": 44,
  "eph": 49,
  "ph": 50,
  "phm": 57,
  "jm": 59,
  "re": 66
};

function normalizeWhitespace(s) {
  return String(s || "")
    .replace(/\s+/g, " ")
    .replace(/\u00A0/g, " ")
    .trim();
}

// Map XML speech markup to offsets in the same normalized text used by study data.
export function extractVerseSpeech(verseNode) {
  let raw = ""; const ranges = [];
  function walk(node) {
    if (node.nodeType === 3 || node.nodeType === 4) { raw += node.nodeValue; return; }
    const start = raw.length;
    for (const child of node.childNodes) walk(child);
    if (node.nodeType === 1 && node.localName === "wj") ranges.push([start, raw.length]);
  }
  walk(verseNode);
  const text = normalizeWhitespace(raw);
  function offset(i) {
    const prefix = raw.slice(0,i), n = normalizeWhitespace(prefix).length;
    return n + (n && /\s$/.test(prefix) && /\S/.test(raw.slice(i)) ? 1 : 0);
  }
  const speech = ranges.map(([a,b]) => {
    while(a<b && /\s/.test(raw[a])) a++;
    while(b>a && /\s/.test(raw[b-1])) b--;
    return [offset(a),offset(b)];
  }).filter(([a,b])=>a<b && b<=text.length);
  return {text,speech};
}

/**
 * Generic importer for KJV-shaped XML files.
 * Writes into the provided IndexedDB store.
 */
export async function importBibleFromXML(xmlUrl, storeName, onProgress) {
  const res = await fetch(xmlUrl);
  if (!res.ok) throw new Error(`Failed to fetch Bible XML: ${res.status}`);
  const xmlText = await res.text();

  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, "text/xml");

  const parseError = xml.querySelector("parsererror");
  if (parseError) {
    throw new Error("XML parse error. Your Bible XML may be malformed.");
  }

  const compact = xml.querySelector("bible > b") !== null;
  const bookNodes = Array.from(xml.querySelectorAll(compact ? "bible > b" : "book"));

  const rows = [];
  let count = 0;

  for (const bookNode of bookNodes) {
    const bookNum = compact ? BOOK_IDS[bookNode.getAttribute("id")] : Number(bookNode.getAttribute("number"));
    const bookName = BOOKS[bookNum - 1];
    if (!bookName) continue;

    const chapterNodes = Array.from(bookNode.querySelectorAll(compact ? ":scope > c" : ":scope > chapter"));
    for (const chapterNode of chapterNodes) {
      const chapNum = Number(chapterNode.getAttribute(compact ? "n" : "number"));
      if (!chapNum) continue;

      const verseNodes = Array.from(chapterNode.querySelectorAll(compact ? ":scope > v" : ":scope > verse"));
      for (const verseNode of verseNodes) {
        const verseNum = Number(verseNode.getAttribute(compact ? "n" : "number"));
        const {text,speech} = extractVerseSpeech(verseNode);
        if (!verseNum || !text) continue;

        rows.push({
          key: `${bookName}|${chapNum}|${verseNum}`,
          book: bookName,
          chapter: chapNum,
          verse: verseNum,
          text,
          ...(speech.length ? {speech} : {})
        });

        count++;
        if (onProgress && count % 2000 === 0) onProgress(count);
      }
    }
  }

  if (!rows.length) {
    throw new Error("Importer found 0 verses. XML structure may differ from expected.");
  }

  if (xmlUrl.includes("speech=2") && xml.documentElement.getAttribute("speechRevision") !== "2") throw new Error("Updated speech XML unavailable; retry after updating cache.");
  if (/[?&]speech=[12](?:&|$)/.test(xmlUrl) && !rows.some(r=>r.speech?.length)) throw new Error("Annotated XML unavailable; retry after updating cache.");
  const db = await openDb();
  try {
    await putMany(db, storeName, rows);
  } finally {
    db.close();
  }

  return {
    verses: rows.length,
    books: new Set(rows.map(r => r.book)).size
  };
}

// Backward-compatible KJV wrapper
export async function importKJVFromXML(xmlUrl, onProgress) {
  return importBibleFromXML(xmlUrl, stores().KJV_VERSES, onProgress);
}
