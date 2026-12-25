export type Unit = 'lb' | 'kg';

/** bw = counted in reps, weight = machine/barbell (baseline is a max weight), time = seconds. */
export type ExKind = 'bw' | 'weight' | 'time';
/** muscles: for custom exercises, the muscles the user picked (each rep is split evenly across them). */
export type Exercise = { id: string; name: string; group: string; kind: ExKind; max: number; custom?: boolean; muscles?: string[] };

/** photo: profile picture as a small JPEG data URI (optional, added at sign-up or on You). */
export type Profile = { name: string; photo?: string | null; age: number; weightKg: number; heightCm: number };

/** One tap or quick-add on the counter. Daily totals are summed from these. */
/** w: weight used in kg (weighted exercises). set: logged as one whole set (tap the count), used for best-set progress. */
export type Entry = { id: string; ex: string; n: number; at: number; w?: number; set?: boolean };

export type AnalyticsEvent = { name: string; at: number; props?: Record<string, string | number | boolean> };

export type State = {
  onboarded: boolean;
  profile: Profile;
  unit: Unit;
  /** Starting point per exercise: reps, seconds, or max weight in kg. */
  baselines: Record<string, number>;
  /** Counter rows shown on the Train screen, in order. */
  rows: string[];
  entries: Entry[];
  /** Steps per local day, from the phone's step sensor. */
  steps: Record<string, number>;
  stepGoal: number;
  /** Day the streak celebration last showed, so it appears once per day. */
  celebrated?: string;
  /** Badge ids already shown in a popup. Undefined until first computed, so old data does not flood popups. */
  badgesSeen?: string[];
  /** Daily reminder. Off until the user allows notifications; arrives at a random time between 3 and 7 PM. */
  reminder?: { on: boolean };
  /** Current working weight per weighted exercise, in kg. Falls back to the signup starting point. */
  weights?: Record<string, number>;
  customExercises: Exercise[];
  events: AnalyticsEvent[];
  /** When the last backup file was saved (ISO). */
  lastBackup?: string | null;
};
