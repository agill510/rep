import type { Entry, Exercise, Unit } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const LB = 2.20462;
export const toUnit = (kg: number, unit: Unit) => (unit === 'lb' ? kg * LB : kg);
export const fromUnit = (v: number, unit: Unit) => (unit === 'lb' ? v / LB : v);
export const fmtW = (kg: number, unit: Unit) => `${Math.round(toUnit(kg, unit) / 2.5) * 2.5} ${unit}`;
export const num = (n: number) => n.toLocaleString('en-US');

export const fmtHeight = (cm: number, unit: Unit) => {
  if (unit === 'kg') return `${Math.round(cm)} cm`;
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}′${inches % 12}″`;
};

/** Local calendar day as YYYY-MM-DD (never UTC). */
export const dayKey = (t: number | Date) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const keyToDate = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

/** Totals per day: { '2026-12-07': { pushup: 60, situp: 40 } } */
export function byDay(entries: Entry[]) {
  const out: Record<string, Record<string, number>> = {};
  for (const e of entries) {
    const k = dayKey(e.at);
    const d = (out[k] ??= {});
    d[e.ex] = (d[e.ex] ?? 0) + e.n;
  }
  // Drop exercises that were tapped up and back down to zero.
  for (const k of Object.keys(out)) {
    for (const ex of Object.keys(out[k])) if (out[k][ex] <= 0) delete out[k][ex];
    if (!Object.keys(out[k]).length) delete out[k];
  }
  return out;
}

export const dayTotal = (d?: Record<string, number>) => Object.values(d ?? {}).reduce((a, b) => a + b, 0);

export function streaks(days: Record<string, unknown>) {
  const has = (d: Date) => !!days[dayKey(d)];
  const today = new Date();
  let cur = 0;
  let d = has(today) ? today : addDays(today, -1);
  while (has(d)) {
    cur++;
    d = addDays(d, -1);
  }
  const keys = Object.keys(days).sort();
  let longest = 0, run = 0, prev: Date | null = null;
  for (const k of keys) {
    const dt = keyToDate(k);
    run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = dt;
  }
  return { current: cur, longest: Math.max(longest, cur), total: keys.length };
}

/** Last 7 days ending today, oldest first. */
export const last7 = () => Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));

/** Calendar weeks (Mon-first) for a month; null pads the edges. */
export function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const daysIn = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(lead).fill(null)];
  for (let i = 1; i <= daysIn; i++) cells.push(new Date(year, month, i));
  while (cells.length % 7) cells.push(null);
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export const lookup = (all: Exercise[], id: string): Exercise =>
  all.find((e) => e.id === id) ?? { id, name: 'Exercise', group: '', kind: 'bw', max: 100 };

export const unitLabel = (ex: Exercise, unit: Unit) => (ex.kind === 'time' ? 'sec' : ex.kind === 'weight' ? unit : 'reps');

export const relDay = (k: string) => {
  const today = dayKey(new Date());
  if (k === today) return 'Today';
  if (k === dayKey(addDays(new Date(), -1))) return 'Yesterday';
  return keyToDate(k).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};
