import { expect, it } from 'vitest';
import { practiceAnalysis, popupProgress } from '../../src/core/metrics';
import { normalizeDetail } from '../../src/adapters/leetcode';
import type { Item } from '../../src/core/domain';
import detail from '../fixtures/leetcode-detail.json';
function item(id: string, acceptedAt: string, hash = 'same'): Item {
  return { id, submission: { ...normalizeDetail(detail, { submissionId: id, accountKey: 'fixture-user', slug: null, observedAt: acceptedAt }), acceptedAt }, exactHash: hash, eolHash: hash, classification: { topicId: 'hashing', approachId: 'hash-map', confidence: 'medium', secondaryTopics: [], evidence: [], classifierVersion: 'test', complexity: { time: 'O(n)', space: 'O(n)', basis: 'rule-estimate', assumptions: [] } }, candidates: [], state: 'review_pending', duplicateOf: null, preview: null, previewDigest: null, approval: null, attempts: 0, nextAttemptAt: 0, diagnostic: null };
}
it('heatmap uses all 365 local calendar dates, including zero days, without inventing history', () => {
  const data = practiceAnalysis([item('1', '2026-03-08T23:30:00Z'), item('2', '2026-03-09T00:30:00Z')], 'America/New_York', new Date('2026-03-09T12:00:00Z'));
  expect(data.heatmap).toHaveLength(365); expect(data.heatmap.at(-1)).toEqual({ day: '2026-03-09', count: 0 });
  expect(data.heatmap.at(-2)).toEqual({ day: '2026-03-08', count: 2 }); expect(data.heatmap.reduce((n, d) => n + d.count, 0)).toBe(2);
});
it('implementation distributions dedupe observations while topic problems and native difficulty count identities', () => {
  const a = item('1', '2026-03-08T10:00:00Z'), b = item('2', '2026-03-08T11:00:00Z'), c = item('3', '2026-03-08T12:00:00Z', 'other');
  b.state = 'duplicate'; c.classification.topicId = 'arrays';
  const data = practiceAnalysis([a, b, c], 'UTC');
  expect(data.languages).toEqual([{ label: 'cpp', count: 2 }]); expect(data.topics).toEqual([{ label: 'arrays', count: 1 }, { label: 'hashing', count: 1 }]);
  expect(data.difficulty).toEqual([{ label: 'leetcode · Easy', count: 1 }]); expect(data.duplicatesPrevented).toBe(1);
  expect(practiceAnalysis([], 'UTC').languages).toEqual([]);
});

it('popup pace dedupes exact implementations, uses local calendar days and keeps native unknown difficulty', () => {
  const a = item('1', '2026-11-29T20:00:00Z'), b = item('2', '2026-11-29T21:00:00Z'), c = item('3', '2026-11-29T22:00:00Z', 'different');
  b.state = 'duplicate'; c.state = 'synced'; c.submission = { ...c.submission, problemKey: 'leetcode:999', nativeDifficulty: null };
  const data = popupProgress([a, b, c], 'Asia/Kolkata', new Date('2026-11-30T06:00:00Z'));
  expect(data.today).toBe(2); expect(data.synced).toBe(1); expect(data.difficulty).toEqual([{ label: 'Easy', count: 1 }, { label: 'Medium', count: 0 }, { label: 'Hard', count: 0 }, { label: 'Unknown', count: 1 }]);
  expect(popupProgress([a, b, c], 'UTC', new Date('2026-11-30T06:00:00Z')).today).toBe(0);
});
