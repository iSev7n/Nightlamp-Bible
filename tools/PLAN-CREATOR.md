# Nightlamp Plan Creator — v2.7.0

## Start the local editor

From the extracted Nightlamp root in PowerShell (Node.js 22 recommended):

```powershell
node tools/plan-creator.mjs
```

Open http://127.0.0.1:8765/ in your browser. Keep the terminal open. Ctrl+C stops the editor. The editor binds only to localhost, uses no external services, and is separate from the public Bible UI. Do not expose this development server to the internet. The browser preview is a text preview, not the actual Bible reader.

Select a plan and day. Edit the lesson title, introduction, understanding, questions, prayer, encouragement, goal, and estimated time. Save lesson & rebuild writes the individual JSON file and regenerates the runtime catalog. Save plan details separately. Changes are local to the extracted project until committed and deployed. Existing question answers are stored by question index; avoid changing the meaning of questions already answered unless you create a new edition.

New plan draft and Duplicate as new plan draft let you add/remove days and edit references before publishing. A draft is in browser memory only until published. Publishing creates a new ID, reuses selected existing artwork, and adds the plan to the catalog. Existing plans cannot be removed or have their day order or Scripture changed through the editor. This is intentional to protect progress. New plan artwork is limited to the 40 existing offline images in the editor. For a new artwork file, add it to the service worker precache and update the plan metadata manually.

## Edit files directly

`data/plans/manifest.json` lists plan folders. Each folder has `plan.json` and individual `day-01.json`, `day-02.json`, etc. The daily files contain the entire lesson, including the Scripture reference array. Use VS Code to edit the files, then run:

```powershell
node tools/plan-library.mjs
```

Do not edit `data/plans.json` directly; it is generated. The compiler validates the canonical verse references, three nonempty questions, required devotional text, IDs, artwork, and day order. It refuses to remove or structurally change a plan present in the previous generated catalog. For major revisions, publish a new plan ID rather than reusing an old one. The generated catalog is precached as a single file so offline startup does not fetch 1,052 separate JSON files.

## Preview in Nightlamp

Run your usual `npx.cmd http-server -p 8000 -c-1` in a separate terminal. Open http://127.0.0.1:8000/. If an existing service worker serves the previous catalog, use Nightlamp's application cache repair/refresh in the update settings while online; a normal refresh alone may not replace cached files. Do not clear IndexedDB or localStorage. For public deployments, increment the application version in the usual release files so users receive the changed catalog through the update manager.

## Editorial status

- `legacy`: migrated original text; not a newly written devotional.
- `pilot`: sample enhanced lesson for review.
- `draft`: work in progress.
- `reviewed`: editor has reviewed content; compiler requires introduction and understanding, but cannot verify theological accuracy.

All 40 original plan IDs, titles, categories, day boundaries and Scripture references are unchanged in v2.7.0. The existing generic text was materialized into editable files; Finding Peace day 1 has a new introduction and explanation while preserving its original questions, prayer and application. Other lessons await editorial rewriting. Existing saved progress remains keyed by original plan ID and day index. No database migration is required.

## Suggested test

Back up v2.6.14, update to v2.7.0, verify existing active and completed plans, open Finding Peace day 1 on a fresh profile, read the introduction, complete Scripture, see the explanation before question 1, finish the reflection/prayer/encouragement flow, review a completed lesson, and test offline. Open the creator, edit a lesson, save, refresh application cache, and confirm the edited text appears. Test a new plan draft separately before deploying it.

## v2.7.1

The optional `keyTruth` string appears in the dedicated Understanding stage. The creator supports editing and previewing it. Finding Peace now contains seven new devotional drafts; review the content before marking it reviewed. The existing published Scripture sequences remain locked. Other plans retain their legacy text. Rebuild with `node tools/plan-library.mjs` after manual edits.

### v2.7.3 — Devotional artwork and visual polish
- Restores SVG stage icons with existing completion check marks.
- Introduction screens display the plan cover by default; optional lesson-specific WebP artwork is editable in Plan Creator. No new unique images are bundled.
- Put a local image in `assets/lessons/`, set the lesson `artwork` field to its relative path, and rebuild the catalog. Custom artwork is included in the offline release cache. Bump the release version when deploying new content.
- Existing lesson text, Scripture order and progress storage are unchanged.
