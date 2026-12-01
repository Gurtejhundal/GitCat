<!-- pomade:start hero -->
[![GitCat — Your grind. Your repo. Your arc.](docs/media/gitcat-motion.svg)](https://gurtejhundal.github.io/GitCat/)

<p align="center"><strong>Solve. Sync. Commit.</strong><br>Your first solution counts. So does the cleaner one you found at 1 a.m.</p>

<p align="center"><a href="https://gurtejhundal.github.io/GitCat/">Website & interactive demo</a> · <a href="#run">Build locally</a> · <a href="docs/STATUS.md">What's working</a> · <a href="docs/media/gitcat-static.svg">Static cover</a></p>
<!-- pomade:end hero -->

# GitCat

**Solve. Sync. Commit.** A local-first Manifest V3 extension that captures your accepted LeetCode submission, classifies its actual approach, and asks before every GitHub push.

This is a working **local evaluation build**, not a production-complete release. Version **0.3.6** includes the classifier/importer, experimental exact-ID LeetCode adapter, durable review inbox, explicit approval, dedupe, atomic sync, managed READMEs, reviewed update/move actions, migration/rollback branches, optional draft PRs, a generated README activity snake and the activity/repository dashboard. Other platform adapters stay disabled until their independent live acceptance gates pass. See [phase status](docs/STATUS.md) for every open gate. Live capture and complete live recovery remain unverified; one user-approved public migration branch has been inspected read-only against all 40 receipt after-images. Publishing this source repository is separate from testing the extension’s sync.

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
3. Submit normally or open your own immutable submission detail. GitCat follows the observed submission ID, never the latest submission list. Rejected results are excluded. An observed toast opens the trusted extension inbox; it cannot authorize a push.
4. Review exact code, classification, TC/SC provenance, metrics, repo/branch/visibility, all before/after file changes and commit message. Confirm publication rules and secret review, then **Push exact changes**. Skip/Later never writes. There is no automatic-push mode.
5. If capture is unavailable, use the separate manual import in Submissions. Its accepted verdict is labelled **manually declared**, not platform-verified.

### Classification and organization

The universal taxonomy and 104 authored seed problems supply technique candidates. The public build ships the supplied 104-problem seed, not today’s complete live problem list. A 3,511-row historical snapshot was importer-tested locally and is excluded from publication pending provenance review. Tags alone never choose a solution's folder. The bundled classifier retains five earlier C++ rules and adds 17 reviewed whole-program shapes plus an independently parsed Java Kadane shape. It recognizes the approaches in the supplied 19-source legacy repository; see [exact read-only results](docs/REPOSITORY-CLASSIFICATION-CHECK.md). Unmatched shapes and languages remain reviewable with unknown complexity until the user classifies them. Unsupported file extensions halt safely.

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

Click the pinned GitCat icon for the broad carbon/lime instrument cluster. Before setup it shows only onboarding. Save your LeetCode account and continue **without GitHub** for local capture, classification, streak goals and PNG/SVG share cards. After your first recorded solve, choose a **7, 15 or 30 day streak commitment**; this drives the main dial. Completing 30 days offers a fresh 45/60/90-day challenge. Side instruments show today’s unique implementations, active days and local sync confirmations; the Total problems solved parameter shows unique recorded local problems. Startup sweeps full → zero → actual progress and respects both reduced-motion controls. GitHub connection is optional; Settings explains exactly how to create a repository-scoped session token. Every repository write still needs exact review and permission. [Setup and token guide](docs/INSTALL-TEST-PUBLISH.md).

## Migration and dashboard

Use your **existing solutions repository**—you do not need a new one. Migration scans are read-only and paged in batches of 50. Select and confirm sources, choose a `gitcat/` review branch, inspect every change and approve explicitly. Problems outside the seed catalogue accept an explicitly user-confirmed frontend ID, slug and title. GitCat backs up the base head, keeps originals by default, preserves unknown historical facts and can prepare an exact inverse rollback with a new review. Merge the reviewed branch yourself to organize the same existing repo; new GitCat captures can then use those managed folders. It never merges the branch. [Migration, updates, moves and recovery](docs/MIGRATION.md) explain the workflow.

Each approved sync also updates the managed portfolio README and `.gitcat/activity.svg`: a 365-day UTC sync grid, streak at the last sync, longest recorded sync streak and an animated snake visiting actual active dates. No external workflow, service or extra token is needed. It preserves recorded sync days across updates/moves. Legacy files have unknown original solve dates; importing them counts as sync activity today, not a fabricated historical solve streak. The animation has a static reduced-motion fallback and refreshes only on an approved write.

The dashboard shows actual local activity, a 365-day heatmap, native difficulty, languages/topics, complexity basis and sync health. Approach comparisons require the same problem and language. Repository browsing reads the actual selected branch and treats source/README content as text. Missing metrics remain unavailable.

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

Known limits include experimental capture API compatibility; narrow automatic C++ rule coverage; manual classification for other algorithms/languages; unverified own-account live capture/sync and real migration/PR recovery; and no Codeforces, CodeChef, HackerRank or AI integration. No placeholder adapter is presented as connected or complete.

Migration now starts with **Scan**, shows proposed topic groups, and supports **Select all sources on this page**. Review the organized source/README changes, then approve the push. Unknown identities require input and unknown approaches remain marked for review; publication uses a review branch with a compare link. Existing notes and original files are preserved by default.
