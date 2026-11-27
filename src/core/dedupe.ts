import { type Item, type Submission, type Solution } from './domain';
export function implementationKey(value: Pick<Submission, 'problemKey' | 'language'> & { exactHash: string }): string {
  return JSON.stringify([value.problemKey, value.language, value.exactHash]);
}
export function eventKey(submission: Submission): string {
  return JSON.stringify([submission.platform, submission.accountKey, submission.submissionId]);
}
export function findDuplicate(item: Item, local: Item[], remote: Solution[]): string | null {
  return remote.find(s => implementationKey(s) === implementationKey({ ...item.submission, exactHash: item.exactHash }))?.path
    ?? local.find(s => s.id !== item.id && s.submission.accountKey === item.submission.accountKey && !['skipped', 'deferred', 'failed', 'duplicate'].includes(s.state) && implementationKey({ ...s.submission, exactHash: s.exactHash }) === implementationKey({ ...item.submission, exactHash: item.exactHash }))?.id ?? null;
}
export function variantPath(base: string, hash: string, occupied: string[]): string {
  const lower = new Set(occupied.map(path => path.toLowerCase()));
  if (!lower.has(base.toLowerCase())) return base;
  for (let size = 8; size <= hash.length; size += 4) {
    const path = base.replace(/(\.[^.]+)$/, `--${hash.slice(0, size)}$1`);
    if (!lower.has(path.toLowerCase())) return path;
  }
  throw new Error('Variant path collision');
}
