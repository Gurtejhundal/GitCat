# Codex instructions

Build GitCat in incremental, tested milestones. Read all docs and registry files before writing code. Preserve accepted product decisions; flag conflicts, do not silently change specs. Implement LeetCode vertical slice first and keep other platform adapters disabled until their acceptance tests pass. Use TypeScript strict mode, Manifest V3, React, WXT or equivalent audited build tooling, Vitest and Playwright. Pin verified dependencies and produce a lockfile. No backend required for MVP. Do not add remote execution or automatic pushing. Do not embed secrets or copy third-party code without license review. Never fetch paid-only content or bypass platform restrictions.

## Definition of done
- Exact accepted submission ID and matching immutable code captured; no latest-submission guessing.
- Confirm screen displays topic, approach, code, destination, TC/SC status, runtime/memory if supplied, and all GitHub changes. Skip never writes to GitHub.
- Same exact solution cannot be committed twice; distinct approaches and languages survive.
- Atomic logical commits with safe conflict recovery, generated README managed blocks, user edits preserved.
- Tests cover MV3 suspension, multiple tabs, duplicate events, rejection, migration and race conditions.
- UI obeys design tokens, keyboard navigation, dark/light themes and reduced motion. No fake stats or unverified complexity.
- Document setup, release builds, permissions, manual test evidence, unsupported features and all decisions. Do not claim completion based on stubs.

Build order: classification/data → adapter capture → review gate → GitHub transaction → README → migration → dashboard → security and release → other platform adapters.
