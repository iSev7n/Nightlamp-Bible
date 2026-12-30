# Contributing to Nightlamp Bible

Nightlamp helps people read and study Scripture, including when they have no connection. Contributions can be as simple as spotting a missing verse, describing a confusing control or testing an offline reading session. Everyone is welcome. Please follow the [code of conduct](CODE_OF_CONDUCT.md).

## Report a problem or propose an idea

[Search existing issues](https://github.com/iSev7n/Nightlamp-Bible/issues) before [choosing a form](https://github.com/iSev7n/Nightlamp-Bible/issues/new/choose). Add details to an existing report if it describes the same problem. Discuss large changes before building them.

- **Scripture accuracy** — Give the translation abbreviation, edition, reference and a reliable source for the comparison. Distinguish a transcription error from a difference between editions or interpretations.
- **Translation requests** — Include the language, exact edition, publisher and public permissions link if known. Please leave full texts and XML files out of issues.
- **Reading plans** — Start with the [Plan Creator guide](tools/PLAN-CREATOR.md) and [editorial notes](tools/DEVOTIONAL-EDITORIAL.md).
- **Private or security matters** — See [Support](SUPPORT.md) or the [security policy](SECURITY.md). Keep real backups and private notes out of examples and screenshots.

## Run the web reader locally

Fork the repository and create a branch from the current main branch. From the folder containing `index.html`, run the following with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

On Windows you can use `py` in place of `python`. Open [the local reader](http://127.0.0.1:8000/) and let the initial download finish. Use fictional bookmarks and notes in a test browser profile. This repository contains the web reader. Testing a local page alone cannot verify native Android voices or widgets.

## Check your change

Run the relevant tests with a recent Node.js version. In a shell that expands wildcards, run the full suite with the following command.

```sh
node --test tests/*.mjs
```

- Try the original steps before and after your change. Include a regression test where practical.
- For reader changes, check Bible and Salvation Scroll, reload with a saved position and try reading offline after the first download.
- For interface changes, check a narrow screen, large text, light and dark themes, keyboard focus and accessible names. Mention any checks you could not run.
- For storage changes, test an upgrade with sample data. Confirm that notes, highlights, streaks and reading positions survive. Keep staging and production data separate.
- For release work, follow the [deployment guide](docs/PRODUCTION-2.9.3.md). Leave versions, distribution archives and release manifests unchanged in routine contributions.

## Submit a pull request

Keep each change focused. Explain its effect on readers and list the devices or browsers you tried. Review your diff for personal data, credentials, keystores and unrelated generated files.

Nightlamp code uses the [MIT License](LICENSE). Scripture editions, fonts, voices, maps and study materials may have separate terms. Include source, attribution and redistribution permission for new material. If permission is uncertain, open a request first and leave the material out of the pull request.
