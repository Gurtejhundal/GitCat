import { useEffect, useRef, useState } from 'react';
import { browser } from 'wxt/browser';
import { statsCardSvg, type StatsCard } from '../core/share-card';
import { downloadBlob } from './api';
async function font(path: string): Promise<string> {
  const response = await fetch(path); if (!response.ok) throw new Error('Bundled card font unavailable');
  const bytes = new Uint8Array(await response.arrayBuffer()); let binary = ''; for (const b of bytes) binary += String.fromCharCode(b); return btoa(binary);
}
export async function cardPng(svg: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const image = new Image(); image.src = url; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 675;
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Image export unavailable'); ctx.drawImage(image, 0, 0);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Image export failed')), 'image/png'));
  } finally { URL.revokeObjectURL(url); }
}
export function ShareCard({ initial, close }: { initial: StatsCard; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), opener = useRef(document.activeElement as HTMLElement | null);
  const [name, setName] = useState(initial.name.slice(0, 40)), [fonts, setFonts] = useState<{ display: string; mono: string; license: string } | null>(null);
  const [preview, setPreview] = useState<{ url: string; svg: string } | null>(null), [error, setError] = useState(''), [status, setStatus] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { dialog.current?.showModal(); return () => opener.current?.focus(); }, []);
  useEffect(() => { let alive = true; void Promise.all([font(browser.runtime.getURL('/fonts/bricolage-grotesque-latin-800-normal.woff2')), font(browser.runtime.getURL('/fonts/ibm-plex-mono-latin-500-normal.woff2')), fetch(browser.runtime.getURL('/fonts/bricolage-grotesque-OFL.txt')).then(r => { if (!r.ok) throw new Error('Font license unavailable'); return r.text(); }), fetch(browser.runtime.getURL('/fonts/ibm-plex-mono-OFL.txt')).then(r => { if (!r.ok) throw new Error('Font license unavailable'); return r.text(); })]).then(([display, mono, displayLicense, monoLicense]) => { if (alive) setFonts({ display, mono, license: `${displayLicense}\n\n${monoLicense}` }); }).catch(() => { if (alive) setError('Card fonts could not be loaded. Reopen the card after reloading GitCat.'); }); return () => { alive = false; }; }, []);
  useEffect(() => {
    setPreview(null); if (!fonts) return;
    try { const svg = statsCardSvg({ ...initial, name }, fonts), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); setPreview({ svg, url }); setError(''); return () => URL.revokeObjectURL(url); }
    catch (e) { setError(e instanceof Error ? e.message : 'Invalid display name'); }
  }, [initial, name, fonts]);
  async function save(png: boolean): Promise<void> {
    if (!preview) return; setBusy(true); setError('');
    try { downloadBlob(`gitcat-practice-${initial.date}.${png ? 'png' : 'svg'}`, png ? await cardPng(preview.svg) : new Blob([preview.svg], { type: 'image/svg+xml' })); setStatus('Download started. Share the saved card wherever you choose.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Card export failed'); } finally { setBusy(false); }
  }
  return <dialog className="share-dialog" ref={dialog} aria-labelledby="share-card-title" onCancel={e => { e.preventDefault(); close(); }}><div className="share-header"><div><p className="eyebrow">YOUR WORK. READY TO SHARE.</p><h2 id="share-card-title">Your practice card</h2></div><button aria-label="Close share card" onClick={close}>×</button></div><label>Display name<input value={name} maxLength={40} onChange={e => setName(e.target.value)} /></label><p className="muted">Only the displayed name and aggregate stats are included. Repository details, source code and tokens stay out.</p>{preview ? <img className="share-preview" src={preview.url} alt={`Practice card for ${name}: ${initial.problems} recorded problems, ${initial.streak} day streak`} /> : <p role="status">{fonts ? 'Enter a valid display name to preview.' : 'Preparing your local card…'}</p>}{error && <p role="alert" className="notice error">{error}</p>}{status && <p role="status">{status}</p>}<div className="share-actions"><button disabled={!preview || busy} onClick={() => void save(false)}>Download SVG</button><button className="primary" disabled={!preview || busy} onClick={() => void save(true)}>Download PNG ↗</button></div></dialog>;
}
