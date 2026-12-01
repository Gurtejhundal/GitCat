import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('import_catalog', Path(__file__).parents[1] / 'scripts/import_catalog.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class CatalogTests(unittest.TestCase):
    def build(self, rows, **kwargs):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'data.json'
            path.write_text(json.dumps(rows))
            return module.build_catalog(path, 'test fixture', '2026-11-27', **kwargs)

    def row(self, **changes):
        return dict(frontendQuestionId='0001', title='Two Sum', titleSlug='two-sum', difficulty='Easy', topicTags=['Array', 'Hash Table'], **changes)

    def test_fixture_exact_output(self):
        root = Path(__file__).parent / 'fixtures'
        result = module.build_catalog(root / 'catalog-fixture.csv', 'synthetic fixture, not real catalogue', '2026-11-27', 3)
        self.assertEqual(result, json.loads((root / 'catalog-fixture-output.json').read_text()))

    def test_normalize_and_join_only_matching_slug(self):
        row = self.row()
        result = self.build([row])['problems'][0]
        self.assertEqual(result['problemKey'], 'leetcode:1')
        self.assertEqual(result['candidateTopicIds'], ['arrays', 'hashing'])
        row['titleSlug'] = 'new-slug'
        self.assertEqual(self.build([row])['problems'][0]['curatedApproaches'], [])

    def test_trust_boundaries(self):
        for field, value in [('frontendQuestionId', '../1'), ('frontendQuestionId', True), ('frontendQuestionId', '0'), ('titleSlug', '../foo'), ('difficulty', 'Extreme'), ('topicTags', [7]), ('title', '')]:
            row = self.row(); row[field] = value
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                self.build([row])
        with self.assertRaises(ValueError): self.build([self.row(), self.row()])
        with self.assertRaises(ValueError): self.build([self.row()], expected_count=2)
        with self.assertRaises(ValueError): self.build([])

    def test_json_graphql_and_nonnumeric(self):
        row = self.row(); row['frontendQuestionId'] = 'LCR 001'
        result = self.build({'data': {'problemsetQuestionList': {'total': 1, 'questions': [row]}}})
        self.assertEqual(result['problems'][0]['problemKey'], 'leetcode:LCR 001')
        self.assertEqual(result['problems'][0]['curatedApproaches'], [])

    def test_official_metadata_export_uses_declared_count_and_never_invents_tags(self):
        payload = dict(num_total=1, stat_status_pairs=[dict(stat=dict(frontend_question_id=1, question_id=1, question__title='Two Sum', question__title_slug='two-sum'), difficulty=dict(level=1), paid_only=False)])
        result = self.build(payload)
        self.assertEqual(result['recordCount'], 1)
        self.assertEqual(result['problems'][0]['sourceTags'], [])
        self.assertEqual(result['problems'][0]['internalId'], '1')
        payload['num_total'] = 2
        with self.assertRaises(ValueError): self.build(payload)
        payload['num_total'] = 1
        payload['stat_status_pairs'][0]['difficulty']['level'] = True
        with self.assertRaises(ValueError): self.build(payload)

    def test_refresh_retains_missing_ids(self):
        previous = self.build([self.row()])
        row = self.row(); row.update(frontendQuestionId='2', titleSlug='add-two-numbers')
        result = self.build([row], previous=previous)
        self.assertEqual(result['recordCount'], 2)
        self.assertEqual(result['retainedKeys'], ['leetcode:1'])


if __name__ == '__main__': unittest.main()
