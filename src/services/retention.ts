import { invariant, type Item } from '../core/domain';
import { Store } from './storage';
export async function pruneFinishedSources(store: Store, retentionDays: number, now = Date.now()): Promise<number> {
  invariant(Number.isInteger(retentionDays) && retentionDays >= 1 && retentionDays <= 3650, 'Invalid retention days');
  let count = 0;
  for (const item of await store.all<Item>('items')) if (['synced', 'skipped'].includes(item.state) && Date.parse(item.submission.observedAt) < now - retentionDays * 86_400_000) { await store.remove('items', item.id); count++; }
  return count;
}
