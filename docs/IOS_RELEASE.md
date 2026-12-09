# iOS release preparation

The Capacitor iOS project exists at `ios/App` and is configured for the shared
MUNDIVO web bundle. It has **not** been built or signed: building an IPA requires
macOS, Xcode and an Apple Developer account.

## Project configuration

| Setting | Value |
| --- | --- |
| Display name | MUNDIVO |
| Bundle identifier | `com.farnivo.app` |
| Marketing version | `1.2.0` |
| Build number | `3` |
| Minimum iOS | 15.0 |
| Web directory | `dist/web` |
| Safe areas | Edge-to-edge webview, CSS `env(safe-area-inset-*)` |
| Icons / splash | Generated from the approved MUNDIVO icon |

The iOS project uses Swift Package Manager through `ios/App/CapApp-SPM`. No CocoaPods
step is required for the current plugin set.

## Permissions

MUNDIVO only requests a photo-library description because product and project
updates can attach photos chosen by the user. The app does not capture camera input,
read the document folder outside the system picker, or request push-notification
permission. Do not add camera, microphone, location or notification descriptions
until a feature actually uses them.

## Sync the web bundle

On any platform with Node installed:

```bash
npm run ios:sync
```

This builds `dist/web` and runs `npx cap sync ios`. Generated web assets are copied
into `ios/App/App/public`.

## Build and sign on macOS

1. Install Xcode and open the workspace/project:

   ```bash
   npx cap open ios
   ```

2. Select the `App` target, then **Signing & Capabilities**:
   - Team: the MUNDIVO Apple Developer team
   - Bundle Identifier: `com.farnivo.app`
   - Automatically manage signing: enabled
3. Confirm version `1.2.0` and build `3`.
4. Set the deployment target to iOS 15.0 or newer.
5. Archive for **Any iOS Device (arm64)**:

   ```bash
   xcodebuild -project ios/App/App.xcodeproj \
     -scheme App \
     -configuration Release \
     -destination 'generic/platform=iOS' \
     -archivePath build/MUNDIVO.xcarchive \
     archive
   ```

6. Export a signed IPA using an App Store Connect export options plist, then upload
   it with Xcode Organizer or Transporter.
7. Complete App Store Connect metadata, privacy answers, screenshots and App Review.

## App Store availability

The Download Apps page keeps iPhone/iPad marked **Coming soon** until an App Store
URL exists. Do not publish an unsigned IPA or a TestFlight link as a production
download. After App Review, add the App Store URL to the iOS platform entry in
`scripts/download-manifest.mjs` (or extend the manifest generator with
`public/downloads/ios-release.json`) and rerun `node scripts/download-manifest.mjs`.

## What remains

- Apple Developer team assignment and signing certificate
- Provisioning profile and archive/IPA export
- App Store Connect app record, review and release
- Optional push notifications and camera permissions only if those features are
  added later
