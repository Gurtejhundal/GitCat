import 'fake-indexeddb/auto';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { GitHub, GitHubError } from '../../src/services/github';
import { planSolution, approvalDigest } from '../../src/core/planner';
import { captureItem } from '../../src/services/inbox';
import { Store } from '../../src/services/storage';
import { normalizeDetail } from '../../src/adapters/leetcode';
import fixture from '../fixtures/leetcode-detail.json';
const destination = { id: 123, owner: 'test', repo: 'solutions', branch: 'main', visibility: 'private' as const };
class Remote {
  sequence = 1; head: string; writes = 0; refWrites = 0; commitsCreated = 0;
  blobs = new Map<string, string>(); trees = new Map<string, Map<string, { sha: string; mode: string }>>();
  commits = new Map<string, { tree: string; parents: string[] }>();
  privateRepo = true; loseResponse = false; protectedBranch = false; rateLimited = false; raced = false; raceOnRef = false;
  constructor() { const tree = this.id(); this.trees.set(tree, new Map()); this.head = this.id(); this.commits.set(this.head, { tree, parents: [] }); }
  id(): string { return (this.sequence++).toString(16).padStart(40, '0'); }
  addFile(path: string, value: string): void {
    const old = this.commits.get(this.head)!, files = new Map(this.trees.get(old.tree)); const blob = createHash('sha1').update(`blob ${Buffer.byteLength(value)}\0${value}`).digest('hex'); this.blobs.set(blob, value); files.set(path, { sha: blob, mode: '100644' });
    const tree = this.id(); this.trees.set(tree, files); const head = this.id(); this.commits.set(head, { tree, parents: [this.head] }); this.head = head;
  }
  fetch: typeof fetch = async (input, options = {}) => {
    const url = new URL(String(input)), path = url.pathname.replace('/repos/test/solutions', ''), method = options.method ?? 'GET';
    const body = options.body ? JSON.parse(String(options.body)) : {};
    const response = (value: unknown, status = 200, headers = {}) => new Response(JSON.stringify(value), { status, headers });
    if (this.rateLimited) return response({}, 429, { 'Retry-After': '120' });
    if (method !== 'GET') this.writes++;
    if (path === '' && method === 'GET') return response({ id: destination.id, private: this.privateRepo, permissions: { push: true } });
    if (path.startsWith('/git/ref/heads/')) return response({ object: { sha: this.head } });
    if (path.startsWith('/git/commits/') && method === 'GET') return response({ tree: { sha: this.commits.get(path.split('/').at(-1)!)!.tree } });
    if (path.startsWith('/git/trees/') && method === 'GET') {
      const files = this.trees.get(path.split('/').at(-1)!)!;
      return response({ truncated: false, tree: [...files].map(([path, file]) => ({ path, ...file, type: 'blob' })) });
    }
    if (path.startsWith('/git/blobs/') && method === 'GET') {
      const content = this.blobs.get(path.split('/').at(-1)!)!;
      return response({ encoding: 'base64', size: Buffer.byteLength(content), content: Buffer.from(content).toString('base64') });
    }
    if (path === '/git/blobs' && method === 'POST') {
      const content = Buffer.from(body.content, 'base64').toString('utf8'); const sha = createHash('sha1').update(`blob ${Buffer.byteLength(content)}\0${content}`).digest('hex'); this.blobs.set(sha, content); return response({ sha }, 201);
    }
    if (path === '/git/trees' && method === 'POST') {
      const files = new Map(this.trees.get(body.base_tree));
      for (const entry of body.tree) files.set(entry.path, { sha: entry.sha, mode: entry.mode });
      const sha = this.id(); this.trees.set(sha, files); return response({ sha }, 201);
    }
    if (path === '/git/commits' && method === 'POST') {
      const sha = this.id(); this.commits.set(sha, { tree: body.tree, parents: body.parents }); this.commitsCreated++; return response({ sha }, 201);
    }
    if (path.startsWith('/git/refs/heads/') && method === 'PATCH') {
      expect(body.force).toBe(false);
      if (this.protectedBranch) return response({}, 403);
      if (this.raceOnRef && !this.raced) { this.raced = true; this.addFile('unrelated.txt', 'other work'); }
      if (!this.commits.get(body.sha)!.parents.includes(this.head)) return response({}, 422);
      this.head = body.sha; this.refWrites++;
      if (this.loseResponse) { this.loseResponse = false; throw new TypeError('connection lost after ref write'); }
      return response({ object: { sha: this.head } });
    }
    throw new Error(`Unexpected mock request ${method} ${path}`);
  };
}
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
  const remote = new Remote(); remote.addFile('.gitcat/schema-version.json', '{"schemaVersion":2}');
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
