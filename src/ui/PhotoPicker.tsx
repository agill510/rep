import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { pickPhoto, type PhotoSource } from '../lib/photo';
import { Btn, Icon, Sheet, T } from './kit';
import { Press as Pressable } from './Motion';
import { C, F, R, S } from './theme';

/** Round profile photo, or the first initial when there's none. */
export function Avatar({ photo, name, size = 64 }: { photo?: string | null; name?: string; size?: number }) {
  if (photo) return <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: 0 }} contentFit="cover" accessibilityLabel="Profile photo" />;
  return (
    <View style={{ width: size, height: size, borderRadius: 0, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}>
      {name?.trim() ? <T style={{ fontFamily: F.display, fontSize: size * 0.42, lineHeight: size * 0.5, color: C.volt }}>{name.trim()[0].toUpperCase()}</T> : <Icon name="person" size={size * 0.45} color={C.faint} />}
    </View>
  );
}

/** On the web a single file input (the phone offers Photos / camera / Files); natively a three-option sheet. */
function usePicker(photo: string | null | undefined, onChange: (p: string | null) => void) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (src: PhotoSource) => {
    setOpen(false);
    setBusy(true);
    try {
      const p = await pickPhoto(src);
      if (p) onChange(p);
    } catch {
      // Picker closed or the image couldn't be read: keep what was there.
    } finally {
      setBusy(false);
    }
  };
  const onPress = () => (Platform.OS === 'web' ? run('library') : setOpen(true));
  const sheet = (
    <Sheet open={open} onClose={() => setOpen(false)}>
      <View style={{ gap: S(2), paddingBottom: S(2) }}>
        <T v="h2" style={{ marginBottom: S(2) }}>Profile photo</T>
        <Btn label="Choose from Photos" icon="images-outline" kind="ghost" onPress={() => run('library')} />
        <Btn label="Take a photo" icon="camera-outline" kind="ghost" onPress={() => run('camera')} />
        <Btn label="Choose from Files" icon="folder-outline" kind="ghost" onPress={() => run('files')} />
        {photo ? <Btn label="Remove photo" icon="trash-outline" kind="danger" onPress={() => { setOpen(false); onChange(null); }} /> : null}
      </View>
    </Sheet>
  );
  return { busy, onPress, sheet };
}

/** Big empty circle for sign-up: tap to add a profile picture. */
export function PhotoCircle({ photo, onChange, size }: { photo: string | null | undefined; onChange: (p: string | null) => void; size: number }) {
  const { busy, onPress, sheet } = usePicker(photo, onChange);
  return (
    <View style={{ width: size, height: size }}>
      <Pressable onPress={onPress} style={[st.ring, { width: size, height: size, borderRadius: 0 }]} accessibilityRole="button" accessibilityLabel={photo ? 'Change profile photo' : 'Add a profile photo'}>
        {busy ? (
          <ActivityIndicator color={C.volt} />
        ) : photo ? (
          <Image source={{ uri: photo }} style={{ width: size - 8, height: size - 8, borderRadius: 0 }} contentFit="cover" />
        ) : (
          <>
            <Icon name="images-outline" size={Math.round(size * 0.24)} color={C.volt} />
            <T v="label" style={{ marginTop: S(2), color: C.text }}>Add a pfp</T>
          </>
        )}
      </Pressable>
      {photo && !busy ? (
        <Pressable onPress={() => onChange(null)} style={[st.remove, { right: size * 0.06, top: size * 0.06 }]} hitSlop={8} accessibilityLabel="Remove photo">
          <Icon name="close" size={16} />
        </Pressable>
      ) : null}
      {sheet}
    </View>
  );
}

/** Tappable avatar for the You tab header: change or add the photo later. */
export function AvatarButton({ photo, name, onChange, size = 56 }: { photo?: string | null; name?: string; onChange: (p: string | null) => void; size?: number }) {
  const { busy, onPress, sheet } = usePicker(photo, onChange);
  return (
    <>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={photo ? 'Change profile photo' : 'Add a profile photo'}>
        {busy ? (
          <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={C.volt} />
          </View>
        ) : (
          <Avatar photo={photo} name={name} size={size} />
        )}
      </Pressable>
      {sheet}
    </>
  );
}

const st = StyleSheet.create({
  ring: { backgroundColor: C.frost, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  remove: { position: 'absolute', width: 30, height: 30, borderRadius: R.pill, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
});
