import { test, expect, installMock } from './fixtures';
test.use({ grantedHosts: true });
test('connection gives immediate loading, success and error feedback and accepts a pasted repository URL', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html?page=Settings`); await installMock(worker);
  await page.getByRole('button', { name: 'Validate & connect' }).click();
  await expect(page.locator('.connection-feedback')).toContainText('Paste a GitHub token');
  await page.getByLabel('Session token (optional)', { exact: true }).fill('test-token');
  await page.getByLabel('Owner', { exact: true }).fill('other');
  await page.getByLabel('Repository', { exact: true }).fill('https://github.com/fixture/solutions');
  await page.getByRole('button', { name: 'Validate & connect' }).click();
  await expect(page.locator('.connection-feedback')).toContainText('Owner does not match');
  await page.getByLabel('Owner', { exact: true }).fill('');
  await worker.evaluate(() => {
    const fetcher = globalThis.fetch;
    let release!: () => void; const pending = new Promise<void>(r => { release = r; });
    (globalThis as unknown as { releaseConnection: () => void }).releaseConnection = release;
    globalThis.fetch = async (input, init) => { if (String(input).startsWith('https://api.github.com/')) await pending; return fetcher(input, init); };
  });
  await page.getByRole('button', { name: 'Validate & connect' }).click();
  await expect(page.getByRole('button', { name: 'Checking connection…', exact: true })).toBeDisabled();
  await expect(page.locator('.github-connection')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('.connection-feedback')).toContainText('Checking token permissions, repository and branch');
  await expect(page.locator('.connection-feedback .loading-spinner')).toBeVisible();
  await page.screenshot({ path: 'test-results/github-connection-loading.png', fullPage: true });
  await expect(page.getByLabel('Owner', { exact: true })).toHaveValue('fixture');
  await expect(page.getByLabel('Repository', { exact: true })).toHaveValue('solutions');
  await worker.evaluate(() => (globalThis as unknown as { releaseConnection: () => void }).releaseConnection());
  await expect(page.locator('.connection-feedback')).toContainText('Connected to fixture/solutions · main. No files were changed.');
  await expect(page.locator('.github-connection')).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByLabel('Session token (optional)', { exact: true })).toHaveValue('');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await worker.evaluate(() => {
    const fetcher = globalThis.fetch;
    globalThis.fetch = (input, init) => String(input).startsWith('https://api.github.com/') ? Promise.resolve(new Response('{}', { status: 401 })) : fetcher(input, init);
  });
  await page.getByLabel('Session token (optional)', { exact: true }).fill('expired-token');
  await page.getByRole('button', { name: 'Update connection' }).click();
  await expect(page.locator('.connection-feedback[role="alert"]')).toContainText('GitHub HTTP 401');
  await expect(page.getByRole('button', { name: 'Connected ✓', exact: true })).toBeDisabled();
  await expect(page.getByLabel('Session token (optional)', { exact: true })).toHaveValue('');
  await page.reload(); await expect(page.getByRole('button', { name: 'Connected ✓', exact: true })).toBeDisabled();
  await page.getByLabel('Repository', { exact: true }).fill('another-repo'); await expect(page.getByRole('button', { name: 'Update connection', exact: true })).toBeEnabled();
});

test('capture actions give nearby progress, denial and persisted enabled/disabled feedback', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html?page=Settings`);
  await page.getByLabel('LeetCode username', { exact: true }).fill('fixture-user');
  await page.evaluate(() => { chrome.permissions.request = () => Promise.resolve(false); });
  await page.getByRole('button', { name: 'Enable for this account', exact: true }).click();
  await expect(page.locator('.capture-settings [role="alert"]')).toContainText('LeetCode access was not granted');
  await expect(page.locator('.global-error')).toHaveCount(0);
  await page.evaluate(() => { chrome.permissions.request = () => new Promise<boolean>(resolve => { (globalThis as unknown as { finishPermission: () => void }).finishPermission = () => resolve(true); }); });
  await page.getByRole('button', { name: 'Enable for this account', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Updating capture…' })).toBeDisabled();
  await expect(page.locator('.capture-settings .connection-feedback')).toContainText('Requesting LeetCode access');
  await page.evaluate(() => (globalThis as unknown as { finishPermission: () => void }).finishPermission());
  const enabled = page.getByRole('button', { name: 'Enabled for @fixture-user ✓', exact: true });
  await expect(enabled).toBeDisabled(); await expect(page.locator('.capture-settings .connection-feedback')).toContainText('Capture enabled for @fixture-user. Reload');
  await page.reload(); await expect(enabled).toBeDisabled();
  await page.getByRole('button', { name: 'Disable capture', exact: true }).click();
  await expect(page.locator('.capture-settings .connection-feedback')).toContainText('Capture disabled. Your saved submissions remain');
  await expect(page.getByRole('button', { name: 'Enable for this account', exact: true })).toBeEnabled();
});

test('GitHub connection uses native WorkerGlobalScope fetch with the correct receiver', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html?page=Settings`);
  await worker.evaluate(() => {
    const nativeFetch = globalThis.fetch;
    globalThis.fetch = new Proxy(nativeFetch, { apply(target, receiver, args) {
      if (!String(args[0]).startsWith('https://api.github.com/')) return Reflect.apply(target, receiver, args);
      const path = new URL(String(args[0])).pathname;
      const body = path === '/repos/fixture/solutions' ? { id: 1, private: true, permissions: { push: true } } : { object: { sha: '1'.repeat(40) } };
      // Retain native fetch's receiver checks; substitute only local metadata so no credential/request leaves the test.
      return Reflect.apply(target, receiver, ['data:application/json,' + encodeURIComponent(JSON.stringify(body))]);
    } });
  });
  const result = await page.evaluate(() => chrome.runtime.sendMessage({ type: 'connect', token: 'fixture-token', destination: { owner: 'fixture', repo: 'solutions', branch: 'main' } }));
  expect(result.ok, result.error).toBe(true); expect(result.data.id).toBe(1);
});

test('network failures stay beside the GitHub button while scrolled down and allow retry', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html?page=Settings`);
  await page.getByText('What is a session token? How do I get one?', { exact: true }).click();
  await expect(page.getByText('Add permissions', { exact: true })).toBeVisible();
  await expect(page.getByText('Administration is not required', { exact: true })).toBeVisible();
  await worker.evaluate(() => {
    const fetcher = globalThis.fetch;
    globalThis.fetch = (input, init) => String(input).startsWith('https://api.github.com/') ? Promise.reject(new TypeError('Failed to fetch')) : fetcher(input, init);
  });
  await page.getByLabel('Owner', { exact: true }).fill('fixture'); await page.getByLabel('Repository', { exact: true }).fill('solutions');
  await page.getByLabel('Session token (optional)', { exact: true }).fill('fixture-token');
  await page.getByRole('button', { name: 'Validate & connect' }).click();
  const feedback = page.locator('.github-connection [role="alert"]');
  await expect(feedback).toContainText('No response received from GitHub'); await expect(feedback).not.toContainText('HTTP 0');
  await expect(feedback).toBeInViewport(); await expect(page.locator('.global-error')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Validate & connect' })).toBeEnabled();
  await page.getByLabel('Timezone', { exact: true }).fill('invalid/timezone');
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await expect(page.locator('.global-error')).toBeInViewport(); await expect(page.locator('.global-error')).toHaveCSS('position', 'fixed');
});
