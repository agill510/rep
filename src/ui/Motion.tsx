import Ionicons from './PixelIcon';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, type PressableProps, type PressableStateCallbackType, type StyleProp, type ViewStyle } from 'react-native';
import { Easing as REasing, LinearTransition } from 'react-native-reanimated';

import { C } from './theme';

/**
 * Rep motion kit. Everything here is small and shared so the whole app moves the same way:
 * presses squish, panels fade and slide in, cards glide when their size changes, sheets spring up.
 */
const native = Platform.OS !== 'web';
export const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
/** Moves in a few hard frames, like a sprite, instead of a smooth tween. */
export const STEPS = (n: number) => (t: number) => Math.min(1, Math.ceil(t * n) / n);
export const DUR = { fast: 160, base: 260, slow: 380 };

/** Cards and panels glide to their new size and place instead of jumping. */
export const glide = LinearTransition.duration(DUR.base).easing(REasing.bezier(0.22, 1, 0.36, 1));

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle> | ((s: PressableStateCallbackType) => StyleProp<ViewStyle>);
  /** How far it shrinks while held. */
  scaleTo?: number;
};

/**
 * Drop-in Pressable that clicks down like a hardware button while held: a quick 2pt drop,
 * no squish and no bounce on release.
 */
export function Press({ style, scaleTo = 0.96, onPressIn, onPressOut, disabled, children, ...rest }: PressProps) {
  const [s] = useState(() => new Animated.Value(0));
  const [pressed, setPressed] = useState(false);
  const to = (v: number) => Animated.timing(s, { toValue: v === 1 ? 0 : 1, duration: v === 1 ? 120 : 60, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
  const resolved = typeof style === 'function' ? style({ pressed, hovered: false } as PressableStateCallbackType) : style;
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        setPressed(true);
        to(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        to(1);
        onPressOut?.(e);
      }}
      style={[resolved, { transform: [{ translateY: s.interpolate({ inputRange: [0, 1], outputRange: [0, scaleTo < 0.95 ? 3 : 2] }) }] }]}>
      {typeof children === 'function' ? children({ pressed, hovered: false } as PressableStateCallbackType) : children}
    </AnimatedPressable>
  );
}

/**
 * Fades its children in while sliding a little from the side (dir 1 = from the right, -1 = from the left, 0 = up).
 * Give it a new key to play again, e.g. key={tab}.
 */
export function Enter({ dir = 0, distance = 24, duration = DUR.slow, delay = 0, style, children }: { dir?: number; distance?: number; duration?: number; delay?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration, delay, easing: EASE_OUT, useNativeDriver: native }).start();
  }, [v, duration, delay]);
  const off = v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  const transform = dir === 0 ? [{ translateY: off }] : [{ translateX: Animated.multiply(off, dir) }];
  return <Animated.View style={[{ opacity: v, transform }, style]}>{children}</Animated.View>;
}

/** Gives its child a quick scale bump every time `k` changes (counters, totals). */
export function Pop({ k, children, style }: { k: string | number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [s] = useState(() => new Animated.Value(1));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    s.setValue(1.14);
    Animated.timing(s, { toValue: 1, duration: 220, easing: STEPS(3), useNativeDriver: native }).start();
  }, [k, s]);
  return <Animated.View style={[{ transform: [{ scale: s }] }, style]}>{children}</Animated.View>;
}

/** A progress fill that grows to its value (0..1) instead of snapping. */
export function Grow({ value, style, delay = 0, vertical }: { value: number; style?: StyleProp<ViewStyle>; delay?: number; vertical?: boolean }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, { toValue: Math.max(0, Math.min(1, value)), duration: 560, delay, easing: (t) => STEPS(8)(EASE_OUT(t)), useNativeDriver: false }).start();
  }, [v, value, delay]);
  const size = v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  if (vertical) return <Animated.View style={[{ width: '100%', backgroundColor: C.volt, borderRadius: 0 }, style, { height: size }]} />;
  return <Animated.View style={[{ height: '100%', backgroundColor: C.volt, borderRadius: 0 }, style, { width: size }]} />;
}

/** Chevron that turns smoothly between down (closed) and up (open). */
export function Chevron({ open, size = 20, color = C.muted }: { open: boolean; size?: number; color?: string }) {
  const [v] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    Animated.timing(v, { toValue: open ? 1 : 0, duration: DUR.base, easing: EASE_OUT, useNativeDriver: native }).start();
  }, [open, v]);
  const rotate = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Ionicons name="chevron-down" size={size} color={color} />
    </Animated.View>
  );
}

/**
 * Wrapper for anything shown conditionally: fades and lifts in from opacity 0.
 * Built on RN Animated rather than Reanimated `entering`, which on web paints one frame at full opacity first.
 */
export function Reveal({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle>; entering?: unknown }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: DUR.base, easing: EASE_OUT, useNativeDriver: native }).start();
  }, [v]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

/** Kept for call sites: dropdown menus use the same fade and lift as Reveal. */
export const menuIn = 'menu';

/**
 * Keeps something mounted while it animates out. Returns [mounted, progress] where progress
 * runs 0 -> 1 on open and 1 -> 0 on close; mounted turns false after the close finishes.
 */
export function usePresence(open: boolean, { spring = true }: { spring?: boolean } = {}) {
  const [mounted, setMounted] = useState(open);
  const [v] = useState(() => new Animated.Value(0));
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open) {
      const a = spring
        ? Animated.timing(v, { toValue: 1, duration: 280, easing: EASE_OUT, useNativeDriver: native })
        : Animated.timing(v, { toValue: 1, duration: DUR.base, easing: EASE_OUT, useNativeDriver: native });
      a.start();
    } else if (mounted) {
      Animated.timing(v, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: native }).start(({ finished }) => finished && setMounted(false));
    }
  }, [open, mounted, v, spring]);
  return [mounted, v] as const;
}
