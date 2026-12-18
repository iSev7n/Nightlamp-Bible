// Count canonical chapters/books once across all translations and Bible journeys.
// These are derived lifetime totals; no saved progress or round counters are changed.
export function lifetimeCompletion(canon, read) {
  let booksCompleted = 0, chaptersRead = 0;
  for (const [book, chapters] of Object.entries(canon)) {
    let bookComplete = true;
    const entries = Object.entries(chapters);
    for (const [chapter, verses] of entries) {
      const complete = verses.length > 0 && verses.every(verse => !!read[`${book}|${chapter}|${verse}`]);
      if (complete) chaptersRead++;
      else bookComplete = false;
    }
    if (entries.length && bookComplete) booksCompleted++;
  }
  return {booksCompleted, chaptersRead};
}
