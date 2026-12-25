export type Badge = { id: string; kind: 'streak' | 'reps'; goal: number; label: string; title: string };

const S = (goal: number, label: string, title: string): Badge => ({ id: `streak-${goal}`, kind: 'streak', goal, label, title });
const R = (goal: number, label: string): Badge => ({ id: `reps-${goal}`, kind: 'reps', goal, label, title: `${goal.toLocaleString('en-US')} reps` });

export const STREAK_BADGES: Badge[] = [
  S(7, '7 days', '7 day streak'),
  S(14, '2 weeks', '2 week streak'),
  S(30, '1 month', '1 month streak'),
  S(90, '3 months', '3 month streak'),
  S(180, '6 months', '6 month streak'),
  S(365, '1 year', '1 year streak'),
];

export const REP_BADGES: Badge[] = [
  R(100, '100'), R(1000, '1K'), R(2500, '2.5K'), R(5000, '5K'),
  R(10000, '10K'), R(25000, '25K'), R(50000, '50K'), R(100000, '100K'),
];

export const ALL_BADGES = [...STREAK_BADGES, ...REP_BADGES];

/** A streak badge is kept once earned, so it uses the longest streak, not the current one. */
export const isEarned = (b: Badge, longestStreak: number, totalReps: number) =>
  b.kind === 'streak' ? longestStreak >= b.goal : totalReps >= b.goal;

export const earnedIds = (longestStreak: number, totalReps: number) =>
  ALL_BADGES.filter((b) => isEarned(b, longestStreak, totalReps)).map((b) => b.id);

export const badgeById = (id: string) => ALL_BADGES.find((b) => b.id === id)!;

/** Set by the milestone popup so the You tab opens with the badges expanded. */
export const badgeNav = { open: false };
