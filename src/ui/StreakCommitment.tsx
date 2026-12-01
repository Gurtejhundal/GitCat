import { useEffect, useRef, useState } from 'react';
import type { Config, Item } from '../core/domain';
import { currentGoal, goalOptions } from '../core/streak-goal';
import { command } from './api';
export function StreakCommitment({ config, items, hasHistory = items.length > 0, visible, busy, error, run }: { config: Config; items: Item[]; hasHistory?: boolean; visible: boolean; busy: boolean; error: string; run: (action: () => Promise<unknown>) => Promise<void> }) {
  const [dismissed, setDismissed] = useState(false), dialog = useRef<HTMLDialogElement>(null), opener = useRef(document.activeElement as HTMLElement | null);
  const goal = currentGoal(config), options = goalOptions(goal), eligible = visible && hasHistory && options.length > 0;
  useEffect(() => { if (eligible && !dismissed) dialog.current?.showModal(); return () => opener.current?.focus(); }, [eligible, dismissed]);
  if (!eligible || dismissed) return null;
  return <dialog ref={dialog} className="streak-dialog" aria-labelledby="streak-title" onCancel={e => { e.preventDefault(); setDismissed(true); }}><p className="eyebrow">ONE SOLVE. A LITTLE PROMISE.</p><h2 id="streak-title">{goal ? `${goal.target} days. You did that.` : 'Your first solve is in.'}</h2><p>{goal ? 'Ready for your next streak?' : 'How many days will you show up?'}</p>{error && <p role="alert" className="notice error">{error}</p>}<div className="streak-options">{options.map(target => <button className="primary" key={target} disabled={busy} onClick={() => void run(() => command('streak-goal', { target }))}><strong>{target}</strong> days</button>)}</div><p className="muted">A fresh challenge starts today. One recorded solve day at a time; missed days reset progress. No GitHub token or push needed.</p><button disabled={busy} onClick={() => setDismissed(true)}>Maybe later</button></dialog>;
}
