<!-- pomade:start hero -->
[![GitCat — Your grind. Your repo. Your arc.](docs/media/gitcat-motion.svg)](https://gurtejhundal.github.io/GitCat/)

<p align="center"><strong>Solve. Sync. Commit.</strong><br>Your first solution counts. So does the cleaner one you found at 1 a.m.</p>

<p align="center"><a href="https://gurtejhundal.github.io/GitCat/">Website & interactive demo</a> · <a href="#run">Build locally</a> · <a href="docs/STATUS.md">What's working</a> · <a href="docs/media/gitcat-static.svg">Static cover</a></p>
<!-- pomade:end hero -->

# GitCat

**Solve. Sync. Commit.** A local-first Manifest V3 extension that captures your accepted LeetCode submission, classifies its actual approach, and asks before every GitHub push.

This is a working **local evaluation build**, not a production-complete release. Version **0.4.0** includes the classifier/importer, experimental exact-ID LeetCode adapter, durable review inbox, explicit approval, dedupe, atomic sync, managed READMEs, reviewed update/move actions, migration/rollback branches, optional draft PRs, a generated README activity snake and the activity/repository dashboard. Other platform adapters stay disabled until their independent live acceptance gates pass. See [phase status](docs/STATUS.md) for every open gate. Live capture and complete live recovery remain unverified; one user-approved public migration branch has been inspected read-only against all 40 receipt after-images. Publishing this source repository is separate from testing the extension’s sync.

## Run

[Step-by-step installation, live testing and Chrome Web Store publishing](docs/INSTALL-TEST-PUBLISH.md).

Requires Node 22+ (tested on 24.21.0), npm and Python 3. No backend.

```sh
npm ci
npm run check
```

Load `.output/chrome-mv3` through Chrome's **Extensions → Developer mode → Load unpacked**. Open GitCat → Settings. All fonts and parser binaries are already bundled; normal setup does not download assets or fonts at runtime.

1. Enter your exact LeetCode username, enable capture and grant the optional platform permission. Reload existing LeetCode tabs. The adapter is experimental until verified on your own account.
2. Connect a GitHub repository/branch with a fine-grained token restricted to that repository and Contents read/write. Optional draft PRs also require Pull requests read/write. Empty repositories offer a separate, explicitly reviewed initial README commit. Validation is read-only. The token stays in browser session storage and is cleared on browser exit or Disconnect.
3. Submit normally or open your own immutable submission detail. GitCat follows the observed submission ID, never the latest submission list. Rejected results are excluded. After owner/verdict/code verification, a small isolated extension-origin card offers an exact preview. Unverified page hints cannot authorize a push.
4. Review exact code, classification, TC/SC provenance, metrics, repo/branch/visibility, all before/after file changes and commit message. Confirm publication rules and secret review, then **Push exact changes**. Skip/Later never writes. There is no automatic-push mode.
5. If capture is unavailable, use the separate manual import in Inbox. Its accepted verdict is labelled **manually declared**, not platform-verified.

### Classification and organization

The versioned registry currently distributes 104 authored seed problems and 168 candidate approaches, not the complete official catalogue. A normal official metadata request returned HTTP 403; no bypass or unverified third-party data was substituted. C++, Java, Python, JavaScript and TypeScript have bundled parsers, with deliberately bounded technique coverage. The 75-case authored benchmark includes valid variations and unknown fallbacks. Tags never establish the actual technique or complexity. See [classification coverage](CLASSIFICATION-COVERAGE.md) and [registry provenance](registry/manifest.json).

```
Hashing/LeetCode/0001-two-sum/hash-map.cpp
Arrays/LeetCode/0001-two-sum/brute-force.cpp
Two-Pointers/LeetCode/0001-two-sum/sort-two-pointers.cpp
.gitcat/index.json
.gitcat/schema-version.json
README.md
```

Same problem/language/exact bytes cannot be pushed twice. A different implementation gets its own file; same-approach conflicts use a hash-suffixed variant. Different platforms remain separate identities. User notes outside GitCat README markers survive. Remote code changed outside GitCat requires reconciliation rather than a misleading synced count.

## Toolbar popup

Click the pinned icon for a compact **400px** summary: current/best streak, total recorded problems, implementations, daily target, seven days, difficulty and pending reviews. Setup stays simple; GitHub is optional. After the first solve choose 7, 15 or 30 days; completing 30 offers 45/60/90. A small linear commitment meter replaces the old speedometer. Share cards export real aggregate PNG/SVG stats locally. Short brand/sync feedback respects reduced motion. [Design system](DESIGN-SYSTEM.md).

## Migration and dashboard

Use your **existing solutions repository**—you do not need a new one. Migration scans are read-only and paged in batches of 50. Select and confirm sources, choose a `gitcat/` review branch, inspect every change and approve explicitly. Problems outside the seed catalogue accept an explicitly user-confirmed frontend ID, slug and title. GitCat backs up the base head, keeps originals by default, preserves unknown historical facts and can prepare an exact inverse rollback with a new review. Merge the reviewed branch yourself to organize the same existing repo; new GitCat captures can then use those managed folders. It never merges the branch. [Migration, updates, moves and recovery](docs/MIGRATION.md) explain the workflow.

Each approved sync also updates the managed portfolio README and `.gitcat/activity.svg`: a 365-day UTC sync grid, streak at the last sync, longest recorded sync streak and an animated snake visiting actual active dates. No external workflow, service or extra token is needed. It preserves recorded sync days across updates/moves. Legacy files have unknown original solve dates; importing them counts as sync activity today, not a fabricated historical solve streak. The animation has a static reduced-motion fallback and refreshes only on an approved write.

The six-section dashboard (Overview, Inbox, Solutions, Analytics, Repository, Settings) uses event-driven, paginated source-free history. Source cleanup preserves statistics and deduplication; closing an approved review preserves its push. Repository → Browse offers exact metadata reconciliation for externally changed/missing/renamed files without overwriting source. It also shows actual local activity, a 365-day heatmap, native difficulty, languages/topics, complexity basis and sync health. Approach comparisons require the same problem and language. Repository browsing reads the actual selected branch and treats source/README content as text. Missing metrics remain unavailable.

## Import or refresh metadata

Only import permitted local metadata, never statements, editorial code or submissions.

```sh
python3 scripts/import_catalog.py /path/to/authorized.csv registry/leetcode-catalog.json \
  --source 'source URL and exact revision' --snapshot-date YYYY-MM-DD \
  --expected-count ACTUAL_SOURCE_COUNT
```

To retain IDs missing from a newer snapshot, first save the previous JSON and add `--previous /path/to/previous.json`. The importer validates identity, slug uniqueness, native difficulty, count, date and tags, retains the input SHA-256, and reports unknown tags. CSV, JSON arrays, authorized GraphQL exports and official-style stat_status_pairs metadata exports are supported. Regenerate/review registry/manifest.json after a deliberate data update. See [provenance and distribution limits](docs/SOURCES.md). Only the supplied seed is redistributed here. A larger catalogue requires a permitted local export and provenance review before distribution.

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

`npm run dev` starts WXT development mode. `npm run package:local` creates a version-checked, byte-verified local evaluation ZIP and SHA-256 file in `dist/`. Extract it and load the folder containing `manifest.json` as an unpacked extension; see [installation/release steps](docs/RELEASE.md). Asset regeneration is optional: `npm run assets` (Playwright Chromium required, or set `GITCAT_CHROME`). Existing committed/bundled assets do not require this step. Do not publish the archive before the release gates pass.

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

Known limits include experimental capture API compatibility; bounded automatic technique coverage across five parsers; manual classification for unsupported algorithms/variations; unverified own-account live capture/sync and real migration/PR recovery; and no Codeforces, CodeChef, HackerRank or AI integration. No placeholder adapter is presented as connected or complete.

Migration now starts with **Scan**, shows proposed topic groups, and supports **Select all sources on this page**. Review the organized source/README changes, then approve the push. Unknown identities require input and unknown approaches remain marked for review; publication uses a review branch with a compare link. Existing notes and original files are preserved by default.

Engineering deliverables: [audit](AUDIT.md), [phase plan](IMPLEMENTATION-PLAN.md), [test report](TEST-REPORT.md), [metric definitions](docs/METRICS.md), [platform plans](docs/PLATFORM-INTEGRATION-PLANS.md), [GitHub App investigation](docs/GITHUB-APP-AUTH.md).
