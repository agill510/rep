export type Muscle =
  | 'chest' | 'shoulders' | 'biceps' | 'triceps' | 'forearms' | 'abs' | 'obliques'
  | 'quads' | 'calves' | 'traps' | 'lats' | 'lowerback' | 'glutes' | 'hamstrings';

export const MUSCLE_NAMES: Record<Muscle, string> = {
  chest: 'Chest', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms',
  abs: 'Abs', obliques: 'Obliques', quads: 'Quads', calves: 'Calves', traps: 'Traps', lats: 'Lats',
  lowerback: 'Lower back', glutes: 'Glutes', hamstrings: 'Hamstrings',
};

/** Share of each rep that goes to each muscle (rough, sums to 1 per exercise). */
export const EXERCISE_MUSCLES: Record<string, Partial<Record<Muscle, number>>> = {
  pushup: { chest: 0.5, triceps: 0.25, shoulders: 0.15, abs: 0.1 },
  situp: { abs: 0.7, obliques: 0.2, quads: 0.1 },
  pullup: { lats: 0.5, biceps: 0.25, forearms: 0.15, traps: 0.1 },
  squat: { quads: 0.5, glutes: 0.3, hamstrings: 0.1, calves: 0.1 },
  dip: { triceps: 0.5, chest: 0.3, shoulders: 0.2 },
  lunge: { quads: 0.45, glutes: 0.35, hamstrings: 0.2 },
  burpee: { quads: 0.25, chest: 0.25, shoulders: 0.15, abs: 0.15, calves: 0.2 },
  jumpjack: { calves: 0.4, shoulders: 0.3, quads: 0.3 },
  crunch: { abs: 0.85, obliques: 0.15 },
  legraise: { abs: 0.7, obliques: 0.1, quads: 0.2 },
  chinup: { biceps: 0.4, lats: 0.45, forearms: 0.15 },
  plank: { abs: 0.6, obliques: 0.2, shoulders: 0.2 },
  bench: { chest: 0.55, triceps: 0.25, shoulders: 0.2 },
  bbsquat: { quads: 0.45, glutes: 0.3, hamstrings: 0.1, lowerback: 0.15 },
  deadlift: { hamstrings: 0.3, glutes: 0.25, lowerback: 0.25, traps: 0.1, forearms: 0.1 },
  ohp: { shoulders: 0.6, triceps: 0.3, traps: 0.1 },
  curl: { biceps: 0.8, forearms: 0.2 },
  row: { lats: 0.45, traps: 0.2, biceps: 0.2, lowerback: 0.15 },
  latpd: { lats: 0.6, biceps: 0.3, forearms: 0.1 },
  legpress: { quads: 0.6, glutes: 0.3, hamstrings: 0.1 },
  chestpress: { chest: 0.65, triceps: 0.2, shoulders: 0.15 },
  cablerow: { lats: 0.5, traps: 0.25, biceps: 0.25 },
  legext: { quads: 1 },
  legcurl: { hamstrings: 1 },
  shoulderpress: { shoulders: 0.7, triceps: 0.3 },
  pushdown: { triceps: 1 },
  calf: { calves: 1 },
};

/** Percent of all (weighted) reps that hit each muscle. */
type MuscleMap = Record<string, Partial<Record<Muscle, number>>>;

/** Built-in map plus the user's custom exercises, whose reps split evenly across the muscles they picked. */
export function muscleMap(custom: { id: string; muscles?: string[] }[] = []): MuscleMap {
  const out: MuscleMap = { ...EXERCISE_MUSCLES };
  for (const ex of custom) {
    const ms = (ex.muscles ?? []).filter((m): m is Muscle => m in MUSCLE_NAMES);
    if (ms.length) out[ex.id] = Object.fromEntries(ms.map((m) => [m, 1 / ms.length]));
  }
  return out;
}

export function muscleShare(totals: Record<string, number>, map: MuscleMap = EXERCISE_MUSCLES) {
  const m: Partial<Record<Muscle, number>> = {};
  let sum = 0;
  for (const [ex, n] of Object.entries(totals)) {
    const weights = map[ex];
    if (!weights) continue;
    for (const [mu, w] of Object.entries(weights) as [Muscle, number][]) {
      m[mu] = (m[mu] ?? 0) + n * w;
      sum += n * w;
    }
  }
  const pct: Partial<Record<Muscle, number>> = {};
  for (const [mu, v] of Object.entries(m) as [Muscle, number][]) pct[mu] = sum ? (v / sum) * 100 : 0;
  return pct;
}

/** Deeper green = bigger share of reps; grey = never worked. */
export const HEAT = [
  { min: 25, color: '#2AA50F', label: '25%+' },
  { min: 12, color: '#3DF115', label: '12–25%' },
  { min: 5, color: '#9AF286', label: '5–12%' },
  { min: 0.01, color: '#D5FACD', label: 'Under 5%' },
];
export const UNWORKED = '#21281F';
export const heatColor = (pct?: number) => (pct ? HEAT.find((h) => pct >= h.min)?.color ?? UNWORKED : UNWORKED);

/** Reverse map: for each muscle, the exercises and machines that work it, strongest first. */
export const reverseMap = (map: MuscleMap) => {
  const out = Object.fromEntries((Object.keys(MUSCLE_NAMES) as Muscle[]).map((m) => [m, [] as { ex: string; weight: number }[]])) as Record<Muscle, { ex: string; weight: number }[]>;
  for (const [ex, weights] of Object.entries(map))
    for (const [m, w] of Object.entries(weights) as [Muscle, number][]) out[m].push({ ex, weight: w });
  for (const m of Object.keys(out) as Muscle[]) out[m].sort((a, b) => b.weight - a.weight);
  return out;
};
export const MUSCLE_EXERCISES = reverseMap(EXERCISE_MUSCLES);

/** Which logged exercises fed one muscle, as % of that muscle's work. */
export function muscleSources(totals: Record<string, number>, muscle: Muscle, map: MuscleMap = EXERCISE_MUSCLES) {
  const rows = reverseMap(map)[muscle]
    .map(({ ex, weight }) => ({ ex, v: (totals[ex] ?? 0) * weight }))
    .filter((r) => r.v > 0);
  const sum = rows.reduce((a, r) => a + r.v, 0);
  return rows.map((r) => ({ ex: r.ex, pct: (r.v / sum) * 100 })).sort((a, b) => b.pct - a.pct);
}
