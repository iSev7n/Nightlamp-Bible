# Nightlamp Bible Staging 2.8.1 — Scripture Geography

This is a complete web/PWA staging release based on Nightlamp Bible 2.8.0.
It is not a new native APK. The existing staging Android companion loads the staging
website; it should not require rebuilding just for web geography.

## Install privately

1. Export a backup from the existing staging app.
2. Extract the ZIP; copy the **contents** of Nightlamp-Bible-Staging into the
   existing Nightlamp-Bible-Staging repository (not the production repository).
3. Use GitHub Desktop to review the changes, commit and push to the staging Pages branch.
4. After GitHub Pages builds, open the staging app connected to the internet.
   Confirm the header reads **2.8.1 · STAGING** and use the update banner if shown.
5. Leave it open until offline resources finish downloading.

For local testing, serve the extracted folder over HTTP on localhost, not file://.
The archive forces staging storage and rejects service-worker installs on the
canonical production project path. App data, settings, and widget snapshots
remain in the staging namespace. No migrations delete reading data.

## Check the feature

- Bible: Matthew 2 → select verse 13 → tap the folded-map icon.
- Study: Geography → Genesis 12 → compare Chapter and This verse; try the layer dropdown.
- Scroll: swipe to a verse, tap the folded-map icon, then Read Scripture.
- Try Play journey, tap a marker, pan and zoom, fit locations, select an alternative
  site at Luke 24, and open Browse atlas.
- Test Nightlamp, Light, Sepia, Forest and the other installed themes; verify text
  contrast, original icon styling, and mobile action rows.
- Once the app update finishes, disconnect internet and repeat geography tasks.
- Confirm the staging widgets still reflect the selected theme and reading activity.

## What is mapped

The release includes 22 curated chapter maps and 1,013 Atlas place records.
Other passages use provisional name matches from the currently selected translation.
A name match need not be the biblical place at that verse; no route is invented
for unmatched passages. Atlas data and all four map styles are bundled offline.
Terrain and land cover use real, generalized modern Natural Earth relief and
satellite-derived land cover. Parchment is a color treatment; outline is vector
land/water. These are not historical political boundaries or live satellite tiles.
Dashed journeys show a sequence of named stages, never a surveyed travel path.
The maps are regional, not street-level, and the curated coverage is not exhaustive.
Sources and licences are available in Settings and data/atlas/ATTRIBUTION.md.

## Validation

Run node --test tests/*.test.mjs and node tools/validate-release.mjs.
The test suite covers map references, offline asset list, staging protocol and
production-path rejection, along with the existing regression suite. Native
Android device testing should be performed before promoting any release.
