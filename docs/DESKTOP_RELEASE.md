# Desktop release process

MUNDIVO uses **Tauri 2** for the desktop application. Tauri wraps the same React
bundle and Supabase client used by the web and Android applications, so there is no
second UI implementation to maintain.

## Application identity

| Setting | Value |
| --- | --- |
| Product name | MUNDIVO |
| Bundle identifier | `com.farnivo.app` |
| Version | `1.2.0` (`src-tauri/tauri.conf.json` and `package.json`) |
| Window | 1280 × 860, resizable, minimum 980 × 680, centred |
| External links | Scoped `tauri-plugin-opener` allow-list for HTTP, HTTPS and mailto |
| Permissions | Tauri core defaults plus the scoped opener; no shell or filesystem access |

The Tauri icon set is generated from the approved 1024 px MUNDIVO icon:

```bash
npx tauri icon assets/icon-only.png -o src-tauri/icons
```

## Build Linux

Linux is the only desktop target built and verified on this machine.

```bash
npm run desktop:release
```

The script runs `tauri build`, copies the AppImage (and a DEB when `dpkg-deb` is
available) to canonical names in `public/downloads`, computes SHA-256 checksums and
regenerates `public/downloads/apps-manifest.json`. The Download Apps page only shows
an artifact after it exists in that directory.

Expected outputs:

```text
public/downloads/MUNDIVO-linux-x86_64.AppImage
public/downloads/MUNDIVO-linux-amd64.deb   # optional on hosts with dpkg-deb
```

## Build Windows

Windows packaging must run on a Windows runner because Tauri uses the MSVC target,
WebView2 bootstrapper and NSIS. The project is already configured:

- `bundle.windows.webviewInstallMode = downloadBootstrapper`
- `bundle.windows.nsis.installMode = currentUser`
- `npm run desktop:release` selects the NSIS bundle on Windows and publishes
  `public/downloads/MUNDIVO-windows-x64-setup.exe`.

Use the `Release desktop apps` GitHub workflow or run on Windows:

```powershell
npm ci
$env:VITE_SUPABASE_URL="https://your-project.supabase.co"
$env:VITE_SUPABASE_PUBLISHABLE_KEY="..."
npm run desktop:release
```

The Windows installer is not code-signed yet. Do not describe it as signed; Windows
SmartScreen may warn until an Authenticode certificate is configured.

## Build macOS

macOS packaging must run on macOS with Xcode command-line tools. `npm run
desktop:release` selects the DMG bundle. A build produced without an Apple Developer
ID is not a trusted public download. Before publishing:

1. Configure `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`,
   `APPLE_ID`, `APPLE_PASSWORD` and `APPLE_TEAM_ID` in CI.
2. Build and notarise the DMG.
3. Copy it to `public/downloads/MUNDIVO-macos-universal.dmg`.
4. Rerun `node scripts/download-manifest.mjs`.

Until those steps complete, the Download Apps page keeps macOS marked **Coming soon**.

## Manifest and hosting

`public/downloads/apps-manifest.json` is generated automatically by the `prebuild`
step and by both native release scripts. It records the version, size and SHA-256 of
each real artifact. Netlify serves `dist/web`, and `public/_headers` sets long-lived
safe caching with revalidation for the download files.

## GitHub Actions

`.github/workflows/release-desktop.yml` builds Linux, Windows and macOS in parallel
and uploads their installers and checksums. Add these repository secrets before
running it:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
VITE_SITE_URL
```

For a public macOS download, add the Apple signing and notarisation secrets listed
above. The workflow does not mark a platform available on its own; the generated
manifest and the published file must both be present.
