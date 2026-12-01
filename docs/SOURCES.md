# Sources and attribution

## Supplied work

The architecture, taxonomy, authored approach seed, branding references, tokens and example fixtures came from the supplied GitCat build kit. Original files remain unchanged under `mds/GitCat-Codex-Build-Kit/GitCat`. The root `registry` is the runtime copy. Production assets are authored from that brief; no LeetSync or other extension code was copied.

## Public seed

The public `registry/leetcode-catalog.json` contains only the 104 entries in the supplied authored approach registry. `registry/seed-catalog-input.json` records its importer input; display titles are derived from supplied slugs and are not claimed to be official titles. Technique candidates come from that authored seed. No externally collected catalogue is redistributed in the public source.

## Local metadata snapshot (excluded from Git)


- Dataset: https://huggingface.co/datasets/kaysss/leetcode-problem-set
- Exact revision: `81f5c9e681bbcc6d334a17fc7d8666c9a039d7a8`
- Input file: `data.csv`; imported 2026-11-27; exactly 3,511 source rows and unique frontend IDs/slugs.
- Input SHA-256 is stored in the ignored `registry/leetcode-catalog.local.json` along with source URL/date/count.
- Retained fields: frontend ID, title, slug, native difficulty, topic tags and candidate topic IDs; curated approach candidates join only on ID AND slug.
- No problem statements, editorials, submissions, paid-only content, acceptance-rate claims or solution code are imported. Public catalogue metadata can include titles of premium problems; it does not grant access to their content.
- Six unknown tags in this snapshot: see `unknownTags` in the generated catalogue. They are reported, never silently promoted to confirmed approaches.
- The dataset card identifies MIT, but its upstream collection provenance and platform redistribution permission have not been independently established. This remains a local development snapshot and is excluded from source publication, evaluation archives and the website. Public distribution remains gated on that review; the dataset-card label alone is not a verified platform license.

Refresh with a permitted, user-authorized export; see root README. Do not use 3,511 as a permanent expected count. A newer snapshot's missing IDs do not automatically delete older records (`--previous` retains them).

## Fonts and parser

Fonts are unmodified Latin WOFF2 subsets from the Fontsource publishers' distribution, pinned to `5.3.0`: `@fontsource/bricolage-grotesque`, `@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-mono`. These distribute the [Bricolage project](https://github.com/ateliertriay/bricolage) and [IBM Plex](https://github.com/IBM/plex). Each package's SIL OFL 1.1 license was read and is included in `public/fonts`. The initial attempt to use direct GitHub font downloads was unreliable; the verified pinned distribution supplies all shipped fonts. No system substitutes are presented as the requested fonts.

`web-tree-sitter@0.27.2` is MIT; license in `public/licenses`. `@repomix/tree-sitter-wasms@0.1.17` is Unlicense; its package license is also bundled. Its C++ grammar is built from `tree-sitter-cpp` 0.23.x (declared ^0.23.4); the upstream MIT license from 0.23.4 is bundled. Binary package integrity is pinned in `package-lock.json`; the wrapper does not record the exact resolved grammar source revision. Rebuilding with a fully traced grammar revision is an outstanding public-release provenance gate. The older `tree-sitter-wasms@0.1.13` was incompatible with the current runtime and is not shipped.

Direct build/runtime dependencies and all transitive versions/integrities are locked. License inventory is generated in `docs/dependency-licenses.json`; review unresolved entries before release. Runtime React/React DOM and WXT generated runtime are MIT. No project-wide redistribution license has been assigned to the user's own application or brand assets.

## Technical references checked during implementation

- [WXT entrypoints](https://wxt.dev/guide/essentials/entrypoints.html) and installed 0.21.5 runtime-content-script/manifest types.
- [Chrome scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting) and [storage access levels](https://developer.chrome.com/docs/extensions/reference/api/storage).
- [Git database initialization constraints](https://docs.github.com/en/rest/guides/using-the-rest-api-to-interact-with-your-git-database), [Contents API](https://docs.github.com/en/rest/repos/contents) and [pull request permissions/recovery](https://docs.github.com/en/rest/pulls/pulls), rechecked 2026-11-30.
- [GitHub refs](https://docs.github.com/en/rest/git/refs) and [git trees](https://docs.github.com/en/rest/git/trees).
- [Playwright extension testing](https://playwright.dev/docs/chrome-extensions). Chromium download failed in this environment; Chrome 155 via DevTools extension loading was used for the actual automated tests.

LeetCode query shapes remain explicitly experimental. No unofficial endpoint is represented as a supported public API.

## Presentation

The website and README workflow illustrations are authored SVG/HTML/CSS, not generated screenshots of live platform behavior. Website fonts duplicate the licensed local app subsets with their OFL texts. `docs/media/gitcat-popup.png` is an actual local empty-state extension screenshot with no account or token. No new project-wide license is assigned by this presentation task.

## Java grammar and repository regression (0.3.4)

Java WASM is copied unchanged from the existing `@repomix/tree-sitter-wasms@0.1.17` distribution, which declares `tree-sitter-java ^0.23.5`. The [upstream MIT license](https://github.com/tree-sitter/tree-sitter-java/blob/master/LICENSE), copyright 2017 Ayman Nadeem, was reviewed and is included as `public/licenses/tree-sitter-java-MIT.txt`. Binary SHA-256: `84e70408b5f5e693f77768930ee0f56dd1a21f40b4bd63b16c39d477fceea60c`. Package integrity remains pinned; exact resolved grammar-source revision is not recorded by the binary wrapper, so the existing release provenance gate also covers Java. No dependency upgrade was made.

The user supplied their public solutions repository for diagnosis. All 19 source files were read and blob-verified locally at the documented commit; no source file or third-party problem statement is redistributed in this project. New algorithm fixtures/shapes are authored locally. The evidence document contains only public file paths/blob hashes, approach labels and verification boundaries. No GitHub solution-repository write occurred.

The Java binary is generated into ignored `public/parser/tree-sitter-java.wasm` during `npm prepare` from the pinned installed package, so a fresh `npm ci` supplies the same grammar before WXT types/build run. The ZIP bundles it and the MIT notice.

## v0.4 metadata and progressive parsers

The complete official metadata acquisition attempted on 2026-12-01 returned HTTP 403 at https://leetcode.com/api/problems/all/. The importer can consume a permitted official-style export, but no complete export was obtained or redistributed. Runtime candidate additions are authored GitCat rules, versioned separately from the original seed input. The manifest binds the actual distributed JSON files and grammar hashes.

Python, JavaScript and TypeScript WASM are copied unchanged from the already pinned @repomix/tree-sitter-wasms@0.1.17 package. Its wrapper declares tree-sitter-python ^0.25.0, tree-sitter-javascript ^0.25.0 and tree-sitter-typescript ^0.23.2. Their upstream MIT notices were reviewed and bundled in public/licenses; the same resolved-source-revision reproducibility gate applies to all bundled grammars. No dependency upgrade, remote parser execution or copied third-party solution implementation was added.

Actual v0.4 fixture screenshots are in docs/screenshots/v0.4.0. They show synthetic account/repository data and contain no real token or user solution. Platform/auth research primary references are linked in PLATFORM-INTEGRATION-PLANS.md and GITHUB-APP-AUTH.md. They describe availability boundaries, not implemented additional adapters.
