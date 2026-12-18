# Nightlamp Bible — Living Flame (2.8.0)
**First coordinated production release after staging validation · Android companion 0.4.0**

## What's new
- Living Flame: normal orange first week, Blue Embers on day 7, Golden Embers on day 14, faster early growth, new colors every week and gradually more intricate glowing outlines.
- Completed check circles stay stationary. Starting in week two, rising embers surround completed checks. Every seventh completed goal day opens a new seven-day cycle, while the total streak and today's completed goal remain intact.
- A fully evolved golden flame on day 365, a new flame starting day 366, a third starting day 731, and all three golden at 1,095 days. Three-flame artwork is capped at three years; the streak counter continues.
- Four Android home-screen widgets: Verse of the Day, compact Bible Journey, Reading Stats and Discover Scripture. They use the app palette, responsive layouts, SVG-style symbols, and current streak accent. The widgets are static; the animated three-year flame is in the web application's Daily Rhythm card.
- Reading Activity now shows lifetime **Books Completed** as a single number. Existing Bible Journey completion and full-Bible journey counters are retained separately.
- More reliable widget synchronization after navigation, clearer update checks and optional update notifications, safer backup/restore, and removal of the blue word-selection tap overlay.
- Preserve original themes, icon artwork, Scripture content, saved progress, streaks, plans, settings, notes, bookmarks and highlights.

## Production identities
| | Website | Android |
|---|---|---|
| Version | 2.8.0 | 0.4.0 (versionCode 8) |
| Deployment | `https://isev7n.github.io/Nightlamp-Bible/` | `com.nightlamp.bible` |
| Previous production version | 2.7.26 | 0.3.4 (versionCode 7) |

The production IndexedDB database name, schema version, backup format, reader-position key and native snapshot storage are retained. The staging repo and package are untouched. Browser/Chrome contexts can still store different local data; this does not introduce a cloud sync service. Export/import a backup when moving between browser profiles, devices or browser contexts.

## Release order (owner-controlled rollout)
1. **Before deploying:** Export a backup from production on your phone. Keep the previous production Git commit/tag and existing APK. Do not clear Chrome site data or uninstall the production Android app.
2. Open the production **Nightlamp-Bible** repo in GitHub Desktop. Extract the web ZIP and copy the **contents** of the inner `Nightlamp-Bible` folder into the production repo root (where `index.html` lives). Leave `.git` and existing repo-level configuration alone; do not replace the root origin repository. Review GitHub Desktop's Changes view; commit as `Release 2.8.0 — Living Flame` and push to the production branch used by Pages.
3. Wait for Pages deployment to complete. Verify `https://isev7n.github.io/Nightlamp-Bible/version.json` reports 2.8.0 and `release.json` reports production. On the previously installed app, use Settings → About & Updates → Check now/Update now. Verify your backup is still available and existing streak, notes, plans and settings remain present. Check that the old 0.3.4 app still receives widget snapshots.
4. Extract the Android ZIP to Android Studio Projects (the inner folder contains `gradlew.bat`). Open the **production** project, not staging. Use the same signing key that signed the previous production APK, and install over the old APK. Do not uninstall it.
5. Complete the smoke test below before distributing the new APK to anyone else.
6. Create a GitHub Release in the production repository for tag `v2.8.0`, targeting the verified production commit. Use the release notes above. Optionally attach the APK you personally built and tested; a debug APK is only appropriate for trusted testers, not a public store distribution. For broader distribution, choose and retain a release signing key and arrange an appropriate signed migration.

The existing origin-level Digital Asset Links file is managed in the **separate root repository** `iSev7n.github.io`, at `https://isev7n.github.io/.well-known/assetlinks.json`. Keep its staging AND production statements. The production statement for `com.nightlamp.bible` must contain the signing certificate actually used for the installed app and both `delegate_permission/common.handle_all_urls` and `delegate_permission/common.use_as_origin`. If the same signing key as 0.3.4 is reused and the existing statement is correct, it does not need changing. Do not put the origin-wide file in the Nightlamp-Bible project instead.

## Android Studio PowerShell
From the inner Android project directory:
```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
Set-Content -Encoding ascii -Path .\local.properties -Value ("sdk.dir=" + ("$env:LOCALAPPDATA\Android\Sdk" -replace '\\','/'))
.\gradlew.bat signingReport
.\gradlew.bat assembleDebug
```
The JAVA_HOME path assumes the default Android Studio installation. Use your actual JBR path if it differs. Check the SHA-256 in signingReport against the current production statement. APK path:
```powershell
.\app\build\outputs\apk\debug\app-debug.apk
```
For a phone connected with USB debugging:
```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb devices -l
& $adb -s YOUR_PHONE_SERIAL install -r ".\app\build\outputs\apk\debug\app-debug.apk"
```
Replace YOUR_PHONE_SERIAL with the actual phone serial, not the emulator. Omit -s and the serial only if exactly one device is connected. If Android reports a signing mismatch, STOP; do not uninstall or wipe existing data.

## Final device check
- The visible About version and application update version both say 2.8.0.
- The existing production streak, reading history, notes, plan progress, preferences, backups and highlight data survive the update; staging remains separate.
- The real Daily Rhythm card uses the living flame and weekly cycle; a partially completed daily goal does not advance the streak. Settings and OS reduced-motion disable motion. Verify `8/10` and completed goal behavior.
- Run Android Logcat filter `NightlampBridge`. Expect verified=true, Message channel ready, Widget snapshot accepted; new bridge also acknowledges the snapshot. Change all seven themes and check all four widgets. Check resize tiers, correct picker names, rotating Discover Scripture, metric colors, Books Completed and system navigation bar on relaunch.
- With Samsung Dark mode on, test Light and Sepia. Device-level forced-dark settings may override the app; retain the Samsung setting that fixed this during staging. The wrapper deliberately uses browser light color scheme and explicit app theme colors.
- Verify airplane-mode reading after the service worker finishes installing. Verify the production update channel; optional update notifications work while the app is open or resumes (no background push server).
- Verify APK install with the same key, and a fresh app launch after closing/returning. Do not delete the old data to diagnose failures.

## Verification performed before packaging
- 69 automated web tests passed, including seven-day boundary, 365/366, 730/731, 1,095/1,500-day cap, animation off, release isolation, offline worker and older production bridge compatibility.
- 131 actual release precache files verified with the service worker's file-list logic.
- 124 Android resources parsed and checked for duplicate resource names, picker labels, vector colors, widget sizing tiers, production identity and Java resource references.
- Compared against archived production 2.7.26 and 0.3.4: database schema, Journey key, backup format, reader-position key, Android package, existing receiver names, snapshot storage and increasing versionCode verified.
- Rendered the actual production SVG flame clusters at milestone days.

**Remaining release gate:** Android SDK/Gradle compilation, physical Samsung/emulator testing and live browser/Pages testing are not available in the workspace. These must pass on the owner's machine before distribution. No GitHub push or app store publication was performed.
