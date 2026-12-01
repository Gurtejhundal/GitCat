/* oxlint-disable no-control-regex -- Trust-boundary validators deliberately reject control characters. */
import { invariant, type Platform, type Submission, type Classification } from './domain';
import { topics } from '../../registry/taxonomy.json';
export const platforms: Record<Platform, string> = { leetcode: 'LeetCode', codeforces: 'Codeforces', codechef: 'CodeChef', hackerrank: 'HackerRank' };
export const extensions: Record<string, string> = { cpp: 'cpp', cpp17: 'cpp', cpp20: 'cpp', cpp23: 'cpp', python: 'py', python3: 'py', java: 'java', javascript: 'js', typescript: 'ts', c: 'c', csharp: 'cs', golang: 'go', rust: 'rs', kotlin: 'kt', swift: 'swift', ruby: 'rb', mysql: 'sql', postgresql: 'sql', bash: 'sh' };
export function safeSegment(value: string): string {
  invariant(value === value.normalize('NFKC') && value.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), 'Unsafe path segment');
  invariant(!/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(value), 'Reserved path segment');
  return value;
}
export function displayId(platform: Platform, id: string): string {
  invariant(id.length > 0 && id.length <= 80 && !/[\u0000-\u001f\u007f]/.test(id), 'Invalid display ID');
  if (platform === 'leetcode' && /^[0-9]+$/.test(id)) return BigInt(id).toString().padStart(4, '0');
  return 'id-' + [...new TextEncoder().encode(id)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export function solutionPath(submission: Pick<Submission, 'platform' | 'frontendId' | 'slug' | 'language'>, classification: Classification, approvedUnknown = false): string {
  const topic = topics.find(t => t.id === classification.topicId);
  invariant(topic && (topic.id !== 'uncategorized' || approvedUnknown), 'Select a topic or explicitly approve Uncategorized');
  const ext = extensions[submission.language];
  invariant(ext, 'Unsupported language extension');
  return `${topic.folder}/${platforms[submission.platform]}/${displayId(submission.platform, submission.frontendId)}-${safeSegment(submission.slug)}/${safeSegment(classification.approachId)}.${ext}`;
}
export function validateRepoPath(path: string): void {
  invariant(path.length <= 500 && path.split('/').every(segment => segment.length <= 255 && segment !== '.' && segment !== '..' && /^[a-zA-Z0-9._-]+$/.test(segment) && segment.length > 0), 'Unsafe repository path');
}
export function validateDestination<T extends { owner: string; repo: string; branch: string }>(destination: T): T {
  invariant(/^[a-zA-Z0-9-]+$/.test(destination.owner) && destination.owner.length <= 100, 'Invalid repository owner');
  invariant(/^[a-zA-Z0-9_.-]+$/.test(destination.repo) && !['.', '..'].includes(destination.repo) && destination.repo.length <= 100, 'Invalid repository name');
  const branch = destination.branch;
  invariant(branch.length > 0 && branch.length <= 200 && !/[\u0000-\u0020\u007f~^:?*[\\]/.test(branch) && !branch.includes('..') && !branch.includes('@{') && !branch.includes('//') && !/^[/.]|[/.]$/.test(branch) && branch !== '@' && branch.split('/').every(s => !s.startsWith('.') && !s.endsWith('.lock')), 'Invalid branch');
  return destination;
}
export function repositoryInput(owner: string, repo: string, branch: string): { owner: string; repo: string; branch: string } {
  owner = owner.trim(); repo = repo.trim(); branch = branch.trim();
  if (/^https?:\/\//i.test(repo)) {
    let url: URL; try { url = new URL(repo); } catch { throw new Error('Use a repository name or https://github.com/owner/repository'); }
    const parts = url.pathname.replace(/\/$/, '').split('/').slice(1);
    invariant(url.origin === 'https://github.com' && !url.username && !url.password && !url.search && !url.hash && parts.length === 2, 'Use the repository root URL: https://github.com/owner/repository');
    invariant(!owner || owner.toLowerCase() === parts[0]!.toLowerCase(), 'Owner does not match the pasted repository URL');
    owner = parts[0]!; repo = parts[1]!.replace(/\.git$/, '');
  }
  return validateDestination({ owner, repo, branch });
}
