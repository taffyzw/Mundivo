#!/usr/bin/env node
/**
 * Build, verify and publish the Mundivo Android APK.
 *
 * The web download link always points at the permanent /downloads/mundivo.apk.
 * This script rebuilds the web bundle, syncs it into the Capacitor Android
 * project, builds a signed release APK, verifies the signature and only then
 * replaces the published APK and its metadata manifest.
 *
 * Usage: npm run android:release
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { buildDownloadManifest } from './download-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(root, 'android');
const gradleFile = path.join(androidDir, 'app', 'build.gradle');
const keystorePropertiesFile = path.join(androidDir, 'keystore.properties');
const releaseApk = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const unsignedApk = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk');
const publicDownload = path.join(root, 'public', 'downloads', 'mundivo.apk');
const legacyDownload = path.join(root, 'public', 'downloads', 'mundivo-android.apk');
const publicManifest = path.join(root, 'public', 'downloads', 'android-release.json');
const distDownloadDir = path.join(root, 'dist', 'web', 'downloads');
const expectedPackageId = 'com.farnivo.app';

function fail(message) {
  console.error(`\n[android:release] ${message}`);
  process.exit(1);
}

function run(command, args, options = {}) {
  console.log(`\n[android:release] ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    ...options,
  });
  if (result.status !== 0) {
    fail(`${command} ${args.join(' ')} failed with exit code ${result.status ?? 'unknown'}.`);
  }
}

function readVersion() {
  const gradle = fs.readFileSync(gradleFile, 'utf8');
  const versionCode = gradle.match(/versionCode\s+(\d+)/)?.[1];
  const versionName = gradle.match(/versionName\s+"([^"]+)"/)?.[1];
  if (!versionCode || !versionName) {
    fail('Could not read versionCode/versionName from android/app/build.gradle.');
  }
  return { versionCode, versionName };
}

function readSdkDir() {
  if (process.env.ANDROID_HOME) return process.env.ANDROID_HOME;
  if (process.env.ANDROID_SDK_ROOT) return process.env.ANDROID_SDK_ROOT;
  const localProperties = path.join(androidDir, 'local.properties');
  if (fs.existsSync(localProperties)) {
    const match = fs.readFileSync(localProperties, 'utf8').match(/^sdk\.dir=(.+)$/m);
    if (match) return match[1].trim();
  }
  return null;
}

function findBuildTool(name) {
  const sdkDir = readSdkDir();
  if (!sdkDir) return null;
  const buildToolsRoot = path.join(sdkDir, 'build-tools');
  if (!fs.existsSync(buildToolsRoot)) return null;

  const versions = fs
    .readdirSync(buildToolsRoot)
    .filter((entry) => fs.existsSync(path.join(buildToolsRoot, entry, name)))
    .sort((a, b) => {
      const left = a.split('.').map(Number);
      const right = b.split('.').map(Number);
      for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
        const delta = (left[index] ?? 0) - (right[index] ?? 0);
        if (delta !== 0) return delta;
      }
      return 0;
    });
  const latest = versions.at(-1);
  return latest ? path.join(buildToolsRoot, latest, name) : null;
}

function apkMetadata(aapt2) {
  if (!aapt2) return { packageLine: null };
  const result = spawnSync(aapt2, ['dump', 'badging', releaseApk], { encoding: 'utf8' });
  if (result.status !== 0) return { packageLine: null };
  return {
    packageLine: result.stdout.split('\n').find((line) => line.startsWith('package:')) ?? null,
  };
}

// --- Preflight -------------------------------------------------------------
const { versionCode, versionName } = readVersion();

if (!fs.existsSync(keystorePropertiesFile)) {
  fail(
    'android/keystore.properties is missing. A signed release is required; ' +
      'refusing to publish a debug or unsigned APK. See docs/ANDROID_RELEASE.md.',
  );
}

const keystoreProperties = Object.fromEntries(
  fs
    .readFileSync(keystorePropertiesFile, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);

const keystorePath = path.resolve(androidDir, keystoreProperties.storeFile ?? '');
if (!keystoreProperties.storeFile || !fs.existsSync(keystorePath)) {
  fail(`Release keystore not found at ${keystorePath}. See docs/ANDROID_RELEASE.md.`);
}

const apksigner = findBuildTool('apksigner');
if (!apksigner) {
  fail('apksigner was not found in the Android SDK build-tools. Install Android build-tools first.');
}
const aapt2 = findBuildTool('aapt2');

// --- Build -----------------------------------------------------------------
run('npm', ['run', 'build']);

// Vite copies public/ into dist/web. Remove the previous APK before Capacitor
// syncs the web assets, otherwise each release embeds the last APK inside the
// new one and the download grows by tens of megabytes every time.
const stagedDownloads = path.join(root, 'dist', 'web', 'downloads');
fs.rmSync(stagedDownloads, { recursive: true, force: true });
fs.rmSync(path.join(androidDir, 'app', 'src', 'main', 'assets', 'public', 'downloads'), {
  recursive: true,
  force: true,
});

run('npx', ['cap', 'sync', 'android']);
run(path.join(androidDir, 'gradlew'), ['assembleRelease'], { cwd: androidDir });

if (fs.existsSync(unsignedApk) && !fs.existsSync(releaseApk)) {
  fail(
    'Gradle produced app-release-unsigned.apk only. Check the release signingConfig ' +
      'and android/keystore.properties before publishing.',
  );
}
if (!fs.existsSync(releaseApk)) {
  fail(`Expected signed APK at ${releaseApk}, but it was not produced.`);
}

// --- Verify ----------------------------------------------------------------
const verify = spawnSync(apksigner, ['verify', '--print-certs', releaseApk], {
  encoding: 'utf8',
});
if (verify.status !== 0) {
  fail(`APK signature verification failed:\n${verify.stdout}\n${verify.stderr}`);
}

const { packageLine } = apkMetadata(aapt2);
if (packageLine && !packageLine.includes(`name='${expectedPackageId}'`)) {
  fail(`APK package ID does not match the signing key's package (${expectedPackageId}):\n${packageLine}`);
}
if (packageLine && !packageLine.includes(`versionCode='${versionCode}'`)) {
  fail(`APK versionCode does not match build.gradle:\n${packageLine}`);
}
if (packageLine && !packageLine.includes(`versionName='${versionName}'`)) {
  fail(`APK versionName does not match build.gradle:\n${packageLine}`);
}

// --- Publish ---------------------------------------------------------------
fs.mkdirSync(path.dirname(publicDownload), { recursive: true });
fs.copyFileSync(releaseApk, publicDownload);
// Keep the legacy filename in sync so an old bookmark never serves an older
// release. The canonical link and all metadata use `mundivo.apk`.
fs.copyFileSync(publicDownload, legacyDownload);

const apkBytes = fs.readFileSync(publicDownload);
const sha256 = createHash('sha256').update(apkBytes).digest('hex');
const manifest = {
  appId: expectedPackageId,
  fileName: 'mundivo.apk',
  legacyFileName: 'mundivo-android.apk',
  versionCode: Number(versionCode),
  versionName,
  sizeBytes: apkBytes.byteLength,
  sha256,
  signed: true,
  builtAt: new Date().toISOString(),
  downloadPath: '/downloads/mundivo.apk',
};
fs.writeFileSync(publicManifest, `${JSON.stringify(manifest, null, 2)}\n`);

// cap sync ran before this point, so the APK and desktop installers cannot be
// embedded inside the Android app. Republish the complete download directory
// for the static web build and refresh the combined manifest.
fs.rmSync(distDownloadDir, { recursive: true, force: true });
fs.mkdirSync(distDownloadDir, { recursive: true });
fs.cpSync(path.dirname(publicDownload), distDownloadDir, { recursive: true });
buildDownloadManifest();

const megaBytes = (apkBytes.byteLength / (1024 * 1024)).toFixed(2);

console.log('\n[android:release] Release verified and published');
console.log(`  version   : ${versionName} (${versionCode})`);
console.log(`  file      : ${path.relative(root, publicDownload)}`);
console.log(`  size      : ${megaBytes} MB (${apkBytes.byteLength.toLocaleString()} bytes)`);
console.log(`  sha256    : ${sha256}`);
console.log(`  signature : ${verify.stdout.split('\n').find((line) => line.includes('SHA-256 digest'))?.trim() ?? 'verified'}`);
console.log('  metadata  : public/downloads/android-release.json');
