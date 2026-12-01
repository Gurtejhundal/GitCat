import { invariant, type RemoteIndex, type SyncEvent } from './domain';
const shift = (day: string, n: number) => new Date(Date.parse(day + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10);
export function syncEvents(index: RemoteIndex): SyncEvent[] {
  return index.activity ?? [...new Map(index.solutions.map(s => [s.operationId, { operationId: s.operationId, at: new Date(s.pushedAt).toISOString(), kind: 'solution' as const }])).values()];
}
export function appendSyncEvent(index: RemoteIndex, event: SyncEvent): SyncEvent[] {
  const events = syncEvents(index);
  invariant(events.length < 50_000 && !events.some(e => e.operationId === event.operationId), 'Activity history limit or repeated operation; export and reconcile');
  return [...events, event];
}
export function syncActivity(events: SyncEvent[], asOf: string) {
  const today = asOf.slice(0, 10), counts = new Map<string, number>();
  for (const event of new Map(events.map(e => [e.operationId, e])).values()) {
    const day = event.at.slice(0, 10); if (day <= today) counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  let current = 0, cursor = counts.has(today) ? today : shift(today, -1), longest = 0, run = 0, previous = '';
  while (counts.has(cursor)) { current++; cursor = shift(cursor, -1); }
  for (const day of [...counts.keys()].sort()) { run = previous && shift(previous, 1) === day ? run + 1 : 1; longest = Math.max(longest, run); previous = day; }
  return { current, longest, asOf: today, days: Array.from({ length: 365 }, (_, i) => { const day = shift(today, i - 364); return { day, count: counts.get(day) ?? 0 }; }) };
}
export function activitySvg(events: SyncEvent[], asOf: string): string {
  const data = syncActivity(events, asOf), offset = new Date(data.days[0]!.day + 'T12:00:00Z').getUTCDay();
  const points: string[] = [];
  const cells = data.days.map((d, i) => {
    const x = 18 + Math.floor((i + offset) / 7) * 12, y = 54 + (i + offset) % 7 * 12;
    if (d.count) points.push(`${x + 4.5},${y + 4.5}`);
    return `<rect x="${x}" y="${y}" width="9" height="9" rx="2" fill="${!d.count ? '#262626' : d.count === 1 ? '#A3A3A3' : '#C4F82A'}"><title>${d.day}: ${d.count} GitCat sync operations</title></rect>`;
  }).join('');
  // Only real active dates form the path. Reduced motion keeps the complete static grid.
  const path = points.length > 1 ? `M${points.join(' L')}` : '';
  const snake = path ? `<g class="snake"><path d="${path}" fill="none" stroke="#F2F2F0" stroke-width="3" stroke-linecap="round" pathLength="1000" stroke-dasharray="35 1000"><animate attributeName="stroke-dashoffset" from="35" to="-965" dur="16s" repeatCount="indefinite"/></path><circle r="4" fill="#C4F82A" stroke="#F2F2F0"><animateMotion path="${path}" dur="16s" repeatCount="indefinite"/></circle></g>` : points.length ? `<circle cx="${points[0]!.split(',')[0]}" cy="${points[0]!.split(',')[1]}" r="4" fill="#C4F82A" stroke="#F2F2F0"/><circle class="snake" cx="${points[0]!.split(',')[0]}" cy="${points[0]!.split(',')[1]}" r="4" fill="none" stroke="#C4F82A"><animate attributeName="r" values="4;7;4" dur="3s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0;.9" dur="3s" repeatCount="indefinite"/></circle>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 170" role="img" aria-labelledby="title desc"><title id="title">GitCat sync activity and snake</title><desc id="desc">365 UTC days ending ${data.asOf}. ${data.current} day streak at last sync; longest ${data.longest}. Only recorded sync operations are counted. Legacy solve dates are unknown.</desc><style>@media(prefers-reduced-motion:reduce){.snake{display:none}}</style><rect width="680" height="170" rx="12" fill="#0C0C0C"/><g fill="#F2F2F0" font-family="monospace"><text x="18" y="27" font-size="15">GITCAT / YOUR PROGRESS HAS VERSIONS</text><text x="18" y="44" font-size="10">${data.current} day streak at last sync / ${data.longest} longest / UTC ${data.asOf}</text></g>${cells}${snake}<text x="18" y="155" font-family="monospace" font-size="9" fill="#A3A3A3">Recorded GitCat sync activity / refreshes on approved sync / original legacy solve dates unknown</text></svg>\n`;
}
