import ffmpeg from 'fluent-ffmpeg'
import path from 'path'

export interface VideoInfo {
  duration: number
  width: number
  height: number
  fps: number
  bitrate: number
}

export class FrameExtractor {
  async getVideoInfo(videoPath: string): Promise<VideoInfo> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(err)
          return
        }
        
        const videoStream = metadata.streams.find((s) => s.codec_type === 'video')
        if (!videoStream) {
          reject(new Error('鏈壘鍒拌棰戞祦'))
          return
        }
        
        const duration = metadata.format.duration || 0
        const fps = this.parseFps(videoStream.r_frame_rate || '30/1')
        
        resolve({
          duration,
          width: videoStream.width || 0,
          height: videoStream.height || 0,
          fps,
          bitrate: parseInt(String(metadata.format.bit_rate || 0)),
        })
      })
    })
  }
  
  async extractFrames(
    videoPath: string,
    timestamps: number[],
    outputDir: string,
    quality: number = 2
  ): Promise<string[]> {
    const extractedPaths: string[] = []
    
    for (let i = 0; i < timestamps.length; i++) {
      const timestamp = timestamps[i]
      const outputFile = path.join(outputDir, `frame_${i}_${timestamp.toFixed(3)}s.jpg`)
      
      await new Promise<void>((resolve, reject) => {
        ffmpeg(videoPath)
          .seekInput(timestamp)
          .frames(1)
          .outputOptions([`-q:v ${quality}`])
          .save(outputFile)
          .on('end', () => {
            extractedPaths.push(outputFile)
            resolve()
          })
          .on('error', reject)
      })
    }
    
    return extractedPaths
  }
  
  async extractFramesByInterval(
    videoPath: string,
    interval: number,
    outputDir: string
  ): Promise<string[]> {
    const info = await this.getVideoInfo(videoPath)
    const timestamps: number[] = []
    
    for (let t = 0; t < info.duration; t += interval) {
      timestamps.push(t)
    }
    
    return this.extractFrames(videoPath, timestamps, outputDir)
  }
  
  private parseFps(fpsString: string): number {
    const [num, den] = fpsString.split('/').map(Number)
    return num / (den || 1)
  }
}
