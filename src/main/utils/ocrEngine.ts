import Tesseract from 'tesseract.js'
import path from 'path'
import fs from 'fs'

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

export class OcrEngine {
  private worker: Tesseract.Worker | null = null
  private languageDataPath: string
  
  constructor() {
    // 设置 Tesseract 语言数据路径
    const devPath = path.join(process.cwd(), 'resources', 'tessdata')
    const prodPath = process.resourcesPath ? path.join(process.resourcesPath, "resources", "tessdata") : devPath
    
    this.languageDataPath = fs.existsSync(devPath) ? devPath : prodPath
  }
  
  async initialize(language: string = 'chi_sim+eng') {
    if (this.worker) {
      await this.worker.terminate()
    }
    
    this.worker = await Tesseract.createWorker(language, 1, {
      logger: (m) => console.log(m),
      errorHandler: (e) => console.error(e),
    })
  }
  
  async recognize(imagePath: string, language: string = 'chi_sim+eng'): Promise<OcrResult> {
    if (!this.worker) {
      await this.initialize(language)
    }
    
    const result = await this.worker!.recognize(imagePath)
    
    return {
      text: result.data.text,
      confidence: result.data.confidence,
      words: result.data.words.map((w) => ({
        text: w.text,
        confidence: w.confidence,
        bbox: w.bbox,
      })),
    }
  }
  
  async terminate() {
    if (this.worker) {
      await this.worker.terminate()
      this.worker = null
    }
  }
}
