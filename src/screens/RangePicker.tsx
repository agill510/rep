import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { addDays, dayKey, keyToDate, monthGrid } from '../lib/stats';
import { Btn, Icon, Sheet, T, k } from '../ui/kit';
import { C, F, R, S } from '../ui/theme';
import { Chevron, Press, Reveal, menuIn } from '../ui/Motion';

export type RangeKind = '7d' | '30d' | 'ytd' | 'custom';
export type Range = { kind: RangeKind; start: Date; end: Date };

export const makeRange = (kind: Exclude<RangeKind, 'custom'>): Range => {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const start = kind === '7d' ? addDays(end, -6) : kind === '30d' ? addDays(end, -29) : new Date(end.getFullYear(), 0, 1);
  return { kind, start, end };
};

const short = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const rangeLabel = (r: Range) =>
  r.kind === '7d' ? 'Last 7 days' : r.kind === '30d' ? 'Last 30 days' : r.kind === 'ytd' ? 'Year to date' : `${short(r.start)} – ${short(r.end)}`;

const OPTIONS: { kind: RangeKind; label: string }[] = [
  { kind: '7d', label: 'Last 7 days' },
  { kind: '30d', label: 'Last 30 days' },
  { kind: 'ytd', label: 'Year to date' },
  { kind: 'custom', label: 'Custom…' },
];

/** Small dropdown: 7d (default), 30d, YTD, or a custom range picked on a calendar. */
export default function RangePicker({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  return (
    <View style={{ zIndex: 20 }}>
      <Press onPress={() => setOpen(!open)} style={st.pill} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={st.pillText}>{rangeLabel(value)}</Text>
        <Chevron open={open} size={16} />
      </Press>
      {open ? (
        <>
          <Pressable style={st.scrim} onPress={() => setOpen(false)} accessibilityLabel="Close range menu" />
          <Reveal entering={menuIn} style={st.menu}>
            {OPTIONS.map((o) => (
              <Press
                key={o.kind}
                style={({ pressed }) => [st.opt, pressed && { backgroundColor: C.card }]}
                onPress={() => {
                  setOpen(false);
                  if (o.kind === 'custom') setCustom(true);
                  else onChange(makeRange(o.kind));
                }}>
                <Text style={[st.optText, value.kind === o.kind && { color: C.volt }]}>{o.label}</Text>
                {value.kind === o.kind ? <Icon name="checkmark" size={16} color={C.volt} /> : null}
              </Press>
            ))}
          </Reveal>
        </>
      ) : null}
      <CustomRange open={custom} initial={value} onClose={() => setCustom(false)} onApply={(r) => { onChange(r); setCustom(false); }} />
    </View>
  );
}

function CustomRange({ open, initial, onClose, onApply }: { open: boolean; initial: Range; onClose: () => void; onApply: (r: Range) => void }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const lo = a && b ? (a < b ? a : b) : a;
  const hi = a && b ? (a < b ? b : a) : null;

  const tap = (key: string) => {
    if (!a || (a && b)) {
      setA(key);
      setB(null);
    } else setB(key);
  };
  const shift = (d: number) => {
    const dt = new Date(ym.y, ym.m + d, 1);
    setYm({ y: dt.getFullYear(), m: dt.getMonth() });
  };
  const isCurrent = ym.y === today.getFullYear() && ym.m === today.getMonth();

  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ gap: S(4) }}>
        <T v="h2">Custom range</T>
        <T v="label">{lo ? (hi ? `${short(keyToDate(lo))} – ${short(keyToDate(hi))}` : `${short(keyToDate(lo))} – pick an end date`) : 'Tap a start date, then an end date.'}</T>
        <View style={[k.row, { justifyContent: 'space-between' }]}>
          <Press onPress={() => shift(-1)} style={st.nav} accessibilityLabel="Previous month"><Icon name="chevron-back" size={18} /></Press>
          <T v="h3">{new Date(ym.y, ym.m, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</T>
          <Press onPress={() => !isCurrent && shift(1)} style={[st.nav, isCurrent && { opacity: 0.3 }]} accessibilityLabel="Next month"><Icon name="chevron-forward" size={18} /></Press>
        </View>
        <View>
          {monthGrid(ym.y, ym.m).map((w, i) => (
            <View key={i} style={{ flexDirection: 'row' }}>
              {w.map((d, j) => {
                if (!d) return <View key={j} style={st.cell} />;
                const key = dayKey(d);
                const future = d > today;
                const edge = key === lo || key === hi;
                const inside = lo && hi && key > lo && key < hi;
                return (
                  <Press key={j} disabled={future} onPress={() => tap(key)} style={st.cell}>
                    <View style={[st.day, inside && { backgroundColor: 'rgba(61,241,21,0.18)' }, edge && { backgroundColor: C.volt }]}>
                      <Text style={[st.dayText, edge && { color: C.voltInk }, future && { opacity: 0.25 }]}>{d.getDate()}</Text>
                    </View>
                  </Press>
                );
              })}
            </View>
          ))}
        </View>
        <Btn label="Apply" disabled={!lo} onPress={() => lo && onApply({ kind: 'custom', start: keyToDate(lo), end: keyToDate(hi ?? lo) })} />
      </View>
    </Sheet>
  );
}

const st = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: S(1.5), height: 36, paddingHorizontal: S(3), borderRadius: R.pill, backgroundColor: C.frost },
  pillText: { fontFamily: F.bodyMed, fontSize: 14, color: C.text },
  scrim: { position: 'absolute', top: -2000, left: -2000, right: -2000, bottom: -2000 },
  menu: { position: 'absolute', top: 42, right: 0, minWidth: 190, backgroundColor: '#151B14', borderRadius: R.md, overflow: 'hidden', elevation: 12 },
  opt: { flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: S(4), gap: S(2) },
  optText: { flex: 1, fontFamily: F.body, fontSize: 15, color: C.text },
  nav: { width: 40, height: 40, borderRadius: 0, backgroundColor: C.frost, alignItems: 'center', justifyContent: 'center' },
  cell: { flex: 1, aspectRatio: 1, padding: 2 },
  day: { flex: 1, borderRadius: 0, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontFamily: F.displayMed, fontSize: 16, color: C.text },
});
