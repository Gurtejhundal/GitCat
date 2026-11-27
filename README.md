<!-- pomade:start hero -->
[![GitCat — Your grind. Your repo. Your arc.](docs/media/gitcat-motion.svg)](https://gurtejhundal.github.io/GitCat/)

<p align="center"><strong>Solve. Sync. Commit.</strong><br>Your first solution counts. So does the cleaner one you found at 1 a.m.</p>

<p align="center"><a href="https://gurtejhundal.github.io/GitCat/">Website & interactive demo</a> · <a href="#run">Build locally</a> · <a href="docs/STATUS.md">What's working</a> · <a href="docs/media/gitcat-static.svg">Static cover</a></p>
<!-- pomade:end hero -->

# GitCat

**Solve. Sync. Commit.** A local-first Manifest V3 extension that captures your accepted LeetCode submission, classifies its actual approach, and asks before every GitHub push.

This is a working **local evaluation build**, not a production-complete release. The classifier/importer, experimental exact-ID LeetCode adapter, durable review inbox, approval gate, dedupe, atomic GitHub transaction and managed READMEs are implemented and tested. Migration currently scans/exports only; other platforms are disabled. See [phase status](docs/STATUS.md) for every open gate. No live submission or solution-repository transaction has been tested. Publishing this source repository is separate from testing the extension’s sync.

## Run

Requires Node 22+ (tested on 24.21.0), npm and Python 3. No backend.

```sh
npm ci
npm run check
```

Load `.output/chrome-mv3` through Chrome's **Extensions → Developer mode → Load unpacked**. Open GitCat → Settings. All fonts and parser binaries are already bundled; normal setup does not download assets or fonts at runtime.

1. Enter your exact LeetCode username, enable capture and grant the optional platform permission. Reload existing LeetCode tabs. The adapter is experimental until verified on your own account.
2. Connect an existing GitHub repository/branch with a fine-grained token restricted to that repository and Contents read/write. Validation is read-only. The token stays in browser session storage and is cleared on browser exit or Disconnect.
3. Submit normally or open your own immutable submission detail. GitCat follows the observed submission ID, never the latest submission list. Rejected results are excluded. An observed toast opens the trusted extension inbox; it cannot authorize a push.
4. Review exact code, classification, TC/SC provenance, metrics, repo/branch/visibility, all before/after file changes and commit message. Confirm publication rules and secret review, then **Push exact changes**. Skip/Later never writes. There is no automatic-push mode.
5. If capture is unavailable, use the separate manual import in Submissions. Its accepted verdict is labelled **manually declared**, not platform-verified.

### Classification and organization

The universal taxonomy and 104 authored seed problems supply technique candidates. The public build ships the supplied 104-problem seed, not today’s complete live problem list. A 3,511-row historical snapshot was importer-tested locally and is excluded from publication pending provenance review. Tags alone never choose a solution's folder. The current bundled C++ rules recognize three narrow Two Sum implementations: bounded pair enumeration, complement hashing, and sorted original-index pairs. Everything else remains reviewable with unknown complexity until the user classifies it. Other languages can be captured and manually classified; unsupported file extensions halt safely.

```
Hashing/LeetCode/0001-two-sum/hash-map.cpp
Arrays/LeetCode/0001-two-sum/brute-force.cpp
Two-Pointers/LeetCode/0001-two-sum/sort-two-pointers.cpp
.gitcat/index.json
.gitcat/schema-version.json
README.md
```

Same problem/language/exact bytes cannot be pushed twice. A different implementation gets its own file; same-approach conflicts use a hash-suffixed variant. Different platforms remain separate identities. User notes outside GitCat README markers survive. Remote code changed outside GitCat requires reconciliation rather than a misleading synced count.

## Import or refresh metadata

Only import permitted local metadata, never statements, editorial code or submissions.

```sh
python3 scripts/import_catalog.py /path/to/authorized.csv registry/leetcode-catalog.json \
  --source 'source URL and exact revision' --snapshot-date YYYY-MM-DD \
  --expected-count ACTUAL_SOURCE_COUNT
```

To retain IDs missing from a newer snapshot, first save the previous JSON and add `--previous /path/to/previous.json`. The importer validates identity, slug uniqueness, native difficulty, count, date and tags, retains the input SHA-256, and reports unknown tags. CSV, JSON arrays and authorized GraphQL metadata exports are supported. See [provenance and distribution limits](docs/SOURCES.md). Only the supplied seed is redistributed here. A larger catalogue requires a permitted local export and provenance review before distribution.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run test:importer
npm run build
npm run verify:build
npx playwright install chromium
npm run test:e2e
```

In the development environment Chromium download failed; tests ran successfully against installed Chrome through DevTools unpacked-extension loading:

```sh
GITCAT_CHROME=/usr/bin/google-chrome npm run test:e2e
```

Browser tests use synthetic submissions and mocked GitHub responses. Tests that need host access use a **test-only manifest copy** with pre-granted hosts; the production manifest has no required hosts. Native permission prompts, live LeetCode payloads, private-repo writes and real-world branch protection remain manual gates. See [test evidence](docs/TESTING.md).

`npm run dev` starts WXT development mode. `npm run zip` creates a local evaluation archive. Asset regeneration is optional: `npm run assets` (Playwright Chromium required, or set `GITCAT_CHROME`). Existing committed/bundled assets do not require this step. Do not publish the archive before the release gates pass.

## Website

The [GitHub Pages website](https://gurtejhundal.github.io/GitCat/) uses the supplied carbon/lime/bone palette, Bricolage Grotesque display type, IBM Plex Sans UI and IBM Plex Mono code. Its interactive Two Sum playground demonstrates approach routing, explicit consent and duplicate prevention **with sample data only**. It never connects an account or writes to GitHub. The SVG README cover is a decorative workflow illustration with a non-animated alternative and reduced-motion support.

```sh
npm run site:serve  # http://127.0.0.1:8768/GitCat/
npm run test:site
npm run site:media  # regenerate both README covers
```

Publishing setup and verification: [website operations](docs/WEBSITE.md).

## Architecture and limits

Read [architecture](docs/ARCHITECTURE.md), [privacy and permissions](docs/PRIVACY.md), [phase status](docs/STATUS.md) and [sources/licenses](docs/SOURCES.md). The original product, registry and design specifications are preserved in [`mds/GitCat-Codex-Build-Kit/GitCat`](mds/GitCat-Codex-Build-Kit/GitCat).

Known limits include experimental capture API compatibility; narrow automatic C++ rule coverage; manual classification for other algorithms/languages; existing-branch repositories only; variant preservation rather than an explicit update/move workflow; read-only migration without branch/PR writes; and no Codeforces, CodeChef, HackerRank or AI integration. No placeholder adapter is presented as connected or complete.
