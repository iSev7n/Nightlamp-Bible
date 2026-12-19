# Nightlamp Bible 2.9.0 — Explore the Word

Official production web release, promoted from staging 2.8.1–2.8.9 with final Android clipboard feedback correction.

## GitHub Desktop
- Summary: Release 2.9.0 — Explore the Word
- Description: Promote the tested staging enhancements to the official Nightlamp Bible production channel. Includes offline Scripture Geography, expanded dictionaries, reading-first navigation, organized Settings, themed dropdowns, animated consent-based updates, live text-size previews and single Android clipboard feedback. Retains production storage identifiers, themes, artwork and the native widget protocol.

## GitHub Release
- Tag: v2.9.0
- Title: Nightlamp Bible 2.9.0 — Explore the Word
- Description: See the 2.9.0 entry in CHANGELOG.md or release.json for the full release notes.

## Apply the patch
This ZIP is a cumulative replacement-file patch against the archived official web 2.8.0 ZIP—not the staging repo. The patch includes changed files and new offline assets. No previously shipped archive path needs deletion.
1. Export a production backup on your own phone. Keep the previous Git commit and existing signed APK.
2. Extract the patch. Copy the contents of its inner Nightlamp-Bible folder into the root of your existing production Nightlamp-Bible GitHub Desktop checkout. Merge folders and replace matching files. Never delete .git or overwrite your separate GitHub Pages origin repo.
3. Review the Changes tab, commit with the summary and description above, and push. Wait for GitHub Pages to finish deployment.
4. Verify production version.json says 2.9.0 and release.json says production. Use Check now in the previously installed app. The initial transition may still show the old updater, which belongs to the currently installed version. Later updates from 2.9.0 will use the new consent and water-fill UI.
5. Confirm actual production reading history, notes, streaks, highlights, plan progress, theme and widgets remain present. Test Scripture > Share > Copy verse, Home > Verse of the Day > Copy and Scroll copy. On Android expect only device clipboard feedback; if clipboard access is blocked, Nightlamp still reports the failure. Older Android/device configurations may not show system feedback.
6. Test offline geography and dictionary, selectors, text-size settings, and airplane-mode reading. Only after device testing, create the GitHub release tag targeting the verified production commit.
7. No APK rebuild is required for these web changes: the production Android TWA continues to load the same verified production URL. Existing production package and signing key are unchanged. Do not relabel the existing APK as a newly built binary; attach it only if needed and clearly distinguish wrapper version from web version.

## Local-data compatibility
The production IndexedDB name nightlamp_bible, schema version 4, existing journey-v2 record, backup v2 format, reader position key, original-language and study cache identifiers, and the previous production bridge (including legacy handshake) are kept. The staging app remains independent. Do not clear site data or uninstall the APK to update the web application.

## Verification
Automated tests cover clipboard writes/failures, release channels, native widget synchronization protocol, existing storage identifiers, resource paths, themed controls and typography helpers. Physical Samsung clipboard behavior, installed TWA widget behavior and live Pages deployment are final owner-side checks.
