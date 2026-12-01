import 'fake-indexeddb/auto';
import { resolve } from 'node:path';
import { classify, initializeCpp } from '../../src/core/classification';
import { expect, it } from 'vitest';
import { Remote, destination } from '../fixtures/git-remote';
import { GitHub } from '../../src/services/github';
import { Store } from '../../src/services/storage';
import { operationDigest, planMigration, planRollback, planInitialization, type MigrationChoice, type OperationJob } from '../../src/core/operations';
import { approveOperation, createOperationPr, executeOperation, loadOperationFiles, saveOperation, verifyPublishedOperation } from '../../src/services/operations';
const choice: MigrationChoice = { path: '0136-single-number/solution.cpp', problemKey: 'leetcode:136', language: 'cpp', topicId: 'bit-manipulation', approachId: 'xor', removeOriginal: false, confirmIdentity: true };
const guard = async () => {};
async function setup(removeOriginal = false) {
  const remote = new Remote(); remote.addFile(choice.path, 'int singleNumber(vector<int>& nums) { int r=0; for(int n:nums) r^=n; return r; }'); remote.addFile('README.md', '# My notes\n');
  const client = new GitHub(destination, 'test-session-token', remote.fetch), snapshot = await client.snapshot();
  await loadOperationFiles(client, snapshot, [choice.path]);
  const plan = await planMigration(destination, snapshot, 'fixture-user', [{ ...choice, removeOriginal }], { allowAppend: true, branch: 'gitcat/migration-test', createPr: true });
  return { client, remote, snapshot, plan, digest: await operationDigest(plan) };
}
it('migration preview and cancellation write nothing; atomic approval survives storage restart and double click', async () => {
  const { plan, remote, digest } = await setup(); const name = crypto.randomUUID(), store = new Store(name);
  await saveOperation(store, 'fixture-user', plan); expect(remote.writes).toBe(0);
  await expect(approveOperation(store, plan.operationId, digest, false)).rejects.toThrow('confirm');
  await approveOperation(store, plan.operationId, digest, true);
  await expect(approveOperation(store, plan.operationId, digest, true)).rejects.toThrow('already approved');
  expect((await new Store(name).all<OperationJob>('operations'))[0]?.state).toBe('queued');
  await store.updateOperation(plan.operationId, j => ({ ...j, state: 'cancelled' })); expect(remote.writes).toBe(0);
});
it('migration preserves main and legacy bytes, creates backup, indexes unknown history and resumes without another commit', async () => {
  const { client, remote, plan, digest } = await setup(); const main = remote.head;
  remote.loseResponse = true;
  await executeOperation(client, plan, digest, guard);
  expect(remote.head).toBe(main); expect(remote.refs.get(plan.backupBranch!)).toBe(main); expect(remote.refWrites).toBe(1);
  const after = await client.atBranch(plan.branch).snapshot();
  expect(after.files.has(choice.path)).toBe(true); expect(after.index.solutions).toHaveLength(1);
  expect(after.index.solutions[0]).toMatchObject({ acceptedAt: null, provenance: 'legacy-import', complexity: { time: null, space: null } });
  expect(after.contents.get('README.md')).toMatch(/^# My notes/);
  const writes = remote.writes; await executeOperation(new GitHub(destination, 'test-session-token', remote.fetch), plan, digest, guard); expect(remote.writes).toBe(writes);
});
it('explicit migration deletion and rollback restore bytes without rewriting history', async () => {
  const { client, remote, plan, digest } = await setup(true); await executeOperation(client, plan, digest, guard);
  const branchClient = client.atBranch(plan.branch), snapshot = await branchClient.snapshot(); expect(snapshot.files.has(choice.path)).toBe(false);
  await loadOperationFiles(branchClient, snapshot, plan.writes.map(w => w.path));
  const revert = await planRollback(plan, branchClient.destination, snapshot, 'gitcat/rollback-test', false);
  await executeOperation(branchClient, revert, await operationDigest(revert), guard);
  const after = await client.atBranch(revert.branch).snapshot(); expect(after.files.has(choice.path)).toBe(true); expect(after.index.solutions).toHaveLength(0);
  expect(remote.refs.get(plan.branch)).toBe(snapshot.head); expect(after.contents.get('README.md')).toBe('# My notes\n');
});
it('changed plan, wrong identity, existing branch and advanced base fail closed', async () => {
  const { client, remote, plan, digest, snapshot } = await setup();
  const edited = structuredClone(plan); edited.writes[0]!.after = 'tampered';
  await expect(executeOperation(client, edited, digest, guard)).rejects.toThrow('approval changed'); expect(remote.writes).toBe(0);
  await expect(planMigration(destination, snapshot, 'fixture-user', [{ ...choice, confirmIdentity: false }], { branch: 'gitcat/test', createPr: false, allowAppend: true })).rejects.toThrow('Confirm every');
  remote.addFile('unrelated.txt', 'new work'); await expect(executeOperation(client, plan, digest, guard)).rejects.toThrow('advanced'); expect(remote.writes).toBe(0);
});
it('same exact migrated source is a no-op on rerun and later edits block rollback', async () => {
  const { client, remote, plan, digest } = await setup(); await executeOperation(client, plan, digest, guard);
  const target = client.atBranch(plan.branch), snapshot = await target.snapshot(); await loadOperationFiles(target, snapshot, [choice.path, ...plan.writes.map(w => w.path)]);
  await expect(planMigration(target.destination, snapshot, 'fixture-user', [choice], { branch: 'gitcat/repeat', createPr: false, allowAppend: true })).rejects.toThrow('nothing to migrate');
  snapshot.contents.set('README.md', 'later user edits'); await expect(planRollback(plan, target.destination, snapshot, 'gitcat/revert', false)).rejects.toThrow('Later edits'); expect(remote.refWrites).toBe(1);
});
it('PR lost response recovers the existing draft; missing permission leaves published branch intact', async () => {
  const { client, remote, plan, digest } = await setup(); await executeOperation(client, plan, digest, guard);
  remote.losePrResponse = true; await expect(createOperationPr(client, plan, guard)).rejects.toThrow('No response received from GitHub');
  expect(await createOperationPr(client, plan, guard)).toBe('https://github.com/test/solutions/pull/1'); expect(remote.pulls).toHaveLength(1);
  remote.rejectPr = true; await expect(createOperationPr(client, plan, guard)).rejects.toMatchObject({ kind: 'auth_required' }); expect(remote.refWrites).toBe(1);
});
it('empty repo setup is separately approved and a lost response does not create another README commit', async () => {
  const remote = new Remote(); remote.refs.clear(); const client = new GitHub(destination, 'test-session-token', remote.fetch);
  await client.validateAccess(true); const plan = planInitialization(destination, '# My portfolio'); expect(remote.writes).toBe(0);
  remote.loseResponse = true; await executeOperation(client, plan, await operationDigest(plan), guard); const writes = remote.writes;
  await executeOperation(client, plan, await operationDigest(plan), guard); expect(remote.writes).toBe(writes); expect(remote.commitsCreated).toBe(1);
});
it('revoked permission before branch creation writes nothing; interruption before final ref is recoverable', async () => {
  const { client, remote, plan, digest } = await setup();
  await expect(executeOperation(client, plan, digest, async () => { throw new Error('revoked'); })).rejects.toThrow('revoked'); expect(remote.writes).toBe(0);
  let guards = 0;
  await expect(executeOperation(client, plan, digest, async () => { if (++guards === 3) throw new Error('suspended before final ref'); })).rejects.toThrow('suspended');
  expect(remote.refWrites).toBe(0);
  await executeOperation(new GitHub(destination, 'test-session-token', remote.fetch), plan, digest, guard); expect(remote.refWrites).toBe(1);
});
it('IndexedDB v1 upgrade preserves submissions and adds durable operation history', async () => {
  const name = crypto.randomUUID();
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore('items', { keyPath: 'id' }); request.result.createObjectStore('captures', { keyPath: 'id' }); };
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction('captures', 'readwrite'); tx.objectStore('captures').put({ id: 'preserved-candidate' });
      tx.oncomplete = () => { db.close(); resolve(); };
    };
    request.onerror = () => reject(request.error);
  });
  const store = new Store(name); expect(await store.all('captures')).toEqual([{ id: 'preserved-candidate' }]); expect(await store.all('operations')).toEqual([]);
});

it('organizes user-confirmed problems outside the seed catalogue and includes the README snake in the exact review', async () => {
  const { client, remote, snapshot } = await setup();
  const custom = { ...choice, problemKey: 'leetcode:999999', manualProblem: { frontendId: '999999', slug: 'user-confirmed-problem', title: 'User confirmed title' } };
  const plan = await planMigration(destination, snapshot, 'fixture-user', [custom], { allowAppend: true, branch: 'gitcat/custom-migration', createPr: false });
  const readme = plan.writes.find(w => w.path === 'README.md')!.after!;
  expect(readme).toContain('.gitcat/activity.svg'); expect(readme.startsWith('# My notes')).toBe(true);
  expect(plan.writes.find(w => w.path === '.gitcat/activity.svg')?.after).toContain('365 UTC days'); expect(remote.writes).toBe(0);
  await executeOperation(client, plan, await operationDigest(plan), guard);
  const after = await client.atBranch(plan.branch).snapshot(); expect(after.index.activity).toHaveLength(1);
  expect(after.index.solutions[0]).toMatchObject({ problemKey: custom.problemKey, acceptedAt: null, nativeDifficulty: null, provenance: 'legacy-import' });
  await expect(planMigration(destination, snapshot, 'fixture-user', [{ ...custom, manualProblem: { ...custom.manualProblem, slug: '../bad' } }], { allowAppend: true, branch: 'gitcat/bad', createPr: false })).rejects.toThrow('Unsafe');
});


it('existing repository sources migrate into all eight requested category folders after exact approval', async () => {
  const remote = new Remote(), client = new GitHub(destination, 'test-session-token', remote.fetch);
  const categories = [['arrays', 'Arrays'], ['linked-lists', 'Linked-Lists'], ['stack', 'Stack'], ['queue', 'Queue'], ['heap', 'Heap'], ['hashing', 'Hashing'], ['trees', 'Trees'], ['graphs', 'Graphs']] as const;
  const choices: MigrationChoice[] = categories.map(([topicId], n) => ({ path: `old/fixture-${n}.cpp`, problemKey: `leetcode:${900001 + n}`, manualProblem: { frontendId: String(900001 + n), slug: `fixture-${n}`, title: `Fixture ${n}` }, topicId, approachId: 'manual-review', language: 'cpp', removeOriginal: false, confirmIdentity: true }));
  for (const [n, c] of choices.entries()) remote.addFile(c.path, `// synthetic legacy fixture\nint fixture${n}() { return ${n}; }\n`);
  const snapshot = await client.snapshot(); await loadOperationFiles(client, snapshot, choices.map(c => c.path));
  const plan = await planMigration(destination, snapshot, 'fixture-user', choices, { allowAppend: true, branch: 'gitcat/category-test', createPr: false });
  expect(remote.writes).toBe(0);
  for (const [n, [, folder]] of categories.entries()) expect(plan.writes.find(w => w.path === `${folder}/LeetCode/${900001 + n}-fixture-${n}/manual-review.cpp`)?.after).toBe(snapshot.contents.get(choices[n]!.path));
  await executeOperation(client, plan, await operationDigest(plan), guard);
  const after = await client.atBranch(plan.branch).snapshot();
  expect(remote.head).toBe(snapshot.head);
  expect(after.index.solutions.map(s => s.path.split('/')[0]).sort()).toEqual(categories.map(([, folder]) => folder).sort());
  for (const c of choices) expect(after.files.has(c.path)).toBe(true);
  expect(after.index.solutions.every(s => s.acceptedAt === null && s.approachId === 'manual-review')).toBe(true);
});


it('bypasses browser-cached mutable refs when verifying the just-published migration', async () => {
  const { remote, plan, digest } = await setup();
  const cache = new Map<string, Response>(); let freshRefReads = 0;
  const fetcher: typeof fetch = async (input, init) => {
    const url = String(input), ref = url.includes('/git/ref/heads/');
    if (ref && init?.cache !== 'no-store' && cache.has(url)) return cache.get(url)!.clone();
    if (ref && init?.cache === 'no-store') freshRefReads++;
    const response = await remote.fetch(input, init);
    if (ref && response.ok) cache.set(url, response.clone());
    return response;
  };
  const client = new GitHub(destination, 'test-session-token', fetcher);
  const commit = await executeOperation(client, plan, digest, guard);
  expect(commit).toBe(remote.refs.get(plan.branch)); expect(freshRefReads).toBeGreaterThan(0);
  expect(remote.commitsCreated).toBe(1); expect(remote.refWrites).toBe(1);
});
it('read-only published-file recovery verifies the exact receipt and does not create another commit or PR', async () => {
  const { client, remote, plan, digest } = await setup();
  const head = await executeOperation(client, plan, digest, guard), writes = remote.writes;
  expect(await verifyPublishedOperation(client, plan, digest)).toBe(head);
  expect(remote.writes).toBe(writes); expect(remote.commitsCreated).toBe(1); expect(remote.pulls).toHaveLength(0);
  await expect(verifyPublishedOperation(client, { ...plan, message: 'tampered' }, digest)).rejects.toThrow('approval changed');
  expect(remote.writes).toBe(writes);
});
it('published-file recovery fails closed for missing receipts or genuinely changed source', async () => {
  const { client, remote, plan, digest } = await setup();
  const before = remote.writes;
  await expect(verifyPublishedOperation(client, plan, digest)).rejects.toMatchObject({ status: 404 });
  expect(remote.writes).toBe(before);
  await executeOperation(client, plan, digest, guard);
  const main = remote.head; remote.head = remote.refs.get(plan.branch)!;
  remote.addFile(plan.writes.find(w => w.path.endsWith('.cpp') && w.after !== null)!.path, 'later edit');
  remote.refs.set(plan.branch, remote.head); remote.head = main;
  const writes = remote.writes;
  await expect(verifyPublishedOperation(client, plan, digest)).rejects.toThrow(/changed|missing/);
  expect(remote.writes).toBe(writes);
});
it('unsupported implementations keep Uncategorized/manual-review paths and unknown complexity', async () => {
  const { client, remote } = await setup();
  const code = 'int singleNumber(vector<int>& values) { return unknown(values); }';
  remote.addFile(choice.path, code);
  const snapshot = await client.snapshot(); await loadOperationFiles(client, snapshot, [choice.path]);
  await initializeCpp(resolve('public/parser/web-tree-sitter.wasm'), resolve('public/parser/tree-sitter-cpp.wasm'));
  const { classification } = classify({ problemKey: choice.problemKey, slug: 'single-number', language: 'cpp', code, tags: ['Array', 'Hash Table'] });
  expect(classification.topicId).toBe('uncategorized');
  const plan = await planMigration(destination, snapshot, 'fixture-user', [{ ...choice, topicId: classification.topicId, approachId: classification.approachId }], { allowAppend: true, branch: 'gitcat/unknown-test', createPr: false });
  const path = 'Uncategorized/LeetCode/0136-single-number/manual-review.cpp';
  expect(plan.writes.find(w => w.path === path)?.after).toBe(snapshot.contents.get(choice.path));
  expect(plan.warnings.some(w => w.includes('unverified'))).toBe(true); expect(remote.writes).toBe(0);
  await executeOperation(client, plan, await operationDigest(plan), guard);
  expect((await client.atBranch(plan.branch).snapshot()).index.solutions[0]).toMatchObject({ path, complexity: { time: null, space: null, basis: 'unknown' } });
});
