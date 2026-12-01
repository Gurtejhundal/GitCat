import { classify } from '../core/classification';
import { eventKey } from '../core/dedupe';
import { invariant, sha256, type Item, type Plan, type Submission } from '../core/domain';
import { approvalDigest } from '../core/planner';
import { Store } from './storage';
export async function captureItem(submission: Submission, store: Store): Promise<Item> {
  const id = eventKey(submission);
  const existing = await store.get<Item>('items', id) ?? await store.get<Item>('history', id);
  if (existing) {
    invariant(existing.exactHash === await sha256(submission.code) && existing.submission.problemKey === submission.problemKey && existing.submission.language === submission.language, 'Immutable submission changed; capture refused');
    const restored = { ...existing, submission };
    if (!existing.submission.code) await store.put('items', restored);
    return restored;
  }
  const { classification, candidates } = classify(submission);
  const item: Item = {
    id, submission, exactHash: await sha256(submission.code), eolHash: await sha256(submission.code.replace(/\r\n?/g, '\n')),
    classification, candidates, state: 'review_pending', duplicateOf: null, approval: null, preview: null, previewDigest: null,
    attempts: 0, nextAttemptAt: 0, diagnostic: null,
  };
  await store.put('items', item); return item;
}
export async function approveItem(store: Store, id: string, digest: string): Promise<Item> {
  return store.update(id, item => {
    invariant(['review_pending', 'deferred', 'conflict'].includes(item.state) && item.preview && !item.duplicateOf, 'Submission cannot be approved in this state');
    invariant(item.preview.exactHash === item.exactHash, 'Preview source changed');
    // The caller recomputes this digest before entering the transaction; the immutable preview is compared atomically.
    invariant(digest === item.previewDigest, 'Preview changed; review again');
    return { ...item, approval: { plan: item.preview, digest, approvedAt: new Date().toISOString() }, state: 'queued', attempts: 0, nextAttemptAt: 0, diagnostic: null };
  });
}
export async function persistPreview(store: Store, id: string, plan: Plan): Promise<string> {
  const digest = await approvalDigest(plan);
  await store.update(id, item => {
    invariant(['review_pending', 'deferred', 'conflict', 'failed', 'auth_required', 'duplicate', 'synced', 'skipped'].includes(item.state), 'Submission is already queued');
    return { ...item, state: 'review_pending', approval: null, duplicateOf: null, preview: plan, previewDigest: digest, diagnostic: null };
  });
  return digest;
}
