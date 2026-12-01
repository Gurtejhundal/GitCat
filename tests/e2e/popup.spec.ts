import { test, expect, installMock } from './fixtures';
import fixture from '../fixtures/leetcode-detail.json' with { type: 'json' };
import { readFile } from 'node:fs/promises';
test.use({ grantedHosts: true });
async function configure(page: import('@playwright/test').Page, worker: import('@playwright/test').Worker) {
  await installMock(worker);
  const result = await page.evaluate(async () => {
    await chrome.runtime.sendMessage({ type: 'configure', config: { accountKey: 'fixture-user', timezone: 'UTC', leetcodeEnabled: true } });
    return chrome.runtime.sendMessage({ type: 'connect', token: 'test-token', destination: { owner: 'fixture', repo: 'solutions', branch: 'main' } });
  }); expect(result.ok).toBe(true); await page.reload();
}
async function capture(page: import('@playwright/test').Page) {
  await page.evaluate(async detail => {
    for (const id of ['901', '902', '903']) {
      const result = await chrome.runtime.sendMessage({ type: 'manual-import', submissionId: id, detail: { ...detail, timestamp: String(Math.floor(Date.now() / 1000)), ...(id === '903' ? { question: { ...detail.question, questionFrontendId: '2', titleSlug: 'add-two-numbers', title: 'Add Two Numbers' } } : {}) }, consent: true });
      if (!result.ok) throw new Error(result.error);
    }
  }, fixture);
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'streak-goal', target: 30 }))).ok).toBe(true); await page.reload();
}
test('compact setup and keyboard navigation keep GitHub optional', async ({ page, context, extensionId }) => {
  await page.setViewportSize({ width: 400, height: 420 }); await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.locator('body')).toHaveCSS('width', '400px');
  await expect(page.getByRole('meter')).toHaveCount(0); await expect(page.getByRole('button', { name: 'Share card' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Your next chapter. One quick setup.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const opened = context.waitForEvent('page'); await page.getByRole('button', { name: 'Set up GitCat' }).focus(); await page.keyboard.press('Enter');
  const settings = await opened; await expect(settings).toHaveURL(/page=Settings/); await expect(settings.getByRole('heading', { name: 'Your code. Your call.' })).toBeVisible();
});
test('compact summary shows true progress without gauges and persists daily targets', async ({ page, worker, extensionId }) => {
  await page.setViewportSize({ width: 400, height: 560 }); await page.goto(`chrome-extension://${extensionId}/popup.html`); await configure(page, worker); await capture(page);
  const goal = page.getByRole('progressbar', { name: 'Streak commitment', exact: true }); await expect(goal).toHaveAttribute('aria-valuenow', '1'); await expect(goal).toHaveAttribute('aria-valuemax', '30');
  await expect(page.getByRole('meter', { name: 'Daily progress', exact: true })).toHaveAttribute('aria-valuenow', '2');
  await expect(page.getByRole('group', { name: 'Total problems solved', exact: true })).toContainText('2');
  await expect(page.locator('.instrument-dial')).toHaveCount(0);
  await page.getByLabel('Daily target', { exact: true }).fill('15'); await page.getByLabel('Daily target', { exact: true }).press('Tab');
  await expect(page.getByRole('meter', { name: 'Daily progress', exact: true })).toHaveAttribute('aria-valuemax', '15');
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'configure', config: { dailyGoal: 101 } }))).ok).toBe(false);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(await page.locator('footer').evaluate(e => e.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  await page.screenshot({ path: 'test-results/popup-compact-dark.png' });
  await page.evaluate(() => chrome.runtime.sendMessage({ type: 'disconnect' })); await expect(page.getByRole('button', { name: 'Reconnect GitHub' })).toBeVisible();
});
test('compact motion respects system and manual preferences in dark and light themes', async ({ page, worker, extensionId }) => {
  await page.setViewportSize({ width: 400, height: 560 }); await page.goto(`chrome-extension://${extensionId}/popup.html`); await configure(page, worker); await capture(page);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await expect(page.locator('.popup-overview')).toHaveCSS('animation-name', 'none');
  await page.evaluate(() => chrome.runtime.sendMessage({ type: 'configure', config: { theme: 'light', reducedMotion: true } })); await page.reload(); await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.popup-overview')).toHaveCSS('animation-name', 'none'); await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.screenshot({ path: 'test-results/popup-compact-light.png' });
});
test('share card previews editable public stats and downloads valid SVG/PNG without repository data or writes', async ({ page, worker, extensionId }) => {
  await page.setViewportSize({ width: 400, height: 560 }); await page.goto(`chrome-extension://${extensionId}/popup.html`); await configure(page, worker); await capture(page);
  await page.getByRole('button', { name: 'Share card', exact: false }).click(); await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('Display name', { exact: true }).fill('Coder <&>'); await expect(page.getByRole('img', { name: /Practice card for Coder/ })).toBeVisible();
  await expect.poll(() => page.locator('.share-preview').evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth)).toBe(1200);
  const svgDownload = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download SVG', exact: true }).click(); const svg = await readFile((await (await svgDownload).path())!, 'utf8');
  expect(svg).toContain('Coder &lt;&amp;&gt;'); expect(svg).toContain('2 unique problems recorded locally'); expect(svg).not.toContain('fixture/solutions'); expect(svg).not.toContain('test-token'); expect(svg).not.toContain(fixture.code);
  const pngDownload = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download PNG', exact: false }).click(); const png = await readFile((await (await pngDownload).path())!);
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a'); expect(png.readUInt32BE(16)).toBe(1200); expect(png.readUInt32BE(20)).toBe(675); expect(png.length).toBeGreaterThan(10_000);
  await expect(page.getByRole('heading', { name: 'Your practice card' })).toBeInViewport();
  expect(await page.getByRole('dialog').evaluate(e => e.scrollHeight <= e.clientHeight)).toBe(true);
  await page.screenshot({ path: 'test-results/share-card-preview.png' });
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).not.toBeVisible(); await expect(page.getByRole('button', { name: /Share card/ })).toBeFocused();
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
});


test('actual Chrome toolbar window opens at the intended width before and after setup', async ({ page, worker, context, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`);
  async function nativeSize(selector: string) {
    const session = await context.browser()!.newBrowserCDPSession();
    await worker.evaluate(() => chrome.action.openPopup());
    const target = (await session.send('Target.getTargets')).targetInfos.find(t => t.url === `chrome-extension://${extensionId}/popup.html`)!;
    expect(target).toBeTruthy();
    try {
      const { sessionId } = await session.send('Target.attachToTarget', { targetId: target.targetId, flatten: false });
      const value = new Promise<{ width: number; height: number; scrollWidth: number; meters: number; footerVisible: boolean }>((resolve, reject) => {
        const deadline = setTimeout(() => reject(new Error('Native popup inspection timed out')), 7000);
        session.on('Target.receivedMessageFromTarget', event => {
          const payload = JSON.parse(event.message);
          if (event.sessionId !== sessionId || payload.id !== 1) return;
          clearTimeout(deadline);
          if (payload.error || payload.result?.exceptionDetails) reject(new Error('Native popup evaluation failed'));
          else resolve(payload.result.result.value);
        });
      });
      const expression = `(async()=>{const end=Date.now()+5000;while(!document.querySelector(${JSON.stringify(selector)})&&Date.now()<end)await new Promise(r=>setTimeout(r,50));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,meters:document.querySelectorAll('[role="meter"]').length,footerVisible:!document.querySelector('footer')||document.querySelector('footer').getBoundingClientRect().bottom<=innerHeight}})()`;
      await session.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }) });
      return await value;
    } finally { await session.send('Target.closeTarget', { targetId: target.targetId }); await session.detach(); }
  }
  const setup = await nativeSize('.toolbar-setup'); expect(setup).toMatchObject({ width: 400, scrollWidth: 400, meters: 0, footerVisible: true }); expect(setup.height).toBeGreaterThanOrEqual(400); expect(setup.height).toBeLessThanOrEqual(450);
  await configure(page, worker);
  const configured = await nativeSize('.popup-overview');
  expect(configured.width).toBeGreaterThanOrEqual(380); expect(configured.width).toBeLessThanOrEqual(420); expect(configured.height).toBeLessThanOrEqual(600);
  expect(configured).toMatchObject({ scrollWidth: configured.width, meters: 1, footerVisible: true });
});

test('token-free setup continues locally, explains credentials, and offers a pledge only after a solve', async ({ page, context, extensionId }) => {
  const apiRequests: string[] = []; context.on('request', r => { if (r.url().startsWith('https://api.github.com/')) apiRequests.push(r.url()); });
  await page.goto(`chrome-extension://${extensionId}/dashboard.html?page=Settings`);
  await page.getByText('What is a session token? How do I get one?', { exact: true }).click();
  await expect(page.getByText('Only select repositories', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Session token (optional)', { exact: true })).not.toHaveAttribute('required', '');
  await page.getByRole('button', { name: 'Validate & connect' }).click();
  await expect(page.getByRole('alert')).toContainText('Paste a GitHub token');
  await page.getByLabel('LeetCode username', { exact: true }).fill('fixture-user');
  await page.getByRole('button', { name: 'Continue without GitHub', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A place for every approach.' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'streak-goal', target: 7 }))).ok).toBe(false);
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.getByRole('progressbar', { name: 'Streak commitment' })).toHaveCount(0);
  expect((await page.evaluate(detail => chrome.runtime.sendMessage({ type: 'manual-import', submissionId: '990', detail: { ...detail, timestamp: String(Math.floor(Date.now() / 1000)) }, consent: true }), fixture)).ok).toBe(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your first solve is in.' })).toBeVisible();
  for (const n of [7, 15, 30]) await expect(page.getByRole('button', { name: `${n} days`, exact: true })).toBeVisible();
  await page.getByRole('button', { name: '30 days', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('progressbar', { name: 'Streak commitment' })).toHaveAttribute('aria-valuenow', '1');
  await page.reload(); await expect(page.getByRole('progressbar', { name: 'Streak commitment' })).toHaveAttribute('aria-valuemax', '30');
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'streak-goal', target: 7 }))).ok).toBe(false);
  await page.evaluate(() => chrome.runtime.sendMessage({ type: 'configure', config: { accountKey: 'another-user' } })); await page.reload();
  await expect(page.getByRole('progressbar', { name: 'Streak commitment' })).toHaveCount(0);
  await page.evaluate(() => chrome.runtime.sendMessage({ type: 'configure', config: { accountKey: 'fixture-user' } })); await page.reload();
  await expect(page.getByRole('progressbar', { name: 'Streak commitment' })).toHaveAttribute('aria-valuemax', '30');
  const next = context.waitForEvent('page'); await page.getByRole('button', { name: 'Review inbox' }).click(); const review = await next;
  await expect(review.getByRole('button', { name: 'Generate push preview' })).toBeDisabled();
  await expect(review.getByRole('button', { name: 'Confirm classification', exact: true })).toBeEnabled();
  await review.getByRole('button', { name: 'Later', exact: true }).click();
  expect(apiRequests).toEqual([]);
});

test('a restored 30-day commitment completes on the next recorded day and asks for different values', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html?page=Settings`);
  await page.evaluate(async () => {
    const response = await chrome.runtime.sendMessage({ type: 'configure', config: { accountKey: 'fixture-user', timezone: 'UTC' } });
    const today = new Date().toISOString().slice(0, 10), date = (offset: number) => new Date(Date.parse(today + 'T12:00:00Z') + offset * 86400000).toISOString().slice(0, 10);
    // Simulate a persisted prior-month challenge, then use the normal capture/state/choice commands.
    await chrome.storage.local.set({ config: { ...response.data, streakGoals: { 'fixture-user': { target: 30, startedOn: date(-29), timezone: 'UTC', days: Array.from({ length: 29 }, (_, n) => date(n - 29)) } } } });
  });
  expect((await page.evaluate(detail => chrome.runtime.sendMessage({ type: 'manual-import', submissionId: '991', detail: { ...detail, timestamp: String(Math.floor(Date.now() / 1000)) }, consent: true }), fixture)).ok).toBe(true);
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.getByRole('heading', { name: '30 days. You did that.' })).toBeVisible();
  for (const n of [45, 60, 90]) await expect(page.getByRole('button', { name: `${n} days`, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '30 days', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '45 days', exact: true }).click();
  await expect(page.getByRole('progressbar', { name: 'Streak commitment' })).toHaveAttribute('aria-valuemax', '45');
  await expect(page.getByRole('progressbar', { name: 'Streak commitment' })).toHaveAttribute('aria-valuenow', '1');
  await page.reload(); await expect(page.getByRole('dialog')).toHaveCount(0);
  const saved = await page.evaluate(async () => (await chrome.runtime.sendMessage({ type: 'state' })).data.config.streakGoals['fixture-user']);
  expect(saved.target).toBe(45); expect(saved.days).toHaveLength(1);
});
