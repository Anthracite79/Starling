import { app, BrowserWindow, ipcMain, shell } from 'electron'
import path from 'path'
import fs from 'fs'

// ponytail: plain JSON file instead of electron-store (avoids ESM compat issue)
const storePath = path.join(app.getPath('userData'), 'config.json')
type StoreData = { workerUrl?: string; apiKey?: string }
function readStore(): StoreData {
  try { return JSON.parse(fs.readFileSync(storePath, 'utf8')) } catch { return {} }
}
function writeStore(data: StoreData) {
  fs.mkdirSync(path.dirname(storePath), { recursive: true })
  fs.writeFileSync(storePath, JSON.stringify(data, null, 2))
}
const storeGet = (key: keyof StoreData) => readStore()[key] ?? ''
const storeSet = (key: keyof StoreData, val: string) => writeStore({ ...readStore(), [key]: val })

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => { if (!mainWindow) createWindow() })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// IPC: worker config
ipcMain.handle('config:get', () => ({
  workerUrl: storeGet('workerUrl'),
  apiKey: storeGet('apiKey'),
}))

ipcMain.handle('config:set', (_event, { workerUrl, apiKey }: { workerUrl: string; apiKey: string }) => {
  storeSet('workerUrl', workerUrl)
  storeSet('apiKey', apiKey)
})

// IPC: proxy API calls to worker (keeps API key out of renderer)
ipcMain.handle('worker:fetch', async (_event, path: string, options?: RequestInit) => {
  const base = (storeGet('workerUrl') as string).replace(/\/$/, '')
  const key = storeGet('apiKey') as string
  if (!base || !key) throw new Error('Worker not configured')

  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      ...(options?.headers ?? {}),
    },
  })

  const text = await res.text()
  return { ok: res.ok, status: res.status, body: text }
})

// IPC: open URL in browser (for OAuth)
ipcMain.handle('shell:openExternal', (_event, url: string) => {
  shell.openExternal(url)
})
