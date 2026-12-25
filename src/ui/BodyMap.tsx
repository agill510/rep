import Svg, { G, Polygon } from 'react-native-svg';
import { View } from 'react-native';

import { heatColor, type Muscle } from '../lib/muscles';
import { C } from './theme';

type P = [number, number][];
const mir = (p: P): P => p.map(([x, y]) => [100 - x, y]);
const pts = (p: P) => p.map(([x, y]) => `${x},${y}`).join(' ');
const both = (p: P) => [p, mir(p)];

// Low-poly figure, 100 x 168 units. Neutral parts are drawn in a dim grey.
const HEAD: P = [[50, 3], [57, 7], [58, 15], [54, 21], [46, 21], [42, 15], [43, 7]];
const NECK: P = [[46, 21], [54, 21], [55, 27], [45, 27]];
const HAND: P = [[20, 80], [25, 81], [24, 88], [18, 87]];
const KNEE: P = [[41, 124], [47, 122], [47, 130], [41, 130]];
const FOOT: P = [[42, 158], [46, 158], [47, 165], [38, 165]];
const PELVIS: P = [[41, 78], [50, 84], [59, 78], [61, 88], [50, 91], [39, 88]];

const FRONT: [Muscle, P[]][] = [
  ['traps', both([[45, 25], [38, 30], [45, 30]])],
  ['shoulders', both([[38, 30], [30, 33], [27, 44], [33, 46], [37, 38]])],
  ['chest', both([[49.5, 31], [38, 31], [35, 40], [38, 48], [49.5, 49]])],
  ['biceps', both([[33, 46], [27, 45], [24, 60], [29, 62], [33, 55]])],
  ['forearms', both([[29, 62], [24, 61], [20, 80], [25, 81]])],
  ['abs', [
    [[41, 50], [49.5, 50], [49.5, 60], [41, 60]], [[50.5, 50], [59, 50], [59, 60], [50.5, 60]],
    [[41, 61], [49.5, 61], [49.5, 70], [41, 70]], [[50.5, 61], [59, 61], [59, 70], [50.5, 70]],
    [[41, 71], [49.5, 71], [49.5, 83], [42, 78]], [[50.5, 71], [59, 71], [58, 78], [50.5, 83]],
  ]],
  ['obliques', both([[38, 49], [40, 50], [40.5, 78], [37, 74], [36, 60]])],
  ['quads', both([[39, 88], [49, 91], [47, 122], [41, 124], [37, 104]])],
  ['calves', both([[41, 130], [47, 130], [46, 158], [42, 158], [40, 142]])],
];

const BACK: [Muscle, P[]][] = [
  ['traps', [[[50, 22], [39, 30], [50, 47], [61, 30]]]],
  ['shoulders', both([[39, 30], [30, 33], [27, 44], [33, 46], [37, 38]])],
  ['lats', both([[39, 31], [49.5, 48], [49.5, 63], [41, 65], [35, 48]])],
  ['lowerback', [[[41, 65], [49.5, 63], [50.5, 63], [59, 65], [59, 78], [41, 78]]]],
  ['triceps', both([[33, 46], [27, 45], [24, 60], [29, 62], [33, 55]])],
  ['forearms', both([[29, 62], [24, 61], [20, 80], [25, 81]])],
  ['glutes', both([[41, 78], [49.5, 81], [49.5, 97], [40, 97], [38, 87]])],
  ['hamstrings', both([[40, 97], [49, 97], [47, 124], [41, 124], [38, 108]])],
  ['calves', both([[41, 130], [47, 130], [47, 148], [42, 157], [40, 142]])],
];

const NEUTRAL = '#21281F';

type Sel = { selected?: Muscle | null; onSelect?: (m: Muscle) => void };

function Figure({ parts, pct, back, selected, onSelect }: { parts: [Muscle, P[]][]; pct: Partial<Record<Muscle, number>>; back?: boolean } & Sel) {
  const neutral = [HEAD, NECK, ...both(HAND), ...both(KNEE), ...both(FOOT), ...(back ? [] : [PELVIS])];
  return (
    <G>
      {neutral.map((p, i) => (
        <Polygon key={`n${i}`} points={pts(p)} fill={NEUTRAL} stroke="#10160F" strokeWidth={0.8} />
      ))}
      {parts.map(([m, polys]) => (
        <G key={m} onPress={onSelect ? () => onSelect(m) : undefined}>
        {polys.map((p, i) => {
          const fill = heatColor(pct[m]);
          // A lighter facet from the first edge to the centre gives the low-poly shading.
          const cx = p.reduce((a, q) => a + q[0], 0) / p.length;
          const cy = p.reduce((a, q) => a + q[1], 0) / p.length;
          return (
            <G key={`${m}${i}`}>
              <Polygon points={pts(p)} fill={fill} stroke={selected === m ? '#FFFFFF' : C.surface} strokeWidth={selected === m ? 1.6 : 0.8} />
              <Polygon points={pts([p[0], p[1], [cx, cy]])} fill="#ffffff" opacity={0.08} />
            </G>
          );
        })}
        </G>
      ))}
    </G>
  );
}

/** Front and back views side by side, coloured by share of reps. */
export function BodyMap({ pct, height = 350, selected, onSelect }: { pct: Partial<Record<Muscle, number>>; height?: number } & Sel) {
  return (
    <View style={{ height, flexDirection: 'row', justifyContent: 'center' }} accessibilityLabel="Muscle map of reps in this range. Tap a muscle for its share.">
      <Svg viewBox="16 1 140 166" width="100%" height="100%">
        <Figure parts={FRONT} pct={pct} selected={selected} onSelect={onSelect} />
        <G x={72}>
          <Figure parts={BACK} pct={pct} back selected={selected} onSelect={onSelect} />
        </G>
      </Svg>
    </View>
  );
}
