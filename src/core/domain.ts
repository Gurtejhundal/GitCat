/* oxlint-disable no-control-regex -- Trust-boundary validators deliberately reject control characters. */
export type Platform = 'leetcode' | 'codeforces' | 'codechef' | 'hackerrank';
export interface Submission {
  platform: Platform; accountKey: string; submissionId: string; problemKey: string;
  frontendId: string; internalId: string | null; slug: string; title: string; url: string;
  language: string; code: string; verdict: 'accepted'; acceptedAt: string; observedAt: string;
  nativeDifficulty: string | null; nativeRating: number | null; tags: string[];
  runtimeMs: number | null; memoryBytes: number | null;
  runtimePercentile: number | null; memoryPercentile: number | null;
  provenance: 'submission-detail' | 'manual-declaration';
}
export interface Complexity {
  time: string | null; space: string | null;
  basis: 'user-confirmed' | 'rule-estimate' | 'unknown'; assumptions: string[];
}
export interface Classification {
  topicId: string; approachId: string; secondaryTopics: string[];
  confidence: 'high' | 'medium' | 'low'; evidence: string[];
  complexity: Complexity; classifierVersion: string;
}
export interface Candidate { topicId: string; approachId: string; time: string; space: string }
export interface ClassificationResult { classification: Classification; candidates: Candidate[] }
export interface Destination { id: number; owner: string; repo: string; branch: string; visibility: 'public' | 'private' }
export type State = 'review_pending' | 'skipped' | 'deferred' | 'duplicate' | 'approved' | 'queued' | 'committing' | 'synced' | 'retryable' | 'conflict' | 'auth_required' | 'failed';
export interface Write { path: string; before: string | null; after: string | null }
export interface Plan {
  operationId: string; itemId: string; exactHash: string; destination: Destination; baseHead: string;
  writes: Write[]; message: string; solution: Solution; warnings: string[];
  replaces?: string;
  changeMode?: 'variant' | 'update' | 'move';
}
export interface Approval { digest: string; plan: Plan; approvedAt: string }
export interface Item {
  id: string; submission: Submission; exactHash: string; eolHash: string;
  classification: Classification; candidates: Candidate[]; state: State; duplicateOf: string | null; duplicatePrevented?: boolean;
  approval: Approval | null; preview: Plan | null; previewDigest: string | null; attempts: number; nextAttemptAt: number; diagnostic: string | null;
}
export interface Solution {
  id: string; problemKey: string; platform: Platform; accountKey: string; submissionId: string;
  frontendId: string; slug: string; title: string; url: string; language: string; exactHash: string; blobSha1: string;
  topicId: string; approachId: string; path: string; complexity: Complexity;
  nativeDifficulty: string | null; nativeRating: number | null; acceptedAt: string | null; pushedAt: string;
  runtimeMs: number | null; memoryBytes: number | null; runtimePercentile: number | null; memoryPercentile: number | null;
  provenance: Submission['provenance'] | 'legacy-import'; operationId: string;
}
export interface SyncEvent { operationId: string; at: string; kind: 'solution' | 'migration' | 'update' | 'move' | 'reconcile' }
export interface RemoteIndex { schemaVersion: 1 | 2; solutions: Solution[]; activity?: SyncEvent[] }
export interface StreakGoal { target: number; startedOn: string; timezone: string; days: string[] }
export interface Config {
  leetcodeEnabled: boolean; accountKey: string; destination: Destination | null; timezone: string;
  theme: 'dark' | 'light'; reducedMotion: boolean; retentionDays: number; dailyGoal: number; topicTargets: Record<string, number>; streakGoals: Record<string, StreakGoal>;
}
export const defaultConfig: Config = {
  leetcodeEnabled: false, accountKey: '', destination: null, streakGoals: {}, topicTargets: {},
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, theme: 'dark', reducedMotion: false, retentionDays: 90, dailyGoal: 3,
};
export function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
export function object(value: unknown): Record<string, unknown> {
  invariant(value !== null && typeof value === 'object' && !Array.isArray(value), 'Expected an object');
  return value as Record<string, unknown>;
}
export function text(value: unknown, label: string, max = 500): string {
  invariant(typeof value === 'string' && value.length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value), `Invalid ${label}`);
  return value;
}
export async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(x => x.toString(16).padStart(2, '0')).join('');
}
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object') return '{' + Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, val]) => JSON.stringify(key) + ':' + canonical(val)).join(',') + '}';
  return JSON.stringify(value);
}
export function validateCode(code: unknown): string {
  invariant(typeof code === 'string' && code.trim() && code.length <= 512_000 && code.isWellFormed() && !code.includes('\0'), 'Code missing, too large, or invalid UTF-8');
  return code;
}

export async function gitBlobSha(code: string): Promise<string> {
  const bytes = new TextEncoder().encode(code), header = new TextEncoder().encode(`blob ${bytes.length}\0`);
  const data = new Uint8Array(header.length + bytes.length); data.set(header); data.set(bytes, header.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', data))].map(x => x.toString(16).padStart(2, '0')).join('');
}
