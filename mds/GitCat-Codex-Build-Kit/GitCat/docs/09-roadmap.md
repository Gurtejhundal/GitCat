# Build phases and gates

0. Initialize project and verified dependency versions, design tokens, sample assets, architecture ADRs; validate registry and source license.
1. Universal taxonomy, importer, curated approach rules, path planner and deterministic fixtures. Gate: all taxonomy IDs resolve; no unknown metadata silently assigned high confidence.
2. LeetCode adapter with exact accepted submission matching; local inbox. Gate: rapid/multitab/SPA tests and manual own-account verification.
3. Review and dedupe, complexity estimates, immutable approval. Gate: no writes before explicit consent and no false certainty.
4. GitHub repo selection, atomic transaction/reconciliation, README. Gate: test private repo, race recovery and marker preservation.
5. Migration dry-run and branch/PR workflow; preserve distinct code. Gate: legacy fixtures and idempotence.
6. Polish popup/dashboard, keyboard, charts and metrics. Gate: no fabricated stats; dark/light and motion tests.
7. Harden security, permissions, release build and source attribution. Gate: documented manual tests and known limitations.
8. Add Codeforces then CodeChef then HackerRank independently (order may change based on access and terms). For each: verify official/public mechanisms and source capture; own account fixtures; same consent and dedupe tests; feature flag until complete.

No time estimates or completion guarantees; ship a reliable vertical slice first. Feature flags: `leetcode.capture`, `codeforces.capture`, `codechef.capture`, `hackerrank.capture`, `migration.write`, `ai.classifier` (off). Other platforms must not look connected until verified.
