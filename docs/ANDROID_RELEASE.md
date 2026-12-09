# Android release process

## Permanent download URL

The canonical public download is:

```
https://mundivo.netlify.app/downloads/mundivo.apk
```

Never add a version number or deployment-specific hash to the download URL.
Every successful release replaces that one file. The older
`/downloads/mundivo-android.apk` path is kept as a compatibility alias and
redirects to the canonical URL with a 301, so old bookmarks cannot serve a
stale build.

The signed release APK produced by Gradle is:

```
android/app/build/outputs/apk/release/app-release.apk
```

The script copies only that verified file into `public/downloads/mundivo.apk`
and mirrors it to the legacy filename. Version, build date, size, SHA-256 and
package ID of the currently published file live in
`public/downloads/android-release.json`.

## Why the site previously served an old APK

- `public/downloads/mundivo-android.apk` was a **debug-signed** `versionCode 1`
  build from 13 November. It still contained the old web bundle.
- The release build existed only as `app-release-unsigned.apk` and was never copied
  into the Netlify publish directory.
- Nothing bumped `versionCode`/`versionName`, so even a rebuilt APK looked identical
  to Android and to the browser cache.

## Signing material

Release signing material must never be committed:

- `android/keystore/mundivo-release.jks`
- `android/keystore.properties`

Both paths are git-ignored. Do not regenerate the key for a normal release:
existing installations can only receive updates signed by the same key. The
package ID remains `com.farnivo.app`.

For CI, store the signing material in GitHub Actions secrets:

| Secret | Contents |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded `mundivo-release.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore store password |
| `ANDROID_KEY_ALIAS` | Signing key alias |
| `ANDROID_KEY_PASSWORD` | Signing key password |

The workflow recreates `android/keystore/` at build time and deletes it with the
runner. Never paste these values into an issue, log, or tracked file.

## Automated release (GitHub Actions)

Workflow: `.github/workflows/release-android.yml`

Triggers:

- every push to `main` (this includes merged pull requests)
- manual `workflow_dispatch`

The workflow:

1. checks out the repository and installs Node 22, Java 21 and Android SDK 36;
2. restores the signing key from GitHub Actions secrets;
3. runs `npm run android:release`, which builds the web bundle, syncs it into
   Capacitor, builds the signed APK, verifies it with `apksigner`, checks the
   package ID/version with `aapt2`, and only then stage the public APK and metadata;
4. runs `npm run android:verify` to confirm the staged file matches the verified
   manifest;
5. uploads the APK as a build artifact for audit;
6. runs `npx netlify deploy --prod --no-build --site "$NETLIFY_SITE_ID"`;
7. downloads the published URL with a cache-busting query and checks its SHA-256
   against the staged release.

A failed build never reaches the deploy step, so the last working APK stays live.
The workflow also sets `cancel-in-progress: false` so a quicker commit cannot
cancel a release midway.

Additional repository secrets required by the workflow:

| Secret | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase browser client |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase browser client |
| `VITE_SITE_URL` | Canonical origin for auth redirects |
| `NETLIFY_AUTH_TOKEN` | Netlify deploy authentication |
| `NETLIFY_SITE_ID` | Existing Netlify site ID |

## Manual/local release

1. Bump `versionCode` (integer, always increasing) and `versionName` in
   `android/app/build.gradle`.
2. Run:

   ```bash
   npm run android:release
   npm run android:verify
   ```

   The release script:
   - builds the production web bundle (`npm run build`),
   - syncs it into the Capacitor project (`npx cap sync android`),
   - builds a signed release APK (`assembleRelease`),
   - removes the staged APK from `dist/web/downloads` before Capacitor sync so a
     release never embeds the previous APK inside itself,
   - refuses to continue if only `app-release-unsigned.apk` exists,
   - verifies the APK signature with `apksigner` and checks the package ID and
     version with `aapt2`,
   - copies the verified APK to `public/downloads/mundivo.apk` and the legacy alias,
   - republishes the complete `public/downloads/` directory to `dist/web/` for the
     static site,
   - writes `public/downloads/android-release.json` (including `builtAt`) and
     refreshes `public/downloads/apps-manifest.json`.

3. Confirm the printed version, size and SHA-256:

   ```bash
   cat public/downloads/android-release.json
   /home/taffyzw/Android/Sdk/build-tools/36.0.0/apksigner verify --print-certs \
     public/downloads/mundivo.apk
   ```

4. Deploy the current build to the existing Netlify site:

   ```bash
   npx netlify deploy --prod --no-build
   ```

`public/_headers` marks the APK and manifests as `no-store`, `max-age=0`,
`must-revalidate`, so Netlify and browsers do not keep serving a previous release.
The Download Apps page reads `apps-manifest.json` with `cache: 'no-store'` and shows
the APK version, code and build date from `android-release.json`.

## Version history

| versionName | versionCode | Notes |
| --- | --- | --- |
| 1.2.0 | 3 | Download Apps center, desktop/iOS projects, navigation fixes |
| 1.1.0 | 2 | Signed release, UI contrast fixes, minimalist Home page |
| 1.0 | 1 | Legacy debug-signed build (do not distribute) |
