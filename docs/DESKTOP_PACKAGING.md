# Packaging a Native Desktop Executable (.exe / .app / AppImage)

This project runs as a zero-dependency WebGL2 + Web Audio ES-module game with a built-in portable launcher (`scripts/build-portable.mjs`).

## Option 1 — Zero-Install Portable Launcher (Already Built!)

Run:
```bash
npm run package:portable
```

This creates:
- `dist/JAWBREAKER-SDF99-portable/` (ready-to-run folder)
- `dist/JAWBREAKER-SDF99-portable.tar.gz` (compressed archive for sharing)

Players double-click `PLAY-WINDOWS.bat`, `PLAY-MAC.command`, or `PLAY-LINUX.sh` (requires Node.js 18+ or Bun; zero `npm install` needed).

## Option 2 — Wrap as a Standalone Native `.exe` / `.app` with Electron Builder

To produce a single self-contained executable that includes Chromium (no Node.js or browser needed on the player's machine), run on Windows/macOS/Linux:

1. Create a folder next to `dist/JAWBREAKER-SDF99-portable` and initialize a wrapper:
   ```bash
   mkdir jawbreaker-desktop && cd jawbreaker-desktop
   npm init -y
   npm install --save-dev electron electron-builder
   ```
2. Copy `index.html`, `src/`, `styles/`, and `data/` into `jawbreaker-desktop/app/`.
3. Add `main.js`:
   ```js
   const { app, BrowserWindow } = require('electron');
   const http = require('http');
   const path = require('path');
   const fs = require('fs');

   const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
   const root = path.join(__dirname, 'app');

   function startServer() {
     return new Promise((resolve) => {
       const server = http.createServer((req, res) => {
         const clean = (req.url || '/').split('?')[0];
         const file = clean === '/' ? path.join(root, 'index.html') : path.join(root, clean);
         if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
         res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
         fs.createReadStream(file).pipe(res);
       });
       server.listen(0, '127.0.0.1', () => resolve(server.address().port));
     });
   }

   app.whenReady().then(async () => {
     const port = await startServer();
     const win = new BrowserWindow({ width: 1280, height: 720, title: 'JAWBREAKER // SDF-99', autoHideMenuBar: true });
     win.loadURL(`http://127.0.0.1:${port}`);
   });
   ```
4. Add `"main": "main.js"` and `"build": { "appId": "com.jawbreaker.sdf99", "win": { "target": "portable" }, "mac": { "target": "dmg" }, "linux": { "target": "AppImage" } }` to `package.json`.
5. Run:
   ```bash
   npx electron-builder --win portable
   ```
   (Use `--mac dmg` on macOS or `--linux AppImage` on Linux.)
