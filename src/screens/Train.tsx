import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { byDay, dayKey, dayTotal, fmtW, last7, lookup, num, streaks, toUnit } from '../lib/stats';
import { useStore } from '../lib/store';
import { badgeById, badgeNav, earnedIds } from '../lib/badges';
import { useNav } from '../lib/nav';
import { Btn, Card, Icon, Screen, Sheet, T, k } from '../ui/kit';
import { C, F, S, notch } from '../ui/theme';
import CalendarSheet from './CalendarSheet';
import ExercisePicker from './ExercisePicker';
import StepBar from './StepBar';
import StreakCelebration from './StreakCelebration';
import PRCelebration from './PRCelebration';
import WeightSheet from './WeightSheet';
import { checkPR, currentWeightKg, progressNav, weightStep, type PR } from '../lib/strength';
import BadgeCelebration from './BadgeCelebration';
import { Burst } from '../ui/Burst';
import { SwipeRow } from '../ui/SwipeRow';
import AddCounter from './AddCounter';
import { Pop as Bump, Press, Reveal, menuIn } from '../ui/Motion';

type Pop = { t: 'badge'; id: string } | { t: 'pr'; pr: PR };

const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

export default function Train() {
  const { state, set, track, log, allExercises } = useStore();
  const [calendar, setCalendar] = useState(false);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [quick, setQuick] = useState<string | null>(null);
  const [bursts, setBursts] = useState<Record<string, number>>({});
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [streakSoon, setStreakSoon] = useState(false);
  const [queue, setQueue] = useState<Pop[]>([]);
  const [weightFor, setWeightFor] = useState<string | null>(null);
  const nav = useNav();

  const days = useMemo(() => byDay(state.entries), [state.entries]);
  const todayK = dayKey(new Date());
  const today = days[todayK] ?? {};
  const s = streaks(days);
  const first = state.profile.name.split(' ')[0];
  const top = celebrate == null && !streakSoon ? queue[0] : undefined;

  // Milestone badges: after a tap, anything newly earned is queued and pops up after any streak popup.
  // Badges earned before this feature existed count as already seen, so updating never floods popups.
  const checkBadges = (n: number, firstToday: boolean) => {
    const total = state.entries.reduce((t, e) => t + e.n, 0);
    const seen = state.badgesSeen ?? earnedIds(s.longest, total);
    const longest = Math.max(s.longest, firstToday ? s.current + 1 : s.current);
    const fresh = earnedIds(longest, total + n).filter((id) => !seen.includes(id));
    if (!state.badgesSeen || fresh.length) set((st0) => ({ ...st0, badgesSeen: [...seen, ...fresh] }));
    if (!fresh.length) return;
    setQueue((q) => [...q, ...fresh.map((id): Pop => ({ t: 'badge', id }))]);
    fresh.forEach((id) => track('badge_earned', { badge: id }));
  };


  const add = (ex: string, n: number, isSet = false) => {
    const cur = today[ex] ?? 0;
    if (cur + n < 0) return;
    tap();
    const exo = lookup(allExercises, ex);
    // Weighted exercises save the weight on every rep; whole sets are kept apart for best-set progress.
    const opts = { w: exo.kind === 'weight' ? currentWeightKg(state, exo) : undefined, set: isSet };
    const pr = checkPR(state, exo, n, opts);
    log(ex, n, opts);
    if (pr) {
      setQueue((q) => [...q, { t: 'pr', pr }]);
      track('personal_record', { ex, kind: pr.kind, value: pr.value });
    }
    // Every time this exercise crosses a multiple of 10 today, fire the burst on its + button.
    if (n > 0 && Math.floor((cur + n) / 10) > Math.floor(cur / 10)) {
      setBursts((b) => ({ ...b, [ex]: (b[ex] ?? 0) + 1 }));
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    // First reps of the day extend the streak: celebrate once per day.
    if (n > 0 && dayTotal(today) === 0 && state.celebrated !== todayK) {
      const streak = s.current + (days[todayK] ? 0 : 1);
      track('first_rep_of_day', { streak });
      set((st0) => ({ ...st0, celebrated: todayK }));
      setStreakSoon(true);
      setTimeout(() => {
        setCelebrate(streak);
        setStreakSoon(false);
      }, 450);
    }
    if (n > 0) checkBadges(n, !days[todayK]);
    if (n > 1) track('reps_added', { ex, n });
  };

  const addRow = () => {
    setPicking(true);
  };

  return (
    <Screen>
      <View style={[k.row, { justifyContent: 'space-between' }]}>
        <View style={{ flex: 1 }}>
          <T v="label">Hey {first || 'there'}</T>
          <T v="h1" style={{ marginTop: 2 }}>{num(dayTotal(today))} reps today</T>
        </View>
      </View>

      <Card style={{ gap: S(2.5), paddingVertical: S(3) }} onPress={() => setCalendar(true)}>
        <View style={[k.row, { gap: S(2) }]}>
          <Icon name="flame" size={18} color={s.current ? C.volt : C.faint} />
          <T v="h3" style={{ flex: 1 }}>
            {s.current} day streak <T v="small">· best {s.longest}</T>
          </T>
          <View style={st.calBtn} accessibilityLabel="Open calendar">
            <Icon name="calendar-outline" size={16} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {last7().map((d) => {
            const key = dayKey(d);
            const on = !!days[key];
            const isToday = key === todayK;
            return (
              <View key={key} style={[st.dot, on && { backgroundColor: C.volt, borderColor: C.volt }, isToday && !on && { borderColor: C.volt }]}>
                {on ? <Icon name="checkmark" size={16} color={C.voltInk} /> : <Text style={[st.dotNum, isToday && { color: C.text }]}>{d.toLocaleDateString('en-US', { weekday: 'narrow' })}</Text>}
              </View>
            );
          })}
        </View>
      </Card>

      <View style={[k.row, { justifyContent: 'space-between', marginTop: S(1) }]}>
        <T v="h2">Today</T>
        <Btn small kind="quiet" label={editing ? 'Done' : 'Edit'} onPress={() => setEditing(!editing)} />
      </View>

      <StepBar />

      {state.rows.map((id, i) => {
        const ex = lookup(allExercises, id);
        const n = today[id] ?? 0;
        const label = ex.kind === 'time' ? 'sec' : 'reps';
        const remove = () => {
          set((st0) => ({ ...st0, rows: st0.rows.filter((r) => r !== id) }));
          track('counter_removed', { ex: id });
          setMenu(null);
        };
        return (
          <View key={id} style={{ zIndex: menu === id ? 10 : 1 }}>
            <SwipeRow label={ex.name} onDelete={remove}>
              <Card style={{ gap: S(3), paddingVertical: S(3) }}>
                <Press onLongPress={() => setMenu(id)} delayLongPress={350} style={k.row} accessibilityHint="Hold for options">
                  <T v="h3" style={{ flex: 1 }}>{ex.name}</T>
                  {ex.kind === 'weight' && !editing ? (
                    <Press onPress={() => setWeightFor(id)} style={st.wChip} accessibilityRole="button" accessibilityLabel={`${ex.name} weight ${fmtW(currentWeightKg(state, ex), state.unit)}. Change weight`}>
                      <Icon name="barbell-outline" size={14} color={C.volt} />
                      <Text style={st.wText}>{Math.round(toUnit(currentWeightKg(state, ex), state.unit) / weightStep(state.unit)) * weightStep(state.unit)} {state.unit}</Text>
                      <Icon name="pencil" size={12} color={C.faint} />
                    </Press>
                  ) : null}
                  {editing ? (
                    <View style={[k.row, { gap: S(2) }]}>
                      <Press
                        disabled={i === 0}
                        onPress={() => set((st0) => { const r = [...st0.rows]; [r[i - 1], r[i]] = [r[i], r[i - 1]]; return { ...st0, rows: r }; })}
                        style={[st.small, i === 0 && { opacity: 0.3 }]}
                        accessibilityLabel={`Move ${ex.name} up`}>
                        <Icon name="arrow-up" size={18} />
                      </Press>
                      <Press onPress={remove} style={[st.small, { backgroundColor: 'rgba(255,90,90,0.14)' }]} accessibilityLabel={`Remove ${ex.name}`}>
                        <Icon name="trash-outline" size={18} color={C.danger} />
                      </Press>
                    </View>
                  ) : null}
                </Press>
                <View style={[k.row, { gap: S(3) }]}>
                  <Press onPress={() => add(id, -1)} onLongPress={() => setMenu(id)} style={[st.pm, n === 0 && { opacity: 0.35 }]} accessibilityLabel={`Remove one ${ex.name}`}>
                    <Icon name="remove" size={26} />
                  </Press>
                  <Press onPress={() => setQuick(id)} onLongPress={() => setMenu(id)} delayLongPress={350} style={({ pressed }) => [st.rep, pressed && { opacity: 0.85 }]} accessibilityLabel={`${ex.name}: ${n} ${label} today. Add a set`}>
                    <Bump k={n}><Text style={st.repNum}>{num(n)}</Text></Bump>
                    <Text style={st.repLabel}>{ex.kind === 'time' ? 'SEC' : 'REPS'}</Text>
                  </Press>
                  <View>
                    <Press onPress={() => add(id, 1)} onLongPress={() => setMenu(id)} style={[st.pm, st.pmOn]} accessibilityLabel={`Add one ${ex.name}`}>
                      <Icon name="add" size={26} color={C.voltInk} />
                    </Press>
                    <Burst trigger={bursts[id] ?? 0} label={`${Math.floor(n / 10) * 10}`} />
                  </View>
                </View>
              </Card>
            </SwipeRow>
            {menu === id ? (
              <>
                <Pressable style={st.menuScrim} onPress={() => setMenu(null)} accessibilityLabel="Close menu" />
                <Reveal entering={menuIn} style={st.menu}>
                  <Press onPress={remove} style={st.menuItem} accessibilityRole="button">
                    <Icon name="trash-outline" size={18} color={C.danger} />
                    <Text style={[st.menuText, { color: C.danger }]}>Delete {ex.name.toLowerCase()}</Text>
                  </Press>
                  <View style={{ height: 1, backgroundColor: C.line }} />
                  <Press onPress={() => setMenu(null)} style={st.menuItem} accessibilityRole="button">
                    <Icon name="close" size={18} color={C.muted} />
                    <Text style={st.menuText}>Cancel</Text>
                  </Press>
                </Reveal>
              </>
            ) : null}
          </View>
        );
      })}

      <T v="h3" style={{ marginTop: S(2) }}>Add exercise</T>
      <AddCounter onCustom={addRow} />

      <CalendarSheet open={calendar} onClose={() => setCalendar(false)} days={days} />
      <ExercisePicker
        open={picking}
        onClose={() => setPicking(false)}
        exclude={state.rows}
        onPick={(id) => {
          set((st0) => ({ ...st0, rows: [...st0.rows, id] }));
          track('counter_added', { ex: id });
        }}
      />
      <StreakCelebration streak={celebrate} name={first} onClose={() => setCelebrate(null)} />
      <BadgeCelebration
        badge={top?.t === 'badge' ? badgeById(top.id) : null}
        onClose={() => setQueue((q) => q.slice(1))}
        onGo={() => {
          setQueue([]);
          track('badges_opened', { from: 'popup' });
          badgeNav.open = true;
          nav.go('profile');
        }}
      />
      <PRCelebration
        pr={top?.t === 'pr' ? top.pr : null}
        onClose={() => setQueue((q) => q.slice(1))}
        onGo={() => {
          if (top?.t === 'pr') progressNav.ex = top.pr.ex;
          setQueue([]);
          track('progress_opened', { from: 'pr_popup' });
          nav.go('progress');
        }}
      />
      <WeightSheet id={weightFor} onClose={() => setWeightFor(null)} />
      <QuickAdd id={quick} onClose={() => setQuick(null)} onAdd={(id, n) => add(id, n, true)} />
    </Screen>
  );
}

/** Log a whole set at once: chips for common counts, or type a number. */
function QuickAdd({ id, onClose, onAdd }: { id: string | null; onClose: () => void; onAdd: (id: string, n: number) => void }) {
  const { allExercises } = useStore();
  const [text, setText] = useState('');
  const ex = id ? lookup(allExercises, id) : null;
  const chips = ex?.kind === 'time' ? [15, 30, 45, 60, 90, 120] : [5, 10, 15, 20, 25, 50];
  const done = (n: number) => {
    if (id && n > 0) onAdd(id, n);
    setText('');
    onClose();
  };
  return (
    <Sheet open={!!id} onClose={() => { setText(''); onClose(); }}>
      {ex ? (
        <View style={{ gap: S(4) }}>
          <T v="h2">Add {ex.name.toLowerCase()}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S(2) }}>
            {chips.map((c) => (
              <Press key={c} onPress={() => done(c)} style={st.chip}>
                <Text style={st.chipText}>+{c}</Text>
              </Press>
            ))}
          </View>
          <View style={[k.row, { gap: S(2) }]}>
            <TextInput
              value={text}
              onChangeText={(t) => setText(t.replace(/[^0-9]/g, ''))}
              placeholder={ex.kind === 'time' ? 'Seconds' : 'Custom number'}
              placeholderTextColor={C.faint}
              keyboardType="number-pad"
              style={st.input}
              onSubmitEditing={() => done(Number(text))}
            />
            <Btn label="Add" onPress={() => done(Number(text))} disabled={!Number(text)} />
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

const st = StyleSheet.create({
  wChip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 28, paddingHorizontal: S(2.5), backgroundColor: C.surface2, ...notch(C.surface2, { px: 2 }) },
  wText: { fontFamily: F.displayMed, fontSize: 18, color: C.text },
  calBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface2, ...notch(C.surface2, { px: 2 }) },
  dot: { width: 30, height: 30, borderWidth: 2, borderColor: C.frostLine, alignItems: 'center', justifyContent: 'center' },
  dotNum: { fontFamily: F.pixel, fontSize: 11, color: C.faint },
  pm: { width: 58, height: 58, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', ...notch(C.surface2, { bevel: 4 }) },
  pmOn: { backgroundColor: C.volt, ...notch(C.volt, { bevel: 4, bevelColor: C.voltShade }) },
  rep: { flex: 1, height: 64, backgroundColor: '#050904', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.line },
  repNum: { fontFamily: F.display, fontSize: 40, lineHeight: 41, color: C.volt, fontVariant: ['tabular-nums'] },
  repLabel: { fontFamily: F.pixel, fontSize: 9, letterSpacing: 1, color: C.faint },
  small: { width: 40, height: 40, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', ...notch(C.surface2, { px: 2 }) },
  menuScrim: { position: 'absolute', top: -2000, bottom: -2000, left: -100, right: -100 },
  menu: { position: 'absolute', top: 44, left: S(4), minWidth: 220, backgroundColor: C.surface2, overflow: 'hidden', borderWidth: 3, borderColor: C.frostLine, boxShadow: '6px 6px 0 0 rgba(0,0,0,0.6)' } as object,
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: S(3), height: 48, paddingHorizontal: S(4) },
  menuText: { fontFamily: F.bodyMed, fontSize: 15, color: C.text },
  chip: { width: '31%', flexGrow: 1, height: 56, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', ...notch(C.surface2, { bevel: 4 }) },
  chipText: { fontFamily: F.display, fontSize: 28, color: C.text },
  input: { flex: 1, minWidth: 0, height: 52, backgroundColor: '#050904', borderWidth: 2, borderColor: C.line, color: C.text, paddingHorizontal: S(4), fontFamily: F.bodyMed, fontSize: 16 },
});
