import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { REP_BADGES } from './badges';
import { byDay, dayKey, streaks } from './stats';
import type { State } from './types';

export const DEFAULT_REMINDER = { on: false };
/** Reminders land somewhere in this local-time window, a different minute each day. */
const WINDOW_START = 15 * 60; // 3:00 PM
const WINDOW_END = 19 * 60; // 7:00 PM
const DAYS_AHEAD = 14;
const CHANNEL = 'daily-reminder';

/** Show reminders as a banner even when Rep is open. Called once at app start. */
export function initReminders() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** Random-looking but stable minute for a given day, so rescheduling never moves that day's reminder. */
export const minuteFor = (day: Date) => {
  const n = day.getFullYear() * 400 + day.getMonth() * 32 + day.getDate();
  const r = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
  return WINDOW_START + Math.floor(r * (WINDOW_END - WINDOW_START + 1));
};

type Msg = { title: string; body: string };

/** Messages for any day. {name} is the first name. Rotated by date so each day reads differently. */
const GENERAL: ((name: string) => Msg)[] = [
  (n) => ({ title: 'Quick set?', body: `10 push-ups takes 30 seconds${n ? `, ${n}` : ''}. Log them in Rep.` }),
  () => ({ title: 'Reps over excuses', body: 'Any exercise counts. Even one rep keeps your streak going.' }),
  (n) => ({ title: `${n || 'Hey'}, your counter's at zero`, body: 'Tap + a few times before bed.' }),
  () => ({ title: 'Squat while the kettle boils', body: 'Small sets add up. Log whatever you get in.' }),
  () => ({ title: 'Daily check-in', body: 'What did you get in today? Count it in Rep.' }),
  () => ({ title: 'Plank break?', body: 'Hold one now, then log it.' }),
  () => ({ title: 'Your future self says thanks', body: 'A few reps today beats a perfect workout someday.' }),
  () => ({ title: 'Commercial break workout', body: 'Sit-ups until the show comes back. Go.' }),
  () => ({ title: "Don't break the chain", body: 'One rep is all it takes to count today.' }),
  () => ({ title: 'Stretch your legs', body: 'A set of lunges and a quick walk. Your step bar will move too.' }),
];

/** Message for the very next reminder, when we know the real streak and rep total. */
function nextMsg(name: string, streak: number, total: number, i: number): Msg {
  const nextBadge = REP_BADGES.find((b) => b.goal > total);
  const opts: Msg[] = [];
  if (streak >= 2) {
    opts.push({ title: `Keep your ${streak}-day streak alive 🔥`, body: `Log one rep before midnight to make it ${streak + 1}.` });
    opts.push({ title: 'Streak saver', body: `There's still time to keep your ${streak}-day streak${name ? `, ${name}` : ''}.` });
  } else {
    opts.push({ title: 'Start a streak today', body: 'One rep is all it takes. Tomorrow makes it two.' });
  }
  if (nextBadge && nextBadge.goal - total <= 300) opts.push({ title: 'Badge in reach', body: `${nextBadge.goal - total} reps to your ${nextBadge.title} badge.` });
  return opts[i % opts.length];
}

/**
 * Rebuilds the next two weeks of reminders, each at its own time between 3 and 7 PM local. Called on launch, on resume, after logging and when the
 * setting changes. Skips today once you've logged reps, so it never nags after you've trained.
 */
export async function syncReminders(state: State) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const r = state.reminder ?? DEFAULT_REMINDER;
    if (!r.on || !state.onboarded) return;
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    if (Platform.OS === 'android') {
      // AndroidImportance is re-exported from a .d.ts enum, which eslint-plugin-import can't see (tsc confirms it).
      // eslint-disable-next-line import/namespace
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Daily reminder', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const days = byDay(state.entries);
    const trainedToday = !!days[dayKey(new Date())];
    const total = state.entries.reduce((t, e) => t + e.n, 0);
    const name = state.profile.name.split(' ')[0];
    const streak = streaks(days).current;
    let first = true;
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const at = new Date();
      at.setDate(at.getDate() + i);
      const minute = minuteFor(at);
      at.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
      if (at.getTime() <= Date.now() || (i === 0 && trainedToday)) continue;
      const seed = Math.floor(at.getTime() / 86_400_000);
      const msg = first ? nextMsg(name, streak, total, seed) : GENERAL[seed % GENERAL.length](name);
      first = false;
      await Notifications.scheduleNotificationAsync({
        content: { title: msg.title, body: msg.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
  } catch {
    // Scheduling is best effort; the app works the same without it.
  }
}

/** Ask for notification permission (signup slide or You tab). Web preview reports granted. */
export async function requestReminderAccess(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  try {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}
