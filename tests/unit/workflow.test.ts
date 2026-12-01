import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import detail from '../fixtures/leetcode-detail.json';
import { normalizeDetail } from '../../src/adapters/leetcode';
import { type Item, sha256 } from '../../src/core/domain';
import { captureItem, approveItem, persistPreview } from '../../src/services/inbox';
import { Store } from '../../src/services/storage';
import { approvalDigest, planSolution } from '../../src/core/planner';
import { findDuplicate } from '../../src/core/dedupe';
import { messageSource } from '../../src/core/security';
import { managedBlock, markdown } from '../../src/core/readme';
import { metrics } from '../../src/core/metrics';
import { scanLegacy } from '../../src/core/migration';
const submission = () => normalizeDetail(detail, { submissionId: '1', accountKey: 'fixture-user', slug: null, observedAt: '2026-11-27T00:00:00Z' });
export const destination = { id: 1, owner: 'fixture', repo: 'solutions', branch: 'main', visibility: 'private' as const };
export const snapshot = () => ({ head: 'a'.repeat(40), tree: 'b'.repeat(40), index: { schemaVersion: 1 as const, solutions: [] }, files: new Map<string, { sha: string; mode: string }>(), contents: new Map<string, string>() });
export async function makeItem(): Promise<Item> {
  const store = new Store('fixture-' + crypto.randomUUID());
  const item = await captureItem(submission(), store);
  item.classification.topicId = 'hashing'; item.classification.approachId = 'hash-map'; return item;
}
it('dedupes event identity across persisted worker instances without changing immutable source', async () => {
  const name = 'restart-' + crypto.randomUUID(); const store = new Store(name);
  await captureItem(submission(), store);
  const reopened = new Store(name); await captureItem(submission(), reopened);
  expect(await reopened.all('items')).toHaveLength(1);
  await expect(captureItem({ ...submission(), code: 'changed editor content' }, reopened)).rejects.toThrow('Immutable');
});
it('persists approval once; changed preview and double clicks cannot queue two jobs', async () => {
  const store = new Store('approval-' + crypto.randomUUID()), item = await makeItem(); await store.put('items', item);
  const plan = await planSolution(item, destination, snapshot(), { allowAppend: true, approveUnknown: false });
  const digest = await persistPreview(store, item.id, plan);
  await expect(approveItem(store, item.id, '0'.repeat(64))).rejects.toThrow('changed');
  await approveItem(store, item.id, digest);
  await expect(approveItem(store, item.id, digest)).rejects.toThrow('cannot be approved');
  expect((await store.all<Item>('items'))[0]?.state).toBe('queued');
  const changed = structuredClone(plan); changed.destination.branch = 'other';
  expect(await approvalDigest(changed)).not.toBe(digest);
  const codeChanged = structuredClone(plan); codeChanged.writes[0]!.after += ' ';
  expect(await approvalDigest(codeChanged)).not.toBe(digest);
  const rebase = { ...plan, baseHead: 'c'.repeat(40) }; expect(await approvalDigest(rebase)).toBe(digest);
});
it('separates exact implementations from events, languages and platforms', async () => {
  const a = await makeItem(), b = { ...a, id: 'other' };
  expect(findDuplicate(b, [a], [])).toBe(a.id);
  expect(findDuplicate({ ...b, submission: { ...b.submission, language: 'python3' } }, [a], [])).toBeNull();
  expect(findDuplicate({ ...b, submission: { ...b.submission, problemKey: 'codeforces:1:A' } }, [a], [])).toBeNull();
  expect(await sha256(a.submission.code)).toBe(a.exactHash);
});
it('page contexts never qualify as privileged UI', () => {
  const extensionId = 'abc';
  expect(messageSource({ id: extensionId, url: 'chrome-extension://abc/dashboard.html' }, extensionId)).toBe('ui');
  expect(messageSource({ id: extensionId, url: 'https://leetcode.com/problems/two-sum/', frameId: 0, tab: { id: 1, url: 'https://leetcode.com/problems/two-sum/' } }, extensionId)).toBe('leetcode');
  for (const sender of [{ id: 'evil', url: 'chrome-extension://abc/dashboard.html' }, { id: extensionId, url: 'https://evil.com', frameId: 0, tab: { id: 1 } }, { id: extensionId, url: 'https://leetcode.com', frameId: 1, tab: { id: 1 } }]) expect(() => messageSource(sender, extensionId)).toThrow();
});
describe('managed READMEs', () => {
  it('preserves user bytes around deterministic managed block', () => {
    const source = '# My notes\r\n\r\n<!-- gitcat:start -->\nold\n<!-- gitcat:end -->\nKeep <this>!';
    const first = managedBlock(source, 'new', false); expect(first.startsWith('# My notes\r\n\r\n')).toBe(true); expect(first.endsWith('\nKeep <this>!')).toBe(true); expect(managedBlock(first, 'new', false)).toBe(first);
  });
  it.each(['<!-- gitcat:start -->', '<!-- gitcat:end --><!-- gitcat:start -->', '<!-- gitcat:start --><!-- gitcat:end --><!-- gitcat:start --><!-- gitcat:end -->'])('halts malformed markers', s => expect(() => managedBlock(s, 'data', true)).toThrow());
  it('requires append consent and escapes injected markdown', () => {
    expect(() => managedBlock('# notes', 'data', false)).toThrow('Approve'); expect(markdown('<script>[x](evil)|')).toBe('&lt;script&gt;\\[x\\]\\(evil\\)\\|');
  });
});
it('computes timezone days, grace, DST, local/synced separation and all seven days', async () => {
  const item = await makeItem();
  const at = (time: string): Item => ({ ...item, submission: { ...item.submission, acceptedAt: time } });
  const result = metrics([at('2026-11-01T06:30:00Z'), at('2026-11-02T06:30:00Z')], [], 'America/New_York', new Date('2026-11-03T18:00:00Z'));
  expect(result.currentStreak).toBe(2); expect(result.longestStreak).toBe(2); expect(result.synced).toBe(0); expect(result.tracked).toBe(1); expect(result.activity).toHaveLength(7); expect(result.acceptanceRate).toBeNull();
  expect(metrics([at('2026-11-26T20:00:00Z')], [], 'Asia/Kolkata', new Date('2026-11-27T10:00:00Z')).currentStreak).toBe(1);
});
it('migration scan distinguishes padded IDs, internal ID mismatches, unknown slugs and bytes', async () => {
  const result = await scanLegacy([
    { path: '0136-single-number/a.cpp', code: 'a' }, { path: '136-single-number/a.cpp', code: 'a' },
    { path: '136-single-number/b.cpp', code: 'b' }, { path: '1603-running-sum-of-1d-array/a.cpp', code: 'c' }, { path: '1-unknown/a.cpp', code: 'd' },
  ]);
  expect(result.find(x => x.path === '136-single-number/a.cpp')?.status).toBe('duplicate-content');
  expect(result.find(x => x.path.endsWith('b.cpp'))?.status).toBe('verified-alias');
  expect(result.find(x => x.path.startsWith('1603'))?.status).toBe('needs-confirmation');
  expect(result.find(x => x.path.startsWith('1-'))?.status).toBe('unknown');
  expect(await scanLegacy([{ path: '0136-single-number/a.cpp', code: 'a' }])).toEqual(await scanLegacy([{ path: '0136-single-number/a.cpp', code: 'a' }]));
});

it('GitHub requests preserve the native global receiver and distinguish network failures from HTTP errors', async () => {
  const { GitHub } = await import('../../src/services/github');
  const client = new GitHub(destination, 'test', async function(this: unknown) { expect(this).toBe(globalThis); return new Response('{}'); });
  await expect(client.request('')).resolves.toEqual({});
  const offline = new GitHub(destination, 'test', async () => { throw new TypeError('Failed to fetch'); });
  await expect(offline.request('')).rejects.toMatchObject({ status: 0, kind: 'retryable' });
  await expect(offline.request('')).rejects.toThrow('No response received from GitHub');
  const timeout = new GitHub(destination, 'test', async () => { throw Object.assign(new Error('timeout'), { name: 'TimeoutError' }); });
  await expect(timeout.request('')).rejects.toThrow('did not respond within 25 seconds');
});

it('confirmation grants isolate the exact account, source tab, frame and expiry', async () => {
  const { confirmationAccess } = await import('../../src/core/security');
  const nonce = 'a'.repeat(36), now = Date.now(), grant = { itemId: 'own-item', accountKey: 'own-account', tabId: 7, expiresAt: now + 1000 };
  const sender = { id: 'extension', url: `chrome-extension://extension/confirmation.html?nonce=${nonce}`, frameId: 2, tab: { id: 7, url: 'https://leetcode.com/problems/two-sum/' } };
  expect(confirmationAccess(sender, 'extension', { [nonce]: grant }, 'own-account', now)).toBe(grant);
  for (const changed of [{ ...sender, id: 'other' }, { ...sender, frameId: 0 }, { ...sender, tab: { id: 8, url: sender.tab.url } }, { ...sender, url: 'https://leetcode.com/' }]) expect(() => confirmationAccess(changed, 'extension', { [nonce]: grant }, 'own-account', now)).toThrow();
  expect(() => confirmationAccess(sender, 'extension', { [nonce]: grant }, 'different-account', now)).toThrow('account/tab');
  expect(() => confirmationAccess(sender, 'extension', { [nonce]: grant }, 'own-account', now + 2000)).toThrow('expired');
  expect(() => confirmationAccess(sender, 'extension', {}, 'own-account', now)).toThrow();
});
