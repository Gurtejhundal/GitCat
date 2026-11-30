import { useEffect, useState, type CSSProperties } from 'react';
import type { Config, Item } from '../core/domain';
import { type metrics, popupProgress } from '../core/metrics';
import { command } from './api';
export function PopupOverview({ items, config, stats, pending, busy, run, filter, setFilter }: { items: Item[]; config: Config; stats: ReturnType<typeof metrics>; pending: number; busy: boolean; run: (action: () => Promise<unknown>) => Promise<void>; filter: 'all' | 'leetcode'; setFilter: (value: 'all' | 'leetcode') => void }) {
  const [entered, setEntered] = useState(false);
  const [mode, setMode] = useState<'today' | 'week' | 'sync'>('today'), [goal, setGoal] = useState(config.dailyGoal), [draft, setDraft] = useState(String(config.dailyGoal));
  useEffect(() => { setGoal(config.dailyGoal); setDraft(String(config.dailyGoal)); }, [config.dailyGoal]);
  const data = popupProgress(items, config.timezone);
  const value = mode === 'today' ? data.today : mode === 'week' ? stats.activity.filter(d => d.count > 0).length : data.synced;
  const maximum = mode === 'today' ? goal : mode === 'week' ? 7 : stats.implementations;
  const ratio = Math.min(1, value / Math.max(1, maximum));
  const label = mode === 'today' ? 'Today’s unique implementations' : mode === 'week' ? 'Active days this week' : 'Local sync confirmations';
  return <section className="popup-overview" aria-label="Practice cockpit">
    <div className="popup-headline"><div><p className="eyebrow">YOUR NEXT ARC STARTS HERE</p><h1>{stats.currentStreak ? 'Keep the streak alive.' : 'One solve. New momentum.'}</h1></div><span className="streak-counter"><strong>{stats.currentStreak}</strong><span>day streak</span></span></div>
    <div className="popup-week" role="list" aria-label="Last seven accepted days">{stats.activity.map((d, i) => <div role="listitem" key={d.day} aria-label={`${d.day}: ${d.count} captured accepted events`} aria-current={i === 6 ? 'date' : undefined}><span>{new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(d.day + 'T12:00:00Z'))}</span><span className={`day-dot ${d.count ? 'done' : ''} ${i === 6 ? 'today' : ''}`} aria-hidden="true">{d.count ? '✓' : '·'}</span></div>)}</div>
    <div className="gauge-panel"><div className="gauge-controls"><label className="sr-only" htmlFor="gauge-mode">Speedometer metric</label><select id="gauge-mode" value={mode} onChange={e => setMode(e.target.value as typeof mode)}><option value="today">Today’s pace</option><option value="week">Active week</option><option value="sync">Sync progress</option></select>{mode === 'today' && <label className="daily-goal">Daily target<input type="number" min={1} max={100} value={draft} disabled={busy} title="1–100; saves on Enter or leaving the field" onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} onBlur={e => {
      const next = Number(e.target.value); if (!Number.isInteger(next) || next < 1 || next > 100) { setDraft(String(goal)); return; }
      if (next === config.dailyGoal) return;
      setGoal(next); void run(async () => { try { await command('configure', { config: { dailyGoal: next } }); } catch (e) { setGoal(config.dailyGoal); setDraft(String(config.dailyGoal)); throw e; } });
    }} /></label>}</div>
      <div className={`speedometer ${entered ? 'settled' : ''}`} onAnimationEnd={() => setEntered(true)} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={Math.max(1, maximum)} aria-valuenow={Math.min(value, Math.max(1, maximum))} aria-valuetext={`${value} of ${maximum}${mode === 'today' ? ' daily target' : ''}`}>
        <svg viewBox="0 0 260 160" aria-hidden="true"><path className="gauge-track" d="M26 128 A104 104 0 0 1 234 128" pathLength="100"/><path className="gauge-fill" d="M26 128 A104 104 0 0 1 234 128" pathLength="100" style={{ '--gauge-offset': 100 * (1 - ratio) } as CSSProperties}/>{Array.from({ length: 11 }, (_, n) => <line key={n} x1="130" y1="37" x2="130" y2={n % 5 ? '42' : '47'} className="gauge-tick" transform={`rotate(${-90 + n * 18} 130 128)`}/>)}<g className="gauge-needle" style={{ '--needle-angle': `${-90 + ratio * 180}deg` } as CSSProperties}><path d="M126 124 L130 57 L134 124 Z"/></g><circle className="gauge-hub" cx="130" cy="128" r="7"/></svg>
        <div className="gauge-value"><strong>{value}<small> / {maximum}</small></strong><span>{label}</span></div>
      </div><p className="gauge-caption">{mode === 'today' ? 'Exact repeats don’t advance your target.' : mode === 'week' ? 'Days with captured accepted events · last 7 days.' : 'Local confirmations; remote state needs verification.'}</p>
    </div>
    <dl className="popup-numbers"><div><dt>Tracked problems</dt><dd>{stats.tracked}</dd></div><div><dt>To review</dt><dd>{pending}</dd></div><div><dt>Best streak</dt><dd>{stats.longestStreak}<small> d</small></dd></div></dl>
    <div className="popup-difficulty" aria-label="LeetCode native difficulty counts">{data.difficulty.map(d => <span key={d.label}>{d.label}<strong>{d.count}</strong></span>)}</div>
    <div className="platforms" aria-label="Platform availability"><button className={filter === 'all' ? 'active' : ''} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button><button className={filter === 'leetcode' ? 'active' : ''} aria-pressed={filter === 'leetcode'} onClick={() => setFilter('leetcode')}>LeetCode</button>{['CF', 'CC', 'HR'].map(p => <button key={p} disabled title="Coming later">{p}<span className="sr-only"> — coming later</span></button>)}</div>
    <p className="popup-scope">{config.timezone} · local captures, including manual declarations</p>
  </section>;
}
