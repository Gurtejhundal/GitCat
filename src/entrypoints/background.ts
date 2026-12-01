import { defineBackground } from 'wxt/utils/define-background';
import { browser } from 'wxt/browser';
import { classify, sourceSimilarity, initializeCpp, initializeJava, initializeLanguage, userClassification } from '../core/classification';
import { canonical, sha256, defaultConfig, invariant, object, text, type Config, type Destination, type Item } from '../core/domain';
import { metrics, practiceAnalysis, popupProgress } from '../core/metrics';
import { statsCard } from '../core/share-card';
import { chooseGoal, currentGoal, recordGoalDays } from '../core/streak-goal';
import { findDuplicate } from '../core/dedupe';
import { displayId, solutionPath, repositoryInput } from '../core/paths';
import { approvalDigest, planSolution, secretWarnings } from '../core/planner';
import { confirmationAccess, type ConfirmationGrant, messageSource, validateMessage, type Sender } from '../core/security';
import { repositoryIssues, planReconciliation, type ReconcileChoice, migrationLanguage, operationDigest, planSolutionBranch, planMigration, planRollback, planInitialization, type MigrationChoice, type OperationJob, type OperationPlan } from '../core/operations';
import { approveOperation, createOperationPr, executeOperation, loadOperationFiles, saveOperation, verifyPublishedOperation } from '../services/operations';
import { problems, topics } from '../core/registry';
import { scanLegacy } from '../core/migration';
import { validateRegistry } from '../core/registry';
import { leetcodeAdapter, normalizeDetail, PendingVerdict, RejectedSubmission } from '../adapters/leetcode';
import { GitHub, GitHubError } from '../services/github';
import { pruneFinishedSources } from '../services/retention';
import { captureState, recoverCapture, throttleCapture } from '../services/capture-queue';
import { Store, type CaptureJob } from '../services/storage';
import { approveItem, captureItem, persistPreview } from '../services/inbox';

export default defineBackground(() => {
  let revision = 0, notification: ReturnType<typeof setTimeout> | undefined;
  const notify = () => {
    revision++;
    if (notification) return;
    notification = setTimeout(() => { notification = undefined; void browser.runtime.sendMessage({ type: 'gitcat-changed', revision }).catch(() => {}); }, 30);
  };
  const store = new Store('gitcat', notify);
  let serial = Promise.resolve();
  const exclusive = <T>(action: () => Promise<T>): Promise<T> => {
    const next = serial.then(action, action); serial = next.then(() => {}, () => {}); return next;
  };
  const config = async (): Promise<Config> => ({ ...defaultConfig, ...(await browser.storage.local.get('config')).config as Partial<Config> });
  async function recordStreaks(cfg: Config, items: Item[]): Promise<Config> {
    const streakGoals = Object.fromEntries(Object.entries(cfg.streakGoals).map(([account, goal]) => [account, recordGoalDays(goal, items.filter(i => i.submission.accountKey === account))]));
    if (canonical(streakGoals) === canonical(cfg.streakGoals)) return cfg;
    const next = { ...cfg, streakGoals }; await browser.storage.local.set({ config: next }); return next;
  }
  const token = async (): Promise<string> => String((await browser.storage.session.get('token')).token ?? '');
  let parserDiagnostic: string | null = null;
  const ready = (async () => {
    await browser.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
    await browser.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
    validateRegistry();
    try { await initializeCpp(browser.runtime.getURL('/parser/web-tree-sitter.wasm'), browser.runtime.getURL('/parser/tree-sitter-cpp.wasm')); }
    catch { parserDiagnostic = 'C++ parser unavailable; C++ automatic classification disabled. Select a topic and approach manually.'; }
    try { await initializeJava(browser.runtime.getURL('/parser/web-tree-sitter.wasm'), browser.runtime.getURL('/parser/tree-sitter-java.wasm')); }
    catch { parserDiagnostic = [parserDiagnostic, 'Java parser unavailable; Java classification requires manual review.'].filter(Boolean).join(' '); }
    for (const language of ['python', 'javascript', 'typescript'] as const) {
      try { await initializeLanguage(language, browser.runtime.getURL('/parser/web-tree-sitter.wasm'), browser.runtime.getURL(`/parser/tree-sitter-${language}.wasm`)); }
      catch { parserDiagnostic = [parserDiagnostic, `${language} parser unavailable; manual classification remains available.`].filter(Boolean).join(' '); }
    }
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
  async function showConfirmation(item: Item, tabId?: number): Promise<void> {
    if (tabId === undefined || item.submission.provenance !== 'submission-detail') return;
    try {
      const tab = await browser.tabs.get(tabId); if (!tab.url || new URL(tab.url).origin !== 'https://leetcode.com') return;
      const previous = (await browser.storage.session.get('inlineGrants')).inlineGrants as Record<string, ConfirmationGrant> | undefined;
      const grants = Object.fromEntries(Object.entries(previous ?? {}).filter(([, g]) => g.expiresAt > Date.now()).slice(-99));
      const nonce = crypto.randomUUID(); grants[nonce] = { itemId: item.id, accountKey: item.submission.accountKey, tabId, expiresAt: Date.now() + 20 * 60_000 };
      await browser.storage.session.set({ inlineGrants: grants });
      await browser.tabs.sendMessage(tabId, { type: 'gitcat-verified', url: browser.runtime.getURL('/confirmation.html') + '?nonce=' + nonce });
    } catch { /* A closed/navigated tab leaves the verified submission in the durable inbox. */ }
  }
  async function processCaptures(): Promise<void> {
    const cfg = await config(); if (!cfg.leetcodeEnabled) return;
    for (const job of (await store.all<CaptureJob>('captures')).filter(j => j.accountKey === cfg.accountKey && captureState(j) === 'pending' && j.nextAttemptAt <= Date.now()).slice(0, 4)) {
      if (job.accountKey !== cfg.accountKey || job.attempts >= 10 || job.nextAttemptAt > Date.now()) continue;
      try {
        const submission = await leetcodeAdapter.fetchAccepted(job);
        const fresh = await config();
        if (fresh.leetcodeEnabled && fresh.accountKey === job.accountKey) await exclusive(async () => {
          const latest = await config(); if (!latest.leetcodeEnabled || latest.accountKey !== job.accountKey) return;
          const item = await captureItem(submission, store); await showConfirmation(item, job.tabId);
        });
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
        const cfg = await recordStreaks(await config(), await store.all<Item>('history'));
        await pruneFinishedSources(store, cfg.retentionDays);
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
          if (error instanceof GitHubError && error.status === 401) await browser.storage.session.remove('token');
          const kind = error instanceof GitHubError ? error.kind : /Connect GitHub/.test(String(error)) ? 'auth_required' : 'conflict';
          const retry = kind === 'retryable' && current.attempts < 5;
          const nextAttemptAt = Math.max(Date.now() + Math.min(3_600_000, 60_000 * 2 ** current.attempts) + Math.random() * 1000, error instanceof GitHubError ? error.retryAt : 0);
          await store.update(current.id, item => ({ ...item, state: retry ? 'retryable' : kind === 'retryable' ? 'failed' : kind, nextAttemptAt, diagnostic: error instanceof Error ? error.message : 'Sync failed' }));
        }
      }
      await processOperations();
      await badge();
    } finally { draining = false; }
  }
  async function processOperations(): Promise<void> {
    for (const candidate of await store.all<OperationJob>('operations')) {
      if (!['queued', 'committing', 'retryable', 'pr_pending'].includes(candidate.state) || !candidate.approvedAt || candidate.attempts >= 5 && candidate.state !== 'committing' || candidate.nextAttemptAt > Date.now()) continue;
      const current = await store.updateOperation(candidate.id, j => { invariant(j.state !== 'cancelled', 'Operation cancelled'); return { ...j, state: 'committing', attempts: j.attempts + 1 }; });
      let commitSha = current.commitSha;
      try {
        invariant(await operationDigest(current.plan) === current.digest, 'Operation approval changed');
        const cfg = await config();
        invariant(cfg.accountKey === current.accountKey && canonical(cfg.destination) === canonical(current.plan.destination), 'Operation account/destination changed; review again');
        const client = await github(current.plan.destination);
        const guard = async () => {
          const fresh = (await store.all<OperationJob>('operations')).find(j => j.id === current.id), cfg = await config();
          invariant(fresh?.state === 'committing' && fresh.digest === current.digest && await token() && cfg.accountKey === current.accountKey && canonical(cfg.destination) === canonical(current.plan.destination), 'Operation permission revoked');
        };
        if (!commitSha) {
          commitSha = await executeOperation(client, current.plan, current.digest, guard);
          await store.updateOperation(current.id, j => ({ ...j, commitSha }));
        }
        let prUrl = current.prUrl;
        if (current.plan.createPr && !prUrl) prUrl = await createOperationPr(client, current.plan, guard, commitSha);
        await store.updateOperation(current.id, j => ({ ...j, state: 'synced', commitSha, prUrl, diagnostic: null }));
        if (current.plan.sourceItemId) await store.update(current.plan.sourceItemId, i => ['queued', 'committing', 'synced'].includes(i.state) ? i : ({ ...i, state: 'deferred', diagnostic: `Published to review branch ${current.plan.branch}. Merge and verify the selected base branch before counting it as synced.` }));
      } catch (e) {
        if (e instanceof GitHubError && e.status === 401) await browser.storage.session.remove('token');
        const kind = e instanceof GitHubError ? e.kind : 'conflict';
        await store.updateOperation(current.id, j => ({ ...j, commitSha, state: commitSha ? 'pr_pending' : kind === 'retryable' && current.attempts >= 5 ? 'failed' : kind, nextAttemptAt: Math.max(Date.now() + 60_000 * 2 ** current.attempts, e instanceof GitHubError ? e.retryAt : 0), diagnostic: e instanceof Error ? e.message : 'Operation failed' }));
      }
    }
  }
  async function previewOperation(plan: OperationPlan): Promise<unknown> {
    const cfg = await config(); invariant(cfg.accountKey, 'Set your account name before planning an operation');
    return { id: await saveOperation(store, cfg.accountKey, plan) };
  }
  async function handle(raw: unknown, sender: Sender): Promise<unknown> {
    await ready;
    const source = messageSource(sender, browser.runtime.id), message = validateMessage(raw), type = message.type;
    if (source === 'confirmation') {
      const cfg = await config(), grants = (await browser.storage.session.get('inlineGrants')).inlineGrants as Record<string, ConfirmationGrant> ?? {};
      const grant = confirmationAccess(sender, browser.runtime.id, grants, cfg.accountKey);
      invariant(['confirmation-state', 'preview', 'approve', 'skip', 'later', 'open-review'].includes(String(type)), 'Command unavailable in submission confirmation');
      invariant(message.id === undefined || message.id === grant.itemId, 'Confirmation belongs to another submission'); message.id = grant.itemId;
      const item = await store.get<Item>('items', grant.itemId); invariant(item && item.submission.accountKey === cfg.accountKey, 'Source no longer retained; open your immutable submission again');
      if (type === 'preview') { invariant(message.mode === undefined || message.mode === 'variant', 'Use workspace for updates and moves'); message.mode = 'variant'; message.approveUnknown = false; }
      if (type === 'approve') invariant(item.preview && (item.preview.changeMode ?? 'variant') === 'variant' && !item.preview.writes.some(w => w.after === null) && item.classification.topicId !== 'uncategorized', 'Use workspace for uncertain or destructive changes');
      if (type === 'confirmation-state') return { item, config: { theme: cfg.theme, reducedMotion: cfg.reducedMotion, accountKey: cfg.accountKey, destination: cfg.destination }, connected: Boolean(await token()) };
    }
    if (type === 'open-review') { await browser.tabs.create({ url: browser.runtime.getURL('/dashboard.html') + (source === 'confirmation' ? '?item=' + encodeURIComponent(String(message.id)) : '') }); return {}; }
    if (source === 'leetcode') {
      invariant(type === 'capture', 'Pages cannot approve, configure, or push');
      const cfg = await config(); invariant(cfg.leetcodeEnabled && cfg.accountKey && await browser.permissions.contains({ origins: ['https://leetcode.com/*'] }), 'LeetCode capture disabled');
      const id = text(message.submissionId, 'submission ID', 16); invariant(/^[1-9][0-9]*$/.test(id) && Number.isSafeInteger(Number(id)), 'Invalid ID');
      const correlationId = text(message.correlationId, 'correlation ID', 80); invariant(/^[a-f0-9-]{36}$/.test(correlationId), 'Invalid correlation ID');
      const slug = message.slug === null ? null : text(message.slug, 'problem slug', 160);
      invariant(slug === null || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), 'Invalid slug');
      const throttle = (await browser.storage.session.get('captureThrottle')).captureThrottle as Record<string, number[]> ?? {};
      await browser.storage.session.set({ captureThrottle: throttleCapture(throttle, sender.tab!.id!) });
      const key = JSON.stringify(['leetcode', cfg.accountKey, id]);
      invariant((await store.all<CaptureJob>('captures')).filter(j => j.accountKey === cfg.accountKey && captureState(j) === 'pending').length < 50 || (await store.all<CaptureJob>('captures')).some(j => j.id === key), 'Capture queue full; review diagnostics before adding more submissions');
      const existing = await store.get<Item>('items', key), captures = await store.all<CaptureJob>('captures');
      const terminal = captures.filter(j => captureState(j) !== 'pending').sort((a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt));
      for (const job of terminal.slice(0, Math.max(0, terminal.length - 200))) await store.remove('captures', job.id);
      if (existing) await showConfirmation(existing, sender.tab?.id);
      else if (!captures.some(j => j.id === key)) await store.put<CaptureJob>('captures', { id: key, submissionId: id, accountKey: cfg.accountKey, slug, observedAt: new Date().toISOString(), attempts: 0, nextAttemptAt: 0, diagnostic: null, tabId: sender.tab?.id });
      return { scheduled: true };
    }
    if (type === 'view') {
      const cfg = await config(), offset = message.offset ?? 0, limit = message.limit ?? 50;
      invariant(typeof offset === 'number' && typeof limit === 'number', 'Invalid page');
      const query = typeof message.query === 'string' ? message.query.slice(0, 200).toLowerCase() : '';
      const history = (await store.all<Item>('history')).filter(i => i.submission.accountKey === cfg.accountKey);
      const pending = (i: Item) => ['review_pending', 'retryable', 'failed', 'auth_required', 'conflict'].includes(i.state);
      const page = await store.page<Item>('history', offset, limit, i => i.submission.accountKey === cfg.accountKey && (message.pending !== true || pending(i)) && `${i.submission.title} ${i.classification.approachId} ${i.submission.language}`.toLowerCase().includes(query));
      const jobs = await store.page<OperationJob>('operation-heads', 0, 50, j => j.accountKey === cfg.accountKey && j.plan.destination.id === cfg.destination?.id);
      const captures = await store.page<CaptureJob>('captures', 0, 50, j => j.accountKey === cfg.accountKey);
      return { config: await recordStreaks(cfg, history), items: page.rows, total: page.total, pendingCount: history.filter(pending).length, captures: captures.rows, captureTotal: captures.total, connected: Boolean(await token()), revision, stats: metrics(history, [], cfg.timezone), analysis: practiceAnalysis(history, cfg.timezone), progress: popupProgress(history, cfg.timezone), card: statsCard(history, cfg.accountKey || 'Coder', cfg.timezone), operations: jobs.rows.map(j => ({ ...j, plan: { ...j.plan, writes: [] } })), diagnostics: parserDiagnostic ? [parserDiagnostic] : [], syncVersion: await sha256(canonical([history.filter(i => i.state === 'synced').map(i => i.id), jobs.rows.filter(j => j.commitSha).map(j => j.commitSha)])) };
    }
    if (type === 'compare-approaches') {
      const cfg = await config(), key = text(message.problemKey, 'problem key', 100), language = text(message.language, 'language', 40), offset = message.offset ?? 0;
      invariant(typeof offset === 'number', 'Invalid comparison page');
      return store.page<Item>('history', offset, 50, i => i.submission.accountKey === cfg.accountKey && i.submission.problemKey === key && i.submission.language === language);
    }
    if (type === 'item-detail') {
      const cfg = await config(), id = text(message.id, 'inbox ID', 400);
      const item = await store.get<Item>('items', id) ?? await store.get<Item>('history', id);
      invariant(item?.submission.accountKey === cfg.accountKey, 'Submission outside selected account'); return item;
    }
    if (type === 'operation-detail') {
      const cfg = await config(), job = await store.get<OperationJob>('operations', text(message.id, 'operation ID', 80));
      invariant(job && job.accountKey === cfg.accountKey && job.plan.destination.id === cfg.destination?.id, 'Operation outside selected account/repository'); return job;
    }
    if (type === 'state') {
      const items = await store.all<Item>('items');
      return { config: await recordStreaks(await config(), items), items, captures: await store.all<CaptureJob>('captures'), connected: Boolean(await token()), operations: await store.all<OperationJob>('operations'), diagnostics: parserDiagnostic ? [parserDiagnostic] : [] };
    }
    if (type === 'capture-retry' || type === 'capture-discard' || type === 'capture-expire') {
      const cfg = await config(); await recoverCapture(store, cfg.accountKey, text(message.id, 'capture ID', 400), type.slice(8) as 'retry' | 'discard' | 'expire'); return {};
    }
    if (type === 'streak-goal') {
      const cfg = await recordStreaks(await config(), await store.all<Item>('history'));
      invariant(cfg.accountKey, 'Choose your account first');
      const goal = chooseGoal(message.target, currentGoal(cfg), (await store.all<Item>('history')).filter(i => i.submission.accountKey === cfg.accountKey), cfg.timezone);
      await browser.storage.local.set({ config: { ...cfg, streakGoals: { ...cfg.streakGoals, [cfg.accountKey]: goal } } }); return goal;
    }
    if (type === 'configure') {
      const cfg = await config(), patch = object(message.config);
      const rawAccount = patch.accountKey ?? cfg.accountKey;
      const accountKey = rawAccount === '' ? '' : text(rawAccount, 'account name', 100);
      const timezone = text(patch.timezone ?? cfg.timezone, 'timezone', 100); new Intl.DateTimeFormat('en', { timeZone: timezone });
      invariant(['dark', 'light'].includes(String(patch.theme ?? cfg.theme)), 'Invalid theme');
      invariant(typeof (patch.leetcodeEnabled ?? cfg.leetcodeEnabled) === 'boolean', 'Invalid capture preference');
      const leetcodeEnabled = Boolean(patch.leetcodeEnabled ?? cfg.leetcodeEnabled);
      invariant(!leetcodeEnabled || accountKey && await browser.permissions.contains({ origins: ['https://leetcode.com/*'] }), 'Grant LeetCode access and enter your account first');
      const dailyGoal = patch.dailyGoal ?? cfg.dailyGoal;
      invariant(typeof dailyGoal === 'number' && Number.isInteger(dailyGoal) && dailyGoal >= 1 && dailyGoal <= 100, 'Daily target must be 1–100');
      const retentionDays = patch.retentionDays ?? cfg.retentionDays;
      invariant(typeof retentionDays === 'number' && Number.isInteger(retentionDays) && retentionDays >= 1 && retentionDays <= 3650, 'Invalid retention days');
      invariant(typeof (patch.reducedMotion ?? cfg.reducedMotion) === 'boolean', 'Invalid reduced motion preference');
      const topicTargets = patch.topicTargets === undefined ? cfg.topicTargets : object(patch.topicTargets);
      invariant(Object.entries(topicTargets).every(([id, value]) => topics.some(t => t.id === id) && typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10_000), 'Topic targets must use registered topics and 1–10000 problems');
      const next: Config = { ...cfg, topicTargets: topicTargets as Record<string, number>, reducedMotion: Boolean(patch.reducedMotion ?? cfg.reducedMotion), accountKey, timezone, dailyGoal, theme: (patch.theme ?? cfg.theme) as Config['theme'], leetcodeEnabled, retentionDays };
      if (cfg.accountKey !== next.accountKey) await revokeApprovals();
      await browser.storage.local.set({ config: next }); await setCaptureRegistration(leetcodeEnabled); return next;
    }
    if (type === 'connect') {
      const value = text(message.token, 'GitHub token', 300);
      invariant(await browser.permissions.contains({ origins: ['https://api.github.com/*'] }), 'Grant GitHub API access first');
      const raw = object(message.destination);
      const target = { ...repositoryInput(raw.owner === '' ? '' : text(raw.owner, 'owner', 100), text(raw.repo, 'repository name or URL', 500), text(raw.branch, 'branch', 200)), id: 0, visibility: 'private' as const };
      const destination = await new GitHub(target, value).validateAccess(true);
      await revokeApprovals(); await browser.storage.session.set({ token: value });
      await browser.storage.local.set({ config: { ...await config(), destination } }); return destination;
    }
    if (type === 'select-branch') {
      const client = (await github()).atBranch(text(message.branch, 'branch', 200)); const destination = await client.validateAccess();
      await revokeApprovals(); await browser.storage.local.set({ config: { ...await config(), destination } }); return destination;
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
    if (type === 'export') return { schemaVersion: 2, config: await config(), items: await store.all<Item>('items'), history: await store.all<Item>('history'), captures: await store.all<CaptureJob>('captures'), operations: await store.all<OperationJob>('operations') };
    if (type === 'retention-cleanup') {
      const cfg = await recordStreaks(await config(), await store.all<Item>('history')); return { removed: await pruneFinishedSources(store, cfg.retentionDays) };
    }
    if (type === 'clear') {
      invariant(message.confirm === true && !draining && !(await store.all<Item>('items')).some(i => i.state === 'committing') && !(await store.all<OperationJob>('operations')).some(j => j.state === 'committing'), 'Wait for in-flight reconciliation before deleting history');
      await store.clear(); await browser.storage.local.set({ config: { ...await config(), streakGoals: {} } }); await badge(); return {};
    }
    if (type === 'migration-scan') {
      const client = await github(), snapshot = await client.snapshot();
      const files = [...snapshot.files.entries()].filter(([path, entry]) => entry.mode === '100644' && migrationLanguage(path) && !path.startsWith('.') && !snapshot.index.solutions.some(s => s.path === path));
      const offset = message.offset ?? 0;
      invariant(typeof offset === 'number' && Number.isSafeInteger(offset) && offset >= 0, 'Invalid scan page');
      const page = files.sort(([a], [b]) => a.localeCompare(b)).slice(offset, offset + 50);
      const source: { path: string; code: string }[] = [];
      for (const [path, file] of page) source.push({ path, code: await client.blob(file.sha) });
      const findings = (await scanLegacy(source)).map(f => {
        const p = problems.find(p => p.problemKey === f.problemKey), file = source.find(s => s.path === f.path)!;
        if (!p) return f;
        const { classification: c } = classify({ problemKey: p.problemKey, slug: p.slug, language: migrationLanguage(f.path)!, code: file.code, tags: [] });
        return c.topicId === 'uncategorized' ? f : { ...f, suggestion: { topicId: c.topicId, approachId: c.approachId, evidence: c.evidence } };
      });
      return { findings, total: files.length, nextOffset: offset + 50 < files.length ? offset + 50 : null, head: snapshot.head };
    }
    if (type === 'initialize-preview') {
      const client = await github(); await client.validateAccess(true);
      const branches = await client.request('/branches?per_page=1'); invariant(Array.isArray(branches.items) && branches.items.length === 0, 'Repository already initialized');
      invariant(typeof message.readme === 'string', 'Enter initial README text');
      return previewOperation(planInitialization(client.destination, message.readme));
    }
    if (type === 'migration-preview') {
      const client = await github(); await client.validateAccess();
      invariant(canonical(client.destination) === canonical((await config()).destination), 'Reconnect to review the current repository visibility');
      const snapshot = await client.snapshot();
      invariant(Array.isArray(message.choices) && message.choices.length > 0 && message.choices.length <= 50, 'Select 1–50 files');
      const choices = message.choices.map(raw => {
        const c = object(raw); invariant(typeof c.removeOriginal === 'boolean' && c.confirmIdentity === true, 'Confirm each source identity');
        const p = c.manualProblem === undefined ? undefined : object(c.manualProblem);
        const manualProblem = p ? { frontendId: text(p.frontendId, 'frontend ID', 10), slug: text(p.slug, 'problem slug', 160), title: text(p.title, 'problem title', 250) } : undefined;
        return { ...(manualProblem ? { manualProblem } : {}), path: text(c.path, 'source path'), problemKey: text(c.problemKey, 'problem key'), language: text(c.language, 'source language'), topicId: text(c.topicId, 'topic'), approachId: text(c.approachId, 'approach'), removeOriginal: c.removeOriginal, confirmIdentity: true } satisfies MigrationChoice;
      });
      const paths = choices.map(c => c.path);
      for (const c of choices.filter(c => c.removeOriginal)) {
        const directory = c.path.slice(0, c.path.lastIndexOf('/'));
        if (/^[0-9]+-[a-z0-9-]+$/.test(directory)) paths.push(`${directory}/README.md`, `.gitcat/legacy-notes/${directory}/README.md`);
      }
      for (const c of choices) {
        const p = problems.find(p => p.problemKey === c.problemKey) ?? c.manualProblem, topic = topics.find(t => t.id === c.topicId);
        invariant(p && topic, 'Choose a known problem and topic');
        const prefix = `${topic.folder}/LeetCode/${displayId('leetcode', p.frontendId)}-${p.slug}/`;
        for (const path of snapshot.files.keys()) if (path.startsWith(prefix) && path.endsWith('/README.md')) paths.push(path);
      }
      await loadOperationFiles(client, snapshot, paths);
      return previewOperation(await planMigration(client.destination, snapshot, (await config()).accountKey, choices, { allowAppend: message.allowAppend === true, branch: text(message.branch, 'review branch', 200), createPr: message.createPr === true }));
    }
    if (type === 'reconcile-scan') {
      const snapshot = await (await github()).snapshot(undefined, true); return { head: snapshot.head, issues: repositoryIssues(snapshot) };
    }
    if (type === 'reconcile-preview') {
      const client = await github(); await client.validateAccess(); const cfg = await config();
      invariant(canonical(client.destination) === canonical(cfg.destination), 'Reconnect before reviewing changed repository visibility');
      const snapshot = await client.snapshot(undefined, true); invariant(snapshot.head === message.head, 'Repository advanced; rescan before reconciliation');
      invariant(Array.isArray(message.choices) && message.choices.length > 0 && message.choices.length <= 50, 'Select reconciliation actions');
      const choices: ReconcileChoice[] = message.choices.map(raw => { const c = object(raw); invariant(['adopt', 'rename', 'remove-record'].includes(String(c.action)), 'Invalid reconciliation action'); return { solutionId: text(c.solutionId, 'solution ID', 100), action: c.action as ReconcileChoice['action'], ...(c.path ? { path: text(c.path, 'renamed path', 500) } : {}) }; });
      const paths = choices.flatMap(c => { const s = snapshot.index.solutions.find(s => s.id === c.solutionId); invariant(s, 'Unknown indexed solution'); const path = c.action === 'rename' ? c.path! : s.path; return [path, s.path.slice(0, s.path.lastIndexOf('/')) + '/README.md', path.slice(0, path.lastIndexOf('/')) + '/README.md']; });
      await loadOperationFiles(client, snapshot, paths);
      return previewOperation(await planReconciliation(client.destination, snapshot, choices, text(message.branch, 'review branch', 200), message.allowAppend === true));
    }
    if (type === 'repository') {
      const client = await github(), snapshot = await client.snapshot();
      return { solutions: snapshot.index.solutions, head: snapshot.head, files: [...snapshot.files].map(([path, file]) => ({ path, mode: file.mode })), readme: snapshot.contents.get('README.md') ?? '' };
    }
    if (type === 'repository-file') {
      const client = await github(), snapshot = await client.snapshot(), path = text(message.path, 'file path');
      const file = snapshot.files.get(path); invariant(file?.mode === '100644', 'Only regular repository files can be previewed');
      const content = await client.blob(file.sha); invariant(content.length <= 500_000, 'File too large for preview'); return { path, head: snapshot.head, content };
    }
    if (String(type).startsWith('operation-') || type === 'rollback-preview') {
      const id = text(message.id, 'operation ID', 80), cfg = await config();
      const job = (await store.all<OperationJob>('operations')).find(j => j.id === id);
      invariant(job && job.accountKey === cfg.accountKey && job.plan.destination.id === cfg.destination?.id, 'Operation outside selected account/repository');
      if (type === 'operation-approve') {
        invariant(canonical(job.plan.destination) === canonical(cfg.destination), 'Operation destination changed');
        await approveOperation(store, id, text(message.digest, 'operation digest', 64), message.publicationAllowed === true && message.secretsReviewed === true); return {};
      }
      if (type === 'operation-cancel') {
        invariant(message.confirm === true, 'Explicit cancellation confirmation required; closing a review does not cancel approval');
        invariant(job.state !== 'committing', 'Operation in flight; wait for reconciliation');
        await store.updateOperation(id, j => ({ ...j, state: 'cancelled', approvedAt: null })); return {};
      }
      if (type === 'operation-review-pr') {
        invariant(job.commitSha && job.plan.createPr && !job.prUrl && job.state !== 'committing' && canonical(job.plan.destination) === canonical(cfg.destination), 'No pending PR in this destination');
        await store.updateOperation(id, j => ({ ...j, state: 'review_pending', approvedAt: null, attempts: 0, nextAttemptAt: 0 })); return {};
      }
      if (type === 'operation-verify') {
        invariant(['conflict', 'failed'].includes(job.state) && canonical(job.plan.destination) === canonical(cfg.destination), 'Operation is not awaiting published-file verification');
        const commitSha = await verifyPublishedOperation(await github(job.plan.destination), job.plan, job.digest);
        const needsPr = job.plan.createPr && !job.prUrl;
        await store.updateOperation(id, j => ({ ...j, commitSha, state: needsPr ? 'pr_pending' : 'synced', approvedAt: needsPr ? null : j.approvedAt, diagnostic: null }));
        if (!needsPr && job.plan.sourceItemId) await store.update(job.plan.sourceItemId, i => ['queued', 'committing', 'synced'].includes(i.state) ? i : ({ ...i, state: 'deferred', diagnostic: `Published to review branch ${job.plan.branch}. Merge and verify the selected base branch before counting it as synced.` }));
        return {};
      }
      if (type === 'operation-retry') {
        invariant(job.approvedAt && ['failed', 'retryable', 'auth_required', 'pr_pending'].includes(job.state), 'Review and approve this operation again');
        await store.updateOperation(id, j => ({ ...j, state: j.commitSha ? 'pr_pending' : 'queued', attempts: 0, nextAttemptAt: 0 })); return {};
      }
      if (type === 'rollback-preview') {
        invariant(job.commitSha, 'Only a published operation can be rolled back');
        const client = await github(); const snapshot = await client.snapshot(); await loadOperationFiles(client, snapshot, job.plan.writes.map(w => w.path));
        return previewOperation(await planRollback(job.plan, client.destination, snapshot, text(message.branch, 'rollback branch', 200), message.createPr === true));
      }
      throw new Error('Unsupported operation command');
    }
    const id = text(message.id, 'inbox ID', 400);
    const item = await store.get<Item>('items', id);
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
      if (type === 'later' && item.approval) return {};
      invariant(type !== 'reopen' || !item.approval, 'An approved push must be explicitly cancelled before reopening');
      invariant(item.state !== 'committing', 'Write in flight; reconcile before changing intent');
      await store.update(id, current => ({ ...current, state: type === 'skip' ? 'skipped' : type === 'later' ? 'deferred' : 'review_pending', approval: null, preview: null })); return {};
    }
    if (type === 'preview' || type === 'branch-preview') {
      invariant(!['committing', 'queued', 'retryable'].includes(item.state), 'Push already in flight');
      const client = await github(); const cfg = await config();
      const verifiedDestination = await client.validateAccess();
      if (canonical(verifiedDestination) !== canonical(cfg.destination)) { await revokeApprovals(); await browser.storage.local.set({ config: { ...cfg, destination: verifiedDestination } }); }
      const snapshot = await client.snapshot(item.submission.problemKey);
      const mode = message.mode ?? 'variant'; invariant(['variant', 'update', 'move'].includes(String(mode)), 'Invalid change mode');
      const duplicate = mode === 'variant' ? findDuplicate(item, (await store.all<Item>('items')).filter(i => ['queued', 'committing', 'retryable'].includes(i.state) && canonical(i.approval?.plan.destination) === canonical(cfg.destination)), snapshot.index.solutions) : null;
      if (duplicate) {
        await store.update(id, current => ({ ...current, state: 'duplicate', duplicateOf: duplicate, duplicatePrevented: true, preview: null, approval: null }));
        return { duplicate };
      }
      const path = solutionPath(item.submission, item.classification, message.approveUnknown === true);
      const readmePath = path.slice(0, path.lastIndexOf('/')) + '/README.md';
      const file = snapshot.files.get(readmePath);
      if (file && !snapshot.contents.has(readmePath)) { invariant(file.mode === '100644', 'Unsafe README file mode'); snapshot.contents.set(readmePath, await client.blob(file.sha)); }
      const replaceId = mode === 'variant' ? undefined : text(message.replaceId, 'existing implementation ID', 64);
      const previous = snapshot.index.solutions.find(s => s.id === replaceId);
      if (previous) await loadOperationFiles(client, snapshot, [previous.path]);
      const plan = await planSolution(item, client.destination, snapshot, { allowAppend: message.allowAppend === true, approveUnknown: message.approveUnknown === true, mode: mode as 'variant' | 'update' | 'move', replaceId });
      plan.warnings.push(...secretWarnings(item.submission.code));
      const related = snapshot.index.solutions.filter(s => s.problemKey === item.submission.problemKey && s.language === item.submission.language).slice(0, 20);
      for (const previous of related) {
        const file = snapshot.files.get(previous.path); if (!file || file.mode !== '100644') continue;
        const relation = sourceSimilarity(item.submission.code, await client.blob(file.sha), item.submission.language);
        if (relation) plan.warnings.push(`Related implementation (${relation}) at ${previous.path}. This is a review warning only: token/structure similarity does not prove equivalent behavior. Skip, retain a deliberate variant, or review an update; nothing is deleted automatically.`);
      }
      if (type === 'branch-preview') {
        await store.update(id, i => ({ ...i, approval: null, preview: null, state: 'review_pending' }));
        return previewOperation(await planSolutionBranch(plan, text(message.branch, 'review branch', 200), message.createPr === true));
      }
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
    for (const job of await store.all<OperationJob>('operations')) if (!['committing', 'synced'].includes(job.state)) await store.updateOperation(job.id, j => ({ ...j, state: 'cancelled', approvedAt: null }));
    for (const item of await store.all<Item>('items')) if (item.state !== 'committing' && item.state !== 'synced') await store.update(item.id, current => ({ ...current, state: ['queued', 'retryable', 'approved'].includes(current.state) ? 'review_pending' : current.state, approval: null, preview: null }));
  }
  browser.runtime.onMessage.addListener((raw: unknown, sender, respond) => {
    void exclusive(() => handle(raw, sender)).then(data => { respond({ ok: true, data }); if (!['state', 'view', 'item-detail', 'operation-detail'].includes(String((raw as { type?: string }).type))) { notify(); void badge(); } if (['capture', 'capture-retry', 'approve', 'retry', 'operation-approve', 'operation-retry'].includes(String((raw as { type?: string }).type))) void drain(); }, error => respond({ ok: false, error: error instanceof Error ? error.message : 'Request failed' }));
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
