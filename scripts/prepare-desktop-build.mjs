#!/usr/bin/env node
/**
 * Build the production web bundle for the desktop shell, then remove the
 * download directory from the staged assets. Desktop installers and the Android
 * APK must never be embedded inside the desktop application bundle; the web
 * deployment still receives them from public/downloads.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

// Windows cannot launch .cmd files directly without a command shell.
const build = spawnSync(npm, ['run', 'build'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (build.error) {
  console.error('[desktop] Failed to start the web build:', build.error.message);
  process.exit(1);
}

if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

fs.rmSync(path.join(root, 'dist', 'web', 'downloads'), { recursive: true, force: true });
console.log('[desktop] download artifacts excluded from the desktop bundle.');
