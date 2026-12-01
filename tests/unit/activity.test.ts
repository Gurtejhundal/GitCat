import { expect, it } from 'vitest';
import { activitySvg, appendSyncEvent, syncActivity, syncEvents } from '../../src/core/activity';
import { rootReadme } from '../../src/core/readme';
import { parseIndex } from '../../src/services/github';
import type { SyncEvent } from '../../src/core/domain';
const event = (operationId: string, day: string): SyncEvent => ({ operationId, at: `${day}T12:00:00.000Z`, kind: 'solution' });
it('keeps real UTC sync days, dedupes repeated operations and exposes stale streak timing', () => {
  const events = [event('a', '2026-11-27'), event('b', '2026-11-28'), event('c', '2026-11-30'), event('c', '2026-11-30')];
  const data = syncActivity(events, '2026-11-30T12:00:00Z');
  expect(data.current).toBe(1); expect(data.longest).toBe(2); expect(data.days).toHaveLength(365); expect(data.days.at(-1)?.count).toBe(1);
  expect(syncActivity(events, '2026-12-02T12:00:00Z').current).toBe(0);
  expect(syncActivity([], '2026-11-30T12:00:00Z').longest).toBe(0);
});
it('renders a deterministic safe activity grid, actual-data snake and reduced-motion fallback', () => {
  const events = [event('a', '2026-11-27'), event('b', '2026-11-30')], date = '2026-11-30T12:00:00Z';
  const svg = activitySvg(events, date);
  expect(svg.match(/<rect x=/g)).toHaveLength(365); expect(svg).toContain('animateMotion'); expect(svg).toContain('prefers-reduced-motion');
  expect(svg).not.toMatch(/<script|(?:href|src)="https?:|<foreignObject|onload=/); expect(svg).toBe(activitySvg(events, date));
  expect(activitySvg([], date)).not.toContain('animateMotion');
  expect(rootReadme([], events, date)).toContain('Streak at last sync (2026-11-30 UTC)');
  expect(rootReadme([], events, date)).toContain('![GitCat recorded sync activity and animated snake](.gitcat/activity.svg)');
});
it('preserves previous sync events without fabricating a legacy solve date; rejects malformed schema 2 history', () => {
  expect(syncEvents({ schemaVersion: 1, solutions: [] })).toEqual([]);
  const activity = appendSyncEvent({ schemaVersion: 2, solutions: [], activity: [event('a', '2026-11-27')] }, { ...event('b', '2026-11-30'), kind: 'migration' });
  expect(activity).toHaveLength(2);
  expect(() => appendSyncEvent({ schemaVersion: 2, solutions: [], activity }, event('b', '2026-11-30'))).toThrow('repeated operation');
  expect(parseIndex(JSON.stringify({ schemaVersion: 2, solutions: [], activity })).activity).toEqual(activity);
  expect(() => parseIndex(JSON.stringify({ schemaVersion: 2, solutions: [], activity: [event('a', 'invalid')] }))).toThrow('Invalid sync');
  expect(() => parseIndex(JSON.stringify({ schemaVersion: 2, solutions: [], activity: [event('a', '2026-11-30'), event('a', '2026-11-30')] }))).toThrow('Invalid sync');
});

it('animates the first real sync date without fabricating a snake route or additional active days', () => {
  const svg = activitySvg([event('a', '2026-11-30')], '2026-11-30T12:00:00Z');
  expect(svg).toContain('attributeName="r"'); expect(svg).not.toContain('animateMotion');
  expect(svg.match(/: 1 GitCat sync operations/g)).toHaveLength(1);
  expect(svg).toContain('.snake{display:none}');
});
