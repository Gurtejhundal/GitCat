import type { Item, Solution } from './domain';
export function dayKey(utc: string, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(utc));
  const get = (type: string) => parts.find(p => p.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function metrics(items: Item[], synced: Solution[], timezone: string, now = new Date()): { tracked: number; synced: number; implementations: number; currentStreak: number; longestStreak: number; activity: { day: string; count: number }[]; acceptanceRate: null } {
  const days = new Set(items.map(i => dayKey(i.submission.acceptedAt, timezone)));
  const today = dayKey(now.toISOString(), timezone);
  const shift = (day: string, offset: number): string => new Date(Date.parse(day + 'T12:00:00Z') + offset * 86_400_000).toISOString().slice(0, 10);
  let currentStreak = 0, cursor = days.has(today) ? today : shift(today, -1);
  while (days.has(cursor)) { currentStreak++; cursor = shift(cursor, -1); }
  let longestStreak = 0, run = 0, previous = '';
  for (const day of [...days].sort()) { run = previous && shift(previous, 1) === day ? run + 1 : 1; longestStreak = Math.max(longestStreak, run); previous = day; }
  return {
    tracked: new Set(items.map(i => i.submission.problemKey)).size, synced: new Set(synced.map(s => s.problemKey)).size,
    implementations: new Set(items.map(i => JSON.stringify([i.submission.problemKey, i.submission.language, i.exactHash]))).size,
    currentStreak, longestStreak, acceptanceRate: null,
    activity: Array.from({ length: 7 }, (_, i) => {
      const day = shift(today, i - 6);
      return { day, count: items.filter(item => dayKey(item.submission.acceptedAt, timezone) === day).length };
    }),
  };
}
