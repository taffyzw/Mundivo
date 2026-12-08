import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.farnivo.app',
  appName: 'MUNDIVO',
  // Only static web assets belong in the native apps. The Express API remains server-side.
  webDir: 'dist/web',
  ios: {
    // The shared React layout already respects env(safe-area-inset-*), so the
    // webview stays edge-to-edge instead of applying a second inset.
    contentInset: 'never',
    preferredContentMode: 'mobile',
    backgroundColor: '#F7F4EB',
  },
  plugins: {
    SystemBars: {
      style: 'DEFAULT',
      insetsHandling: 'css',
    },
  },
};

export default config;
