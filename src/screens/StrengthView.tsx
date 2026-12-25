import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { toUnit } from '../lib/stats';
import { useStore } from '../lib/store';
import { bestSet, currentWeightKg, dailyMax, heaviestKg, startSet, startWeightKg } from '../lib/strength';
import type { Exercise } from '../lib/types';
import { T, k } from '../ui/kit';
import { C, F, R, S } from '../ui/theme';

type Bucket = { label: string; keys: string[] };

/**
 * Strength against the signup starting point.
 * Weighted: heaviest weight lifted. Bodyweight/timed: biggest single set (logged by tapping the count).
 * The line is your running best, so it only ever climbs; dots mark the buckets where you set a new best.
 */
export default function StrengthView({ ex, buckets }: { ex: Exercise; buckets: Bucket[] }) {
  const { state } = useStore();
  const [w, setW] = useState(0);
  const weighted = ex.kind === 'weight';
  const unit = state.unit;
  const show = (v: number) => (weighted ? Math.round(toUnit(v, unit) * 2) / 2 : Math.round(v));
  const suffix = weighted ? ` ${unit}` : ex.kind === 'time' ? ' sec' : '';

  const start = weighted ? startWeightKg(state, ex) : startSet(state, ex.id) ?? 0;
  const loggedBest = weighted ? heaviestKg(state.entries, ex.id) : bestSet(state.entries, ex.id);
  const best = Math.max(start, loggedBest);
  const daily = dailyMax(state.entries, ex.id, weighted ? 'weight' : 'set');
  const firstKey = buckets[0]?.keys[0] ?? '';
  // Running best: starting point, then anything logged before the range, then bucket by bucket.
  const base = Math.max(start, ...Object.entries(daily).filter(([d]) => d < firstKey).map(([, v]) => v));
  const series = buckets.reduce<{ v: number; isNew: boolean }[]>((acc, b) => {
    const prev = acc.length ? acc[acc.length - 1].v : base;
    const m = Math.max(0, ...b.keys.map((key) => daily[key] ?? 0));
    return [...acc, { v: Math.max(prev, m), isNew: m > prev }];
  }, []);

  const delta = best - start;
  const pct = start ? Math.round((delta / start) * 100) : 0;
  const empty = loggedBest === 0;

  const H = 120, padT = 14, padB = 18;
  const vals = series.map((p) => p.v).concat(start || 0);
  const lo = Math.min(...vals) * 0.92, hi = Math.max(...vals) * 1.04 || 1;
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo || 1)) * (H - padT - padB);
  const x = (i: number) => (series.length < 2 ? w / 2 : 6 + (i * (w - 12)) / (series.length - 1));

  return (
    <View style={{ gap: S(3) }}>
      <View style={[k.row, { gap: S(3) }]}>
        <View style={{ flex: 1 }}>
          <T v="small">Started</T>
          <T v="h2">{start ? `${show(start)}${suffix}` : '–'}</T>
        </View>
        <T v="h2" color={C.faint}>→</T>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <T v="small">{weighted ? 'Heaviest' : 'Best set'}</T>
          <T v="h2" color={delta > 0 ? C.volt : C.text}>{best ? `${show(best)}${suffix}` : '–'}</T>
        </View>
      </View>
      <View style={[st.pill, delta > 0 && { backgroundColor: 'rgba(61,241,21,0.12)', borderColor: C.volt }]}>
        <T v="label" color={delta > 0 ? C.volt : C.muted}>
          {empty
            ? weighted
              ? `Log reps at your weight to start tracking. Tap the weight on Train to change it.`
              : 'Tap the count on Train to log a whole set. Your best set shows up here.'
            : delta > 0
              ? `+${show(delta)}${suffix}${start ? ` (+${pct}%)` : ''} since you started`
              : weighted
                ? `Still at your starting weight. Go up ${unit === 'lb' ? '5 lb' : '2.5 kg'} when it feels easy.`
                : 'Matching your start. One more rep in a set beats it.'}
        </T>
      </View>
      <View style={{ height: H }} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
        {w > 0 ? (
          <Svg width={w} height={H}>
            {start ? (
              <>
                <Line x1={0} x2={w} y1={y(start)} y2={y(start)} stroke={C.faint} strokeWidth={1} strokeDasharray="4 4" />
                <SvgText x={2} y={y(start) - 4} fontSize={10} fill={C.faint} fontFamily={F.body}>Start</SvgText>
              </>
            ) : null}
            <Polyline points={series.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} fill="none" stroke={C.volt} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            {series.map((p, i) => (p.isNew ? <Circle key={i} cx={x(i)} cy={y(p.v)} r={4.5} fill={C.pr} stroke={C.surface} strokeWidth={2} /> : null))}
            {buckets.map((b, i) =>
              b.label ? (
                <SvgText key={`l${i}`} x={x(i)} y={H - 4} fontSize={10} fill={C.muted} fontFamily={F.body} textAnchor="middle">{b.label}</SvgText>
              ) : null
            )}
          </Svg>
        ) : null}
      </View>
      {weighted ? <T v="small">Logging at {show(currentWeightKg(state, ex))} {unit} now. Orange dots mark a new heaviest.</T> : <T v="small">Orange dots mark a new best set.</T>}
    </View>
  );
}

const st = StyleSheet.create({
  pill: { borderRadius: R.md, borderWidth: 1, borderColor: 'transparent', backgroundColor: C.frost, paddingVertical: S(2), paddingHorizontal: S(3) },
});
