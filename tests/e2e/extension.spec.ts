import { test, expect, installMock } from './fixtures';
import fixture from '../fixtures/leetcode-detail.json' with { type: 'json' };
import type { Item } from '../../src/core/domain';

async function state(page: import('@playwright/test').Page) {
  return page.evaluate(async () => {
    const response = await chrome.runtime.sendMessage({ type: 'state' });
    if (!response.ok) throw new Error(response.error); return response.data as { items: Item[]; connected: boolean; config: { leetcodeEnabled: boolean } };
  });
}
async function manual(page: import('@playwright/test').Page, submissionId = '101') {
  return page.evaluate(async ({ detail, submissionId }) => {
    const result = await chrome.runtime.sendMessage({ type: 'manual-import', submissionId, detail, consent: true });
    const state = await chrome.runtime.sendMessage({ type: 'state' });
    // These cases exercise review/recovery; dedicated popup tests exercise the first-goal prompt.
    if (result.ok && !state.data.config.streakGoals['fixture-user']) await chrome.runtime.sendMessage({ type: 'streak-goal', target: 7 });
    return result;
  }, { detail: fixture, submissionId });
}
async function configure(page: import('@playwright/test').Page) {
  const result = await page.evaluate(() => chrome.runtime.sendMessage({ type: 'configure', config: { accountKey: 'fixture-user' } }));
  expect(result.ok).toBe(true);
}
test('production extension loads with optional hosts, local fonts, and keyboard-safe empty states', async ({ page, extensionId }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.getByRole('heading', { name: 'Your next chapter. One quick setup.' })).toBeVisible();
  await expect(page.getByRole('meter')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Set up GitCat' })).toBeVisible();
  expect(await page.evaluate(() => chrome.runtime.getManifest().host_permissions)).toBeUndefined();
  expect(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('700 20px "Bricolage Grotesque"') && document.fonts.check('400 13px "IBM Plex Sans"'); })).toBe(true);
  await page.setViewportSize({ width: 720, height: 460 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= 720)).toBe(true);
  await page.screenshot({ path: 'test-results/popup-setup-dark.png' });
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await expect(page.getByRole('heading', { name: /A place for every/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Codeforces/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /CodeChef/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /HackerRank/ })).toBeDisabled();
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'configure', config: { theme: 'light' } }))).ok).toBe(true); await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 400, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= 400)).toBe(true);
  await page.screenshot({ path: 'test-results/dashboard-light-400.png', fullPage: true });
  expect(errors).toEqual([]);
});
test('skip, Escape, reload and duplicate imports never write; inbox survives worker restart', async ({ context, page, extensionId, worker }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await configure(page); await installMock(worker);
  expect((await manual(page)).ok).toBe(true); expect((await manual(page)).ok).toBe(true); expect((await state(page)).items).toHaveLength(1);
  await page.reload(); await page.getByRole('button', { name: /Two Sum/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).not.toBeVisible();
  expect((await state(page)).items[0]?.state).toBe('deferred');
  const id = (await state(page)).items[0]!.id;
  await page.evaluate(id => chrome.runtime.sendMessage({ type: 'reopen', id }), id); await page.reload();
  await page.getByRole('button', { name: /Two Sum/ }).click(); await page.getByRole('button', { name: 'Skip', exact: true }).click();
  expect((await state(page)).items[0]?.state).toBe('skipped');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  const session = await context.browser()!.newBrowserCDPSession(); const { targetInfos } = await session.send('Target.getTargets');
  const target = targetInfos.find(t => t.type === 'service_worker' && t.url.includes(extensionId))!;
  await session.send('Target.closeTarget', { targetId: target.targetId });
  await page.reload(); expect((await state(page)).items[0]?.state).toBe('skipped');
});
test.describe('with pre-granted fixture hosts', () => {
  test.use({ grantedHosts: true });
test('exact preview and explicit Push produce one verified commit; second event is a duplicate', async ({ page, extensionId, worker }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await configure(page); await installMock(worker);
  await page.getByRole('button', { name: 'Open settings', exact: true }).click();
  await page.getByLabel('Owner', { exact: true }).fill('fixture'); await page.getByLabel('Repository', { exact: true }).fill('solutions'); await page.getByLabel('Session token').fill('test-token');
  await page.getByRole('button', { name: 'Validate & connect' }).click(); await expect.poll(async () => (await state(page)).connected).toBe(true);
  expect((await manual(page)).ok).toBe(true); await page.getByRole('button', { name: '01 Overview' }).click(); await page.reload();
  await page.getByRole('button', { name: /Two Sum/ }).click();
  await expect(page.getByLabel('Primary topic')).toHaveValue('hashing');
  await page.getByRole('button', { name: 'Generate push preview' }).click(); await expect(page.getByText('files · one logical commit', { exact: false })).toBeVisible();
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await expect(page.getByRole('button', { name: 'Push exact changes' })).toBeDisabled();
  await page.getByLabel('I may publish').check(); await page.getByLabel('I reviewed the exact code').check();
  await page.getByRole('button', { name: 'Push exact changes' }).click();
  await expect.poll(async () => (await state(page)).items[0]?.state).toBe('synced');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { refs: number } }).mock.refs)).toBe(1);
  await page.getByRole('button', { name: 'Close review and keep for later' }).click();
  await manual(page, '102'); await page.reload(); await page.getByRole('button', { name: /Two Sum/ }).click(); await page.getByRole('button', { name: 'Generate push preview' }).click();
  await expect(page.getByText(/Exact implementation already exists/)).toBeVisible(); expect(await worker.evaluate(() => (globalThis as unknown as { mock: { refs: number } }).mock.refs)).toBe(1);
});
test('normal submit bridge correlates rapid submissions across tabs without latest-submission guessing', async ({ context, page, extensionId, worker }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await page.getByRole('button', { name: 'Open settings', exact: true }).click(); await page.getByLabel('LeetCode username').fill('fixture-user'); await page.getByRole('button', { name: 'Enable for this account' }).click();
  await expect.poll(async () => (await state(page)).config.leetcodeEnabled).toBe(true);
  let id = 300;
  await context.route('https://leetcode.com/**', route => {
    if (route.request().url().endsWith('/submit/')) return route.fulfill({ json: { submission_id: id++ } });
    return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body><button id="submit">Submit fixture</button><script>document.querySelector("button").onclick=()=>fetch("/problems/two-sum/submit/",{method:"POST"})</script></body></html>' });
  });
  const a = await context.newPage(), b = await context.newPage();
  await a.goto('https://leetcode.com/problems/two-sum/'); await b.goto('https://leetcode.com/problems/two-sum/');
  await a.getByRole('button', { name: 'Submit fixture' }).click(); await b.bringToFront(); await b.getByRole('button', { name: 'Submit fixture' }).click();
  await expect.poll(async () => (await state(page)).items.length).toBe(2);
  expect((await state(page)).items.map(i => i.submission.submissionId).sort()).toEqual(['300', '301']);
  expect((await state(page)).items.every(i => i.submission.code === fixture.code)).toBe(true);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { ids: number[] } }).mock.ids.sort())).toEqual([300, 301]);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
});

});

test.describe('unavailable local parser', () => {
  test.use({ parserUnavailable: true });
  test('keeps the inbox usable and falls back to explicit manual classification', async ({ page, extensionId }) => {
    await page.goto(`chrome-extension://${extensionId}/dashboard.html`);
    await expect(page.getByText(/C\+\+ parser unavailable/)).toBeVisible();
    await expect(page.getByText(/Java parser unavailable/)).toBeVisible();
    await configure(page); expect((await manual(page)).ok).toBe(true);
    expect((await state(page)).items[0]?.classification.topicId).toBe('uncategorized');
    expect((await state(page)).items[0]?.classification.complexity.basis).toBe('unknown');
  });
});
