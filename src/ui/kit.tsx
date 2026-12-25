import { WEB_APP } from '../lib/env';
import Ionicons from './PixelIcon';
import type { ComponentProps, ReactNode } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glow } from './Glow';
import Re from 'react-native-reanimated';
import { Grow, Press, glide, usePresence } from './Motion';
import { C, F, PX, S, notch } from './theme';


export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = C.text }: { name: IconName; size?: number; color?: string }) => (
  <Ionicons name={name} size={size} color={color} />
);

type TProps = TextProps & { v?: 'h1' | 'h2' | 'h3' | 'num' | 'body' | 'label' | 'small'; color?: string };
export function T({ v = 'body', color, style, ...rest }: TProps) {
  return <Text {...rest} style={[t[v], color ? { color } : null, style]} />;
}

const t = StyleSheet.create({
  h1: { fontFamily: F.display, fontSize: 45, lineHeight: 48, color: C.text, letterSpacing: -0.5 },
  h2: { fontFamily: F.display, fontSize: 32, lineHeight: 36, color: C.text, letterSpacing: -0.2 },
  h3: { fontFamily: F.displayMed, fontSize: 24, lineHeight: 28, color: C.text, letterSpacing: 0 },
  num: { fontFamily: F.display, fontSize: 40, lineHeight: 43, color: C.text, letterSpacing: -0.3 },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.text, letterSpacing: -0.2 },
  label: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.muted, letterSpacing: -0.1 },
  small: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: C.muted },
});

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const body = (
    <Re.View layout={glide} style={[k.card, style]}>
      {children}
    </Re.View>
  );
  if (!onPress) return body;
  return (
    <Press onPress={onPress} scaleTo={0.98}>
      {body}
    </Press>
  );
}

type BtnProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'danger' | 'quiet';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  small?: boolean;
};
export function Btn({ label, onPress, kind = 'primary', icon, style, disabled, small }: BtnProps) {
  const fg = kind === 'primary' ? C.voltInk : kind === 'danger' ? C.danger : kind === 'quiet' ? C.muted : C.text;
  return (
    <Press
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        k.btn,
        small && k.btnSmall,
        kind === 'primary' && k.btnPrimary,
        kind === 'ghost' && k.btnGhost,
        kind === 'danger' && k.btnDanger,
        kind === 'quiet' && { backgroundColor: 'transparent', minHeight: small ? 36 : 44 },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.92 },
        style,
      ]}>
      {icon ? <Icon name={icon} size={small ? 16 : 19} color={fg} /> : null}
      <Text numberOfLines={small ? 1 : 2} style={[k.btnText, small && { fontSize: 11 }, { color: fg }]}>{label}</Text>
    </Press>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Press onPress={onPress} style={[k.chip, on && k.chipOn]}>
      <Text style={[k.chipText, on && { color: C.voltInk }]}>{label}</Text>
    </Press>
  );
}

export function Screen({ children, title, right, scroll = true }: { children: ReactNode; title?: string; right?: ReactNode; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  const head = title ? (
    <View style={[k.head, { zIndex: 30, elevation: 30 }]}>
      <T v="h1">{title}</T>
      {right}
    </View>
  ) : null;
  if (!scroll)
    return (
      <View style={{ flex: 1, paddingTop: insets.top + S(WEB_APP ? 7 : 5) }}>
        {head}
        {children}
      </View>
    );
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingTop: insets.top + S(WEB_APP ? 7 : 5), paddingBottom: S(32), paddingHorizontal: S(5), gap: S(4) }}
      keyboardShouldPersistTaps="handled">
      {head}
      {children}
    </ScrollView>
  );
}

/** Bottom sheet built on Modal so it works the same on iOS, Android and web. */
export function Sheet({ open, onClose, children, full }: { open: boolean; onClose: () => void; children: ReactNode; full?: boolean }) {
  const insets = useSafeAreaInsets();
  const [mounted, v] = usePresence(open);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [720, 0] });
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
        <Pressable style={k.scrim} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View style={[k.sheet, full && { top: insets.top + S(4) }, { paddingBottom: insets.bottom + S(5), transform: [{ translateY }] }]}>
        <Glow strength={0.7} />
        <View style={k.grabRow}>
          {[0, 1, 2, 3, 4].map((i) => <View key={i} style={k.grabPx} />)}
        </View>
        {children}
      </Animated.View>
    </Modal>
  );
}

/** In-app confirm, since alert() is unavailable in some hosts. */
export function Confirm({ open, title, body, yes, no = 'Cancel', onYes, onClose, danger, stack }: { open: boolean; title: string; body?: string; yes: string; no?: string; onYes: () => void; onClose: () => void; danger?: boolean; stack?: boolean }) {
  const [mounted, v] = usePresence(open);
  const fade = v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[k.center, { opacity: fade }]}>
        <Animated.View style={[k.dialog, { transform: [{ scale }] }]}>
          <Glow strength={0.6} />
          <T v="h3">{title}</T>
          {body ? <T v="label" style={{ marginTop: S(2) }}>{body}</T> : null}
          <View style={{ flexDirection: stack ? 'column-reverse' : 'row', gap: S(2), marginTop: S(5) }}>
            <Btn label={no} kind="ghost" onPress={onClose} style={stack ? undefined : { flex: 1 }} />
            <Btn label={yes} kind={danger ? 'danger' : 'primary'} onPress={() => { onClose(); onYes(); }} style={stack ? undefined : { flex: 1 }} />
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

export function Stat({ value, label, accent }: { value: string; label: string; accent?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T v="num" color={accent}>{value}</T>
      <T v="small">{label}</T>
    </View>
  );
}

/** HUD-style segmented meter (value 0..1): fills in hard steps, split into blocks like a health bar. */
export function Meter({ value, blocks = 12, height = 10, color = C.volt, track = C.surface2, gapColor = C.card, delay = 0 }: { value: number; blocks?: number; height?: number; color?: string; track?: string; gapColor?: string; delay?: number }) {
  return (
    <View style={{ height, backgroundColor: track, overflow: 'hidden' }}>
      <Grow value={value} delay={delay} style={{ backgroundColor: color }} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { flexDirection: 'row', justifyContent: 'space-evenly' }]}>
        {Array.from({ length: blocks - 1 }, (_, i) => <View key={i} style={{ width: 2, height: '100%', backgroundColor: gapColor }} />)}
      </View>
    </View>
  );
}

export const k = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 0, padding: S(5), ...notch(C.card, { bevel: PX }) },
  btn: { minHeight: 54, borderRadius: 0, paddingHorizontal: S(6), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S(2) },
  btnPrimary: { backgroundColor: C.volt, ...notch(C.volt, { bevel: 4, bevelColor: C.voltShade }) },
  btnGhost: { backgroundColor: C.surface2, ...notch(C.surface2, { bevel: 4 }) },
  btnDanger: { backgroundColor: '#2A0F0D', ...notch('#2A0F0D', { bevel: 4 }) },
  btnSmall: { minHeight: 40, paddingHorizontal: S(3), gap: S(1.5) },
  btnText: { fontFamily: F.pixelBold, fontSize: 13, letterSpacing: 0, textAlign: 'center', textTransform: 'uppercase', marginTop: -2 },
  chip: { paddingHorizontal: S(3.5), height: 36, borderRadius: 0, justifyContent: 'center', backgroundColor: C.surface2, ...notch(C.surface2, { px: 2 }) },
  chipOn: { backgroundColor: C.volt, ...notch(C.volt, { px: 2 }) },
  chipText: { fontFamily: F.displayMed, fontSize: 19, color: C.text },
  iconBtn: { width: 42, height: 42, borderRadius: 0, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', ...notch(C.surface2, { px: 2 }) },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 0 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(1,4,0,0.72)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '92%', backgroundColor: C.surface, borderRadius: 0, paddingHorizontal: S(5), paddingTop: S(3), overflow: 'hidden', borderTopWidth: PX, borderTopColor: C.volt },
  grabRow: { flexDirection: 'row', alignSelf: 'center', gap: 3, marginBottom: S(4) },
  grabPx: { width: 6, height: 6, backgroundColor: C.frostLine },
  center: { flex: 1, backgroundColor: 'rgba(1,4,0,0.76)', alignItems: 'center', justifyContent: 'center', padding: S(6) },
  dialog: { width: '100%', maxWidth: 380, backgroundColor: C.surface, borderRadius: 0, padding: S(6), overflow: 'hidden', borderWidth: PX, borderColor: C.frostLine },
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { height: 2, backgroundColor: C.line },
});
