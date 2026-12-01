# GitCat privacy and permissions

GitCat stores accepted code, submission identity, metadata, classification, exact hashes and queue/review records in local IndexedDB. Migration and branch-operation records include the selected repository source and full before/after diffs, including deleted-file contents, for local recovery/rollback. These records remain until explicitly cleared. Config, the optional chosen repository and account-scoped streak goals/solve-date ledgers live in Chrome local storage. GitHub credentials are optional; local capture, classification, goals and sharing work without them. The GitHub token is in session storage only, restricted to trusted extension contexts. The token is cleared on browser exit or Disconnect and is never included in exports, page messages, generated docs or logs. Local storage is not an encrypted vault.

Permissions:

- `storage`: local config and session token, restricted to trusted contexts.
- `alarms`: resume bounded capture/sync jobs after service-worker suspension.
- `scripting`: register isolated and MAIN-world observers only after platform enablement.
- Optional `https://leetcode.com/*`: observe normal submission IDs and read your own immutable submission details after explicit account enablement.
- Optional `https://api.github.com/*`: read selected repository metadata/tree and perform individually approved git-data transactions, initialization and optional draft pull requests. PR creation requires additional repository-scoped Pull requests read/write permission.

There are no required host permissions, all-URL access, telemetry, analytics beacons, remote fonts, third-party AI requests, cookie extraction or judge automation. The worker queries the currently authenticated LeetCode account using the browser's ordinary authenticated request mechanism; it does not read authentication cookies. Source is treated only as text. Code is sent to GitHub only for an approved exact plan. Existing platform or GitHub network services have their own policies.

Retention removes finished/synced or deliberately skipped local observations after the configured interval; drafts and unresolved jobs are retained. Export produces a local JSON file containing source and history, excluding the token. Challenge solve dates survive code retention until explicitly cleared. Delete local history removes IndexedDB records and all challenge ledgers; it does not delete GitHub files. Wait for in-flight work to reconcile before deletion. Disable capture stops new processing. Disconnect cancels queued approvals and clears the token; an already sent ref update may finish and must be reconciled.

Common secret patterns are flagged before Push. This is a limited heuristic, not a guarantee. Inspect the source and the repository's current public/private visibility yourself. Publishing a solution is subject to the platform's rules; every push requires that explicit acknowledgement. No automatic push option exists.

Share cards are generated locally as PNG/SVG with an editable display name and aggregate problem/streak/difficulty/language/day counts. Preview the name and stats before downloading. Cards contain no repository identifier, source code or token; they include the displayed date/timezone and bundled font license metadata. GitCat does not upload or post them.
