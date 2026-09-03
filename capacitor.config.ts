import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.farnivo.app',
  appName: 'farnivo',
  // Only static web assets belong in the Android app. The Express API remains server-side.
  webDir: 'dist/web'
};

export default config;
