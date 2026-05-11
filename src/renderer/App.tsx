import React, { useState } from 'react'
import { Layout } from './components/Layout'
import { VideoDownload } from './pages/VideoDownload'
import { SubtitleExtract } from './pages/SubtitleExtract'
import { FrameExtract } from './pages/FrameExtract'
import { OcrTool } from './pages/OcrTool'
import { PdfTool } from './pages/PdfTool'

type Page = 'video' | 'subtitle' | 'frame' | 'ocr' | 'pdf'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('video')
  
  const renderPage = () => {
    switch (currentPage) {
      case 'video':
        return <VideoDownload />
      case 'subtitle':
        return <SubtitleExtract />
      case 'frame':
        return <FrameExtract />
      case 'ocr':
        return <OcrTool />
      case 'pdf':
        return <PdfTool />
      default:
        return <VideoDownload />
    }
  }
  
  return (
    <Layout currentPage={currentPage} onPageChange={setCurrentPage}>
      {renderPage()}
    </Layout>
  )
}

export default App
