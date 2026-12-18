## 2.7.25 — TWA widget bridge and Android companion support

- Corrected the TWA postMessage handshake: the verified Android origin transfers the MessagePort in the initial window message; the nonce-bearing hello is received on that port.
- Kept strict page-origin, native-origin, MessagePort, protocol-version, and nonce validation.
- Synchronized displayed, update-check, service-worker, and release versions at 2.7.25.
- Added Android Bible Journey widget support using the existing validated snapshot fields.

## 2.7.24 — Android widget bridge diagnostics

Improves TWA handshake diagnostics, accepts the transferred MessagePort without assuming a particular `MessageEvent.source` value, and reports native snapshot validation failures. No accounts, network relay, or changes to reading data storage. Requires Android 0.3.1 for the matching diagnostic bridge.

![Nightlamp Bible](assets/banner.png)

# Nightlamp Bible

Read a chapter, take in one verse at a time, or follow a guided plan. Nightlamp remembers your place and keeps your notes on your device. Once the app finishes its first download, you can keep reading offline. No account required.

**Current production release: 2.8.0 (Living Flame).** Android companion: 0.4.0. [Release and upgrade guide](docs/PRODUCTION-RELEASE.md).

**[Open Nightlamp Bible](https://isev7n.github.io/Nightlamp-Bible/)** · [Install or run locally](#getting-started) · [Release notes](CHANGELOG.md)

## Where would you like to start?

| If you want to… | Start here |
| --- | --- |
| Read without goals or interruptions | Open **Settings → Quiet Place**. Keep chapter controls, saving and highlighting. Hide verse numbers if you prefer. |
| Study a passage | Open **Bible** and select a verse. Mark a phrase, write a note, listen to the passage or explore **Study**. |
| Spend a minute with a single verse | Open **Scroll**. Choose a book, revisit saved verses or swipe through Scripture in order. |
| Follow a daily reading | Open **Plans → Discover**. Try *Finding Peace*, a seven-day plan with readings, reflection and prayer. |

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
- **Settings → Reading** offers themes, text size and [24 translations across 12 languages](js/translations.js). Choose a voice and playback speed under **Audio & Narration**. Available voices depend on your device.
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

[Open Nightlamp](https://isev7n.github.io/Nightlamp-Bible/) while connected and let the first download finish. To keep it on your device, choose **Install app** in a supported browser or **Share → Add to Home Screen** in Safari on iPhone or iPad.

**Keep a backup.** Nightlamp saves your reading history and study data in this browser on this device. Before clearing site data or switching devices, go to **Settings → Your Data → Export backup** and keep the downloaded JSON file. Restoring a backup replaces your Journey progress.

<details>
<summary><strong>Run locally, update or contribute</strong></summary>

Download and extract the repository. From the folder containing `index.html`, start a local web server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

On Windows, you can use `py` in place of `python`. Open [http://127.0.0.1:8000](http://127.0.0.1:8000). No build step is required. Local and hosted copies have separate browser storage.

For updates, open **Settings → About & Updates**. If an update stalls, export a backup, close other Nightlamp windows and open `update.html` on the same site. Keep your site data intact.

Nightlamp uses HTML, CSS, JavaScript modules, IndexedDB and a service worker. Run the tests with `node --test tests/*.mjs` on a recent Node.js release. Contributions are welcome. For plan edits, see the [Plan Creator guide](tools/PLAN-CREATOR.md) and [devotional editorial notes](tools/DEVOTIONAL-EDITORIAL.md).

</details>

## Credits and licensing

Nightlamp’s code uses the [MIT License](LICENSE). Bible translations and third-party study materials have separate terms. Check redistribution permissions before publishing a copy. See the [original-language credits](data/original/ATTRIBUTION.txt), [study resource credits](data/study/ATTRIBUTION.txt) and [Tyndale licenses](THIRD-PARTY-TYNDALE-LICENSES.txt).

> “Your word is a lamp for my feet, a light on my path.” — Psalm 119:105, NIV


## Staging development

The public Production site and the Staging site are separate GitHub Pages project paths on the same `isev7n.github.io` origin. Staging therefore uses explicit storage namespaces rather than relying on browser-origin isolation:

- IndexedDB: `nightlamp_bible_staging` (Production retains `nightlamp_bible`).
- Reader position and original-language recent searches use staging-specific localStorage keys.
- STEP original-language and Tyndale study downloads use staging-specific Cache Storage names.
- The service worker already namespaces its release cache by registration scope.

When running a local copy from the web-server root, add `?nl-env=staging` to the URL to activate the staging namespaces. Do not remove the environment detector or rename the Production database when promoting a tested release.



### Release channels

Nightlamp has separate Production and Staging GitHub Pages paths. Each deployment publishes `version.json` and `release.json`. The release manifest must match the app's detected channel (`production` or `staging`) and service-worker channel before an update can be offered. Staging releases must never be copied to Production without an intentional promotion.

Update checks run when the app opens, reconnects, returns to the foreground and periodically while it remains open. Users may opt into device notifications from **Settings → About & Updates**. Browser notifications require permission. Since this is a static GitHub Pages app without a push server, checks cannot run while the browser is fully closed.
