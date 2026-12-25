import { Linking, StyleSheet, Text, View } from 'react-native';

import { requestStepAccess } from '../lib/permissions';
import { num } from '../lib/stats';
import { useStore } from '../lib/store';
import { stepDistance, useSteps } from '../lib/useSteps';
import { Icon } from '../ui/kit';
import { C, F, S, notch } from '../ui/theme';
import { Grow, Press } from '../ui/Motion';

/** Thin step strip that sits above the first counter on Train. */
export default function StepBar() {
  const { steps, status, goal, retry } = useSteps();
  const { state } = useStore();
  if (status === 'unavailable') return null;

  if (status === 'denied')
    return (
      <Press style={st.bar} onPress={async () => ((await requestStepAccess()) === 'granted' ? retry() : Linking.openSettings())} accessibilityRole="button">
        <Icon name="footsteps" size={18} color={C.faint} />
        <Text style={[st.label, { flex: 1 }]}>Allow step access to count your steps all day</Text>
        <Icon name="chevron-forward" size={16} color={C.faint} />
      </Press>
    );

  const pct = Math.min(1, steps / goal);
  const d = stepDistance(steps, state.profile.heightCm, state.unit);
  const dist = `${d.value < 10 ? d.value.toFixed(1) : Math.round(d.value)} ${d.label}`;
  return (
    <View style={st.bar} accessibilityLabel={`${steps} of ${goal} steps today, ${dist}`}>
      <Icon name="footsteps" size={18} color={C.volt} />
      <Text style={st.steps}>{status === 'loading' ? '–' : num(steps)}</Text>
      <Text style={st.label}>steps{status === 'sample' ? ' (sample)' : ''}</Text>
      <Text style={st.label}>•</Text>
      <Text style={st.dist}>{dist}</Text>
      <View style={st.track}>
        <Grow value={pct} style={st.fill} />
        <View style={st.segs} pointerEvents="none">
          {Array.from({ length: 9 }, (_, i) => <View key={i} style={st.seg} />)}
        </View>
      </View>
      <Text style={st.goal}>{pct >= 1 ? 'Goal hit' : `${num(goal / 1000)}k`}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: S(2), height: 48, paddingHorizontal: S(4), backgroundColor: C.card, ...notch(C.card, { bevel: 3 }) },
  steps: { fontFamily: F.display, fontSize: 24, color: C.text, fontVariant: ['tabular-nums'] },
  label: { fontFamily: F.body, fontSize: 13, color: C.muted },
  track: { flex: 1, height: 10, backgroundColor: C.surface2, overflow: 'hidden', marginLeft: S(1) },
  fill: { height: '100%', backgroundColor: C.volt },
  segs: { ...StyleSheet.absoluteFill, flexDirection: 'row', justifyContent: 'space-evenly' },
  seg: { width: 2, height: '100%', backgroundColor: C.card },
  dist: { fontFamily: F.display, fontSize: 20, color: C.text, fontVariant: ['tabular-nums'] },
  goal: { fontFamily: F.pixel, fontSize: 10, color: C.faint, minWidth: 28, textAlign: 'right' },
});
