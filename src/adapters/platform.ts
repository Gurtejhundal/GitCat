import type { Platform, Submission } from '../core/domain';
export class PendingVerdict extends Error {}
export class RejectedSubmission extends Error {}
export interface PlatformAdapter<Context> {
  id: Platform; version: string;
  capabilities: { capture: boolean; history: boolean; metadata: boolean };
  normalize(raw: unknown, context: Context): Submission;
  fetchAccepted(context: Context, fetcher?: typeof fetch): Promise<Submission>;
}
export const platformAvailability: Record<Platform, 'experimental' | 'unavailable'> = {
  leetcode: 'experimental', codeforces: 'unavailable', codechef: 'unavailable', hackerrank: 'unavailable',
};
