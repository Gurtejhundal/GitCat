import { defineBackground } from 'wxt/utils/define-background';
import { browser } from 'wxt/browser';
import { classify, initializeCpp, userClassification } from '../core/classification';
import { canonical, defaultConfig, invariant, object, text, type Config, type Destination, type Item } from '../core/domain';
import { findDuplicate } from '../core/dedupe';
import { solutionPath, validateDestination } from '../core/paths';
import { approvalDigest, planSolution, secretWarnings } from '../core/planner';
import { messageSource, validateMessage, type Sender } from '../core/security';
import { scanLegacy } from '../core/migration';
import { validateRegistry } from '../core/registry';
import { fetchAccepted, normalizeDetail, PendingVerdict, RejectedSubmission } from '../adapters/leetcode';
import { GitHub, GitHubError } from '../services/github';
import { Store, type CaptureJob } from '../services/storage';
import { approveItem, captureItem, persistPreview } from '../services/inbox';

export default defineBackground(() => {
  const store = new Store();
  let serial = Promise.resolve();
  const exclusive = <T>(action: () => Promise<T>): Promise<T> => {
    const next = serial.then(action, action); serial = next.then(() => {}, () => {}); return next;
  };
  const config = async (): Promise<Config> => ({ ...defaultConfig, ...(await browser.storage.local.get('config')).config as Partial<Config> });
  const token = async (): Promise<string> => String((await browser.storage.session.get('token')).token ?? '');
  let parserDiagnostic: string | null = null;
  const ready = (async () => {
    await browser.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
    await browser.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
    validateRegistry();
    try { await initializeCpp(browser.runtime.getURL('/parser/web-tree-sitter.wasm'), browser.runtime.getURL('/parser/tree-sitter-cpp.wasm')); }
    catch { parserDiagnostic = 'C++ parser unavailable; automatic classification disabled. Select a topic and approach manually.'; }
    await browser.alarms.create('gitcat-work', { periodInMinutes: 1 });
  })();
  async function badge(): Promise<void> {
    const cfg = await config(), items = await store.all<Item>('items');
    const count = items.filter(i => i.submission.accountKey === cfg.accountKey && ['review_pending', 'retryable', 'auth_required', 'conflict', 'failed'].includes(i.state)).length;
    await browser.action.setBadgeText({ text: count ? String(count) : '' });
    await browser.action.setBadgeBackgroundColor({ color: '#C4F82A' });
  }
  async function github(destination?: Destination): Promise<GitHub> {
    const cfg = await config(); invariant(destination ?? cfg.destination, 'Choose a repository first');
    return new GitHub((destination ?? cfg.destination)!, await token());
  }
  async function setCaptureRegistration(enabled: boolean): Promise<void> {
    const ids = ['gitcat-leetcode', 'gitcat-leetcode-bridge'];
    const existing = await browser.scripting.getRegisteredContentScripts({ ids });
    if (existing.length) await browser.scripting.unregisterContentScripts({ ids: existing.map(x => x.id) });
    if (enabled) await browser.scripting.registerContentScripts([
      { id: ids[0]!, matches: ['https://leetcode.com/*'], js: ['content-scripts/leetcode.js'], runAt: 'document_start', allFrames: false, persistAcrossSessions: true },
      { id: ids[1]!, matches: ['https://leetcode.com/*'], js: ['content-scripts/leetcode-bridge.js'], world: 'MAIN', runAt: 'document_start', allFrames: false, persistAcrossSessions: true },
    ]);
  }
  async function processCaptures(): Promise<void> {
    const cfg = await config(); if (!cfg.leetcodeEnabled) return;
    for (const job of (await store.all<CaptureJob>('captures')).filter(j => j.accountKey === cfg.accountKey && j.attempts < 10 && j.nextAttemptAt <= Date.now()).slice(0, 4)) {
      if (job.accountKey !== cfg.accountKey || job.attempts >= 10 || job.nextAttemptAt > Date.now()) continue;
      try {
        const submission = await fetchAccepted(job);
        const fresh = await config();
        if (fresh.leetcodeEnabled && fresh.accountKey === job.accountKey) await exclusive(() => captureItem(submission, store));
        await store.remove('captures', job.id);
      } catch (error) {
        if (error instanceof RejectedSubmission) { await store.remove('captures', job.id); continue; }
        const attempts = job.attempts + 1;
        await store.put('captures', { ...job, attempts, nextAttemptAt: Date.now() + Math.min(600_000, 10_000 * 2 ** attempts), diagnostic: error instanceof PendingVerdict ? 'Waiting for terminal submission detail' : 'Capture unavailable; verify account, permission, or schema. Use submission detail/manual import.' });
      }
    }
  }
  let draining = false;
  async function drain(): Promise<void> {
    if (draining) return; draining = true;
    try {
      await ready; await processCaptures(); await exclusive(async () => {
        const cfg = await config();
        for (const item of await store.all<Item>('items')) if (['synced', 'skipped'].includes(item.state) && Date.parse(item.submission.observedAt) < Date.now() - cfg.retentionDays * 86_400_000) await store.remove('items', item.id);
      });
      for (const candidate of await store.all<Item>('items')) {
        if (!['queued', 'committing', 'retryable'].includes(candidate.state) || !candidate.approval || candidate.nextAttemptAt > Date.now()) continue;
        let current: Item;
        try {
          current = await store.update(candidate.id, item => {
            invariant(['queued', 'committing', 'retryable'].includes(item.state) && item.approval, 'Job cancelled');
            return { ...item, state: 'committing', attempts: item.attempts + 1 };
          });
        } catch { continue; }
        try {
          const approval = current.approval!;
          invariant(await approvalDigest(approval.plan) === approval.digest, 'Approval digest mismatch; review again');
          const cfg = await config();
          invariant(cfg.accountKey === current.submission.accountKey && canonical(cfg.destination) === canonical(approval.plan.destination), 'Destination/account changed; reconcile previous destination before continuing');
          const client = await github(approval.plan.destination);
          await client.commit(approval.plan, approval.digest, async () => {
            const fresh = (await store.all<Item>('items')).find(i => i.id === current.id)!;
            const cfg = await config();
            invariant(fresh.state === 'committing' && fresh.approval?.digest === approval.digest && await token() && canonical(cfg.destination) === canonical(approval.plan.destination) && cfg.accountKey === current.submission.accountKey, 'Push permission revoked before ref write');
          });
          await store.update(current.id, item => ({ ...item, state: 'synced', diagnostic: null }));
        } catch (error) {
          const kind = error instanceof GitHubError ? error.kind : /Connect GitHub/.test(String(error)) ? 'auth_required' : 'conflict';
          const retry = kind === 'retryable' && current.attempts < 5;
          const nextAttemptAt = Math.max(Date.now() + Math.min(3_600_000, 60_000 * 2 ** current.attempts) + Math.random() * 1000, error instanceof GitHubError ? error.retryAt : 0);
          await store.update(current.id, item => ({ ...item, state: retry ? 'retryable' : kind === 'retryable' ? 'failed' : kind, nextAttemptAt, diagnostic: error instanceof Error ? error.message : 'Sync failed' }));
        }
      }
      await badge();
    } finally { draining = false; }
  }
  async function handle(raw: unknown, sender: Sender): Promise<unknown> {
    await ready;
    const source = messageSource(sender, browser.runtime.id), message = validateMessage(raw), type = message.type;
    if (type === 'open-review') { await browser.tabs.create({ url: browser.runtime.getURL('/dashboard.html') }); return {}; }
    if (source === 'leetcode') {
      invariant(type === 'capture', 'Pages cannot approve, configure, or push');
      const cfg = await config(); invariant(cfg.leetcodeEnabled && cfg.accountKey && await browser.permissions.contains({ origins: ['https://leetcode.com/*'] }), 'LeetCode capture disabled');
      const id = text(message.submissionId, 'submission ID', 16); invariant(/^[1-9][0-9]*$/.test(id) && Number.isSafeInteger(Number(id)), 'Invalid ID');
      const correlationId = text(message.correlationId, 'correlation ID', 80); invariant(/^[a-f0-9-]{36}$/.test(correlationId), 'Invalid correlation ID');
      const slug = message.slug === null ? null : text(message.slug, 'problem slug', 160);
      invariant(slug === null || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), 'Invalid slug');
      const key = JSON.stringify(['leetcode', cfg.accountKey, id]);
      invariant((await store.all<CaptureJob>('captures')).length < 50 || (await store.all<CaptureJob>('captures')).some(j => j.id === key), 'Capture queue full; review diagnostics before adding more submissions');
      if (!(await store.all<Item>('items')).some(i => i.id === key) && !(await store.all<CaptureJob>('captures')).some(j => j.id === key)) await store.put<CaptureJob>('captures', { id: key, submissionId: id, accountKey: cfg.accountKey, slug, observedAt: new Date().toISOString(), attempts: 0, nextAttemptAt: 0, diagnostic: null });
      return { scheduled: true };
    }
    if (type === 'state') return { config: await config(), items: await store.all<Item>('items'), captures: await store.all<CaptureJob>('captures'), connected: Boolean(await token()), diagnostics: parserDiagnostic ? [parserDiagnostic] : [] };
    if (type === 'configure') {
      const cfg = await config(), patch = object(message.config);
      const rawAccount = patch.accountKey ?? cfg.accountKey;
      const accountKey = rawAccount === '' ? '' : text(rawAccount, 'account name', 100);
      const timezone = text(patch.timezone ?? cfg.timezone, 'timezone', 100); new Intl.DateTimeFormat('en', { timeZone: timezone });
      invariant(['dark', 'light'].includes(String(patch.theme ?? cfg.theme)), 'Invalid theme');
      invariant(typeof (patch.leetcodeEnabled ?? cfg.leetcodeEnabled) === 'boolean', 'Invalid capture preference');
      const leetcodeEnabled = Boolean(patch.leetcodeEnabled ?? cfg.leetcodeEnabled);
      invariant(!leetcodeEnabled || accountKey && await browser.permissions.contains({ origins: ['https://leetcode.com/*'] }), 'Grant LeetCode access and enter your account first');
      const retentionDays = patch.retentionDays ?? cfg.retentionDays;
      invariant(typeof retentionDays === 'number' && Number.isInteger(retentionDays) && retentionDays >= 1 && retentionDays <= 3650, 'Invalid retention days');
      const next: Config = { ...cfg, accountKey, timezone, theme: (patch.theme ?? cfg.theme) as Config['theme'], leetcodeEnabled, retentionDays };
      if (cfg.accountKey !== next.accountKey) await revokeApprovals();
      await browser.storage.local.set({ config: next }); await setCaptureRegistration(leetcodeEnabled); return next;
    }
    if (type === 'connect') {
      const value = text(message.token, 'GitHub token', 300);
      invariant(await browser.permissions.contains({ origins: ['https://api.github.com/*'] }), 'Grant GitHub API access first');
      const raw = object(message.destination);
      const target = validateDestination({ owner: text(raw.owner, 'owner', 100), repo: text(raw.repo, 'repository', 100), branch: text(raw.branch, 'branch', 200), id: 0, visibility: 'private' as const });
      const destination = await new GitHub(target, value).validateAccess();
      await revokeApprovals(); await browser.storage.session.set({ token: value });
      await browser.storage.local.set({ config: { ...await config(), destination } }); return destination;
    }
    if (type === 'disconnect') {
      await browser.storage.session.remove('token'); await revokeApprovals(); return {};
    }
    if (type === 'manual-import') {
      invariant(message.consent === true, 'Manual import consent required');
      const cfg = await config(); invariant(cfg.accountKey, 'Set your LeetCode account name first');
      const submission = normalizeDetail(message.detail, { submissionId: text(message.submissionId, 'submission ID', 16), accountKey: cfg.accountKey, slug: null, observedAt: new Date().toISOString() });
      submission.provenance = 'manual-declaration'; return captureItem(submission, store);
    }
    if (type === 'export') return { schemaVersion: 1, config: await config(), items: await store.all<Item>('items'), captures: await store.all<CaptureJob>('captures') };
    if (type === 'clear') {
      invariant(message.confirm === true && !draining && !(await store.all<Item>('items')).some(i => i.state === 'committing'), 'Wait for in-flight reconciliation before deleting history');
      await store.clear(); await badge(); return {};
    }
    if (type === 'migration-scan') {
      const client = await github(), snapshot = await client.snapshot();
      const files = [...snapshot.files.entries()].filter(([path, entry]) => entry.mode === '100644' && /\.(cpp|py|java|js|ts|c|rs|go)$/.test(path) && !path.startsWith('.'));
      invariant(files.length <= 500, 'Migration scan limited to 500 source files; export and scan a smaller repository locally');
      const source = [];
      for (const [path, file] of files) source.push({ path, code: await client.blob(file.sha) });
      return scanLegacy(source);
    }
    if (type === 'repository') { const client = await github(); return { solutions: await client.solutions() }; }
    const id = text(message.id, 'inbox ID', 400);
    const item = (await store.all<Item>('items')).find(i => i.id === id);
    invariant(item && item.submission.accountKey === (await config()).accountKey, 'Submission outside selected account');
    if (type === 'classify') {
      invariant(!['committing', 'queued', 'retryable'].includes(item.state), 'Cancel queued push before editing');
      const c = object(message.classification);
      invariant(Array.isArray(c.assumptions), 'Invalid assumptions');
      const classification = userClassification(text(c.topicId, 'topic'), text(c.approachId, 'approach'), c.time === null ? null : text(c.time, 'time', 160), c.space === null ? null : text(c.space, 'space', 160), c.assumptions as string[], item.classification);
      await store.update(id, current => ({ ...current, classification, preview: null, approval: null, state: 'review_pending' })); return {};
    }
    if (type === 'reclassify') {
      invariant(!['committing', 'queued', 'retryable'].includes(item.state), 'Cancel queued push before editing');
      const result = classify(item.submission); await store.update(id, current => ({ ...current, ...result, approval: null, preview: null, state: 'review_pending' })); return {};
    }
    if (type === 'skip' || type === 'later' || type === 'reopen') {
      invariant(item.state !== 'committing', 'Write in flight; reconcile before changing intent');
      await store.update(id, current => ({ ...current, state: type === 'skip' ? 'skipped' : type === 'later' ? 'deferred' : 'review_pending', approval: null, preview: null })); return {};
    }
    if (type === 'preview') {
      invariant(!['committing', 'queued', 'retryable'].includes(item.state), 'Push already in flight');
      const client = await github(); const cfg = await config();
      const verifiedDestination = await client.validateAccess();
      if (canonical(verifiedDestination) !== canonical(cfg.destination)) { await revokeApprovals(); await browser.storage.local.set({ config: { ...cfg, destination: verifiedDestination } }); }
      const snapshot = await client.snapshot(item.submission.problemKey);
      const duplicate = findDuplicate(item, (await store.all<Item>('items')).filter(i => ['queued', 'committing', 'retryable'].includes(i.state) && canonical(i.approval?.plan.destination) === canonical(cfg.destination)), snapshot.index.solutions);
      if (duplicate) {
        await store.update(id, current => ({ ...current, state: 'duplicate', duplicateOf: duplicate, preview: null, approval: null }));
        return { duplicate };
      }
      const path = solutionPath(item.submission, item.classification, message.approveUnknown === true);
      const readmePath = path.slice(0, path.lastIndexOf('/')) + '/README.md';
      const file = snapshot.files.get(readmePath);
      if (file && !snapshot.contents.has(readmePath)) { invariant(file.mode === '100644', 'Unsafe README file mode'); snapshot.contents.set(readmePath, await client.blob(file.sha)); }
      const plan = await planSolution(item, client.destination, snapshot, { allowAppend: message.allowAppend === true, approveUnknown: message.approveUnknown === true });
      plan.warnings.push(...secretWarnings(item.submission.code));
      const digest = await persistPreview(store, id, plan); return { plan, digest };
    }
    if (type === 'approve') {
      invariant(message.publicationAllowed === true && message.secretsReviewed === true, 'Confirm publication rules and review source for secrets');
      invariant(item.preview, 'Generate exact preview first');
      const digest = text(message.digest, 'approval digest', 64);
      // Digest stored on the preview is transport metadata and excluded from the hashed material.
      invariant(await approvalDigest(item.preview) === digest, 'Material preview changed');
      return approveItem(store, id, digest);
    }
    if (type === 'retry') {
      invariant(['failed', 'retryable', 'auth_required'].includes(item.state) && item.approval, 'Review and approve this submission again');
      await store.update(id, current => ({ ...current, state: 'queued', nextAttemptAt: 0, attempts: 0 })); return {};
    }
    throw new Error('Unsupported command');
  }
  async function revokeApprovals(): Promise<void> {
    for (const item of await store.all<Item>('items')) if (item.state !== 'committing' && item.state !== 'synced') await store.update(item.id, current => ({ ...current, state: ['queued', 'retryable', 'approved'].includes(current.state) ? 'review_pending' : current.state, approval: null, preview: null }));
  }
  browser.runtime.onMessage.addListener((raw: unknown, sender, respond) => {
    void exclusive(() => handle(raw, sender)).then(data => { respond({ ok: true, data }); if ((raw as { type?: string }).type !== 'state') void badge(); if (['capture', 'approve', 'retry'].includes(String((raw as { type?: string }).type))) void drain(); }, error => respond({ ok: false, error: error instanceof Error ? error.message : 'Request failed' }));
    return true;
  });
  browser.alarms.onAlarm.addListener(() => { void drain(); });
  browser.runtime.onStartup.addListener(() => { void drain(); });
  browser.runtime.onInstalled.addListener(() => { void drain(); });
  browser.permissions.onRemoved.addListener(() => {
    void exclusive(async () => {
      const cfg = await config();
      if (!(await browser.permissions.contains({ origins: ['https://leetcode.com/*'] }))) { await browser.storage.local.set({ config: { ...cfg, leetcodeEnabled: false } }); await setCaptureRegistration(false); }
      if (!(await browser.permissions.contains({ origins: ['https://api.github.com/*'] }))) { await browser.storage.session.remove('token'); await revokeApprovals(); }
    });
  });
  void ready.then(() => badge()).catch(() => browser.action.setBadgeText({ text: '!' }));
});
