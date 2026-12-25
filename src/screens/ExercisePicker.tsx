import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { GROUPS } from '../lib/exercises';
import { MUSCLE_NAMES, type Muscle } from '../lib/muscles';
import { uid } from '../lib/stats';
import { useStore } from '../lib/store';
import { Btn, Chip, Icon, Sheet, T } from '../ui/kit';
import { C, F, R, S } from '../ui/theme';
import { Press } from '../ui/Motion';

/** Pick one exercise to add as a counter row. */
export default function ExercisePicker({ open, onClose, onPick, exclude }: { open: boolean; onClose: () => void; onPick: (id: string) => void; exclude: string[] }) {
  const { set, track, allExercises } = useStore();
  const [q, setQ] = useState('');
  const [naming, setNaming] = useState<string | null>(null); // custom name waiting for its muscles
  const [picked, setPicked] = useState<Muscle[]>([]);

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = allExercises.filter((e) => !exclude.includes(e.id) && (!term || e.name.toLowerCase().includes(term)));
    return [...GROUPS, 'Custom'].map((g) => ({ g, items: list.filter((e) => (e.custom ? 'Custom' : e.group) === g) })).filter((x) => x.items.length);
  }, [q, allExercises, exclude]);

  const close = () => {
    setQ('');
    setNaming(null);
    setPicked([]);
    onClose();
  };

  const createCustom = () => {
    const name = naming?.trim();
    if (!name || !picked.length) return;
    const ex = { id: 'c-' + uid(), name, group: 'Custom', kind: 'bw' as const, max: 100, custom: true, muscles: picked };
    set((s) => ({ ...s, customExercises: [...s.customExercises, ex] }));
    track('custom_exercise_created', { muscles: picked.length });
    onPick(ex.id);
    close();
  };

  if (naming != null)
    return (
      <Sheet open={open} onClose={close} full>
        <View style={{ flex: 1, gap: S(4) }}>
          <Press onPress={() => setNaming(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityRole="button">
            <Icon name="chevron-back" size={18} color={C.muted} />
            <T v="label">Back</T>
          </Press>
          <View style={{ gap: S(1) }}>
            <T v="h2">Which muscles does {naming.trim()} work?</T>
            <T v="small">Pick every muscle it hits. Its reps count toward these on your Progress body map.</T>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={st.muscles}>
            {(Object.keys(MUSCLE_NAMES) as Muscle[]).map((m) => {
              const on = picked.includes(m);
              return <Chip key={m} label={MUSCLE_NAMES[m]} on={on} onPress={() => setPicked(on ? picked.filter((x) => x !== m) : [...picked, m])} />;
            })}
          </ScrollView>
          <Btn label={picked.length ? `Create ${naming.trim()}` : 'Pick at least one muscle'} onPress={createCustom} disabled={!picked.length} />
        </View>
      </Sheet>
    );

  return (
    <Sheet open={open} onClose={close} full>
      <View style={{ flex: 1, gap: S(3) }}>
        <T v="h2">Add a counter</T>
        <View style={st.search}>
          <Icon name="search" size={18} color={C.faint} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search exercises and machines" placeholderTextColor={C.faint} style={st.searchInput} />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: S(4), paddingBottom: S(4) }}>
          {groups.map(({ g, items }) => (
            <View key={g} style={{ gap: S(1) }}>
              <T v="label">{g}</T>
              {items.map((e) => (
                <Press
                  key={e.id}
                  style={st.item}
                  onPress={() => {
                    onPick(e.id);
                    close();
                  }}>
                  <T v="body" style={{ flex: 1 }}>{e.name}</T>
                  <Icon name="add-circle" size={24} color={C.volt} />
                </Press>
              ))}
            </View>
          ))}
          <View style={{ alignItems: 'center', gap: S(2), paddingTop: S(2) }}>
            <T v="small">{q.trim() ? `Can't find “${q.trim()}”?` : 'Type a name to create your own.'}</T>
            <Btn small kind="ghost" icon="add" label={q.trim() ? `Create “${q.trim()}”` : 'Create custom exercise'} onPress={() => setNaming(q.trim())} disabled={!q.trim()} />
          </View>
        </ScrollView>
      </View>
    </Sheet>
  );
}

const st = StyleSheet.create({
  muscles: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  search: { flexDirection: 'row', alignItems: 'center', gap: S(2), height: 48, borderRadius: R.md, backgroundColor: C.card, paddingHorizontal: S(3) },
  searchInput: { flex: 1, color: C.text, fontFamily: F.body, fontSize: 16, height: '100%' },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: S(4), borderRadius: R.sm, backgroundColor: C.card },
});
