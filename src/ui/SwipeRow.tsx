import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { Icon } from './kit';
import { C, F, R } from './theme';

const native = Platform.OS !== 'web';
const REVEAL = 92; // width of the red Delete button

/**
 * Swipe left a little to reveal Delete; swipe far (past half the width) to delete at once.
 * Horizontal drags only, so vertical scrolling and button taps still work.
 */
export function SwipeRow({ children, onDelete, label }: { children: ReactNode; onDelete: () => void; label: string }) {
  const x = useState(() => new Animated.Value(0))[0];
  const width = useRef(320);
  const open = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const del = useRef(onDelete);
  useEffect(() => {
    del.current = onDelete;
  });

  const snap = (to: number) => {
    open.current = to !== 0;
    setRevealed(to !== 0);
    Animated.spring(x, { toValue: to, useNativeDriver: native, friction: 8, tension: 80 }).start();
  };
  const remove = () => {
    Animated.timing(x, { toValue: -width.current - 20, duration: 180, useNativeDriver: native }).start(() => del.current());
  };

  // The handlers read refs only inside gesture callbacks, never during render.
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        const base = open.current ? -REVEAL : 0;
        x.setValue(Math.min(0, base + g.dx));
      },
      onPanResponderRelease: (_, g) => {
        const pos = (open.current ? -REVEAL : 0) + g.dx;
        if (pos < -width.current * 0.5 || g.vx < -1.6) remove();
        else if (pos < -REVEAL / 2) snap(-REVEAL);
        else snap(0);
      },
      onPanResponderTerminate: () => snap(open.current ? -REVEAL : 0),
    })
  );

  const onLayout = (e: LayoutChangeEvent) => (width.current = e.nativeEvent.layout.width);
  const bgOpacity = x.interpolate({ inputRange: [-REVEAL, -8, 0], outputRange: [1, 1, 0], extrapolate: 'clamp' });

  return (
    <View onLayout={onLayout}>
      <Animated.View style={[st.under, { opacity: bgOpacity }]}>
        <Pressable onPress={remove} style={st.del} accessibilityRole="button" accessibilityLabel={`Delete ${label}`} disabled={!revealed}>
          <Icon name="trash" size={20} color="#fff" />
          <Text style={st.delText}>Delete</Text>
        </Pressable>
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
        {children}
        {revealed ? <Pressable style={StyleSheet.absoluteFill} onPress={() => snap(0)} accessibilityLabel="Close delete" /> : null}
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  under: { ...StyleSheet.absoluteFill, borderRadius: R.lg, backgroundColor: C.danger, alignItems: 'flex-end', justifyContent: 'center' },
  del: { width: REVEAL, height: '100%', alignItems: 'center', justifyContent: 'center', gap: 2 },
  delText: { fontFamily: F.bodyBold, fontSize: 13, color: '#fff' },
});
