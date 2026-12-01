# Classification coverage — v0.4.0 evaluation

## Data and provenance

The distributed catalogue contains **104 authored seed problems**, with **168 candidate approaches**. It is not a complete official catalogue. The version, input provenance, content hashes, update date and grammar hashes are recorded in [registry/manifest.json](registry/manifest.json). Candidate complexity is never treated as proof of the submitted implementation.

A normal request to `https://leetcode.com/api/problems/all/` returned HTTP 403 on 2026-12-01. No access-control bypass was attempted. A complete permitted export is still required to complete phase 2's metadata gate. The ignored historical 3,511-row third-party snapshot is not distributed or silently promoted to official data.

The importer supports authorized CSV, JSON arrays, GraphQL metadata exports and the official-style `stat_status_pairs` format. It validates declared counts, unique frontend identities/slugs, native difficulty, tags, dates and input SHA-256. No validator requires 104 records. Refresh can retain missing prior IDs. An official-style export without tags yields empty tags; tags are not invented. Import never retrieves statements, paid content, editorials or code. Review redistribution rights and regenerate the manifest after importing.

## Evidence layers

1. Canonical platform/frontend identity and source metadata are independent of technique.
2. Registry candidates describe possible approaches, not the selected implementation.
3. Local AST evidence records loop nesting, calls and observed recursion without deriving complexity from feature counts alone.
4. Bounded semantic rules check supported statement sequences, accumulator/return data flow, iteration bounds and absence of unmodelled work.
5. Remaining complete-program signatures preserve operators, literals, helper names/bodies and consistent variable references.
6. Matches carry medium confidence, rule-estimate complexity and explicit assumptions. Parser failure, ambiguity, unsupported work and unknown algorithms remain Uncategorized/manual-review with unknown complexity.
7. User corrections/custom approaches remain authoritative and require a new material preview. The classifier does not prove judge correctness and never executes code.

## Language and technique coverage

| Language | Parser | Tested automatic technique scope |
|---|---|---|
| C++ | Bundled Tree-sitter | Earlier Two Sum enumeration/complement/sorted-index rules, XOR and binary search; 17 complete-program shapes; semantic range/index hash-set duplicate detection, three-reversal rotation and swap-frontier Move Zeroes |
| Java | Independent bundled grammar | Tested Kadane shape and bounded XOR variations |
| Python | Independent bundled grammar | Tested bounded XOR fold variations |
| JavaScript | Independent bundled grammar | Tested XOR with value iteration/index loops and block functions/arrows; for-in keys rejected |
| TypeScript | Independent bundled grammar | Tested typed bounded XOR variations |
| Other languages | No enabled automatic parser | Manual classification only; capture/paths accept only supported validated language identifiers |

Parser availability is not broad algorithm coverage. Graph traversal, unmodelled DP, Python binary search, brute-force maximum-subarray and unsupported variations deliberately remain unknown. Loop/recursion features do not claim whole-program control-flow or asymptotic analysis. Expand rules only with independent positive, deceptive and extra-work negatives.

## Reproducible benchmark

Run `GITCAT_BENCHMARK_UPDATE=1 npx vitest run tests/unit/classifier-benchmark.test.ts` after a deliberate classifier change. [docs/classifier-benchmark.json](docs/classifier-benchmark.json) records classifier version and every expected/actual result. The authored corpus currently has **75 cases: 35 known positives, 40 conservative/manual cases, 75 expected outcomes matched and zero false-positive classifications in this corpus**. This is neither global accuracy nor a representative acceptance-rate estimate.

Cases cover Two Sum, Move Zeroes, Rotate Array, Contains Duplicate, Maximum Subarray, Single Number, binary search, tree traversal, graph/DP fallbacks, renamed variables, indexed/range loops, equivalent XOR expressions, comments, extra work, wrong bounds and inverted results. Separate tests verify similarity warning semantics and manifest hashes.

Exact SHA-256 remains the only authoritative duplicate decision. EOL, token and conservative structural similarity are warnings only; Python indentation changes can share tokens without equivalent control flow. At most 20 related remote implementations are compared during an ordinary preview. No similarity rule deletes or merges code.

## Remaining release gates

Complete legitimate metadata acquisition and redistribution review; broader independently tested language/algorithm coverage; reproducible resolved upstream grammar revisions; own-account live LeetCode payload/capture acceptance. The bundled MIT grammar notices were reviewed, but the pinned binary wrapper does not identify every resolved grammar source revision.
