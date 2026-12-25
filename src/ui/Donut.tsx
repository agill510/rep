import Svg, { Path } from 'react-native-svg';
import { View } from 'react-native';

import { C } from './theme';

export const SLICE_COLORS = ['#3DF115', '#FF6B3D', '#4FD1C5', '#A78BFA', '#60A5FA', '#F472B6', '#FBBF24', '#9CA293'];

const GRID = 28;

/**
 * Pixel donut: a ring of square cells, each coloured by the slice its angle falls in.
 * Slices go clockwise from 12 o'clock; a one-cell gap of empty track separates them.
 */
export function Donut({ values, size = 200, thickness = 26, children }: { values: number[]; size?: number; thickness?: number; children?: React.ReactNode }) {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const ends = values.map((_, i) => values.slice(0, i + 1).reduce((a, b) => a + b, 0) / total);
  const outer = GRID / 2;
  const inner = outer - (thickness / size) * GRID;
  const many = values.filter((v) => v > 0).length > 1;
  const paths: Record<string, string> = {};
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      const dx = x + 0.5 - outer, dy = y + 0.5 - outer;
      const r = Math.hypot(dx, dy);
      if (r > outer || r < inner) continue;
      const turn = ((Math.atan2(dx, -dy) / (2 * Math.PI)) + 1) % 1;
      const idx = ends.findIndex((e) => turn < e);
      const nearEdge = many && idx >= 0 && ((ends[idx] - turn) * 2 * Math.PI * r < 0.9);
      const col = idx < 0 || nearEdge || !values[idx] ? C.surface2 : SLICE_COLORS[idx % SLICE_COLORS.length];
      paths[col] = (paths[col] ?? '') + `M${x} ${y}h1v1h-1z`;
    }
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${GRID} ${GRID}`} style={{ position: 'absolute' }} {...({ shapeRendering: 'crispEdges' } as object)}>
        {Object.entries(paths).map(([col, d]) => <Path key={col} d={d} fill={col} />)}
      </Svg>
      {children}
    </View>
  );
}
