import { useEffect, useState, type CSSProperties } from 'react';
import type { Config, Item } from '../core/domain';
import { type metrics, popupProgress } from '../core/metrics';
import { currentGoal, goalProgress } from '../core/streak-goal';
import { command } from './api';
export function PopupOverview({ items, config, stats, progress: pace, busy, run }: { items: Item[]; config: Config; stats: ReturnType<typeof metrics>; progress?: ReturnType<typeof popupProgress>; busy: boolean; run: (action: () => Promise<unknown>) => Promise<void> }) {
  const [draft, setDraft] = useState(String(config.dailyGoal));
  useEffect(() => setDraft(String(config.dailyGoal)), [config.dailyGoal]);
  const data = pace ?? popupProgress(items, config.timezone), goal = currentGoal(config), progress = goal ? goalProgress(goal) : null;
  return <section className="popup-overview" aria-label="Practice summary">
    <div className="popup-hero"><div><span className="eyebrow">KEEP SHOWING UP</span><strong>{stats.currentStreak}<small> day streak</small></strong><span className="muted">Best {stats.longestStreak} days</span></div><div className="popup-total" role="group" aria-label="Total problems solved"><strong>{stats.tracked}</strong><span>problems recorded</span><small>{stats.implementations} implementations</small></div></div>
    <div className="popup-target"><strong>Today <span className="mono">{data.today}/{config.dailyGoal}</span></strong><label>Daily target<input type="number" min={1} max={100} value={draft} disabled={busy} title="Saves on Enter or leaving the field" onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} onBlur={e => {
      const next = Number(e.target.value); if (!Number.isInteger(next) || next < 1 || next > 100) { setDraft(String(config.dailyGoal)); return; }
      if (next !== config.dailyGoal) void run(async () => { try { await command('configure', { config: { dailyGoal: next } }); } catch (e) { setDraft(String(config.dailyGoal)); throw e; } });
    }}/></label></div>
    <div className="target-segments" role="meter" aria-label="Daily progress" aria-valuemin={0} aria-valuemax={config.dailyGoal} aria-valuenow={Math.min(data.today, config.dailyGoal)} aria-valuetext={`${data.today} unique implementations today; target ${config.dailyGoal}`}>{Array.from({ length: 12 }, (_, n) => <span key={n} className={n < 12 * Math.min(1, data.today / config.dailyGoal) ? 'filled' : ''}/>)}</div>
    <div className="popup-week" role="list" aria-label="Last seven accepted days">{stats.activity.map((d, i) => <div role="listitem" key={d.day} aria-label={`${d.day}: ${d.count} recorded events`} aria-current={i === 6 ? 'date' : undefined}><span>{new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(d.day + 'T12:00:00Z'))}</span><span className={`day-dot ${d.count ? 'done' : ''} ${i === 6 ? 'today' : ''}`} aria-hidden="true">{d.count ? '✓' : '·'}</span></div>)}</div>
    <div className="popup-difficulty" aria-label="LeetCode native difficulty counts">{data.difficulty.map(d => <span key={d.label}>{d.label}<strong>{d.count}</strong></span>)}</div>
    {goal && <div className="popup-pledge"><span>Streak commitment <strong>{progress!.days}/{goal.target} days{progress!.completed ? ' ✓' : ''}</strong></span><div role="progressbar" aria-label="Streak commitment" aria-valuemin={0} aria-valuemax={goal.target} aria-valuenow={progress!.days}><span style={{ '--progress': `${100 * progress!.days / goal.target}%` } as CSSProperties}/></div></div>}
    <p className="popup-scope">Local records · manual declarations included · {config.timezone}</p>
  </section>;
}
