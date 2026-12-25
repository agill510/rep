import { useEffect, useMemo, useRef, useState } from 'react';

import { initReminders, syncReminders } from './lib/reminders';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NavCtx, type Nav, type Tab } from './lib/nav';
import { useStore } from './lib/store';
import History from './screens/History';
import Onboarding from './screens/Onboarding';
import { HAS_CLOUD, useGuest } from './lib/cloud';
import { AuthScreen } from './ui/AuthScreen';
import { Logo } from './ui/Logo';
import Profile from './screens/Profile';
import Progress from './screens/Progress';
import Train from './screens/Train';
import { Icon, T, type IconName } from './ui/kit';
import { C, F, S, notch } from './ui/theme';
import { Enter, Press } from './ui/Motion';

/**
 * iOS 26 home-screen web apps stop drawing about 55pt above the bottom of the screen, and the area
 * they do draw already ends above the home indicator. There, the safe-area inset would lift the tab
 * bar a second time, so it sits just above the edge iOS draws to instead.
 */
const SHORT_VIEWPORT =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  ((navigator as { standalone?: boolean }).standalone === true || window.matchMedia?.('(display-mode: standalone)').matches) &&
  window.innerHeight < window.screen.height - 20;

const TABS: { id: Tab; label: string; icon: IconName; on: IconName }[] = [
  { id: 'home', label: 'Train', icon: 'barbell-outline', on: 'barbell' },
  { id: 'history', label: 'History', icon: 'time-outline', on: 'time' },
  { id: 'progress', label: 'Progress', icon: 'trending-up-outline', on: 'trending-up' },
  { id: 'profile', label: 'You', icon: 'person-outline', on: 'person' },
];

export default function App() {
  const { state, ready, track, cloud } = useStore();
  // Phone apps only: "Skip for now" on the first screen keeps the app usable without an account.
  const [guest, setGuest] = useGuest();
  useEffect(() => {
    if (cloud.session && guest) setGuest(false);
  }, [cloud.session, guest, setGuest]);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('home');
  // Which way the new tab slides in: from the right when moving right along the tab bar, else from the left.
  const [dir, setDir] = useState(0);

  // Keep the next two weeks of reminders in step with today's reps and the setting.
  const remKey = `${state.onboarded}|${state.entries.length}|${state.reminder?.on}|${state.profile.name}`;
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => syncReminders(state), 800);
    return () => clearTimeout(t);
  }, [ready, remKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    initReminders();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && syncReminders(stateRef.current));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (ready) track('app_opened', { onboarded: state.onboarded });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // After a reset, come back to the Train tab (adjusts state during render instead of in an effect).
  const [wasOnboarded, setWasOnboarded] = useState(state.onboarded);
  if (wasOnboarded !== state.onboarded) {
    setWasOnboarded(state.onboarded);
    if (!state.onboarded) setTab('home');
  }

  const nav: Nav = useMemo(
    () => ({
      tab,
      go: (t) => {
        const order = TABS.map((x) => x.id);
        setDir(Math.sign(order.indexOf(t) - order.indexOf(tab)));
        setTab(t);
        track('tab_viewed', { tab: t });
      },
    }),
    [tab, track]
  );

  const blank = <View style={{ flex: 1 }} />;
  if (!ready) return blank;
  if (HAS_CLOUD) {
    if (!cloud.checked || guest === null) return blank;
    if (!cloud.session && !guest)
      return (
        <AuthScreen

          onSkip={() => setGuest(true)}
          top={
            <>
              <View style={{ alignSelf: 'flex-start' }}>
                <Logo size={96} />
              </View>
              <T v="h1" style={{ fontSize: 55, lineHeight: 58 }}>Every rep counts.</T>
              <T v="label" style={{ fontSize: 16, lineHeight: 22 }}>Count every rep, all day. Watch your streak, your PRs and your muscles grow.</T>
            </>
          }
        />
      );
    if (!state.onboarded && cloud.session && !cloud.pulled) return blank;
  }
  if (!state.onboarded) return <Onboarding />;

  const Body = { home: Train, history: History, progress: Progress, profile: Profile }[tab];

  return (
    <NavCtx.Provider value={nav}>
      <View style={st.root}>
        <View style={{ flex: 1 }}>
          <Enter key={tab} dir={dir} distance={dir ? 36 : 14} duration={340} style={{ flex: 1 }}>
            <Body />
          </Enter>
        </View>
        <View style={[st.tabbar, { marginBottom: SHORT_VIEWPORT ? S(2) : Math.max(insets.bottom, S(3)), paddingBottom: S(1.5) }]}>
          {TABS.map((tb) => {
            const on = tb.id === tab;
            return (
              <Press key={tb.id} style={st.tab} onPress={() => nav.go(tb.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <View style={[st.cursor, on && st.cursorOn]} />
                <View style={st.tabIcon}>
                  <Icon name={on ? tb.on : tb.icon} size={22} color={on ? C.volt : C.faint} />
                </View>
                <Text style={[st.tabLabel, on && { color: C.volt }]}>{tb.label}</Text>
              </Press>
            );
          })}
        </View>
      </View>
    </NavCtx.Provider>
  );
}

const st = StyleSheet.create({
  root: { flex: 1 },
  tabbar: {
    flexDirection: 'row',
    marginHorizontal: S(4),
    marginBottom: S(2),
    paddingTop: S(1),
    paddingHorizontal: S(1),
    backgroundColor: C.surface,
    ...notch(C.surface, { bevel: 3 }),
  },
  tab: { flex: 1, alignItems: 'center', gap: 3, minHeight: 58, justifyContent: 'center' },
  cursor: { width: 14, height: 3, backgroundColor: 'transparent', marginBottom: 3 },
  cursorOn: { backgroundColor: C.volt },
  tabIcon: { width: 44, height: 26, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontFamily: F.pixel, fontSize: 10, color: C.faint, letterSpacing: 0.3, textTransform: 'uppercase' },
});
