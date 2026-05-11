import React, { useState } from 'react'
import { FileText, Folder, Loader2, CheckCircle, AlertCircle, Merge, Split, Image, Edit } from 'lucide-react'

type PdfMode = 'merge' | 'split' | 'extract' | 'toImage'

export function PdfTool() {
  const [mode, setMode] = useState<PdfMode>('merge')
  const [pdfPaths, setPdfPaths] = useState<string[]>([])
  const [pdfPath, setPdfPath] = useState('')
  const [outputPath, setOutputPath] = useState('')
  const [pageRanges, setPageRanges] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [extractedText, setExtractedText] = useState('')
  
  const selectPdfFiles = async () => {
    const paths = await window.electronAPI.selectFiles({
      filters: [
        { name: 'PDF文件', extensions: ['pdf'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    })
    if (paths && paths.length > 0) {
      setPdfPaths(paths)
    }
  }
  
  const selectPdfFile = async () => {
    const path = await window.electronAPI.selectFile({
      filters: [
        { name: 'PDF文件', extensions: ['pdf'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    })
    if (path) {
      setPdfPath(path)
    }
  }
  
  const selectOutputDir = async () => {
    const path = await window.electronAPI.selectDirectory()
    if (path) {
      setOutputPath(path)
    }
  }
  
  const handleProcess = async () => {
    if (!outputPath) {
      setStatus('error')
      setMessage('请选择输出目录')
      return
    }
    
    setIsProcessing(true)
    setStatus('idle')
    setMessage('')
    setExtractedText('')
    
    try {
      let result: any
      
      switch (mode) {
        case 'merge':
          if (pdfPaths.length < 2) {
            setStatus('error')
            setMessage('请至少选择2个PDF文件')
            setIsProcessing(false)
            return
          }
          result = await window.electronAPI.mergePdfs(pdfPaths, outputPath + '/merged.pdf')
          setStatus('success')
          setMessage('PDF合并成功！')
          break
          
        case 'split':
          if (!pdfPath || !pageRanges) {
            setStatus('error')
            setMessage('请选择PDF文件并输入页码范围')
            setIsProcessing(false)
            return
          }
          result = await window.electronAPI.splitPdf(pdfPath, pageRanges.split(','), outputPath)
          setStatus('success')
          setMessage(`PDF拆分成功！生成 ${result.paths.length} 个文件`)
          break
          
        case 'extract':
          if (!pdfPath) {
            setStatus('error')
            setMessage('请选择PDF文件')
            setIsProcessing(false)
            return
          }
          result = await window.electronAPI.extractPdfText(pdfPath)
          setExtractedText(result.text)
          setStatus('success')
          setMessage(`文本提取成功！共 ${result.pages} 页`)
          break
          
        case 'toImage':
          if (!pdfPath) {
            setStatus('error')
            setMessage('请选择PDF文件')
            setIsProcessing(false)
            return
          }
          result = await window.electronAPI.pdfToImages(pdfPath, outputPath)
          setStatus('success')
          setMessage(`PDF转图片成功！生成 ${result.paths.length} 张图片`)
          break
      }
    } catch (error: any) {
      setStatus('error')
      setMessage(`处理失败: ${error.message}`)
    } finally {
      setIsProcessing(false)
    }
  }
  
  const modes = [
    { id: 'merge' as PdfMode, label: '合并PDF', icon: Merge, desc: '将多个PDF合并为一个' },
    { id: 'split' as PdfMode, label: '拆分PDF', icon: Split, desc: '按页码拆分PDF' },
    { id: 'extract' as PdfMode, label: '提取文本', icon: Edit, desc: '提取PDF中的文字' },
    { id: 'toImage' as PdfMode, label: '转图片', icon: Image, desc: 'PDF转为图片' },
  ]
  
  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">PDF 工具</h2>
        <p className="text-slate-400">PDF 合并、拆分、文本提取等功能</p>
      </div>
      
      {/* 模式选择 */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        {modes.map((m) => {
          const Icon = m.icon
          const isActive = mode === m.id
          return (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`p-4 rounded-xl border transition-all text-left ${
                isActive
                  ? 'bg-cyan-500/10 border-cyan-500/30'
                  : 'bg-slate-800/30 border-slate-700/30 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <div>
                  <div className={`font-medium ${isActive ? 'text-cyan-300' : 'text-white'}`}>
                    {m.label}
                  </div>
                  <div className="text-xs text-slate-500">{m.desc}</div>
                </div>
              </div>
            </button>
          )
        })}
      </div>
      
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50">
        {/* PDF文件选择 */}
        {mode === 'merge' ? (
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              选择PDF文件 (已选择 {pdfPaths.length} 个)
            </label>
            <button
              onClick={selectPdfFiles}
              className="w-full py-4 bg-slate-700 hover:bg-slate-600 rounded-xl text-white font-medium transition-all flex items-center justify-center gap-2"
            >
              <FileText className="w-5 h-5" />
              选择多个PDF文件
            </button>
            {pdfPaths.length > 0 && (
              <div className="mt-3 space-y-1">
                {pdfPaths.map((path, index) => (
                  <div key={index} className="text-xs text-slate-500 truncate">
                    {index + 1}. {path}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              PDF文件
            </label>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={pdfPath}
                  readOnly
                  placeholder="选择PDF文件"
                  className="w-full pl-12 pr-4 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 cursor-pointer"
                  onClick={selectPdfFile}
                />
              </div>
              <button
                onClick={selectPdfFile}
                className="px-6 py-4 bg-slate-700 hover:bg-slate-600 rounded-xl text-white font-medium transition-all"
              >
                浏览
              </button>
            </div>
          </div>
        )}
        
        {/* 页码范围 (仅拆分模式) */}
        {mode === 'split' && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              页码范围
            </label>
            <input
              type="text"
              value={pageRanges}
              onChange={(e) => setPageRanges(e.target.value)}
              placeholder="如: 1-5, 8, 10-12"
              className="w-full px-4 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20 transition-all"
            />
            <p className="text-xs text-slate-500 mt-2">支持多种格式: 1-5, 8, 10-12</p>
          </div>
        )}
        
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
                placeholder="选择输出目录"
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
        
        {/* 处理按钮 */}
        <button
          onClick={handleProcess}
          disabled={isProcessing}
          className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-white font-semibold text-lg transition-all flex items-center justify-center gap-3"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              处理中...
            </>
          ) : (
            <>
              <FileText className="w-5 h-5" />
              开始处理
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
        
        {/* 提取的文本 */}
        {extractedText && (
          <div className="mt-6 p-4 bg-slate-900/50 rounded-xl">
            <h4 className="text-sm font-medium text-slate-300 mb-3">提取的文本:</h4>
            <textarea
              value={extractedText}
              readOnly
              rows={10}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-300 text-sm resize-none focus:outline-none"
            />
          </div>
        )}
      </div>
    </div>
  )
}
