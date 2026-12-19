# Staging 2.8.7 — Unified themed dropdowns

All app single-select dropdowns use a shared, theme-colored picker. The original controls, options and change listeners remain in place. Translation choices use short codes, an English grid and other language names under their codes; selected choices show a check. Long numeric lists become a grid; long nonnumeric lists include search. Disabled/hidden choices are respected. Escape, the close button or tapping outside dismisses without changing the choice. A first-use translation still imports through the existing import dialog. No download badges are shown in the selector itself.

## Device checks
- Tap the translation selector from Scripture, My Bible, Study and Settings. Try a new language and switch back, checking reading position and data.
- Open book, chapter, note type, highlight filter, chapter/verse in Study, map layer and Scroll mode.
- Open Settings theme, fonts, voice and other selectors; change a preference and restore it.
- Try tapping outside, Escape/Android Back, rapid repeated taps and scrolling through long lists. Check the native Android list never appears.
- Switch light, forest, dark, sepia and other themes. Physical phone testing is necessary.
- Export a backup before deployment; do not clear storage. Staging only.

The patch is for the exact 2.8.6 project. Extract the included project folder over the existing project, allowing replacement. Neither ZIP is an APK.
