import { invariant, type Config, type Item, type StreakGoal } from './domain';
import { dayKey, streaksForDays } from './metrics';
export const currentGoal = (config: Config): StreakGoal | undefined => Object.hasOwn(config.streakGoals, config.accountKey) ? config.streakGoals[config.accountKey] : undefined;
export function goalProgress(goal: StreakGoal, now = new Date()) {
  const streak = streaksForDays(goal.days, dayKey(now.toISOString(), goal.timezone));
  const completed = streak.longestStreak >= goal.target;
  return { completed, days: completed ? goal.target : Math.min(goal.target, streak.currentStreak) };
}
export function goalOptions(goal?: StreakGoal): number[] {
  if (!goal) return [7, 15, 30];
  if (!goalProgress(goal).completed) return [];
  return goal.target < 30 ? [7, 15, 30].filter(n => n > goal.target) : [goal.target + 15, goal.target + 30, goal.target + 60].filter(n => n <= 3650);
}
export function recordGoalDays(goal: StreakGoal, items: Item[], now = new Date()): StreakGoal {
  if (goalProgress(goal, now).completed) return goal;
  const today = dayKey(now.toISOString(), goal.timezone);
  const days = [...new Set([...goal.days, ...items.map(i => dayKey(i.submission.acceptedAt, goal.timezone)).filter(d => d >= goal.startedOn && d <= today)])].sort();
  return days.join() === goal.days.join() ? goal : { ...goal, days };
}
export function chooseGoal(target: unknown, previous: StreakGoal | undefined, items: Item[], timezone: string, now = new Date()): StreakGoal {
  invariant(items.length > 0, 'Record your first accepted problem before choosing a streak');
  invariant(typeof target === 'number' && goalOptions(previous).includes(target), 'Choose an available streak goal');
  return recordGoalDays({ target, startedOn: dayKey(now.toISOString(), timezone), timezone, days: [] }, items, now);
}
