import { WEB_APP } from '../lib/env';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ALL_BADGES, REP_BADGES, STREAK_BADGES, badgeNav, isEarned, type Badge } from '../lib/badges';
import { byDay, fmtHeight, fmtW, fromUnit, num, streaks, toUnit } from '../lib/stats';
import { DEFAULT_REMINDER, requestReminderAccess } from '../lib/reminders';
import { useStore } from '../lib/store';
import type { Unit } from '../lib/types';
import { BadgeIcon } from '../ui/BadgeIcon';
import { AccountCard } from '../ui/Account';
import { BackupCard } from '../ui/BackupCard';
import { AvatarButton } from '../ui/PhotoPicker';
import { Btn, Card, Chip, Confirm, Icon, Screen, Sheet, Stat, T, k } from '../ui/kit';
import { Slider } from '../ui/Slider';
import { C, S } from '../ui/theme';
import { Chevron, Press, Reveal } from '../ui/Motion';
import { Legal } from '../ui/Legal';

type Field = 'age' | 'weight' | 'height';

export default function Profile() {
  const { state, set, reset, restore, cloud } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [edit, setEdit] = useState<Field | null>(null);
  const [remOpen, setRemOpen] = useState(false);
  const rem = state.reminder ?? DEFAULT_REMINDER;
  const [open, setOpen] = useState(() => {
    const o = badgeNav.open;
    badgeNav.open = false;
    return o;
  });
  const p = state.profile;
  const days = byDay(state.entries);
  const total = state.entries.reduce((t, e) => t + e.n, 0);
  const s = streaks(days);
  const earnedCount = ALL_BADGES.filter((b) => isEarned(b, s.longest, total)).length;

  const rows: { field: Field; label: string; value: string }[] = [
    { field: 'age', label: 'Age', value: `${p.age} yrs` },
    { field: 'weight', label: 'Weight', value: fmtW(p.weightKg, state.unit) },
    { field: 'height', label: 'Height', value: fmtHeight(p.heightCm, state.unit) },
  ];

  return (
    <Screen title={p.name || 'You'} right={<AvatarButton photo={p.photo} name={p.name} onChange={(photo) => set((x) => ({ ...x, profile: { ...x.profile, photo } }))} />}>
      <T v="label" style={{ marginTop: -S(2) }}>
        {p.age} yrs · {fmtW(p.weightKg, state.unit)} · {fmtHeight(p.heightCm, state.unit)}
      </T>

      <Card style={{ gap: S(4) }}>
        <Press onPress={() => setOpen(!open)} style={k.row} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`Badges, ${earnedCount} of ${ALL_BADGES.length} earned`}>
          <T v="h3" style={{ flex: 1 }}>Badges</T>
          <T v="small" style={{ marginRight: S(2) }}>{earnedCount} of {ALL_BADGES.length}</T>
          <Chevron open={open} />
        </Press>
        {open ? (
          <Reveal key="all" style={{ gap: S(4) }}>
            <BadgeGrid title="Streaks" badges={STREAK_BADGES} earned={(b) => isEarned(b, s.longest, total)} />
            <BadgeGrid title="Reps" badges={REP_BADGES} earned={(b) => isEarned(b, s.longest, total)} />
          </Reveal>
        ) : (
          <Reveal key="strip">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S(2) }} style={{ marginTop: -S(1) }}>
            {[...ALL_BADGES.filter((b) => isEarned(b, s.longest, total)).reverse(), ...ALL_BADGES.filter((b) => !isEarned(b, s.longest, total))].map((b) => (
              <Press key={b.id} onPress={() => setOpen(true)} accessibilityLabel="Show all badges">
                <BadgeIcon badge={b} earned={isEarned(b, s.longest, total)} size={48} />
              </Press>
            ))}
          </ScrollView>
          </Reveal>
        )}
      </Card>

      <Card style={{ flexDirection: 'row' }}>
        <Stat value={num(total)} label="Total reps" />
        <Stat value={String(s.total)} label="Days trained" />
        <Stat value={String(s.longest)} label="Longest streak" />
      </Card>

      <T v="h2" style={{ marginTop: S(2) }}>Your details</T>
      <Card style={{ paddingVertical: S(1) }}>
        <View style={[k.row, st.row]}>
          <T v="body" style={{ flex: 1 }}>Units</T>
          <View style={{ flexDirection: 'row', gap: S(2) }}>
            {(['lb', 'kg'] as Unit[]).map((u) => (
              <Chip key={u} label={u === 'lb' ? 'lb / ft' : 'kg / cm'} on={state.unit === u} onPress={() => set((st0) => ({ ...st0, unit: u }))} />
            ))}
          </View>
        </View>
        {rows.map((r) => (
          <Press key={r.field} onPress={() => setEdit(r.field)} style={[k.row, st.row, st.line]} accessibilityRole="button" accessibilityLabel={`Edit ${r.label.toLowerCase()}, ${r.value}`}>
            <T v="body" style={{ flex: 1 }}>{r.label}</T>
            <T v="h3">{r.value}</T>
            <Icon name="chevron-forward" size={18} color={C.faint} />
          </Press>
        ))}
        {WEB_APP ? null : (
        <Press onPress={() => setRemOpen(true)} style={[k.row, st.row, st.line]} accessibilityRole="button" accessibilityLabel={`Edit daily reminder, ${rem.on ? 'on' : 'off'}`}>
          <T v="body" style={{ flex: 1 }}>Daily reminder</T>
          <T v="h3" color={rem.on ? C.text : C.faint}>{rem.on ? 'On' : 'Off'}</T>
          <Icon name="chevron-forward" size={18} color={C.faint} />
        </Press>
        )}
      </Card>

      <AccountCard cloud={cloud} appName="Rep" />
      <Legal />

      <BackupCard
        app="Rep"
        data={state}
        lastBackup={state.lastBackup}
        onSaved={(iso) => set((s) => ({ ...s, lastBackup: iso }))}
        onRestore={(data) => restore({ ...data, onboarded: true, lastBackup: data.lastBackup ?? state.lastBackup })}
      />

      <Btn kind="danger" label="Reset and start over" onPress={() => setConfirm(true)} />
      <T v="small" style={{ textAlign: 'center' }}>Rep 1.4 · {WEB_APP ? 'web app' : 'preview build'}</T>
      <EditSheet field={edit} onClose={() => setEdit(null)} />
      <ReminderSheet open={remOpen} onClose={() => setRemOpen(false)} />
      <Confirm open={confirm} title="Start over?" body="Deletes your reps, profile and settings on this device and returns to the welcome screen." yes="Reset" danger onClose={() => setConfirm(false)} onYes={reset} />
    </Screen>
  );
}

function BadgeGrid({ title, badges, earned }: { title: string; badges: Badge[]; earned: (b: Badge) => boolean }) {
  return (
    <View style={{ gap: S(2) }}>
      <T v="label">{title}</T>
      <View style={st.grid}>
        {badges.map((b) => {
          const on = earned(b);
          return (
            <View key={b.id} style={st.cell}>
              <BadgeIcon badge={b} earned={on} size={64} />
              <T v="small" style={{ fontSize: 11, color: on ? C.text : C.faint, textAlign: 'center' }} numberOfLines={1}>
                {b.kind === 'streak' ? b.label : `${b.label} reps`}
              </T>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** One slider sheet for age, weight or height. Saves on Done. */
function EditSheet({ field, onClose }: { field: Field | null; onClose: () => void }) {
  const { state, set } = useStore();
  const unit = state.unit;
  const p = state.profile;
  const [draft, setDraft] = useState<number | null>(null);
  const [lastField, setLastField] = useState<Field | null>(null);
  if (field !== lastField) {
    setLastField(field);
    setDraft(null);
  }

  let cfg: { label: string; value: number; min: number; max: number; show: (v: number) => string; save: (v: number) => Partial<typeof p> } | null = null;
  if (field === 'age') cfg = { label: 'Age', value: p.age, min: 13, max: 80, show: (v) => `${v} yrs`, save: (v) => ({ age: v }) };
  if (field === 'weight')
    cfg = {
      label: 'Weight', value: Math.round(toUnit(p.weightKg, unit)), min: unit === 'lb' ? 80 : 35, max: unit === 'lb' ? 400 : 180,
      show: (v) => `${v} ${unit}`, save: (v) => ({ weightKg: fromUnit(v, unit) }),
    };
  if (field === 'height')
    cfg = {
      label: 'Height', value: unit === 'lb' ? Math.round(p.heightCm / 2.54) : Math.round(p.heightCm), min: unit === 'lb' ? 54 : 137, max: unit === 'lb' ? 84 : 213,
      show: (v) => fmtHeight(unit === 'lb' ? v * 2.54 : v, unit), save: (v) => ({ heightCm: unit === 'lb' ? v * 2.54 : v }),
    };

  const v = draft ?? cfg?.value ?? 0;
  return (
    <Sheet open={!!field} onClose={onClose}>
      {cfg ? (
        <View style={{ gap: S(5) }}>
          <View style={k.row}>
            <T v="h2" style={{ flex: 1 }}>{cfg.label}</T>
            <T v="num" color={C.volt}>{cfg.show(v)}</T>
          </View>
          <Slider label={cfg.label} value={v} min={cfg.min} max={cfg.max} onChange={setDraft} />
          <Btn
            label="Save"
            onPress={() => {
              const patch = cfg!.save(v);
              set((st0) => ({ ...st0, profile: { ...st0.profile, ...patch } }));
              onClose();
            }}
          />
        </View>
      ) : null}
    </Sheet>
  );
}

/** Turn the daily reminder on or off. It arrives between 3 and 7 PM on its own. Turning it on asks for notification access. */
function ReminderSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, set, track } = useStore();
  const cur = state.reminder ?? DEFAULT_REMINDER;
  const [on, setOn] = useState(cur.on);
  const [denied, setDenied] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOn(cur.on);
      setDenied(false);
    }
  }
  const save = async () => {
    const ok = on ? await requestReminderAccess() : true;
    if (!ok) return setDenied(true);
    set((s) => ({ ...s, reminder: { on } }));
    track('reminder_changed', { on });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ gap: S(5) }}>
        <View style={k.row}>
          <T v="h2" style={{ flex: 1 }}>Daily reminder</T>
          <T v="num" color={on ? C.volt : C.faint}>{on ? 'On' : 'Off'}</T>
        </View>
        <View style={{ flexDirection: 'row', gap: S(2) }}>
          <Chip label="On" on={on} onPress={() => setOn(true)} />
          <Chip label="Off" on={!on} onPress={() => setOn(false)} />
        </View>
        <T v="small">One nudge a day, sometime between 3 and 7 PM your time, with a different message each day. Days you’ve already logged reps are skipped.</T>
        {denied ? <T v="small" color={C.pr}>Notifications are off for Rep. Turn them on in your phone’s Settings, then try again.</T> : null}
        <Btn label="Save" onPress={save} />
      </View>
    </Sheet>
  );
}

const st = StyleSheet.create({
  row: { paddingVertical: S(3), gap: S(2) },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: S(3) },
  cell: { width: '25%', alignItems: 'center', gap: S(1.5) },
});
