#!/usr/bin/env node
/**
 * Final release gate used by CI before the Netlify deploy.
 *
 * The Android build script already verifies the APK signature with apksigner.
 * This check makes sure the file that is about to be published is the exact
 * verified artifact described by android-release.json, and that both the
 * canonical and legacy download filenames point at that same successful build.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const downloads = path.join(root, 'public', 'downloads');
const manifestPath = path.join(downloads, 'android-release.json');

function fail(message) {
  console.error(`[verify:android] ${message}`);
  process.exit(1);
}

function sha256(filePath) {
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
} catch {
  fail('public/downloads/android-release.json is missing or invalid.');
}

if (manifest.signed !== true) {
  fail('Release metadata is not marked as signed.');
}

if (manifest.downloadPath !== '/downloads/mundivo.apk') {
  fail(`Unexpected canonical download path: ${manifest.downloadPath}`);
}

const canonical = path.join(downloads, manifest.fileName);
if (!fs.existsSync(canonical)) {
  fail(`Canonical APK is missing: ${manifest.fileName}`);
}

const digest = sha256(canonical);
if (digest !== manifest.sha256) {
  fail(`APK checksum mismatch. Expected ${manifest.sha256}, got ${digest}.`);
}

const actualSize = fs.statSync(canonical).size;
if (actualSize !== manifest.sizeBytes) {
  fail(`APK size mismatch. Expected ${manifest.sizeBytes}, got ${actualSize}.`);
}

const builtAt = Date.parse(manifest.builtAt || '');
if (!Number.isFinite(builtAt)) {
  fail('Release metadata has no valid builtAt timestamp.');
}

const legacy = path.join(downloads, 'mundivo-android.apk');
if (!fs.existsSync(legacy)) {
  fail('Legacy APK alias is missing; old bookmarks would break.');
}
if (sha256(legacy) !== digest) {
  fail('Legacy APK alias does not match the canonical release.');
}

console.log(
  `[verify:android] ${manifest.fileName} OK · ${manifest.versionName} (${manifest.versionCode}) · ${manifest.sha256}`,
);
