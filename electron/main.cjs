/**
 * JawView — главный процесс десктоп-приложения (Electron).
 *
 * Интерфейс — та же сборка Vite, что и веб-версия (dist/). Отдаётся через свой
 * протокол app://jawview/, а не file://: так работают абсолютные пути (/models/…),
 * маршруты React Router и wasm нейросети.
 *
 * Приватность — главное правило продукта: приложение не ходит в сеть.
 * Любой запрос по http(s)/ws(s) из окна отменяется (кроме dev-сервера Vite при разработке).
 * Снимки и модели читаются только из файлов, которые выбрал сам пользователь.
 */
const { app, BrowserWindow, Menu, protocol, session, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const DEV_URL = process.env.JAWVIEW_DEV_URL || null; // http://localhost:5173 в режиме разработки
const DIST = path.join(__dirname, '..', 'dist');
const SCHEME = 'app';
const ORIGIN = `${SCHEME}://jawview`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

// Свой протокол должен быть объявлен до ready: secure — для WebGL/wasm/crypto,
// supportFetchAPI — чтобы fetch('/models/…') работал, stream — для больших файлов.
protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

// Один экземпляр: повторный запуск поднимает уже открытое окно.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) {
      if (w.isMinimized()) w.restore();
      w.focus();
    }
  });
  app.whenReady().then(start);
}

app.on('window-all-closed', () => app.quit());

async function serveFromDist(request) {
  const url = new URL(request.url);
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  let file = path.normalize(path.join(DIST, rel));
  // не выпускаем запрос за пределы dist/
  if (!file.startsWith(DIST + path.sep)) return new Response('Forbidden', { status: 403 });
  let exists = false;
  try {
    exists = (await fs.promises.stat(file)).isFile();
  } catch {
    exists = false;
  }
  if (!exists) {
    // Маршруты SPA (/dashboard, /xray, …) отдают index.html; отсутствующий файл с расширением — 404.
    if (path.extname(rel)) return new Response('Not found', { status: 404 });
    file = path.join(DIST, 'index.html');
  }
  const body = await fs.promises.readFile(file);
  const headers = {
    'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Content-Security-Policy': CSP,
    // Изоляция источника включает SharedArrayBuffer → нейросеть (ONNX) может считать в несколько потоков.
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control': 'no-cache',
  };
  return new Response(body, { status: 200, headers });
}

function lockDownSession() {
  const ses = session.defaultSession;
  ses.protocol.handle(SCHEME, serveFromDist);

  // Никакой сети. Разрешён только dev-сервер при разработке.
  ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (details, cb) => {
    const allowed = DEV_URL && (details.url.startsWith(DEV_URL) || details.url.startsWith(DEV_URL.replace('http', 'ws')));
    if (!allowed) console.warn('[jawview] сетевой запрос заблокирован:', details.url);
    cb({ cancel: !allowed });
  });

  // Камера, микрофон, геолокация, уведомления и т. п. не нужны.
  const allowedPermissions = new Set(['clipboard-sanitized-write', 'fullscreen']);
  ses.setPermissionRequestHandler((_wc, permission, cb) => cb(allowedPermissions.has(permission)));
  ses.setPermissionCheckHandler((_wc, permission) => allowedPermissions.has(permission));
}

// ——— размер и положение окна между запусками ———
const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');
function loadWindowState() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    if (s && s.width >= 800 && s.height >= 560) return s;
  } catch {
    /* первый запуск */
  }
  return { width: 1440, height: 900, maximized: true };
}
function saveWindowState(win) {
  try {
    const b = win.getNormalBounds();
    fs.writeFileSync(stateFile(), JSON.stringify({ ...b, maximized: win.isMaximized() }));
  } catch {
    /* не критично */
  }
}

function buildMenu() {
  const isDev = Boolean(DEV_URL);
  const template = [
    {
      label: 'Файл',
      submenu: [{ role: 'quit', label: 'Выход' }],
    },
    {
      label: 'Правка',
      submenu: [
        { role: 'undo', label: 'Отменить' },
        { role: 'redo', label: 'Повторить' },
        { type: 'separator' },
        { role: 'cut', label: 'Вырезать' },
        { role: 'copy', label: 'Копировать' },
        { role: 'paste', label: 'Вставить' },
        { role: 'selectAll', label: 'Выделить всё' },
      ],
    },
    {
      label: 'Вид',
      submenu: [
        { role: 'resetZoom', label: 'Масштаб 100%' },
        { role: 'zoomIn', label: 'Крупнее' },
        { role: 'zoomOut', label: 'Мельче' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Во весь экран' },
        ...(isDev
          ? [{ type: 'separator' }, { role: 'reload', label: 'Перезагрузить' }, { role: 'toggleDevTools', label: 'Инструменты разработчика' }]
          : []),
      ],
    },
    {
      label: 'Справка',
      submenu: [
        {
          label: `JawView ${app.getVersion()} — исследовательский прототип`,
          enabled: false,
        },
        { label: 'Не медицинское изделие. Не для диагностики.', enabled: false },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/** Язык системы для интерфейса: первый из предпочтительных языков ОС, иначе язык приложения. */
function systemLocale() {
  try {
    const langs = typeof app.getPreferredSystemLanguages === 'function' ? app.getPreferredSystemLanguages() : [];
    return (langs && langs[0]) || app.getLocale() || 'en';
  } catch {
    return 'en';
  }
}

function createWindow() {
  const st = loadWindowState();
  const win = new BrowserWindow({
    width: st.width,
    height: st.height,
    x: st.x,
    y: st.y,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    backgroundColor: '#151619',
    title: 'JawView',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true, // меню по Alt — интерфейс приложения свой
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      // язык ОС → preload → интерфейс (ru → русский, ky → кыргызский, иначе английский)
      additionalArguments: [`--jawview-locale=${systemLocale()}`],
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
      devTools: Boolean(DEV_URL),
    },
  });

  win.once('ready-to-show', () => {
    if (st.maximized) win.maximize();
    win.show();
  });
  win.on('close', () => saveWindowState(win));

  // Ссылки наружу (документация, лицензии) — в системный браузер, по клику пользователя.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    const ok = url.startsWith(ORIGIN) || (DEV_URL && url.startsWith(DEV_URL));
    if (!ok) {
      e.preventDefault();
      if (/^https:\/\//.test(url)) shell.openExternal(url);
    }
  });

  win.loadURL(DEV_URL ? `${DEV_URL}/dashboard` : `${ORIGIN}/dashboard`);
  return win;
}

function start() {
  app.setAppUserModelId('kg.aalam.jawview');
  lockDownSession();
  buildMenu();
  createWindow();
}
