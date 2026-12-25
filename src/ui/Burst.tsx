import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { C, F, notch } from './theme';

const native = Platform.OS !== 'web';
const RAYS = 10;

/**
 * Celebration burst for every 10 reps: lime sparks shoot out from the + button
 * and a "+10" chip floats up. Re-runs whenever `trigger` changes.
 */
export function Burst({ trigger, label }: { trigger: number; label: string }) {
  const t = useState(() => new Animated.Value(1))[0];
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 900, easing: (x: number) => Math.ceil(Easing.out(Easing.cubic)(x) * 10) / 10, useNativeDriver: native }).start();
  }, [trigger, t]);

  const fade = t.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] });
  const ring = t.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.4] });
  const ringFade = t.interpolate({ inputRange: [0, 0.1, 0.6], outputRange: [0, 0.9, 0], extrapolate: 'clamp' });
  const rise = t.interpolate({ inputRange: [0, 1], outputRange: [0, -72] });
  const pop = t.interpolate({ inputRange: [0, 0.25, 0.45, 1], outputRange: [0.4, 1.25, 1, 1] });

  return (
    <View pointerEvents="none" style={st.wrap}>
      <Animated.View style={[st.ring, { opacity: ringFade, transform: [{ scale: ring }] }]} />
      {Array.from({ length: RAYS }, (_, i) => {
        const angle = (i / RAYS) * Math.PI * 2 - Math.PI / 2;
        const dist = i % 2 ? 58 : 80;
        const x = t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * dist] });
        const y = t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * dist] });
        const sc = t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.2, 1, 0.3] });
        return (
          <Animated.View
            key={i}
            style={[
              st.spark,
              i % 3 === 0 && { backgroundColor: C.text },
              { opacity: fade, transform: [{ translateX: x }, { translateY: y }, { scale: sc }] },
            ]}
          />
        );
      })}
      <Animated.Text style={[st.label, { opacity: fade, transform: [{ translateY: rise }, { scale: pop }] }]}>{label}</Animated.Text>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', overflow: 'visible', zIndex: 5 },
  ring: { position: 'absolute', width: 60, height: 60, borderWidth: 3, borderColor: C.volt },
  spark: { position: 'absolute', width: 8, height: 8, backgroundColor: C.volt },
  label: { position: 'absolute', fontFamily: F.display, fontSize: 22, color: C.voltInk, backgroundColor: C.volt, paddingHorizontal: 8, paddingVertical: 1, ...notch(C.volt, { px: 2 }) },
});
