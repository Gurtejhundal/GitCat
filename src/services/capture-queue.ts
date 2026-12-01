import { invariant } from '../core/domain';
import { Store, type CaptureJob } from './storage';
export function captureState(job: CaptureJob, now = Date.now()): 'pending' | 'exhausted' | 'expired' {
  if ((job.expiresAt ?? Date.parse(job.observedAt) + 86_400_000) <= now) return 'expired';
  return job.attempts >= 10 ? 'exhausted' : 'pending';
}
export async function recoverCapture(store: Store, account: string, id: string, action: 'retry' | 'discard' | 'expire', now = Date.now()): Promise<void> {
  const job = await store.get<CaptureJob>('captures', id);
  invariant(job && job.accountKey === account, 'Capture outside selected account');
  if (action === 'discard') { await store.remove('captures', id); return; }
  if (action === 'expire') { await store.put('captures', { ...job, expiresAt: now, diagnostic: 'Expired by you; retry or discard when ready.' }); return; }
  invariant((await store.all<CaptureJob>('captures')).filter(j => j.accountKey === account && j.id !== id && captureState(j, now) === 'pending').length < 50, 'Active capture queue full; discard or expire a pending capture first');
  await store.put('captures', { ...job, attempts: 0, nextAttemptAt: 0, expiresAt: now + 86_400_000, diagnostic: null });
}
export function throttleCapture(previous: Record<string, number[]>, tabId: number, now = Date.now()): Record<string, number[]> {
  const recent = Object.fromEntries(Object.entries(previous).map(([key, times]) => [key, times.filter(at => at > now - 60_000)] as const).filter(([, times]) => times.length));
  const key = String(tabId), times = recent[key] ?? [];
  invariant(times.length < 20, 'Capture hints paused for this tab; wait a minute or reopen your own submission detail');
  invariant(key in recent || Object.keys(recent).length < 100, 'Too many capture tabs; wait a minute');
  return { ...recent, [key]: [...times, now] };
}
