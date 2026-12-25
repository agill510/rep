import { Pedometer } from 'expo-sensors';
import { Platform } from 'react-native';

import { requestHealthSteps } from './healthSteps';

export type Access = 'granted' | 'denied' | 'unavailable';

/**
 * Ask for step access during signup.
 * iOS: Motion & Fitness prompt (Core Motion counts all day).
 * Android: Health Connect prompt for all-day steps, plus Physical activity as a live fallback.
 * Web preview: nothing to ask, so it reports granted.
 */
export async function requestStepAccess(): Promise<Access> {
  if (Platform.OS === 'web') return 'granted';
  try {
    if (Platform.OS === 'android') {
      const hc = await requestHealthSteps();
      const live = await Pedometer.requestPermissionsAsync().catch(() => null);
      if (hc === 'granted' || live?.granted) return 'granted';
      return hc === 'unavailable' && !live ? 'unavailable' : 'denied';
    }
    if (!(await Pedometer.isAvailableAsync())) return 'unavailable';
    return (await Pedometer.requestPermissionsAsync()).granted ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}
