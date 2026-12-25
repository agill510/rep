import { Pedometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { readHealthStepsToday } from './healthSteps';
import { dayKey } from './stats';
import { useStore } from './store';

export type StepStatus = 'loading' | 'ok' | 'denied' | 'unavailable' | 'sample' | 'web';

/**
 * Today's steps from the phone's motion sensor.
 * - iOS: Core Motion keeps a full-day count, so we query midnight → now, then watch live.
 * - Android: Health Connect holds the whole day's steps (recorded by the phone even while Rep
 *   is closed), so we read midnight → now from it on open, every minute, and on resume. If Health
 *   Connect is missing or not allowed, live sensor steps are added to today's saved total instead.
 * - Web preview: no sensor, so a sample number is shown and labelled.
 * - Installable web app: browsers can't read steps, so the bar shows but stays at 0 ('web') until the store builds.
 */
export function useSteps() {
  const { state, set } = useStore();
  const [status, setStatus] = useState<StepStatus>(Platform.OS === 'web' ? (process.env.EXPO_PUBLIC_DEMO === '0' ? 'web' : 'sample') : 'loading');
  const [iosSteps, setIosSteps] = useState<number | null>(null);
  const today = dayKey(new Date());
  const saved = state.steps[today] ?? 0;
  const savedRef = useRef(saved);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    savedRef.current = saved;
  });

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove: () => void } | null = null;
    let cancelled = false;

    const start = async () => {
      try {
        const health = Platform.OS === 'android' ? await readHealthStepsToday() : null;
        if (health == null) {
          if (!(await Pedometer.isAvailableAsync())) return setStatus('unavailable');
          const perm = await Pedometer.getPermissionsAsync();
          if (!perm.granted) return setStatus('denied');
        }
        setStatus('ok');

        if (Platform.OS === 'ios') {
          const refresh = async () => {
            const midnight = new Date();
            midnight.setHours(0, 0, 0, 0);
            const r = await Pedometer.getStepCountAsync(midnight, new Date());
            if (cancelled) return;
            setIosSteps(r.steps);
            set((s) => ({ ...s, steps: { ...s.steps, [dayKey(new Date())]: r.steps } }));
          };
          await refresh();
          sub = Pedometer.watchStepCount(() => refresh());
        } else if ((await readHealthStepsToday()) != null) {
          const refresh = async () => {
            const n = await readHealthStepsToday();
            if (cancelled || n == null) return;
            set((s) => ({ ...s, steps: { ...s.steps, [dayKey(new Date())]: Math.max(n, s.steps[dayKey(new Date())] ?? 0) } }));
          };
          await refresh();
          const timer = setInterval(refresh, 60_000);
          sub = { remove: () => clearInterval(timer) };
        } else {
          const base = savedRef.current;
          sub = Pedometer.watchStepCount(({ steps }) => {
            set((s) => ({ ...s, steps: { ...s.steps, [dayKey(new Date())]: base + steps } }));
          });
        }
      } catch {
        setStatus('unavailable');
      }
    };

    start();
    // Re-query when the app comes back to the foreground (new day, steps taken while closed on iOS).
    const appSub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        sub?.remove();
        start();
      }
    });
    return () => {
      cancelled = true;
      sub?.remove();
      appSub.remove();
    };
  }, [set, attempt]);

  const steps = status === 'sample' ? 6482 : Platform.OS === 'ios' ? iosSteps ?? saved : saved;
  const steps2 = status === 'web' ? 0 : steps;
  return { steps: steps2, status, goal: state.stepGoal, retry: () => setAttempt((a) => a + 1) };
}

/** Walking distance for a step count, from the person's height (stride ≈ 0.414 × height). Miles for lb/ft, km for kg/cm. */
export function stepDistance(steps: number, heightCm: number, unit: 'lb' | 'kg') {
  const metres = steps * (heightCm / 100) * 0.414;
  return unit === 'lb' ? { value: metres / 1609.344, label: 'mi' } : { value: metres / 1000, label: 'km' };
}
