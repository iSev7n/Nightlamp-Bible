# 2.9.4 — Phone scrolling and guided tour colors (Production)

- Removed the white scrollbar track on phones. A slim indicator appears while scrolling and fades when scrolling stops.
- Matched the guided tour backdrop and highlight ring to the selected theme, including when replaying the tour from Settings.
- Published the reader update for the web and Android 0.4.3. Open **Settings → About & Updates → Software updates → Check now** to check for it.

# 2.9.3 — Guided tour and offline Android reader (Production)

- Added a guided tour and **Settings → How to use Nightlamp**. The guide covers navigation, Bible, Salvation Scroll, Study, saving verses and taking notes.
- Explained the two reading gestures. Double-tap a verse to highlight it. Press and hold a word for Quick Word Study.
- Added reading history recovery and backup prompts for the move to the new Android reader.
- Added a downloadable reader package for Android updates, with the Nightlamp water-fill animation during installation.

**Android 0.4.3** ships with reader 2.9.3 and four offline English voices. The Android app also updates the bottom navigation colors when you change themes and adds text size, typeface and background opacity controls for the Verse of the Day and Discover Scripture widgets.

> **Upgrading from Android 0.4.2** — Export your backup before updating. The new reader uses separate storage. [Follow the backup and restore steps](README.md#moving-from-android-042-to-043).

# 2.9.2 — Natural narration and four new translations (Production)

- Added four English voices for Bible and Salvation Scroll. Michael and Heart use US English. George and Emma use UK English.
- Added playback for a single verse or the rest of a chapter. Device speech remains available.
- Added Polish (UBG), Romanian (VDC), Swedish (SFB15) and Hindi (IRVHIN).
- Upgraded the browser database to version 5 with four new translation stores while keeping existing reading data. See the [2.9.2 deployment notes](docs/PRODUCTION-2.9.2.md).

# 2.9.1 — Privacy policy (Production)

- Added the [Nightlamp privacy policy](privacy.html) and linked it from the app.

# 2.9.0 — Explore the Word (Production)

- Explore Scripture Geography offline with passage-linked locations, detailed terrain, biblical territories and parchment maps, and cross-references.
- Look up biblical and everyday words through the integrated Tyndale, Open English WordNet and Webster 1913 dictionaries.
- Enjoy more reading space in Scripture and Salvation Scroll, My Bible for notes, saved verses and highlights, quick translation switching, and organized Settings.
- Use compact themed dropdowns, independent live text-size previews and a stable Appearance & Text panel.
- Choose Install now or Later for updates; approved installs show the original Nightlamp icon filling with animated water and measured progress.
- On Android, copy Scripture without a duplicate Nightlamp success popup. Desktop feedback and clipboard error messages remain.
- Existing reading progress, notes, highlights, streaks, plans, settings, original artwork and supported Android widgets are preserved by retaining production storage and the native protocol.

# 2.8.9 — Live reading-size previews (Staging)

- Both font-size sliders stay together above the preview cards.
- Bible and Scroll previews independently show the actual selected font size; Scroll no longer has a fixed 20px preview.
- Live resizing updates typography without repeating theme or widget events; committed slider changes are saved.
- Existing size limits, seven themes, update consent and personal data retained.

# 2.8.8 — Reliable dropdowns and animated updates (Staging)

- Replace native select touch interception with real, accessible button targets over all original single-select controls.
- Background update preparation stays in Software updates; consent prompt offers Install now or Later.
- Approved two-wave translucent Nightlamp icon animation uses measured progress, verifies activation, then fades before reload.
- Preserve existing themes, offline content and local user data.

# 2.8.7 — Unified themed dropdowns (Staging)

- Replaced native dropdown popups throughout Nightlamp with one compact, theme-aware choice picker.
- Bible translations show short version codes, English and other-language groups, and a checkmark for the active version. No repeated language or download/import labels.
- Long book lists and similar filters are searchable; long chapter or verse lists use a compact number grid. Existing dropdown values, keyboard access, and change handlers are retained.
- All existing themes, Scripture, personal data, offline resources, and update behavior remain unchanged.

# 2.8.6 — Scripture and quick translation switching (Staging)

- Renamed Reader to Scripture and removed the branded header from every Bible tab to increase reading and study space.
- Added a compact, language-grouped Bible translation selector beside Study with all 24 existing translations and first-use download/import indicators.
- Translation switching synchronizes with Settings, preserves the current reader reference and selected verse when available, and retains the active Study passage, category and dictionary query.
- Existing personal data, artwork, theme colors, offline resources and update notification behavior retained.

# 2.8.5 — Reading space and organized settings (Staging)

- My Bible combines Notes, Saved and Highlights with direct Home shortcuts; Study stays separate.
- Removed the app header from Reader and Scroll, tightened the existing circular Reader toolbar, and made the Scroll mode/progress row fade away after inactivity.
- Organized Settings into dedicated subpages, including updates, version-by-version release notes, offline resources, recovery and licenses.
- Existing data, artwork, themes, native widgets, translation library, atlas and offline behavior retained.

# 2.8.4 — Unified offline dictionary and update progress (Staging)

- Integrated Open English WordNet 2025 and Webster 1913 historical meanings with the existing Tyndale Bible Dictionary.
- Offline lexical lookups in Reader, Scroll and Study; source and license notices retained in Settings.
- Real file-count download and cache installation progress.
- Compact Reader toolbar with Share/Copy and no redundant Geography shortcut.

# 2.8.3 — Detailed offline Scripture Geography (Staging)

- Shared offline multi-resolution terrain, Joshua-era allotments, crisp coastline and rivers, improved gestures, scale and label placement.
- Existing Scripture location index retained. Production untouched.

# 2.8.2 — Scripture Geography refinement (Staging)

- Compact Study header and tabs; bounded Atlas/Geography SVG controls.
- Source-specific verse location index, related passages, and four Ruth story chapters.
- Source citations under Settings. No automatic name-only guesses.

# 2.8.1 – Scripture Geography (Staging)

- Passage-linked geography in Study, Bible and Salvation Scroll.
- Bundled map layers, animated journey connections and offline Atlas search.
- Built on 2.8.0; staging-only storage, update and widget channel.

## 2.8.0 — Living Flame · Production release

- Promote tested staging features to the production channel. Existing production reading data storage and backup format remain unchanged.
- Evolve the flame with quicker early growth, weekly colors, increasingly detailed outlined flames, separate ember motion around stationary completed checks, and up to three overlapping annual flames.
- Reset only the visual week at each seven-day boundary; today's goal and total streak are retained.
- Four resizable Android widgets, theme and streak-color synchronization, and a backward-compatible production TWA handshake (Android 0.3.4 and 0.4.0).
- Lifetime Books Completed, improved update and backup controls, word-selection polish and all previous staging fixes.

See [production release and device checklist](docs/PRODUCTION-RELEASE.md).

## 2.7.33 — Streak evolutions and final staging release candidate

- Enlarge the daily rhythm flame; add a new palette and ember treatment every seven consecutive completed goal days.
- Keep the seven custom theme backgrounds unchanged; completed day indicators and goal bar use the active flame palette.
- Add a Streak animations preference and respect reduced motion. Incomplete goals stay incomplete and do not advance evolution.
- Replace the Reading Activity Bible journeys metric with a lifetime distinct Books completed count. Keep the detailed Bible journey round counter and all saved data.
- Suppress transient native tap highlight on interactive word selection, retaining selected/saved highlight styling.
- Send the derived book count and active flame accent in the existing validated staging snapshot (protocol v1).
- Coordinate with Android Staging 0.1.5. No production deployment or data migration.

## 2.7.32 — Native bridge startup recovery

- Capture early TWA port transfers and report web readiness.
- Preserve nonce checks and staging isolation.

## 2.7.31 — Staging Android synchronization

- Restore native Reading Activity metrics; staging-only handshake and acknowledged snapshots.
- Opt out of browser automatic darkening for all custom palettes.

# Nightlamp Bible Staging — 2.7.30

- Aligned application shell, runtime, service worker and release metadata versions.
- Recover update prompts when the newer service worker is already active.
- Show download and retry status and recheck pending updates while online.
- Validate downloaded shell and runtime before activating a release.
- Preserve local reading data and retain staging isolation.
- Retain 2.7.29 Android widget bridge and reading activity changes.

# Nightlamp Bible Staging — 2.7.29

- Fixed Android Staging native-widget bridge path validation.
- Added Reading Activity metrics to the native widget snapshot: time in Scripture, active days, unique verses, Bible journeys, completed plans, and chapters read.
- Removed the stylesheet's `color-scheme: only dark` override so browser controls can follow the active device/theme color scheme instead of being forced dark.

# Changelog

## 2.7.28 — Development update system

- Add a structured `release.json` manifest containing version, channel, publication date and user-facing release notes.
- Identify the active release channel as Staging or Production in the updater; reject metadata or service-worker channel mismatches.
- Add an optional browser notification preference for update announcements. Notifications are only sent after the user grants permission.
- Keep in-app update notices and automatic checks on launch, reconnect, app resume and periodically while the app is open.
- Add a service-worker notification click handler that returns the user to Nightlamp.
- Keep update metadata network-fresh and preserve all reading data and downloaded study resources.
- Background checks require Nightlamp to be open; GitHub Pages does not provide server push when the browser is closed.

## 2.7.27 — Staging environment isolation

- Detect the Staging GitHub Pages path and use a separate IndexedDB database (`nightlamp_bible_staging`); the Production database name remains unchanged.
- Separate reader-position and original-language recent-search localStorage keys between Staging and Production.
- Separate optional STEP original-language and Tyndale study Cache Storage namespaces.
- Keep the service-worker cache isolated by its existing registration-scope prefix and bump the Staging worker/release version to 2.7.27.
- Label the Staging app and installed PWA clearly so development builds are not mistaken for Production.
- Support `?nl-env=staging` when running a local development copy from a root path.

## 2.7.26 — Theme compatibility, data protection & update experience

- Prevent Chromium automatic darkening from rewriting Nightlamp's seven custom palettes; Light and Sepia explicitly use a light color scheme while dark palettes explicitly use a dark color scheme.
- Refresh About & Updates with a modern, theme-aware release panel and clearer update status.
- Prioritize update notices in-app, check at launch/online/resume, and repeat checks periodically while the app is open.
- Add versioned backup metadata and create a local safety snapshot before restoring imported progress.
- Add a download action for the most recent pre-restore safety snapshot.
- Document local-first transfer behavior: browser profiles remain separate; backups move personal data between them without cloud accounts.
- Preserve the existing local database, IndexedDB stores, reading progress, notes, highlights, bookmarks, and downloaded study packs during application updates.


## 2.7.25 — TWA widget bridge and Android companion support

- Corrected the TWA postMessage handshake: the verified Android origin transfers the MessagePort in the initial window message; the nonce-bearing hello is received on that port.
- Kept strict page-origin, native-origin, MessagePort, protocol-version, and nonce validation.
- Synchronized displayed, update-check, service-worker, and release versions at 2.7.25.
- Added Android Bible Journey widget support using the existing validated snapshot fields.

## 2.7.24 — Android widget bridge diagnostics

Improves TWA handshake diagnostics, accepts the transferred MessagePort without assuming a particular `MessageEvent.source` value, and reports native snapshot validation failures. No accounts, network relay, or changes to reading data storage. Requires Android 0.3.1 for the matching diagnostic bridge.

# Nightlamp Bible release history

[Back to the reader guide](README.md)

## 2.7.22

- Long-press word study previews the matching Tyndale dictionary article and opens dictionary search for the selected word.
- Previously read verse numbers are shaded during chapter rendering using saved lifetime progress; daily reading credit remains unchanged.

## 2.7.21

- Compact inline highlighting action buttons: 24px circles matching color swatches, with 14px icons and expanded pointer areas. Main toolbar and highlighting behavior unchanged.

## 2.7.19

- Home and Journey share the orange streak flame. A launch screen covers startup until Home or Quiet Place is ready, with import progress on first use.
- Updated the Nightlamp logo, app icons and README banner.
- Opening Word by Word Highlight in Bible marks the selected verse read immediately. Reopening it keeps the same daily count. Quiet Place still pauses tracking.
- Reading activity uses eight soft-color icons that stay consistent across devices.
- Journey now shows Plans completed and Chapters read. A chapter counts once across all journeys when every verse has been read.
- Week and Month charts display daily verse totals above the bars.

## 2.7.18

- The Bible reader estimates pace from pauses between forward scrolls. It starts at 240 words per minute and can adjust up to 360 during the session. Brief adjustments preserve time on the same verse. A new session starts at the default pace.
- The next visible verse can start immediately. The shortest reading interval in Bible is two seconds. Scroll keeps its existing timing.
- A subtle tint on the verse number marks verses read today. The dots and active timing indicator are gone. Quiet Place stays free of progress markers.

## 2.7.17

- Bible reading contributes to Journey one verse at a time, even when you leave partway through a chapter. Completed goals appear in gold on the Scripture calendar.
- Settings groups reading, Quiet Place, narration, celebrations, study tools, data and updates. The gear at the top opens Settings, and Quiet Place has its own gear.
- Notes, Saved and Highlights use consistent instructions and dates. Notes show an update date only after an edit.

## Earlier releases

The following notes describe each release at the time it shipped. For current setup instructions and feature availability, see the [README](README.md).

## Nightlamp Bible 2.0.0 — Salvation Scroll (development preview)

This version extends the original app rather than replacing it. The original IndexedDB database name and version are unchanged; the new progress data is stored under the `journey-v2` settings key. Notes, highlights, bookmarks, translations and original reader tools remain in their existing stores.

### Run locally

Extract the ZIP, open a terminal in the folder containing `index.html`, and run `python -m http.server 8000` (Windows also supports `py -m http.server 8000`). Open http://localhost:8000 in Chrome or Edge. Do not open index.html directly as a file. No npm install or build step is needed. First launch imports the selected Bible translation; offline caching requires an initial online load. On GitHub Pages the files may be served as before.

### What's new

- Home dashboard and six-section navigation; single-verse Scroll with swipe, mouse wheel, arrow keys and previous/next buttons.
- Reader modes: sequential, randomized discovery, Jesus and His Teachings (curated Gospel chapters, not red-letter-only), saved verses, custom book, plan day.
- Scroll typography, font size, alignment, spacing, color themes, accent, minimal controls and notifications.
- 200 achievements with seven rarity levels, filterable dashboard, SVG shield artwork, dates and progress.
- Shared canonical reading progress, daily goals, streaks, lifetime days, reading time, 66-book completion tracker, chapter map and activity heatmap. KJV reference numbering is the baseline; translations with different numbering may require KJV for full completion.
- 40 Scripture reading plans, with daily passages, plan progress and completion. Topic plans are curated Scripture schedules, not professionally reviewed devotionals or treatments. No separate daily prayers or commentary are included yet.
- JSON export and restore of journey data and study records (restore replaces journey progress and merges notes/highlights/bookmarks).

### Testing and limitations

This is a development preview: JavaScript syntax and data counts were checked. Browser automation in the development environment was blocked by browser administrator policy, so full end-to-end behavior, touch handling, installation, offline caching, migrations and backup restore still require testing on your devices. Reading detection estimates engagement using foreground visibility, inactivity and word-count-based dwell time; it cannot verify comprehension. Some visual details (unique illustrated medals, richer plan artwork, fully hidden controls, advanced animations and a complete traditional-reader redesign) are not implemented. The existing translation files were preserved as supplied; confirm redistribution rights before publishing.

Suggested branch: `feature/salvation-scroll`. Test on a separate URL/profile first; backup existing study data before deploying.

### 2.0.2 — Unified reading experience

- One settings dialog via the header gear or Scroll's Aa shortcut. Translation, highlight labels, backup and daily goals remain available.
- Shared theme, font size, font family, alignment and verse-number settings for both reading modes. Fixed accent, line height and font weight simplify appearance. Existing journey progress is retained.
- Large verses can scroll internally; swipe/wheel again at the edge to advance. Previous/Next buttons remain available.
- Journey now opens a compact overview with separate Achievements, Bible Completion and Reading Activity screens; select a book to see its chapter grid.
- Service worker cache updated to 2.0.2. For local testing, reload after the new worker activates (or close and reopen the tab). Do not clear site storage if you want to retain progress.

### v2.0.2 — interface cleanup
- One settings entry; compact Scroll actions fade after 3.5 seconds and return on interaction.
- Animated daily goal flame (respects reduced-motion preferences).
- Journey overview includes reading history; separate earned and locked achievement collections.
- Full-width Bible reader, chapter arrows beside selectors, top-bar Scripture search, themed book picker and reflection/confirmation dialogs.
- Existing IndexedDB names and journey-v2 setting key retained. Browser installation prompts remain browser-controlled.

### v2.1.0 — Immersive update
- Independent Bible (18px default, 12–26px) and Scroll (28px default, 16–32px) sizing; new Nightlamp purple default for new users, existing theme preferences retained.
- Swipe-only mobile Scroll with desktop wheel/keyboard support and one-time gesture hint; existing Bible chapter navigation and toolbar retained.
- Active / Discover / Completed plans, daily verse, real daily activity graphs and 13-week calendar.
- 41 original procedural landscape WebP assets bundled locally (illustrations, not photographs); image downloads were unavailable during development. Service worker precaches them for offline use.
- Existing IndexedDB settings key and records preserved. Start via `npx.cmd http-server -p 8000 -c-1` and use the same origin to retain data.

### v2.2.0 — Daily devotional journey
- Plan reading progress is saved per day and resumes at the first unread verse. Automatic timed tracking remains; a manual Mark verse as read control is available in plan mode.
- After reading all assigned verses, complete three optional written reflections, a prayer, and an encouragement/application goal. All 40 plans use passage-referenced prompts and topic-specific prayer/goal templates; Finding Peace day one has individually written content. Reflections are stored locally in the existing journey record and included in backups.
- Home and plan detail show daily verse progress and overall day completion.
- Verse-only bookmark interface; old chapter bookmark data remains in storage/backups to prevent loss but is not shown or counted toward new bookmark achievements.
- Larger rhythm dots and color-coded highlight filters.

### v2.2.1 — Mobile polish and personal study
- Full-bleed photographic plan cards, clearer day/verse progress and compact plan reading controls; plan search removed, category filter retained.
- All Scripture and Testament achievement descriptions shortened; category and rarity filters grouped into one expandable control.
- Basic reading settings with Advanced appearance disclosure; Fade is the default for new or reset preferences. Existing preferences remain intact.
- Note types can be added, renamed or removed. Removed types display as Uncategorized without deleting notes; note type definitions are included in new backups.
- Separate Bookmarks and Highlights tabs. Reflection questions appear individually, with optional expandable private responses, and the final completion button is centered.
- Light accent is violet, Dark uses charcoal/slate, Nightlamp uses brighter purple surfaces. Forest unchanged.
- All 40 replacement WebP photos are bundled and precached. Existing progress/storage keys retained; service-worker cache bumped.
- Validation: ES module syntax, unique HTML IDs, image decoding, plan references, and ZIP integrity. Interactive browser tests could not be completed in the build environment.


### v2.2.2 — Scroll icon repair
- Integrated circular action button styling into the loaded journey stylesheet.
- Added explicit SVG dimensions; retained bookmark and highlight active states.
- Updated offline cache version without changing personal data storage.

### v2.2.3 — Unified Reader icons
- Reader toolbar uses compact 30px circular controls with 16px SVG icons; Scroll retains 44px controls.
- Saved and highlighted states are reflected in the icon colors; bold and underline retain active indicators.
- Renamed the visible Bookmarks tab to Saved without changing database fields or IDs.
- Corrected save/remove and highlight/remove notifications in Scroll.
- Updated the offline cache version; existing storage remains compatible.

### v2.2.4 — Rarity celebrations and unified notifications
- Shared standard toast module for Bible Reader and Salvation Scroll; dark glass styling, elevated position and two-second fade.
- Seven achievement rarity palettes, progressively longer celebrations and stronger glow; queued individually so standard notifications do not cancel achievement celebrations.
- Preserves existing achievement definitions and local data. Reduced-motion support.
- Local development: `testAchievement('Common')`, `testAchievement('Eternal')` or `testAchievement('A Year in the Word')` previews a celebration without granting an achievement.
- Consolidated obsolete notification CSS, duplicate rules and superseded theme declarations. Updated offline cache to include the notification module.

### v2.3.0 — Shared Study

Saved verses, verse notes, full-verse highlights, bold and underline now use a common `SHARED|book|chapter|verse` record, regardless of selected translation. Bible text remains translation-specific. This applies to the Reader, study lists, and Scroll (which retains its highlight icon indicator). Reading progress and achievements retain their existing storage. Data remains local to the device/browser.

**Migration:** before first launch, export a v2.2.4 backup. On startup, original translation-specific records are preserved in storage and included in future backup exports, but are excluded from active lists and statistics. Migration combines active saved/bold/underline flags, chooses the newest non-empty highlight color, combines distinct non-empty notes with translation labels, and retains the newest note category and any favorite status. Alternate original values are retained in the legacy backup records, not displayed as separate active highlights or notes. Subsequent edits/removals in any translation update the shared record; startup migration never recreates a cleared shared record. Restoring a legacy backup converts its records using the same rules; restore merges records into existing storage as before.

Shared records match the canonical book/chapter/verse number, not individual words or semantic equivalence. Versification differences and absent verses may require special mapping in future versions. Word highlighting is not included in this release.

**Adding translations:** the six existing translations are registered centrally in `js/translations.js`. To bundle another XML, confirm its license and numbered book/chapter/verse XML structure, validate verse references against the canon, register a new verse store and bump `DB_VERSION` in `js/db.js`, add its metadata to `js/translations.js`, and add its XML to the service worker precache list (with a new cache version). Chapter loading and search both use the shared translation registry. No new XML files were provided for this build.

**Tests:** run `node tests/study-data.test.mjs` to verify reference keys, conflict merging and idempotent migration. JavaScript syntax was checked; interactive browser navigation was blocked by the development environment, so verify switching translations and editing notes on your device before public deployment.


### v2.3.1 — Expanded Translation Library

24 translations in 12 languages; language-grouped selection. The 18 new XML files are kept unchanged and imported into dedicated IndexedDB stores on first selection (internet required on first use). Database schema upgrades from 3 to 4 without deleting existing stores. Imported Bibles are available offline; new XML files are cached on demand rather than all being downloaded at installation. UI and canonical book labels remain English. Translation identifiers follow supplied filenames; exact edition/licensing not verified. KJVA includes 14 additional books in the original XML but only its 66 canonical books are exposed in the app. Shared study uses numeric references, not semantic versification alignment. Some files omit or number verses differently; see data/translation-audit.json. Switch to KJV if a reading plan requires an absent verse. Verify rights before public redistribution.

### v2.4.0 — Deeper in the Word

- Reader: select a verse, tap the highlighter, then **Words / phrases**. Scroll: tap the highlighter and choose **Words / phrases**.
- Tap words to select them; toggle Phrase mode and tap two endpoints for a contiguous selection. Apply one of five colors, bold, underline, remove color or clear selected formatting. Save changes to commit, Cancel to discard.
- Word formatting is shared between Reader and Scroll within the same translation. It is intentionally separate across translations; whole-verse study data remains shared. Exact text and segmentation checks prevent incorrect highlights if the underlying text or tokenizer changes.
- Word formatting is saved in the existing shared verse record, included in JSON backup/restore, and works offline. No database schema change is required. Highlights tab lists word-highlight colors for the current translation; achievement counts remain unique by verse.
- Whole-verse styles remain independent: clearing selected words does not remove a full-verse highlight, bold, or underline.
- Automated checks: `node --experimental-default-type=module tests/word-study.test.mjs` and `node --experimental-default-type=module tests/study-data.test.mjs`. Browser integration test could not navigate because the execution environment blocked local browser navigation; test both reading modes and backup/restore on your device before public deployment.

### v2.4.1 — Study Experience Refinement
- 15 built-in highlight colors; up to five favorites and editable color meanings (Settings → Highlight meanings). No custom HEX colors.
- Shared color picker in Reader and Scroll, with expanded palette and color filtering.
- Natural paragraph selection, scrollable verse pane, fixed formatting controls, 30-action undo and redo, and unsaved-change confirmation.
- Long press a formatted word to edit, remove formatting, or copy it. Touch behavior should be verified on real devices.
- Existing study keys and database schema retained. Color preferences included in new backups.

### v2.4.2 — Quick Study & Interface Consistency
- Shared SVG icon definitions and circular navigation/close/formatting controls; matching themed dialog surfaces and backdrops.
- Long-press any Scripture word to open Quick Word Studio. The five favorite colors expand to all 15. Bold, underline, and color changes save immediately; removing color preserves other formatting. Copy feedback is shown inside the open dialog.
- The full word/phrase editor uses circular formatting controls, a short Save label, and a themed discard confirmation rather than browser confirm().
- Original-language study panel and a reference/translation/word-index context adapter for future verified Hebrew, Aramaic and Greek alignment/lexicon data. No original-language definitions or guessed mappings are included.
- Existing shared verse data and translation-specific word records retained; no schema change. All 24 translations, 15 palette IDs and existing themes retained.
- Validation: Node syntax and existing automated suites; isolated Chromium component tests for quick editing, unformatted word long-press, all colors, translation isolation and confirmation. Full app navigation and physical mobile touch testing remain to be verified.

### v2.5.0 — Beyond the Translation (initial build)
Open Quick Word Studio and expand Original-language study to explore the corresponding STEP source reference manually. Select an original token to inspect gloss, extended Strong identifiers, morphology and occurrence references. Settings → Original-language study offers lexicon search and an optional offline pack. Source numbering differs from some translations; use the source chapter:verse field to inspect adjacent passages. No automatic translated-word mapping or interlinear alignment. Hebrew/Aramaic glosses are extracted from TAHOT, not full TBESH definitions (permission required). Greek TBESG entries included. See data/original/ATTRIBUTION.txt for source and changes. Regenerate with `python tools/build-step.py path/to/STEPBible-Data-master.zip`.

### v2.5.1 — Original Language Studio
Dedicated themed study dialog with fixed header, source book/reference navigation, right-to-left Hebrew token order, compact grammar and lexical cards, expandable source metadata, and clickable occurrence references within the source studio. English gloss suggestions are token matches only, not verified alignments. Grammar is attached to an individual identifier only when source component counts align; ambiguous tokens show whole-token grammar. STEP data and optional cache remain unchanged. No database migration required.

### v2.5.2 — Concordance & Study Refinement
- Single (default), Multiple and Phrase selection; switching modes clears selection, not saved formatting. Select All is unavailable in Single mode.
- Conservative English word-form suggestions with exact-match priority; these are not verified translation alignments.
- Consolidated word headers and gloss cards, compact grammar with full source descriptions retained.
- Concordance book filtering, source verse distribution counts and paged STEP English gloss previews (not translated verse text). Matching lexical identifiers are emphasized. Source numbering and variants are preserved.
- No storage schema or original-language dataset changes.

### v2.6.0 — Study Library
Optional Tyndale study notes, book introductions, profiles, themes and Bible dictionary. Open from Dive Deeper or Settings. Data is converted to book/letter JSON and cached on demand in a separate cache. Source reference matching is numeric, not verified versification alignment. Original Nightlamp study notes remain unchanged. See data/study/ATTRIBUTION.txt for CC BY-SA 4.0 attribution and conversion changes. Supplemental maps, images, charts and textboxes are not integrated in this release.

### v2.6.1 — Study Interface Refinement
- Centralized source credits in About Nightlamp, with discreet information buttons in study dialogs.
- Dive Deeper displays relevant imported passage studies directly.
- Study Library uses icon tabs, readable passage references and dependent book/chapter/verse dropdowns based on the bundled 66-book canon. Changing the book or chapter resets dependent selections; results refresh automatically. Source and translation numbering can differ.
- Biblical Lexicon includes language filters and recent word searches.
- Existing study data and offline packs remain compatible; no database schema change.

### v2.6.2 — Dedicated Study tab
- Replaces Timeline navigation with a full-page Study Library. Timeline data and functions remain dormant.
- Shared embedded/modal library, persistent active category border, equal-width tabs and compact Dictionary label.
- Scripture preview refreshes with the selected reference in the embedded library. Existing modal shortcuts remain available.

### v2.6.3 — Refinement & Accessibility (test build)

- Scroll remembers its last non-plan mode and independent positions; Discover retains its shuffled order. Non-plan counters show unique completed verses, not queue position. Older per-mode counts cannot be reconstructed; the existing overall Bible reading history is preserved.
- Custom Book offers **Choose another book…** without switching modes.
- Daily plan back control is on the left. Read is available from reflection; completed days remain completed during review.
- Notes and Saved display independent added/updated dates. Historical dates that were never recorded are shown as unknown.
- Highlights open and scroll to their verse.
- Share and Read Aloud controls on Daily Verse, Reader and Scroll. Share uses the device share sheet when supported, otherwise clipboard. Speech uses browser/device voices; optional chapter continuation in Reader. Background playback and offline voices depend on the device.
- Optional red-letter display for selected KJV passages only. Bundled XML lacks speaker annotations; other passages/translations are unchanged. This is not a complete red-letter Bible.
- Existing navigation, study datasets and database schema retained. No Canvas, Memory Studio, Connections or Compare features in this release.

Validation: JavaScript syntax checks and six automated test suites passed. Browser smoke testing was blocked by the execution environment; test the UI, native sharing, speech and service worker update on your own device before deployment. Export a backup before updating. Do not clear IndexedDB or site data.

### v2.6.4 — Embedded red-letter Scripture

Speech markup is embedded in existing XML using `<wj>`; the importer stores normalized speech offsets with Scripture records. Existing cached annotated translations refresh on selection, without clearing study stores. KJV: 2,029 annotated verses; KJVA: 2,029. Other English translations have limited exact-word matches; no foreign-language coverage yet. Source markup is CC0; see `tools/red-letter-source.txt` and `tools/red-letter-coverage.json`. Source speaker accuracy has not been independently audited.

### v2.6.5 — Phase 1 red-letter expansion

KJV-derived speech projections embedded in the existing NIV, ESV, NLT, NASB and CSB XML files using whole-verse and quotation-boundary rules. No Scripture wording changed. These are provisional projections, not publisher-certified red-letter editions. Unresolved and absent references are listed in `tools/red-letter-phase1-report.json`. Updated translations refresh via speech XML revision 2; other translations retain revision 1. No personal study stores are cleared.

- NIV: 1,820 annotated verses; 209 unresolved, 0 absent references.
- ESV: 1,882 annotated verses; 147 unresolved, 0 absent references.
- NLT: 1,791 annotated verses; 230 unresolved, 8 absent references.
- NASB: 1,876 annotated verses; 147 unresolved, 6 absent references.
- CSB: 1,841 annotated verses; 180 unresolved, 8 absent references.

### v2.6.6 — Audio & Narration

- Category-based Settings navigation preserves existing settings; dedicated Audio & Narration submenu.
- Shared speech controller with play/pause, stop, skip, current verse, chapter progress and temporary follow-along selection.
- Pause cancels the current utterance; resume restarts that verse to avoid unreliable mobile pause support.
- Device voice selection, preview, speed, pitch, volume, language matching and local voice preference. Preferences are saved with Journey settings.
- Optional continuation to the next chapter within the same book. Stops when leaving the reader, changing translation or opening Settings.
- Compact playback controls remain available when full player is disabled. Speed changes apply to the next utterance.
- Voice availability and offline support depend on browser and device. No audio models or paid APIs included.
- Automated speech controller tests use a simulated speech engine; actual audio and mobile layout require device testing.

### v2.6.7 — Scroll and Plan narration synchronization

- Keep the audio player synchronized with the visible verse when swiping in Salvation Scroll or daily plans. Playing sessions continue, paused or completed sessions become ready to play the new verse. Stop on queue changes and missing verses.

### v2.6.9 — Achievement audio fallback

- Fall back to HTML audio when Web Audio is unavailable, suspended or fails.
- Log playback errors instead of silently skipping audio.
- Preserve achievement queue, rarity mapping and volume preferences. Browser autoplay policies still apply.

### v2.6.8 — UI consistency and achievement sounds
- Shared 32 px circular Scripture actions with 16 px SVG icons in Reader, Verse of the Day, Salvation Scroll and plan reading.
- Removed the redundant audio Stop button; Close still stops narration. Playback controls remain centered.
- Local achievement sounds: Common–Epic use `unlock.mp3`; Legendary, Mythic and Eternal use `unlock2.mp3`.
- Achievement sound toggle and independent volume under Daily Goals & Notifications. Sounds follow the existing notification queue and are cached offline; browser audio permissions may require interaction first.
- No Scripture XML or database schema changes. Sound assets were supplied by the project owner; confirm redistribution rights before publishing publicly.

### v2.6.10 — Update & Data Protection
- Checks the online release marker at startup, when reconnecting, when returning to the app, and manually in Settings → About Nightlamp.
- Downloads the required application files before offering an update; waits for approval or for all older windows to close. Save open edits before updating.
- Cache repair refreshes application files for the current release without clearing IndexedDB, localStorage or optional study packs. A failed network download leaves the existing files in place.
- Optional backup export before updating, with the last export date in About and Data & Storage. Verify the downloaded JSON is saved; browser deletion is not recoverable from the app itself. The existing backup format and restore behavior are unchanged.
- First upgrade from older releases: close all Nightlamp windows and reopen online. If stuck, visit `update.html` at the same deployment URL (e.g. `https://isev7n.github.io/Nightlamp-Bible/update.html?fresh=2610`) and use the safe updater. Do not clear site data.
- Future releases: bump `APP_VERSION` in `js/updates.js`, `VERSION` in `sw.js`, `version.json`, and the displayed version in `index.html` together. Publish the complete release before testing updates. Old unscoped legacy caches are retained to avoid deleting another deployment's cache; only obsolete scope-specific application caches are removed.
- Automated checks: `node --experimental-default-type=module --test tests/*.mjs`. Actual mobile update and backup download require device testing.

### v2.6.11 — Narration & Mobile Experience
- Explicit narrator selection takes priority; normalized Android locale tags, grouped voice list, current-language filter, live refresh and unavailable-voice warnings. Preview uses the selected narrator and locale. Device engines may still substitute voices.
- Quick Word Studio suppresses native selection on interactive Scripture and offers a Study Library shortcut at the current verse. Editable fields retain native selection.
- Existing database and update manager retained.

### v2.6.12 — Fluid Scroll Experience
- Finger-tracked vertical paging with adjacent verse previews, distance/velocity snap, cancellation and boundary resistance. Mouse drag and existing keyboard/wheel navigation supported.
- Long verses that exceed the viewport retain native scrolling and edge navigation. Reduced-motion preference removes snap animation.
- Preview pages are inert and do not change reading progress or narration until a transition commits.
- Quick Word Studio study shortcuts share the same button classes.
- No database migration; existing application update and backup mechanisms retained.

### v2.6.13 — Scripture Drag Fix
- Ignore descendant lost-pointer-capture events when touch capture transfers from a word to the scroll stage; still cancel when the stage itself loses capture.
- Match the touch policy of Scripture words to the fluid paging stage; preserve native scrolling for long verses and stationary long-press word study.
- No database changes.

### v2.6.14 — Reading Continuity

- Bible Reader remembers the last visible verse and its scroll offset independently of Salvation Scroll and Plans.
- Restores the location when returning to Bible, restarting, or switching translations; explicit navigation still takes priority.
- Includes reader position in backups; older backups remain supported. No database schema changes.

### v2.7.0 — Guided Bible Study Foundation

- All 40 existing plans (1,052 lessons) now have individually editable source JSON files under `data/plans/`. Existing IDs, day order, and Scripture are unchanged.
- `data/plans.json` is a generated, offline-cached runtime catalog. Build with `node tools/plan-library.mjs`.
- Local Plan Creator: run `node tools/plan-creator.mjs`, open `http://127.0.0.1:8765/`. Edit and preview lessons, save to source, automatically rebuild, or publish new plan drafts with new IDs. Published day structure is protected.
- Optional pre-reading introduction and Scripture explanation before the first reflection question. Finding Peace day 1 demonstrates the new format; remaining lessons retain their migrated text pending editorial revision.
- Existing progress and reflection storage are unchanged. See [Plan Creator guide](tools/PLAN-CREATOR.md) for workflow and cache refresh instructions.

### v2.7.1 — Devotional Experience Refinement

- Daily Plan Scripture uses swipe navigation and the existing automatic reading timer; manual read and continue-reading controls are removed. The final verse offers a continuation only when all verses are read. Back steps through Scripture to the introduction.
- Dedicated Understanding screen (when content is supplied), optional Key Truth, uniform stage indicators and bottom back navigation. Previously completed stages remain reviewable. Plans tab returns to the plan overview, then library.
- Future days require all preceding days to be completed; previously completed days remain reviewable. No calendar-day waiting period. Lesson location and verse index are stored with existing devotional progress.
- All seven Finding Peace lessons have newly authored devotional drafts; existing Scripture and day boundaries are unchanged. Other plans retain their previous content. Plan Creator supports optional `keyTruth`.
- Red-letter rendering uses the existing translation-specific annotations and appearance setting; plan action icons remain visible. Browser/device validation remains required.

### v2.7.2 — Lesson navigation hotfix
- Handle invalidated pointer capture during swipe cleanup.
- Allow a final upward swipe to advance only when all required verses are read.
- Remove nested borders from lesson progress labels and improve active-state contrast.
- No changes to plan content or saved data schema.

### v2.7.3 — Devotional artwork and visual polish
- Restores SVG stage icons with existing completion check marks.
- Introduction screens display the plan cover by default; optional lesson-specific WebP artwork is editable in Plan Creator. No new unique images are bundled.
- Put a local image in `assets/lessons/`, set the lesson `artwork` field to its relative path, and rebuild the catalog. Custom artwork is included in the offline release cache. Bump the release version when deploying new content.
- Existing lesson text, Scripture order and progress storage are unchanged.

### v2.7.4 — Daily completion celebration
- New daily devotional completions display a theme-aware SVG seal with an upright check, slow rotation, sparkles and a downward exit. Existing completed days do not replay it. Reduced-motion preferences show a static confirmation. No new assets or storage changes.

### v2.7.5 — Daily completion audio and devotional editorial batch
- Bundles `assets/audio/daycomplete.mp3` and extends the completion celebration to 4.833 seconds. Separate completion sound and volume preferences (enabled, 80% by default) in Daily Goals & Notifications. Completion audio takes priority over achievement audio; new achievement notifications wait until the celebration finishes. Reduced-motion mode keeps the short static confirmation. Browser autoplay restrictions may require a prior tap.
- `testLessonDay(1)` in the developer console previews the celebration and audio without modifying reading progress. Wait at least 5.5 seconds between theme tests.
- First editorial batch: 49 of the first 72 lessons are complete drafts (7 Finding Peace retained, 7 Walking with Jesus, 7 Overcoming Fear, 14 Dealing with Anxiety, 14 Hope Through Depression). Remaining Walking with Jesus days 8–30 retain legacy content. Drafts have not received independent theological or clinical review. Devotionals are not a substitute for mental health care.
- All published plan IDs, day order and Scripture references are retained. Previously saved reflection answers remain stored by question index, so answers from older editions may no longer match the revised prompts; export a backup before updating. No database schema change. Existing plan artwork fallback is retained; no new daily images in this release.
- Validation: 31 Node test suites/subtests passed, including mocked completion audio routing; actual mobile/Firefox playback and visual timing require device testing.

### v2.7.6 — Update reliability and devotional expansion

- Update banner now shows saving, activation, reload and retry feedback. Installation rechecks a missing waiting worker and verifies the controlling worker's version before reloading, including when another tab activates it first. No personal storage is cleared.
- Finished Walking with Jesus (days 8–30) and drafted all 14 Finding Your Purpose lessons. First six plans now have complete editorial drafts (86 of 1,052 lessons). Original plan IDs, day order and Scripture assignments remain unchanged. Existing saved reflection answers are retained and may refer to earlier prompts.
- Individual lesson artwork remains optional with existing plan-cover fallback; no new image assets in this release.
- Validation: 33 automated tests passed, including controller-version polling and timeout tests. Real Firefox/mobile service-worker upgrades still require testing. The first upgrade from an older release runs the older updater; if necessary, use the existing safe updater at `update.html` after exporting a backup and closing other Nightlamp windows.

### v2.7.8
- Redesigned all 38 lessons in plans 7–10 as editorial drafts, preserving published Scripture sequences and IDs.
- Retained the v2.7.7 update mechanism; version identifiers advanced.

### v2.7.9 — Devotional depth, batch 1
- Expanded ten existing drafts: Finding Peace days 1–7 and Walking with Jesus days 1–3. See `tools/DEVOTIONAL-EDITORIAL.md`. All Scripture assignments and IDs preserved; existing answers may correspond to older prompts. No independent review yet.
- No updater behavior or storage changes; version identifiers advanced.

### v2.7.10 — Devotional depth, batch 2
- Expanded Walking with Jesus days 4–13; 20 cumulative expanded drafts. Preserved Scripture, IDs, other lessons, updater behavior and storage. Existing reflection answers may correspond to older prompts. No independent editorial review yet.

### v2.7.11 — Devotional depth, batch 3

Expanded Walking with Jesus days 14–23 to the editorial depth standard (30 cumulative expanded drafts). Preserved published Scripture sequences and IDs. No functional changes to the updater or database. Expanded drafts remain pending independent editorial review.

### v2.7.12 — Devotional depth, batch 4

Expanded Walking with Jesus days 24–30 and Overcoming Fear days 1–3. Forty cumulative expanded drafts; original Scripture assignments and lesson IDs preserved.

### v2.7.13 — Devotional depth, batch 5

Expanded Overcoming Fear days 4–7 and Dealing with Anxiety days 1–6 (50 cumulative). Two substantial Understanding the Message paragraphs per new lesson. Scripture assignments and IDs unchanged. Editorial drafts pending independent review.

### v2.7.14 — Coming Soon plans

New Testament in 90 Days and The Bible in One Year remain visible in Discover but cannot be started or resumed. Existing progress is retained. Prioritize the other 38 plans, starting with shorter plans. No devotional content changes in this release.

### v2.7.15 — Devotional expansion

Completed Dealing with Anxiety (days 7–14) and Learning to Forgive (days 1–7), bringing the expanded draft total to 65. Retains the Coming Soon locks and all published Scripture sequences.


### v2.7.16 — Reading rhythm and Quiet Place

- Daily goals now celebrate once when newly completed (default 10 distinct verses), with an optional animation and completion sound.
- Bible and Scroll contribute to the same Journey totals. Visible Bible reading continues to count time after the visible verses qualify. Foreground, visibility, inactivity, and scrolling checks guard the reading clock; one Bible verse qualifies at a time. This is an estimate of active reading, not eye tracking.
- Quiet Place under Settings → Reading Appearance removes app navigation and pauses analytics and celebrations. It retains chapter navigation, shared highlighting/saving, and Settings. Its verse numbers can be toggled independently.
- Continue Your Journey rotates 30 bundled starter images by local calendar date; replace the WebP files in assets/journey.
- Existing totals and saved study data are preserved; prior time that was not recorded cannot be reconstructed.


## 2.7.20 — Inline highlighting and selected-verse copy
- Double-tap a verse or use its highlight toolbar button to open the inline palette in Reader and Salvation Scroll (including plan reading).
- Tap words to select/deselect; apply colors, remove color, or preserve word-level bold/underline via compact controls. No selected words means whole-verse color.
- Undo is limited to the open verse session; closing, changing verses or navigating ends it. Existing study records and palette preferences are retained.
- Long press opens word study with contextual STEP gloss suggestions where available, and both study destinations.
- Reader Copy now copies only the selected verse and its reference.
