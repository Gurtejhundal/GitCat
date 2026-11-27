# Research and evidence

- User-provided screenshots: LeetSync extension UI, repo with flat problem folders and duplicate Single Number naming, runtime/memory commit metadata; GitCat standalone mark and identity board. They establish visible behavior/visual reference, not implementation proof.
- https://github.com/LeetSync/LeetSync — reference project README describes LeetCode submission fetch and GitHub create/update. Review exact commit, license and source independently in Codex before adapting any code. This package is clean-room specification, no third-party extension code copied.
- https://huggingface.co/datasets/kaysss/leetcode-problem-set — dataset card labels MIT and lists 3,511 metadata records as observed on 2026-11-27; raw CSV could not be fetched in this environment. Verify upstream provenance, license and platform terms before distribution; snapshot not live authoritative catalogue. Importer accepts user-supplied CSV or JSON; metadata only. No full catalogue bundled or fabricated.
- https://github.com/Zanger67/leetcode-question-data — alternate JSON format example; verify redistribution terms before use.
- https://developer.chrome.com/docs/extensions/reference/manifest/content-scripts — isolated world and manifest configuration.
- https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/basics — MV3 worker model and bundled code.
- https://developer.chrome.com/docs/extensions/reference/api/storage — storage contexts and access control.
- https://docs.github.com/en/rest/guides/using-the-rest-api-to-interact-with-your-git-database — Git data transaction.
- https://docs.github.com/en/rest/git/refs — branch reference operations.
- https://github.com/IBM/plex — font family and license; https://github.com/google/fonts — font distribution; https://fontsource.org/fonts/doto/about — optional Doto font. Verify exact files and licenses when implementing. No font files included.

Design, architecture, taxonomy, approach complexity entries and commit examples are proposals, not verified running software. Platform adapters require live validation. All performance samples are illustrative, not user history.
