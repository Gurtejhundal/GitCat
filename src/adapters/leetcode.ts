/* oxlint-disable no-control-regex -- Trust-boundary validators deliberately reject control characters. */
import { invariant, object, text, validateCode, type Submission } from '../core/domain';
import { PendingVerdict, RejectedSubmission, type PlatformAdapter } from './platform';
export { PendingVerdict, RejectedSubmission } from './platform';
import { safeSegment } from '../core/paths';
export const adapterVersion = 'leetcode-detail-1';
export const capabilities = { capture: true, history: false, metadata: true } as const;
const numberOrNull = (value: unknown, max = Number.MAX_SAFE_INTEGER): number | null => {
  if (value === undefined || value === null) return null;
  invariant(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max, 'Invalid judge metric');
  return value;
};
export interface CaptureContext { submissionId: string; accountKey: string; slug: string | null; observedAt: string }
export function normalizeDetail(raw: unknown, context: CaptureContext): Submission {
  invariant(/^[1-9][0-9]{0,15}$/.test(context.submissionId) && Number.isSafeInteger(Number(context.submissionId)), 'Invalid submission ID');
  const detail = object(raw);
  if (detail.statusCode === null || detail.statusCode === undefined) throw new PendingVerdict('Submission is not terminal');
  if (detail.statusCode !== 10) throw new RejectedSubmission('Submission is not accepted');
  const user = object(detail.user), question = object(detail.question), lang = object(detail.lang);
  const username = text(user.username, 'submission account', 100);
  invariant(username === context.accountKey, 'Submission belongs to another account');
  const frontend = text(question.questionFrontendId, 'frontend ID', 80);
  invariant(!/[\u0000-\u001f/:\\]/.test(frontend), 'Invalid frontend identity');
  const frontendId = /^[0-9]+$/.test(frontend) ? BigInt(frontend).toString() : frontend;
  invariant(frontendId !== '0', 'Invalid frontend ID');
  const slug = safeSegment(text(question.titleSlug, 'problem slug', 160));
  invariant(!context.slug || slug === context.slug, 'Submission problem does not match observed problem');
  const timestamp = typeof detail.timestamp === 'string' && /^[0-9]+$/.test(detail.timestamp) ? Number(detail.timestamp) : detail.timestamp;
  invariant(typeof timestamp === 'number' && Number.isFinite(timestamp) && timestamp > 0 && timestamp * 1000 <= Date.now() + 300_000, 'Invalid accepted timestamp');
  const difficulty = question.difficulty ?? null;
  invariant(difficulty === null || ['Easy', 'Medium', 'Hard'].includes(String(difficulty)), 'Invalid difficulty');
  const tags = question.topicTags ?? [];
  invariant(Array.isArray(tags) && tags.length <= 100, 'Invalid topic tags');
  return {
    platform: 'leetcode', accountKey: username, submissionId: context.submissionId,
    problemKey: `leetcode:${frontendId}`, frontendId,
    internalId: question.questionId == null ? null : text(question.questionId, 'internal ID', 80),
    slug, title: text(question.title, 'problem title'), url: `https://leetcode.com/problems/${slug}/`,
    language: text(lang.name, 'language', 40).toLowerCase(), code: validateCode(detail.code), verdict: 'accepted',
    acceptedAt: new Date(timestamp * 1000).toISOString(), observedAt: context.observedAt,
    nativeDifficulty: difficulty as string | null, nativeRating: null,
    tags: tags.map(t => text(object(t).slug, 'tag', 100)),
    runtimeMs: numberOrNull(detail.runtime), memoryBytes: numberOrNull(detail.memory),
    runtimePercentile: numberOrNull(detail.runtimePercentile, 100), memoryPercentile: numberOrNull(detail.memoryPercentile, 100),
    provenance: 'submission-detail',
  };
}
export async function fetchAccepted(context: CaptureContext, fetcher: typeof fetch = fetch): Promise<Submission> {
  const query = async (query: string, variables: Record<string, unknown>) => {
    const response = await fetcher('https://leetcode.com/graphql/', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(20_000) });
    invariant(response.ok, `LeetCode returned HTTP ${response.status}; capture paused`);
    const payload = object(await response.json());
    invariant(!payload.errors, 'LeetCode schema unavailable; open submission details or use manual import');
    return object(payload.data);
  };
  const account = await query('query GitCatAccount { userStatus { isSignedIn username } }', {});
  const user = object(account.userStatus);
  invariant(user.isSignedIn === true && user.username === context.accountKey, 'LeetCode account changed or signed out');
  const payload = await query(`query GitCatSubmission($submissionId: Int!) {
    submissionDetails(submissionId: $submissionId) {
      code timestamp statusCode runtime memory runtimePercentile memoryPercentile
      user { username } lang { name }
      question { questionId questionFrontendId title titleSlug difficulty topicTags { slug } }
    }
  }`, { submissionId: Number(context.submissionId) });
  if (payload.submissionDetails === null) throw new PendingVerdict('Submission detail not available yet');
  const submission = normalizeDetail(payload.submissionDetails, context);
  const finalAccount = object((await query('query GitCatAccount { userStatus { isSignedIn username } }', {})).userStatus);
  invariant(finalAccount.isSignedIn === true && finalAccount.username === context.accountKey, 'LeetCode account changed during capture');
  return submission;
}
export function submissionIdFromUrl(url: string): string | null {
  const parsed = new URL(url);
  if (parsed.origin !== 'https://leetcode.com') return null;
  return parsed.pathname.match(/^\/(?:problems\/[a-z0-9-]+\/)?submissions\/(?:detail\/)?([1-9][0-9]*)\/?$/)?.[1] ?? null;
}

export const leetcodeAdapter: PlatformAdapter<CaptureContext> = { id: 'leetcode', version: adapterVersion, capabilities, normalize: normalizeDetail, fetchAccepted };
