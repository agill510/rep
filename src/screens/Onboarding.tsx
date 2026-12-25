import { useState } from 'react';
import { WEB_APP } from '../lib/env';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BASELINE_EXTRAS } from '../lib/exercises';
import { fmtHeight, fromUnit, lookup, toUnit } from '../lib/stats';
import { useStore } from '../lib/store';
import type { Exercise, Unit } from '../lib/types';
import { requestStepAccess } from '../lib/permissions';
import { requestReminderAccess } from '../lib/reminders';
import { Logo } from '../ui/Logo';
import { PhotoCircle } from '../ui/PhotoPicker';
import { Slider } from '../ui/Slider';
import { Btn, Chip, Icon, T, k } from '../ui/kit';
import { C, F, R, S, notch } from '../ui/theme';
import { Enter, Grow, Press } from '../ui/Motion';

export default function Onboarding() {
  const { state, set, track, allExercises } = useStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  // Steps slide in from the right going forward and from the left going back.
  const [shown, setShown] = useState({ step: 0, dir: 1 });
  if (shown.step !== step) setShown({ step, dir: step > shown.step ? 1 : -1 });
  const [name, setName] = useState(state.profile.name);
  const [photo, setPhoto] = useState<string | null>(state.profile.photo ?? null);
  const [unit, setUnit] = useState<Unit>(state.unit);
  const [age, setAge] = useState(state.profile.age);
  const [weightKg, setWeightKg] = useState(state.profile.weightKg);
  const [heightCm, setHeightCm] = useState(state.profile.heightCm);
  const [base, setBase] = useState<Record<string, number>>(state.baselines);

  const [asking, setAsking] = useState(false);
  const next = () => {
    track('onboarding_step', { step });
    setStep(step + 1);
  };
  const allowSteps = async (ask: boolean) => {
    setAsking(true);
    const r = ask ? await requestStepAccess() : 'skipped';
    setAsking(false);
    track('steps_permission', { result: r });
    // The web app has no reminders slide, so the step slide is its last one.
    if (WEB_APP) return finish(false);
    next();
  };
  const finish = async (ask: boolean) => {
    setAsking(true);
    const on = ask ? await requestReminderAccess() : false;
    setAsking(false);
    track('reminder_permission', { result: ask ? (on ? 'granted' : 'denied') : 'skipped' });
    set((s) => ({ ...s, onboarded: true, unit, profile: { name: name.trim(), photo, age, weightKg, heightCm }, baselines: base, reminder: { on } }));
    track('onboarding_completed', { baselines: Object.keys(base).length, unit, reminder: on });
  };

  const extrasOn = BASELINE_EXTRAS.filter((id) => id in base);
  const extrasOff = BASELINE_EXTRAS.filter((id) => !(id in base));

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[st.root, { paddingTop: insets.top + S(5), paddingBottom: insets.bottom + S(5) }]}>
      <View style={{ flexDirection: 'row', gap: S(1.5), paddingHorizontal: S(6) }}>
        {(WEB_APP ? [0, 1, 2, 3] : [0, 1, 2, 3, 4]).map((i) => (
          <View key={i} style={st.dash}>
            <Grow value={i <= step ? 1 : 0} style={{ borderRadius: 0 }} />
          </View>
        ))}
      </View>

      <Enter key={step} dir={shown.dir} distance={40} style={{ flex: 1 }}>
      {step === 0 ? (
        <ScrollView contentContainerStyle={[st.body, { paddingTop: S(6), gap: S(6) }]} keyboardShouldPersistTaps="handled">
          <View style={[st.logo, { alignSelf: 'flex-start' }]}>
            <Logo size={84} />
          </View>
          <View style={{ gap: S(2) }}>
            <T v="label" color={C.volt} style={{ fontFamily: F.bodyBold }}>Almost there</T>
            <T v="h1" style={{ fontSize: 45, lineHeight: 48, letterSpacing: 0 }}>Let’s get you warmed up.</T>
            <T v="label" style={{ fontSize: 15, lineHeight: 22 }}>Add your name and a photo for your profile.</T>
          </View>
          <View style={{ alignItems: 'center' }}>
            <PhotoCircle photo={photo} onChange={setPhoto} size={128} />
          </View>
          <View style={{ alignSelf: 'stretch', gap: S(2) }}>
            <T v="label">What should we call you?</T>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={C.faint}
              style={st.input}
              autoCapitalize="words"
              returnKeyType="next"
              onSubmitEditing={() => name.trim() && next()}
              accessibilityLabel="Your name"
            />
          </View>
        </ScrollView>
      ) : null}

      {step === 1 ? (
        <ScrollView contentContainerStyle={st.body}>
          <T v="h1">Nice to meet you, {name.trim().split(' ')[0]}.</T>
          <T v="label">This helps Rep set fair goals. It stays on your phone.</T>
          <View style={{ flexDirection: 'row', gap: S(2) }}>
            {(['lb', 'kg'] as Unit[]).map((u) => (
              <Chip key={u} label={u === 'lb' ? 'lb / ft' : 'kg / cm'} on={unit === u} onPress={() => setUnit(u)} />
            ))}
          </View>
          <Field label="Age" value={`${age}`}>
            <Slider label="Age" value={age} min={13} max={80} onChange={setAge} />
          </Field>
          <Field label="Weight" value={`${Math.round(toUnit(weightKg, unit))} ${unit}`}>
            <Slider
              label="Weight"
              value={Math.round(toUnit(weightKg, unit))}
              min={unit === 'lb' ? 80 : 35}
              max={unit === 'lb' ? 400 : 180}
              onChange={(v) => setWeightKg(fromUnit(v, unit))}
            />
          </Field>
          <Field label="Height" value={fmtHeight(heightCm, unit)}>
            <Slider
              label="Height"
              value={unit === 'lb' ? Math.round(heightCm / 2.54) : Math.round(heightCm)}
              min={unit === 'lb' ? 54 : 137}
              max={unit === 'lb' ? 84 : 213}
              onChange={(v) => setHeightCm(unit === 'lb' ? v * 2.54 : v)}
            />
          </Field>
        </ScrollView>
      ) : null}

      {step === 2 ? (
        <ScrollView contentContainerStyle={st.body}>
          <T v="h1">Where are you starting?</T>
          <T v="label">Your best effort in one go. Guess if you’re not sure, you can change it later.</T>
          <BaselineRow ex={lookup(allExercises, 'pushup')} value={base.pushup ?? 0} unit={unit} onChange={(v) => setBase({ ...base, pushup: v })} />
          {extrasOn.map((id) => (
            <BaselineRow
              key={id}
              ex={lookup(allExercises, id)}
              value={base[id]}
              unit={unit}
              onChange={(v) => setBase({ ...base, [id]: v })}
              onRemove={() => {
                const { [id]: _, ...rest } = base;
                setBase(rest);
              }}
            />
          ))}
          {extrasOff.length ? (
            <View style={{ gap: S(2) }}>
              <T v="label">Add more (optional)</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S(2) }}>
                {extrasOff.map((id) => {
                  const ex = lookup(allExercises, id);
                  return (
                    <Press key={id} onPress={() => setBase({ ...base, [id]: ex.kind === 'weight' ? fromUnit(Math.round(ex.max / 4 / 5) * 5, 'lb') : Math.round(ex.max / 5) })} style={st.addChip}>
                      <Icon name="add" size={16} color={C.volt} />
                      <T v="label" color={C.text}>{ex.name}</T>
                    </Press>
                  );
                })}
              </View>
            </View>
          ) : null}
        </ScrollView>
      ) : null}

      {step === 3 ? (
        <View style={[st.body, { flex: 1, justifyContent: 'center' }]}>
          <View style={st.permIcon}>
            <Icon name="footsteps" size={46} color={C.voltInk} />
          </View>
          <T v="h1">Count your steps all day</T>
          <T v="label">Rep shows today’s steps above your counters, even the ones you take while the app is closed. Tap Allow on the next screen.</T>
          <View style={st.permNote}>
            <T v="small">{Platform.OS === 'android' ? 'Android: allow Steps in Health Connect, then Physical activity.' : Platform.OS === 'ios' ? 'iPhone: tap OK on Motion & Fitness.' : 'iPhone asks for Motion & Fitness. Android asks for Steps in Health Connect.'}</T>
          </View>
        </View>
      ) : null}

      {step === 4 ? (
        <View style={[st.body, { flex: 1, justifyContent: 'center' }]}>
          <View style={st.permIcon}>
            <Icon name="notifications" size={44} color={C.voltInk} />
          </View>
          <T v="h1">Get a daily nudge</T>
          <T v="label">One reminder a day, sometime between 3 and 7 PM, with a different message each time. It skips days you’ve already logged reps.</T>
        </View>
      ) : null}
      </Enter>

      <View style={{ flexDirection: 'row', gap: S(2), paddingHorizontal: S(6) }}>
        {step > 0 ? <Btn kind="ghost" label={step >= 3 ? 'Not now' : 'Back'} onPress={() => (step === 3 ? allowSteps(false) : step === 4 ? finish(false) : setStep(step - 1))} /> : null}
        {step <= 2 ? <Btn label="Continue" onPress={next} disabled={step === 0 && !name.trim()} style={{ flex: 1 }} /> : null}
        {step === 3 ? <Btn label="Allow step tracking" onPress={() => allowSteps(true)} disabled={asking} style={{ flex: 1 }} /> : null}
        {step === 4 ? <Btn label="Turn on reminders" onPress={() => finish(true)} disabled={asking} style={{ flex: 1 }} /> : null}
      </View>
    </KeyboardAvoidingView>
  );
}

function Field({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <View style={st.field}>
      <View style={[k.row, { justifyContent: 'space-between' }]}>
        <T v="label">{label}</T>
        <T v="h2">{value}</T>
      </View>
      {children}
    </View>
  );
}

function BaselineRow({ ex, value, unit, onChange, onRemove }: { ex: Exercise; value: number; unit: Unit; onChange: (v: number) => void; onRemove?: () => void }) {
  const isW = ex.kind === 'weight';
  const max = isW ? (unit === 'lb' ? ex.max : Math.round(ex.max / 2.2 / 5) * 5) : ex.max;
  const shown = isW ? Math.round(toUnit(value, unit) / 2.5) * 2.5 : value;
  const suffix = isW ? `${unit} max` : ex.kind === 'time' ? 'sec' : 'reps';
  return (
    <View style={st.field}>
      <View style={[k.row, { gap: S(2) }]}>
        <T v="h3" style={{ flex: 1 }}>{ex.name}</T>
        <T v="h2">{shown}</T>
        <T v="small" style={{ width: 52 }}>{suffix}</T>
        {onRemove ? (
          <Press onPress={onRemove} hitSlop={10} accessibilityLabel={`Remove ${ex.name}`}>
            <Icon name="close" size={18} color={C.faint} />
          </Press>
        ) : null}
      </View>
      <Slider label={`${ex.name} baseline`} value={shown} min={0} max={max} step={isW ? 2.5 : 1} onChange={(v) => onChange(isW ? fromUnit(v, unit) : v)} />
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, gap: S(4) },
  dash: { flex: 1, height: 4, borderRadius: 0, backgroundColor: C.frost },
  logo: {},
  permIcon: { width: 96, height: 96, borderRadius: 0, backgroundColor: C.volt, alignItems: 'center', justifyContent: 'center', marginBottom: S(2), ...notch(C.volt, { px: 4 }) },
  permNote: { backgroundColor: C.card, borderRadius: R.md, padding: S(3) },
  input: { height: 56, borderRadius: R.md, backgroundColor: C.card, color: C.text, paddingHorizontal: S(4), fontFamily: F.bodyMed, fontSize: 18 },
  body: { paddingHorizontal: S(6), paddingVertical: S(4), gap: S(4) },
  field: { backgroundColor: C.card, borderRadius: R.lg, paddingHorizontal: S(4), paddingTop: S(3), paddingBottom: S(2), gap: S(1) },
  addChip: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 38, paddingHorizontal: S(3), borderRadius: R.pill, backgroundColor: C.card },
});
