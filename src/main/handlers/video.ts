import { ipcMain } from 'electron'
import { VideoDownloader } from '../utils/videoDownloader'

const downloader = new VideoDownloader()

export function registerVideoHandlers() {
  ipcMain.handle('download-video', async (_, url: string, outputPath: string) => {
    try {
      return await downloader.downloadVideo(url, outputPath)
    } catch (error: any) {
      throw error
    }
  })
  
  ipcMain.handle('get-video-info', async (_, url: string) => {
    try {
      return await downloader.getVideoInfo(url)
    } catch (error: any) {
      throw error
    }
  })
}
