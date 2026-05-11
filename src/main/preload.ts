import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // 目录和文件选择
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  selectFile: (options: any) => ipcRenderer.invoke('select-file', options),
  selectFiles: (options: any) => ipcRenderer.invoke('select-files', options),
  
  // 视频下载
  downloadVideo: (url: string, outputPath: string) => 
    ipcRenderer.invoke('download-video', url, outputPath),
  onDownloadProgress: (callback: (progress: any) => void) => 
    ipcRenderer.on('download-progress', (_, progress) => callback(progress)),
  
  // 字幕提取
  extractSubtitles: (videoPath: string, outputPath: string) =>
    ipcRenderer.invoke('extract-subtitles', videoPath, outputPath),
  extractAudioText: (videoPath: string, language: string, outputPath: string) =>
    ipcRenderer.invoke('extract-audio-text', videoPath, language, outputPath),
  
  // 视频帧提取
  extractFrames: (videoPath: string, timestamps: number[], outputDir: string) =>
    ipcRenderer.invoke('extract-frames', videoPath, timestamps, outputDir),
  getVideoInfo: (videoPath: string) =>
    ipcRenderer.invoke('get-video-info', videoPath),
  
  // OCR
  extractTextFromImage: (imagePath: string, language: string) =>
    ipcRenderer.invoke('extract-text-from-image', imagePath, language),
  
  // PDF操作
  mergePdfs: (pdfPaths: string[], outputPath: string) =>
    ipcRenderer.invoke('merge-pdfs', pdfPaths, outputPath),
  splitPdf: (pdfPath: string, pageRanges: string[], outputDir: string) =>
    ipcRenderer.invoke('split-pdf', pdfPath, pageRanges, outputDir),
  extractPdfText: (pdfPath: string) =>
    ipcRenderer.invoke('extract-pdf-text', pdfPath),
  editPdfText: (pdfPath: string, edits: any[], outputPath: string) =>
    ipcRenderer.invoke('edit-pdf-text', pdfPath, edits, outputPath),
  pdfToImages: (pdfPath: string, outputDir: string) =>
    ipcRenderer.invoke('pdf-to-images', pdfPath, outputDir),
})
