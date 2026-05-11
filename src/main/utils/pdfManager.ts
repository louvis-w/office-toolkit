import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import fs from 'fs'
import path from 'path'
import { fromPath } from 'pdf2pic'

export interface PdfEdit {
  page: number
  type: 'text' | 'image' | 'delete'
  content?: string
  position?: { x: number; y: number }
  fontSize?: number
  color?: { r: number; g: number; b: number }
}

export class PdfManager {
  // 合并多个 PDF
  async mergePdfs(pdfPaths: string[], outputPath: string): Promise<void> {
    const mergedPdf = await PDFDocument.create()
    
    for (const pdfPath of pdfPaths) {
      const pdfBytes = fs.readFileSync(pdfPath)
      const pdf = await PDFDocument.load(pdfBytes)
      const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
      pages.forEach((page) => mergedPdf.addPage(page))
    }
    
    const mergedBytes = await mergedPdf.save()
    fs.writeFileSync(outputPath, mergedBytes)
  }
  
  // 拆分 PDF
  async splitPdf(
    pdfPath: string,
    pageRanges: string[],
    outputDir: string
  ): Promise<string[]> {
    const pdfBytes = fs.readFileSync(pdfPath)
    const pdf = await PDFDocument.load(pdfBytes)
    const totalPages = pdf.getPageCount()
    
    const outputPaths: string[] = []
    
    for (let i = 0; i < pageRanges.length; i++) {
      const range = this.parsePageRange(pageRanges[i], totalPages)
      const newPdf = await PDFDocument.create()
      const pages = await newPdf.copyPages(pdf, range)
      pages.forEach((page) => newPdf.addPage(page))
      
      const outputPath = path.join(outputDir, `split_${i + 1}.pdf`)
      const bytes = await newPdf.save()
      fs.writeFileSync(outputPath, bytes)
      outputPaths.push(outputPath)
    }
    
    return outputPaths
  }
  
  // 编辑 PDF 文本
  async editPdfText(pdfPath: string, edits: PdfEdit[], outputPath: string): Promise<void> {
    const pdfBytes = fs.readFileSync(pdfPath)
    const pdf = await PDFDocument.load(pdfBytes)
    const pages = pdf.getPages()
    
    for (const edit of edits) {
      if (edit.page < 0 || edit.page >= pages.length) continue
      
      const page = pages[edit.page]
      
      if (edit.type === 'text' && edit.content && edit.position) {
        const font = await pdf.embedFont(StandardFonts.Helvetica)
        const fontSize = edit.fontSize || 12
        const color = edit.color ? rgb(edit.color.r, edit.color.g, edit.color.b) : rgb(0, 0, 0)
        
        page.drawText(edit.content, {
          x: edit.position.x,
          y: edit.position.y,
          size: fontSize,
          font,
          color,
        })
      }
    }
    
    const modifiedBytes = await pdf.save()
    fs.writeFileSync(outputPath, modifiedBytes)
  }
  
  // PDF 转图片
  async pdfToImages(pdfPath: string, outputDir: string): Promise<string[]> {
    const options = {
      density: 150,
      saveFilename: 'page',
      savePath: outputDir,
      format: 'png',
      width: 1200,
      height: 1600,
    }
    
    const convert = fromPath(pdfPath, options)
    const response = await convert.bulk(-1, { responseType: 'image' })
    
    return response.map((res: any, index: number) => 
      path.join(outputDir, `page_${index + 1}.png`)
    )
  }
  
  private parsePageRange(rangeStr: string, totalPages: number): number[] {
    const pages: number[] = []
    const parts = rangeStr.split(',')
    
    for (const part of parts) {
      if (part.includes('-')) {
        const [start, end] = part.split('-').map((n) => parseInt(n.trim()) - 1)
        for (let i = Math.max(0, start); i <= Math.min(end, totalPages - 1); i++) {
          pages.push(i)
        }
      } else {
        const page = parseInt(part.trim()) - 1
        if (page >= 0 && page < totalPages) {
          pages.push(page)
        }
      }
    }
    
    return pages
  }
}
