const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const isDev = !app.isPackaged;

const UNIVERSAL_EXTENSIONS = [
  'md',
  'markdown',
  'mdx',
  'txt',
  'html',
  'htm',
  'json',
  'csv',
  'tsv',
  'xml',
  'yaml',
  'yml',
  'css',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'sql',
  'sh',
  'log',
  'ini',
  'env',
];

function createWindow() {
  const isWin = process.platform === 'win32';
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 620,
    title: 'MarkDesk — Universal Hujjat Muharriri',
    backgroundColor: isWin ? '#00000000' : '#0D1117',
    ...(isWin ? { backgroundMaterial: 'mica' } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.setMenuBarVisibility(false);

  if (isDev) {
    win.loadURL('http://localhost:3000');
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

ipcMain.handle('md:open-file', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Fayl ochish',
    properties: ['openFile'],
    filters: [
      { name: 'Hujjat va Matn Fayllari', extensions: UNIVERSAL_EXTENSIONS },
      { name: 'Barcha Fayllar', extensions: ['*'] },
    ],
  });
  if (result.canceled || result.filePaths.length === 0) return null;

  const filePath = result.filePaths[0];
  const content = await fs.readFile(filePath, 'utf8');
  return {
    name: path.basename(filePath),
    path: filePath,
    content,
  };
});

ipcMain.handle('md:open-folder', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Papkani ochish',
    properties: ['openDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) return null;

  const folderPath = result.filePaths[0];
  const entries = await fs.readdir(folderPath, { withFileTypes: true });
  const allowedRegex = new RegExp(`\\.(${UNIVERSAL_EXTENSIONS.join('|')})$`, 'i');
  const matchingFiles = entries.filter((e) => e.isFile() && allowedRegex.test(e.name));

  const files = await Promise.all(
    matchingFiles.map(async (entry) => {
      const fullPath = path.join(folderPath, entry.name);
      const content = await fs.readFile(fullPath, 'utf8');
      return { name: entry.name, path: fullPath, content };
    })
  );

  return { folderPath, files };
});

ipcMain.handle('md:save-file', async (_event, payload) => {
  let targetPath = payload?.path;
  if (!targetPath) {
    const res = await dialog.showSaveDialog({
      title: 'Faylni saqlash',
      defaultPath: payload?.defaultName || 'yangi-hujjat.md',
      filters: [
        { name: 'Hujjat va Matn Fayllari', extensions: UNIVERSAL_EXTENSIONS },
        { name: 'Barcha Fayllar', extensions: ['*'] },
      ],
    });
    if (res.canceled || !res.filePath) return null;
    targetPath = res.filePath;
  }

  await fs.writeFile(targetPath, String(payload?.content ?? ''), 'utf8');
  return {
    path: targetPath,
    name: path.basename(targetPath),
  };
});

ipcMain.handle('md:save-file-as', async (_event, payload) => {
  const res = await dialog.showSaveDialog({
    title: 'Boshqa nom bilan saqlash',
    defaultPath: payload?.defaultName || 'yangi-hujjat.md',
    filters: [
      { name: 'Hujjat va Matn Fayllari', extensions: UNIVERSAL_EXTENSIONS },
      { name: 'Barcha Fayllar', extensions: ['*'] },
    ],
  });
  if (res.canceled || !res.filePath) return null;

  await fs.writeFile(res.filePath, String(payload?.content ?? ''), 'utf8');
  return {
    path: res.filePath,
    name: path.basename(res.filePath),
  };
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
