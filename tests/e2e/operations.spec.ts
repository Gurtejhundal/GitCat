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
  await page.getByRole('button', { name: /Approve exact operation|Approve & push migration|Approve remaining PR/ }).click();
}
test('migration UI gates all writes, publishes a review branch/PR, and offers an exact rollback', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await worker.evaluate(() => {
    const s = (globalThis as unknown as { mock: { head: string; blobs: Record<string, string>; trees: Record<string, Record<string, { sha: string; mode: string }>>; commits: Record<string, { tree: string }> } }).mock;
    const hash = '3'.padStart(40, '0'); s.blobs[hash] = 'int singleNumber(vector<int>& nums) { int result=0; for(int n:nums) result^=n; return result; }';
    s.trees[s.commits[s.head]!.tree]!['0136-single-number/solution.cpp'] = { sha: hash, mode: '100644' };
  });
  await connect(page); await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Organize', exact: true }).click();
  await page.getByRole('button', { name: 'Scan', exact: true }).click();
  await page.getByLabel('Include this source').check(); await page.getByText('Review identity & approach', { exact: true }).click();
  await expect(page.getByLabel('Primary topic')).toHaveValue('bit-manipulation');
  await expect(page.getByLabel('Approach ID', { exact: true })).toHaveValue('xor');
  await page.getByLabel('Primary topic').selectOption('bit-manipulation');
  await page.getByLabel('Approach ID', { exact: true }).fill('xor');
  await page.getByText('More options · branch, README, PR and dry run', { exact: true }).click();
  await page.getByLabel('Review branch', { exact: true }).fill('gitcat/migration-fixture');
  await page.getByLabel('Also create a draft pull request').check();
  await page.getByRole('button', { name: 'Review organized changes', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: /Approve exact operation|Approve & push migration|Approve remaining PR/ })).toBeDisabled();
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: /migration · review pending/ }).click();
  await approve(page); await expect.poll(async () => (await jobs(page))[0]?.state).toBe('synced');
  await expect(page.getByRole('heading', { name: 'Migration pushed', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Compare organized changes', exact: false })).toBeVisible();
  const published = (await jobs(page))[0]!; expect(published.prUrl).toBe('https://github.com/fixture/solutions/pull/1');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { head: string } }).mock.head)).toBe('1'.padStart(40, '0'));
  await page.getByRole('button', { name: 'Close operation review' }).click();
  expect((await page.evaluate(() => chrome.runtime.sendMessage({ type: 'select-branch', branch: 'gitcat/migration-fixture' }))).ok).toBe(true);
  await page.getByRole('button', { name: 'Preview rollback' }).click();
  await expect(page.getByRole('heading', { name: 'Review rollback' })).toBeVisible();
  await approve(page); await expect.poll(async () => (await jobs(page)).find(j => j.plan.kind === 'rollback')?.state).toBe('synced');
  await page.getByRole('button', { name: 'Close operation review' }).click();
  await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Read repository' }).click();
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
  await page.getByRole('button', { name: 'Maybe later', exact: true }).click(); await page.getByRole('button', { name: '01 Overview' }).click(); await page.reload();
  await page.getByRole('button', { name: 'Maybe later', exact: true }).click();
  await page.getByRole('button', { name: '04 Analytics' }).click();
  await expect(page.getByRole('list', { name: 'Accepted activity by date' }).getByRole('listitem')).toHaveCount(365);
  await expect(page.getByRole('heading', { name: 'Compare approaches', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '01 Overview' }).click();
  await page.getByRole('button', { name: /Two Sum/ }).click();
  await page.getByText('Use a separate review branch / protected-branch alternative', { exact: true }).click();
  await page.getByLabel('Solution review branch').fill('gitcat/solution-fixture');
  await page.getByLabel('Include a draft pull request').check();
  await page.getByRole('button', { name: 'Preview branch operation' }).click();
  await expect(page.getByRole('heading', { name: 'Review solution', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Approve exact operation|Approve & push migration|Approve remaining PR/ })).toBeDisabled();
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
  await connect(page); await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Organize', exact: true }).click(); await page.getByRole('button', { name: 'Scan', exact: true }).click();
  await expect(page.getByLabel('Include this source')).toHaveCount(50); await page.getByLabel('Select all sources on this page', { exact: true }).check(); await page.getByRole('button', { name: 'Scan next 50 files', exact: false }).click();
  await expect(page.getByLabel('Include this source')).toHaveCount(1); await expect(page.getByLabel('Select all sources on this page', { exact: true })).not.toBeChecked(); await page.getByLabel('Include this source').check(); await page.getByText('Review identity & approach', { exact: true }).click();
  await page.getByLabel('Verified problem').selectOption('manual');
  await page.getByLabel('Public frontend problem ID').fill('999999'); await page.getByLabel('Problem slug', { exact: true }).fill('confirmed-problem'); await page.getByLabel('Problem title', { exact: true }).fill('Confirmed problem');
  await page.getByRole('button', { name: 'Review organized changes', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('identity is user-confirmed');
  await expect(page.getByRole('dialog')).toContainText('approach is unverified');
  await expect(page.getByRole('dialog')).toContainText('.gitcat/activity.svg');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
});

test('scan groups actual sources, bulk selection is reversible, and unknown identities block push review', async ({ page, worker, extensionId }, testInfo) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await worker.evaluate(detail => {
    const s = (globalThis as unknown as { mock: { head: string; blobs: Record<string, string>; trees: Record<string, Record<string, { sha: string; mode: string }>>; commits: Record<string, { tree: string }> } }).mock;
    const tree = s.trees[s.commits[s.head]!.tree]!;
    s.blobs['9'.padStart(40, '0')] = '# My existing notes\nKeep these words exactly.\n'; tree['README.md'] = { sha: '9'.padStart(40, '0'), mode: '100644' };
    for (const [path, code, n] of [['0136-single-number/a.cpp', 'int singleNumber(vector<int>& nums) { int result=0; for(int n:nums) result^=n; return result; }', '3'], ['1-two-sum/b.cpp', detail.code, '4'], ['1-two-sum/pairs.cpp', 'class Solution { public: vector<int> twoSum(vector<int>& nums, int target) { for(int i=0;i<nums.size();i++){ for(int j=i+1;j<nums.size();j++){ if(nums[i]+nums[j]==target) return {i,j}; } } return {}; } };', '6'], ['old/unknown.cpp', 'int solve() { return 1; }', '5']]) {
      const sha = n!.padStart(40, '0'); s.blobs[sha] = code!; tree[path!] = { sha, mode: '100644' };
    }
    const fetcher = globalThis.fetch; let release!: () => void; const pending = new Promise<void>(resolve => { release = resolve; });
    (globalThis as unknown as { finishScan: () => void }).finishScan = release;
    globalThis.fetch = async (input, init) => { if (String(input).includes('/git/blobs/')) await pending; return fetcher(input, init); };
  }, fixture);
  await connect(page); await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Organize', exact: true }).click();
  await page.getByRole('button', { name: 'Scan', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Scanning…', exact: true })).toBeDisabled();
  await expect(page.locator('.migration-status')).toContainText('Reading repository files');
  await expect(page.locator('.orbit-reading')).toBeVisible();
  await expect(page.locator('.orbit-counter')).toHaveText('SCAN');
  await expect(page.locator('.orbit-source-cloud')).toHaveCSS('animation-name', 'orbit-turn');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await worker.evaluate(() => (globalThis as unknown as { finishScan: () => void }).finishScan());
  await expect(page.getByRole('list', { name: 'Proposed topic groups' })).toContainText('Bit-Manipulation');
  await expect(page.getByRole('list', { name: 'Proposed topic groups' })).toContainText('Approach needs review');
  await expect(page.locator('.orbit-counter')).toHaveText('4');
  await expect(page.getByRole('list', { name: 'Category folder destinations' })).toContainText('Bit-Manipulation');
  await expect(page.getByRole('list', { name: 'Category folder destinations' })).toContainText('Hashing');
  await expect(page.getByRole('list', { name: 'Category folder destinations' })).toContainText('Arrays');
  await expect(page.getByRole('list', { name: 'Category folder destinations' })).not.toContainText('Single Number');
  await page.locator('.organizer-orbit').screenshot({ path: testInfo.outputPath('organizer-orbit.png') });
  const travel = page.locator('.orbit-travel-file').first();
  const positions = await travel.evaluate(e => {
    const animation = e.getAnimations()[0]!; animation.pause(); animation.currentTime = 650;
    const first = getComputedStyle(e).transform; animation.currentTime = 1900;
    return [first, getComputedStyle(e).transform];
  }); expect(positions[0]).not.toBe(positions[1]);
  const all = page.getByLabel('Select all sources on this page', { exact: true });
  await all.check(); for (const source of await page.getByLabel('Include this source').all()) await expect(source).toBeChecked();
  await expect(page.getByRole('button', { name: 'Review organized changes', exact: true })).toBeDisabled();
  await page.getByLabel('Include this source').first().uncheck(); expect(await all.evaluate((e: HTMLInputElement) => e.indeterminate)).toBe(true);
  await page.getByRole('button', { name: 'Clear selection', exact: true }).click();
  for (const source of await page.getByLabel('Include this source').all()) await expect(source).not.toBeChecked();
  await all.check(); await page.locator('section.panel').filter({ has: page.getByRole('heading', { name: 'old/unknown.cpp', exact: true }) }).getByLabel('Include this source').uncheck();
  await expect(page.getByRole('button', { name: 'Review organized changes', exact: true })).toBeEnabled();
  await page.setViewportSize({ width: 400, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const deletion of await page.getByLabel('Remove this original only').all()) await expect(deletion).not.toBeChecked();
  await page.getByRole('button', { name: 'Review organized changes', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Bit-Manipulation/LeetCode/0136-single-number');
  await page.getByRole('dialog').getByText('Animated category map', { exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('list', { name: 'Category folder destinations' })).toContainText('Arrays');
  await expect(page.getByRole('dialog').getByRole('list', { name: 'Category folder destinations' })).toContainText('Hashing');
  await expect(page.getByRole('button', { name: 'Approve & push migration', exact: true })).toBeDisabled();
  const reviewed = (await jobs(page))[0]!.plan;
  expect(reviewed.writes.every(w => w.after !== null)).toBe(true);
  expect(reviewed.writes.find(w => w.path === 'README.md')?.after).toContain('# My existing notes\nKeep these words exactly.\n');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await page.keyboard.press('Escape'); expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await expect(page.locator('.migration-group').first()).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.orbit-travel-file').first()).toHaveCSS('display', 'none');
  await expect(page.locator('.orbit-source-cloud')).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => { document.documentElement.dataset.reducedMotion = 'true'; });
  await expect(page.locator('.orbit-travel-file').first()).toHaveCSS('display', 'none');
  const previousBranch = await page.getByLabel('Review branch', { exact: true }).inputValue();
  await page.getByRole('button', { name: 'Scan', exact: true }).click();
  await expect(page.getByLabel('Review branch', { exact: true })).not.toHaveValue(previousBranch);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
});

test('a denied migration write pauses the orbit and guides fresh access without changing main', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await worker.evaluate(() => {
    const s = (globalThis as unknown as { mock: { head: string; blobs: Record<string, string>; trees: Record<string, Record<string, { sha: string; mode: string }>>; commits: Record<string, { tree: string }> } }).mock;
    const hash = '3'.padStart(40, '0'); s.blobs[hash] = 'int singleNumber(vector<int>& nums) { int result=0; for(int n:nums) result^=n; return result; }';
    s.trees[s.commits[s.head]!.tree]!['0136-single-number/solution.cpp'] = { sha: hash, mode: '100644' };
    const fetcher = globalThis.fetch;
    globalThis.fetch = async (input, init) => String(input).endsWith('/git/refs') && init?.method === 'POST' ? new Response(JSON.stringify({ message: 'Resource not accessible by personal access token' }), { status: 403 }) : fetcher(input, init);
  });
  await connect(page); await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Organize', exact: true }).click();
  await page.getByRole('button', { name: 'Scan', exact: true }).click();
  await page.getByLabel('Select all sources on this page', { exact: true }).check();
  await page.getByRole('button', { name: 'Review organized changes', exact: true }).click();
  await approve(page); await expect.poll(async () => (await jobs(page))[0]?.state).toBe('auth_required');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('alert')).toContainText('Request: POST /git/refs');
  await expect(dialog.getByRole('alert')).toContainText('Contents: Read and write');
  await dialog.getByText('Animated category map', { exact: true }).click();
  await expect(dialog.locator('.orbit-blocked')).toBeVisible();
  await expect(dialog.locator('.orbit-source-cloud')).toHaveCSS('animation-name', 'none');
  await expect(dialog.getByRole('button', { name: 'Retry approved operation' })).toHaveCount(0);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { head: string; writes: number } }).mock)).toMatchObject({ head: '1'.padStart(40, '0'), writes: 0 });
  await dialog.getByRole('button', { name: 'Fix GitHub access' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'GitHub connection · optional' })).toBeVisible();
});

test('nineteen legacy sources populate eight approach categories instead of Uncategorized', async ({ page, worker, extensionId }) => {
  const { programs, cppProgram, javaKadane } = await import('../fixtures/structural-programs');
  const rows = programs.map(([key, slug, , , body]) => ({ path: `${key}-${slug}/solution.cpp`, code: cppProgram(body) }));
  rows.push({ path: '0136-single-number/second.cpp', code: '// distinct exact bytes\n' + cppProgram(programs[1][4]) });
  rows.push({ path: '53-maximum-subarray/solution.java', code: javaKadane });
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await worker.evaluate(rows => {
    const s = (globalThis as unknown as { mock: { head: string; blobs: Record<string, string>; trees: Record<string, Record<string, { sha: string; mode: string }>>; commits: Record<string, { tree: string }> } }).mock;
    rows.forEach((row, n) => { const sha = String(300 + n).padStart(40, '0'); s.blobs[sha] = row.code; s.trees[s.commits[s.head]!.tree]![row.path] = { sha, mode: '100644' }; });
  }, rows);
  await connect(page); await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Organize', exact: true }).click(); await page.getByRole('button', { name: 'Scan', exact: true }).click();
  await expect(page.locator('.orbit-counter')).toHaveText('19');
  const legend = page.getByRole('list', { name: 'Category folder destinations' });
  await expect(legend.getByRole('listitem')).toHaveCount(8);
  for (const [category, count] of [['Arrays', '8'], ['Sorting', '2'], ['Bit-Manipulation', '2'], ['Two-Pointers', '2'], ['Dynamic-Programming', '2'], ['Strings', '1'], ['Prefix-Sum', '1'], ['Trees', '1']]) {
    const item = legend.getByRole('listitem').filter({ has: page.getByText(category!, { exact: true }) }); await expect(item.locator('strong')).toHaveText(count!);
  }
  await expect(legend).not.toContainText('Uncategorized');
  await page.getByLabel('Select all sources on this page', { exact: true }).check();
  await page.getByRole('button', { name: 'Review organized changes', exact: true }).click();
  const dialog = page.getByRole('dialog'); await dialog.getByText('Animated category map', { exact: true }).click(); await expect(dialog.locator('.orbit-counter')).toHaveText('19');
  await expect(dialog).toContainText('Prefix-Sum/LeetCode/1480-running-sum-of-1d-array/output-prefix.cpp');
  await expect(dialog).toContainText('Dynamic-Programming/LeetCode/0053-maximum-subarray/kadane.java');
  await expect(dialog).not.toContainText('Uncategorized/');
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
});


for (const needsPr of [false, true]) test(`read-only recovery of an old false conflict preserves the published commit; PR=${needsPr}`, async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await worker.evaluate(needsPr => {
    const s = (globalThis as unknown as { mock: { head: string; blobs: Record<string, string>; trees: Record<string, Record<string, { sha: string; mode: string }>>; commits: Record<string, { tree: string }> } }).mock;
    const sha = '3'.padStart(40, '0'); s.blobs[sha] = 'int singleNumber(vector<int>& nums) { int r=0; for(int n:nums) r^=n; return r; }';
    s.trees[s.commits[s.head]!.tree]!['136-single-number/a.cpp'] = { sha, mode: '100644' };
    if (needsPr) { const fetcher = globalThis.fetch; let denied = false; globalThis.fetch = async (input, init) => { if (String(input).endsWith('/pulls') && init?.method === 'POST' && !denied) { denied = true; return new Response('{}', { status: 403 }); } return fetcher(input, init); }; }
  }, needsPr);
  await connect(page); await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Organize', exact: true }).click(); await page.getByRole('button', { name: 'Scan', exact: true }).click();
  await page.getByLabel('Select all sources on this page', { exact: true }).check();
  if (needsPr) { await page.getByText('More options · branch, README, PR and dry run', { exact: true }).click(); await page.getByLabel('Also create a draft pull request').check(); }
  await page.getByRole('button', { name: 'Review organized changes', exact: true }).click(); await approve(page);
  await expect.poll(async () => (await jobs(page))[0]?.state).toBe(needsPr ? 'pr_pending' : 'synced');
  const original = (await jobs(page))[0]!;
  await worker.evaluate(async id => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('gitcat', 4); request.onerror = () => reject(request.error);
      request.onsuccess = () => { const db = request.result, tx = db.transaction(['operations', 'operation-heads'], 'readwrite'), store = tx.objectStore('operations'), get = store.get(id);
        get.onsuccess = () => { const changed = { ...get.result, state: 'conflict', commitSha: null, diagnostic: 'Operation after bytes changed: Bit-Manipulation/LeetCode/0136-single-number/xor.cpp; review again' }; store.put(changed); tx.objectStore('operation-heads').put({ ...changed, plan: { ...changed.plan, writes: [] } }); };
        tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => reject(tx.error);
      };
    });
  }, original.id);
  await page.reload(); await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Organize', exact: true }).click(); await page.getByRole('button', { name: /migration · conflict/ }).click();
  const writes = await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes);
  await page.getByRole('dialog').getByRole('button', { name: 'Verify published files' }).click();
  await expect.poll(async () => (await jobs(page))[0]?.commitSha).toBe(original.commitSha);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(writes);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { head: string; refs: number } }).mock)).toMatchObject({ head: '1'.padStart(40, '0'), refs: 1 });
  if (needsPr) {
    expect((await jobs(page))[0]?.approvedAt).toBeNull();
    const dialog = page.getByRole('dialog'); await expect(dialog.getByRole('button', { name: 'Retry approved operation' })).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Review remaining PR step' }).click();
    await expect(dialog.getByRole('button', { name: 'Approve remaining PR' })).toBeDisabled();
    await approve(page); await expect.poll(async () => (await jobs(page))[0]?.state).toBe('synced');
    expect(await worker.evaluate(() => (globalThis as unknown as { mock: { refs: number } }).mock.refs)).toBe(1);
  } else await expect(page.getByRole('heading', { name: 'Migration pushed' })).toBeVisible();
});


test('clean review filters exact deletions, archives legacy notes and stays usable on narrow screens', async ({ page, worker, extensionId }, testInfo) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker);
  await worker.evaluate(() => {
    const s = (globalThis as unknown as { mock: { head: string; blobs: Record<string, string>; trees: Record<string, Record<string, { sha: string; mode: string }>>; commits: Record<string, { tree: string }> } }).mock;
    const tree = s.trees[s.commits[s.head]!.tree]!;
    for (const [n, path, code] of [['3', '0136-single-number/solution.cpp', 'int singleNumber(vector<int>& nums) { int result=0; for(int n:nums) result^=n; return result; }'], ['4', '0136-single-number/README.md', '# Old notes\nKeep this explanation.']]) {
      const sha = n!.padStart(40, '0'); s.blobs[sha] = code!; tree[path!] = { sha, mode: '100644' };
    }
  });
  await connect(page); await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Organize', exact: true }).click(); await page.getByRole('button', { name: 'Scan', exact: true }).click();
  await page.getByLabel('Select all sources on this page', { exact: true }).check();
  await expect(page.getByLabel('Move selected originals')).not.toBeChecked(); await page.getByLabel('Move selected originals').check();
  await page.getByRole('button', { name: 'Review organized changes', exact: true }).click();
  const dialog = page.getByRole('dialog'); await expect(dialog.locator('.operation-overview')).toContainText('2 removed');
  await expect(dialog.locator('.organizer-orbit')).not.toBeVisible();
  await dialog.getByLabel('Show changes').selectOption('Delete'); await expect(dialog.locator('.change-files button')).toHaveCount(2);
  await dialog.locator('.change-files button').filter({ hasText: 'README.md' }).click();
  await expect(dialog.locator('.change-detail')).toContainText('Keep this explanation.'); await expect(dialog.locator('.change-detail')).toContainText('(deleted file)');
  await dialog.getByLabel('Show changes').selectOption('all'); await dialog.getByLabel('Find a file').fill('legacy-notes');
  await expect(dialog.locator('.change-files button')).toHaveCount(1); await expect(dialog.locator('.change-detail')).toContainText('Keep this explanation.');
  await dialog.getByLabel('Find a file').fill('');
  await expect(dialog.getByRole('button', { name: 'Approve & push migration' })).toBeDisabled();
  await page.setViewportSize({ width: 1280, height: 900 }); await dialog.locator('.review-body').evaluate(e => { e.scrollTop = 0; }); await dialog.screenshot({ path: testInfo.outputPath('clean-operation-review.png') });
  await page.setViewportSize({ width: 400, height: 800 }); expect(await dialog.evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true);
  await dialog.locator('.review-body').evaluate(e => { e.scrollTop = e.scrollHeight; }); await expect(dialog.getByRole('heading', { name: 'Review migration', exact: true })).toBeVisible(); await expect(dialog.getByRole('button', { name: 'Approve & push migration' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' }); await expect(dialog.locator('.operation-overview')).toHaveCSS('animation-name', 'none');
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  await dialog.getByLabel('Show changes').selectOption('Delete'); await expect(dialog.locator('.change-files button')).toHaveCount(2);
  expect(await worker.evaluate(() => (globalThis as unknown as { mock: { writes: number } }).mock.writes)).toBe(0);
  const plan = (await jobs(page))[0]!.plan;
  expect(plan.writes.find(w => w.path === '.gitcat/legacy-notes/0136-single-number/README.md')?.after).toBe('# Old notes\nKeep this explanation.');
  await page.keyboard.press('Escape'); await expect(dialog).not.toBeVisible();
});

test('external edits reconcile without source writes and closing an approved operation preserves its exact approval', async ({ page, worker, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dashboard.html`); await installMock(worker); await connect(page);
  const imported = await page.evaluate(detail => chrome.runtime.sendMessage({ type: 'manual-import', submissionId: '861', detail, consent: true }), fixture);
  const id = imported.data.id;
  expect((await page.evaluate(id => chrome.runtime.sendMessage({ type: 'preview', id, allowAppend: true }), id)).ok).toBe(true);
  const item = (await page.evaluate(() => chrome.runtime.sendMessage({ type: 'state' }))).data.items[0];
  expect((await page.evaluate(({ id, digest }) => chrome.runtime.sendMessage({ type: 'approve', id, digest, publicationAllowed: true, secretsReviewed: true }), { id, digest: item.previewDigest })).ok).toBe(true);
  await expect.poll(async () => (await page.evaluate(() => chrome.runtime.sendMessage({ type: 'state' }))).data.items[0].state).toBe('synced');
  await page.getByRole('button', { name: 'Maybe later', exact: true }).click();
  const changedPath = await worker.evaluate(async () => {
    const s = (globalThis as unknown as { mock: { head: string; blobs: Record<string, string>; trees: Record<string, Record<string, { sha: string; mode: string }>>; commits: Record<string, { tree: string }> } }).mock;
    const files = s.trees[s.commits[s.head]!.tree]!, path = Object.keys(files).find(p => p.endsWith('.cpp'))!;
    const content = 'int externallyEdited() { return 42; }', bytes = new TextEncoder().encode(content), header = new TextEncoder().encode(`blob ${bytes.length}\0`), data = new Uint8Array(header.length + bytes.length); data.set(header); data.set(bytes, header.length);
    const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-1', data))].map(n => n.toString(16).padStart(2, '0')).join(''); s.blobs[sha] = content; files[path] = { sha, mode: '100644' }; return path;
  });
  await page.getByRole('button', { name: '05 Repository' }).click(); await page.getByRole('button', { name: 'Scan external changes' }).click();
  await expect(page.getByRole('status').filter({ hasText: '1 inconsistent records' })).toBeVisible();
  await page.getByRole('combobox', { name: `Reconcile ${changedPath}` }).selectOption('adopt');
  await page.getByRole('button', { name: 'Review reconciliation changes' }).click();
  await expect(page.getByRole('heading', { name: 'Review reconcile', exact: true })).toBeVisible();
  const job = (await jobs(page))[0]!; expect(job.plan.writes.some(w => w.path === changedPath)).toBe(false);
  await worker.evaluate(() => { const fetcher = globalThis.fetch; let release!: () => void; const wait = new Promise<void>(resolve => { release = resolve; }); (globalThis as unknown as { releaseReconcile: () => void }).releaseReconcile = release; globalThis.fetch = async (url, init) => { if (String(url).endsWith('/git/blobs') && init?.method === 'POST') await wait; return fetcher(url, init); }; });
  await approve(page); await expect.poll(async () => (await jobs(page))[0]?.state).toBe('committing');
  const before = (await jobs(page))[0]!;
  expect((await page.evaluate(id => chrome.runtime.sendMessage({ type: 'operation-cancel', id }), before.id)).ok).toBe(false);
  await page.getByRole('button', { name: 'Close operation review' }).click(); await expect(page.getByRole('dialog')).not.toBeVisible();
  expect((await jobs(page))[0]?.approvedAt).toBe(before.approvedAt); expect((await jobs(page))[0]?.digest).toBe(before.digest);
  await worker.evaluate(() => (globalThis as unknown as { releaseReconcile: () => void }).releaseReconcile());
  await expect.poll(async () => (await jobs(page))[0]?.state).toBe('synced');
});
