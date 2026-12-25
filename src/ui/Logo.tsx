import { useId } from 'react';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { C } from './theme';

// Rep mark: the flat, square-cornered horizontal dumbbell from the home-screen icon (brand/rep-dumbbell.svg),
// on a lime tile with pixel-cut corners and the icon's faint top-light / bottom-dark fade.
const PARTS: [number, number, number, number][] = [
  [30, 44.5, 40, 11], // bar
  [19, 27, 13, 46], [9, 34, 10, 32], // left plates
  [68, 27, 13, 46], [81, 34, 10, 32], // right plates
];

export function Logo({ size = 108 }: { size?: number }) {
  const id = `rep${useId().replace(/:/g, '')}`;
  const n = 6; // corner notch, in tile units
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Rep logo" {...({ shapeRendering: 'crispEdges' } as object)}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#47F221" />
          <Stop offset="0.5" stopColor={C.volt} />
          <Stop offset="1" stopColor="#39E114" />
        </LinearGradient>
      </Defs>
      <Rect x={n} y={0} width={100 - 2 * n} height={100} fill={`url(#${id})`} />
      <Rect x={0} y={n} width={100} height={100 - 2 * n} fill={`url(#${id})`} />
      {PARTS.map(([x, y, w, h]) => (
        <Rect key={`${x}-${y}`} x={50 + (x - 50) * 0.84} y={50 + (y - 50) * 0.84} width={w * 0.84} height={h * 0.84} fill={C.voltInk} />
      ))}
    </Svg>
  );
}
