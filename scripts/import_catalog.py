#!/usr/bin/env python3
"""Import permitted local metadata only. Never fetch solutions or infer implemented approaches."""
import argparse
import ast
import csv
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def slug(value):
    if not isinstance(value, str):
        raise ValueError('tag must be text')
    return re.sub(r'[^a-z0-9]+', '-', value.lower()).strip('-')


def tags(value):
    if isinstance(value, str):
        try:
            value = ast.literal_eval(value)
        except (ValueError, SyntaxError):
            value = value.split(',')
    if not isinstance(value, list):
        raise ValueError('topicTags must be a list')
    return sorted({slug(x.get('slug') or x.get('name') or '') if isinstance(x, dict) else slug(x) for x in value} - {''})


def read_rows(path):
    if path.suffix.lower() == '.csv':
        with path.open(encoding='utf-8-sig', newline='') as file:
            reader = csv.DictReader(file)
            if not reader.fieldnames or len(set(reader.fieldnames)) != len(reader.fieldnames):
                raise ValueError('missing or duplicate CSV columns')
            rows = list(reader)
            if any(None in row for row in rows):
                raise ValueError('unexpected CSV columns; quote multi-value tags')
            return rows, None
    data = json.loads(path.read_text(encoding='utf-8-sig'))
    if isinstance(data, list):
        return data, None
    if not isinstance(data, dict):
        raise ValueError('catalogue must be an array or object')
    if 'stat_status_pairs' in data:
        pairs = data['stat_status_pairs']
        if not isinstance(pairs, list):
            raise ValueError('invalid official problem metadata list')
        rows = []
        for pair in pairs:
            if not isinstance(pair, dict) or not isinstance(pair.get('stat'), dict) or not isinstance(pair.get('difficulty'), dict):
                raise ValueError('invalid official metadata entry')
            stat = pair['stat']
            level = pair['difficulty'].get('level')
            if type(level) is not int or level not in (1, 2, 3):
                raise ValueError('invalid official difficulty')
            rows.append(dict(frontendQuestionId=stat.get('frontend_question_id'), questionId=stat.get('question_id'), title=stat.get('question__title'), titleSlug=stat.get('question__title_slug'), difficulty={1: 'Easy', 2: 'Medium', 3: 'Hard'}[level], topicTags=[]))
        return rows, data.get('num_total')
    obj = data.get('data', data)
    if not isinstance(obj, dict):
        raise ValueError('invalid data object')
    obj = obj.get('problemsetQuestionList', obj)
    if not isinstance(obj, dict):
        raise ValueError('invalid question list')
    rows = obj.get('questions', obj.get('problems'))
    if not isinstance(rows, list):
        raise ValueError('missing questions/problems array')
    return rows, obj.get('total')


def build_catalog(path, source, snapshot_date, expected_count=None, previous=None):
    if not source.strip():
        raise ValueError('source provenance is required')
    if date.fromisoformat(snapshot_date).isoformat() != snapshot_date:
        raise ValueError('snapshot date must be YYYY-MM-DD')
    taxonomy = json.loads((ROOT / 'registry/taxonomy.json').read_text())
    seed = json.loads((ROOT / 'registry/leetcode-approaches.json').read_text())
    known = {x['problemKey']: x for x in seed['problems']}
    aliases = {}
    for topic in taxonomy['topics']:
        for tag in topic['tagAliases']:
            aliases.setdefault(tag, set()).add(topic['id'])
    rows, total = read_rows(path)
    if not rows:
        raise ValueError('empty catalogue')
    expected = expected_count if expected_count is not None else total
    if expected is not None and (type(expected) is not int or expected < 1 or len(rows) != expected):
        raise ValueError(f'count mismatch: expected {expected}, got {len(rows)}')
    records, seen, slugs, unknown = [], set(), set(), set()
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError('row must be an object')
        native_id = row.get('frontendQuestionId', row.get('frontend_id', row.get('frontendId', '')))
        if isinstance(native_id, bool) or not isinstance(native_id, (str, int)):
            raise ValueError('invalid frontend ID')
        native_id = str(native_id).strip()
        if not native_id or len(native_id) > 80 or re.search(r'[\x00-\x1f\x7f/:\\]', native_id) or native_id in ('.', '..'):
            raise ValueError('invalid frontend ID')
        if re.fullmatch(r'[0-9]+', native_id):
            if int(native_id) < 1:
                raise ValueError('frontend ID must be positive')
            native_id = str(int(native_id))
        title = row.get('title')
        title_slug = row.get('titleSlug') or row.get('slug')
        difficulty = row.get('difficulty') or None
        if not isinstance(title, str) or not title.strip() or len(title) > 500 or re.search(r'[\x00-\x1f\x7f]', title):
            raise ValueError('invalid title')
        if not isinstance(title_slug, str) or len(title_slug) > 160 or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', title_slug):
            raise ValueError('invalid slug')
        if difficulty not in ('Easy', 'Medium', 'Hard', None):
            raise ValueError('invalid native difficulty')
        key = 'leetcode:' + native_id
        if key in seen or title_slug in slugs:
            raise ValueError('duplicate key or slug: ' + key)
        seen.add(key)
        slugs.add(title_slug)
        source_tags = tags(row.get('topicTags', row.get('sourceTags', [])))
        candidates = set()
        for tag in source_tags:
            if tag not in aliases:
                unknown.add(tag)
            candidates.update(aliases.get(tag, []))
        curated = known.get(key)
        matched = bool(curated and curated['slug'] == title_slug)
        record = dict(problemKey=key, frontendId=native_id, slug=title_slug, title=title, difficulty=difficulty,
                      sourceTags=source_tags, candidateTopicIds=sorted(candidates) or ['uncategorized'],
                      curatedApproaches=curated['approaches'] if matched else [],
                      classificationStatus='metadata-candidates-only', needsSubmissionReview=True)
        internal = row.get('questionId')
        if internal is not None:
            if not re.fullmatch(r'[0-9]+', str(internal)):
                raise ValueError('invalid internal ID')
            record['internalId'] = str(internal)
        records.append(record)
    retained = []
    if previous is not None:
        if previous.get('schemaVersion') != 1:
            raise ValueError('unsupported previous schema')
        for record in previous['problems']:
            if record['problemKey'] not in seen:
                if record['slug'] in slugs:
                    raise ValueError('refresh conflicts with retained slug')
                records.append(record)
                retained.append(record['problemKey'])
    records.sort(key=lambda x: (0, int(x['frontendId'])) if re.fullmatch('[0-9]+', x['frontendId']) else (1, x['frontendId']))
    result = dict(schemaVersion=1, source=source, snapshotDate=snapshot_date,
                  sourceSha256=hashlib.sha256(path.read_bytes()).hexdigest(), recordCount=len(records),
                  expectedCount=expected, unknownTags=sorted(unknown), problems=records)
    if previous is not None:
        result.update(importedCount=len(rows), retainedKeys=sorted(retained), previousSource=previous['source'], previousSourceSha256=previous['sourceSha256'])
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--source', required=True)
    parser.add_argument('--snapshot-date', required=True)
    parser.add_argument('--expected-count', type=int)
    parser.add_argument('--previous', type=Path, help='Retain IDs absent from a newer snapshot')
    args = parser.parse_args()
    try:
        previous = json.loads(args.previous.read_text()) if args.previous else None
        result = build_catalog(args.input, args.source, args.snapshot_date, args.expected_count, previous)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        name = None
        try:
            with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=args.output.parent, delete=False) as file:
                name = file.name
                file.write(json.dumps(result, indent=2, ensure_ascii=False) + '\n')
                file.flush()
                os.fsync(file.fileno())
            os.replace(name, args.output)
        finally:
            if name and os.path.exists(name):
                os.unlink(name)
        print(f"{result['recordCount']} rows, {len(result['unknownTags'])} unknown tags; metadata candidates only")
    except (ValueError, KeyError, OSError) as error:
        parser.exit(1, f'Import failed: {error}\n')


if __name__ == '__main__':
    main()
