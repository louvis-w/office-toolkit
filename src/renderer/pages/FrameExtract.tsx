import React, { useState } from 'react'
import { Image, FileVideo, Folder, Loader2, CheckCircle, AlertCircle, Clock } from 'lucide-react'

export function FrameExtract() {
  const [videoPath, setVideoPath] = useState('')
  const [outputPath, setOutputPath] = useState('')
  const [timestamp, setTimestamp] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [extractedFrames, setExtractedFrames] = useState<string[]>([])
  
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
    if (!videoPath || !outputPath || !timestamp) {
      setStatus('error')
      setMessage('请填写完整信息')
      return
    }
    
    setIsProcessing(true)
    setStatus('idle')
    setMessage('')
    setExtractedFrames([])
    
    try {
      // 解析时间戳 (支持逗号分隔的多个时间点)
      const timestamps = timestamp.split(',').map(t => parseFloat(t.trim()))
      const frames = await window.electronAPI.extractFrames(videoPath, timestamps, outputPath)
      setExtractedFrames(frames)
      setStatus('success')
      setMessage(`成功提取 ${frames.length} 帧图片`)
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
        <h2 className="text-3xl font-bold text-white mb-2">视频帧提取</h2>
        <p className="text-slate-400">从视频中提取指定时间点的画面</p>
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
        
        {/* 时间戳输入 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            时间点 (秒)
          </label>
          <div className="relative">
            <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={timestamp}
              onChange={(e) => setTimestamp(e.target.value)}
              placeholder="输入时间点，如: 10 或 10, 30, 60"
              className="w-full pl-12 pr-4 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20 transition-all"
            />
          </div>
          <p className="text-xs text-slate-500 mt-2">支持多个时间点，用逗号分隔</p>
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
              <Image className="w-5 h-5" />
              提取帧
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
        
        {/* 提取的帧列表 */}
        {extractedFrames.length > 0 && (
          <div className="mt-6 p-4 bg-slate-900/50 rounded-xl">
            <h4 className="text-sm font-medium text-slate-300 mb-3">提取的图片:</h4>
            <div className="grid grid-cols-2 gap-2">
              {extractedFrames.map((frame, index) => (
                <div key={index} className="text-xs text-slate-400 truncate">
                  {frame}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
