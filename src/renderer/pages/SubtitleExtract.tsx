import React, { useState } from 'react'
import { Subtitles, FileVideo, Folder, Loader2, CheckCircle, AlertCircle, FileText } from 'lucide-react'

export function SubtitleExtract() {
  const [videoPath, setVideoPath] = useState('')
  const [outputPath, setOutputPath] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [extractedFiles, setExtractedFiles] = useState<string[]>([])
  
  const selectVideo = async () => {
    const path = await window.electronAPI.selectFile({
      filters: [
        { name: '视频文件', extensions: ['mp4', 'mkv', 'avi', 'mov', 'webm'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    })
    if (path) {
      setVideoPath(path)
    }
  }
  
  const selectOutputDir = async () => {
    const path = await window.electronAPI.selectDirectory()
    if (path) {
      setOutputPath(path)
    }
  }
  
  const handleExtract = async () => {
    if (!videoPath || !outputPath) {
      setStatus('error')
      setMessage('请选择视频文件和输出目录')
      return
    }
    
    setIsProcessing(true)
    setStatus('idle')
    setMessage('')
    setExtractedFiles([])
    
    try {
      const files = await window.electronAPI.extractSubtitles(videoPath, outputPath)
      setExtractedFiles(files)
      setStatus('success')
      setMessage(`成功提取 ${files.length} 个字幕文件`)
    } catch (error: any) {
      setStatus('error')
      setMessage(`提取失败: ${error.message}`)
    } finally {
      setIsProcessing(false)
    }
  }
  
  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">字幕提取</h2>
        <p className="text-slate-400">从视频文件中提取内嵌字幕</p>
      </div>
      
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50">
        {/* 视频文件选择 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            视频文件
          </label>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <FileVideo className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={videoPath}
                readOnly
                placeholder="选择视频文件..."
                className="w-full pl-12 pr-4 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 cursor-pointer"
                onClick={selectVideo}
              />
            </div>
            <button
              onClick={selectVideo}
              className="px-6 py-4 bg-slate-700 hover:bg-slate-600 rounded-xl text-white font-medium transition-all"
            >
              浏览
            </button>
          </div>
        </div>
        
        {/* 输出目录 */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            输出目录
          </label>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Folder className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={outputPath}
                readOnly
                placeholder="选择输出目录..."
                className="w-full pl-12 pr-4 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 cursor-pointer"
                onClick={selectOutputDir}
              />
            </div>
            <button
              onClick={selectOutputDir}
              className="px-6 py-4 bg-slate-700 hover:bg-slate-600 rounded-xl text-white font-medium transition-all"
            >
              浏览
            </button>
          </div>
        </div>
        
        {/* 提取按钮 */}
        <button
          onClick={handleExtract}
          disabled={isProcessing}
          className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-white font-semibold text-lg transition-all flex items-center justify-center gap-3"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              提取中...
            </>
          ) : (
            <>
              <Subtitles className="w-5 h-5" />
              提取字幕
            </>
          )}
        </button>
        
        {/* 状态提示 */}
        {status !== 'idle' && (
          <div className={`mt-6 p-4 rounded-xl flex items-center gap-3 ${
            status === 'success' ? 'bg-green-500/10 border border-green-500/30' : 'bg-red-500/10 border border-red-500/30'
          }`}>
            {status === 'success' ? (
              <CheckCircle className="w-5 h-5 text-green-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-400" />
            )}
            <span className={status === 'success' ? 'text-green-300' : 'text-red-300'}>
              {message}
            </span>
          </div>
        )}
        
        {/* 提取的文件列表 */}
        {extractedFiles.length > 0 && (
          <div className="mt-6 p-4 bg-slate-900/50 rounded-xl">
            <h4 className="text-sm font-medium text-slate-300 mb-3">提取的文件:</h4>
            <div className="space-y-2">
              {extractedFiles.map((file, index) => (
                <div key={index} className="flex items-center gap-2 text-sm text-slate-400">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span>{file}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
