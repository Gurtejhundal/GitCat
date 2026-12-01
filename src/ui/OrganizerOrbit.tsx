import { useId, type CSSProperties } from 'react';
export interface OrbitFolder { id: string; name: string; count: number; needsReview: boolean }
export type OrbitStage = 'reading' | 'preparing' | 'ready' | 'pushing' | 'published' | 'blocked';
export function OrganizerOrbit({ folders, count, stage }: { folders: OrbitFolder[]; count: number | null; stage: OrbitStage }) {
  const id = useId(), shown = folders.length > 8 ? [...folders.slice(0, 7), { id: 'remaining', name: `${folders.length - 7} more folders`, count: folders.slice(7).reduce((n, f) => n + f.count, 0), needsReview: folders.slice(7).some(f => f.needsReview) }] : folders;
  const caption = { reading: 'Reading your repository. Destinations appear after the scan.', preparing: 'Preparing local file destinations and exact changes. Nothing published.', ready: 'Proposed organization · review required before push.', pushing: 'Publishing the exact changes you approved.', published: 'Published to the review branch. Ready to compare and merge.', blocked: 'Push paused. Resolve the reported error before continuing.' }[stage];
  const position = (n: number) => { const angle = (-90 + n * 45) * Math.PI / 180; return { x: 420 + 290 * Math.cos(angle), y: 235 + 163 * Math.sin(angle) }; };
  return <figure className={`organizer-orbit orbit-${stage}`} aria-label="File organization visualization">
    <div className="orbit-heading"><span className="eyebrow">EVERY SOLVE. A PLACE.</span><span className="badge">{stage === 'published' ? 'REVIEW BRANCH PUBLISHED' : stage === 'blocked' ? 'ACTION REQUIRED' : 'LOCAL ORGANIZATION PREVIEW'}</span></div>
    <svg viewBox="0 0 840 465" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
      <title id={`${id}-title`}>Source files flowing into category folders</title><desc id={`${id}-desc`}>{caption} {count === null ? 'Source count is not yet known.' : `${count} sources in this view.`} {shown.map(f => `${f.name}: ${f.count}${f.needsReview ? ', needs review' : ''}`).join('; ')}</desc>
      <defs><radialGradient id={`${id}-glow`}><stop stopColor="var(--brand)" stopOpacity=".12"/><stop offset="1" stopColor="var(--brand)" stopOpacity="0"/></radialGradient><clipPath id={`${id}-clip`}><circle cx="420" cy="235" r="109"/></clipPath></defs>
      {Array.from({ length: 8 }, (_, n) => { const { x, y } = position(n), folder = shown.find((_, i) => Math.floor(i * 8 / shown.length) === n); return <g key={folder?.id ?? n} className={folder ? folder.needsReview ? 'orbit-destination needs-review' : 'orbit-destination' : 'orbit-destination empty'}>
        <path className="orbit-route" d={`M420 235 Q${420 + (x - 420) * .45 - (y - 235) * .1} ${235 + (y - 235) * .55} ${x} ${y}`} fill="none"/>
        <g transform={`translate(${x - 26} ${y - 22})`}><path className="orbit-folder-back" d="M2 12V5Q2 2 6 2H20L26 8H48Q52 8 52 12V39H2Z"/><path className="orbit-folder-front" d="M2 17H54L48 40H2Z"/>{folder && <text x="27" y="31" className="orbit-folder-count">{folder.count}</text>}</g>
        {folder && <text x={x} y={y + 39} className="orbit-folder-label">{folder.name.length > 24 ? folder.name.slice(0, 23) + '…' : folder.name}</text>}
      </g>; })}
      <circle cx="420" cy="235" r="137" fill={`url(#${id}-glow)`}/><circle className="orbit-globe" cx="420" cy="235" r="110"/>
      <g clipPath={`url(#${id}-clip)`} className="orbit-lattice"><ellipse cx="420" cy="235" rx="110" ry="38"/><ellipse cx="420" cy="235" rx="66" ry="110"/><ellipse cx="420" cy="235" rx="26" ry="110"/><path d="M310 235H530M324 180H516M324 290H516"/></g>
      <g className="orbit-source-cloud">{Array.from({ length: 10 }, (_, n) => { const a = n * 2.4, r = 36 + n % 3 * 23; return <g key={n} transform={`translate(${420 + Math.cos(a) * r} ${235 + Math.sin(a) * r}) rotate(${n % 2 ? 12 : -9})`}><rect x="-11" y="-14" width="22" height="28" rx="3"/><path d="M-5-5L-8 0L-5 5M5-5L8 0L5 5M2-7L-2 7"/></g>; })}</g>
      {shown.map((folder, n) => { const { x, y } = position(Math.floor(n * 8 / shown.length)); return <g key={folder.id} transform="translate(420 235)"><g className="orbit-travel-file" style={{ '--flight-x': `${x - 420}px`, '--flight-y': `${y - 235}px`, '--flight-delay': `${n * -340}ms` } as CSSProperties}><rect x="-10" y="-13" width="20" height="26" rx="3"/><path d="M-5-3L-7 0L-5 3M5-3L7 0L5 3"/></g></g>; })}
      <rect x="368" y="212" width="104" height="47" rx="8" className="orbit-counter-plate"/><text x="420" y="236" className="orbit-counter">{count === null ? 'SCAN' : count}</text><text x="420" y="250" className="orbit-counter-label">{count === null ? 'IN PROGRESS' : 'SOURCE FILES'}</text>
    </svg>
    <figcaption>{caption}</figcaption>{shown.length > 0 && <ul className="orbit-legend" aria-label="Category folder destinations">{shown.map(f => <li key={f.id} className={f.needsReview ? 'needs-review' : ''}><span>{f.name}</span><strong>{f.count}</strong>{f.needsReview && <small>Needs review</small>}</li>)}</ul>}
  </figure>;
}
