import { BlurView } from 'expo-blur';
import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Badge } from '../lib/badges';
import { BadgeIcon } from '../ui/BadgeIcon';
import { PixelHalo } from '../ui/Glow';
import { C, F, S, notch } from '../ui/theme';
import { Press } from '../ui/Motion';

const native = Platform.OS !== 'web';

/** Milestone popup, same feel as the streak one: blur, dark wash, a floating badge, small grey Dismiss plus a lime Go to badges. */
export default function BadgeCelebration({ badge, onClose, onGo }: { badge: Badge | null; onClose: () => void; onGo: () => void }) {
  const insets = useSafeAreaInsets();
  const float = useState(() => new Animated.Value(0))[0];
  const enter = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (!badge) return;
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(float, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [badge, float, enter]);

  const y = float.interpolate({ inputRange: [0, 1], outputRange: [-6, 6] });
  const rotate = float.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '0deg'] });
  const glow = float.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.6] });
  const pop = enter.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });

  const sub = !badge
    ? ''
    : badge.kind === 'streak'
      ? `You hit a ${badge.label.replace(/s$/, '')} streak. That's a new badge.`
      : `You've logged ${badge.goal.toLocaleString('en-US')} reps in total. That's a new badge.`;

  return (
    <Modal visible={!!badge} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <BlurView intensity={40} tint="dark" blurMethod="dimezisBlurViewSdk31Plus" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,6,2,0.74)' }]} />
      <View style={[st.body, { paddingTop: insets.top, paddingBottom: insets.bottom + S(8) }]}>
        <View style={st.center}>
          <Animated.View style={{ alignItems: 'center', justifyContent: 'center', transform: [{ scale: pop }] }}>
            <Animated.View style={[st.glow, { opacity: glow }]}><PixelHalo color={C.volt} /></Animated.View>
            <Animated.View style={{ transform: [{ translateY: y }, { rotate }] }}>
              {badge ? <BadgeIcon badge={badge} earned size={150} /> : null}
            </Animated.View>
          </Animated.View>
          <Text style={st.kicker}>Badge unlocked</Text>
          <Text style={st.title}>{badge?.title}</Text>
          <Text style={st.sub}>{sub}</Text>
        </View>
        <View style={st.buttons}>
          <Press onPress={onClose} style={({ pressed }) => [st.dismiss, pressed && { opacity: 0.7 }]} accessibilityRole="button">
            <Text style={st.dismissText}>Dismiss</Text>
          </Press>
          <Press onPress={onGo} style={({ pressed }) => [st.go, pressed && { opacity: 0.8 }]} accessibilityRole="button">
            <Text style={st.goText}>Go to badges &gt;</Text>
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
  kicker: { fontFamily: F.pixel, fontSize: 13, color: C.volt, letterSpacing: 1.2, textTransform: 'uppercase', marginTop: S(6) },
  title: { fontFamily: F.display, fontSize: 40, lineHeight: 43, color: C.text, textAlign: 'center' },
  sub: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.muted, textAlign: 'center', maxWidth: 300 },
  buttons: { flexDirection: 'row', gap: S(2), alignItems: 'center' },
  dismiss: { height: 38, paddingHorizontal: S(5), borderRadius: 0, backgroundColor: C.surface2, ...notch(C.surface2, { px: 2 }), alignItems: 'center', justifyContent: 'center' },
  dismissText: { fontFamily: F.pixel, fontSize: 12, textTransform: 'uppercase', color: C.muted },
  go: { height: 38, paddingHorizontal: S(5), borderRadius: 0, backgroundColor: C.volt, ...notch(C.volt, { px: 2 }), alignItems: 'center', justifyContent: 'center' },
  goText: { fontFamily: F.pixelBold, fontSize: 12, textTransform: 'uppercase', color: C.voltInk },
});
