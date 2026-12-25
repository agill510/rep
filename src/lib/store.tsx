import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { DEFAULT_ROWS, EXERCISES } from './exercises';
import { addDays, uid } from './stats';
import { useCloudSync, type Cloud } from './sync';
import type { AnalyticsEvent, Entry, Exercise, State } from './types';

const KEY = 'repped:v2';

const initial: State = {
  onboarded: false,
  profile: { name: '', age: 21, weightKg: 75, heightCm: 175 },
  unit: 'lb',
  baselines: { pushup: 20 },
  rows: DEFAULT_ROWS,
  entries: [],
  steps: {},
  stepGoal: 10000,
  customExercises: [],
  events: [],
};

/**
 * Web preview only: about five weeks of believable daily reps (with a few rest days)
 * so the streak, calendar and Progress screens have something to show.
 */
function sampleEntries(): Entry[] {
  const out: Entry[] = [];
  const skip = new Set([3, 9, 10, 17, 24, 30]); // days ago with no training
  for (let back = 34; back >= 1; back--) {
    if (skip.has(back)) continue;
    const day = addDays(new Date(), -back);
    const growth = (34 - back) / 34;
    const add = (ex: string, base: number, spread: number, hour: number) => {
      const n = Math.round(base * (0.8 + growth * 0.5) + ((back * 7) % spread));
      const at = new Date(day);
      at.setHours(hour, (back * 13) % 60);
      out.push({ id: uid(), ex, n, at: at.getTime() });
    };
    add('pushup', 40, 15, 8);
    add('situp', 35, 12, 12);
    if (back % 2 === 0) add('pullup', 10, 5, 18);
    add('squat', 45, 20, 19);
    // A whole set of push-ups every few days, slowly climbing from the signup starting point (20).
    if (back % 3 === 1) {
      const at = new Date(day);
      at.setHours(7, 5);
      out.push({ id: uid(), ex: 'pushup', n: Math.round(18 + growth * 9), at: at.getTime(), set: true });
    }
  }
  return out;
}

type Ctx = {
  state: State;
  ready: boolean;
  set: (fn: (s: State) => State) => void;
  track: (name: string, props?: AnalyticsEvent['props']) => void;
  log: (ex: string, n: number, opts?: { w?: number; set?: boolean }) => void;
  reset: () => void;
  /** Replace everything (backup restore or account data). */
  restore: (s: State) => void;
  /** Account and cloud sync (Supabase). */
  cloud: Cloud<State>;
  allExercises: Exercise[];
};

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Sample history only in the web preview. The installable web app (EXPO_PUBLIC_DEMO=0) starts empty.
  const isWeb = Platform.OS === 'web' && process.env.EXPO_PUBLIC_DEMO !== '0';

  useEffect(() => {
    (async () => {
      let loaded: State | null = null;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) loaded = { ...initial, ...JSON.parse(raw) };
      } catch {}
      // Design preview builds open straight on Train with a sample profile (reset on You replays sign-up).
      if (!loaded && isWeb)
        loaded = process.env.EXPO_PUBLIC_PREVIEW === '1'
          ? { ...initial, entries: sampleEntries(), onboarded: true, rows: [...DEFAULT_ROWS, 'bench'], profile: { ...initial.profile, name: 'Anmol' }, baselines: { pushup: 20, bench: 95 } }
          : { ...initial, entries: sampleEntries() };
      if (loaded) setState(loaded);
      setReady(true);
    })();
  }, [isWeb]);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 300);
  }, [state, ready]);

  const set = useCallback((fn: (s: State) => State) => setState(fn), []);

  /** Analytics: kept on device (last 200). Swap the body for PostHog capture() later. */
  const track = useCallback((name: string, props?: AnalyticsEvent['props']) => {
    if (__DEV__) console.log('[track]', name, props ?? '');
    setState((s) => ({ ...s, events: [{ name, at: Date.now(), props }, ...s.events].slice(0, 200) }));
  }, []);

  /** Add (or with a negative n, take back) reps for today. Quick taps within a minute merge into one entry. */
  const log = useCallback((ex: string, n: number, opts?: { w?: number; set?: boolean }) => {
    setState((s) => {
      const now = Date.now();
      const last = s.entries[s.entries.length - 1];
      // Quick taps on the same exercise (same weight) merge into one entry; whole sets always stay separate.
      if (!opts?.set && last && !last.set && last.ex === ex && last.w === opts?.w && now - last.at < 60000) {
        const merged = { ...last, n: last.n + n, at: now };
        const rest = s.entries.slice(0, -1);
        return { ...s, entries: merged.n === 0 ? rest : [...rest, merged] };
      }
      const e: Entry = { id: uid(), ex, n, at: now };
      if (opts?.w != null) e.w = opts.w;
      if (opts?.set) e.set = true;
      return { ...s, entries: [...s.entries, e] };
    });
  }, []);

  const reset = useCallback(() => {
    setState({ ...initial, entries: isWeb ? sampleEntries() : [] });
  }, [isWeb]);

  useEffect(() => {
    // Web preview: the page around the phone can ask the app to start over.
    if (!isWeb || typeof window === 'undefined') return;
    const onMsg = (e: MessageEvent) => {
      if (e.data === 'repped:reset') reset();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [reset, isWeb]);

  const restore = useCallback((s: State) => setState({ ...initial, ...s }), []);
  const cloud = useCloudSync({ app: 'rep', state, ready, replace: restore, isEmpty: (s: State) => s.entries.length === 0, onSignOut: reset });

  const allExercises = [...EXERCISES, ...state.customExercises];

  return (
    <StoreCtx.Provider value={{ state, ready, set, track, log, reset, restore, cloud, allExercises }}>
      {children}
    </StoreCtx.Provider>
  );
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}
