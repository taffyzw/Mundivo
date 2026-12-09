#!/usr/bin/env node
/**
 * Build the shared web bundle and sync it into the Capacitor iOS project.
 *
 * Installer files must never be embedded in the iOS app, so the public
 * downloads directory is removed from the staged web assets before `cap sync`
 * and restored afterwards for the static web deployment.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const stagedDownloads = path.join(root, 'dist', 'web', 'downloads');
const publicDownloads = path.join(root, 'public', 'downloads');

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(npm, ['run', 'build']);
fs.rmSync(stagedDownloads, { recursive: true, force: true });
run(npx, ['cap', 'sync', 'ios']);

fs.mkdirSync(stagedDownloads, { recursive: true });
if (fs.existsSync(publicDownloads)) {
  fs.cpSync(publicDownloads, stagedDownloads, { recursive: true });
}
console.log('[ios:sync] web bundle synced; download artifacts excluded from the iOS app.');
