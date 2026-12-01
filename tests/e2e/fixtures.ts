import { test as base, chromium, expect, type BrowserContext, type Worker } from '@playwright/test';
import { resolve, join } from 'node:path';
import { cp, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import detail from '../fixtures/leetcode-detail.json' with { type: 'json' };
export const test = base.extend<{ context: BrowserContext; extensionId: string; worker: Worker; grantedHosts: boolean; parserUnavailable: boolean }>({
  grantedHosts: [false, { option: true }],
  parserUnavailable: [false, { option: true }],
  context: async ({ grantedHosts, parserUnavailable }, use) => {
    const systemChrome = process.env.GITCAT_CHROME;
    let path = resolve('.output/chrome-mv3');
    let temporary: string | null = null;
    if (grantedHosts || parserUnavailable) {
      // Native permission prompts require manual testing; API/capture tests use pre-granted fixture hosts.
      temporary = await mkdtemp(join(tmpdir(), 'gitcat-test-'));
      await cp(path, temporary, { recursive: true }); path = temporary;
      const manifest = JSON.parse(await readFile(join(path, 'manifest.json'), 'utf8'));
      if (grantedHosts) manifest.host_permissions = manifest.optional_host_permissions;
      if (parserUnavailable) for (const grammar of ['cpp', 'java']) await rm(join(path, `parser/tree-sitter-${grammar}.wasm`));
      await writeFile(join(path, 'manifest.json'), JSON.stringify(manifest));
    }
    const context = await chromium.launchPersistentContext('', {
      headless: true, ...(systemChrome ? { executablePath: systemChrome } : { channel: 'chromium' }),
      ignoreDefaultArgs: systemChrome ? ['--disable-extensions'] : [],
      args: systemChrome ? ['--enable-unsafe-extension-debugging'] : [`--disable-extensions-except=${path}`, `--load-extension=${path}`],
    });
    if (systemChrome) { const session = await context.browser()!.newBrowserCDPSession(); await session.send('Extensions.loadUnpacked', { path }); }
    await use(context); await context.close(); if (temporary) await rm(temporary, { recursive: true, force: true });
  },
  worker: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    await use(worker);
  },
  extensionId: async ({ worker }, use) => { await use(new URL(worker.url()).host); },
});
export { expect };
export async function installMock(worker: Worker): Promise<void> {
  await worker.evaluate(fixture => {
    const state = { writes: 0, refs: 0, branches: { main: '1'.padStart(40, '0') } as Record<string, string>, pulls: [] as Record<string, unknown>[], head: '1'.padStart(40, '0'), seq: 5, details: fixture, ids: [] as number[], blobs: {} as Record<string, string>, trees: { ['2'.padStart(40, '0')]: {} } as Record<string, Record<string, { sha: string; mode: string }>>, commits: { ['1'.padStart(40, '0')]: { tree: '2'.padStart(40, '0'), parents: [] as string[] } } as Record<string, { tree: string; parents: string[] }> };
    (globalThis as unknown as { mock: typeof state }).mock = state;
    const original = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      const response = (value: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(value), { status }));
      if (url === 'https://leetcode.com/graphql/') {
        const body = JSON.parse(String(init?.body));
        if (body.query.includes('userStatus')) return response({ data: { userStatus: { isSignedIn: true, username: 'fixture-user' } } });
        state.ids.push(body.variables.submissionId);
        return response({ data: { submissionDetails: state.details } });
      }
      if (!url.startsWith('https://api.github.com/')) return original(input, init);
      const path = new URL(url).pathname.replace('/repos/fixture/solutions', ''), method = init?.method ?? 'GET', body = init?.body ? JSON.parse(String(init.body)) : {};
      if (method !== 'GET') state.writes++;
      const id = () => String(state.seq++).padStart(40, '0');
      if (!path) return response({ id: 1, private: true, permissions: { push: true }, default_branch: 'main' });
      if (path.startsWith('/git/ref/heads/')) { const hash = state.branches[decodeURIComponent(path.slice('/git/ref/heads/'.length))]; return response(hash ? { object: { sha: hash } } : {}, hash ? 200 : 404); }
      if (path === '/branches') return response(Object.keys(state.branches).map(name => ({ name })));
      if (path === '/git/refs') { const branch = body.ref.slice('refs/heads/'.length); if (state.branches[branch]) return response({}, 422); state.branches[branch] = body.sha; return response({ object: { sha: body.sha } }, 201); }
      if (path === '/pulls') { if (method === 'GET') return response(state.pulls); const pr = { head: { ref: body.head }, base: { ref: body.base }, html_url: 'https://github.com/fixture/solutions/pull/1' }; state.pulls.push(pr); return response(pr, 201); }
      if (path === '/contents/README.md' && method === 'PUT') { if (Object.keys(state.branches).length) return response({}, 422); const content = decodeURIComponent(escape(atob(body.content))), blob = id(), tree = id(), commit = id(); state.blobs[blob] = content; state.trees[tree] = { 'README.md': { sha: blob, mode: '100644' } }; state.commits[commit] = { tree, parents: [] }; state.branches.main = commit; state.head = commit; state.refs++; return response({ commit: { sha: commit } }, 201); }
      if (path.startsWith('/git/commits/') && method === 'GET') return response({ tree: { sha: state.commits[path.split('/').at(-1)!]!.tree } });
      if (path.startsWith('/git/trees/') && method === 'GET') return response({ truncated: false, tree: Object.entries(state.trees[path.split('/').at(-1)!]!).map(([path, value]) => ({ path, ...value, type: 'blob' })) });
      if (path.startsWith('/git/blobs/') && method === 'GET') { const content = state.blobs[path.split('/').at(-1)!]!; return response({ encoding: 'base64', size: content.length, content: btoa(unescape(encodeURIComponent(content))) }); }
      if (path === '/git/blobs') { const content = decodeURIComponent(escape(atob(body.content))); const bytes = new TextEncoder().encode(content), header = new TextEncoder().encode(`blob ${bytes.length}\0`), data = new Uint8Array(header.length + bytes.length); data.set(header); data.set(bytes, header.length); const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-1', data))].map(x => x.toString(16).padStart(2, '0')).join(''); state.blobs[sha] = content; return response({ sha }, 201); }
      if (path === '/git/trees') { const sha = id(); state.trees[sha] = { ...state.trees[body.base_tree] }; for (const file of body.tree) { if (file.sha === null) delete state.trees[sha]![file.path]; else state.trees[sha]![file.path] = { sha: file.sha, mode: file.mode }; } return response({ sha }, 201); }
      if (path === '/git/commits') { const sha = id(); state.commits[sha] = { tree: body.tree, parents: body.parents }; return response({ sha }, 201); }
      if (path.startsWith('/git/refs/heads/')) { const branch = decodeURIComponent(path.slice('/git/refs/heads/'.length)); if (body.force !== false || !state.commits[body.sha]!.parents.includes(state.branches[branch]!)) return response({}, 422); state.branches[branch] = body.sha; if (branch === 'main') state.head = body.sha; state.refs++; return response({ object: { sha: state.head } }); }
      return response({}, 404);
    };
  }, detail);
}
