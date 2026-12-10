/**
 * Desktop shell for Makhzan.
 *
 * The web build is served from a tiny HTTP server on localhost rather than
 * opened as file://, because the app uses a real path router and file:// URLs
 * break it. Nothing leaves the machine: the server only reads the bundled dist
 * folder and listens on 127.0.0.1.
 *
 * Where the API lives is configuration, not code, so the same build works
 * against any deployment:
 *   1. MAKHZAN_API_URL environment variable
 *   2. config.json next to the executable (or in the user data folder)
 *   3. http://localhost:5000, the API's development default
 */
const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');

const DIST = app.isPackaged
  ? path.join(process.resourcesPath, 'app', 'dist')
  : path.join(__dirname, '..', 'dist');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function readApiUrl() {
  if (process.env.MAKHZAN_API_URL) return process.env.MAKHZAN_API_URL.trim();

  const candidates = [
    path.join(path.dirname(app.getPath('exe')), 'config.json'),
    path.join(app.getPath('userData'), 'config.json'),
  ];
  for (const file of candidates) {
    try {
      if (!fs.existsSync(file)) continue;
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (typeof parsed.apiUrl === 'string' && parsed.apiUrl.trim()) return parsed.apiUrl.trim();
    } catch (error) {
      console.error(`Could not read ${file}`, error);
    }
  }

  return 'http://localhost:5000';
}

function serveDist() {
  const server = http.createServer((req, res) => {
    const requested = decodeURIComponent((req.url || '/').split('?')[0]);
    let filePath = path.join(DIST, requested);
    // Never serve anything outside the bundled app.
    if (!filePath.startsWith(DIST)) {
      res.writeHead(403).end('Forbidden');
      return;
    }

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      // Client-side routes such as /products have no file of their own.
      filePath = path.join(DIST, 'index.html');
    }

    const type = CONTENT_TYPES[path.extname(filePath)] ?? 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function createWindow() {
  const apiUrl = readApiUrl();
  const server = await serveDist();
  const { port } = server.address();

  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#0b1220',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      additionalArguments: [`--makhzan-api-url=${apiUrl}`],
    },
  });

  window.once('ready-to-show', () => window.show());

  // Anything that wants a new window opens in the real browser instead.
  window.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  await window.loadURL(`http://127.0.0.1:${port}/`);
  server.close();
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) void createWindow();
});
