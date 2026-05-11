import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import { registerVideoHandlers } from './handlers/video'
import { registerSubtitleHandlers } from './handlers/subtitle'
import { registerFrameHandlers } from './handlers/frame'
import { registerOcrHandlers } from './handlers/ocr'
import { registerPdfHandlers } from './handlers/pdf'

let mainWindow: BrowserWindow | null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'hiddenInset',
    show: false,
    backgroundColor: '#0f172a',
  })

  // 加载渲染进程
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  createWindow()
  
  // 注册所有 IPC 处理程序
  registerVideoHandlers()
  registerSubtitleHandlers()
  registerFrameHandlers()
  registerOcrHandlers()
  registerPdfHandlers()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})

// 选择保存目录
ipcMain.handle('select-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory'],
  })
  return result.filePaths[0] || null
})

// 选择文件
ipcMain.handle('select-file', async (_, options) => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile'],
    filters: options.filters || [],
  })
  return result.filePaths[0] || null
})

// 选择多个文件
ipcMain.handle('select-files', async (_, options) => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile', 'multiSelections'],
    filters: options.filters || [],
  })
  return result.filePaths || []
})
