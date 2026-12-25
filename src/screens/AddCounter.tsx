import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { GROUPS } from '../lib/exercises';
import { lookup } from '../lib/stats';
import { useStore } from '../lib/store';
import { Btn, Icon, T } from '../ui/kit';
import { C, F, R, S } from '../ui/theme';
import { Chevron, Press, Reveal, menuIn } from '../ui/Motion';

/**
 * Inline "add exercise" control: a dropdown that already shows the next suggested
 * exercise, plus an Add button. The list opens in place as a short scrolling panel.
 */
export default function AddCounter({ onCustom }: { onCustom: () => void }) {
  const { state, set, track, allExercises } = useStore();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  const options = useMemo(() => allExercises.filter((e) => !state.rows.includes(e.id)), [allExercises, state.rows]);
  const groups = useMemo(
    () => [...GROUPS, 'Custom'].map((g) => ({ g, items: options.filter((e) => (e.custom ? 'Custom' : e.group) === g) })).filter((x) => x.items.length),
    [options]
  );
  const selected = picked && options.some((o) => o.id === picked) ? picked : options[0]?.id;
  if (!selected) return null;

  const add = () => {
    set((s) => ({ ...s, rows: [...s.rows, selected] }));
    track('counter_added', { ex: selected });
    setPicked(null);
    setOpen(false);
  };

  return (
    <View style={{ gap: S(2) }}>
      <View style={{ flexDirection: 'row', gap: S(2) }}>
        <Press onPress={() => setOpen(!open)} style={[st.field, open && { borderColor: C.volt }]} accessibilityRole="combobox" accessibilityState={{ expanded: open }} accessibilityLabel={`Exercise to add: ${lookup(allExercises, selected).name}`}>
          <Text style={st.fieldText} numberOfLines={1}>{lookup(allExercises, selected).name}</Text>
          <Chevron open={open} size={18} />
        </Press>
        <Btn icon="add" label="Add" onPress={add} />
      </View>

      {open ? (
        <Reveal entering={menuIn} style={st.panel}>
          <ScrollView nestedScrollEnabled style={{ maxHeight: 248 }} contentContainerStyle={{ paddingVertical: S(1) }}>
            {groups.map(({ g, items }) => (
              <View key={g}>
                <T v="small" style={st.groupLabel}>{g}</T>
                {items.map((e) => {
                  const on = e.id === selected;
                  return (
                    <Press
                      key={e.id}
                      onPress={() => {
                        setPicked(e.id);
                        setOpen(false);
                      }}
                      style={({ pressed }) => [st.opt, (on || pressed) && { backgroundColor: C.frost }]}>
                      <Text style={[st.optText, on && { color: C.volt }]}>{e.name}</Text>
                      {on ? <Icon name="checkmark" size={16} color={C.volt} /> : null}
                    </Press>
                  );
                })}
              </View>
            ))}
            <Press
              onPress={() => {
                setOpen(false);
                onCustom();
              }}
              style={st.opt}>
              <Text style={[st.optText, { color: C.muted }]}>Create your own…</Text>
              <Icon name="create-outline" size={14} color={C.muted} />
            </Press>
          </ScrollView>
        </Reveal>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  field: { flex: 1, height: 52, borderRadius: R.md, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(4), gap: S(2) },
  fieldText: { flex: 1, fontFamily: F.bodyMed, fontSize: 16, color: C.text },
  panel: { borderRadius: R.md, backgroundColor: C.card, overflow: 'hidden' },
  groupLabel: { paddingHorizontal: S(4), paddingTop: S(2), paddingBottom: S(1) },
  opt: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: S(4) },
  optText: { flex: 1, fontFamily: F.body, fontSize: 15, color: C.text },
});
