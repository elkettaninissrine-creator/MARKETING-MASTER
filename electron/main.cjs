const { app, BrowserWindow, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

const PORT = Number(process.env.PORT) || 3000;
const APP_URL = `http://127.0.0.1:${PORT}`;
const APP_DISPLAY_NAME = 'HEYDERN';

const INSTALL_SUBFOLDERS = [
  '01_images',
  '02_videos',
  '03_scripts',
  '04_prompts',
  '05_audio',
  '06_exports',
  '07_workflows',
  '08_projets',
  '09_voix_clones',
  '10_campagnes',
  '11_templates',
  '12_imports_pc',
];

let mainWindow = null;
let serverProcess = null;
let pcBridgeProcess = null;

/** Automatically creates all 12 dedicated folders in Documents/HEYDERN_Studio on first install/launch */
function provisionDesktopWorkspaceFolders() {
  const baseDocs = app.getPath('documents');
  const workspaceRoot = path.join(baseDocs, 'HEYDERN_Studio');
  fs.mkdirSync(workspaceRoot, { recursive: true });
  for (const folder of INSTALL_SUBFOLDERS) {
    fs.mkdirSync(path.join(workspaceRoot, folder), { recursive: true });
  }
  return workspaceRoot;
}

/** Auto-launches E:\PC_Bridge\pc_control_bridge.py on port 8765 if installed on Windows */
function startWindowsPcControlBridgeIfPresent() {
  if (process.platform !== 'win32') return;
  const bridgeScript = 'E:\\PC_Bridge\\pc_control_bridge.py';
  if (!fs.existsSync(bridgeScript)) return;
  try {
    pcBridgeProcess = spawn('python', [bridgeScript], {
      cwd: 'E:\\PC_Bridge',
      env: {
        ...process.env,
        OLLAMA_MODELS: 'E:\\Ollama\\models',
        HEYDERN_PC_TOKEN: 'HEYDERN-PC-MAX-2026',
        BOSS4LIFE_PC_TOKEN: 'BOSS4LIFE-PC-MAX-2026',
      },
      stdio: 'ignore',
      detached: true,
    });
    pcBridgeProcess.unref();
  } catch (err) {
    console.warn('Could not auto-start E:\\PC_Bridge\\pc_control_bridge.py:', err);
  }
}

function waitForServer(url, timeoutMs = 20000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(`${url}/api/health`, (res) => {
        res.resume();
        if (res.statusCode === 200) {
          resolve();
        } else if (Date.now() - started > timeoutMs) {
          reject(new Error(`Le serveur local ${APP_DISPLAY_NAME} n’a pas répondu à temps.`));
        } else {
          setTimeout(check, 350);
        }
      });
      req.on('error', () => {
        if (Date.now() - started > timeoutMs) {
          reject(new Error(`Impossible de démarrer le serveur interne ${APP_DISPLAY_NAME}.`));
        } else {
          setTimeout(check, 350);
        }
      });
    };
    check();
  });
}

function startEmbeddedServer(workspaceRoot) {
  const isDev = !app.isPackaged;
  const projectRoot = isDev ? path.resolve(__dirname, '..') : process.resourcesPath;
  const serverEntry = path.join(projectRoot, 'server.ts');
  const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';

  serverProcess = spawn(command, ['tsx', serverEntry], {
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: isDev ? 'development' : 'production',
      PORT: String(PORT),
      HEYDERN_WORKSPACE_DIR: workspaceRoot,
      BOSS4LIFE_WORKSPACE_DIR: workspaceRoot,
      OLLAMA_MODELS: process.env.OLLAMA_MODELS || 'E:\\Ollama\\models',
    },
    stdio: 'pipe',
  });

  serverProcess.on('error', (err) => {
    console.error('Embedded server error:', err);
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    title: APP_DISPLAY_NAME,
    backgroundColor: '#0D0B0E',
    icon: path.resolve(__dirname, '../public/pwa-512x512.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  try {
    await waitForServer(APP_URL);
    await mainWindow.loadURL(APP_URL);
  } catch (err) {
    console.error(err);
    await mainWindow.loadFile(path.resolve(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  const workspaceRoot = provisionDesktopWorkspaceFolders();
  startWindowsPcControlBridgeIfPresent();
  startEmbeddedServer(workspaceRoot);
  void createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
});

app.on('before-quit', () => {
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
