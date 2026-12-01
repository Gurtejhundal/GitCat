# Test evidence and manual gates

## Automated checks

Latest completed v0.4.0 verification: **240 Vitest + 6 Python + 34 Chrome extension + 2 website tests passed**. The 75 classifier benchmark cases are included in the Vitest total. See [TEST-REPORT.md](../TEST-REPORT.md) for phase evidence, inspected screenshots, actual artifact and unresolved gates.

Run `npm run check` for lint, strict typecheck, Vitest, Python importer tests, production build and packaged-output assertions. Run `npm run test:e2e` separately after installing Playwright Chromium. Development environment: Node 24.21.0, npm 11.19.0, Python 3.14.4, WXT 0.21.5, Chrome 155.0.8059.84. Exact dependency versions/integrities are in `package-lock.json`.

Current suites cover:

- Catalogue fixtures, numeric/non-numeric identities, malformed values, ID/slug duplicate and count rejection, safe refresh retention.
- Full seed/taxonomy/catalogue reference validity; pair enumeration including triangular bounds, complement data flow, sorted original-index preservation and preprocessing cost; unsupported languages, misleading declarations/comments, helpers, extra mutations, macros and parser failures remain unknown.
- Exact-byte/EOL distinctions, safe path grammar, reserved names, Unicode normalization, long numeric IDs, reversible nonnumeric display IDs and collision-extending variants.
- Persisted event idempotence, immutable source mismatch, approval digest changes, concurrent/double approval and separation of account/platform/language/code identity.
- Managed README preservation, malformed/duplicate/reversed markers, append consent, Markdown escaping and deterministic output; timezone midnight, DST and streak grace.
- Mock GitHub zero-write preview, atomic visible commit, preserved unrelated files, ref success followed by connection loss, new-client reconciliation, concurrent head advancement, changed material before-images, source approval mismatch, cancellation before ref write, protected branch, rate limit and unknown schema.
- Legacy migration ID padding, matching slug/internal-ID mismatch, distinct and identical source bytes, unknown identities and deterministic repeat scans. Separate operation integration/browser suites verify selected migration writes, removal, backup/review refs, optional PR, inverse rollback, exact bytes, no-op reruns and interrupted-operation reconciliation.
- Real browser MV3 unpacked loading, local fonts, dark/light/400px/no horizontal overflow, disabled future platforms, Skip/Escape/reload/no writes, worker termination with inbox persistence, exact preview/explicit Push/one mock ref update, duplicate suppression and two-tab rapid capture through the normal submit bridge.

Browser tests substitute synthetic own-account detail payloads and mock GitHub git-data responses in the worker. API/capture tests use a test-only unpacked manifest copy with pre-granted host access; the production manifest is separately checked for optional hosts. This is not evidence that the native host-consent prompt or live platform endpoints work. Chrome was loaded via the supported DevTools Extensions debugging domain because the Playwright Chromium CDN download failed; production code has no test backdoor or mock endpoint.

The build verifier checks MV3, exact permission allowlists, no manifest-registered content scripts, no required host permissions, no JS eval/new Function, no duplicate embedded runtime WASM and actual icon PNG dimensions. The parser CSP transform fails when pinned upstream source sites change. Source/asset license inventory is tracked separately; an audit with zero reported advisories is not a general security guarantee.

## Added milestone checks (2026-11-30)

- Structural XOR and interval-halving positive/negative rules; account switching while immutable detail is in flight.
- Update/move before-images and history preservation; schema 1 read-only compatibility, atomic schema 2 upgrade and version mismatch rejection.
- Migration preview/cancel zero writes; double approval rejection; selected deletion and exact inverse; unknown historical facts; no-op reruns; later edits stop rollback; lost ref/PR responses; interruption before final ref; PR permission failure preserves the published branch.
- Empty repository preview/initialization/retry; protected-main review branch; HTTP 401/403/404/500 classification; IndexedDB v1 upgrade preserves captures.
- Deterministic README snake/grid, actual UTC sync history/streaks, reduced-motion animation checks, paginated legacy scan and out-of-catalogue manual identity validation.
- Calendar heatmap and actual distributions; browser migration/PR/rollback, repository folders, initialization, manual reduced motion and fresh solution-branch consent.

## Toolbar and local-mode checks (0.3.0)

The production manifest points toolbar clicks at `popup.html`. Connection tests hold a real mocked request open to verify immediate spinner/status, busy semantics, duplicate-click prevention, URL normalization, success, HTTP 401 and blank-token feedback; no connection check writes. Tests check setup-only onboarding, account-only local setup, the optional-token guide, disabled remote preview and zero GitHub requests in local mode. Challenge tests cover 7/15/30 selection after the first solve, account isolation, reload persistence, no mid-challenge replacement, missed days/yesterday grace, timezone boundaries, duplicate days, future/pre-challenge exclusion, completed-goal preservation and 30 → 45/60/90 renewal. Dates are synthetic fixtures, not live submissions.

The v0.4 toolbar uses a 400px compact layout with true segmented/linear progress; this supersedes the old 720px cockpit and artificial needle sweep. A DevTools test opens the actual action window, checks its native width/footer before and after setup and handles available-height clamping. Tab fixtures separately verify dark/light, both reduced-motion preferences, daily target persistence and share-card PNG/SVG/focus. Actual fixture screenshots are retained in docs/screenshots/v0.4.0.

## Manual release gate (not performed)

Use only your own permitted account/submission and a private test repository. Do not publish live contest solutions against platform restrictions.

1. Load the exact production build. Verify native optional-host prompts, access revocation and reload of existing tabs. Capture one accepted submission and verify ID/code/language/frontend ID against its immutable detail.
2. Test wrong/rejected/partial verdicts, two rapid submissions, SPA navigation, current-account switch, editing after submit, session expiration, offline and rate-limit states. Record sanitized current response shapes, never credentials or other users' source.
3. Confirm that Skip/unapproved Later/page-forged approval write nothing. Confirm closing an already approved review preserves exactly that approved push without creating extra authority. Inspect every file diff, visibility, TC/SC basis and secret warning. Deliberately approve one private-repo push; verify exactly one commit and exact bytes remotely.
4. Repeat a submission and a same-code resubmission; verify no second commit. Preserve different languages and genuine variants. Test unmanaged collisions, user notes, malformed README markers and changed remote code/index.
5. Suspend/restart the actual worker during capture and each commit stage. Simulate a lost response after ref update and verify reconciliation without another visible commit. Verify protected branch, expired token, 404/moved repo and changing visibility. Browser exit must clear the token; disconnect must revoke non-in-flight approvals.
6. Inspect keyboard focus restoration, screen-reader names/status announcements, long titles/paths, reduced motion, dark/light contrast and actual tiny icons. Automated screenshots do not establish physical-device or assistive-technology support.
7. Complete catalogue/grammar upstream provenance and license review. Review bundled app/brand rights, privacy text, store screenshots and source attribution. Obtain explicit release publication approval.

Migration writes, empty repository initialization, review-branch alternatives and update/move operations now have independent integration and browser checks. They still require live account/repository acceptance before a stable release. Five progressive parsers are available with bounded technique coverage; future platform adapters remain unavailable.

## Website checks

Run `npm run test:site` (or set `GITCAT_CHROME=/usr/bin/google-chrome`). The separate suite serves the actual `/GitCat/` Pages subpath. It tests all three approach destinations; disabled approval before consent; consent reset after Later; Escape and Skip; repeat prevention across approach switches; zero non-GET requests; asset/font loads; copy-command success/fallback; reduced motion; and horizontal overflow at 320, 390, 768 and 1440 pixels. The site is a labelled simulation and is not a replacement for the extension E2E suite or live release gates.

## Settings/native fetch regression (0.3.1)

A direct Chrome extension-worker probe reproduced the prior client-method native fetch failure (`WorkerGlobalScope: Illegal invocation`); a global invocation of the same local data URL returned 200. The GitHub client now explicitly calls fetch with `globalThis`. The regression drives the real background connect command through a Proxy around native worker fetch, substituting local metadata data URLs while retaining native receiver enforcement. This catches the old bug without sending credentials or claiming live repository access. A receiver-enforcing unit test also protects injected transports; network and timeout messages preserve retryable job behavior. Lost-PR-response integration recovery still passes.

Browser cases cover permission denial/pending capture setup, enabled username/idempotent button, reload persistence, disabling, nearby success/error feedback, a network failure while scrolled down, no duplicate top-level error, and other settings errors pinned in the viewport. The permission denial is a test stub; native user-consent prompts remain a manual gate. The token guide has explicit Add permissions and Administration-not-required text.

## Migration and connected-state UX (0.3.2)

Browser tests hold the actual scan promise open to verify pending animation and zero writes, then verify topic groups from real fixture sources, mixed/select-all/clear states, current-page bounds (50 then 1), missing-identity blocking, off-by-default source removal, existing README note preservation in the prepared diff, explicit approve/push gating, publication result/compare link, fresh rescan branches, 400px layout without horizontal overflow and reduced-motion fallbacks. Unknown manual classifications are explicitly warned in the reviewed plan. Cancelling a prepared review writes nothing.

Connection tests verify Connected after validation and reload, Update connection on destination/token edits and preservation of the previous connection after an unsuccessful replacement. Instrument tests assert the unique local problem total after duplicate observations, alongside the unchanged streak dial and popup fit checks.

## Orbital organization and denied writes (0.3.3)

- Canonical HTTP 403 diagnostics distinguish token access, draft-PR permission, SSO, repository rules and secondary rate limits. Tests assert failed request context/request ID, correct retry/conflict states and exclusion of token/source text supplied in an untrusted error body.
- Static rendering verifies eight-folder overflow aggregation retains the real total and unverified status; an in-progress scan has an unknown count rather than fabricated zero/progress.
- Real Chrome fixture tests hold scan reads open, verify cloud motion, sample different file-flight transforms, check actual folder labels/counts, reduced-motion stopping, 400px layout and explicit approval before writes. One orbital screenshot is captured for visual review.
- A mocked migration read succeeds and the first approved ref write returns 403. The operation becomes auth_required, the orbit stops, specific guidance appears and Fix GitHub access opens Settings. Main remains unchanged. This verifies error handling, not the user's live token or repository policy.

The category regression uses existing synthetic repository files to verify Arrays, Linked-Lists, Stack, Queue, Heap, Hashing, Trees and Graphs paths, exact source bytes, retained originals and an unchanged base head. Browser fixtures show the same Two Sum problem routed into Arrays or Hashing according to distinct implementations, in both scan and exact-review category counts.

## Existing-repository classifier regression (0.3.4)

Seventeen independent C++ algorithm fixtures test complete-program recognition, renamed variables/comments, rejection of extra executable work and unrelated problem identities. Additional negatives change sorting calls, compaction writes, prefix accumulation, Kadane recurrence and recursive child traversal. Java has a separate real WASM parser test for Kadane plus wrong recurrence/call/extra work/parse-error/unsupported-language rejection. Namespace qualification is tested. Complexity is medium-confidence with explicit assumptions. The temporary own-repository audit verified all nineteen Git blob hashes and classified the actual sources without adding those source files to the project.

A real Chrome MV3 fixture scan contains nineteen independently authored files representing these approaches. It verifies eight exact category counts, no Uncategorized result, separate Java and C++ paths, an output-prefix destination and zero GitHub writes before review. Standard parser-unavailable, worker restart, race, duplicate and approval regressions remain required. Build verification checks both grammar files' WASM headers and bundled MIT notices. No new screenshot is needed for this classifier-only change.

## Published verification and unknown fallback (0.3.5)

- Model a browser HTTP cache retaining a successful old ref response; the just-published operation verifies correctly using no-store, with one commit and one ref update.
- Verify published files read-only, reject altered digests, missing receipts and genuinely changed indexed source, and assert no additional writes/commits/PRs.
- Classify an unsupported C++ implementation with misleading Array/Hash Table tags, then migrate its exact bytes under Uncategorized/manual-review. Confirm unknown TC/SC and retained unverified warning.
- Browser fixtures seed an old false-conflict job around a genuinely published mock commit. Verify recovery with and without an unfinished PR: existing commit preserved, no verification writes, unchanged main/ref count, and a fresh explicit PR approval before any remaining PR write.
- Independently inspect the actual public migration commit/receipt: 40 SHA-256 after-images match and 19 original Git blobs remain unchanged. This read-only audit does not prove the user's Chrome cache caused the original error or complete live extension recovery.


## Compact portfolio and safe cleanup (0.3.6)

Integration checks cover a 2,000-solution bounded root README with five recent implementations and category links; managed-block outside text stays exact. The complete `.gitcat/index.json` and each problem README remain available. A one-day activity marker pulses only at the actual recorded day; no additional dates or snake route are fabricated.

Cleanup after an already-merged migration verifies the organized Git blob against the selected original, produces no duplicate solution, archives exact old README bytes, and removes the old numeric folder only when all its other files are explicitly moved. Unrelated notes/assets retain their folder. Conflicting archived notes or missing/changed organized copies stop planning. A tested inverse commit restores both sources and old README bytes. Identical sources selected in one batch deduplicate safely. Existing race, permission, suspension and exact approval checks continue to apply.

Browser checks exercise the separate opt-in Move checkbox, two exact deletions plus archived notes, file search/type filters and selected before/after views, collapsed technical/map sections, approval disabled before consent, Escape with zero writes, 400px layout, light theme and reduced motion. These use fixture GitHub data; no live cleanup or rollback of the user's repository is performed by this verification.

## v0.4 reliability and metadata evidence

Source-free history/operation-heads backfill atomically in IndexedDB v4. Browser retention verifies aggregate activity/statistics remain unchanged and history stays searchable after code removal. Tests compare held approval/digest before and after closing both source and reconciliation dialogs. Capture tests include terminal-queue capacity, scoped retry/expiry/discard and per-tab throttling. Browser restart launches a fresh Chrome process against the same profile, proving history/config/source survive while session credentials and frame grants do not.

Reconciliation integration tests cover external modification/rename/deletion, no source overwrite, explicit provenance reset, stale material and reviewed inverse rollback. The extension browser test adopts an edited file through the real UI, holds the approved write and dismisses the dialog, then verifies completion without changing source. The isolated in-page card verifies exact submission grants, unknown/destructive workspace fallback, page command rejection and one explicit mock push. Read-only source-free queries remain bounded; the UI uses runtime/storage invalidation instead of a timer.
