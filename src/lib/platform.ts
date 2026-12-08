import { Capacitor } from '@capacitor/core';

/**
 * Runtime platform detection shared by the web, native and desktop builds.
 *
 * MUNDIVO ships the same React bundle to the browser, Capacitor (Android/iOS)
 * and Tauri (Windows/Linux/macOS). Installed builds must never show install or
 * download controls for the app the user is already running.
 */
declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
    __TAURI__?: unknown;
  }
}

export const MUNDIVO_WEB_ORIGIN = 'https://mundivo.netlify.app';

export const isCapacitorNative =
  typeof window !== 'undefined' && Capacitor.isNativePlatform();

export const isTauriDesktop =
  typeof window !== 'undefined' &&
  (window.__TAURI_INTERNALS__ !== undefined || window.__TAURI__ !== undefined);

export const isInstalledApp = isCapacitorNative || isTauriDesktop;

export const isWebApp = !isInstalledApp;

export const capacitorPlatform =
  typeof window !== 'undefined' ? Capacitor.getPlatform() : 'web';

/**
 * True only when running inside the actual Android application (Capacitor
 * native WebView on Android). Not true on the mobile web, iOS, or Tauri
 * desktop. This is used to gate the Android-only floating navigation dock.
 */
export const isAndroid =
  typeof window !== 'undefined' &&
  Capacitor.isNativePlatform() &&
  Capacitor.getPlatform() === 'android';

export const installedPlatformLabel = isCapacitorNative
  ? capacitorPlatform === 'ios'
    ? 'iOS'
    : capacitorPlatform === 'android'
      ? 'Android'
      : capacitorPlatform
  : isTauriDesktop
    ? 'Desktop'
    : 'Web';
