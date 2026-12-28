# Nightlamp 2.9.2

Based on production 2.9.1, commit 589a359. Changes cover English narration and four additional translations. The existing website path, release channel and database name are retained.

## Updating

Copy the ZIP contents into the root of Nightlamp-Bible. Keep the repository's .git directory. Publish all files together, including the five model.part files, script modules, WASM and four XML files. The separate Android verification file belongs in the root domain repository only. The production site is public even during closed Play testing. Confirm redistribution rights for the translations and review narration/NOTICE.txt and the bundled licenses before publishing.

Run node tools/validate-release.mjs and node --test tests/*.mjs. Make a user backup before testing. Close older Nightlamp tabs if prompted during the IndexedDB upgrade. Version 5 adds four stores to version 4 without removing data. Downgrading the code to version 4 after migration will not open version 5 databases. Keep the updated schema in any rollback.

## Using audio

Open Settings → Audio & Narration. Device speech stays selected until the reader chooses Michael or Heart (US), George or Emma (UK). Select an English translation. For one verse, leave chapter reading off. For a full chapter, turn it on, select verse 1 and use the speaker. Starting later reads the remainder. Scroll follows the current verse where present in the chosen list. Resume restarts the verse.

Android 0.4.2 can render locally over the existing verified port. Browser mode downloads about 117 MB on first AI playback and may pause between verses on slower devices. Both use the same English voices. Other languages and AI failures use device narration subject to device voice availability.

## Translation checks

UBG Polish (31,102 verses), VDC Romanian (31,102), SFB15 Swedish (31,153) and IRVHIN Hindi (31,104) use the supplied XML unchanged. Each contains 66 books and 1,189 chapters. Differences in verse numbering are retained. This adds Bible text, not interface localization.
