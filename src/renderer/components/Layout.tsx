import React from 'react'
import { 
  Download, 
  Subtitles, 
  Image, 
  ScanLine, 
  FileText,
  Settings 
} from 'lucide-react'

type Page = 'video' | 'subtitle' | 'frame' | 'ocr' | 'pdf'

interface LayoutProps {
  children: React.ReactNode
  currentPage: Page
  onPageChange: (page: Page) => void
}

const menuItems = [
  { id: 'video' as Page, label: '视频下载', icon: Download },
  { id: 'subtitle' as Page, label: '字幕提取', icon: Subtitles },
  { id: 'frame' as Page, label: '帧提取', icon: Image },
  { id: 'ocr' as Page, label: 'OCR识别', icon: ScanLine },
  { id: 'pdf' as Page, label: 'PDF工具', icon: FileText },
]

export function Layout({ children, currentPage, onPageChange }: LayoutProps) {
  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* 侧边栏 */}
      <aside className="w-64 bg-slate-900/80 backdrop-blur-xl border-r border-slate-700/50 flex flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            Office Toolkit
          </h1>
          <p className="text-xs text-slate-400 mt-1">免费办公工具箱</p>
        </div>
        
        <nav className="px-4 space-y-2 flex-1">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = currentPage === item.id
            
            return (
              <button
                key={item.id}
                onClick={() => onPageChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 text-cyan-300'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            )
          })}
        </nav>
        
        <div className="p-4">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800/50 hover:text-white transition-all">
            <Settings className="w-5 h-5" />
            <span className="font-medium">设置</span>
          </button>
        </div>
      </aside>
      
      {/* 主内容区 */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
