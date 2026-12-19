# Staging 2.8.8
- Every single-select control retains the original value, selected text, options and change listeners. An accessible real button overlays each control; no native select touch interception. Dynamic controls are enhanced as they appear.
- Release discovery offers Install now or Later. Browser-managed preparation can continue quietly; Settings → Software updates displays actual progress. Later suppresses the notice for that release in the current session. Check now can reopen it.
- Install now flushes reading progress, displays the original icon with two smooth translucent waves, and waits for the matching worker to control the page before completing and reloading. The total indicator uses completed file counts (download 0–70%, verification held at 70%, cache install 75–96%, confirmed activation 100%). No simulated percentages.
- A prepared worker may naturally activate when all old app windows are closed; the web platform controls that lifecycle. No application-driven activation without Install now.
- The new UI runs from 2.8.8 onwards. Upgrading from 2.8.7 may still display the old updater on that first transition.
- Test on Android: book, chapter, translation, Study chapter/verse, map layers, Scroll modes, plan category, note type, highlights and settings. Verify choices fire once and stay themed; try repeated taps, scrolling, Android Back.
- Test future update detection with Later and Install now, slow network, interrupted connection, background prep, progress and final reload. Export a backup first. Do not clear local data. Staging only.
- Patch applies to the exact 2.8.7 project; extract over it allowing replacements. Full ZIP is the whole PWA source, not an APK.
