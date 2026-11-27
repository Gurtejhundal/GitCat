# Populate the full catalogue

The inspected metadata dataset reports 3,511 rows, but raw download failed in the authoring environment. No complete snapshot is included. Acquire a permitted metadata-only CSV from https://huggingface.co/datasets/kaysss/leetcode-problem-set (check licence and provenance), or an authorized JSON metadata export. Do not copy problem statements or editorial code. Run:

```sh
python3 scripts/import_catalog.py /path/to/problem_set.csv registry/leetcode-catalog.json --source 'dataset URL and revision' --snapshot-date YYYY-MM-DD --expected-count ACTUAL_SOURCE_COUNT
```

The importer maps all rows to candidate topics, joins curated approaches only when ID and slug agree, reports unknown tags, fails on duplicate IDs/count mismatches, and preserves the source SHA-256. Set actual count from source metadata, not the observed historical 3511 by default. A catalogue row alone never determines a push folder; final code classification is required. Unknown/new problem falls back to manual review with source tags. Codex must add fixtures and expand curated approaches incrementally, not invent complexity or claim exhaustive algorithms. Refresh from an authorized snapshot when needed.
