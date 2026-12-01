import { canonical, invariant, object, type Write } from '../core/domain';
import { operationDigest, receiptPath, type OperationPlan } from '../core/operations';
import type { Snapshot } from '../core/planner';
import { assertIndexedFiles, GitHub, GitHubError } from './github';
import type { Store } from './storage';

export async function saveOperation(store: Store, accountKey: string, plan: OperationPlan): Promise<string> {
  const digest = await operationDigest(plan);
  await store.put('operations', { id: plan.operationId, accountKey, plan, digest, approvedAt: null, state: 'review_pending', attempts: 0, nextAttemptAt: 0, diagnostic: null, commitSha: null, prUrl: null });
  return plan.operationId;
}
export async function approveOperation(store: Store, id: string, digest: string, consent: boolean): Promise<void> {
  invariant(consent === true, 'Review every operation change and confirm publication permission');
  const job = (await store.all<import('../core/operations').OperationJob>('operations')).find(j => j.id === id);
  invariant(job && await operationDigest(job.plan) === digest, 'Operation preview changed');
  await store.updateOperation(id, current => {
    invariant(current.state === 'review_pending' && current.digest === digest, 'Operation already approved or cancelled');
    return { ...current, approvedAt: new Date().toISOString(), state: 'queued' };
  });
}

export async function loadOperationFiles(client: GitHub, snapshot: Snapshot, paths: string[]): Promise<void> {
  for (const path of new Set(paths)) {
    const file = snapshot.files.get(path);
    if (file && !snapshot.contents.has(path)) { invariant(file.mode === '100644', `Not a regular file: ${path}`); snapshot.contents.set(path, await client.blob(file.sha)); }
  }
}
async function matches(client: GitHub, snapshot: Snapshot, writes: Write[], side: 'before' | 'after'): Promise<void> {
  for (const w of writes) {
    invariant(![...snapshot.files.keys()].some(p => p !== w.path && p.toLowerCase() === w.path.toLowerCase()), 'Case collision; review again');
    const file = snapshot.files.get(w.path), actual = file ? await client.blob(file.sha) : null;
    invariant((!file || file.mode === '100644') && actual === w[side], side === 'after' ? `Published operation verification mismatch: ${w.path}. The branch may already be published; use Verify published files before starting another operation.` : `Operation before bytes changed: ${w.path}; review again`);
  }
}
async function refAt(client: GitHub, branch: string): Promise<string | null> {
  try { return String(object((await client.request(`/git/ref/heads/${encodeURIComponent(branch)}`)).object).sha); }
  catch (e) { if (e instanceof GitHubError && [404, 409].includes(e.status)) return null; throw e; }
}
async function ensureRef(client: GitHub, branch: string, head: string, guard: () => Promise<void>): Promise<void> {
  const current = await refAt(client, branch);
  if (current) { invariant(current === head, 'Review/backup branch already contains different work'); return; }
  await guard();
  try { await client.request('/git/refs', 'POST', { ref: `refs/heads/${branch}`, sha: head }); }
  catch (e) { if (await refAt(client, branch) !== head) throw e; }
}
export async function verifyPublishedOperation(client: GitHub, plan: OperationPlan, digest: string): Promise<string> {
  invariant(await operationDigest(plan) === digest, 'Operation approval changed; review again');
  invariant(plan.kind !== 'initialize', 'Initialization uses its own recovery');
  await client.validateAccess();
  invariant(canonical(client.destination) === canonical(plan.destination), 'Repository identity/visibility changed; review again');
  const target = client.atBranch(plan.branch), after = await target.snapshot(undefined, plan.allowInconsistentResult === true);
  invariant(after.files.has(receiptPath(plan.operationId)), 'This operation is not published on its review branch. Generate a fresh preview; no writes were made.');
  await matches(target, after, plan.writes, 'after');
  return after.head;
}
export async function executeOperation(client: GitHub, plan: OperationPlan, digest: string, guard: () => Promise<void>): Promise<string> {
  invariant(await operationDigest(plan) === digest, 'Operation approval changed; review again');
  await client.validateAccess(plan.kind === 'initialize');
  invariant(canonical(client.destination) === canonical(plan.destination), 'Repository identity/visibility changed; review again');
  if (plan.kind === 'initialize') {
    if (await refAt(client, plan.branch)) {
      const after = await client.snapshot(); await matches(client, after, plan.writes, 'after'); return after.head;
    }
    const branches = await client.request('/branches?per_page=1');
    invariant(Array.isArray(branches.items) && branches.items.length === 0, 'Repository is no longer empty');
    await guard();
    const code = plan.writes[0]!.after!;
    let binary = ''; for (const b of new TextEncoder().encode(code)) binary += String.fromCharCode(b);
    try { await client.request('/contents/README.md', 'PUT', { message: plan.message, content: btoa(binary) }); }
    catch (e) { if (!await refAt(client, plan.branch)) throw e; }
    const after = await client.snapshot(); await matches(client, after, plan.writes, 'after'); return after.head;
  }
  const target = client.atBranch(plan.branch);
  const targetHead = await refAt(client, plan.branch);
  if (targetHead) {
    const after = await target.snapshot(undefined, plan.kind === 'reconcile' || plan.allowInconsistentResult === true);
    if (after.files.has(receiptPath(plan.operationId))) { if (!plan.allowInconsistentResult) assertIndexedFiles(after.index, after.files); await matches(target, after, plan.writes, 'after'); return after.head; }
    invariant(targetHead === plan.baseHead, 'Review branch changed without this operation; create a new preview');
  }
  invariant(plan.preparedAt.slice(0, 10) === new Date().toISOString().slice(0, 10), 'Operation preview expired; generate a new review');
  const base = await client.snapshot(undefined, plan.kind === 'reconcile'); invariant(base.head === plan.baseHead, 'Base branch advanced; scan and review again');
  await matches(client, base, plan.writes, 'before');
  invariant(plan.backupBranch && plan.baseHead, 'Missing backup head');
  await ensureRef(client, plan.backupBranch, plan.baseHead, guard);
  await ensureRef(client, plan.branch, plan.baseHead, guard);
  const latest = await target.snapshot(undefined, plan.kind === 'reconcile'); await matches(target, latest, plan.writes, 'before');
  const commit = await target.writeCommit(plan.writes, latest.tree, latest.head, plan.message);
  await client.validateAccess(); invariant(canonical(client.destination) === canonical(plan.destination), 'Visibility changed before publication');
  await guard();
  try { await target.request(`/git/refs/heads/${encodeURIComponent(plan.branch)}`, 'PATCH', { sha: commit, force: false }); }
  catch (e) {
    const after = await target.snapshot(undefined, plan.allowInconsistentResult === true); if (!after.files.has(receiptPath(plan.operationId))) throw e;
    await matches(target, after, plan.writes, 'after'); return after.head;
  }
  const after = await target.snapshot(undefined, plan.allowInconsistentResult === true); await matches(target, after, plan.writes, 'after'); return after.head;
}
export async function createOperationPr(client: GitHub, plan: OperationPlan, guard: () => Promise<void>, expectedHead?: string): Promise<string> {
  invariant(!expectedHead || await refAt(client, plan.branch) === expectedHead, 'Published branch advanced before PR creation; review it manually');
  invariant(plan.createPr && plan.kind !== 'initialize', 'PR not included in this approval');
  const query = `?state=all&head=${encodeURIComponent(`${plan.destination.owner}:${plan.branch}`)}&base=${encodeURIComponent(plan.destination.branch)}`;
  const result = await client.request(`/pulls${query}`);
  invariant(Array.isArray(result.items), 'Malformed pull request list');
  let pr = result.items.find(p => { const row = object(p); return object(row.head).ref === plan.branch && object(row.base).ref === plan.destination.branch; });
  if (!pr) {
    await client.validateAccess(); invariant(canonical(client.destination) === canonical(plan.destination), 'Repository changed before PR creation'); await guard();
    pr = await client.request('/pulls', 'POST', { title: plan.message.split('\n')[0], head: plan.branch, base: plan.destination.branch, draft: true, body: `Approved GitCat ${plan.kind} operation ${plan.operationId}.\n\nBackup head: ${plan.baseHead}\nBackup branch: ${plan.backupBranch}\n\nReview all file changes before merging. Original acceptance timestamps may be unavailable.` });
  }
  const row = object(pr); const url = new URL(String(row.html_url));
  invariant(url.origin === 'https://github.com' && url.pathname.startsWith(`/${plan.destination.owner}/${plan.destination.repo}/pull/`) && /^\d+$/.test(url.pathname.split('/').at(-1)!), 'Invalid PR URL');
  return url.href;
}
