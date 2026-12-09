#!/usr/bin/env node
/**
 * Build the current desktop target with Tauri, verify the produced installers,
 * copy them to the canonical public download names and refresh the manifest.
 *
 * Run on each release OS:
 *   Linux   -> AppImage (and DEB when the host can build it)
 *   Windows -> NSIS installer
 *   macOS   -> DMG
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { buildDownloadManifest } from './download-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDownloads = path.join(root, 'public', 'downloads');
const distDownloads = path.join(root, 'dist', 'web', 'downloads');
const bundleRoot = path.join(root, 'src-tauri', 'target', 'release', 'bundle');

const targetConfig = {
  linux: { bundles: ['appimage'], label: 'Linux' },
  win32: { bundles: ['nsis'], label: 'Windows' },
  darwin: { bundles: ['dmg'], label: 'macOS' },
};

const artifactNames = {
  '.AppImage': 'MUNDIVO-linux-x86_64.AppImage',
  '.deb': 'MUNDIVO-linux-amd64.deb',
  '.exe': 'MUNDIVO-windows-x64-setup.exe',
  '.msi': 'MUNDIVO-windows-x64.msi',
  '.dmg': 'MUNDIVO-macos-universal.dmg',
};

function fail(message) {
  console.error(`\n[desktop:release] ${message}`);
  process.exit(1);
}

function run(command, args) {
  console.log(`\n[desktop:release] ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) {
    fail(`${command} ${args.join(' ')} failed with exit code ${result.status ?? 'unknown'}.`);
  }
}

function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(entryPath) : [entryPath];
  });
}

const target = targetConfig[process.platform];
if (!target) {
  fail(`Desktop packaging is not configured for ${process.platform}.`);
}

if (process.platform === 'linux') {
  // AppImage production is self-contained. A DEB is only useful where the
  // Debian tooling exists, so it is an optional extra rather than a hard gate.
  if (spawnSync('which', ['dpkg-deb'], { encoding: 'utf8' }).status === 0) {
    target.bundles.push('deb');
  } else {
    console.warn('[desktop:release] dpkg-deb is unavailable; publishing the portable AppImage only.');
  }
}

run('npx', ['tauri', 'build', '--bundles', target.bundles.join(',')]);

const producedFiles = walk(bundleRoot).filter((file) =>
  Object.keys(artifactNames).some((extension) => file.endsWith(extension)),
);

if (producedFiles.length === 0) {
  fail(`Tauri did not produce a supported installer under ${bundleRoot}.`);
}

fs.mkdirSync(publicDownloads, { recursive: true });
fs.mkdirSync(distDownloads, { recursive: true });

const artifacts = producedFiles.map((file) => {
  const extension = Object.keys(artifactNames).find((candidate) => file.endsWith(candidate));
  if (!extension) fail(`Unsupported desktop artifact: ${file}`);

  const canonicalName = artifactNames[extension];
  const destination = path.join(publicDownloads, canonicalName);
  fs.copyFileSync(file, destination);
  fs.copyFileSync(file, path.join(distDownloads, canonicalName));

  const bytes = fs.readFileSync(destination);
  return {
    format: extension.slice(1).toUpperCase(),
    fileName: canonicalName,
    sizeBytes: bytes.byteLength,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    source: path.relative(root, file),
  };
});

const metadata = {
  app: 'MUNDIVO',
  version: JSON.parse(fs.readFileSync(path.join(root, 'src-tauri', 'tauri.conf.json'), 'utf8')).version,
  platform: process.platform,
  label: target.label,
  builtAt: new Date().toISOString(),
  artifacts,
};
const serialized = `${JSON.stringify(metadata, null, 2)}\n`;
fs.writeFileSync(path.join(publicDownloads, 'desktop-release.json'), serialized);
fs.writeFileSync(path.join(distDownloads, 'desktop-release.json'), serialized);

const manifest = buildDownloadManifest();

console.log(`\n[desktop:release] ${target.label} release verified and published`);
for (const artifact of artifacts) {
  console.log(`  ${artifact.fileName} · ${(artifact.sizeBytes / (1024 * 1024)).toFixed(2)} MB · ${artifact.sha256}`);
}
console.log(`  manifest: public/downloads/apps-manifest.json`);
console.log(`  platforms: ${Object.entries(manifest.platforms).map(([name, entry]) => `${name}=${entry.status}`).join(', ')}`);
