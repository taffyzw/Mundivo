/**
 * Canonical Android download location.
 *
 * Every release replaces this one file via `npm run android:release`, so the
 * public link never changes and can never point at a stale deployment name.
 * The legacy `mundivo-android.apk` path redirects here. The matching version,
 * build date, size and checksum live in
 * `public/downloads/android-release.json`.
 */
export const ANDROID_APK_PATH = '/downloads/mundivo.apk';
export const ANDROID_APK_FILENAME = 'Mundivo-Android.apk';
export const ANDROID_APK_MIME = 'application/vnd.android.package-archive';
