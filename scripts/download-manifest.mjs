#!/usr/bin/env node
/**
 * Build the single public download manifest used by the Download Apps page.
 *
 * Availability is based on files that actually exist in public/downloads and
 * on verified release metadata. Missing installers are reported as coming
 * soon, never as a fake or placeholder download link.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDownloads = path.join(root, 'public', 'downloads');
const distDownloads = path.join(root, 'dist', 'web', 'downloads');
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const appVersion = packageJson.version || '0.0.0';

const artifactDefinitions = {
  linux: [
    {
      file: 'MUNDIVO-linux-x86_64.AppImage',
      label: 'AppImage (portable)',
      format: 'AppImage',
      mime: 'application/vnd.appimage',
    },
    {
      file: 'MUNDIVO-linux-amd64.deb',
      label: 'Debian / Ubuntu package',
      format: 'DEB',
      mime: 'application/vnd.debian.binary-package',
    },
  ],
  windows: [
    {
      file: 'MUNDIVO-windows-x64-setup.exe',
      label: 'Windows installer',
      format: 'EXE',
      mime: 'application/vnd.microsoft.portable-executable',
    },
    {
      file: 'MUNDIVO-windows-x64.msi',
      label: 'Windows MSI installer',
      format: 'MSI',
      mime: 'application/x-msi',
    },
  ],
  macos: [
    {
      file: 'MUNDIVO-macos-universal.dmg',
      label: 'macOS disk image',
      format: 'DMG',
      mime: 'application/x-apple-diskimage',
    },
  ],
};

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function describeArtifact(definition) {
  const filePath = path.join(publicDownloads, definition.file);
  if (!fs.existsSync(filePath)) return null;

  const bytes = fs.readFileSync(filePath);
  return {
    label: definition.label,
    format: definition.format,
    fileName: definition.file,
    url: `/downloads/${definition.file}`,
    mime: definition.mime,
    sizeBytes: bytes.byteLength,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}

function platformFromArtifacts(platform, { availableNote, unavailableNote }) {
  const artifacts = artifactsDefinitions[platform]
    .map(describeArtifact)
    .filter(Boolean);
  return {
    status: artifacts.length > 0 ? 'available' : 'coming_soon',
    artifacts,
    note: artifacts.length > 0 ? availableNote : unavailableNote,
  };
}

const artifactsDefinitions = Object.fromEntries(
  Object.entries(artifactDefinitions).map(([platform, definitions]) => [
    platform,
    definitions,
  ]),
);

function buildManifest() {
  const androidMeta = readJson(path.join(publicDownloads, 'android-release.json'));
  const androidApk = path.join(publicDownloads, 'mundivo.apk');
  let android;
  if (androidMeta?.signed === true && fs.existsSync(androidApk)) {
    const bytes = fs.readFileSync(androidApk);
    android = {
      status: 'available',
      version: androidMeta.versionName,
      versionCode: androidMeta.versionCode,
      builtAt: androidMeta.builtAt || null,
      signed: true,
      artifacts: [
        {
          label: 'Android APK',
          format: 'APK',
          fileName: 'mundivo.apk',
          url: '/downloads/mundivo.apk',
          mime: 'application/vnd.android.package-archive',
          sizeBytes: bytes.byteLength,
          sha256: androidMeta.sha256 || createHash('sha256').update(bytes).digest('hex'),
        },
      ],
      note: 'Signed release APK for Android 7.0 and newer.',
    };
  } else {
    android = {
      status: 'coming_soon',
      signed: false,
      artifacts: [],
      note: 'The verified signed APK is not published yet.',
    };
  }

  return {
    schemaVersion: 1,
    app: 'MUNDIVO',
    appVersion,
    generatedAt: new Date().toISOString(),
    platforms: {
      android,
      windows: platformFromArtifacts('windows', {
        availableNote: 'Installer built from the shared MUNDIVO desktop application.',
        unavailableNote: 'The Windows installer has not been published yet.',
      }),
      linux: platformFromArtifacts('linux', {
        availableNote: 'Packages built from the shared MUNDIVO desktop application.',
        unavailableNote: 'A verified Linux package is not published yet.',
      }),
      macos: platformFromArtifacts('macos', {
        availableNote: 'macOS disk image published by the MUNDIVO release workflow. Verify Apple notarisation before distributing.',
        unavailableNote: 'Requires an Apple-signed and notarised build produced on macOS.',
      }),
      ios: {
        status: 'coming_soon',
        artifacts: [],
        note: 'App Store availability is pending Apple signing and App Review.',
      },
    },
  };
}

export function buildDownloadManifest({ silent = false } = {}) {
  fs.mkdirSync(publicDownloads, { recursive: true });
  const manifest = buildManifest();
  const serialized = `${JSON.stringify(manifest, null, 2)}\n`;
  fs.writeFileSync(path.join(publicDownloads, 'apps-manifest.json'), serialized);
  if (fs.existsSync(path.join(root, 'dist', 'web'))) {
    fs.mkdirSync(distDownloads, { recursive: true });
    fs.writeFileSync(path.join(distDownloads, 'apps-manifest.json'), serialized);
  }
  if (!silent) {
    console.log(
      `[downloads] manifest generated · Android ${manifest.platforms.android.status} · Windows ${manifest.platforms.windows.status} · Linux ${manifest.platforms.linux.status} · macOS ${manifest.platforms.macos.status}`,
    );
  }
  return manifest;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildDownloadManifest();
}
