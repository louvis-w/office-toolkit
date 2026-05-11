import { ipcMain } from 'electron'
import { FrameExtractor } from '../utils/frameExtractor'

const extractor = new FrameExtractor()

export function registerFrameHandlers() {
  ipcMain.handle('get-video-info', async (_, videoPath: string) => {
    try {
      return await extractor.getVideoInfo(videoPath)
    } catch (error: any) {
      throw error
    }
  })
  
  ipcMain.handle('extract-frames', async (_, videoPath: string, timestamps: number[], outputDir: string) => {
    try {
      return await extractor.extractFrames(videoPath, timestamps, outputDir)
    } catch (error: any) {
      throw error
    }
  })
}
