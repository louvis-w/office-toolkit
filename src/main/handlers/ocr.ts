import { ipcMain } from 'electron'
import { OcrEngine } from '../utils/ocrEngine'

const ocrEngine = new OcrEngine()

export function registerOcrHandlers() {
  ipcMain.handle('extract-text-from-image', async (_, imagePath: string, language: string = 'chi_sim+eng') => {
    try {
      return await ocrEngine.recognize(imagePath, language)
    } catch (error: any) {
      throw error
    }
  })
}
