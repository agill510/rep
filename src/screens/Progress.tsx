import { useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { EXERCISE_IMAGES } from '../lib/exerciseImages';
import { MUSCLE_NAMES, muscleMap, muscleShare, muscleSources, type Muscle } from '../lib/muscles';
import { addDays, byDay, dayKey, lookup, num } from '../lib/stats';
import { useStore } from '../lib/store';
import { BodyMap } from '../ui/BodyMap';
import { Card, Chip, Icon, Screen, T, k } from '../ui/kit';
import { C, R, S } from '../ui/theme';
import RangePicker, { makeRange, rangeLabel, type Range } from './RangePicker';
import StrengthView from './StrengthView';
import { progressNav } from '../lib/strength';
import { Enter, Grow, Press, Reveal } from '../ui/Motion';

const fmtPct = (v: number) => (v > 0 && v < 1 ? '<1%' : `${Math.round(v)}%`);

type Bucket = { label: string; keys: string[] };

/** Daily bars up to a month, weekly up to ~4 months, monthly beyond. */
function buckets(r: Range): Bucket[] {
  const days: Date[] = [];
  for (let d = new Date(r.start); d <= r.end; d = addDays(d, 1)) days.push(new Date(d));
  const n = days.length;
  if (n <= 31) {
    const every = n <= 7 ? 1 : Math.ceil(n / 7);
    return days.map((d, i) => ({
      label: n <= 7 ? d.toLocaleDateString('en-US', { weekday: 'narrow' }) : i % every === 0 ? String(d.getDate()) : '',
      keys: [dayKey(d)],
    }));
  }
  const out: Bucket[] = [];
  if (n <= 124) {
    for (let i = 0; i < n; i += 7) {
      const wk = days.slice(i, i + 7);
      out.push({ label: out.length % 2 === 0 ? `${wk[0].getMonth() + 1}/${wk[0].getDate()}` : '', keys: wk.map(dayKey) });
    }
    return out;
  }
  for (const d of days) {
    const label = d.toLocaleDateString('en-US', { month: 'narrow' });
    const id = `${d.getFullYear()}-${d.getMonth()}`;
    const last = out[out.length - 1] as (Bucket & { id?: string }) | undefined;
    if (last && (last as Bucket & { id: string }).id === id) last.keys.push(dayKey(d));
    else out.push(Object.assign({ label, keys: [dayKey(d)] }, { id }));
  }
  return out;
}

/** Bar chart from plain Views so it renders the same on every platform. All bars in lime. */
function Bars({ values, labels, height = 140 }: { values: number[]; labels: string[]; height?: number }) {
  const max = Math.max(1, ...values);
  const thin = values.length > 16;
  return (
    <View style={[st.chart, { height, gap: thin ? 2 : S(1.5) }]}>
      {values.map((v, i) => (
        <View key={i} style={st.col}>
          <View style={st.track}>
            <Grow vertical value={v ? Math.max(0.04, v / max) : 0} delay={i * 25} style={[st.bar, { borderRadius: 0 }]} />
            {!v ? <View style={st.zero} /> : null}
            {v ? (
              <View pointerEvents="none" style={st.blocks}>
                {Array.from({ length: Math.ceil(height / 9) }, (_, j) => <View key={j} style={st.blockGap} />)}
              </View>
            ) : null}
          </View>
          <View style={st.lblBox}>
            <T v="small" style={st.lbl}>{labels[i]}</T>
          </View>
        </View>
      ))}
    </View>
  );
}

export default function Progress() {
  const { state, allExercises } = useStore();
  const days = useMemo(() => byDay(state.entries), [state.entries]);
  const [range, setRange] = useState<Range>(() => makeRange('7d'));
  const bk = useMemo(() => buckets(range), [range]);

  const sumKeys = (keys: string[], ex?: string) =>
    keys.reduce((t, key) => {
      const d = days[key];
      if (!d) return t;
      return t + (ex ? d[ex] ?? 0 : Object.values(d).reduce((a, b) => a + b, 0));
    }, 0);

  const totals = useMemo(() => {
    const t: Record<string, number> = {};
    for (const key of bk.flatMap((b) => b.keys)) for (const [ex, n] of Object.entries(days[key] ?? {})) t[ex] = (t[ex] ?? 0) + n;
    return t;
  }, [bk, days]);
  const ranked = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const total = ranked.reduce((a, [, n]) => a + n, 0);
  const mmap = useMemo(() => muscleMap(state.customExercises), [state.customExercises]);
  const pct = useMemo(() => muscleShare(totals, mmap), [totals, mmap]);

  // The PR popup can open Progress straight on one exercise's strength view.
  const [opened] = useState(() => {
    const ex = progressNav.ex;
    progressNav.ex = null;
    return ex;
  });
  const [pick, setPick] = useState<string | null>(opened);
  const [mode, setMode] = useState<'reps' | 'strength'>(opened ? 'strength' : 'reps');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const sources = useMemo(() => (muscle ? muscleSources(totals, muscle, mmap) : []), [muscle, totals, mmap]);
  // Every exercise on the Train page, plus anything else logged in range; most reps first.
  const rows = state.rows;
  const exIds = useMemo(() => {
    const ids = Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([id]) => id);
    for (const id of rows) if (!ids.includes(id)) ids.push(id);
    return ids;
  }, [totals, rows]);
  const exId = pick && exIds.includes(pick) ? pick : exIds[0];
  const ex = exId ? lookup(allExercises, exId) : null;
  const img = exId ? EXERCISE_IMAGES[exId] : undefined;

  return (
    <Screen title="Progress" right={<RangePicker value={range} onChange={setRange} />}>
      <Card style={{ gap: S(4) }}>
        <View>
          <T v="label">Reps · {rangeLabel(range)}</T>
          <T v="num">{num(total)}</T>
        </View>

        <BodyMap pct={pct} selected={muscle} onSelect={(m) => setMuscle(muscle === m ? null : m)} />
        {muscle ? (
          <Reveal key={muscle} style={st.mInfo}>
            <View style={[k.row, { alignItems: 'flex-end', gap: S(2) }]}>
              <T v="num" style={{ color: C.volt }}>{fmtPct(pct[muscle] ?? 0)}</T>
              <T v="label" style={{ marginBottom: 4, flex: 1 }}>of your reps worked {MUSCLE_NAMES[muscle].toLowerCase()}</T>
              <Press onPress={() => setMuscle(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close muscle details">
                <Icon name="close" size={18} color={C.muted} />
              </Press>
            </View>
            {sources.length ? (
              <T v="small">From {sources.slice(0, 4).map((r) => `${lookup(allExercises, r.ex).name} ${fmtPct(r.pct)}`).join(' · ')}</T>
            ) : (
              <T v="small">Not worked in this range.</T>
            )}
          </Reveal>
        ) : (
          <T v="small" style={{ textAlign: 'center', marginTop: -S(2) }}>Tap a muscle to see its share of your reps.</T>
        )}
      </Card>

      <T v="h2" style={{ marginTop: S(2) }}>By exercise</T>
      {!exIds.length ? (
        <Card style={{ alignItems: 'center', gap: S(2), paddingVertical: S(8) }}>
          <Icon name="trending-up" size={30} color={C.volt} />
          <T v="label" style={{ textAlign: 'center' }}>No reps logged in this range yet.</T>
        </Card>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S(2) }} style={{ flexGrow: 0 }}>
            {exIds.map((id) => (
              <Chip key={id} label={lookup(allExercises, id).name} on={id === exId} onPress={() => setPick(id)} />
            ))}
          </ScrollView>
          {ex && exId ? (
            <Card style={{ gap: S(4), paddingTop: S(3) }}>
              <Enter key={exId} distance={10}>
              {img ? (
                <View style={st.img}>
                  <Image source={img} style={{ width: '100%', height: '100%' }} resizeMode="contain" accessibilityLabel={`${ex.name} illustration`} />
                </View>
              ) : (
                <View style={[st.img, st.imgEmpty]}>
                  <Icon name="barbell" size={42} color={C.volt} />
                </View>
              )}
              </Enter>
              <View style={{ flexDirection: 'row', gap: S(2) }}>
                <Chip label={ex.kind === 'time' ? 'Seconds' : 'Reps'} on={mode === 'reps'} onPress={() => setMode('reps')} />
                <Chip label={ex.kind === 'weight' ? 'Weight' : ex.kind === 'time' ? 'Best hold' : 'Best set'} on={mode === 'strength'} onPress={() => setMode('strength')} />
              </View>
              <Enter key={`${exId}-${mode}`} distance={12}>
              {mode === 'reps' ? (
                <View style={{ gap: S(4) }}>
                  <View style={[k.row, { alignItems: 'flex-end', gap: S(2) }]}>
                    <T v="num" style={{ fontSize: 45, lineHeight: 48 }}>{num(totals[exId] ?? 0)}</T>
                    <T v="label" style={{ marginBottom: 4 }}>{ex.kind === 'time' ? 'seconds' : 'reps'} of {ex.name.toLowerCase()}</T>
                  </View>
                  <Bars values={bk.map((b) => sumKeys(b.keys, exId))} labels={bk.map((b) => b.label)} height={110} />
                </View>
              ) : (
                <StrengthView ex={ex} buckets={bk} />
              )}
              </Enter>
            </Card>
          ) : null}

          <T v="h2" style={{ marginTop: S(2) }}>Totals · {rangeLabel(range)}</T>
          <Card style={{ paddingVertical: S(1) }}>
            {ranked.map(([id, n], i) => (
              <View key={id} style={[k.row, { paddingVertical: S(3) }, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
                <T v="body" style={{ flex: 1 }}>{lookup(allExercises, id).name}</T>
                <T v="h3">{num(n)}</T>
              </View>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  mInfo: { backgroundColor: C.frost, borderRadius: R.md, padding: S(3), gap: S(1), marginTop: -S(2) },
  chart: { flexDirection: 'row', alignItems: 'flex-end' },
  col: { flex: 1, alignItems: 'center', gap: S(1), height: '100%' },
  track: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%' },
  blocks: { position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, justifyContent: 'flex-end', gap: 7, overflow: 'hidden' },
  blockGap: { height: 2, backgroundColor: C.card },
  zero: { height: 2, width: '100%', borderRadius: 0, backgroundColor: C.frost },
  lblBox: { height: 13, width: '100%', alignItems: 'center', overflow: 'visible' },
  lbl: { fontSize: 10, width: 40, textAlign: 'center', position: 'absolute', top: 0, left: '50%', marginLeft: -20 },
  img: { overflow: 'hidden', width: '100%', aspectRatio: 16 / 10, borderRadius: R.md, backgroundColor: '#080F07' },
  imgEmpty: { alignItems: 'center', justifyContent: 'center' },
});
