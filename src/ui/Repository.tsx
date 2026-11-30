import { useState } from 'react';
import type { Solution } from '../core/domain';
import { command } from './api';
export interface RepositoryState { solutions: Solution[]; head: string; files: { path: string; mode: string }[]; readme: string }
export function Repository({ data, run }: { data: RepositoryState; run: (action: () => Promise<unknown>) => Promise<void> }) {
  const [directory, setDirectory] = useState(''), [preview, setPreview] = useState({ path: 'README.md', head: data.head, content: data.readme });
  const entries = [...new Set(data.files.filter(f => f.path.startsWith(directory)).map(f => f.path.slice(directory.length).split('/')[0]!))].sort();
  return <><section className="panel"><h2>{new Set(data.solutions.map(s => s.problemKey)).size} problems · {data.solutions.length} active solutions</h2><p className="mono file-path">Verified head {data.head}</p><p>Remote index includes all accounts. These are repository counts, separate from the selected account's tracked metrics.</p><h3>Repository files</h3><p className="mono file-path">/{directory}</p>{directory && <button onClick={() => setDirectory(directory.split('/').slice(0, -2).join('/') + (directory.split('/').length > 2 ? '/' : ''))}>Parent folder</button>}<ul className="repo-files">{entries.map(name => {
    const path = directory + name, folder = data.files.some(f => f.path.startsWith(path + '/'));
    return <li key={path}><button onClick={() => folder ? setDirectory(path + '/') : void run(async () => setPreview(await command('repository-file', { path })))}><span aria-hidden="true">{folder ? '▸' : '·'}</span> {name}{folder ? '/' : ''}</button></li>;
  })}</ul>{!entries.length && <p>No files in this folder.</p>}</section><section className="panel"><h2>File preview · {preview.path}</h2><p className="muted">Text preview; untrusted Markdown/HTML is never executed or loaded as remote media.</p>{preview.head !== data.head && <p className="notice">Branch advanced since the tree was read. Refresh the repository to align the views.</p>}<pre className="code repository-preview">{preview.content || '(empty or no README)'}</pre></section></>;
}
