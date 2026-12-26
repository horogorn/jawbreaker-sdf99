import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PKG_NAME = 'JAWBREAKER-SDF99-portable';
const OUT_DIR = path.join(DIST, PKG_NAME);
const TAR_PATH = path.join(DIST, `${PKG_NAME}.tar.gz`);

if (fs.existsSync(OUT_DIR)) fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// Copy core game files (zero node_modules required!)
fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(OUT_DIR, 'index.html'));
fs.copyFileSync(path.join(__dirname, 'portable-server.mjs'), path.join(OUT_DIR, 'portable-server.mjs'));
fs.cpSync(path.join(ROOT, 'src'), path.join(OUT_DIR, 'src'), { recursive: true });
fs.cpSync(path.join(ROOT, 'styles'), path.join(OUT_DIR, 'styles'), { recursive: true });
if (fs.existsSync(path.join(ROOT, 'data'))) {
  fs.cpSync(path.join(ROOT, 'data'), path.join(OUT_DIR, 'data'), { recursive: true });
} else {
  fs.mkdirSync(path.join(OUT_DIR, 'data'), { recursive: true });
}

// Double-click launcher for Windows (.bat)
const winBat = `@echo off
title JAWBREAKER // SDF-99
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node portable-server.mjs
  goto :end
)
where bun >nul 2>nul
if %errorlevel%==0 (
  bun portable-server.mjs
  goto :end
)
echo.
echo [!] Node.js (or Bun) is required to run the local arcade launcher.
echo     Download Node.js LTS from https://nodejs.org and try again.
echo.
pause
:end
`;
fs.writeFileSync(path.join(OUT_DIR, 'PLAY-WINDOWS.bat'), winBat.replace(/\n/g, '\r\n'));

// Double-click launcher for macOS (.command)
const macCmd = `#!/usr/bin/env bash
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then
  exec node portable-server.mjs
elif command -v bun >/dev/null 2>&1; then
  exec bun portable-server.mjs
else
  echo "Node.js (or Bun) is required to run JAWBREAKER // SDF-99."
  echo "Install Node.js LTS from https://nodejs.org and try again."
  read -r -p "Press Enter to exit..."
fi
`;
const macPath = path.join(OUT_DIR, 'PLAY-MAC.command');
fs.writeFileSync(macPath, macCmd);
fs.chmodSync(macPath, 0o755);

// Double-click / terminal launcher for Linux (.sh)
const linuxSh = `#!/usr/bin/env bash
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then
  exec node portable-server.mjs
elif command -v bun >/dev/null 2>&1; then
  exec bun portable-server.mjs
else
  echo "Node.js (or Bun) is required to run JAWBREAKER // SDF-99."
  echo "Install Node.js LTS from https://nodejs.org and try again."
  exit 1
fi
`;
const linuxPath = path.join(OUT_DIR, 'PLAY-LINUX.sh');
fs.writeFileSync(linuxPath, linuxSh);
fs.chmodSync(linuxPath, 0o755);

// Quick start README
const readme = `JAWBREAKER // SDF-99 — Portable Ready-to-Play Package
======================================================

HOW TO PLAY
-----------
- Windows: Double-click PLAY-WINDOWS.bat
- macOS:   Double-click PLAY-MAC.command
- Linux:   Run ./PLAY-LINUX.sh

The launcher starts a tiny local game server (zero npm install needed)
and opens the game automatically in a standalone app window or browser.

REQUIREMENTS
------------
- Node.js 18+ (https://nodejs.org) or Bun (https://bun.sh)
- A modern browser with WebGL2 (Chrome, Edge, Firefox, or Safari)

CONTROLS
--------
- Press Enter / Click / Xbox A to start
- Rhythm Lanes: A / S / D  (+ , and . for arm swings)
- Record WebM clip: V
- Settings / Dev Mode Unlock All: SETTINGS -> [DEV: UNLOCK ALL] (or append ?dev=1)
`;
fs.writeFileSync(path.join(OUT_DIR, 'README-PLAY.txt'), readme);

// Create compressed archive for easy sharing
execFileSync('tar', ['-czf', TAR_PATH, '-C', DIST, PKG_NAME]);
const sizeMb = (fs.statSync(TAR_PATH).size / (1024 * 1024)).toFixed(2);
console.log(`Portable build ready: dist/${PKG_NAME}.tar.gz (${sizeMb} MB)`);
console.log(`Unpacked folder ready: dist/${PKG_NAME}/`);
