import { COLORS } from "./highlight-colors.js";
// Shared study records are intentionally separate from translation-specific text.
export const SHARED_STUDY = 'SHARED';
export const sharedStudyKey = (book, chapter, verse) => `${SHARED_STUDY}|${book}|${Number(chapter)}|${Number(verse)}`;
export const isSharedStudy = row => row.translation === SHARED_STUDY && row.key === sharedStudyKey(row.book, row.chapter, row.verse);

// Legacy rows remain intact in IndexedDB and backups. Existing shared rows,
// including cleared rows, always take precedence so migration is idempotent.
export function migrateStudyRows(rows) {
  const shared = new Set(rows.filter(isSharedStudy).map(r => r.key));
  const groups = new Map();
  for (const r of rows) {
    if (!r.book || !Number.isInteger(Number(r.chapter)) || Number(r.chapter) < 1 || !Number.isInteger(Number(r.verse)) || Number(r.verse) < 1 || r.translation === SHARED_STUDY) continue;
    const key = sharedStudyKey(r.book, r.chapter, r.verse);
    if (shared.has(key)) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return [...groups].map(([key, group]) => {
    const ordered = [...group].sort((a,b) => (Number(b.updatedAt)||0) - (Number(a.updatedAt)||0) || String(a.key).localeCompare(String(b.key)));
    const latest = ordered[0];
    const notes = ordered.filter(r => typeof r.note === 'string' && r.note.trim());
    const unique = notes.filter((r,i) => notes.findIndex(n => n.note.trim() === r.note.trim()) === i);
    const color = ordered.find(r => COLORS.includes(r.color))?.color || 'none';
    return {
      key, translation: SHARED_STUDY, book: latest.book, chapter: Number(latest.chapter), verse: Number(latest.verse),
      bookmarked: ordered.some(r => r.bookmarked), bold: ordered.some(r => r.bold), underline: ordered.some(r => r.underline), color,
      note: unique.length > 1 ? unique.map(r => `[${r.translation}]\n${r.note}`).join('\n\n') : unique[0]?.note || '',
      noteType: notes[0]?.noteType || 'study', noteFavorite: notes.some(r => r.noteFavorite),
      updatedAt: Number(latest.updatedAt) || 0,
      // Keep the original translation-specific metadata available in exported backups.
      migrationSources: ordered.map(r => r.key)
    };
  });
}
