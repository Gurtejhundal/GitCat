import { canonical, gitBlobSha, invariant, sha256, type Destination, type Write, type Plan } from './domain';
import { activitySvg, appendSyncEvent } from './activity';
import { implementationKey, variantPath } from './dedupe';
import { platforms, safeSegment, solutionPath, validateDestination, validateRepoPath } from './paths';
import { managedBlock, problemReadme, rootReadme } from './readme';
import { problems, topics } from './registry';
import { userClassification } from './classification';
import { migrationLanguage } from './migration';
import type { Snapshot } from './planner';

export interface MigrationChoice { path: string; problemKey: string; topicId: string; approachId: string; language: string; removeOriginal: boolean; confirmIdentity: boolean; manualProblem?: { frontendId: string; slug: string; title: string } }
export interface OperationPlan {
  operationId: string; kind: 'migration' | 'rollback' | 'initialize' | 'solution' | 'reconcile'; destination: Destination;
  baseHead: string | null; branch: string; backupBranch: string | null; createPr: boolean;
  writes: Write[]; message: string; warnings: string[]; preparedAt: string;
  sourceItemId?: string; allowInconsistentResult?: boolean;
}
export interface OperationJob {
  id: string; accountKey: string; plan: OperationPlan; digest: string; approvedAt: string | null;
  state: 'review_pending' | 'queued' | 'committing' | 'retryable' | 'failed' | 'conflict' | 'auth_required' | 'pr_pending' | 'synced' | 'cancelled';
  attempts: number; nextAttemptAt: number; diagnostic: string | null; commitSha: string | null; prUrl: string | null;
}
export const operationDigest = (plan: OperationPlan): Promise<string> => sha256(canonical(plan));
export const receiptPath = (id: string): string => { invariant(/^[a-f0-9-]{36}$/.test(id), 'Invalid operation ID'); return `.gitcat/operations/${id}.json`; };
export { migrationLanguage } from './migration';
async function finish(plan: OperationPlan): Promise<OperationPlan> {
  validateDestination(plan.destination); validateDestination({ ...plan.destination, branch: plan.branch });
  invariant(plan.branch !== plan.destination.branch && plan.branch.startsWith('gitcat/'), 'Use a separate gitcat/ review branch');
  invariant(plan.writes.length > 0 && plan.writes.length <= 250, 'No changes, or operation too large');
  invariant(new Set(plan.writes.map(w => w.path.toLowerCase())).size === plan.writes.length, 'Duplicate operation path');
  const hashes = [];
  for (const w of plan.writes) {
    validateRepoPath(w.path); invariant(w.before !== w.after, 'Unchanged operation file');
    hashes.push({ path: w.path, before: w.before === null ? null : await sha256(w.before), after: w.after === null ? null : await sha256(w.after) });
  }
  plan.writes.push({ path: receiptPath(plan.operationId), before: null, after: JSON.stringify({ operationId: plan.operationId, kind: plan.kind, baseHead: plan.baseHead, branch: plan.branch, files: hashes }, null, 2) + '\n' });
  invariant(canonical(plan).length <= 5_000_000, 'Operation exceeds local review size; select fewer files');
  return plan;
}
export async function planMigration(destination: Destination, snapshot: Snapshot, accountKey: string, choices: MigrationChoice[], options: { allowAppend: boolean; branch: string; createPr: boolean }): Promise<OperationPlan> {
  invariant(choices.length > 0 && choices.length <= 50 && new Set(choices.map(c => c.path)).size === choices.length, 'Select 1–50 distinct source files');
  const id = crypto.randomUUID(), preparedAt = new Date().toISOString();
  const solutions = [...snapshot.index.solutions], writes: Write[] = [], warnings: string[] = [];
  const occupied = new Set(snapshot.files.keys());
  const read = (path: string): string | null => {
    const file = snapshot.files.get(path);
    invariant(!file || file.mode === '100644' && snapshot.contents.has(path), `Read regular-file contents before planning: ${path}`);
    return snapshot.contents.get(path) ?? null;
  };
  for (const c of choices) {
    validateRepoPath(c.path);
    invariant(c.confirmIdentity === true && typeof c.removeOriginal === 'boolean', 'Confirm every selected problem identity and deletion choice');
    invariant(migrationLanguage(c.path) === c.language, 'Source language/extension mismatch');
    let metadata: { frontendId: string; slug: string; title: string; difficulty: string | null } | undefined = problems.find(p => p.problemKey === c.problemKey);
    if (!metadata && c.manualProblem) {
      const p = c.manualProblem;
      invariant(/^[1-9][0-9]{0,9}$/.test(p.frontendId) && c.problemKey === `leetcode:${p.frontendId}`, 'Confirm the public frontend problem ID');
      safeSegment(p.slug);
      invariant(typeof p.title === 'string' && p.title.trim().length > 0 && p.title.length <= 250 && !/[\r\n\0]/.test(p.title), 'Enter a valid problem title');
      metadata = { frontendId: p.frontendId, slug: p.slug, title: p.title, difficulty: null };
      warnings.push(`Problem ${p.frontendId} identity is user-confirmed, outside the shipped catalogue.`);
    }
    invariant(metadata, 'Choose a catalogue problem or explicitly confirm its frontend ID, slug and title');
    if (c.topicId === 'uncategorized' || c.approachId === 'manual-review') warnings.push(`${c.path}: approach is unverified; retain this source under its displayed manual-review classification.`);
    const code = read(c.path); invariant(code !== null && code.length <= 512_000 && code.isWellFormed() && !code.includes('\0'), 'Invalid legacy source');
    const hash = await sha256(code);
    const classification = userClassification(c.topicId, c.approachId, null, null, [], { topicId: 'uncategorized', approachId: 'manual-review', secondaryTopics: [], confidence: 'low', evidence: [], complexity: { time: null, space: null, basis: 'unknown', assumptions: [] }, classifierVersion: 'migration-user-review-1' });
    const duplicate = solutions.find(s => implementationKey(s) === implementationKey({ problemKey: c.problemKey, language: c.language, exactHash: hash }));
    let target = duplicate?.path;
    if (!duplicate) {
      const base = solutionPath({ platform: 'leetcode', frontendId: metadata.frontendId, slug: metadata.slug, language: c.language }, classification, true);
      target = variantPath(base, hash, [...occupied]); occupied.add(target);
      solutions.push({ id: await sha256(implementationKey({ problemKey: c.problemKey, language: c.language, exactHash: hash })), problemKey: c.problemKey, platform: 'leetcode', accountKey, submissionId: `legacy:${hash.slice(0, 20)}`, frontendId: metadata.frontendId, slug: metadata.slug, title: metadata.title, url: `https://leetcode.com/problems/${metadata.slug}/`, language: c.language, exactHash: hash, blobSha1: await gitBlobSha(code), topicId: c.topicId, approachId: c.approachId, path: target, complexity: classification.complexity, nativeDifficulty: metadata.difficulty, nativeRating: null, acceptedAt: null, pushedAt: preparedAt, runtimeMs: null, memoryBytes: null, runtimePercentile: null, memoryPercentile: null, provenance: 'legacy-import', operationId: id });
      writes.push({ path: target, before: null, after: code });
    } else warnings.push(`Exact implementation already indexed at ${target}; no second active solution.`);
    if (c.removeOriginal && c.path !== target) {
      invariant(!snapshot.index.solutions.some(s => s.path === c.path), 'Cannot delete a currently indexed source through legacy migration');
      if (duplicate && !writes.some(w => w.path === duplicate.path && w.after === code)) invariant(snapshot.files.get(duplicate.path)?.mode === '100644' && snapshot.files.get(duplicate.path)?.sha === await gitBlobSha(code) && duplicate.blobSha1 === await gitBlobSha(code), `Organized copy changed or missing: ${duplicate.path}`);
      writes.push({ path: c.path, before: code, after: null });
    }
  }
  // Archive notes only when every source in a legacy problem folder is explicitly moved.
  const removed = new Set(writes.filter(w => w.after === null).map(w => w.path));
  for (const directory of new Set([...removed].map(path => path.slice(0, path.lastIndexOf('/'))).filter(path => /^[0-9]+-[a-z0-9-]+$/.test(path)))) {
    const note = `${directory}/README.md`;
    const siblings = [...snapshot.files.keys()].filter(path => path.startsWith(directory + '/'));
    if (!siblings.every(path => removed.has(path) || path === note) || !snapshot.files.has(note)) continue;
    const code = read(note)!;
    const archive = `.gitcat/legacy-notes/${note}`, existing = read(archive);
    invariant(existing === null || existing === code, `Archived notes differ: ${archive}; preserve and reconcile manually`);
    if (existing === null) writes.push({ path: archive, before: null, after: code });
    writes.push({ path: note, before: code, after: null });
    warnings.push(`Preserve original notes at ${archive}; remove the now-empty legacy folder only in this review branch.`);
  }
  invariant(writes.length > 0, 'Selected sources are already indexed; nothing to migrate');
  const add = (path: string, after: string) => { const before = read(path); if (before !== after) writes.push({ path, before, after }); };
  solutions.sort((a, b) => a.id.localeCompare(b.id));
  const activity = appendSyncEvent(snapshot.index, { operationId: id, at: preparedAt, kind: 'migration' });
  add('.gitcat/activity.svg', activitySvg(activity, preparedAt));
  add('.gitcat/schema-version.json', '{"schemaVersion":2}\n');
  add('.gitcat/index.json', JSON.stringify({ schemaVersion: 2, solutions, activity }, null, 2) + '\n');
  add('README.md', managedBlock(read('README.md'), rootReadme(solutions, activity, preparedAt), options.allowAppend));
  for (const directory of new Set(solutions.filter(s => s.operationId === id).map(s => s.path.slice(0, s.path.lastIndexOf('/'))))) add(`${directory}/README.md`, managedBlock(read(`${directory}/README.md`), problemReadme(solutions.filter(s => s.problemKey === solutions.find(x => x.path.startsWith(directory + '/'))!.problemKey), directory), options.allowAppend));
  return finish({ operationId: id, kind: 'migration', destination, baseHead: snapshot.head, branch: options.branch, backupBranch: `gitcat/backup/${id}`, createPr: options.createPr, writes, message: `gitcat: migrate selected legacy implementations\n\nGitCat operation: ${id}`, warnings: [...warnings, 'Legacy imports do not establish an accepted verdict or original solve date. TC/SC remains unknown.', 'Only explicitly selected originals are removed; backup branch and original Git history are retained.'], preparedAt });
}
export async function planRollback(original: OperationPlan, destination: Destination, snapshot: Snapshot, branch: string, createPr: boolean): Promise<OperationPlan> {
  invariant(original.kind !== 'initialize' && original.destination.id === destination.id, 'Choose a migration/update operation in this repository');
  const writes: Write[] = [];
  for (const w of original.writes.filter(w => w.path !== receiptPath(original.operationId))) {
    const file = snapshot.files.get(w.path), current = snapshot.contents.get(w.path) ?? null;
    invariant((!file || file.mode === '100644' && snapshot.contents.has(w.path)) && current === w.after, `Later edits prevent automatic rollback: ${w.path}`);
    writes.push({ path: w.path, before: w.after, after: w.before });
  }
  const id = crypto.randomUUID();
  return finish({ operationId: id, kind: 'rollback', destination, baseHead: snapshot.head, branch, backupBranch: `gitcat/backup/${id}`, createPr, writes, message: `gitcat: revert migration ${original.operationId}\n\nGitCat operation: ${id}`, ...(original.kind === 'reconcile' ? { allowInconsistentResult: true } : {}), warnings: ['Creates a new revert commit on a review branch. Existing Git history and the original receipt are preserved.', ...(original.kind === 'reconcile' ? ['Restores the prior inconsistent index; inspect and reconcile it again before syncing. Source files remain unchanged.'] : [])], preparedAt: new Date().toISOString() });
}
export async function planSolutionBranch(plan: Plan, branch: string, createPr: boolean): Promise<OperationPlan> {
  return finish({ operationId: plan.operationId, kind: 'solution', destination: plan.destination, sourceItemId: plan.itemId, baseHead: plan.baseHead, branch, backupBranch: `gitcat/backup/${plan.operationId}`, createPr, writes: structuredClone(plan.writes), message: plan.message, warnings: [...plan.warnings, 'Publish to a separate review branch; the selected base branch is unchanged until you merge.'], preparedAt: plan.solution.pushedAt });
}
export function planInitialization(destination: Destination, readme: string): OperationPlan {
  invariant(readme.trim() && readme.length <= 100_000 && readme.isWellFormed() && !readme.includes('\0'), 'Enter a valid initial README');
  const id = crypto.randomUUID();
  return { operationId: id, kind: 'initialize', destination, baseHead: null, branch: destination.branch, backupBranch: null, createPr: false, writes: [{ path: 'README.md', before: null, after: `${readme}\n\n<!-- gitcat:init:${id} -->\n` }], message: `gitcat: initialize repository\n\nGitCat operation: ${id}`, warnings: ['Creates the initial README commit on the displayed default branch. No solution is published.'], preparedAt: new Date().toISOString() };
}


export interface ReconcileChoice { solutionId: string; action: 'adopt' | 'rename' | 'remove-record'; path?: string }
export function repositoryIssues(snapshot: Snapshot) {
  const indexed = new Set(snapshot.index.solutions.map(s => s.path));
  return snapshot.index.solutions.filter(s => snapshot.files.get(s.path)?.mode !== '100644' || snapshot.files.get(s.path)?.sha !== s.blobSha1).map(s => ({
    solution: s, status: snapshot.files.has(s.path) ? 'modified' : 'missing',
    renamedPaths: [...snapshot.files].filter(([path, file]) => file.mode === '100644' && file.sha === s.blobSha1 && !indexed.has(path) && path.split('/')[1] === platforms[s.platform] && topics.some(t => t.folder === path.split('/')[0])).map(([path]) => path),
  }));
}
export async function planReconciliation(destination: Destination, snapshot: Snapshot, choices: ReconcileChoice[], branch: string, allowAppend: boolean): Promise<OperationPlan> {
  invariant(choices.length > 0 && choices.length <= 50 && new Set(choices.map(c => c.solutionId)).size === choices.length, 'Choose 1–50 distinct reconciliation actions');
  const id = crypto.randomUUID(), preparedAt = new Date().toISOString(), solutions = [...snapshot.index.solutions], affected = new Map<string, string>();
  const issues = repositoryIssues(snapshot);
  invariant(issues.every(issue => choices.some(c => c.solutionId === issue.solution.id)), 'Reconcile every inconsistent record in this batch before publishing a valid index');
  invariant(issues.length <= 50, 'More than 50 inconsistent records; export and reconcile the index manually before using GitCat');
  for (const choice of choices) {
    const issue = issues.find(i => i.solution.id === choice.solutionId); invariant(issue, 'Record is no longer inconsistent; rescan');
    const old = issue.solution; affected.set(old.path.slice(0, old.path.lastIndexOf('/')), old.problemKey);
    const index = solutions.findIndex(s => s.id === old.id); solutions.splice(index, 1);
    if (choice.action === 'remove-record') continue;
    invariant(choice.action === 'adopt' && issue.status === 'modified' || choice.action === 'rename' && choice.path && issue.renamedPaths.includes(choice.path), 'Choose an inspected modified file or exact renamed copy');
    const path = choice.action === 'adopt' ? old.path : choice.path!; validateRepoPath(path);
    const file = snapshot.files.get(path), code = snapshot.contents.get(path);
    invariant(file?.mode === '100644' && code !== undefined && code.length <= 512_000 && code.isWellFormed() && !code.includes('\0') && await gitBlobSha(code) === file.sha, 'Read and verify the actual regular source before reconciliation');
    const hash = await sha256(code), topic = topics.find(t => t.folder === path.split('/')[0]);
    invariant(topic && path.split('/')[1] === platforms[old.platform] && migrationLanguage(path) === old.language, 'Keep a supported topic/platform/language path');
    invariant(!solutions.some(s => s.path.toLowerCase() === path.toLowerCase() || implementationKey(s) === implementationKey({ ...old, exactHash: hash })), 'Reconciliation would duplicate another indexed implementation');
    solutions.push({ ...old, id: await sha256(implementationKey({ ...old, exactHash: hash })), path, exactHash: hash, blobSha1: file.sha, topicId: topic.id,
      ...(hash !== old.exactHash ? { approachId: 'manual-review', submissionId: `external:${hash.slice(0, 20)}`, acceptedAt: null, provenance: 'legacy-import' as const, runtimeMs: null, memoryBytes: null, runtimePercentile: null, memoryPercentile: null, complexity: { time: null, space: null, basis: 'unknown' as const, assumptions: [] } } : {}), operationId: id, pushedAt: preparedAt });
    affected.set(path.slice(0, path.lastIndexOf('/')), old.problemKey);
  }
  const writes: Write[] = [];
  const add = (path: string, content: string) => {
    const file = snapshot.files.get(path), before = snapshot.contents.get(path) ?? null;
    invariant(!file || file.mode === '100644' && before !== null, `Read regular managed file before reconciliation: ${path}`);
    if (before !== content) writes.push({ path, before, after: content });
  };
  solutions.sort((a, b) => a.id.localeCompare(b.id));
  const activity = appendSyncEvent(snapshot.index, { operationId: id, at: preparedAt, kind: 'reconcile' });
  add('.gitcat/index.json', JSON.stringify({ schemaVersion: 2, solutions, activity }, null, 2) + '\n');
  add('.gitcat/schema-version.json', '{"schemaVersion":2}\n'); add('.gitcat/activity.svg', activitySvg(activity, preparedAt));
  add('README.md', managedBlock(snapshot.contents.get('README.md') ?? null, rootReadme(solutions, activity, preparedAt), allowAppend));
  for (const [directory, problemKey] of affected) {
    const rows = solutions.filter(s => s.problemKey === problemKey);
    add(`${directory}/README.md`, managedBlock(snapshot.contents.get(`${directory}/README.md`) ?? null, rows.length ? problemReadme(rows, directory) : 'No active GitCat implementations remain for this problem. External files and personal notes are preserved.', allowAppend));
  }
  return finish({ operationId: id, kind: 'reconcile', destination, baseHead: snapshot.head, branch, backupBranch: `gitcat/backup/${id}`, createPr: false, writes,
    message: `gitcat: reconcile reviewed repository metadata\n\nGitCat operation: ${id}`, warnings: ['This operation changes only the index and managed documentation. It never deletes, overwrites or restores external source code.', 'Adopting modified bytes resets verdict, performance, approach and complexity to unverified. An unchanged rename preserves established provenance. Merge and verify the review branch yourself.'], preparedAt });
}
