import { memory, runtime } from './format';
import { invariant, type Solution, type SyncEvent } from './domain';
import { syncActivity } from './activity';
import { platforms } from './paths';
import { topics } from './registry';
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
  const unique = new Set(solutions.map(s => s.problemKey)).size;
  const lines = ['## GitCat portfolio', '', `**${unique} problems** · **${solutions.length} implementations** · **${new Set(solutions.map(s => s.language)).size} languages**`, '',
    'Synced files only. Legacy imports do not verify acceptance or original solve dates.', '', '### Browse by category', '', '| Category | Problems | Implementations |', '|---|---:|---:|'];
  for (const topic of topics) {
    const rows = solutions.filter(s => s.topicId === topic.id);
    if (rows.length) lines.push(`| [${markdown(topic.folder)}](${encodeURIComponent(topic.folder)}/) | ${new Set(rows.map(s => s.problemKey)).size} | ${rows.length} |`);
  }
  if (!solutions.length) lines.push('| No synced solutions yet | 0 | 0 |');
  lines.push('', 'Open a category, then a problem folder for every approach, language and available performance detail. Category problem counts may overlap.', '', '[Full machine-readable index](.gitcat/index.json)', '');
  const count = (values: string[]) => [...values.reduce((map, value) => map.set(value, (map.get(value) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  lines.push('### Platforms and native difficulty', '', '| Platform | Problems | Implementations | Native categories |', '|---|---:|---:|---|');
  for (const [platform, name] of Object.entries(platforms)) {
    const rows = solutions.filter(s => s.platform === platform); if (!rows.length) continue;
    const problems = [...new Map(rows.map(s => [s.problemKey, s])).values()], categories = count(problems.map(s => s.nativeDifficulty ?? (s.nativeRating === null ? 'unknown' : 'native rating recorded')));
    lines.push(`| ${name} | ${problems.length} | ${rows.length} | ${categories.slice(0, 4).map(([label, n]) => `${markdown(label)} ${n}`).join(' · ')}${categories.length > 4 ? ' · more in index' : ''} |`);
  }
  const languages = count(solutions.map(s => s.language));
  lines.push('', '### Languages', '', languages.slice(0, 6).map(([name, n]) => `${markdown(name)} **${n}**`).join(' · ') || 'No synced implementations yet.');
  if (languages.length > 6) lines.push(`Plus ${languages.length - 6} other language names; see the full index.`);
  const approaches = count(solutions.filter(s => s.approachId !== 'manual-review').map(s => s.approachId));
  if (approaches.length) {
    lines.push('', '### Explore approaches', '');
    for (const [approach, n] of approaches.slice(0, 6)) {
      const solution = solutions.find(s => s.approachId === approach)!;
      const readme = solution.path.slice(0, solution.path.lastIndexOf('/')) + '/README.md';
      lines.push(`- [${markdown(approach)}](${relativeLink('', readme)}) · ${n} implementation${n === 1 ? '' : 's'}`);
    }
    if (approaches.length > 6) lines.push(`- ${approaches.length - 6} additional approaches are reachable through category folders.`);
  }
  lines.push('', `Coding-date provenance among active synced implementations: **${solutions.filter(s => s.provenance === 'submission-detail' && s.acceptedAt).length} captured**, **${solutions.filter(s => s.provenance === 'manual-declaration' && s.acceptedAt).length} manually declared**, **${solutions.filter(s => s.provenance === 'legacy-import').length} legacy with unknown original dates**. This is not complete account history.`, '');
  const streak = syncActivity(activity, asOf);
  lines.push('### Sync streak and activity snake', '', `Streak at last sync (${streak.asOf} UTC): **${streak.current} days** · longest recorded: **${streak.longest} days**.`, '', '![GitCat recorded sync activity and animated snake](.gitcat/activity.svg)', '', 'Recorded GitCat sync operations, including migration. Refreshes after an approved write; this is not solve history or the GitHub account contribution graph.', '', '### Latest additions', '', '| Problem | Category · approach | Language |', '|---|---|---|');
  for (const s of [...solutions].sort((a, b) => b.pushedAt.localeCompare(a.pushedAt) || a.path.localeCompare(b.path)).slice(0, 5)) lines.push(`| [${markdown(s.title)}](${relativeLink('', s.path)}) | ${markdown(topics.find(t => t.id === s.topicId)?.folder ?? s.topicId)} · ${markdown(s.approachId)} | ${markdown(s.language)} |`);
  return lines.join('\n');
}

export function problemReadme(solutions: Solution[], directory: string): string {
  const first = solutions[0]!;
  const lines = [`## ${markdown(first.frontendId)} — ${markdown(first.title)}`, '', `[Problem on ${platforms[first.platform]}](${first.url})`, '', '| Approach | Language | TC / SC | Runtime | Memory |', '|---|---|---|---|---|'];
  const sorted = [...solutions].sort((a, b) => a.path.localeCompare(b.path));
  for (const s of sorted) lines.push(`| [${markdown(s.approachId)}](${relativeLink(directory, s.path)}) | ${markdown(s.language)} | ${complexity(s)} | ${runtime(s.runtimeMs)} | ${memory(s.memoryBytes)} |`);
  for (const s of sorted) lines.push('', `### ${markdown(s.approachId)} · ${markdown(s.language)}`, '', `- Accepted ${s.acceptedAt ?? 'unavailable'}; sync operation prepared ${s.pushedAt}. ${s.provenance === 'legacy-import' ? 'Legacy import; acceptance and original timestamp not verified.' : s.provenance === 'manual-declaration' ? 'Verdict manually declared.' : 'Captured from submission detail.'}`, `- Native difficulty: ${markdown(s.nativeDifficulty ?? 'unavailable')}. Runtime percentile: ${s.runtimePercentile ?? 'unavailable'}; memory percentile: ${s.memoryPercentile ?? 'unavailable'}.`, ...s.complexity.assumptions.map(a => `- Assumption: ${markdown(a)}`));
  return lines.join('\n');
}
