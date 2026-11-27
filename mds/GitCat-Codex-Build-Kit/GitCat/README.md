# GitCat — Codex build package

**Solve. Sync. Commit.** A local-first Chrome extension for organizing accepted competitive-programming solutions on GitHub. GitCat replaces the working names CPush and PushLeet everywhere.

Start with `AGENTS.md`, then `docs/01-product.md`, `registry/CLASSIFICATION.md`, `docs/02-architecture.md` and the remaining numbered specifications. `registry/leetcode-approaches.json` is an authored seed, not a complete catalogue. Use `scripts/import_catalog.py` to build a metadata catalogue from a permitted source before shipping. `registry/taxonomy.json` is the universal topic vocabulary. No extension has been implemented in this package; the runnable Python importer is a development utility.

LeetCode is the first fully supported integration. CodeChef, Codeforces and HackerRank have adapter contracts and planned UI states, not claimed working integrations. All changes require explicit user approval. No automatic push.

Assets include the supplied standalone GitCat PNG, the supplied brand board, a cropped original wordmark and a proposed typography specification. The original image is a raster reference (including glow); the production vector must be reconstructed and simplified, not advertised as already vectorized.
