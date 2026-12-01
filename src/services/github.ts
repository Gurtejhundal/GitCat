import { canonical, invariant, object, text, sha256, type Destination, type Plan, type RemoteIndex, type Solution, type Write } from '../core/domain';
import { approvalDigest, type Snapshot } from '../core/planner';
import { validateDestination, validateRepoPath } from '../core/paths';
export const githubApiVersion = '2026-03-10';
export class GitHubError extends Error {
  constructor(public status: number, public retryAt: number, public kind: 'auth_required' | 'retryable' | 'conflict' | 'failed', reason?: 'network' | 'timeout', detail = '') {
    super(status === 0 ? reason === 'timeout' ? 'GitHub did not respond within 25 seconds. Check your connection or proxy/VPN, then retry.' : 'No response received from GitHub. Check your internet connection, proxy/VPN and GitHub site access in Chrome, then retry. Token validity and rate limits could not be checked.' : `GitHub HTTP ${status}: ${kind === 'auth_required' ? 'check repository token and permissions' : kind === 'conflict' ? 'branch changed or write is protected; review again' : kind === 'retryable' ? 'temporarily unavailable or rate limited' : 'request failed'}` + (detail ? ` ${detail}` : ''));
  }
}
const sha = (value: unknown): string => { const s = text(value, 'Git object hash', 64); invariant(/^[a-f0-9]{40,64}$/.test(s), 'Invalid Git object hash'); return s; };
export function parseIndex(raw: string | null): RemoteIndex {
  if (raw === null) return { schemaVersion: 2, solutions: [], activity: [] };
  const index = object(JSON.parse(raw));
  invariant((index.schemaVersion === 1 || index.schemaVersion === 2) && Array.isArray(index.solutions) && index.solutions.length <= 20_000, 'Unsupported or malformed GitCat index');
  if (index.schemaVersion === 2) {
    invariant(Array.isArray(index.activity) && index.activity.length <= 50_000, 'Invalid sync activity history');
    const events = new Set<string>();
    for (const raw of index.activity) {
      const e = object(raw), id = text(e.operationId, 'activity operation ID', 100);
      invariant(!events.has(id) && typeof e.at === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(e.at) && Number.isFinite(Date.parse(e.at)) && new Date(e.at).toISOString() === e.at && ['solution', 'migration', 'update', 'move', 'reconcile'].includes(String(e.kind)), 'Invalid sync activity event');
      events.add(id);
    }
  }
  const ids = new Set<string>(), paths = new Set<string>();
  for (const row of index.solutions) {
    const s = object(row);
    for (const key of ['id', 'problemKey', 'platform', 'accountKey', 'submissionId', 'frontendId', 'slug', 'title', 'url', 'language', 'exactHash', 'topicId', 'approachId', 'path', 'pushedAt', 'operationId', 'provenance']) text(s[key], `index ${key}`, 500);
    invariant(['leetcode', 'codeforces', 'codechef', 'hackerrank'].includes(String(s.platform)) && String(s.problemKey).startsWith(`${s.platform}:`), 'Invalid index platform');
    invariant(/^[a-f0-9]{64}$/.test(String(s.exactHash)) && /^[a-f0-9]{40}$/.test(String(s.blobSha1)), 'Invalid source/blob hash');
    validateRepoPath(String(s.path));
    invariant(!ids.has(String(s.id)) && !paths.has(String(s.path).toLowerCase()), 'Duplicate index identity or path');
    ids.add(String(s.id)); paths.add(String(s.path).toLowerCase());
    const hosts = { leetcode: 'leetcode.com', codeforces: 'codeforces.com', codechef: 'www.codechef.com', hackerrank: 'www.hackerrank.com' };
    const url = new URL(String(s.url));
    invariant(url.protocol === 'https:' && url.hostname === hosts[s.platform as keyof typeof hosts] && !url.username && !url.password && !/[\s<>"()]/.test(url.href), 'Invalid indexed problem URL');
    invariant(s.provenance !== 'legacy-import' || index.schemaVersion === 2, 'Legacy imports require schema 2');
    invariant((s.acceptedAt === null && s.provenance === 'legacy-import' || Number.isFinite(Date.parse(String(s.acceptedAt)))) && Number.isFinite(Date.parse(String(s.pushedAt))), 'Invalid indexed timestamp');
    const complexity = object(s.complexity);
    invariant(['user-confirmed', 'rule-estimate', 'unknown'].includes(String(complexity.basis)) && Array.isArray(complexity.assumptions) && complexity.assumptions.every(a => typeof a === 'string' && a.length <= 500), 'Invalid indexed complexity');
    invariant([complexity.time, complexity.space].every(v => v === null || typeof v === 'string' && v.length <= 160), 'Invalid indexed TC/SC');
    for (const key of ['runtimeMs', 'memoryBytes', 'runtimePercentile', 'memoryPercentile', 'nativeRating']) invariant(s[key] === null || typeof s[key] === 'number' && Number.isFinite(s[key]) && (s[key] as number) >= 0, 'Invalid indexed metric');
    for (const key of ['runtimePercentile', 'memoryPercentile']) invariant(s[key] === null || Number(s[key]) <= 100, 'Invalid percentile');
    invariant(s.nativeDifficulty === null || typeof s.nativeDifficulty === 'string', 'Invalid indexed difficulty');
    invariant(['submission-detail', 'manual-declaration', 'legacy-import'].includes(String(s.provenance)), 'Invalid source provenance');
  }
  return index as unknown as RemoteIndex;
}
export function assertIndexedFiles(index: RemoteIndex, files: Snapshot['files']): void {
  for (const solution of index.solutions) invariant(files.get(solution.path)?.mode === '100644' && files.get(solution.path)?.sha === solution.blobSha1, `Indexed solution changed or missing: ${solution.path}; reconcile manually`);
}
export class GitHub {
  private root: string;
  constructor(public destination: Destination, private token: string, private fetcher: typeof fetch = fetch) {
    validateDestination(destination); invariant(token.length > 0, 'Connect GitHub first');
    this.root = `/repos/${encodeURIComponent(destination.owner)}/${encodeURIComponent(destination.repo)}`;
  }
  async request(path: string, method = 'GET', body?: unknown): Promise<Record<string, unknown>> {
    let response: Response;
    try {
      response = await this.fetcher.call(globalThis, `https://api.github.com${this.root}${path}`, { method, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.token}`, 'X-GitHub-Api-Version': githubApiVersion, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(25_000) });
    } catch (error) { throw new GitHubError(0, Date.now() + 60_000, 'retryable', error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'network'); }
    if (!response.ok) {
      const retry = response.headers.get('Retry-After');
      const reset = response.headers.get('X-RateLimit-Reset');
      const retryAt = retry ? (/^[0-9]+$/.test(retry) ? Date.now() + Number(retry) * 1000 : Date.parse(retry)) : reset ? Number(reset) * 1000 : Date.now() + 60_000;
      let message = '';
      try { const raw = await response.text(); if (raw.length <= 16_000) { const data = JSON.parse(raw) as { message?: unknown }; if (typeof data.message === 'string') message = data.message; } } catch { /* The status/headers remain useful if the error body is unavailable. */ }
      const rateLimited = response.status === 429 || response.status === 403 && (response.headers.get('X-RateLimit-Remaining') === '0' || retry !== null || /secondary rate limit|rate limit exceeded/i.test(message));
      const policy = /repository rule|protected branch|organization policy|blocked by.*policy/i.test(message);
      const kind = rateLimited || response.status >= 500 ? 'retryable' : policy && response.status === 403 ? 'conflict' : [401, 403].includes(response.status) ? 'auth_required' : [409, 422].includes(response.status) ? 'conflict' : 'failed';
      const endpoint = path.split('?')[0]!.replace(/\/(heads|commits|trees|blobs)\/.+$/, '/$1/{id}');
      let detail = `Request: ${method} ${endpoint || '/repository'}.`;
      if (rateLimited) detail += ' GitHub rate limit reached; wait until the retry time before trying again.';
      else if ([401, 403].includes(response.status)) {
        if (/saml|single.sign.on|sso/i.test(message)) detail += ' GitHub requires organization SSO authorization for this token.';
        else if (policy) detail += ' GitHub reported a repository or organization rule restriction. Review the repository rules and allowed review-branch names; GitCat will not bypass them.';
        else if (/resource not accessible/i.test(message)) detail += ' GitHub reports that this token cannot access this operation.';
        else detail += ' GitHub refused access. This response does not establish which permission or policy is responsible.';
        if (!policy) detail += path.startsWith('/pulls') ? ' For draft PRs, add Pull requests: Read and write for this repository.' : ` Select ${this.destination.owner}/${this.destination.repo} on the token and set Contents: Read and write. Organization-owned repositories may require token approval.`;
        detail += ' Reconnect in GitCat Settings after updating access. Administration permission is not required.';
      }
      const requestId = response.headers.get('X-GitHub-Request-Id');
      if (requestId && /^[A-Za-z0-9:-]{1,100}$/.test(requestId)) detail += ` GitHub request ID: ${requestId}.`;
      throw new GitHubError(response.status, Number.isFinite(retryAt) ? retryAt : Date.now() + 60_000, kind, undefined, detail);
    }
    invariant(Number(response.headers.get('content-length') ?? 0) <= 10_000_000, 'GitHub payload too large');
    const raw = await response.text(); invariant(raw.length <= 10_000_000, 'GitHub payload too large');
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return Array.isArray(parsed) ? { items: parsed } : object(parsed);
  }
  async validateAccess(allowEmpty = false): Promise<Destination> {
    const repo = await this.request('');
    invariant(typeof repo.id === 'number' && Number.isSafeInteger(repo.id) && repo.id > 0 && (repo.id === this.destination.id || this.destination.id === 0), 'Repository identity changed');
    const permissions = object(repo.permissions);
    invariant(permissions.push === true, 'Repository write access unavailable');
    invariant(repo.archived !== true && repo.disabled !== true, 'Repository is archived or disabled');
    const destination = { ...this.destination, id: Number(repo.id), visibility: repo.private === true ? 'private' as const : 'public' as const };
    try { await this.request(`/git/ref/heads/${encodeURIComponent(destination.branch)}`); }
    catch (error) {
      if (!allowEmpty || !(error instanceof GitHubError) || ![404, 409].includes(error.status)) throw error;
      const branches = await this.request('/branches?per_page=1');
      invariant(Array.isArray(branches.items) && branches.items.length === 0 && repo.default_branch === destination.branch, 'Missing branch; select the existing/default branch');
    }
    this.destination = destination;
    return destination;
  }
  async blob(hash: string): Promise<string> {
    const raw = await this.request(`/git/blobs/${sha(hash)}`);
    invariant(raw.encoding === 'base64' && typeof raw.content === 'string' && typeof raw.size === 'number' && raw.size <= 5_000_000, 'Unsupported or oversized Git blob');
    const bytes = Uint8Array.from(atob(raw.content.replace(/\s/g, '')), c => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  async snapshot(problemKey?: string, allowInconsistent = false): Promise<Snapshot> {
    const ref = await this.request(`/git/ref/heads/${encodeURIComponent(this.destination.branch)}`);
    const head = sha(object(ref.object).sha);
    const commit = await this.request(`/git/commits/${head}`), tree = sha(object(commit.tree).sha);
    const data = await this.request(`/git/trees/${tree}?recursive=1`);
    invariant(data.truncated === false && Array.isArray(data.tree), 'Repository tree truncated; cannot safely plan');
    const files = new Map<string, { sha: string; mode: string }>();
    for (const entry of data.tree) {
      const row = object(entry);
      if (row.type === 'blob') files.set(text(row.path, 'tree path', 1000), { sha: sha(row.sha), mode: text(row.mode, 'file mode', 10) });
    }
    const contents = new Map<string, string>();
    const read = async (path: string): Promise<string | null> => {
      const file = files.get(path); if (!file) return null;
      invariant(file.mode === '100644', `Unsafe managed file mode: ${path}`);
      const value = await this.blob(file.sha); contents.set(path, value); return value;
    };
    const schema = await read('.gitcat/schema-version.json');
    const schemaVersion = schema === null ? null : object(JSON.parse(schema)).schemaVersion;
    invariant(schemaVersion === null || schemaVersion === 1 || schemaVersion === 2, 'Unsupported remote schema');
    const indexText = await read('.gitcat/index.json');
    invariant(schema !== null || indexText === null, 'Remote index has no schema marker');
    invariant(schema === null || indexText !== null, 'Remote schema has no index');
    const index = parseIndex(indexText);
    invariant(schemaVersion === null || schemaVersion === index.schemaVersion, 'Schema marker/index version mismatch');
    if (!allowInconsistent) assertIndexedFiles(index, files);
    await read('README.md'); await read('.gitcat/activity.svg');
    for (const path of new Set(index.solutions.filter(s => problemKey && s.problemKey === problemKey).map(s => s.path.slice(0, s.path.lastIndexOf('/')) + '/README.md'))) await read(path);
    return { head, tree, files, index, contents };
  }
  async verifyOperation(plan: Plan, snapshot: Snapshot): Promise<boolean> {
    const solution = snapshot.index.solutions.find(s => s.operationId === plan.operationId);
    if (!solution) return false;
    invariant(solution.exactHash === plan.exactHash && solution.path === plan.solution.path, 'Operation identity mismatch');
    const file = snapshot.files.get(solution.path);
    invariant(file && file.mode === '100644' && await sha256(await this.blob(file.sha)) === plan.exactHash, 'Remote solution hash verification failed');
    return true;
  }
  async commit(plan: Plan, approvedDigest: string, beforeRefWrite: () => Promise<void> = async () => {}): Promise<void> {
    invariant(await approvalDigest(plan) === approvedDigest, 'Approval digest changed; review again');
    await this.validateAccess();
    invariant(canonical(plan.destination) === canonical(this.destination), 'Destination changed; review again');
    const latest = await this.snapshot(plan.solution.problemKey);
    if (await this.verifyOperation(plan, latest)) return;
    invariant(!latest.index.solutions.some(s => s.id !== plan.replaces && s.problemKey === plan.solution.problemKey && s.language === plan.solution.language && s.exactHash === plan.exactHash), 'Implementation already synced; no new commit');
    for (const write of plan.writes) {
      validateRepoPath(write.path);
      const file = latest.files.get(write.path);
      invariant(![...latest.files.keys()].some(p => p !== write.path && p.toLowerCase() === write.path.toLowerCase()), 'Case collision; review again');
      const current = file ? await this.blob(file.sha) : null;
      invariant((!file || file.mode === '100644') && current === write.before, 'Remote write set changed; review again');
    }
    invariant(plan.solution.pushedAt.slice(0, 10) === new Date().toISOString().slice(0, 10), 'Preview expired across UTC date; generate a new preview before pushing');
    const commitSha = await this.writeCommit(plan.writes, latest.tree, latest.head, plan.message);
    await this.validateAccess();
    invariant(canonical(plan.destination) === canonical(this.destination), 'Repository visibility changed; review again');
    await beforeRefWrite();
    try {
      await this.request(`/git/refs/heads/${encodeURIComponent(this.destination.branch)}`, 'PATCH', { sha: commitSha, force: false });
    } catch (error) {
      // A lost response may follow a successful ref write. Always reconcile before any retry.
      const after = await this.snapshot(plan.solution.problemKey);
      if (await this.verifyOperation(plan, after)) return;
      throw error;
    }
    const after = await this.snapshot(plan.solution.problemKey);
    invariant(await this.verifyOperation(plan, after), 'Remote operation not found after commit');
    for (const write of plan.writes) {
      const file = after.files.get(write.path);
      invariant(write.after === null ? !file : file && await this.blob(file.sha) === write.after, `Remote file verification failed: ${write.path}`);
    }
  }
  atBranch(branch: string): GitHub { return new GitHub({ ...this.destination, branch }, this.token, this.fetcher); }
  async writeCommit(writes: Write[], baseTree: string, head: string, message: string): Promise<string> {
    const entries = [];
    for (const write of writes) {
      validateRepoPath(write.path);
      if (write.after === null) { entries.push({ path: write.path, mode: '100644', type: 'blob', sha: null }); continue; }
      const bytes = new TextEncoder().encode(write.after);
      let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte);
      const blob = await this.request('/git/blobs', 'POST', { content: btoa(binary), encoding: 'base64' });
      entries.push({ path: write.path, mode: '100644', type: 'blob', sha: sha(blob.sha) });
    }
    const tree = await this.request('/git/trees', 'POST', { base_tree: baseTree, tree: entries });
    const commit = await this.request('/git/commits', 'POST', { message, tree: sha(tree.sha), parents: [head] });
    return sha(commit.sha);
  }
  async solutions(): Promise<Solution[]> { return (await this.snapshot()).index.solutions; }
}
