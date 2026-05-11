import React, { useState } from 'react'
import { ScanLine, Image, Folder, Loader2, CheckCircle, AlertCircle, Copy } from 'lucide-react'

export function OcrTool() {
  const [imagePath, setImagePath] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [ocrResult, setOcrResult] = useState<any>(null)
  const [language, setLanguage] = useState('chi_sim+eng')
  
  const selectImage = async () => {
    const path = await window.electronAPI.selectFile({
      filters: [
        { name: '图片文件', extensions: ['jpg', 'jpeg', 'png', 'bmp', 'gif', 'webp'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    })
    if (path) {
      setImagePath(path)
      setOcrResult(null)
    }
  }
  
  const handleOcr = async () => {
    if (!imagePath) {
      setStatus('error')
      setMessage('请选择图片文件')
      return
    }
    
    setIsProcessing(true)
    setStatus('idle')
    setMessage('')
    setOcrResult(null)
    
    try {
      const result = await window.electronAPI.extractTextFromImage(imagePath, language)
      setOcrResult(result)
      setStatus('success')
      setMessage(`识别完成，置信度: ${result.confidence.toFixed(1)}%`)
    } catch (error: any) {
      setStatus('error')
      setMessage(`识别失败: ${error.message}`)
    } finally {
      setIsProcessing(false)
    }
  }
  
  const copyText = () => {
    if (ocrResult?.text) {
      navigator.clipboard.writeText(ocrResult.text)
      setMessage('已复制到剪贴板')
    }
  }
  
  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">OCR 文字识别</h2>
        <p className="text-slate-400">从图片中提取文字内容</p>
      </div>
      
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50">
        {/* 图片文件选择 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            图片文件
          </label>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Image className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={imagePath}
                readOnly
                placeholder="选择图片文件..."
                className="w-full pl-12 pr-4 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 cursor-pointer"
                onClick={selectImage}
              />
            </div>
            <button
              onClick={selectImage}
              className="px-6 py-4 bg-slate-700 hover:bg-slate-600 rounded-xl text-white font-medium transition-all"
            >
              浏览
            </button>
          </div>
        </div>
        
        {/* 语言选择 */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            识别语言
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full px-4 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-white focus:outline-none focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20 transition-all"
          >
            <option value="chi_sim+eng">中文 + 英文</option>
            <option value="chi_sim">简体中文</option>
            <option value="chi_tra">繁体中文</option>
            <option value="eng">英文</option>
            <option value="jpn">日文</option>
            <option value="kor">韩文</option>
          </select>
        </div>
        
        {/* 识别按钮 */}
        <button
          onClick={handleOcr}
          disabled={isProcessing}
          className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-white font-semibold text-lg transition-all flex items-center justify-center gap-3"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              识别中...
            </>
          ) : (
            <>
              <ScanLine className="w-5 h-5" />
              开始识别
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
        
        {/* 识别结果 */}
        {ocrResult && (
          <div className="mt-6 p-4 bg-slate-900/50 rounded-xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-slate-300">识别结果:</h4>
              <button
                onClick={copyText}
                className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                <Copy className="w-3 h-3" />
                复制
              </button>
            </div>
            <textarea
              value={ocrResult.text}
              readOnly
              rows={10}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-300 text-sm resize-none focus:outline-none"
            />
            <div className="mt-3 text-xs text-slate-500">
              识别到 {ocrResult.words?.length || 0} 个文字块
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
