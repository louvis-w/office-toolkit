import React, { useState } from 'react'
import { Download, Link, Folder, Loader2, CheckCircle, AlertCircle } from 'lucide-react'

export function VideoDownload() {
  const [url, setUrl] = useState('')
  const [outputPath, setOutputPath] = useState('')
  const [isDownloading, setIsDownloading] = useState(false)
  const [progress, setProgress] = useState<any>(null)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  
  const selectOutputDir = async () => {
    const path = await window.electronAPI.selectDirectory()
    if (path) {
      setOutputPath(path)
    }
  }
  
  const handleDownload = async () => {
    if (!url || !outputPath) {
      setStatus('error')
      setMessage('请输入视频链接并选择保存目录')
      return
    }
    
    setIsDownloading(true)
    setStatus('idle')
    setMessage('')
    
    try {
      // 监听下载进度
      window.electronAPI.onDownloadProgress((progress) => {
        setProgress(progress)
      })
      
      await window.electronAPI.downloadVideo(url, outputPath)
      
      setStatus('success')
      setMessage('视频下载成功！')
    } catch (error: any) {
      setStatus('error')
      setMessage(`下载失败: ${error.message}`)
    } finally {
      setIsDownloading(false)
      setProgress(null)
    }
  }
  
  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">视频下载</h2>
        <p className="text-slate-400">支持 B站、抖音等平台的视频下载</p>
      </div>
      
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50">
        {/* URL 输入 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            视频链接
          </label>
          <div className="relative">
            <Link className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="粘贴 B站或抖音视频链接..."
              className="w-full pl-12 pr-4 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20 transition-all"
            />
          </div>
        </div>
        
        {/* 输出目录 */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            保存位置
          </label>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Folder className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={outputPath}
                readOnly
                placeholder="选择保存目录..."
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
        
        {/* 下载按钮 */}
        <button
          onClick={handleDownload}
          disabled={isDownloading}
          className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-white font-semibold text-lg transition-all flex items-center justify-center gap-3"
        >
          {isDownloading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              下载中...
            </>
          ) : (
            <>
              <Download className="w-5 h-5" />
              开始下载
            </>
          )}
        </button>
        
        {/* 进度显示 */}
        {progress && (
          <div className="mt-6 p-4 bg-slate-900/50 rounded-xl">
            <div className="flex justify-between text-sm text-slate-300 mb-2">
              <span>下载进度</span>
              <span>{progress.percent.toFixed(1)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-slate-400 mt-2">
              <span>大小: {progress.size}</span>
              <span>速度: {progress.speed}</span>
            </div>
          </div>
        )}
        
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
      </div>
      
      {/* 支持平台 */}
      <div className="mt-8 grid grid-cols-2 gap-4">
        <div className="p-4 bg-slate-800/30 rounded-xl border border-slate-700/30">
          <h4 className="font-semibold text-white mb-1">Bilibili (B站)</h4>
          <p className="text-sm text-slate-400">支持普通视频、番剧、电影等</p>
        </div>
        <div className="p-4 bg-slate-800/30 rounded-xl border border-slate-700/30">
          <h4 className="font-semibold text-white mb-1">抖音</h4>
          <p className="text-sm text-slate-400">支持短视频、无水印下载</p>
        </div>
      </div>
    </div>
  )
}
