import { test, expect, installMock } from './fixtures';
import fixture from '../fixtures/leetcode-detail.json' with { type: 'json' };
import type { OperationJob } from '../../src/core/operations';
test.use({ grantedHosts: true });
async function jobs(page: import('@playwright/test').Page): Promise<OperationJob[]> {
  return page.evaluate(async () => (await chrome.runtime.sendMessage({ type: 'state' })).data.operations);
}
async function connect(page: import('@playwright/test').Page) {
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'configure', config: { accountKey: 'fixture-user' } }))).ok).toBe(true);
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'connect', token: 'test-token', destination: { owner: 'fixture', repo: 'solutions', branch: 'main' } }))).ok).toBe(true);
  await page.reload();
}
async function approve(page: import('@playwright/test').Page) {
  await page.getByLabel('I have permission to publish/migrate').check();
  await page.getByLabel('I reviewed every file').check();
  await page.getByRole('button', { name: 'Approve exact operation' }).click();
}
test('migration UI gates all writes, publishes a review branch/PR, and offers an exact rollback', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await worker.evaluate(() => {
    const s = (globalThis as unknown as { mock: { head: string; blobs: Record<string, string>; trees: Record<string, Record<string, { sha: string; mode: string }>>; commits: Record<string, { tree: string }> } }).mock;
    const hash = '3'.padStart(40, '0'); s.blobs[hash] = 'int singleNumber(vector<int>& nums) { int result=0; for(int n:nums) result^=n; return result; }';
    s.trees[s.commits[s.head]!.tree]!['0136-single-number/solution.cpp'] = { sha: hash, mode: '100644' };
  });
  await connect(page); await page.getByRole('button', { name: '05 Migration' }).click();
  await page.getByRole('button', { name: 'Scan selected branch' }).click();
  await page.getByLabel('Include this source').check();
  await expect(page.getByLabel('Primary topic')).toHaveValue('bit-manipulation');
  await expect(page.getByLabel('Approach ID', { exact: true })).toHaveValue('xor');
  await page.getByLabel('Primary topic').selectOption('bit-manipulation');
  await page.getByLabel('Approach ID', { exact: true }).fill('xor');
  await page.getByLabel('Review branch', { exact: true }).fill('gitcat/migration-fixture');
  await page.getByLabel('Also create a draft pull request').check();
  await page.getByRole('button', { name: 'Preview exact migration changes' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve exact operation' })).toBeDisabled();
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: /migration · review pending/ }).click();
  await approve(page); await expect.poll(async () => (await jobs(page))[0]?.state).toBe('synced');
  const published = (await jobs(page))[0]!; expect(published.prUrl).toBe('https://github.com/fixture/solutions/pull/1');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { head: string } }).mock.head)).toBe('1'.padStart(40, '0'));
  await page.getByRole('button', { name: 'Close operation review' }).click();
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'select-branch', branch: 'gitcat/migration-fixture' }))).ok).toBe(true);
  await page.getByRole('button', { name: 'Preview rollback' }).click();
  await expect(page.getByRole('heading', { name: 'Review rollback' })).toBeVisible();
  await approve(page); await expect.poll(async () => (await jobs(page)).find(j => j.plan.kind === 'rollback')?.state).toBe('synced');
  await page.getByRole('button', { name: 'Close operation review' }).click();
  await page.getByRole('button', { name: '04 Repository' }).click(); await page.getByRole('button', { name: 'Read repository' }).click();
  await expect(page.getByRole('heading', { name: '1 problems · 1 active solutions' })).toBeVisible();
  await page.getByRole('button', { name: /Bit-Manipulation\// }).click();
  await expect(page.getByRole('button', { name: /LeetCode\// })).toBeVisible();
});
test('empty repository initialization requires its own exact review and keeps solutions private until separately approved', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await worker.evaluate(() => { (globalThis as unknown as { mock: { branches: Record<string, string> } }).mock.branches = {}; });
  await connect(page); await page.getByRole('button', { name: 'Open settings', exact: true }).click();
  await page.getByRole('button', { name: 'Preview initial README' }).click();
  await expect(page.getByRole('heading', { name: 'Review initialize' })).toBeVisible();
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await approve(page); await expect.poll(async () => (await jobs(page))[0]?.state).toBe('synced');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { refs: number } }).mock.refs)).toBe(1);
  await page.getByRole('button', { name: 'Close operation review' }).click();
  await page.getByLabel('Reduce motion (in addition').check(); await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
});

test('a solution review branch needs fresh approval and dashboard views expose actual local data', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker); await connect(page);
  expect((await page.evaluate(detail => chrome.runtime.sendMessage({ type: 'manual-import', submissionId: '601', detail, consent: true }), fixture)).ok).toBe(true);
  await page.getByRole('button', { name: '01 Overview' }).click(); await page.reload();
  await page.getByRole('button', { name: 'Maybe later', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Accepted activity by date' }).getByRole('listitem')).toHaveCount(365);
  await expect(page.getByRole('heading', { name: 'Compare approaches', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Two Sum/ }).click();
  await page.getByText('Use a separate review branch / protected-branch alternative', { exact: true }).click();
  await page.getByLabel('Solution review branch').fill('gitcat/solution-fixture');
  await page.getByLabel('Include a draft pull request').check();
  await page.getByRole('button', { name: 'Preview branch operation' }).click();
  await expect(page.getByRole('heading', { name: 'Review solution', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve exact operation' })).toBeDisabled();
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await approve(page); await expect.poll(async () => (await jobs(page))[0]?.state).toBe('synced');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { head: string } }).mock.head)).toBe('1'.padStart(40, '0'));
});

test('generated activity snake animates real sync dates and respects reduced motion', async ({ page }) => {
  const { activitySvg } = await import('../../src/core/activity');
  const svg = activitySvg([{ operationId: 'a', at: '2026-11-27T12:00:00.000Z', kind: 'migration' }, { operationId: 'b', at: '2026-11-30T12:00:00.000Z', kind: 'solution' }], '2026-11-30T12:00:00.000Z');
  await page.setContent(svg);
  expect(await page.locator('parsererror').count()).toBe(0);
  await expect(page.locator('rect')).toHaveCount(366);
  const point = () => page.locator('circle').evaluate(e => { const m = (e as SVGGraphicsElement).getCTM()!; return [m.e, m.f]; });
  await page.locator('svg').evaluate(e => { (e as SVGSVGElement).pauseAnimations(); (e as SVGSVGElement).setCurrentTime(0); }); const start = await point();
  await page.locator('svg').evaluate(e => (e as SVGSVGElement).setCurrentTime(8)); expect(await point()).not.toEqual(start);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await expect(page.locator('.snake')).toHaveCSS('display', 'none');
});

test('large legacy repositories scan in pages and support explicit identities outside the catalogue', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await worker.evaluate(() => {
    const s = (globalThis as unknown as { mock: { head: string; blobs: Record<string, string>; trees: Record<string, Record<string, { sha: string; mode: string }>>; commits: Record<string, { tree: string }> } }).mock;
    const sha = '3'.padStart(40, '0'); s.blobs[sha] = 'int solve() { return 1; }';
    for (let n = 0; n < 51; n++) s.trees[s.commits[s.head]!.tree]![`old/solution-${String(n).padStart(2, '0')}.cpp`] = { sha, mode: '100644' };
  });
  await connect(page); await page.getByRole('button', { name: '05 Migration' }).click(); await page.getByRole('button', { name: 'Scan selected branch' }).click();
  await expect(page.getByLabel('Include this source')).toHaveCount(50); await page.getByRole('button', { name: 'Scan next 50 files', exact: false }).click();
  await expect(page.getByLabel('Include this source')).toHaveCount(1); await page.getByLabel('Include this source').check();
  await page.getByLabel('Verified problem').selectOption('manual');
  await page.getByLabel('Public frontend problem ID').fill('999999'); await page.getByLabel('Problem slug', { exact: true }).fill('confirmed-problem'); await page.getByLabel('Problem title', { exact: true }).fill('Confirmed problem');
  await page.getByRole('button', { name: 'Preview exact migration changes' }).click();
  await expect(page.getByRole('dialog')).toContainText('identity is user-confirmed');
  await expect(page.getByRole('dialog')).toContainText('.gitcat/activity.svg');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
});
