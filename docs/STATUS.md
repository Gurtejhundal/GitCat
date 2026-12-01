# Phase status — 2026-12-01

Version 0.3.6 is a **local evaluation build**. Executable milestones and fixture tests are complete for the LeetCode-first workflow below. The whole product's live release gates remain open; passing mocks does not establish platform compatibility.

| Phase | Implemented and independently tested | Remaining gate |
|---|---|---|
| Foundation | Strict TypeScript, React/WXT/MV3, pinned lockfile, bundled fonts/parser, dark/light design tokens, keyboard dialogs, reduced motion, permission/CSP/icon checks | Final brand approval and distribution provenance/sign-off |
| Classification/data | Universal taxonomy, metadata importer, public 104-problem authored seed, exact hashes, manual overrides, five earlier C++ rules plus 17 complete-program shapes and one independently parsed Java Kadane shape | Unmatched program shapes and additional languages require independent positive/negative fixtures. Unknown code stays unknown. Local 3,511-row snapshot is not redistributed |
| LeetCode capture | Passive exact submit-ID observation, immutable detail retrieval, account check before and after retrieval, owner/verdict/slug validation, bounded durable retries, manual-declaration fallback | Own-account live payload, native host prompts, SPA/XHR and session changes on actual LeetCode |
| Review and dedupe | Every before/after file, exact source, approach/topic, TC/SC basis, available metrics, destination/visibility, commit message, secret warning, digest-bound explicit approval; Skip/Later make no writes | Live accessibility/screen-reader checks; no secret detector guarantees |
| GitHub and README | Atomic code/index/README transactions, exact dedupe, variants/languages preserved, explicit update or reclassification move, safe managed blocks, recorded sync streak/grid/snake SVG, races/lost-response reconciliation, read-only connection, separately approved empty-repo README initialization | Explicit own-repository live transaction, real branch protection and real network loss |
| Migration | Paged scans, selected file identity/classification confirmation, explicit manual identity outside the seed, exact dry run, optional original removal, backup ref, separate review branch, optional draft PR, persisted retries/receipt recovery, inverse rollback with fresh review | Real legacy-repository migration/PR/rollback acceptance. No automatic merge or destructive history rewrite |
| Dashboard | Setup-only onboarding, optional GitHub connection/token guide, broad animated toolbar, account-scoped streak commitments, PNG/SVG share cards, 365-day local activity, current/longest streak, native difficulty and topic/language distributions, complexity basis, sync health, same-problem/language comparisons, actual repository tree and safe text preview | Physical-device and assistive-technology QA |
| Security/release | Session-only token, trusted extension commands, optional hosts, fail-closed validation, IndexedDB v1→v2 preservation, schema 1→2 approved writes, audit, license inventory, verified local archive | Live gates, grammar binary provenance, owner license/brand decision, store review and explicit release approval |
| Other adapters | Codeforces, CodeChef and HackerRank remain disabled | Each requires an independent permitted capture contract and acceptance suite after the LeetCode live gate |

## Availability and decisions

- LeetCode capture is opt-in and experimental. History scraping, paid content retrieval, judge automation, AI analysis, remote execution and automatic pushing are absent by design.
- Migration and protected-branch alternatives publish only a separately approved `gitcat/` branch, with a backup ref. Optional draft PR creation needs Pull requests read/write in addition to Contents read/write. GitCat never merges it.
- Migrated source has unknown acceptance time, verdict history and performance unless established independently; no accepted event or complexity is invented. Imported records use `legacy-import` provenance.
- Existing schema 1 indexes are read without mutation. An approved write upgrades marker and index together to schema 2. Older clients cannot safely read schema 2: upgrade GitCat before reconnecting. Rollback restores the reviewed prior bytes.
- Operations and their before/after source remain local until history is explicitly cleared, so rollback can be reviewed. A later edit to affected files stops rollback. No force push is used.

## Accepted popup decisions (2026-12-01)

GitHub is optional. A saved coding account completes local setup; no token or repository is needed for local features. This supersedes the previous account-plus-repository popup gate. The main dial measures a chosen streak commitment, superseding the earlier problem-total proposal; unique problems remain visible as an odometer and on share cards. The first recorded solve offers 7/15/30 days; finishing 30 offers a fresh 45/60/90 challenge. Dates count locally, one per calendar day, with timezone locked per challenge. No goal or push is automatically approved.

## Completion boundary

No live submission, private solution-repository acceptance, complete live recovery, stable release or Chrome Web Store publication is claimed. One user-approved public migration commit was inspected read-only: all 40 receipt after-images and 19 retained originals match; local conflict recovery still needs the upgraded extension. Browser attachment failed in this environment with “Browser attachment requires a network policy”; the connected browser could not be used for the account checks. No account identity/token was supplied for those checks.

Source publication to `Gurtejhundal/GitCat` main is authorized separately. GitHub Pages still returned HTTP 404 on 2026-11-30; deployment is not verified. See [verification record](verification.json), [test evidence](TESTING.md), [migration guide](MIGRATION.md) and [release checklist](RELEASE.md).

## Migration feedback (0.3.5)

The orbital preview uses actual proposed category folders/counts and preserves unknown classification. File motion is illustrative, never a percentage or proof of publication. Access failures stop motion and open a recovery path to Settings; canonical diagnostics retain method/endpoint and safe request ID without raw server response content. Read-only connection success cannot establish token write permissions. Reconnect revokes pending approvals and requires a fresh reviewed operation. Actual user-repository write access remains unverified.

The 0.3.5 read-only check classifies all 19 source blobs from the supplied public repository into eight approach categories; this does not verify live capture or permission to write that repository. See [classification evidence](REPOSITORY-CLASSIFICATION-CHECK.md).


## Compact migration review and portfolio (0.3.6)

Implemented: searchable file review with one exact diff at a time and prominent removal counts; expandable technical details/map; separately selected bulk original removal; archived legacy README notes and already-indexed copy verification; bounded root portfolio/category navigation; first-day real activity pulse. Live repository cleanup/merge and physical-device accessibility remain unverified. Existing exact approval and backup/branch boundaries are unchanged.
