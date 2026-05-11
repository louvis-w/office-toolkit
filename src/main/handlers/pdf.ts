import { ipcMain } from 'electron'
import { PdfManager } from '../utils/pdfManager'

const pdfManager = new PdfManager()

export function registerPdfHandlers() {
  ipcMain.handle('merge-pdfs', async (_, pdfPaths: string[], outputPath: string) => {
    try {
      await pdfManager.mergePdfs(pdfPaths, outputPath)
      return { success: true, outputPath }
    } catch (error: any) {
      throw error
    }
  })
  
  ipcMain.handle('split-pdf', async (_, pdfPath: string, pageRanges: string[], outputDir: string) => {
    try {
      const paths = await pdfManager.splitPdf(pdfPath, pageRanges, outputDir)
      return { success: true, paths }
    } catch (error: any) {
      throw error
    }
  })
  
  ipcMain.handle('extract-pdf-text', async (_, pdfPath: string) => {
    try {
      // 使用 pdf-parse 提取文本
      const pdfParse = require('pdf-parse')
      const dataBuffer = require('fs').readFileSync(pdfPath)
      const data = await pdfParse(dataBuffer)
      return { success: true, text: data.text, pages: data.numpages }
    } catch (error: any) {
      throw error
    }
  })
  
  ipcMain.handle('edit-pdf-text', async (_, pdfPath: string, edits: any[], outputPath: string) => {
    try {
      await pdfManager.editPdfText(pdfPath, edits, outputPath)
      return { success: true, outputPath }
    } catch (error: any) {
      throw error
    }
  })
  
  ipcMain.handle('pdf-to-images', async (_, pdfPath: string, outputDir: string) => {
    try {
      const paths = await pdfManager.pdfToImages(pdfPath, outputDir)
      return { success: true, paths }
    } catch (error: any) {
      throw error
    }
  })
}
