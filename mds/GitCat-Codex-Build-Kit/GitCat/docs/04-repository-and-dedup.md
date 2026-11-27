# Repository layout and deduplication

Canonical path: `<Topic>/<Platform>/<display-id>-<slug>/<approach>.<ext>`. Topic names from taxonomy; platform folders `LeetCode`, `Codeforces`, `CodeChef`, `HackerRank`. Use ASCII slug safety, no traversal, case-insensitive collisions, Windows reserved names, Unicode normalization; stable aliases for title changes. LC numeric ID minimum 4 digits, never truncate. Non-LC path display IDs escaped reversibly; problem key remains separate. Do not create empty folders. Secondary tags link via index, not copies.

```
Arrays/LeetCode/0001-two-sum/brute-force.cpp
Hashing/LeetCode/0001-two-sum/hash-map.cpp
Two-Pointers/LeetCode/0001-two-sum/sort-two-pointers.cpp
Mathematics/Codeforces/4A-watermelon/parity.cpp
.gitcat/index.json
.gitcat/schema-version.json
README.md
```
Each topic/problem directory gets managed README with links to its approaches and other topic paths for the same problem. Root index is authoritative: problemKey -> solution IDs -> topic, approach, language, path, exact hash, complexity, metrics, observed/pushed timestamps. Distinct approach paths are intentional, not duplicates. Never duplicate code for secondary tags.

## Hash and conflicts
Compute SHA-256 on exact submitted UTF-8 bytes (store raw bytes), also normalized EOL hash for an explicit equivalent-newline suggestion. Do not strip comments, whitespace, identifiers or literals for authoritative equality; optional AST fingerprint is only a suggestion, not auto-delete. Unique dedup key `(problemKey, language, exactHash)` checked against current remote index and local queue. Same hash on another platform: related suggestion only, keep distinct by default; optional explicit reference mode records provenance and target path, no broken links. Same problem+language+approach+different hash: choose update (retain old revision in Git) or keep variant `<approach>--<short-hash>.<ext>`. Extend hash prefix on collision. Different language or approach: separate file. A reclassification of an identical file is a move proposal, not new solution. Never overwrite unmanaged path. Unknown classification uses `Uncategorized` only with explicit approval. Dedupe events by platform/account/submission ID separately from code hash. No artificial commits for identical code or unchanged metadata.

## Migration
Read-only scan selected branch including legacy numeric directories. Match `0136-single-number` vs `136-single-number` by platform, normalized ID and verified slug; distinguish internal ID aliases (e.g. legacy 1603 running-sum vs frontend 1480). Never assume any numeric ID mapping: use catalogue/slug plus user confirmation. Extract code/notes/runtime metadata if available; missing TC/SC unknown. Show planned moves, duplicates, conflicts, ambiguous files and README patches. Default preserve all original distinct content. Require explicit selection and approval; recommend branch `gitcat/migration-<date>` and PR for review. Backup via existing branch/head SHA, no force push or deletion by default. Optional removal of legacy files only after verifying target bytes and approved deletion list. Idempotent rerun, dry-run export, rollback via revert commit. Existing Git history is not rewritten.
