import type { Item, Solution } from './domain';
import { implementationKey } from './dedupe';
export function dayKey(utc: string, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(utc));
  const get = (type: string) => parts.find(p => p.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function practiceAnalysis(items: Item[], timezone: string, now = new Date()) {
  const unique = [...new Map(items.map(i => [implementationKey({ ...i.submission, exactHash: i.exactHash }), i])).values()];
  const days = new Map<string, number>();
  for (const i of items) { const day = dayKey(i.submission.acceptedAt, timezone); days.set(day, (days.get(day) ?? 0) + 1); }
  const today = dayKey(now.toISOString(), timezone);
  const heatmap = Array.from({ length: 365 }, (_, n) => {
    const day = new Date(Date.parse(today + 'T12:00:00Z') - (364 - n) * 86_400_000).toISOString().slice(0, 10);
    return { day, count: days.get(day) ?? 0 };
  });
  const count = (values: string[]) => [...new Set(values)].sort().map(label => ({ label, count: values.filter(v => v === label).length }));
  const problems = [...new Map(items.map(i => [i.submission.problemKey, i])).values()];
  return {
    heatmap, languages: count(unique.map(i => i.submission.language)),
    difficulty: count(problems.map(i => `${i.submission.platform} · ${i.submission.nativeDifficulty ?? (i.submission.nativeRating === null ? 'unavailable' : `rating ${i.submission.nativeRating}`)}`)),
    topics: count([...new Set(unique.map(i => `${i.classification.topicId}\0${i.submission.problemKey}`))].map(k => k.split('\0')[0]!)),
    complexity: count(unique.map(i => i.classification.complexity.basis)),
    states: count(items.map(i => i.state)), duplicatesPrevented: items.filter(i => i.duplicatePrevented || i.state === 'duplicate').length,
    platforms: count([...new Set(problems.map(i => `${i.submission.platform}\0${i.submission.problemKey}`))].map(k => k.split('\0')[0]!)),
    approachDiversity: new Set(unique.filter(i => i.classification.approachId !== 'manual-review').map(i => i.classification.approachId)).size,
    periods: { today: heatmap.at(-1)?.count ?? 0, week: heatmap.slice(-7).reduce((sum, day) => sum + day.count, 0), month: heatmap.slice(-30).reduce((sum, day) => sum + day.count, 0) },
  };
}
export function metrics(items: Item[], synced: Solution[], timezone: string, now = new Date()): { tracked: number; synced: number; implementations: number; currentStreak: number; longestStreak: number; activity: { day: string; count: number }[]; acceptanceRate: null; verifiedAccepted: number; manuallyDeclared: number; deferred: number; failedPushes: number; duplicatesPrevented: number } {
  const acceptedDays = items.map(i => dayKey(i.submission.acceptedAt, timezone));
  const days = new Set(acceptedDays);
  const today = dayKey(now.toISOString(), timezone);
  const shift = shiftDay;
  const { currentStreak, longestStreak } = streaksForDays([...days], today);
  return {
    tracked: new Set(items.map(i => i.submission.problemKey)).size, synced: new Set(synced.map(s => s.problemKey)).size,
    implementations: new Set(items.map(i => JSON.stringify([i.submission.problemKey, i.submission.language, i.exactHash]))).size,
    currentStreak, longestStreak, acceptanceRate: null,
    verifiedAccepted: items.filter(i => i.submission.provenance === 'submission-detail').length, manuallyDeclared: items.filter(i => i.submission.provenance === 'manual-declaration').length, deferred: items.filter(i => i.state === 'deferred').length, failedPushes: items.filter(i => i.state === 'failed').length, duplicatesPrevented: items.filter(i => i.duplicatePrevented || i.state === 'duplicate').length,
    activity: Array.from({ length: 7 }, (_, i) => {
      const day = shift(today, i - 6);
      return { day, count: acceptedDays.filter(accepted => accepted === day).length };
    }),
  };
}

export function popupProgress(items: Item[], timezone: string, now = new Date()) {
  const today = dayKey(now.toISOString(), timezone);
  const key = (i: Item) => implementationKey({ ...i.submission, exactHash: i.exactHash });
  const problems = [...new Map(items.map(i => [i.submission.problemKey, i])).values()];
  return {
    today: new Set(items.filter(i => dayKey(i.submission.acceptedAt, timezone) === today && i.state !== 'duplicate').map(key)).size,
    synced: new Set(items.filter(i => i.state === 'synced').map(key)).size,
    difficulty: ['Easy', 'Medium', 'Hard', 'Unknown'].map(label => ({ label, count: problems.filter(i => (['Easy', 'Medium', 'Hard'].includes(i.submission.nativeDifficulty ?? '') ? i.submission.nativeDifficulty : 'Unknown') === label).length })),
  };
}

const shiftDay = (day: string, offset: number): string => new Date(Date.parse(day + 'T12:00:00Z') + offset * 86_400_000).toISOString().slice(0, 10);
export function streaksForDays(acceptedDays: string[], today: string) {
  const days = new Set(acceptedDays), shift = shiftDay;
  let currentStreak = 0, cursor = days.has(today) ? today : shift(today, -1);
  while (days.has(cursor)) { currentStreak++; cursor = shift(cursor, -1); }
  let longestStreak = 0, run = 0, previous = '';
  for (const day of [...days].sort()) { run = previous && shift(previous, 1) === day ? run + 1 : 1; longestStreak = Math.max(longestStreak, run); previous = day; }
  return { currentStreak, longestStreak };
}
