// Independent Bible Reader location; keep staging progress separate on GitHub Pages.
import { scopedName } from './environment.js';
export const READER_POSITION_KEY = scopedName('nightlamp-reader-position-v1');
export function normalizeReaderPosition(value, chapters) {
  if (!value || !Object.hasOwn(chapters, value.book)) return null;
  const chapter = Number(value.chapter), verse = Number(value.verse);
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > chapters[value.book] || !Number.isInteger(verse) || verse < 1) return null;
  return {book:value.book, chapter, verse, offset:Number.isFinite(value.offset)?Math.max(-100000,Math.min(100000,value.offset)):0, updatedAt:typeof value.updatedAt==='string'?value.updatedAt:null};
}
export function readReaderPosition(storage, chapters) {
  try { return normalizeReaderPosition(JSON.parse(storage.getItem(READER_POSITION_KEY)), chapters); } catch { return null; }
}
export function writeReaderPosition(storage, position) {
  try { storage.setItem(READER_POSITION_KEY, JSON.stringify(position)); return true; } catch { return false; }
}
export function visibleReaderPosition(container, book, chapter) {
  if (!container?.clientHeight || !container.getClientRects().length) return null;
  const top = container.getBoundingClientRect().top + container.clientTop;
  const rows = [...container.querySelectorAll('.verse[data-key]')];
  const row = rows.find(el => el.getBoundingClientRect().bottom > top && el.getBoundingClientRect().top < top+container.clientHeight);
  if (!row) return null;
  const [b,c,v] = row.dataset.key.split('|');
  if (b!==book || Number(c)!==chapter) return null;
  return {book,chapter,verse:Number(v),offset:top-row.getBoundingClientRect().top,updatedAt:new Date().toISOString()};
}
export function restoreReaderPosition(container, position) {
  if (!container?.clientHeight || !position) return false;
  const rows=[...container.querySelectorAll('.verse[data-key]')].filter(el=>el.dataset.key.startsWith(`${position.book}|${position.chapter}|`));
  const row=rows.find(el=>Number(el.dataset.key.split('|')[2])===position.verse) || rows.find(el=>Number(el.dataset.key.split('|')[2])>position.verse) || rows.at(-1);
  if (!row) return false;
  const rect=row.getBoundingClientRect(), top=container.getBoundingClientRect().top+container.clientTop;
  const offset=Math.max(-container.clientHeight,Math.min(rect.height-1,position.offset||0));
  container.scrollTop += rect.top-top+offset;
  return true;
}
