import { expect, it } from 'vitest';
import { statsCard, statsCardSvg } from '../../src/core/share-card';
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

it('share card snapshots only aggregate local metrics and escapes editable identity', () => {
  const a = item('1', '2026-12-01T10:00:00Z'), b = item('2', '2026-12-01T11:00:00Z'); b.state = 'duplicate';
  const card = statsCard([a, b], 'Coder <&>', 'UTC', new Date('2026-12-01T12:00:00Z'));
  expect(card).toMatchObject({ problems: 1, implementations: 1, today: 1, streak: 1, bestStreak: 1, activeDays: 1, languages: 1 });
  const svg = statsCardSvg(card, { display: 'AA==', mono: 'AA==', license: 'SIL OPEN FONT LICENSE test notice' });
  expect(svg).toContain('Coder &lt;&amp;&gt;'); expect(svg).toContain('manual declarations included'); expect(svg).not.toContain(a.submission.code); expect(svg).not.toContain(a.exactHash);
  expect(svg).not.toMatch(/<script|foreignObject|(?:href|src)="https?:/);
  expect(() => statsCardSvg({ ...card, name: '' }, { display: 'AA==', mono: 'AA==', license: 'SIL OPEN FONT LICENSE test notice' })).toThrow('display name');
  expect(() => statsCardSvg(card, { display: 'url(javascript:bad)', mono: 'AA==', license: 'SIL OPEN FONT LICENSE test notice' })).toThrow('bundled font');
  expect(() => statsCardSvg({ ...card, streak: -1 }, { display: 'AA==', mono: 'AA==', license: 'SIL OPEN FONT LICENSE test notice' })).toThrow('statistics');
});


it('streak commitments start today, count calendar days once, reset after missed days and renew after 30', async () => {
  const { chooseGoal, recordGoalDays, goalProgress, goalOptions } = await import('../../src/core/streak-goal');
  const start = new Date('2026-12-01T12:00:00Z'), first = item('1', start.toISOString());
  expect(goalOptions()).toEqual([7, 15, 30]);
  expect(() => chooseGoal(7, undefined, [], 'UTC', start)).toThrow('first accepted');
  expect(() => chooseGoal(8, undefined, [first], 'UTC', start)).toThrow('available');
  let goal = chooseGoal(30, undefined, [first, item('999', '2026-11-30T12:00:00Z')], 'UTC', start);
  expect(goal.days).toEqual(['2026-12-01']); expect(goalOptions(goal)).toEqual([]);
  expect(goalProgress(goal, new Date('2026-12-02T12:00:00Z'))).toEqual({ days: 1, completed: false });
  expect(goalProgress(goal, new Date('2026-12-03T12:00:00Z'))).toEqual({ days: 0, completed: false });
  const observations = Array.from({ length: 30 }, (_, n) => item(String(n + 1), new Date(start.getTime() + n * 86400000).toISOString()));
  goal = recordGoalDays(goal, [...observations, first], new Date('2026-12-30T12:00:00Z'));
  expect(goal.days).toHaveLength(30); expect(goalProgress(goal, new Date('2027-01-04T12:00:00Z'))).toEqual({ days: 30, completed: true });
  expect(goalOptions(goal)).toEqual([45, 60, 90]);
  // Completed goals survive code-retention pruning; fresh challenges do not reuse the previous month's days.
  expect(recordGoalDays(goal, [])).toBe(goal);
  expect(chooseGoal(45, goal, observations, 'UTC', new Date('2026-12-30T12:00:00Z')).days).toEqual(['2026-12-30']);
});
it('commitment calendars lock the chosen timezone and exclude future and pre-challenge records', async () => {
  const { chooseGoal, recordGoalDays, goalProgress } = await import('../../src/core/streak-goal');
  const now = new Date('2026-12-01T20:00:00Z');
  const first = item('1', '2026-12-01T19:00:00Z');
  const goal = chooseGoal(7, undefined, [first], 'Asia/Kolkata', now);
  expect(goal.startedOn).toBe('2026-12-02'); expect(goalProgress(goal, now).days).toBe(1);
  const updated = recordGoalDays(goal, [first, item('2', '2026-12-01T20:00:00Z'), item('3', '2026-12-05T12:00:00Z')], now);
  expect(updated).toBe(goal); expect(goalProgress(JSON.parse(JSON.stringify(goal)), now)).toEqual({ days: 1, completed: false });
});

it('account goals ignore inherited object names', async () => {
  const { currentGoal } = await import('../../src/core/streak-goal');
  const { defaultConfig } = await import('../../src/core/domain');
  expect(currentGoal({ ...defaultConfig, accountKey: 'constructor' })).toBeUndefined();
});

it('separates verified/manual observations and preserves distinct duplicate actions after reopening', () => {
  const a = item('1', '2026-12-01T10:00:00Z'), b = item('2', '2026-12-01T11:00:00Z'); b.submission.provenance = 'manual-declaration'; b.duplicatePrevented = true;
  const data = practiceAnalysis([a, b], 'UTC', new Date('2026-12-01T12:00:00Z'));
  expect(data.periods).toEqual({ today: 2, week: 2, month: 2 }); expect(data.platforms).toEqual([{ label: 'leetcode', count: 1 }]); expect(data.duplicatesPrevented).toBe(1);
});
it('formats actual zero and unknown judge metrics without fabricating precision', async () => {
  const { memory, runtime } = await import('../../src/core/format');
  expect(memory(null)).toBe('unavailable'); expect(memory(0)).toBe('0 B'); expect(memory(1024)).toBe('1.0 KiB'); expect(memory(1048576)).toBe('1.0 MiB'); expect(runtime(0)).toBe('0 ms'); expect(runtime(null)).toBe('unavailable'); expect(runtime(1250)).toBe('1.25 s');
});
it('general metrics count immutable observations separately from manual claims and keep acceptance rate unavailable', async () => {
  const { metrics } = await import('../../src/core/metrics');
  const a = item('1', '2026-12-01T10:00:00Z'), b = item('2', '2026-12-01T11:00:00Z'); b.submission.provenance = 'manual-declaration'; b.state = 'deferred';
  expect(metrics([a, b], [], 'UTC', new Date('2026-12-01T12:00:00Z'))).toMatchObject({ verifiedAccepted: 1, manuallyDeclared: 1, deferred: 1, acceptanceRate: null });
});
