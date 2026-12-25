import { aggregateRecord, getGrantedPermissions, getSdkStatus, initialize, requestPermission, SdkAvailabilityStatus } from 'react-native-health-connect';

import type { HealthAccess } from './healthSteps';

/**
 * Android all-day steps via Health Connect. The phone (or Fit / Samsung Health) records steps
 * into Health Connect around the clock, so Rep can read the whole day even when it was closed.
 */
let ready: Promise<boolean> | null = null;
const init = () => {
  ready ??= (async () => {
    try {
      if ((await getSdkStatus()) !== SdkAvailabilityStatus.SDK_AVAILABLE) return false;
      return await initialize();
    } catch {
      return false;
    }
  })();
  return ready;
};

const hasSteps = (perms: { recordType?: string; accessType?: string }[]) => perms.some((p) => p.recordType === 'Steps' && p.accessType === 'read');

export async function requestHealthSteps(): Promise<HealthAccess> {
  if (!(await init())) return 'unavailable';
  try {
    const granted = await requestPermission([{ accessType: 'read', recordType: 'Steps' }]);
    return hasSteps(granted as { recordType?: string; accessType?: string }[]) ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function readHealthStepsToday(): Promise<number | null> {
  if (!(await init())) return null;
  try {
    if (!hasSteps((await getGrantedPermissions()) as { recordType?: string; accessType?: string }[])) return null;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const r = await aggregateRecord({
      recordType: 'Steps',
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: new Date().toISOString() },
    });
    return r.COUNT_TOTAL ?? 0;
  } catch {
    return null;
  }
}
