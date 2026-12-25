import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

import { C } from './theme';

/**
 * The app backdrop, pixel edition: a faint dot grid like an old LCD, and a lime glow at the top
 * drawn as hard-edged bands (a stepped, dithered-looking gradient) instead of a smooth blur.
 */
const BANDS = [0.16, 0.12, 0.09, 0.065, 0.045, 0.03, 0.018];

export function Glow({ strength = 1 }: { strength?: number }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" {...({ shapeRendering: "crispEdges" } as object)}>
        <Defs>
          <Pattern id="pxGrid" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
            <Rect x="0" y="0" width="2" height="2" fill={C.volt} fillOpacity={0.045 * strength} />
          </Pattern>
        </Defs>
        {BANDS.map((o, i) => (
          <Rect key={i} x="0" y="0" width="100%" height={`${(i + 1) * 4.5}%`} fill={C.glow} fillOpacity={(o / 2.2) * strength} />
        ))}
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#pxGrid)" />
      </Svg>
    </View>
  );
}

/** Celebration halo: nested hard-edged diamonds instead of a soft blur, brightest in the middle. */
export function PixelHalo({ color = C.volt, size = 240 }: { color?: string; size?: number }) {
  const rings = [1, 0.78, 0.56, 0.36];
  return (
    <View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {rings.map((r, i) => (
        <View key={i} style={{ position: 'absolute', width: size * r * 0.72, height: size * r * 0.72, backgroundColor: color, opacity: 0.1 + i * 0.05, transform: [{ rotate: '45deg' }] }} />
      ))}
    </View>
  );
}
