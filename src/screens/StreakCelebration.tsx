import { BlurView } from 'expo-blur';
import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PixelHalo } from '../ui/Glow';
import { Icon } from '../ui/kit';
import { C, F, S, notch } from '../ui/theme';
import { Press } from '../ui/Motion';

const native = Platform.OS !== 'web';

/** Full-screen streak moment: blurred, darkened background, a gently moving flame, small grey dismiss. */
export default function StreakCelebration({ streak, name, onClose }: { streak: number | null; name: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const sway = useState(() => new Animated.Value(0))[0];
  const enter = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (streak == null) return;
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, { toValue: 1, duration: 900, easing: (t: number) => Math.ceil(t * 3) / 3, useNativeDriver: native }),
        Animated.timing(sway, { toValue: 0, duration: 900, easing: (t: number) => Math.ceil(t * 3) / 3, useNativeDriver: native }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [streak, sway, enter]);

  const rotate = sway.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '0deg'] });
  const scale = sway.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.08, 1] });
  const glow = sway.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.6] });
  const pop = enter.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

  return (
    <Modal visible={streak != null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <BlurView intensity={40} tint="dark" blurMethod="dimezisBlurViewSdk31Plus" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,6,2,0.74)' }]} />
      <View style={[st.body, { paddingTop: insets.top, paddingBottom: insets.bottom + S(8) }]}>
        <View style={st.center}>
          <Animated.View style={{ alignItems: 'center', justifyContent: 'center', transform: [{ scale: pop }] }}>
            <Animated.View style={[st.glow, { opacity: glow, transform: [{ scale }] }]}><PixelHalo color={C.volt} /></Animated.View>
            <Animated.View style={{ transform: [{ rotate }, { scale }] }}>
              <Icon name="flame" size={132} color={C.volt} />
            </Animated.View>
          </Animated.View>
          <Text style={st.count}>{streak}</Text>
          <Text style={st.title}>{streak === 1 ? 'Streak started!' : `Congrats${name ? `, ${name}` : ''}!`}</Text>
          <Text style={st.sub}>
            {streak === 1 ? 'Day 1 is in the books. Come back tomorrow to keep it going.' : `You hit a ${streak} day streak. Keep showing up.`}
          </Text>
        </View>
        <Press onPress={onClose} style={({ pressed }) => [st.dismiss, pressed && { opacity: 0.7 }]} accessibilityRole="button">
          <Text style={st.dismissText}>Dismiss</Text>
        </Press>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: S(8), gap: S(2) },
  glow: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: F.display, fontSize: 90, lineHeight: 91, color: C.text, marginTop: S(2), letterSpacing: 0 },
  title: { fontFamily: F.display, fontSize: 35, lineHeight: 38, color: C.text, textAlign: 'center' },
  sub: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.muted, textAlign: 'center', maxWidth: 300 },
  dismiss: { height: 38, paddingHorizontal: S(5), borderRadius: 0, backgroundColor: C.surface2, ...notch(C.surface2, { px: 2 }), alignItems: 'center', justifyContent: 'center' },
  dismissText: { fontFamily: F.pixel, fontSize: 12, textTransform: 'uppercase', color: C.muted },
});
