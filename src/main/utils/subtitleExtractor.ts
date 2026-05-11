import ffmpeg from 'fluent-ffmpeg'
import fs from 'fs'
import path from 'path'

export class SubtitleExtractor {
  // 提取内嵌字幕
  async extractEmbeddedSubtitles(videoPath: string, outputPath: string): Promise<string[]> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(err)
          return
        }
        
        const subtitleStreams = metadata.streams.filter(
          (s) => s.codec_type === 'subtitle'
        )
        
        if (subtitleStreams.length === 0) {
          resolve([])
          return
        }
        
        const extractedPaths: string[] = []
        let completed = 0
        
        subtitleStreams.forEach((stream, index) => {
          const ext = this.getSubtitleExtension(stream.codec_name || 'srt')
          const outputFile = path.join(outputPath, `subtitle_${index}.${ext}`)
          
          ffmpeg(videoPath)
            .outputOptions([`-map 0:s:${index}`])
            .save(outputFile)
            .on('end', () => {
              extractedPaths.push(outputFile)
              completed++
              if (completed === subtitleStreams.length) {
                resolve(extractedPaths)
              }
            })
            .on('error', (err) => {
              reject(err)
            })
        })
      })
    })
  }
  
  // 提取音频 (用于后续语音转文字)
  async extractAudio(videoPath: string, outputPath: string): Promise<string> {
    const audioPath = path.join(outputPath, 'audio.wav')
    
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .outputOptions([
          '-vn',
          '-acodec pcm_s16le',
          '-ar 16000',
          '-ac 1',
        ])
        .save(audioPath)
        .on('end', () => resolve(audioPath))
        .on('error', reject)
    })
  }
  
  private getSubtitleExtension(codecName: string): string {
    const mapping: Record<string, string> = {
      'subrip': 'srt',
      'ass': 'ass',
      'ssa': 'ssa',
      'mov_text': 'srt',
      'webvtt': 'vtt',
    }
    return mapping[codecName] || 'srt'
  }
}
