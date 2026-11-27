import { test, expect } from '@playwright/test';

test('approach paths, explicit consent, later/escape, and repeat protection', async ({ page }) => {
  const externalWrites: string[] = [];
  page.on('request', r => { if (r.method() !== 'GET') externalWrites.push(r.url()); });
  await page.goto('./');
  await page.getByRole('button', { name: /Brute force/ }).click();
  await expect(page.locator('#demo-path')).toHaveText('Arrays/LeetCode/0001-two-sum/brute-force.cpp');
  await page.getByRole('button', { name: 'Review this push' }).click();
  await expect(page.getByRole('button', { name: 'Simulate approval' })).toBeDisabled();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Later', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'Review this push' }).click();
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Skip this one' }).click();
  await expect(page.locator('#demo-status')).toContainText('Zero writes');
  await page.getByRole('button', { name: 'Review this push' }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Simulate approval' }).click();
  await expect(page.locator('#demo-status')).toContainText('No real GitHub write');
  await page.getByRole('button', { name: /Hash map/ }).click();
  await page.getByRole('button', { name: /Brute force/ }).click();
  await page.getByRole('button', { name: 'Review this push' }).click();
  await expect(page.locator('#demo-status')).toContainText('duplicate prevented');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: /Sort \+ two pointers/ }).click();
  await expect(page.locator('#demo-path')).toHaveText('Two-Pointers/LeetCode/0001-two-sum/sort-two-pointers.cpp');
  expect(externalWrites).toEqual([]);
});

test('Pages subpath assets, local fonts, reduced motion and responsive layout', async ({ page }) => {
  const broken: string[] = [], errors: string[] = [];
  page.on('response', r => { if (r.status() >= 400) broken.push(r.url()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('800 24px Bricolage') && document.fonts.check('400 16px Plex') && document.fonts.check('400 14px Mono'))).toBe(true);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1; }).map(e => ({ tag: e.tagName, class: e.className, right: e.getBoundingClientRect().right }))), `overflow at ${width}px`).toEqual([]);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await page.screenshot({ path: 'test-results-site/website-desktop.png' });
  await page.getByRole('button', { name: 'Copy GitCat clone command' }).click();
  await expect(page.locator('#copy-status')).toContainText(/copied|Copy this command/);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  const cover = await page.request.get('media/gitcat-motion.svg');
  expect(cover.ok()).toBe(true);
  expect(await cover.text()).toContain('prefers-reduced-motion');
  const still = await page.request.get('media/gitcat-static.svg');
  expect(await still.text()).not.toContain('animation:');
  expect(broken).toEqual([]); expect(errors).toEqual([]);
});
