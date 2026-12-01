import { describe, expect, it } from 'vitest';
import detail from '../fixtures/leetcode-detail.json';
import { normalizeDetail, fetchAccepted, PendingVerdict, RejectedSubmission, submissionIdFromUrl } from '../../src/adapters/leetcode';
const context = { submissionId: '99901', accountKey: 'fixture-user', slug: 'two-sum', observedAt: '2026-11-27T00:00:00.000Z' };
describe('LeetCode exact submission adapter', () => {
  it('preserves immutable code, zeros, missing percentiles and native/frontend identities', () => {
    const s = normalizeDetail({ ...detail, question: { ...detail.question, questionId: '1603', questionFrontendId: '1480' } }, context);
    expect(s.submissionId).toBe('99901'); expect(s.problemKey).toBe('leetcode:1480'); expect(s.internalId).toBe('1603'); expect(s.runtimeMs).toBe(0); expect(s.runtimePercentile).toBeNull(); expect(s.code).toBe(detail.code);
  });
  it('never admits another account, problem, rejected or partial submission', () => {
    expect(() => normalizeDetail(detail, { ...context, accountKey: 'another' })).toThrow('another account');
    expect(() => normalizeDetail(detail, { ...context, slug: 'other' })).toThrow('does not match');
    expect(() => normalizeDetail({ ...detail, statusCode: 11 }, context)).toThrow(RejectedSubmission);
    expect(() => normalizeDetail({ ...detail, statusCode: null }, context)).toThrow(PendingVerdict);
    expect(() => normalizeDetail({ ...detail, code: '' }, context)).toThrow();
    expect(() => normalizeDetail({ ...detail, memoryPercentile: 101 }, context)).toThrow();
  });
  it('requests the exact ID and checks current account before reading source', async () => {
    const calls: Record<string, unknown>[] = [];
    const fetcher = (async (_url, options) => {
      const body = JSON.parse(String(options?.body)); calls.push(body);
      return new Response(JSON.stringify({ data: body.query.includes('userStatus') ? { userStatus: { isSignedIn: true, username: context.accountKey } } : { submissionDetails: detail } }));
    }) as typeof fetch;
    const s = await fetchAccepted(context, fetcher); expect(s.submissionId).toBe('99901'); expect(calls[1]?.variables).toEqual({ submissionId: 99901 });
    expect(JSON.stringify(calls)).not.toContain('latest');
  });
  it('handles supported detail URLs only', () => {
    expect(submissionIdFromUrl('https://leetcode.com/problems/two-sum/submissions/99901/')).toBe('99901');
    expect(submissionIdFromUrl('https://leetcode.com/submissions/detail/99901/')).toBe('99901');
    expect(submissionIdFromUrl('https://evil.example/submissions/99901/')).toBeNull();
  });
});

it('refuses a browser account switch while immutable source is being retrieved', async () => {
  let accountReads = 0;
  const fetcher = (async (_url, options) => {
    const body = JSON.parse(String(options?.body));
    return new Response(JSON.stringify({ data: body.query.includes('userStatus') ? { userStatus: { isSignedIn: true, username: ++accountReads === 1 ? 'fixture-user' : 'different-user' } } : { submissionDetails: detail } }));
  }) as typeof fetch;
  await expect(fetchAccepted(context, fetcher)).rejects.toThrow('account changed during capture');
});
it('shared adapter contract exposes only the independently implemented experimental provider', async () => {
  const { leetcodeAdapter } = await import('../../src/adapters/leetcode');
  const { platformAvailability } = await import('../../src/adapters/platform');
  expect(leetcodeAdapter.id).toBe('leetcode'); expect(leetcodeAdapter.version).toBeTruthy(); expect(leetcodeAdapter.normalize(detail, context).problemKey).toBe('leetcode:1');
  expect(platformAvailability).toEqual({ leetcode: 'experimental', codeforces: 'unavailable', codechef: 'unavailable', hackerrank: 'unavailable' });
  expect(() => leetcodeAdapter.normalize({ ...detail, statusCode: 11 }, context)).toThrow(RejectedSubmission);
});
