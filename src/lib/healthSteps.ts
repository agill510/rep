/**
 * All-day step source for platforms without Health Connect (iOS, web).
 * iOS needs nothing extra: Core Motion already keeps a full-day count (see useSteps).
 * The Android build uses healthSteps.android.ts instead.
 */
export type HealthAccess = 'granted' | 'denied' | 'unavailable';

export async function requestHealthSteps(): Promise<HealthAccess> {
  return 'unavailable';
}

export async function readHealthStepsToday(): Promise<number | null> {
  return null;
}
