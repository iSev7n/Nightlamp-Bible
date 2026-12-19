# Staging 2.8.6

Scripture | My Bible | Study | current translation. The header is hidden across all three Bible tabs, and Home still provides Search and Settings. Scroll's existing focus behavior is unchanged.

The compact right-hand control is a native, keyboard-accessible translation picker, populated from the same 24 translations as Settings. Options not yet imported are marked Download/import. Existing cached XML can be imported offline; uncached files require a connection. Both controls are disabled during a switch. The active version changes only after the selected Bible has been imported and the preference saved. Shared notes, saved verses and whole-verse formatting are unchanged; word highlights remain translation-specific. Book/chapter, numeric reading reference and selected verse are preserved when present. Translations may number or omit verses differently. The current Study category, reference and dictionary query are retained; map zoom and expanded article state may reset when the Study view refreshes.

## Acceptance testing
1. Export a backup and deploy to the **staging repository only**, using the full ZIP or the 2.8.5-only incremental patch.
2. Open Bible. Confirm the three tabs and short active version fit at narrow phone widths in all themes, without losing bottom navigation.
3. Open a chapter, scroll to a verse, select it, then switch between KJV and NIV. Verify text, verse reference, selection and shared annotations. Switch back and verify translation-specific word marks.
4. Switch translations from each My Bible subtab and from Study (including a different passage and Dictionary). Verify the current category remains selected.
5. Open Home > Settings > Bible & Scroll. Confirm the translation matches; pick a different version here and check the shortcut. Restart and check it persists.
6. Select a translation not yet imported; observe the existing import status. After importing, disconnect and verify switching back to it works. Test an uncached translation offline and ensure the previous Bible remains active.
7. Check Scroll, plans, widgets, existing study data and update notification/install flow. Do not clear storage.

The patch contains only modified/new files and must be extracted over the exact 2.8.5 project (allow matching files to be replaced). The full archive contains the entire staging project. Neither is an Android APK.
