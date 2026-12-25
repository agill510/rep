import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { fromUnit, lookup, toUnit } from '../lib/stats';
import { useStore } from '../lib/store';
import { currentWeightKg, heaviestKg, startWeightKg, weightStep } from '../lib/strength';
import { Btn, Icon, Sheet, T, k } from '../ui/kit';
import { Slider } from '../ui/Slider';
import { C, R, S } from '../ui/theme';
import { Press } from '../ui/Motion';

/** Change the weight used for a weighted counter. Every rep logged after this saves the new weight. */
export default function WeightSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { state, set, track, allExercises } = useStore();
  const unit = state.unit;
  const ex = id ? lookup(allExercises, id) : null;
  const [draft, setDraft] = useState<number | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  if (id !== lastId) {
    setLastId(id);
    setDraft(null);
  }
  if (!ex) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;

  const step = weightStep(unit);
  const round = (v: number) => Math.round(v / step) * step;
  const shown = draft ?? round(toUnit(currentWeightKg(state, ex), unit));
  const start = round(toUnit(startWeightKg(state, ex), unit));
  const best = round(toUnit(Math.max(heaviestKg(state.entries, ex.id), startWeightKg(state, ex)), unit));
  const max = unit === 'lb' ? ex.max : round(toUnit(fromUnit(ex.max, 'lb'), 'kg'));
  const bump = (d: number) => setDraft(Math.max(0, Math.min(max, shown + d)));

  return (
    <Sheet open={!!id} onClose={onClose}>
      <View style={{ gap: S(5) }}>
        <View style={{ gap: S(1) }}>
          <T v="h2">{ex.name} weight</T>
          <T v="small">Started at {start} {unit} · best {best} {unit}</T>
        </View>
        <View style={[k.row, { gap: S(4), justifyContent: 'center' }]}>
          <Press onPress={() => bump(-step)} style={st.step} accessibilityLabel={`Down ${step} ${unit}`}>
            <Icon name="remove" size={26} />
          </Press>
          <View style={{ alignItems: 'center', minWidth: 130 }}>
            <T v="num" style={{ fontSize: 60, lineHeight: 62 }} color={shown > best ? C.pr : C.text}>{shown}</T>
            <T v="label">{unit}{shown > best ? ' · new best' : ''}</T>
          </View>
          <Press onPress={() => bump(step)} style={[st.step, { backgroundColor: C.volt }]} accessibilityLabel={`Up ${step} ${unit}`}>
            <Icon name="add" size={26} color={C.voltInk} />
          </Press>
        </View>
        <Slider label={`${ex.name} weight`} value={shown} min={0} max={max} step={step} onChange={setDraft} />
        <Btn
          label="Save"
          onPress={() => {
            set((s) => ({ ...s, weights: { ...(s.weights ?? {}), [ex.id]: fromUnit(shown, unit) } }));
            track('weight_changed', { ex: ex.id, weight: shown, unit });
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}

const st = StyleSheet.create({
  step: { width: 56, height: 56, borderRadius: R.pill, backgroundColor: C.frost, alignItems: 'center', justifyContent: 'center' },
});
