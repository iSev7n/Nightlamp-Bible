# Nightlamp Bible 2.9.3

The browser reader keeps the production database from 2.9.2. Choose Settings → How to use Nightlamp for the guided tour and Study Library. Double-tap a verse to highlight it. Press and hold a word for Quick Word Study.

## Moving from Android 0.4.2

From Home, use Settings → Your Data → Backup & Restore → Export backup. Save the JSON file before updating. Android 0.4.3 uses separate storage for its offline reader. Choose backup when prompted and check the counts before confirming. Restoring replaces reading progress. Verify your streak, notes and highlights before continuing. If you already updated, open the previous reader through Backup & Restore with the same browser profile. Keep your backup. The two readers do not sync.

## Deployment

Apply the patch over 2.9.2 at the Nightlamp-Bible repository root. Keep reader-ui.zip intact beside reader-ui.json. The new Android reader checks these files on GitHub Pages. The browser uses the service worker. Future 2.9.x reader-only updates require matching production versions, then run python tools/package-reader.py before committing. Changes to bundled data, models or native code require an Android release.
