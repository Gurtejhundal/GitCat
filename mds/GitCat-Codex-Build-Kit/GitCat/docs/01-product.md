# Product requirements

GitCat turns accepted submissions into an organized DSA portfolio, not an indiscriminate commit generator. Target user: competitive programmer practicing across sites. User can submit freely; GitCat listens only when enabled and authorized, never interferes with judge submission.

## Functional scope
1. Connect GitHub; choose owner/repository/branch; display public/private visibility and validate write access without a write.
2. Enable platform individually; detect accepted submission with exact identity; save locally; display compact in-page review prompt and extension inbox badge. Never capture other users' code.
3. Suggest approach, primary topic, secondary topics, complexity with provenance. User may edit, skip, keep draft or approve exact push preview.
4. GitHub organizes by actual technique, then platform, problem, approach and language. One unique problem identity across topic folders; multiple distinct implementations preserved.
5. Prevent duplicates, manage variants, scan existing repo with read-only migration plan. Never delete or move silently.
6. Root README lists actual synced counts per platform, difficulty/rating as native categories, topics, solution links, activity and complexity. Preserve custom text.
7. Dashboard shows tracked accepted vs synced metrics separately; no invented historical data. Manual import is a separate consent flow.

Non-goals: judge automation, contest cheating, automatic solution generation, private editorial copying, analytics that claim mastery, global account scraping, automated cross-posting. No code execution inside extension. If a contest is live and publishing is restricted, hold sync until permitted; if unknown ask user to verify rules. All providers independently enabled; unsupported states explicit.

## User stories
- As a learner, I solve Two Sum by nested loops today and hashing tomorrow; both are discoverable with correct complexity and count as one problem.
- I submit accepted code but don't want it public; skip creates no GitHub changes.
- I practice Codeforces and CodeChef too; same repo but distinct stable platform identities.
- I inherit a LeetHub/LeetSync repo; GitCat previews 0136 vs 136 reconciliation and retains distinct code.
