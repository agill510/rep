import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { addDays, byDay, dayKey, dayTotal, keyToDate, lookup, num, relDay } from '../lib/stats';
import { useStore } from '../lib/store';
import { Donut, SLICE_COLORS } from '../ui/Donut';
import { Card, Icon, Meter, Screen, Sheet, T, k } from '../ui/kit';
import { C, S } from '../ui/theme';
import { Press } from '../ui/Motion';

export default function History() {
  const { state } = useStore();
  const days = useMemo(() => byDay(state.entries), [state.entries]);
  const keys = useMemo(() => Object.keys(days).sort().reverse(), [days]);
  const maxDay = Math.max(1, ...keys.map((key) => dayTotal(days[key])));
  const [open, setOpen] = useState<string | null>(null);
  const groups = useMemo(() => groupDays(keys), [keys]);

  return (
    <Screen title="History">
      {!keys.length ? (
        <Card style={{ alignItems: 'center', gap: S(3), paddingVertical: S(10) }}>
          <Icon name="calendar-outline" size={34} color={C.volt} />
          <T v="h3">Nothing logged yet</T>
          <T v="label" style={{ textAlign: 'center' }}>Every rep you add on Train shows up here, day by day.</T>
        </Card>
      ) : null}
      {groups.map((g, gi) => (
        <View key={g.label || 'recent'} style={{ gap: S(3) }}>
          {g.label ? (
            <View style={[k.row, { gap: S(3), marginTop: gi ? S(2) : 0 }]}>
              <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
              <T v="label">{g.label}</T>
              <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
            </View>
          ) : null}
          {g.keys.map((key) => {
            const total = dayTotal(days[key]);
            return (
              <Card key={key} onPress={() => setOpen(key)} style={{ gap: S(2.5), paddingVertical: S(3) }}>
                <View style={k.row}>
                  <T v="h3" style={{ flex: 1 }}>{relDay(key)}</T>
                  <T v="h3">{num(total)}</T>
                  <T v="small"> reps</T>
                  <Icon name="chevron-forward" size={16} color={C.faint} />
                </View>
                <Meter value={total / maxDay} blocks={16} height={8} />
              </Card>
            );
          })}
        </View>
      ))}
      <DaySheet dayK={open} days={days} onClose={() => setOpen(null)} onMove={setOpen} />
    </Screen>
  );
}

function DaySheet({ dayK, days, onClose, onMove }: { dayK: string | null; days: Record<string, Record<string, number>>; onClose: () => void; onMove: (k: string) => void }) {
  const { allExercises } = useStore();
  const keys = Object.keys(days).sort();
  const d = dayK ? days[dayK] ?? {} : {};
  const items = Object.entries(d).sort((a, b) => b[1] - a[1]);
  const total = dayTotal(d);
  const avg = keys.length ? Math.round(keys.reduce((t, x) => t + dayTotal(days[x]), 0) / keys.length) : 0;
  const diff = avg ? Math.round(((total - avg) / avg) * 100) : 0;
  const idx = dayK ? keys.indexOf(dayK) : -1;
  const prev = idx > 0 ? keys[idx - 1] : null;
  const next = idx >= 0 && idx < keys.length - 1 ? keys[idx + 1] : null;

  return (
    <Sheet open={!!dayK} onClose={onClose}>
      {dayK ? (
        <View style={{ gap: S(4) }}>
          <View style={[k.row, { justifyContent: 'space-between' }]}>
            <Press onPress={() => prev && onMove(prev)} style={{ opacity: prev ? 1 : 0.25, padding: S(2) }} accessibilityLabel="Previous day">
              <Icon name="chevron-back" size={22} />
            </Press>
            <View style={{ alignItems: 'center' }}>
              <T v="h2">{relDay(dayK)}</T>
              <T v="small">{keyToDate(dayK).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</T>
            </View>
            <Press onPress={() => next && onMove(next)} style={{ opacity: next ? 1 : 0.25, padding: S(2) }} accessibilityLabel="Next day">
              <Icon name="chevron-forward" size={22} />
            </Press>
          </View>

          <View style={{ alignItems: 'center' }}>
            <Donut values={items.map(([, n]) => n)}>
              <T v="num" style={{ fontSize: 42, lineHeight: 46 }}>{num(total)}</T>
              <T v="small">reps</T>
            </Donut>
          </View>

          {avg && dayK !== dayKey(new Date()) ? (
            <T v="label" style={{ textAlign: 'center' }} color={diff >= 0 ? C.volt : C.muted}>
              {diff >= 0 ? `${diff}% above` : `${Math.abs(diff)}% below`} your average day ({num(avg)} reps)
            </T>
          ) : null}

          <View style={{ gap: S(2) }}>
            {items.map(([ex, n], i) => (
              <View key={ex} style={[k.row, { gap: S(3) }]}>
                <View style={{ width: 12, height: 12, borderRadius: 0, backgroundColor: SLICE_COLORS[i % SLICE_COLORS.length] }} />
                <T v="body" style={{ flex: 1 }}>{lookup(allExercises, ex).name}</T>
                <T v="h3">{num(n)}</T>
                <T v="small" style={{ width: 40, textAlign: 'right' }}>{Math.round((n / (total || 1)) * 100)}%</T>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

/**
 * Newest first: Today and Yesterday (no header), then "This week", "Last week"
 * (Monday-start weeks), then one section per month.
 */
function groupDays(keys: string[]) {
  const now = new Date();
  const today = dayKey(now);
  const yesterday = dayKey(addDays(now, -1));
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const thisWeek = dayKey(monday);
  const lastWeek = dayKey(addDays(monday, -7));
  const out: { label: string; keys: string[] }[] = [];
  for (const key of keys) {
    const label =
      key === today || key === yesterday
        ? ''
        : key >= thisWeek
          ? 'This week'
          : key >= lastWeek
            ? 'Last week'
            : keyToDate(key).toLocaleDateString('en-US', keyToDate(key).getFullYear() === now.getFullYear() ? { month: 'long' } : { month: 'long', year: 'numeric' });
    const g = out.find((x) => x.label === label);
    if (g) g.keys.push(key);
    else out.push({ label, keys: [key] });
  }
  return out;
}
