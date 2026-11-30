import { invariant, type Solution, type SyncEvent } from './domain';
import { syncActivity } from './activity';
import { platforms } from './paths';
const START = '<!-- gitcat:start -->', END = '<!-- gitcat:end -->';
export function markdown(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\\`*_{}[\]()#!|]/g, '\\$&').replace(/[\r\n]/g, ' ');
}
export function managedBlock(original: string | null, content: string, allowAppend: boolean): string {
  const text = original ?? '';
  const starts = text.split(START).length - 1, ends = text.split(END).length - 1;
  invariant(starts === ends && starts <= 1, 'Malformed or duplicate GitCat README markers; repair manually');
  const block = `${START}\n${content.trim()}\n${END}`;
  if (!starts) { invariant(original === null || allowAppend, 'Approve appending a GitCat managed block to existing README'); return text + (text && !text.endsWith('\n') ? '\n' : '') + (text ? '\n' : '') + block + '\n'; }
  const start = text.indexOf(START), end = text.indexOf(END);
  invariant(end > start, 'Reversed README markers');
  return text.slice(0, start) + block + text.slice(end + END.length);
}
export function relativeLink(fromDirectory: string, target: string): string {
  const from = fromDirectory.split('/').filter(Boolean), to = target.split('/');
  while (from[0] && from[0] === to[0]) { from.shift(); to.shift(); }
  return [...from.map(() => '..'), ...to].map(encodeURIComponent).join('/');
}
const complexity = (s: Solution): string => `${markdown(s.complexity.time ?? 'unknown')} / ${markdown(s.complexity.space ?? 'unknown')} (${s.complexity.basis})`;
export function rootReadme(solutions: Solution[], activity: SyncEvent[], asOf: string): string {
  const sorted = [...solutions].sort((a, b) => a.problemKey.localeCompare(b.problemKey, 'en') || a.path.localeCompare(b.path, 'en'));
  const lines = ['## GitCat portfolio', '', 'Counts include verified synced files only. Legacy imports do not verify an accepted verdict or original solve date. Topic problem counts can overlap.', '', '| Platform | Unique problems | Active solutions |', '|---|---:|---:|'];
  for (const [id, name] of Object.entries(platforms)) {
    const rows = sorted.filter(s => s.platform === id);
    lines.push(`| ${name} | ${new Set(rows.map(s => s.problemKey)).size} | ${rows.length} |`);
  }
  lines.push('', '### Solutions', '', '| Topic | Problem / approach | Language | TC / SC | Runtime | Memory |', '|---|---|---|---|---|---|');
  for (const s of sorted) lines.push(`| ${markdown(s.topicId)} | [${markdown(s.title)} · ${markdown(s.approachId)}](${s.path.split('/').map(encodeURIComponent).join('/')}) | ${markdown(s.language)} | ${complexity(s)} | ${s.runtimeMs === null ? 'unavailable' : s.runtimeMs + ' ms'} | ${s.memoryBytes === null ? 'unavailable' : s.memoryBytes + ' bytes'} |`);
  const counts = (values: string[]) => [...new Set(values)].sort().map(v => `${markdown(v)}: ${values.filter(x => x === v).length}`).join(' · ') || 'none';
  lines.push('', '### Languages', '', counts(sorted.map(s => s.language)), '', '### Native difficulty / rating');
  for (const [id, name] of Object.entries(platforms)) {
    const unique = [...new Map(sorted.filter(s => s.platform === id).map(s => [s.problemKey, s])).values()];
    lines.push('', `${name}: ${counts(unique.map(s => s.nativeDifficulty ?? (s.nativeRating === null ? 'unavailable' : `rating ${s.nativeRating}`)))}`);
  }
  lines.push('', '### Topics and approaches', '', counts(sorted.map(s => s.topicId)), '', counts(sorted.filter(s => s.approachId !== 'manual-review').map(s => s.approachId)), '', '### Synced commit days (UTC)', '', counts(sorted.map(s => s.pushedAt.slice(0, 10))));
  const streak = syncActivity(activity, asOf);
  lines.push('', '### Sync streak and activity snake', '', `Streak at last sync (${streak.asOf} UTC): **${streak.current} days** · longest recorded: **${streak.longest} days**.`, '', '![GitCat recorded sync activity and animated snake](.gitcat/activity.svg)', '', 'The grid counts recorded GitCat sync operations, including migration. It refreshes only after an approved write. Original legacy solve dates are unknown; this is not the GitHub account contribution graph.', '', '### Recent solutions', '');
  for (const s of [...sorted].sort((a, b) => b.pushedAt.localeCompare(a.pushedAt) || a.path.localeCompare(b.path)).slice(0, 10)) lines.push(`- ${s.pushedAt.slice(0, 10)} · [${markdown(s.title)}](${s.path.split('/').map(encodeURIComponent).join('/')})`);
  return lines.join('\n');
}
export function problemReadme(solutions: Solution[], directory: string): string {
  const first = solutions[0]!;
  const lines = [`## ${markdown(first.frontendId)} — ${markdown(first.title)}`, '', `[Problem on ${platforms[first.platform]}](${first.url})`, '', '| Approach | Language | TC / SC | Runtime | Memory |', '|---|---|---|---|---|'];
  const sorted = [...solutions].sort((a, b) => a.path.localeCompare(b.path));
  for (const s of sorted) lines.push(`| [${markdown(s.approachId)}](${relativeLink(directory, s.path)}) | ${markdown(s.language)} | ${complexity(s)} | ${s.runtimeMs ?? 'unavailable'}${s.runtimeMs === null ? '' : ' ms'} | ${s.memoryBytes ?? 'unavailable'}${s.memoryBytes === null ? '' : ' bytes'} |`);
  for (const s of sorted) lines.push('', `### ${markdown(s.approachId)} · ${markdown(s.language)}`, '', `- Accepted ${s.acceptedAt ?? 'unavailable'}; sync operation prepared ${s.pushedAt}. ${s.provenance === 'legacy-import' ? 'Legacy import; acceptance and original timestamp not verified.' : s.provenance === 'manual-declaration' ? 'Verdict manually declared.' : 'Captured from submission detail.'}`, `- Native difficulty: ${markdown(s.nativeDifficulty ?? 'unavailable')}. Runtime percentile: ${s.runtimePercentile ?? 'unavailable'}; memory percentile: ${s.memoryPercentile ?? 'unavailable'}.`, ...s.complexity.assumptions.map(a => `- Assumption: ${markdown(a)}`));
  return lines.join('\n');
}
