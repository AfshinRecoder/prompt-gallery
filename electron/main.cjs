// Electron main process for "گالری پرامت" (Prompt Gallery).
// Serves the built Vite PWA (dist/) over a local loopback HTTP server so that
// all root-relative asset paths (/assets, /src/assets, /sw.js) resolve exactly
// like the hosted web version, then opens it in a native window.
const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const express = require('express');

let mainWindow = null;
let localServer = null;

// IMPORTANT: the port MUST stay fixed. IndexedDB / localStorage are scoped per
// origin, and the origin here is http://127.0.0.1:<PORT>. If the port changed on
// every launch, the app would look like it "forgot" all saved data each time.
const PORT = 46123;
const APP_URL = `http://127.0.0.1:${PORT}/`;

// Enforce a single running instance so the fixed port is always owned by us.
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function startServer() {
  return new Promise((resolve, reject) => {
    const distDir = path.join(__dirname, '..', 'dist');
    const server = express();
    server.use(express.static(distDir, { index: 'index.html' }));
    // SPA fallback -> always serve index.html for non-file routes.
    server.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
    localServer = server.listen(PORT, '127.0.0.1', () => resolve());
    localServer.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        // Port already in use. If it is our own previous server the origin is
        // still identical and data persists, so just proceed to load the URL.
        resolve();
      } else {
        reject(err);
      }
    });
  });
}

async function createWindow() {
  await startServer();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#0A0B0E',
    autoHideMenuBar: true,
    title: 'گالری پرامت',
    icon: path.join(__dirname, '..', 'dist', 'favicon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Open external links in the user's default browser, not inside the app.
  mainWindow.webContents.setWindowOpenHandler(({ url: target }) => {
    if (target.startsWith(APP_URL) || target.startsWith(`http://127.0.0.1:${PORT}`)) {
      return { action: 'allow' };
    }
    shell.openExternal(target);
    return { action: 'deny' };
  });

  await mainWindow.loadURL(APP_URL);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (localServer) localServer.close();
    app.quit();
  }
});
