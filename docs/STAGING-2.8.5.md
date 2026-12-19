# Nightlamp Bible Staging 2.8.5

Targeted UI refinements to 2.8.4, preserving the original Nightlamp design.

- **Reader:** the branded top header is hidden while reading. Home restores access to Search and Settings. The same eight circular verse actions are centered with tighter spacing.
- **My Bible:** the main Bible tabs are Reader, My Bible, and Study. My Bible contains Notes, Saved, and Highlights, remembers the last selected subsection, and uses the existing stored data. Home shortcuts go directly to each subsection or Study.
- **Scroll:** the branded header is removed. Mode and daily reading progress hide together with the verse actions after 3.5 seconds of inactivity. Interacting with the reading area reveals the controls. Focused controls and dialogs are protected; guided-plan controls remain available.
- **Settings:** grouped navigation opens the existing controls in dedicated pages. About & Updates exposes software updates, release notes (including collapsed historical versions), offline resources, recovery, licenses and application information.
- Original logo, themes, typography, geography, dictionaries, reading plans, widget bridge and offline assets remain intact. The existing update notification and download/install progress system remains enabled.

## Staging acceptance checklist

Export a backup before testing. Do not uninstall or clear storage. Deploy to the staging repository only.

1. Compare all themes and verify existing notes, saved verses, highlights, statistics, plans and reading positions remain intact.
2. Open each Home shortcut, switch subsections and return to Reader. Select a verse and check each toolbar action.
3. Enter Scroll, dismiss the first-use tutorial if shown, wait for the controls to hide, tap the Scripture area to reveal them, switch modes and resume reading. Test guided plans separately.
4. Open Settings from Home. Navigate through each category, use Back, change and restore a preference. Review About & Updates, historical release notes, offline downloads, and recovery. Do not execute destructive recovery tests on real reading data.
5. Verify the update notification, installation progress and offline reading on the actual staging Android app.

The full ZIP replaces the staging project files. The optional incremental ZIP is for the exact 2.8.4 project only: extract its Nightlamp-Bible-Staging folder over the existing project, allowing replacement of matching files. Neither package is an APK.
