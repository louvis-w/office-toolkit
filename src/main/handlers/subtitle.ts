import { ipcMain } from 'electron'
import { SubtitleExtractor } from '../utils/subtitleExtractor'

const extractor = new SubtitleExtractor()

export function registerSubtitleHandlers() {
  ipcMain.handle('extract-subtitles', async (_, videoPath: string, outputPath: string) => {
    try {
      return await extractor.extractEmbeddedSubtitles(videoPath, outputPath)
    } catch (error: any) {
      throw error
    }
  })
  
  ipcMain.handle('extract-audio-text', async (_, videoPath: string, language: string, outputPath: string) => {
    try {
      // 提取音频文件
      const audioPath = await extractor.extractAudio(videoPath, outputPath)
      return { success: true, audioPath, message: '音频提取成功，请使用外部工具进行语音识别' }
    } catch (error: any) {
      throw error
    }
  })
}
