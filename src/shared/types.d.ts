// src/shared/types.d.ts

export interface VideoInfo {
  title: string
  duration: number
  thumbnail: string
  uploader: string
  formats: Array<{
    formatId: string
    quality: string
    ext: string
  }>
}

export interface DownloadProgress {
  percent: number
  size: string
  speed: string
}

export interface OcrResult {
  text: string
  confidence: number
  words: Array<{
    text: string
    confidence: number
    bbox: {
      x0: number
      y0: number
      x1: number
      y1: number
    }
  }>
}

export interface PdfEdit {
  page: number
  type: 'text' | 'image' | 'delete'
  content?: string
  position?: { x: number; y: number }
  fontSize?: number
  color?: { r: number; g: number; b: number }
}

// Electron API 类型
declare global {
  interface Window {
    electronAPI: {
      selectDirectory: () => Promise<string | null>
      selectFile: (options: any) => Promise<string | null>
      selectFiles: (options: any) => Promise<string[]>
      downloadVideo: (url: string, outputPath: string) => Promise<any>
      onDownloadProgress: (callback: (progress: DownloadProgress) => void) => void
      extractSubtitles: (videoPath: string, outputPath: string) => Promise<string[]>
      extractAudioText: (videoPath: string, language: string, outputPath: string) => Promise<any>
      extractFrames: (videoPath: string, timestamps: number[], outputDir: string) => Promise<string[]>
      getVideoInfo: (videoPath: string) => Promise<any>
      extractTextFromImage: (imagePath: string, language: string) => Promise<OcrResult>
      mergePdfs: (pdfPaths: string[], outputPath: string) => Promise<any>
      splitPdf: (pdfPath: string, pageRanges: string[], outputDir: string) => Promise<any>
      extractPdfText: (pdfPath: string) => Promise<any>
      editPdfText: (pdfPath: string, edits: PdfEdit[], outputPath: string) => Promise<any>
      pdfToImages: (pdfPath: string, outputDir: string) => Promise<any>
    }
  }
}
