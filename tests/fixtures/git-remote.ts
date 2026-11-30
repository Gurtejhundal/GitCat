import { createHash } from 'node:crypto';
import { expect } from 'vitest';
export const destination = { id: 123, owner: 'test', repo: 'solutions', branch: 'main', visibility: 'private' as const };
export class Remote {
  sequence = 1; refs = new Map<string, string>(); pulls: Record<string, unknown>[] = [];
  get head(): string { return this.refs.get('main')!; }
  set head(value: string) { this.refs.set('main', value); }
  losePrResponse = false; rejectPr = false; writes = 0; refWrites = 0; commitsCreated = 0;
  blobs = new Map<string, string>(); trees = new Map<string, Map<string, { sha: string; mode: string }>>();
  commits = new Map<string, { tree: string; parents: string[] }>();
  privateRepo = true; loseResponse = false; protectedBranch = false; rateLimited = false; raced = false; raceOnRef = false;
  constructor() { const tree = this.id(); this.trees.set(tree, new Map()); this.head = this.id(); this.commits.set(this.head, { tree, parents: [] }); }
  id(): string { return (this.sequence++).toString(16).padStart(40, '0'); }
  addFile(path: string, value: string): void {
    const old = this.commits.get(this.head)!, files = new Map(this.trees.get(old.tree)); const blob = createHash('sha1').update(`blob ${Buffer.byteLength(value)}\0${value}`).digest('hex'); this.blobs.set(blob, value); files.set(path, { sha: blob, mode: '100644' });
    const tree = this.id(); this.trees.set(tree, files); const head = this.id(); this.commits.set(head, { tree, parents: [this.head] }); this.head = head;
  }
  fetch: typeof fetch = async (input, options = {}) => {
    const url = new URL(String(input)), path = url.pathname.replace('/repos/test/solutions', ''), method = options.method ?? 'GET';
    const body = options.body ? JSON.parse(String(options.body)) : {};
    const response = (value: unknown, status = 200, headers = {}) => new Response(JSON.stringify(value), { status, headers });
    if (this.rateLimited) return response({}, 429, { 'Retry-After': '120' });
    if (method !== 'GET') this.writes++;
    if (path === '' && method === 'GET') return response({ id: destination.id, private: this.privateRepo, permissions: { push: true }, default_branch: 'main' });
    if (path.startsWith('/git/ref/heads/')) { const head = this.refs.get(decodeURIComponent(path.slice('/git/ref/heads/'.length))); return response(head ? { object: { sha: head } } : {}, head ? 200 : 404); }
    if (path === '/branches') return response([...this.refs.keys()].map(name => ({ name })));
    if (path === '/git/refs' && method === 'POST') { const branch = body.ref.slice('refs/heads/'.length); if (this.refs.has(branch)) return response({}, 422); this.refs.set(branch, body.sha); return response({ object: { sha: body.sha } }, 201); }
    if (path === '/contents/README.md' && method === 'PUT') { if (this.refs.size) return response({}, 422); const tree = this.id(); this.trees.set(tree, new Map()); this.head = this.id(); this.commits.set(this.head, { tree, parents: [] }); this.addFile('README.md', Buffer.from(body.content, 'base64').toString('utf8')); this.commitsCreated++; if (this.loseResponse) { this.loseResponse = false; throw new Error('lost initial response'); } return response({ commit: { sha: this.head } }, 201); }
    if (path === '/pulls') { if (this.rejectPr) return response({}, 403); if (method === 'GET') return response(this.pulls); const pr = { head: { ref: body.head }, base: { ref: body.base }, html_url: 'https://github.com/test/solutions/pull/1' }; this.pulls.push(pr); if (this.losePrResponse) { this.losePrResponse = false; throw new Error('lost PR response'); } return response(pr, 201); }
    if (path.startsWith('/git/commits/') && method === 'GET') return response({ tree: { sha: this.commits.get(path.split('/').at(-1)!)!.tree } });
    if (path.startsWith('/git/trees/') && method === 'GET') {
      const files = this.trees.get(path.split('/').at(-1)!)!;
      return response({ truncated: false, tree: [...files].map(([path, file]) => ({ path, ...file, type: 'blob' })) });
    }
    if (path.startsWith('/git/blobs/') && method === 'GET') {
      const content = this.blobs.get(path.split('/').at(-1)!)!;
      return response({ encoding: 'base64', size: Buffer.byteLength(content), content: Buffer.from(content).toString('base64') });
    }
    if (path === '/git/blobs' && method === 'POST') {
      const content = Buffer.from(body.content, 'base64').toString('utf8'); const sha = createHash('sha1').update(`blob ${Buffer.byteLength(content)}\0${content}`).digest('hex'); this.blobs.set(sha, content); return response({ sha }, 201);
    }
    if (path === '/git/trees' && method === 'POST') {
      const files = new Map(this.trees.get(body.base_tree));
      for (const entry of body.tree) { if (entry.sha === null) files.delete(entry.path); else files.set(entry.path, { sha: entry.sha, mode: entry.mode }); }
      const sha = this.id(); this.trees.set(sha, files); return response({ sha }, 201);
    }
    if (path === '/git/commits' && method === 'POST') {
      const sha = this.id(); this.commits.set(sha, { tree: body.tree, parents: body.parents }); this.commitsCreated++; return response({ sha }, 201);
    }
    if (path.startsWith('/git/refs/heads/') && method === 'PATCH') {
      expect(body.force).toBe(false);
      const branch = decodeURIComponent(path.slice('/git/refs/heads/'.length)), current = this.refs.get(branch);
      if (this.protectedBranch && branch === 'main') return response({}, 403);
      if (this.raceOnRef && !this.raced) { this.raced = true; this.addFile('unrelated.txt', 'other work'); }
      if (!this.commits.get(body.sha)!.parents.includes(branch === 'main' ? this.head : current!)) return response({}, 422);
      this.refs.set(branch, body.sha); this.refWrites++;
      if (this.loseResponse) { this.loseResponse = false; throw new TypeError('connection lost after ref write'); }
      return response({ object: { sha: this.head } });
    }
    throw new Error(`Unexpected mock request ${method} ${path}`);
  };
}
