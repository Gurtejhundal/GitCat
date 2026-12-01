# Platform integration gates — 2026-12-01

The implemented shared `PlatformAdapter<Context>` contract includes provider/version, capture/history/metadata capability flags, context-bound normalization and exact accepted-detail retrieval. Normalized `Submission` carries platform/account/submission/problem identity, accepted verdict, immutable code, language, native difficulty/rating, UTC timestamps, optional judge metrics and provenance. Non-terminal and non-accepted results are typed errors, not accepted records. LeetCode is the only implementation; the other providers have no capture functions, host permissions or connected states. This is preparation, not a claim of working integrations.

## LeetCode

Experimental own-account exact-ID queries and passive submission response observation remain the first vertical slice. The existing contract suite covers owner switches, rejection/pending, immutable identity and optional metrics. In-page cards now use an extension-origin frame with a session grant bound to the source tab, account, item and expiry. A platform CSP that blocks framing or changed private API payload remains a live compatibility gate; the toolbar/inbox remains the fallback. No history scraping or premium statements are fetched.

## Codeforces

Verified primary references: [API introduction and limits](https://codeforces.com/apiHelp), [methods](https://codeforces.com/apiHelp/methods?locale=en), [Submission/Problem/Party objects](https://codeforces.com/apiHelp/objects), checked 2026-12-01. Public APIs expose verdict, author party, contest/problem index, language and native measurements. The documented Submission object does not include source code. This is a metadata contract, not a permitted immutable-code capture implementation.

Planned stable identity: contest/problemset namespace + contest ID + problem index; preserve Gym/problemset distinctions. Use author party membership to verify the user's account; never infer ownership from the visible page alone. Respect the documented maximum of one API request per two seconds. Do not treat pretests/partial/system-testing as final accepted publication. A permitted own-submission source contract and contest-publication policy must be established before capture can be enabled. Never scrape restricted source or extract API secrets/cookies.

Acceptance: exact ID/author/code binding, team ownership, contest versus Gym aliases, nonterminal/pretest/system-test outcomes, native ratings separate from Easy/Medium/Hard, rate limiting, expired access, concurrent tabs and explicit push approval. An own-code manual declaration may be designed separately; it must not claim API-verified code/verdict.

## CodeChef

The [official developer portal](https://developers.codechef.com/) was not accessible in this verification. Current source/immutable-submission/authentication contracts could not be verified. The [official code of conduct](https://www.codechef.com/codeofconduct) is the publication-policy gate; no old third-party integration description is treated as a current API contract.

Planned identity: canonical problem code, preserving contest/practice namespace aliases only after verification. Required evidence: an officially permitted access mechanism, exact submission ID/code/author/verdict payload, current token requirements, native metric units and contest publication restrictions. No CodeChef permission or secret is requested. Tests must cover code-case normalization, aliases, wrong account, pending/partial verdicts, restricted contests and unavailable code. Provider remains unavailable until those independent tests and own-account acceptance pass.

## HackerRank

The current [official API overview](https://support.hackerrank.com/articles/2067417637-api-overview) describes HackerRank for Work enterprise accounts and personal API tokens. It does not establish a public community-practice immutable submission source contract. It cannot be substituted for the required practice-account authorization.

Planned identity: domain/contest namespace + challenge slug, not title matching. Required evidence: permitted own-practice submission ID, full accepted result versus partial score, immutable source and account verification, challenge aliases and native measurements. No assessment answers or employer/test data are retrieved. Acceptance must include namespace collisions, incomplete scores, hidden tests, session changes and publication restrictions. Provider remains unavailable.

No requests were sent to users, support teams or contest systems for these plans. No live provider account acceptance is claimed.
