import { useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { C, notch } from './theme';

/** Dependency-free slider (works on iOS, Android and web). */
export function Slider({ value, min, max, step = 1, onChange, label }: {
  value: number; min: number; max: number; step?: number; onChange: (v: number) => void; label: string;
}) {
  const [w, setW] = useState(0);
  const wRef = useRef(0);
  const startX = useRef(0);
  const cb = useRef(onChange);
  const range = useRef({ min, max, step });
  useEffect(() => {
    cb.current = onChange;
    range.current = { min, max, step };
  });

  const fromX = (x: number) => {
    const { min: lo, max: hi, step: st } = range.current;
    const pct = Math.min(1, Math.max(0, x / (wRef.current || 1)));
    return Math.round((lo + pct * (hi - lo)) / st) * st;
  };

  // The handlers read refs only inside gesture callbacks, never during render.
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        startX.current = e.nativeEvent.locationX;
        cb.current(fromX(startX.current));
      },
      onPanResponderMove: (_, g) => cb.current(fromX(startX.current + g.dx)),
    })
  );

  const pct = (Math.min(max, Math.max(min, value)) - min) / (max - min || 1);
  const onLayout = (e: LayoutChangeEvent) => {
    wRef.current = e.nativeEvent.layout.width;
    setW(e.nativeEvent.layout.width);
  };

  return (
    <View
      style={st.hit}
      onLayout={onLayout}
      {...pan.panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) =>
        onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))
      }>
      <View style={st.track} pointerEvents="none">
        <View style={[st.fill, { width: `${pct * 100}%` }]} />
      </View>
      <View pointerEvents="none" style={[st.thumb, { left: Math.max(0, pct * w - 12) }]} />
    </View>
  );
}

const st = StyleSheet.create({
  hit: { height: 36, justifyContent: 'center' },
  track: { height: 8, backgroundColor: C.surface2, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.volt },
  thumb: { position: 'absolute', top: 6, width: 24, height: 24, backgroundColor: C.text, ...notch(C.text, { px: 2, bevel: 3, bevelColor: '#9FB09B' }) },
});
