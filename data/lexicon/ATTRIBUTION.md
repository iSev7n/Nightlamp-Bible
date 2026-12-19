# Offline English dictionary
This module stores an English Bible-vocabulary subset, not a full general-purpose dictionary. Source definitions are arranged by headword and source. Nightlamp extracts and formats them, filters long text and illustrative quotations, and creates a search/inflection index. No new word-to-original-language alignment or automatic interpretation is asserted.

## Open English WordNet 2025
Copyright (c) 2019-present, The Open English WordNet Team; derived from Princeton University WordNet.
- Download: https://en-word.net/static/english-wordnet-2025-json.zip
- Project and release: https://github.com/globalwordnet/english-wordnet/releases/tag/2025-edition
- CC BY 4.0 and underlying Princeton WordNet License: see WORDNET-LICENSE.txt.
- SHA256 of downloaded source: 7d749f6e2c39e6970e4997839dcf6e42fd281f3c2fae0171d2192bae8cfa4b51

## Webster's Revised Unabridged Dictionary (1913)
Noah Porter (editor), C. & G. Merriam Co., Springfield, MA, 1913.
Public-domain historical dictionary entry text sourced from the dict.org web1913 StarDict edition (packaged by Hu Zheng, reproduced by ahacop).
- https://github.com/ahacop/websters-dict-1913-stardict
- Source archive SHA256: 44bc44574277fe28fb7ee0b3fb4eee8fece77c1d27e8f1535bedaffb40776b43
- Original edition also available from https://www.gutenberg.org/ebooks/660
- Historical word senses may be obsolete, culturally dated, or contain transcription errors. They are labeled separately from modern meanings. No WordNet entries are relabeled as Webster.

## Tyndale
Existing Tyndale Open Bible Dictionary data is unmodified and continues to use CC BY-SA 4.0. See THIRD-PARTY-TYNDALE-LICENSES.txt and the original source notices.

## Rebuild
Use tools/build-lexicon.py with the OEWN 2025 JSON zip and the extracted StarDict .idx file (the .dict.dz file must be adjacent). Stats are generated in stats.json. Dictionary JSON is gzip compressed for offline storage. Vocabulary is extracted from the 13 bundled English editions; coverage is a mechanical headword/form-match rate, not a validation of contextual meaning or translation rights.
