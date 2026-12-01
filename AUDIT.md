# GitCat v0.4.0 engineering audit

Baseline: `795915128a9ec6e9404f262b42cdf5573113b2d3` / v0.3.6. The compiled evaluation ZIP is a baseline artifact, not evidence of live platform compatibility. Assumed load: one local browser profile with several coding tabs, thousands of historical observations and a repository of up to the documented index limit. Accounts and repository branches remain separate trust scopes.

GitCat observes an immutable submission ID, verifies owner/verdict/code through the experimental LeetCode adapter, stores it in IndexedDB, classifies locally, obtains an exact approval and executes a guarded GitHub transaction. It never executes solution code. Other adapters are disabled.

## Architecture and risk map

- `entrypoints/leetcode-bridge.content.ts`: MAIN-world ID hints only; page messages are untrusted.
- `entrypoints/leetcode.content.ts`: isolated observer/toast. It cannot approve or obtain credentials.
- `adapters/leetcode.ts`: account checks before/after exact-detail retrieval, normalized accepted-only submissions.
- `core/classification.ts`, `structuralShapes.ts`, `registry/*`: local parser, conservative rules, candidate metadata and manual correction.
- `services/storage.ts`: baseline IndexedDB v2 items/captures/operations (v0.4 upgrades to v4 history/operation-heads). `storage.local` holds configuration; trusted `storage.session` holds the optional token.
- `entrypoints/background.ts`: command validation, account scope, capture retry, serialized mutations, alarm recovery and sync workers.
- `core/planner.ts`, `operations.ts`: exact before/after plans, approved moves/updates/migration/rollback. `services/github.ts`, `operations.ts`: guarded non-forced writes, atomic visible commit, receipt/after-image recovery.
- `core/readme.ts`, `activity.ts`: managed README blocks and actual sync-operation activity, distinct from accepted coding dates.
- `ui/App.tsx`: dashboard, settings and full review; `ToolbarPopup`, `PopupOverview`: toolbar; `Operations`, `Repository`, `Analytics`, `ShareCard`: advanced views. CSS and bundled fonts share brand tokens. There is no backend.

The immutable input inventory is [docs/audit-inventory.json](docs/audit-inventory.json). It records UTF-8 reads, hashes and registry count/identity validation; ignored local metadata remains excluded from distribution. Existing tests were traced against each affected lifecycle. Findings below have concrete triggers; unsupported features are recorded as gaps rather than fabricated defects.

## Must fix

| ID / severity | Reproduction and effect | Affected source / root cause | Fix and verification |
|---|---|---|---|
| A01 High | Let 50 capture jobs reach attempt 10, then observe another valid ID. It is rejected forever as queue full. | `background.ts` counts every capture; exhausted records are never processed or removed. | Count only active, unexpired jobs; bounded diagnostics; individual retry/discard/expiry. Queue-exhaustion, isolation and restart regression. |
| A02 High | Approve a push, then close/Escape its review while queued/retrying. Approval is revoked. Operation reviews do the same. | `App.tsx` dismiss invokes Later; `Operations.tsx` dismiss invokes operation-cancel. | Dismiss is read-only. Cancellation must be an explicit command. Hold a write, close, resume and assert one unchanged approval/commit. |
| A03 High | Retain a synced/skipped item beyond retention, run the worker, reopen overview. Problems, difficulties and longest streak shrink. | `background.ts` deletes items; all analytics use source-bearing items. Only a chosen goal has a separate partial ledger. | Permanent source-free metadata store, transactional upgrade/backfill; prune code only; preserve dedupe and statistics. Compare before/after retention and restart. |
| A04 High | Edit, rename or remove an indexed file outside GitCat, then Read repository. All counts/planning fail with no usable recovery action. | `github.ts` correctly halts on mismatch, but there is no reconciliation planner/UI. | Read-only anomaly scan, explicit adopt/rename/remove-record choices, exact reviewed index/docs-only transaction; never delete external code. Test races and rollback. |
| A05 High | Browse history or leave several dashboards open with many saved plans. Full code and operation before-images cross the runtime boundary every 2.5 seconds. | `App.tsx` interval and `state` endpoint call getAll on all stores. | Revision-only invalidation, bounded pages and on-demand details; aggregate metadata separately. Assert no polling, bounded payloads and cross-tab refresh. |
| A06 Medium | Sync while remote counts/tree are open. Synced-unique and repository views stay stale until manual Read. | Remote state is invalidated only by destination changes; worker progress has no repository revision. | Invalidate/refresh the selected repository once after successful synchronization; show pending/error rather than stale verified data. |
| A07 Medium | Keep an exhausted job, switch accounts, retry or remove records without scoped controls. Current UI only prints diagnostics. | Capture lifecycle has no trusted recovery commands or per-account actions. | Explicit scoped recovery actions and rate/capacity limits; test wrong-account commands and duplicate IDs. |

## Should fix

| ID / severity | Reproduction and effect | Root cause | Fix and verification |
|---|---|---|---|
| A08 Medium | A valid variation of a recognized algorithm changes braces/loop form/recurrence syntax. It falls back to unknown. | Most algorithms use whole-program template signatures; narrow Java support and no Python/JS/TS parser. | Progressively reviewed AST features and data-flow guards; versioned positive/negative benchmark. Do not claim universal control-flow analysis or full language coverage. |
| A09 Medium | Compare the shipped metadata with the requested complete official catalogue. | The shipped catalogue is only an authored seed. Inspection found no hardcoded requirement for 104 records: declared counts are already used. | Validate declared counts/identity/provenance, not 104. Add official metadata-export parsing and coverage manifest. Official endpoint returned HTTP 403 on 2026-12-01: no bypass, no complete catalogue claim. |
| A10 Medium | Submit an accepted solution. Current page only gets an observed toast; routine review opens a full dashboard. | No compact privileged confirmation surface. | Small isolated extension-origin confirmation, exact-plan binding before Push, with advanced workspace fallback. Validate forged page commands and no writes before approval. |
| A11 Medium | Open toolbar in a small browser window. It forces 720px width and decorative gauges. | Earlier accepted product direction now superseded by the v0.4.0 brief. | 380–420px compact summary, target progress, difficulty and next action; real dark/light/reduced-motion screenshots and toolbar bounds. |
| A12 Medium | Compare measured memory or inspect a commit. Raw bytes are hard to read; commit body omits language/difficulty/percentiles. | Formatting and metadata assembly are incomplete. | Shared units and complete, provenance-labelled commit metadata; zero/null tests and exact digest regression. |
| A13 Medium | Two files differ only by EOL or are token-similar. Only EOL hash is stored; no useful related-implementation warning is surfaced. | No comparison workflow for non-authoritative similarity. | Exact hash remains authoritative; bounded EOL/token/structural warnings only. Never auto-delete based on similarity. |
| A14 Medium | General analytics combine manually declared and captured accepted observations. | Provenance exists on records but aggregate verified/manual totals are not separate. | Explicit metric definitions, separate verified/manual totals, durable history, period activity and explicit topic targets. |
| A15 Low | Growing solution history remains one undifferentiated Submissions screen; sidebar differs from the new brief. | Prior navigation has Submissions/Topics/Migration. | Overview/Inbox/Solutions/Analytics/Repository/Settings; keep migration as repository subflow, searchable paginated history. |

## Existing safeguards to preserve

Exact hashes and immutable owner/verdict checks; local manual-declaration provenance; trusted session-only optional tokens; no page approval; managed README marker preservation; unknown complexity; account/destination/digest validation; no forced ref updates; backup/review branches; no auto merge; read-only verification after lost responses; other adapters disabled. Baseline mocks do not prove live API payload compatibility, native optional-host prompts or a successful private-repository acceptance test.

## Security and integration gates

The in-page design changes the earlier requirement that page DOM could only open a trusted review. Approval must remain extension-origin, isolated from page JavaScript, bound to the exact item/tab/account and protected against ambient forged messages. A repository-scoped GitHub App flow requires an external installation/token-exchange service or registered public-client mechanism; no client secret may be bundled. Investigate and document it; retain working optional PAT auth until that flow can be completed and tested.

Verdict: fix queue recovery, non-mutating dismiss and durable history before broadening the classifier or shipping a redesign. No dependency replacement or wholesale rewrite is justified.

Not checked by this baseline audit: live LeetCode/private GitHub account acceptance, physical screen-reader testing, full upstream grammar binary reproducibility, store publication. The official catalogue request was denied; the ignored third-party snapshot does not resolve that provenance gate.

## v0.4 remediation record

A01/A07: active/terminal queue separation, per-account controls, 20/minute/tab hint throttling, bounded terminal history and retry/expiry recovery implemented. A02: UI dismissal and backend approved Later are read-only; explicit operation cancellation requires confirmation. A03: transactional permanent metadata backfill, history-backed metrics/dedupe and source-only retention implemented. A04: reviewed index/docs-only adopt/rename/remove-record reconciliation and inverse rollback implemented. A05/A06: revision events, bounded source-free pages/detail reads, stale query rejection and post-sync remote refresh implemented.

A08: progressive five-language parser/semantic variations and benchmark delivered; general algorithm/control-flow coverage remains limited. A09: official export support/version manifest delivered; complete catalogue remains blocked and unclaimed. A10/A11/A15: privileged card, compact toolbar and six-section workspace delivered, with native browser sizing and screenshot checks. A12/A13/A14: shared units/commit facts, conservative warning-only similarity and separate durable metric definitions delivered. Detailed evidence and unresolved gates are in TEST-REPORT.md; automated results do not close the live integration, source provenance or accessibility gates.
