import { describe, expect, it } from '@jest/globals';

import { ALL_BADGES, earnedIds, isEarned, REP_BADGES, STREAK_BADGES } from '../lib/badges';
import { EXERCISES } from '../lib/exercises';
import { EXERCISE_MUSCLES, MUSCLE_NAMES, muscleMap, muscleShare, muscleSources, type Muscle } from '../lib/muscles';
import { minuteFor } from '../lib/reminders';
import * as S from '../lib/strength';
import { addDays, byDay, dayKey, streaks } from '../lib/stats';
import type { Entry } from '../lib/types';

const entry = (ex: string, n: number, daysAgo: number): Entry => ({ id: `${ex}${n}${daysAgo}`, ex, n, at: addDays(new Date(), -daysAgo).getTime() });

describe('exercise to muscle map', () => {
  it('covers every built-in exercise and machine', () => {
    for (const ex of EXERCISES) expect(EXERCISE_MUSCLES[ex.id]).toBeDefined();
  });
  it('splits each rep into weights that add up to 1, using known muscles', () => {
    for (const [ex, w] of Object.entries(EXERCISE_MUSCLES)) {
      const sum = Object.values(w).reduce((a, b) => a + b, 0);
      expect([ex, Math.round(sum * 1000) / 1000]).toEqual([ex, 1]);
      for (const m of Object.keys(w)) expect(MUSCLE_NAMES).toHaveProperty(m);
    }
  });
  it('lets one muscle be fed by several exercises', () => {
    const pct = muscleShare({ pushup: 100, bench: 100, dip: 100 });
    const src = muscleSources({ pushup: 100, bench: 100, dip: 100 }, 'chest');
    expect(src.map((s) => s.ex).sort()).toEqual(['bench', 'dip', 'pushup']);
    expect(src.reduce((a, s) => a + s.pct, 0)).toBeCloseTo(100);
    expect(Object.values(pct).reduce((a, b) => a + (b ?? 0), 0)).toBeCloseTo(100);
  });
  it('counts custom exercises evenly across the muscles the user picked', () => {
    const map = muscleMap([{ id: 'c-1', muscles: ['glutes', 'hamstrings'] }]);
    const pct = muscleShare({ 'c-1': 50 }, map);
    expect(pct.glutes).toBeCloseTo(50);
    expect(pct.hamstrings).toBeCloseTo(50);
    expect(pct.chest).toBeUndefined();
  });
  it('ignores unknown muscle names on custom exercises', () => {
    const map = muscleMap([{ id: 'c-2', muscles: ['nope', 'abs'] }]);
    expect(map['c-2']).toEqual({ abs: 1 } as Partial<Record<Muscle, number>>);
  });
});

describe('streaks', () => {
  it('counts consecutive days up to today and the longest run', () => {
    const days = byDay([entry('pushup', 10, 0), entry('pushup', 10, 1), entry('pushup', 10, 2), entry('situp', 5, 5), entry('situp', 5, 6), entry('situp', 5, 7), entry('situp', 5, 8)]);
    const s = streaks(days);
    expect(s.current).toBe(3);
    expect(s.longest).toBe(4);
    expect(s.total).toBe(7);
  });
  it('groups entries by local day', () => {
    const d = byDay([entry('pushup', 10, 0), entry('pushup', 5, 0), entry('squat', 3, 0)]);
    expect(d[dayKey(new Date())]).toEqual({ pushup: 15, squat: 3 });
  });
});

describe('badges', () => {
  it('has the 6 streak and 8 rep milestones asked for', () => {
    expect(STREAK_BADGES.map((b) => b.goal)).toEqual([7, 14, 30, 90, 180, 365]);
    expect(REP_BADGES.map((b) => b.goal)).toEqual([100, 1000, 2500, 5000, 10000, 25000, 50000, 100000]);
    expect(new Set(ALL_BADGES.map((b) => b.id)).size).toBe(14);
  });
  it('earns streak badges from the longest streak and rep badges from total reps', () => {
    expect(earnedIds(14, 999)).toEqual(['streak-7', 'streak-14', 'reps-100']);
    expect(isEarned(REP_BADGES[1], 0, 1000)).toBe(true);
    expect(earnedIds(0, 0)).toEqual([]);
  });
});

describe('reminder timing', () => {
  it('always lands between 3 and 7 PM local and varies from day to day', () => {
    const mins = Array.from({ length: 365 }, (_, i) => minuteFor(addDays(new Date(2026, 0, 1), i)));
    expect(Math.min(...mins)).toBeGreaterThanOrEqual(15 * 60);
    expect(Math.max(...mins)).toBeLessThanOrEqual(19 * 60);
    expect(new Set(mins).size).toBeGreaterThan(100);
  });
  it('gives the same time for the same day, so rescheduling never moves it', () => {
    expect(minuteFor(new Date(2026, 11, 8, 9))).toBe(minuteFor(new Date(2026, 11, 8, 22)));
  });
});

describe('strength progress from starting points', () => {
  const curl = EXERCISES.find((e) => e.id === 'curl')!;
  const pushup = EXERCISES.find((e) => e.id === 'pushup')!;
  const base = (entries: Entry[], baselines: Record<string, number> = {}) =>
    ({ onboarded: true, profile: {}, unit: 'lb', baselines, rows: [], entries, steps: {}, stepGoal: 8000, customExercises: [], events: [] }) as never;
  const lift = (w: number, daysAgo = 1): Entry => ({ ...entry('curl', 10, daysAgo), w });
  const set = (n: number, daysAgo = 1): Entry => ({ ...entry('pushup', n, daysAgo), set: true });

  it('finds the heaviest weight and best set', () => {
    expect(S.heaviestKg([lift(4.5), lift(9), lift(6.8)], 'curl')).toBe(9);
    expect(S.bestSet([set(12), entry('pushup', 40, 1), set(18)], 'pushup')).toBe(18);
  });
  it('counts a heavier weight than both the start and past lifts as a PR', () => {
    const st = base([lift(6.8)], { curl: 4.5 });
    expect(S.checkPR(st, curl, 10, { w: 6.8 })).toBeNull();
    expect(S.checkPR(st, curl, 10, { w: 9 })).toMatchObject({ kind: 'weight', value: 9, prev: 6.8, start: 4.5 });
  });
  it('does not call the first lift at the starting weight a PR', () => {
    expect(S.checkPR(base([], { curl: 4.5 }), curl, 10, { w: 4.5 })).toBeNull();
  });
  it('counts a bigger set than the start as a bodyweight PR, but not loose reps', () => {
    const st = base([set(20)], { pushup: 15 });
    expect(S.checkPR(st, pushup, 22, { set: true })).toMatchObject({ kind: 'set', value: 22, prev: 20 });
    expect(S.checkPR(st, pushup, 30, {})).toBeNull();
  });
  it('keeps the best value per day for charts', () => {
    const d = S.dailyMax([lift(4.5, 2), lift(9, 2), lift(6.8, 1)], 'curl', 'weight');
    expect(Object.values(d).sort()).toEqual([6.8, 9]);
  });
});
