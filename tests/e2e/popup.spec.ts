import { test, expect } from './fixtures';
import fixture from '../fixtures/leetcode-detail.json' with { type: 'json' };

test('toolbar popup is a branded, keyboard-accessible cockpit and settings opens the actual settings page', async ({ page, context, extensionId }) => {
  await page.setViewportSize({ width: 400, height: 600 }); await page.goto(`chrome-extension://${extensionId}/popup.html`);
  expect(await page.evaluate(() => chrome.runtime.getManifest().action?.default_popup)).toBe('popup.html');
  await expect(page.getByRole('heading', { name: 'One solve. New momentum.' })).toBeVisible();
  await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByRole('list', { name: 'Last seven accepted days' }).getByRole('listitem')).toHaveCount(7);
  await expect(page.locator('.gauge-needle')).toHaveCSS('animation-name', /needle-enter|none/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByRole('button', { name: 'Open workspace' })).toBeInViewport();
  const difficulty = await page.locator('.popup-difficulty').boundingBox(), footer = await page.locator('footer').boundingBox();
  expect(difficulty!.y + difficulty!.height).toBeLessThanOrEqual(footer!.y);
  await page.screenshot({ path: 'test-results/popup-cockpit-dark.png' });
  const opened = context.waitForEvent('page');
  await page.getByRole('button', { name: 'Open settings', exact: true }).focus(); await page.keyboard.press('Enter');
  const settings = await opened; await settings.waitForLoadState();
  await expect(settings).toHaveURL(/page=Settings/); await expect(settings.getByRole('heading', { name: 'Your code. Your call.' })).toBeVisible();
});

test('speedometer modes use actual local data, persist targets and obey both reduced-motion settings', async ({ page, extensionId }) => {
  await page.setViewportSize({ width: 400, height: 600 }); await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await page.evaluate(async detail => {
    await chrome.runtime.sendMessage({ type: 'configure', config: { accountKey: 'fixture-user', timezone: 'UTC' } });
    for (const id of ['901', '902']) {
      const result = await chrome.runtime.sendMessage({ type: 'manual-import', submissionId: id, detail: { ...detail, timestamp: String(Math.floor(Date.now() / 1000)) }, consent: true });
      if (!result.ok) throw new Error(result.error);
    }
  }, fixture);
  await page.reload();
  const meter = page.getByRole('meter'); await expect(meter).toHaveAttribute('aria-valuenow', '1'); await expect(meter).toHaveAttribute('aria-valuemax', '3');
  await page.getByLabel('Daily target', { exact: true }).fill('15'); await page.getByLabel('Daily target', { exact: true }).press('Tab'); await expect(meter).toHaveAttribute('aria-valuemax', '15');
  await expect.poll(async () => page.evaluate(async () => (await chrome.runtime.sendMessage({ type: 'state' })).data.config.dailyGoal)).toBe(15);
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'configure', config: { dailyGoal: 101 } }))).ok).toBe(false);
  const previousNeedle = await page.locator('.gauge-needle').evaluate(e => getComputedStyle(e).transform);
  await page.getByLabel('Speedometer metric').selectOption('week');
  await expect.poll(() => page.locator('.gauge-needle').evaluate(e => getComputedStyle(e).transform)).not.toBe(previousNeedle); await expect(meter).toHaveAttribute('aria-valuenow', '1'); await expect(meter).toHaveAttribute('aria-valuemax', '7');
  await page.getByLabel('Speedometer metric').selectOption('sync'); await expect(meter).toHaveAttribute('aria-valuenow', '0'); await expect(meter).toHaveAttribute('aria-valuemax', '1');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await expect(page.locator('.gauge-needle')).toHaveCSS('animation-name', 'none'); await expect(page.locator('.gauge-needle')).toHaveCSS('transition-duration', '0s');
  await page.evaluate(() => chrome.runtime.sendMessage({ type: 'configure', config: { theme: 'light', reducedMotion: true } }));
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'light'); await expect(page.getByLabel('Daily target', { exact: true })).toHaveValue('15');
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await expect(page.locator('.gauge-needle')).toHaveCSS('animation-name', 'none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/popup-cockpit-light.png', fullPage: true });
});
