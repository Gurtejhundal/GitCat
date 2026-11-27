import { canonical, invariant, gitBlobSha, sha256, type Destination, type Item, type Plan, type RemoteIndex, type Solution, type Write } from './domain';
import { implementationKey, variantPath } from './dedupe';
import { solutionPath, validateDestination, validateRepoPath } from './paths';
import { managedBlock, problemReadme, rootReadme } from './readme';
export interface Snapshot { head: string; tree: string; files: Map<string, { sha: string; mode: string }>; index: RemoteIndex; contents: Map<string, string> }
export async function approvalDigest(plan: Plan): Promise<string> {
  const { baseHead: _head, ...material } = plan;
  return sha256(canonical(material));
}
export async function planSolution(item: Item, destination: Destination, snapshot: Snapshot, options: { allowAppend: boolean; approveUnknown: boolean; operationId?: string; pushedAt?: string }): Promise<Plan> {
  validateDestination(destination);
  invariant(await sha256(item.submission.code) === item.exactHash, 'Captured source hash changed');
  invariant(!snapshot.index.solutions.some(s => implementationKey(s) === implementationKey({ ...item.submission, exactHash: item.exactHash })), 'Exact implementation is already synced');
  const base = solutionPath(item.submission, item.classification, options.approveUnknown);
  const path = variantPath(base, item.exactHash, [...snapshot.files.keys()]);
  const operationId = options.operationId ?? crypto.randomUUID();
  const s = item.submission;
  const solution: Solution = {
    id: await sha256(implementationKey({ ...s, exactHash: item.exactHash })), problemKey: s.problemKey, platform: s.platform,
    accountKey: s.accountKey, submissionId: s.submissionId, frontendId: s.frontendId, slug: s.slug, title: s.title, url: s.url,
    language: s.language, exactHash: item.exactHash, blobSha1: await gitBlobSha(s.code), topicId: item.classification.topicId, approachId: item.classification.approachId,
    path, complexity: item.classification.complexity, nativeDifficulty: s.nativeDifficulty, nativeRating: s.nativeRating,
    acceptedAt: s.acceptedAt, pushedAt: options.pushedAt ?? new Date().toISOString(), runtimeMs: s.runtimeMs, memoryBytes: s.memoryBytes,
    runtimePercentile: s.runtimePercentile, memoryPercentile: s.memoryPercentile, provenance: s.provenance, operationId,
  };
  const index: RemoteIndex = { schemaVersion: 1, solutions: [...snapshot.index.solutions, solution].sort((a, b) => a.id.localeCompare(b.id)) };
  const writes: Write[] = [{ path, before: null, after: s.code }];
  const warnings: string[] = [];
  const add = (path: string, after: string): void => {
    const before = snapshot.contents.get(path) ?? null;
    invariant(!snapshot.files.has(path) || before !== null, `Missing preview content for ${path}`);
    const alias = [...snapshot.files.keys()].find(p => p.toLowerCase() === path.toLowerCase() && p !== path);
    invariant(!alias, `Case-insensitive collision: ${path}`);
    invariant(!snapshot.files.has(path) || snapshot.files.get(path)?.mode === '100644', `Unsafe managed file mode: ${path}`);
    if (after !== before) writes.push({ path, before, after });
  };
  add('.gitcat/schema-version.json', '{"schemaVersion":1}\n');
  add('.gitcat/index.json', JSON.stringify(index, null, 2) + '\n');
  const root = snapshot.contents.get('README.md') ?? null;
  if (root !== null && !root.includes('<!-- gitcat:start -->')) warnings.push('Append GitCat managed block to root README; existing text preserved.');
  add('README.md', managedBlock(root, rootReadme(index.solutions), options.allowAppend));
  const sameProblem = index.solutions.filter(s => s.problemKey === solution.problemKey);
  for (const directory of new Set(sameProblem.map(s => s.path.slice(0, s.path.lastIndexOf('/'))))) {
    const path = `${directory}/README.md`;
    add(path, managedBlock(snapshot.contents.get(path) ?? null, problemReadme(sameProblem, directory), options.allowAppend));
  }
  for (const write of writes) validateRepoPath(write.path);
  if (item.classification.topicId === 'uncategorized') warnings.push('User explicitly approved Uncategorized.');
  if (s.provenance === 'manual-declaration') warnings.push('Accepted verdict is manually declared, not verified from LeetCode.');
  return { operationId, itemId: item.id, exactHash: item.exactHash, destination, baseHead: snapshot.head, writes: writes.sort((a, b) => a.path.localeCompare(b.path)), message: `solve(${s.platform}): ${s.frontendId} ${s.title} | ${item.classification.approachId}\n\n${s.provenance}; TC/SC ${solution.complexity.time ?? 'unknown'} / ${solution.complexity.space ?? 'unknown'} (${solution.complexity.basis})${s.runtimeMs === null ? '' : `; ${s.runtimeMs} ms`}${s.memoryBytes === null ? '' : `; ${s.memoryBytes} bytes`}\nGitCat operation: ${operationId}`, solution, warnings };
}
export function secretWarnings(code: string): string[] {
  const rules = [ /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/, /\bAKIA[0-9A-Z]{16}\b/, /(?:api[_-]?key|secret|password|token)\s*[:=]\s*["'][^"'\s]{8,}["']/i ];
  return rules.some(rule => rule.test(code)) ? ['Possible secret in source. Inspect the exact code before pushing; this scan cannot guarantee safety.'] : [];
}
