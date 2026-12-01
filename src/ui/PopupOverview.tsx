import { useEffect, useState, type CSSProperties } from 'react';
import type { Config, Item } from '../core/domain';
import { type metrics, popupProgress } from '../core/metrics';
import { currentGoal, goalProgress } from '../core/streak-goal';
import { command } from './api';

function InstrumentDial({ value, maximum, label, detail, main = false, settled, settle }: { value: number; maximum: number; label: string; detail: string; main?: boolean; settled: boolean; settle?: () => void }) {
  const ratio = Math.min(1, value / Math.max(1, maximum));
  const point = (angle: number) => { const r = angle * Math.PI / 180; return `${150 + 112 * Math.sin(r)} ${145 - 112 * Math.cos(r)}`; };
  const arc = `M${point(-130)} A112 112 0 1 1 ${point(130)}`;
  return <div className={`instrument-dial ${main ? 'main-dial' : 'aux-dial'} ${settled ? 'settled' : ''}`} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={maximum} aria-valuenow={Math.min(value, maximum)} aria-valuetext={`${value} ${label}; ${detail}`}>
    <svg viewBox="0 0 300 250" aria-hidden="true"><path d={arc} className="instrument-track"/><path d={arc} className="instrument-fill" pathLength="100" style={{ '--dial-offset': 100 * (1 - ratio) } as CSSProperties}/>{Array.from({ length: 27 }, (_, n) => <line key={n} x1="150" y1="44" x2="150" y2={n % 13 ? '54' : '60'} transform={`rotate(${-130 + n * 10} 150 145)`} className={n / 26 < ratio ? 'instrument-tick lit' : 'instrument-tick'}/>)}{main && [0, 0.25, 0.5, 0.75, 1].map(n => { const r = (-130 + n * 260) * Math.PI / 180; return <text key={n} x={150 + 85 * Math.sin(r)} y={150 - 85 * Math.cos(r)} className="dial-scale">{Math.round(maximum * n)}</text>; })}<g className="instrument-needle" style={{ '--dial-angle': `${-130 + ratio * 260}deg` } as CSSProperties} onAnimationEnd={settle}><path d="M147 145 L150 69 L153 145 Z"/></g><circle cx="150" cy="145" r="6" className="instrument-hub"/></svg>
    <div className="instrument-readout"><span>{label}</span><strong>{String(value).padStart(main ? 3 : 1, '0')}</strong><small>{detail}</small></div>
  </div>;
}
export function PopupOverview({ items, config, stats, busy, run }: { items: Item[]; config: Config; stats: ReturnType<typeof metrics>; busy: boolean; run: (action: () => Promise<unknown>) => Promise<void> }) {
  const [settled, setSettled] = useState(false), [draft, setDraft] = useState(String(config.dailyGoal));
  useEffect(() => setDraft(String(config.dailyGoal)), [config.dailyGoal]);
  const data = popupProgress(items, config.timezone), active = stats.activity.filter(d => d.count > 0).length;
  const goal = currentGoal(config), progress = goal ? goalProgress(goal) : null;
  return <section className="instrument-overview" aria-label="Practice instrument cluster">
    <div className="cluster-heading"><span className="eyebrow">YOUR PRACTICE. IN GEAR.</span><span className="startup-label" aria-hidden="true">INSTRUMENT CHECK</span><span className="mono">@{config.accountKey}</span></div>
    <div className="instrument-cluster"><div className="instrument-side"><InstrumentDial value={data.today} maximum={config.dailyGoal} label="Today" detail={`${data.today} / ${config.dailyGoal} unique implementations`} settled={settled}/><label className="target-control">Daily target<input type="number" min={1} max={100} value={draft} disabled={busy} title="Saves on Enter or leaving the field" onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} onBlur={e => {
      const next = Number(e.target.value); if (!Number.isInteger(next) || next < 1 || next > 100) { setDraft(String(config.dailyGoal)); return; }
      if (next !== config.dailyGoal) void run(async () => { try { await command('configure', { config: { dailyGoal: next } }); } catch (e) { setDraft(String(config.dailyGoal)); throw e; } });
    }}/></label><div className="streak-pair"><span><strong>{stats.currentStreak}</strong> current streak</span><span><strong>{stats.longestStreak}</strong> best streak</span></div></div>
    <div className="main-instrument"><InstrumentDial value={progress?.days ?? 0} maximum={goal?.target ?? 1} label="Streak commitment" detail={goal ? `${progress!.days} / ${goal.target} days${progress!.completed ? " · completed" : ""}` : stats.tracked ? "Choose your streak goal" : "First solve, then choose a goal"} main settled={settled} settle={() => setSettled(true)}/><div className="problem-odometer" role="group" aria-label="Total problems solved"><strong>{stats.tracked}</strong><span>Total problems solved<small>Recorded locally</small></span></div></div>
    <div className="instrument-side"><InstrumentDial value={active} maximum={7} label="Active week" detail={`${active} / 7 recorded days`} settled={settled}/><div className="sync-instrument"><span>Local sync confirmations</span><strong>{data.synced}<small> / {stats.implementations}</small></strong><div role="meter" aria-label="Local sync confirmations" aria-valuemin={0} aria-valuemax={Math.max(1, stats.implementations)} aria-valuenow={data.synced}><span className={settled ? 'sync-bar settled' : 'sync-bar'} style={{ '--sync-width': `${100 * data.synced / Math.max(1, stats.implementations)}%` } as CSSProperties}/></div><small>Remote state needs verification</small></div></div></div>
    <div className="cluster-bottom"><div className="popup-week" role="list" aria-label="Last seven accepted days">{stats.activity.map((d, i) => <div role="listitem" key={d.day} aria-label={`${d.day}: ${d.count} captured accepted events`} aria-current={i === 6 ? 'date' : undefined}><span>{new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(d.day + 'T12:00:00Z'))}</span><span className={`day-dot ${d.count ? 'done' : ''} ${i === 6 ? 'today' : ''}`} aria-hidden="true">{d.count ? '✓' : '·'}</span></div>)}</div><div className="popup-difficulty" aria-label="LeetCode native difficulty counts">{data.difficulty.map(d => <span key={d.label}>{d.label}<strong>{d.count}</strong></span>)}</div></div>
    <p className="instrument-scope">{goal && goal.timezone !== config.timezone ? `Goal: ${goal.timezone} / display: ${config.timezone}` : config.timezone} · GitCat local captures, including manual declarations. Full LeetCode history is not inferred.</p>
  </section>;
}
