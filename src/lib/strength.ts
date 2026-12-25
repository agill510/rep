import { fromUnit, dayKey } from './stats';
import type { Entry, Exercise, State, Unit } from './types';

/**
 * Strength progress, measured against the signup starting points.
 * - Weighted exercises: the weight used on each rep (Entry.w). Progress = heaviest weight vs. starting weight.
 * - Bodyweight and timed exercises: whole sets logged by tapping the count (Entry.set). Progress = best set vs. starting best effort.
 */

/** Sensible first weight when signup didn't ask about this exercise: same rule as the signup add-chips. */
export const defaultWeightKg = (ex: Exercise) => fromUnit(Math.round(ex.max / 4 / 5) * 5, 'lb');

export const startWeightKg = (state: State, ex: Exercise) => state.baselines[ex.id] ?? defaultWeightKg(ex);
export const currentWeightKg = (state: State, ex: Exercise) => state.weights?.[ex.id] ?? startWeightKg(state, ex);

/** Weight step for the +/- buttons and sliders: 2.5 lb or 2.5 kg. */
export const weightStep = (_unit?: Unit) => 2.5;
/** Round a displayed weight to the nearest step. */
export const roundW = (v: number) => Math.round(v / 2.5) * 2.5;

export const heaviestKg = (entries: Entry[], id: string) =>
  entries.reduce((m, e) => (e.ex === id && e.n > 0 && e.w != null && e.w > m ? e.w : m), 0);

export const bestSet = (entries: Entry[], id: string) => entries.reduce((m, e) => (e.ex === id && e.set && e.n > m ? e.n : m), 0);

/** Starting best effort for bodyweight/timed exercises, if signup asked. */
export const startSet = (state: State, id: string): number | undefined => state.baselines[id];

/** Per-day maximum of weight (kg) or set size, for charts. */
export function dailyMax(entries: Entry[], id: string, what: 'weight' | 'set') {
  const out: Record<string, number> = {};
  for (const e of entries) {
    if (e.ex !== id || e.n <= 0) continue;
    const v = what === 'weight' ? e.w : e.set ? e.n : undefined;
    if (v == null) continue;
    const k = dayKey(e.at);
    if (v > (out[k] ?? 0)) out[k] = v;
  }
  return out;
}

/** A new personal record from this tap, if any. */
export type PR = { ex: string; kind: 'weight' | 'set'; value: number; prev: number; start: number };

export function checkPR(state: State, ex: Exercise, n: number, opts: { w?: number; set?: boolean }): PR | null {
  if (n <= 0) return null;
  if (ex.kind === 'weight' && opts.w != null) {
    const start = startWeightKg(state, ex);
    const prev = Math.max(heaviestKg(state.entries, ex.id), start);
    // Only beat-the-best counts, and the first lift at your starting weight is not a PR.
    if (opts.w > prev + 0.01) return { ex: ex.id, kind: 'weight', value: opts.w, prev, start };
    return null;
  }
  if (ex.kind !== 'weight' && opts.set) {
    const start = startSet(state, ex.id) ?? 0;
    const prev = Math.max(bestSet(state.entries, ex.id), start);
    if (prev > 0 && n > prev) return { ex: ex.id, kind: 'set', value: n, prev, start };
  }
  return null;
}

/** Set by the PR popup so Progress opens on that exercise's strength view. */
export const progressNav: { ex: string | null } = { ex: null };
