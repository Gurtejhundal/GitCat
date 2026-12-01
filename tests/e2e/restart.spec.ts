import { test, expect, chromium, type BrowserContext } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import fixture from '../fixtures/leetcode-detail.json' with { type: 'json' };
test('real browser restart preserves source/history/config and clears session credentials and frame grants', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'gitcat-restart-')), path = resolve('.output/chrome-mv3'), system = process.env.GITCAT_CHROME;
  let context: BrowserContext | undefined;
  async function launch() {
    const result = await chromium.launchPersistentContext(profile, { headless: true, ...(system ? { executablePath: system, ignoreDefaultArgs: ['--disable-extensions'] } : { channel: 'chromium' }), args: system ? ['--enable-unsafe-extension-debugging'] : [`--disable-extensions-except=${path}`, `--load-extension=${path}`] });
    if (system) { const session = await result.browser()!.newBrowserCDPSession(); await session.send('Extensions.loadUnpacked', { path }); }
    const worker = result.serviceWorkers()[0] ?? await result.waitForEvent('serviceworker'); return { context: result, id: new URL(worker.url()).hostname };
  }
  try {
    const first = await launch(); context = first.context; const page = await context.newPage(); await page.goto(`chrome-extension://${first.id}/dashboard.html`);
    const before = await page.evaluate(async detail => {
      await chrome.runtime.sendMessage({ type: 'configure', config: { accountKey: 'fixture-user' } });
      const imported = await chrome.runtime.sendMessage({ type: 'manual-import', submissionId: '987', detail, consent: true }); if (!imported.ok) throw new Error(imported.error);
      await chrome.storage.session.set({ token: 'fixture-session-credential', inlineGrants: { fixture: { itemId: imported.data.id, expiresAt: Date.now() + 10000 } } });
      return (await chrome.runtime.sendMessage({ type: 'view' })).data.stats;
    }, fixture);
    await context.close(); context = undefined;
    const second = await launch(); context = second.context; expect(second.id).toBe(first.id);
    const reopened = await context.newPage(); await reopened.goto(`chrome-extension://${second.id}/dashboard.html`);
    const after = await reopened.evaluate(async () => ({ view: (await chrome.runtime.sendMessage({ type: 'view' })).data, state: (await chrome.runtime.sendMessage({ type: 'state' })).data, secrets: await chrome.storage.session.get(['token', 'inlineGrants']) }));
    expect(after.view.config.accountKey).toBe('fixture-user'); expect(after.view.stats).toEqual(before); expect(after.state.items[0].submission.code).toBe(fixture.code); expect(after.view.items[0].submission.code).toBe(''); expect(after.view.connected).toBe(false); expect(after.secrets).toEqual({});
  } finally { await context?.close(); await rm(profile, { recursive: true, force: true }); }
});
