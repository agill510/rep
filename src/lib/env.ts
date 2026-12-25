import { Platform } from 'react-native';

/** The installable web app (home-screen build). Browsers can't read steps or schedule local reminders, so those parts are hidden. */
export const WEB_APP = Platform.OS === 'web' && process.env.EXPO_PUBLIC_DEMO === '0';
