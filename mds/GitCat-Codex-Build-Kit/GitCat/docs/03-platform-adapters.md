# Platform integration

LeetCode public LeetSync README documents API-based submission fetch and GitHub file sync. User screenshots show auto-sync, flat folders and runtime/memory commit messages; exact installed version and internals were not independently reproduced here. Use it as behavioral reference, not source to copy.

## LeetCode first
Observe the user's normal submit action and capture correlation ID from actual submission response or reliable submission-detail UI. In a narrowly scoped MAIN-world bridge only if needed, observe normal fetch/XHR responses, never alter requests, cookies or judge results. Correlate platform account, tab, problem slug, submission ID, language and exact code from the accepted submission details. Prefer immutable submission record; editor snapshot at submit only as fallback if same transaction and proven matching. Wait for terminal verdict using bounded polling or visible result events; do not sleep five seconds and fetch latest submission. Respect rate limits, auth and terms. Do not depend on unofficial endpoints as stable APIs: discover current payloads in dev fixtures; support adapter version, feature flag, diagnostics and manual import when capture fails. LeetCode frontend problem ID differs from internal IDs: use frontend ID for folder, store native/internal ID separately. Verify catalog metadata via allowed source. Capture runtime ms/memory bytes/percentiles exactly if supplied; unavailable = null. Never fabricate percentiles from local history.

## Future platforms
| Platform | Stable key | Notes |
|---|---|---|
| LeetCode | `leetcode:1` | frontend ID + slug alias; handle nonnumeric IDs |
| Codeforces | `codeforces:4:A` | contest ID and index; gym/problemset namespaces if needed; rating optional; API verdict is OK, source availability separate |
| CodeChef | `codechef:<problem-code>` | verify canonical practice vs contest aliases; AC verdict; rating optional |
| HackerRank | `hackerrank:<namespace>:<challenge-slug>` | distinguish domains/contests; only full accepted results, not partial scores |

Every adapter independently verifies account, consent, source retrieval, identity, verdict and native difficulty. Do not assume public submission API exposes source. If restricted/unavailable offer user-initiated paste/import with manually declared verdict distinguished from verified accepted. Do not intercept restricted contest data, protected editorials, tokens or credential fields. Disable adapter and show Coming later until tests pass. Shared adapter contract normalizes accepted verdict, UTC timestamps, language extension and optional metrics. Unknown rating remains null; no fake Easy/Medium mapping. Cross-platform same title is never proof of same problem.
