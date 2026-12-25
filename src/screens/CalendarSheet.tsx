import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { dayKey, dayTotal, monthGrid, num, streaks } from '../lib/stats';
import { Icon, Sheet, T, k } from '../ui/kit';
import { C, F, R, S } from '../ui/theme';
import { Press } from '../ui/Motion';

export default function CalendarSheet({ open, onClose, days }: { open: boolean; onClose: () => void; days: Record<string, Record<string, number>> }) {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const weeks = monthGrid(ym.y, ym.m);
  const s = streaks(days);
  const todayK = dayKey(now);
  const inMonth = Object.keys(days).filter((key) => key.startsWith(`${ym.y}-${String(ym.m + 1).padStart(2, '0')}`));
  const monthReps = inMonth.reduce((t, key) => t + dayTotal(days[key]), 0);
  const isCurrent = ym.y === now.getFullYear() && ym.m === now.getMonth();
  const shift = (d: number) => {
    const dt = new Date(ym.y, ym.m + d, 1);
    setYm({ y: dt.getFullYear(), m: dt.getMonth() });
  };

  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ gap: S(4) }}>
        <View style={[k.row, { justifyContent: 'space-between' }]}>
          <Press onPress={() => shift(-1)} style={st.nav} accessibilityLabel="Previous month">
            <Icon name="chevron-back" size={20} />
          </Press>
          <T v="h2">{new Date(ym.y, ym.m, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</T>
          <Press onPress={() => !isCurrent && shift(1)} style={[st.nav, isCurrent && { opacity: 0.3 }]} accessibilityLabel="Next month">
            <Icon name="chevron-forward" size={20} />
          </Press>
        </View>

        <View>
          <View style={st.week}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <T key={i} v="small" style={st.dow}>{d}</T>
            ))}
          </View>
          {weeks.map((w, i) => (
            <View key={i} style={st.week}>
              {w.map((d, j) => {
                if (!d) return <View key={j} style={st.cell} />;
                const key = dayKey(d);
                const trained = !!days[key];
                const future = d > now && key !== todayK;
                return (
                  <View key={j} style={st.cell} accessibilityLabel={`${d.toDateString()}: ${trained ? `${dayTotal(days[key])} reps` : 'no training'}`}>
                    <View style={[st.day, trained && st.dayOn, key === todayK && !trained && st.today]}>
                      {trained ? <Icon name="flame" size={14} color={C.voltInk} /> : null}
                      <T v="small" style={[st.num, trained && { color: C.voltInk }, future && { opacity: 0.35 }, !trained && !future && { color: C.faint }]}>
                        {d.getDate()}
                      </T>
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        <View style={st.stats}>
          <StatBox value={`${s.current}`} label="Current streak" accent />
          <StatBox value={`${s.longest}`} label="Longest streak" />
          <StatBox value={`${inMonth.length}`} label="Days this month" />
          <StatBox value={num(monthReps)} label="Reps this month" />
        </View>
      </View>
    </Sheet>
  );
}

function StatBox({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <View style={st.box}>
      <T v="num" color={accent ? C.volt : C.text}>{value}</T>
      <T v="small">{label}</T>
    </View>
  );
}

const st = StyleSheet.create({
  nav: { width: 44, height: 44, borderRadius: 0, backgroundColor: C.frost, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  dow: { flex: 1, textAlign: 'center', marginBottom: S(1) },
  cell: { flex: 1, aspectRatio: 1, padding: 3 },
  day: { flex: 1, borderRadius: 0, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: C.volt },
  today: { borderWidth: 2, borderColor: C.volt },
  num: { fontFamily: F.displayMed, fontSize: 16, color: C.text },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  box: { flexBasis: '48%', flexGrow: 1, backgroundColor: C.card, borderRadius: R.md, padding: S(3) },
});
