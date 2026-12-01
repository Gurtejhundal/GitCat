import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { GitHub, GitHubError } from '../../src/services/github';
import { planSolution, approvalDigest } from '../../src/core/planner';
import { captureItem } from '../../src/services/inbox';
import { Store } from '../../src/services/storage';
import { normalizeDetail } from '../../src/adapters/leetcode';
import fixture from '../fixtures/leetcode-detail.json';
import { Remote, destination } from '../fixtures/git-remote';
async function setup(remote = new Remote()) {
  const item = await captureItem(normalizeDetail(fixture, { submissionId: '100', accountKey: 'fixture-user', slug: null, observedAt: new Date().toISOString() }), new Store('github-' + crypto.randomUUID()));
  item.classification.topicId = 'hashing'; item.classification.approachId = 'hash-map';
  const client = new GitHub(destination, 'test-session-token', remote.fetch);
  const snapshot = await client.snapshot(item.submission.problemKey);
  const plan = await planSolution(item, destination, snapshot, { allowAppend: true, approveUnknown: false });
  return { remote, client, item, plan, digest: await approvalDigest(plan) };
}
it('read-only setup/preview perform zero writes; commits code, index and READMEs atomically', async () => {
  const remote = new Remote(); remote.addFile('my-notes.txt', 'must survive'); remote.addFile('README.md', '# My notes\n');
  const { client, plan, digest } = await setup(remote);
  await client.validateAccess(); expect(remote.writes).toBe(0);
  await client.commit(plan, digest);
  expect(remote.refWrites).toBe(1); expect(remote.commitsCreated).toBe(1);
  const snapshot = await client.snapshot();
  expect(snapshot.files.has('my-notes.txt')).toBe(true); expect(snapshot.contents.get('README.md')?.startsWith('# My notes\n')).toBe(true);
  expect(snapshot.index.solutions[0]?.exactHash).toBe(plan.exactHash);
  const writes = remote.writes; await client.commit(plan, digest); expect(remote.writes).toBe(writes);
});
it('lost ref response reconciles without a second logical commit after restart', async () => {
  const { remote, client, plan, digest } = await setup(); remote.loseResponse = true;
  await client.commit(plan, digest); expect(remote.refWrites).toBe(1);
  const restarted = new GitHub(destination, 'test-session-token', remote.fetch);
  await restarted.commit(plan, digest); expect(remote.commitsCreated).toBe(1);
});
it('concurrent unrelated work rebases safely after ref rejection, without losing files', async () => {
  const { remote, client, plan, digest } = await setup(); remote.raceOnRef = true;
  await expect(client.commit(plan, digest)).rejects.toMatchObject({ kind: 'conflict' }); expect(remote.refWrites).toBe(0);
  await client.commit(plan, digest); expect((await client.snapshot()).files.has('unrelated.txt')).toBe(true); expect(remote.refWrites).toBe(1);
});
it('changed material write set requires new approval and causes zero writes', async () => {
  const { remote, client, plan, digest } = await setup(); remote.addFile('README.md', 'someone edited this');
  await expect(client.commit(plan, digest)).rejects.toThrow('write set changed'); expect(remote.writes).toBe(0);
});
it('changed approval digest causes zero network writes', async () => {
  const { remote, client, plan, digest } = await setup(); plan.writes[0]!.after = 'forged';
  await expect(client.commit(plan, digest)).rejects.toThrow('digest'); expect(remote.writes).toBe(0);
});
it('cancellation before ref update leaves branch unchanged', async () => {
  const { remote, client, plan, digest } = await setup(); const head = remote.head;
  await expect(client.commit(plan, digest, async () => { throw new Error('revoked'); })).rejects.toThrow('revoked'); expect(remote.head).toBe(head); expect(remote.refWrites).toBe(0);
});
it('protected branches fail without escalation or force push', async () => {
  const { remote, client, plan, digest } = await setup(); remote.protectedBranch = true;
  await expect(client.commit(plan, digest)).rejects.toMatchObject({ kind: 'auth_required' }); expect(remote.refWrites).toBe(0);
});
it('rate limit headers set a bounded retry time and do not write', async () => {
  const { remote, client, plan, digest } = await setup(); remote.rateLimited = true;
  try { await client.commit(plan, digest); throw new Error('expected rate limit'); }
  catch (error) { expect(error).toBeInstanceOf(GitHubError); expect((error as GitHubError).retryAt).toBeGreaterThan(Date.now() + 100_000); }
  expect(remote.writes).toBe(0);
});
it('unknown remote schema is a hard stop', async () => {
  const remote = new Remote(); remote.addFile('.gitcat/schema-version.json', '{"schemaVersion":999}');
  await expect(setup(remote)).rejects.toThrow('Unsupported remote schema'); expect(remote.writes).toBe(0);
});
it('same problem new implementation/language survives while exact duplicates are refused', async () => {
  const { remote, client, plan, digest, item } = await setup(); await client.commit(plan, digest);
  const snapshot = await client.snapshot(item.submission.problemKey);
  await expect(planSolution(item, destination, snapshot, { allowAppend: true, approveUnknown: false })).rejects.toThrow('already synced');
  const different = { ...item, exactHash: await import('../../src/core/domain').then(m => m.sha256(item.submission.code + '\n')), submission: { ...item.submission, code: item.submission.code + '\n' } };
  const variant = await planSolution(different, destination, snapshot, { allowAppend: true, approveUnknown: false });
  expect(variant.solution.path).toContain('--'); await client.commit(variant, await approvalDigest(variant));
  const otherLanguage = { ...item, submission: { ...item.submission, language: 'java' } };
  const java = await planSolution(otherLanguage, destination, await client.snapshot(item.submission.problemKey), { allowAppend: true, approveUnknown: false });
  expect(java.solution.path).toMatch(/\.java$/); expect(remote.refWrites).toBe(2);
});

it('remote edits invalidate synced index counts instead of claiming synchronization', async () => {
  const { remote, client, plan, digest } = await setup(); await client.commit(plan, digest);
  remote.addFile(plan.solution.path, 'externally changed code'); const writes = remote.writes;
  await expect(client.snapshot()).rejects.toThrow('Indexed solution changed or missing'); expect(remote.writes).toBe(writes);
});
it('changed repository visibility invalidates approval before any write', async () => {
  const { remote, client, plan, digest } = await setup(); remote.privateRepo = false;
  await expect(client.commit(plan, digest)).rejects.toThrow('Destination changed'); expect(remote.writes).toBe(0);
});

it('a queued preview from another UTC day requires renewed review before uploading objects', async () => {
  const { remote, client, item } = await setup();
  const plan = await planSolution(item, destination, await client.snapshot(), { allowAppend: true, approveUnknown: false, pushedAt: '2020-01-01T00:00:00Z' });
  await expect(client.commit(plan, await approvalDigest(plan))).rejects.toThrow('Preview expired'); expect(remote.writes).toBe(0);
});


it('explicit update keeps one active record, preserves Git history, and requires exact prior bytes', async () => {
  const { client, item, plan, digest, remote } = await setup(); await client.commit(plan, digest);
  const oldHead = remote.head;
  const snapshot = await client.snapshot(item.submission.problemKey);
  snapshot.contents.set(plan.solution.path, await client.blob(snapshot.files.get(plan.solution.path)!.sha));
  const code = item.submission.code + '\n// revised implementation';
  const updated = { ...item, exactHash: await import('../../src/core/domain').then(m => m.sha256(code)), submission: { ...item.submission, code } };
  const next = await planSolution(updated, destination, snapshot, { allowAppend: true, approveUnknown: false, mode: 'update', replaceId: plan.solution.id });
  expect(next.solution.path).toBe(plan.solution.path); expect(next.writes.find(w => w.path === next.solution.path)?.before).toBe(item.submission.code);
  await client.commit(next, await approvalDigest(next));
  expect((await client.snapshot()).index.solutions).toHaveLength(1);
  expect((await client.snapshot()).index.activity).toHaveLength(2);
  expect(remote.commits.get(remote.head)?.parents).toContain(oldHead);
});
it('explicit reclassification moves identical code atomically and preserves notes', async () => {
  const { client, item, plan, digest, remote } = await setup(); await client.commit(plan, digest);
  const source = plan.solution.path;
  const snapshot = await client.snapshot(item.submission.problemKey);
  snapshot.contents.set(source, await client.blob(snapshot.files.get(source)!.sha));
  const moved = { ...item, classification: { ...item.classification, topicId: 'arrays', approachId: 'reviewed-approach' } };
  const next = await planSolution(moved, destination, snapshot, { allowAppend: true, approveUnknown: false, mode: 'move', replaceId: plan.solution.id });
  expect(next.writes.find(w => w.path === source)?.after).toBeNull();
  await client.commit(next, await approvalDigest(next));
  const after = await client.snapshot(); expect(after.files.has(source)).toBe(false); expect(after.index.solutions).toHaveLength(1);
  expect(after.files.has(next.solution.path)).toBe(true); expect(remote.refWrites).toBe(2);
  await client.commit(next, await approvalDigest(next)); expect(remote.refWrites).toBe(2);
});
it('cannot replace an unrelated solution or move code that changed', async () => {
  const { client, item, plan, digest } = await setup(); await client.commit(plan, digest);
  const snapshot = await client.snapshot();
  await expect(planSolution(item, destination, snapshot, { allowAppend: true, approveUnknown: false, mode: 'update', replaceId: 'other' })).rejects.toThrow('Choose an existing');
  await expect(planSolution({ ...item, exactHash: 'f'.repeat(64) }, destination, snapshot, { allowAppend: true, approveUnknown: false, mode: 'move', replaceId: plan.solution.id })).rejects.toThrow('source hash');
});

it('protected main offers a separately approved review branch and draft PR without changing main', async () => {
  const { client, remote, plan, digest } = await setup(); const main = remote.head; remote.protectedBranch = true;
  await expect(client.commit(plan, digest)).rejects.toMatchObject({ status: 403 });
  const { planSolutionBranch, operationDigest } = await import('../../src/core/operations');
  const { executeOperation, createOperationPr } = await import('../../src/services/operations');
  const branchPlan = await planSolutionBranch(plan, 'gitcat/solution-review', true);
  const head = await executeOperation(client, branchPlan, await operationDigest(branchPlan), async () => {});
  expect(await createOperationPr(client, branchPlan, async () => {}, head)).toBe('https://github.com/test/solutions/pull/1');
  expect(remote.head).toBe(main); expect((await client.atBranch(branchPlan.branch).snapshot()).index.solutions).toHaveLength(1);
});
it.each([[401, 'auth_required'], [403, 'auth_required'], [404, 'failed'], [500, 'retryable']] as const)('GitHub HTTP %s has a distinct safe error state', async (status, kind) => {
  const client = new GitHub(destination, 'test-token', async () => new Response('{}', { status }));
  await expect(client.validateAccess()).rejects.toMatchObject({ status, kind });
});


it('reads schema 1 without writes and upgrades it only in a reviewed atomic commit', async () => {
  const remote = new Remote();
  remote.addFile('.gitcat/schema-version.json', '{"schemaVersion":1}\n');
  remote.addFile('.gitcat/index.json', '{"schemaVersion":1,"solutions":[]}\n');
  const { client, plan, digest } = await setup(remote);
  expect((await client.snapshot()).index.schemaVersion).toBe(1); expect(remote.writes).toBe(0);
  expect(plan.writes.find(w => w.path === '.gitcat/index.json')?.after).toContain('"schemaVersion": 2');
  await client.commit(plan, digest);
  expect((await client.snapshot()).index.schemaVersion).toBe(2); expect(remote.refWrites).toBe(1);
  remote.addFile('.gitcat/schema-version.json', '{"schemaVersion":1}\n');
  await expect(client.snapshot()).rejects.toThrow('version mismatch');
});


it.each([
  ['/git/refs', 'Resource not accessible by personal access token', 'auth_required', 'Contents: Read and write'],
  ['/pulls', 'Resource not accessible by personal access token', 'auth_required', 'Pull requests: Read and write'],
  ['/git/refs', 'Repository rule violations found', 'conflict', 'will not bypass'],
  ['/git/refs', 'SAML SSO authorization required', 'auth_required', 'SSO authorization'],
  ['/git/refs', 'You have exceeded a secondary rate limit', 'retryable', 'wait until the retry time'],
] as const)('403 diagnostics identify %s without exposing response content (%s)', async (path, message, kind, guidance) => {
  const client = new GitHub(destination, 'secret-token', async () => new Response(JSON.stringify({ message: message + ' secret-token private source text' }), { status: 403, headers: { 'X-GitHub-Request-Id': 'ABCD:1234' } }));
  try { await client.request(path, 'POST'); throw new Error('expected failure'); }
  catch (error) {
    expect(error).toBeInstanceOf(GitHubError);
    expect(error).toMatchObject({ status: 403, kind });
    const diagnostic = (error as Error).message;
    expect(diagnostic).toContain('Request: POST ' + path);
    expect(diagnostic).toContain(guidance);
    expect(diagnostic).toContain('ABCD:1234');
    expect(diagnostic).not.toContain('secret-token'); expect(diagnostic).not.toContain('private source text');
  }
});
