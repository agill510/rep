import { BlurView } from 'expo-blur';
import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { lookup, toUnit } from '../lib/stats';
import { useStore } from '../lib/store';
import type { PR } from '../lib/strength';
import { PixelHalo } from '../ui/Glow';
import { Icon } from '../ui/kit';
import { C, F, S, notch } from '../ui/theme';
import { Press } from '../ui/Motion';

const native = Platform.OS !== 'web';

/** New personal record: heavier weight, or a bigger single set than ever (signup starting point included). */
export default function PRCelebration({ pr, onClose, onGo }: { pr: PR | null; onClose: () => void; onGo: () => void }) {
  const insets = useSafeAreaInsets();
  const { state, allExercises } = useStore();
  const [pulse] = useState(() => new Animated.Value(0));
  const [enter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!pr) return;
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pr, pulse, enter]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] });
  const glow = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.6] });
  const pop = enter.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });

  let title = '';
  let sub = '';
  if (pr) {
    const ex = lookup(allExercises, pr.ex);
    if (pr.kind === 'weight') {
      const u = state.unit;
      const v = Math.round(toUnit(pr.value, u) * 2) / 2;
      const up = Math.round(toUnit(pr.value - pr.start, u) * 2) / 2;
      const pct = pr.start ? Math.round(((pr.value - pr.start) / pr.start) * 100) : 0;
      title = `${v} ${u} ${ex.name.toLowerCase()}`;
      sub = up > 0 ? `Up ${up} ${u} (+${pct}%) since you started. Heaviest yet.` : 'Your heaviest yet.';
    } else {
      const what = ex.kind === 'time' ? `${pr.value} second ${ex.name.toLowerCase()}` : `${pr.value} ${ex.name.toLowerCase()} in one go`;
      title = what;
      sub = pr.start ? `You started at ${pr.start}. That's +${pr.value - pr.start}.` : `Beats your old best of ${pr.prev}.`;
    }
  }

  return (
    <Modal visible={!!pr} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <BlurView intensity={40} tint="dark" blurMethod="dimezisBlurViewSdk31Plus" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,6,2,0.74)' }]} />
      <View style={[st.body, { paddingTop: insets.top, paddingBottom: insets.bottom + S(8) }]}>
        <View style={st.center}>
          <Animated.View style={{ alignItems: 'center', justifyContent: 'center', transform: [{ scale: pop }] }}>
            <Animated.View style={[st.glow, { opacity: glow }]}><PixelHalo color={C.pr} /></Animated.View>
            <Animated.View style={[st.medal, { transform: [{ scale }] }]}>
              <Icon name="trophy" size={74} color={C.voltInk} />
            </Animated.View>
          </Animated.View>
          <Text style={st.kicker}>New PR</Text>
          <Text style={st.title}>{title}</Text>
          <Text style={st.sub}>{sub}</Text>
        </View>
        <View style={st.buttons}>
          <Press onPress={onClose} style={({ pressed }) => [st.dismiss, pressed && { opacity: 0.7 }]} accessibilityRole="button">
            <Text style={st.dismissText}>Dismiss</Text>
          </Press>
          <Press onPress={onGo} style={({ pressed }) => [st.go, pressed && { opacity: 0.8 }]} accessibilityRole="button">
            <Text style={st.goText}>See progress &gt;</Text>
          </Press>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: S(8), gap: S(2) },
  glow: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  medal: { width: 150, height: 150, borderRadius: 0, backgroundColor: C.pr, alignItems: 'center', justifyContent: 'center', ...notch(C.pr, { px: 6, bevel: 8, bevelColor: '#C9542A' }) },
  kicker: { fontFamily: F.pixel, fontSize: 13, color: C.pr, letterSpacing: 1.2, textTransform: 'uppercase', marginTop: S(6) },
  title: { fontFamily: F.display, fontSize: 40, lineHeight: 43, color: C.text, textAlign: 'center' },
  sub: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.muted, textAlign: 'center', maxWidth: 300 },
  buttons: { flexDirection: 'row', gap: S(2), alignItems: 'center' },
  dismiss: { height: 38, paddingHorizontal: S(5), borderRadius: 0, backgroundColor: C.surface2, ...notch(C.surface2, { px: 2 }), alignItems: 'center', justifyContent: 'center' },
  dismissText: { fontFamily: F.pixel, fontSize: 12, textTransform: 'uppercase', color: C.muted },
  go: { height: 38, paddingHorizontal: S(5), borderRadius: 0, backgroundColor: C.volt, ...notch(C.volt, { px: 2 }), alignItems: 'center', justifyContent: 'center' },
  goText: { fontFamily: F.pixelBold, fontSize: 12, textTransform: 'uppercase', color: C.voltInk },
});
