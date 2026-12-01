import { test, expect, installMock } from './fixtures';
test.use({ grantedHosts: true });
test('verified own submission opens an isolated card with an exact preview and explicit push; forged page hints cannot approve', async ({ page, context, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  expect((await page.evaluate(async () => {
    await chrome.runtime.sendMessage({ type: 'configure', config: { accountKey: 'fixture-user', leetcodeEnabled: true } });
    return chrome.runtime.sendMessage({ type: 'connect', token: 'test-token', destination: { owner: 'fixture', repo: 'solutions', branch: 'main' } });
  })).ok).toBe(true);
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('gitcat', 4); request.onsuccess = () => { const db = request.result, tx = db.transaction('captures', 'readwrite'); for (let n = 0; n < 50; n++) tx.objectStore('captures').put({ id: `exhausted-${n}`, accountKey: 'fixture-user', submissionId: String(9000 + n), slug: null, observedAt: new Date().toISOString(), attempts: 10, nextAttemptAt: 0, diagnostic: 'exhausted' }); tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => reject(tx.error); };
  }));
  await context.route('https://leetcode.com/**', route => route.request().url().endsWith('/submit/') ? route.fulfill({ json: { submission_id: 700 } }) : route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body><h1>Own coding fixture</h1><button onclick="fetch(\'/problems/two-sum/submit/\',{method:\'POST\'})">Submit own fixture</button></body></html>' }));
  const coding = await context.newPage(); await coding.setViewportSize({ width: 1280, height: 900 }); await coding.goto('https://leetcode.com/problems/two-sum/'); await coding.getByRole('button', { name: 'Submit own fixture' }).click();
  await expect.poll(() => coding.frames().filter(f => f.url().includes('/confirmation.html')).length).toBe(1);
  const frame = coding.frames().find(f => f.url().includes('/confirmation.html'))!;
  await expect(frame.getByRole('heading', { name: '1. Two Sum', exact: true })).toBeVisible();
  await expect(frame.getByText('hash-map', { exact: true })).toBeVisible();
  await expect(frame.getByText(/exact file changes/)).toBeVisible();
  await expect(frame.getByRole('button', { name: 'Push code', exact: true })).toBeDisabled();
  expect(await coding.evaluate(() => document.getElementById('gitcat-confirmation')?.shadowRoot)).toBeNull();
  await coding.evaluate(() => window.postMessage({ source: 'gitcat-approve', type: 'approve', publicationAllowed: true, secretsReviewed: true }, location.origin));
  expect((await frame.evaluate(() => chrome.runtime.sendMessage({ type: 'export' }))).ok).toBe(false);
  expect((await frame.evaluate(() => chrome.runtime.sendMessage({ type: 'approve', id: 'other-item', digest: 'forged', publicationAllowed: true, secretsReviewed: true }))).ok).toBe(false);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await coding.screenshot({ path: 'test-results/accepted-submission-card.png' });
  await frame.getByRole('button', { name: 'View changes', exact: true }).click();
  await frame.getByLabel('I may publish this solution').check(); await frame.getByLabel('I reviewed the exact code').check();
  await frame.getByRole('button', { name: 'Push code', exact: true }).click();
  await expect(frame.getByRole('status').filter({ hasText: 'Synced ✓' })).toBeVisible();
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { refs: number } }).mock.refs)).toBe(1);
  await frame.getByRole('button', { name: 'Close submission card' }).click();
  await expect.poll(() => coding.frames().filter(f => f.url().includes('/confirmation.html')).length).toBe(0);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { refs: number } }).mock.refs)).toBe(1);
});
