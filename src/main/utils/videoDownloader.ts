import YTDlpWrap from 'yt-dlp-wrap'
import path from 'path'
import fs from 'fs'
import { BrowserWindow } from 'electron'

export class VideoDownloader {
  private ytDlp: YTDlpWrap
  
  constructor() {
    const ytDlpPath = this.getYtDlpPath()
    this.ytDlp = new YTDlpWrap(ytDlpPath)
  }
  
  private getYtDlpPath(): string {
    const platform = process.platform
    const binaryName = platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
    
    // 开发环境
    const devPath = path.join(process.cwd(), 'resources', 'bin', binaryName)
    if (fs.existsSync(devPath)) {
      return devPath
    }
    
    // 生产环境
    const prodPath = path.join(process.resourcesPath, 'resources', 'bin', binaryName)
    return prodPath
  }
  
  async getVideoInfo(url: string) {
    try {
      const info = await this.ytDlp.getVideoInfo(url)
      return {
        title: info.title,
        duration: info.duration,
        thumbnail: info.thumbnail,
        uploader: info.uploader,
        formats: info.formats?.map((f: any) => ({
          formatId: f.format_id,
          quality: f.quality_label || f.resolution,
          ext: f.ext,
        })) || [],
      }
    } catch (error: any) {
      throw new Error(`获取视频信息失败: ${error.message}`)
    }
  }
  
  async downloadVideo(url: string, outputPath: string, quality?: string) {
    const win = BrowserWindow.getFocusedWindow()
    
    return new Promise((resolve, reject) => {
      const outputTemplate = path.join(outputPath, '%(title)s.%(ext)s')
      
      let args = [
        url,
        '-o', outputTemplate,
        '--no-playlist',
        '--newline',
        '--progress',
        '--no-warnings',
      ]
      
      // B站特殊处理
      if (url.includes('bilibili.com')) {
        args.push('--cookies-from-browser', 'chrome')
        args.push('--add-header', 'Referer:https://www.bilibili.com/')
        args.push('--add-header', 'User-Agent:Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
      }
      
      // 抖音特殊处理
      if (url.includes('douyin.com')) {
        args.push('--add-header', 'Referer:https://www.douyin.com/')
        args.push('--add-header', 'User-Agent:Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15')
      }
      
      if (quality) {
        args.push('-f', `bestvideo[height<=${quality}]+bestaudio/best[height<=${quality}]`)
      } else {
        args.push('-f', 'bestvideo+bestaudio/best')
      }
      
      const downloadProcess = this.ytDlp.exec(args)
      
      downloadProcess.ytDlpProcess?.stdout?.on('data', (data) => {
        const output = data.toString()
        
        // 解析进度
        const progressMatch = output.match(/\[download\]\s+(\d+\.?\d*)%\s+of\s+([\d.]+\w+)\s+at\s+([\d.]+\w+\/s)/)
        if (progressMatch && win) {
          win.webContents.send('download-progress', {
            percent: parseFloat(progressMatch[1]),
            size: progressMatch[2],
            speed: progressMatch[3],
          })
        }
      })
      
      downloadProcess.on('close', (code) => {
        if (code === 0) {
          resolve({ success: true, outputPath })
        } else {
          reject(new Error(`下载失败，退出码: ${code}`))
        }
      })
      
      downloadProcess.on('error', (error) => {
        reject(error)
      })
    })
  }
}
