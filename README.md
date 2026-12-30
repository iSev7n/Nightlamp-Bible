![Nightlamp Bible](assets/banner.png)

# Nightlamp Bible 2.9.4

Read a chapter, take in one verse at a time, or follow a guided plan. Nightlamp remembers your place and keeps your notes on your device. Once the app finishes its first download, you can keep reading offline. No account required.

**[Open Nightlamp Bible](https://isev7n.github.io/Nightlamp-Bible/)** · [Getting started](#getting-started) · [Release notes](CHANGELOG.md) · [Privacy policy](https://isev7n.github.io/Nightlamp-Bible/privacy.html)

**New in 2.9.4** — On phones, a slim scroll indicator appears while you move through a page and fades when you stop. The guided tour now matches your theme, including when you replay it from Settings.

> **Moving from Android 0.4.2 to 0.4.3?** [Save your reading progress before updating](#moving-from-android-042-to-043). Android 0.4.3 includes reader 2.9.3 and can download reader 2.9.4 from within Nightlamp.

## Where would you like to start?

| If you want to… | Start here |
| --- | --- |
| Read without goals or interruptions | Open **Settings → Quiet Place**. Keep chapter controls, saving and highlighting. Hide verse numbers if you prefer. |
| Study a passage | Open **Bible** and select a verse. Mark a phrase, write a note, listen to the passage or explore **Study**. |
| Spend a minute with a single verse | Open **Scroll**. Choose a book, revisit saved verses or swipe through Scripture in order. |
| Follow a daily reading | Open **Plans → Discover**. Try *Finding Peace*, a seven-day plan with readings, reflection and prayer. |

### Highlight a verse or study a word

Double-tap a verse to highlight it. Press and hold a word to open **Quick Word Study**. Visit **Study** for more resources, or open **Settings → How to use Nightlamp** to replay the guided tour.

### Listen to Scripture

1. Select an English translation and open **Settings → Audio & Narration**.
2. Under **Read aloud with**, choose **Michael** or **Heart** for a US voice, or **George** or **Emma** for a UK voice.
3. Open **Bible** or **Salvation Scroll** and tap the speaker on a verse. Turn on **Read to the end of the chapter** to continue from that verse. Start at verse 1 to hear the entire chapter.

Android 0.4.3 includes all four voices for offline playback. In a browser, the first use of natural narration downloads about 117 MB. Speech is generated on your device. Other languages use the voices available on your device.

## Inside Nightlamp

Select a screenshot for a closer look at version 2.7.18.

| Quiet Place | Guided plans |
| :---: | :---: |
| [![Quiet Place settings and a simplified reader open to Ruth 2](docs/screenshots/quiet-place.png)](docs/screenshots/quiet-place.png) | [![Finding Peace, from the plan list to the lesson Rest for the Weary](docs/screenshots/plans.png)](docs/screenshots/plans.png) |
| **Word and phrase highlighting** | **Daily goals and celebrations** |
| [![Selecting and highlighting individual words in Matthew 8 across three themes](docs/screenshots/highlighting.png)](docs/screenshots/highlighting.png) | [![Sound controls and the celebrations for finishing a lesson and reaching a daily goal](docs/screenshots/celebrations.png)](docs/screenshots/celebrations.png) |

## How Journey counts your reading

Read six different verses in **Bible** and four more in **Scroll** to reach the default daily goal of ten. Both views contribute to the same **Verses read**, **Unique verses** and **Time in Scripture** totals. You can stop halfway through a chapter and keep the progress you made.

- **In Bible**, a soft tint on a verse number means it counted today. Nightlamp estimates your pace from verse length and pauses as you read. Quick swipes alone don’t count. Opening **Word by Word Highlight** in the Bible reader counts the selected verse immediately, even if you close the window without saving.
- **In Journey**, gold squares on the Scripture calendar mark days you reached your goal. Reading activity shows your completed plans, distinct books and chapters read in full and the daily total above each bar. On smaller screens, Month view wraps into rows in date order, from oldest to newest.
- **On Home**, the flame evolves every seven completed streak days: Blue Embers at day 7, Golden Embers at day 14 and a new evolution each week. Completed check circles and the daily goal bar use the same colors. Toggle Streak animations in Goals & Celebrations.
- **In Settings → Goals & Celebrations**, change your target, switch off the completion animation or adjust sounds. If you’ve started reading today, a new target takes effect tomorrow.

Prefer to leave the numbers behind? **Quiet Place** pauses tracking and celebrations while keeping your existing progress. Use the gear in the reader to switch back.

<details>
<summary><strong>More ways to read and study</strong></summary>

- **Home** lets you resume reading or open the Verse of the Day in context. The artwork behind *Continue Your Journey* changes daily on a 30-day rotation.
- **Settings → Reading** offers themes, text size and [28 translations across 16 languages](js/translations.js). Choose a voice and playback speed under **Audio & Narration**. Available voices depend on your device.
- **Notes**, **Saved** and **Highlights** bring you back to passages you marked. Notes show an updated date after you edit them.
- **Study** includes original-language resources and study notes. Open the resources you need while connected before relying on them offline.
- **Plans** include guided readings, explanations, reflection prompts and prayer. Plans marked *Coming Soon* are visible in Discover but unavailable to start.

</details>

<details>
<summary><strong>Earlier mobile gallery · version 2.6.13</strong></summary>

These earlier screens show Home, the Verse of the Day, Scroll and Journey. Some controls have since moved.

| Home | Verse of the Day | Scroll | Journey |
| :---: | :---: | :---: | :---: |
| ![Home with a four-day streak](docs/screenshots/home-2.6.13.png) | ![Romans 8 and an active reading plan](docs/screenshots/verse-of-the-day-2.6.13.png) | ![Single-verse reading in 1 Thessalonians](docs/screenshots/scroll-2.6.13.png) | ![Bible completion and achievements](docs/screenshots/journey-2.6.13.png) |

</details>

## Getting started

[Open Nightlamp Bible](https://isev7n.github.io/Nightlamp-Bible/) while connected and let the first download finish. To keep it on your device, choose **Install app** in a supported browser or **Share → Add to Home Screen** in Safari on iPhone or iPad.

### Update the reader

Open **Settings → About & Updates → Software updates**. Tap **Check now**, then **Install now** if an update is available. Let the installation finish. Reopen Nightlamp and look for **2.9.4** under the app name on Home. Google Play handles updates to the Android app itself.

### Moving from Android 0.4.2 to 0.4.3

Android 0.4.3 stores its reading data separately from your browser. The two copies do not sync automatically.

1. Before updating, open **Settings → Your Data → Backup & Restore → Export backup** in the reader that shows your progress. Save the JSON file somewhere you can find it, such as Downloads.
2. Update Nightlamp Bible through Google Play. When the new reader asks for your backup, select the file you saved.
3. Review the counts before confirming. **Restoring replaces reading progress in the destination reader.** If you have already started reading there, export a separate backup first.
4. Check your streak, notes and highlights. Keep the backup until you have confirmed everything transferred.

Already updated without a backup? Open **Backup & Restore** and follow the option to access the previous reader. Use the same browser and profile you used before. If your progress appears, export it there and restore that file in the new reader. Avoid clearing browser storage while recovering your data.

<details>
<summary><strong>Run locally, update or contribute</strong></summary>

Download and extract the repository. From the folder containing `index.html`, start a local web server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

On Windows, you can use `py` in place of `python`. Open [http://127.0.0.1:8000](http://127.0.0.1:8000). No build step is required. Local and hosted copies have separate browser storage.

If a browser update stalls, export a backup, close other Nightlamp windows and open `update.html` on the same site. Keep your site data intact.

Nightlamp uses HTML, CSS, JavaScript modules, IndexedDB and a service worker. Run the tests with `node --test tests/*.mjs` on a recent Node.js release. Contributions are welcome. For plan edits, see the [Plan Creator guide](tools/PLAN-CREATOR.md) and [devotional editorial notes](tools/DEVOTIONAL-EDITORIAL.md).

</details>

### Publishing reader updates

The browser uses a service worker. Android 0.4.3 checks [reader-ui.json](reader-ui.json) and downloads the matching `reader-ui.zip`. For reader changes, align the production versions, run `python tools/package-reader.py` and publish both files together. Changes to native code, bundled data or voice models require a new Android build. See the [Android migration and deployment guide](docs/PRODUCTION-2.9.3.md).

## Credits and licensing

Nightlamp’s code uses the [MIT License](LICENSE). Bible translations and third-party study materials have separate terms. Check redistribution permissions before publishing a copy. See the [original-language credits](data/original/ATTRIBUTION.txt), [study resource credits](data/study/ATTRIBUTION.txt), [Tyndale licenses](THIRD-PARTY-TYNDALE-LICENSES.txt) and [narration notices](narration/NOTICE.txt).

> “Your word is a lamp for my feet, a light on my path.” — Psalm 119:105, NIV


## Staging development

The public Production site and the Staging site are separate GitHub Pages project paths on the same `isev7n.github.io` origin. Staging therefore uses explicit storage namespaces rather than relying on browser-origin isolation:

- IndexedDB: `nightlamp_bible_staging` (Production retains `nightlamp_bible`).
- Reader position and original-language recent searches use staging-specific localStorage keys.
- STEP original-language and Tyndale study downloads use staging-specific Cache Storage names.
- The service worker already namespaces its release cache by registration scope.

The production and staging distributions are pinned to their own release channel, even on local preview paths. Do not rename the production database or copy production files into staging.



### Release channels

Nightlamp has separate Production and Staging GitHub Pages paths. Each deployment publishes `version.json` and `release.json`. The release manifest must match the app's detected channel (`production` or `staging`) and service-worker channel before an update can be offered. Staging releases must never be copied to Production without an intentional promotion.

Update checks run when the app opens, reconnects, returns to the foreground and periodically while it remains open. Users may opt into device notifications from **Settings → About & Updates**. Browser notifications require permission. Since this is a static GitHub Pages app without a push server, checks cannot run while the browser is fully closed.
