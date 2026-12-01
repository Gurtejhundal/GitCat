# GitCat v0.4.0 test report

Verified 2026-12-01 on Node 24.21.0, npm 11.19.0, Python 3.14.4 and Google Chrome 155.0.8059.84. This is evaluation evidence, not a live-account acceptance or store certification.

| Check | Actual result |
|---|---|
| Lint and strict TypeScript | Passed |
| Vitest unit/integration/contract suites | 240 tests passed, 11 files |
| Python metadata importer | 6 tests passed |
| Playwright extension | 34 tests passed, including real Chrome action-popup bounds and a full persistent-profile browser restart |
| Playwright website | 2 tests passed at the /GitCat/ subpath; responsive checks at 320, 390, 768 and 1440px |
| Production build / MV3 verification | Passed: optional hosts, CSP, no eval/new Function, exact confirmation WAR, five WASMs/licenses and icons |
| Classifier benchmark | 75 cases within the Vitest total; 35 known positives, 75 expected outcomes, zero corpus false positives |
| npm audit | 0 reported known vulnerabilities; not a general security guarantee |
| ZIP validation | 48 files, 1,066,143 bytes; CRC, file list, version and every archived byte match the final build |

The 282 automated tests total 240 + 6 + 34 + 2; the benchmark is already inside 240, not counted again. Logs were collected locally in /tmp/gitcat-040-{check,e2e,site,package}.log and /tmp/gitcat-040-audit.json. CI runs the same standard check/browser/site/package commands on publication; its final result is reported separately.

## Independent phase evidence

- **0 Audit:** baseline source/docs/registry inventory and ranked root causes in AUDIT.md. The baseline compiled artifact was not used as functional proof.
- **1 Reliability:** exhausted/expired queues and scoped recovery; accepted capture with 50 exhausted records; 20/minute/tab throttling and bounded windows; transactional v2-to-v4 metadata backfill; source pruning with unchanged statistics/deduplication; scoped/source-free 50-row views; event-driven cross-view update; approved source and advanced-operation close while writes are held; stale-command cancel rejection; auto remote count refresh. Real Chrome worker termination and complete browser restart preserve records/config; browser restart clears session credentials/grants.
- **2 Classification:** five real local grammar initializations, immutable identity/candidate boundaries, valid source variations and deceptive/extra-work negatives; independently versioned registry hashes and 75-case authored benchmark. Six importer tests include official-style exports, declared counts, malformed fields and safe refresh. Complete official metadata was not obtained.
- **3 Organization:** exact/EOL identity, warning-only token/structural comparisons, separate languages/variants, padded/internal-ID aliases, 19-source/eight-category fixture, unknown/manual fallback, selected move/removal, already-indexed copy verification, notes archive and exact inverse restoration.
- **4 Sync:** zero-write previews/Skip/unapproved Later; exact digest, changed classification/destination/material rejection; atomic commit, concurrent heads, no forced refs, lost responses, post-write cache bypass, persisted receipt recovery, expired credentials and fresh approval after reconnect; review branch/PR and initialization. External edit/rename/missing-file reconciliation, strict after-images, stale-base failure and inverse rollback are integrated; Chrome tests adopt an external edit without source writes and retain approval on close.
- **5 UI:** native toolbar width 380–420px (400px layout), visible footer with available-height clamping, no decorative gauges, keyboard setup, modal Escape/focus, account-only local setup, nearby loading/error states, dark/light and system/manual reduced motion. The isolated exact-item card rejects page-forged approvals, export and wrong-item access, requires View changes and two acknowledgements, then produces one verified mock commit.
- **6 Analytics/README:** durable verified/manual distinctions, exact implementation/unique counts, duplicate observations, explicit topic targets, native difficulty, period windows, language/approach diversity, same-problem/language bounded history queries, DST/timezone streaks; managed-block byte preservation and bounded 2,000-solution root README. Sync activity animation uses recorded dates and a reduced-motion fallback.
- **7/8 Platforms/security:** actual shared LeetCode contract and disabled future capability map, owner/account switching, accepted/rejected/pending handling, sender/grant scope/expiry, optional permissions and token/export/error boundaries. No fake App flow or source adapter was introduced.
- **9 Artifact:** final build and tests precede packaging; actual screenshots are retained in docs/screenshots/v0.4.0 with fixture provenance. Five images were visually inspected: compact dark/light, isolated card, narrow light dashboard and desktop dark exact migration review. No generated mockup substitutes for these screenshots.

Initial browser runs caught native popup oversizing/footer clipping; final layout keeps the intrinsic sizing request while fixing the content to the actual available viewport. The final complete 34-test run passed after that correction. Streak prompt tests were updated for immediate event-driven arrival; no deliberate force-click bypass was used. A retention assertion was corrected to the actual explanatory notice; persistence/aggregate comparisons already passed.

## Unresolved gates and product limits

1. The official catalogue endpoint returned HTTP 403. Distributed metadata remains the 104-problem authored seed with 168 candidates. No complete-catalogue or full algorithm/language coverage claim is made.
2. Live own-account LeetCode response/CSP/framing/native host prompts, an explicitly approved private disposable-repository write, real branch protection, network loss and real migration/rollback remain unverified. The card has a durable inbox fallback.
3. The pinned grammar distribution lacks resolved upstream source revisions; binary reproducibility/rights review and the owner's application/brand license decision remain public-release gates.
4. Physical-device and assistive-technology review remains open. Automated keyboard and screenshots are partial accessibility evidence.
5. Codeforces, CodeChef and HackerRank adapters are unavailable; GitHub App authentication is an investigation, not an implemented login flow. No stable Chrome Web Store release or new website deployment is claimed.

No live solution-repository writes were performed by this verification. Full operation recovery source remains until explicit local deletion; finished-source retention does not erase backup images. Similarity never authorizes deletion. Reconnecting changes authority and requires a fresh exact review.

## Install this evaluation build

Extract the local artifact `dist/gitcat-0.4.0-local-evaluation.zip`, open chrome://extensions, enable Developer mode, Load unpacked and choose the extracted manifest folder. For an upgrade, replace files in the same extension folder and Reload to preserve identity/history, then reload LeetCode tabs. GitHub is optional. See docs/INSTALL-TEST-PUBLISH.md for setup, token permissions and manual release checks.

SHA-256: `96549c65db0b2a6dcca934f1f43f9e6096f191189a4da60eeab03af6b63c8aea`.
