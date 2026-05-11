# Office Toolkit v2.0 - 本地办公工具箱

> 一个基于 Python 的本地办公工具集合，无需 Node.js，双击即可运行。

---

## 项目简介

Office Toolkit 是一款**完全本地化**的办公工具箱，整合了视频下载、图片处理、PDF 操作等 15+ 实用功能。所有数据处理都在本地完成，无需上传云端，保护隐私安全。

### 核心特点

- **零配置启动** - 无需安装 Node.js，双击 `start.bat` 即可运行
- **完全本地化** - 所有操作本地完成，保护隐私
- **现代 UI** - 深色主题，流畅动画，响应式设计
- **实时进度** - 视频下载支持 SSE 实时进度推送
- **模块化设计** - 易于扩展新功能

---

## 功能详解

### 视频工具 (4项)

#### 1. 视频下载
- 支持 B站、抖音等平台
- 实时下载进度显示
- 自动选择最佳画质
- 自定义保存路径

#### 2. 字幕提取
- 从视频中提取内嵌字幕
- 支持 SRT/VTT/TXT 格式导出
- 多语言支持

#### 3. 语音转文字
- 视频/音频转文字
- 支持中文/英文/日语/韩语
- ⚠️ 需安装 Whisper 模型

#### 4. 帧提取
- 按时间间隔提取帧
- 关键帧自动识别
- 支持 JPG/PNG 格式

---

### 图片工具 (5项)

#### 1. OCR 识别
- 识别图片中的文字
- 支持多语言和表格
- ⚠️ 需安装 Tesseract OCR

#### 2. 图片裁剪
- 自由裁剪
- 预设比例 (1:1, 16:9, 4:3, 3:4, 9:16)

#### 3. 图片压缩
- 智能压缩算法
- 质量可调 (10%-100%)
- 实时显示压缩比例

#### 4. 格式转换
- 支持 JPG/PNG/WebP/BMP/GIF/TIFF 互转
- 保持原图质量

#### 5. 图片缩放
- 百分比缩放
- 指定尺寸缩放
- 保持宽高比

---

### PDF 工具 (6项)

#### 1. 合并/拆分
- 合并多个 PDF 文件
- 按页拆分 PDF
- 拖拽排序

#### 2. 提取文本
- 提取 PDF 文字内容
- 支持指定页码范围
- 一键复制结果

#### 3. 添加水印
- 文字水印（支持位置选择）
- 图片水印
- 透明度调节

#### 4. 添加签名
- 手绘签名（Canvas 绘制）
- 图片签名
- 文字签名

#### 5. PDF 加密
- 打开密码保护
- 权限密码（限制打印/复制/编辑）

#### 6. PDF 压缩
- 三档压缩级别
- 显示压缩前后对比
- 智能图像压缩

---

## 技术实现

### 架构

```
┌─────────────────────────────────────────┐
│           Frontend (Browser)            │
│  - Vanilla JS + Modern CSS              │
│  - SSE for real-time progress           │
│  - File upload via multipart/form-data  │
└─────────────────────────────────────────┘
                    │
                    ▼ HTTP/1.1
┌─────────────────────────────────────────┐
│         Backend (Python 3)              │
│  - http.server (no external deps)       │
│  - Threading for async operations       │
│  - PowerShell integration for dialogs   │
└─────────────────────────────────────────┘
                    │
        ┌───────────┼───────────┐
        ▼           ▼           ▼
    ┌───────┐   ┌───────┐   ┌─────────┐
    │yt-dlp │   │FFmpeg │   │PyMuPDF  │
    │       │   │       │   │pikepdf  │
    └───────┘   └───────┘   └─────────┘
```

### 关键技术点

1. **SSE (Server-Sent Events)** - 视频下载实时进度推送
2. **PowerShell 集成** - 调用 Windows 原生文件对话框
3. **FFmpeg 万能处理** - 视频/图片的统一处理引擎
4. **PDF 双库支持** - pikepdf + PyMuPDF 确保兼容性

---

## 使用说明

### 快速开始

1. **下载项目**
   ```bash
   git clone https://github.com/yourusername/office-toolkit.git
   cd office-toolkit
   ```

2. **启动服务**
   ```bash
   # Windows
   start.bat
   
   # 或直接运行 Python
   python app.py
   ```

3. **访问界面**
   - 浏览器自动打开 http://localhost:8899
   - 或手动访问该地址

### 可选依赖（用于完整功能）

```bash
# PDF 处理
pip install pikepdf PyMuPDF

# OCR 文字识别
# 1. 下载 Tesseract: https://github.com/UB-Mannheim/tesseract/wiki
# 2. 添加到系统 PATH

# 语音转文字
pip install openai-whisper
```

---

## 项目结构

```
office-toolkit/
├── app.py                 # 主程序（约900行）
├── start.bat              # Windows 启动脚本
├── README.md              # 项目说明
├── FORUM_POST.md          # 本文件
├── public/
│   └── index.html         # 前端界面（约1600行）
├── resources/
│   └── bin/
│       ├── yt-dlp.exe     # 视频下载工具
│       └── ffmpeg.exe     # 音视频处理
└── temp/                  # 临时文件目录
```

---

## 开发历程

这个项目最初只是一个简单的视频下载脚本，经过不断迭代，发展成为功能完整的办公工具箱：

- **v0.1** - 基础视频下载（Node.js + yt-dlp）
- **v0.5** - 迁移到 Python，去除 Node.js 依赖
- **v1.0** - 添加图片和 PDF 基础功能
- **v2.0** - 完整功能实现，现代 UI 设计

---

## 未来计划

- [ ] 批量处理功能
- [ ] 更多视频平台支持（YouTube、Twitter等）
- [ ] 云端同步选项
- [ ] 插件系统
- [ ] 深色/浅色主题切换

---

## 开源协议

MIT License

---

## 致谢

感谢以下开源项目：
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) - 强大的视频下载工具
- [FFmpeg](https://ffmpeg.org/) - 音视频处理神器
- [pikepdf](https://github.com/pikepdf/pikepdf) - Python PDF 处理库
- [PyMuPDF](https://github.com/pymupdf/PyMuPDF) - 另一个优秀的 PDF 库

---

**项目地址**: [GitHub - office-toolkit](https://github.com/yourusername/office-toolkit)

**下载链接**: [office-toolkit-v2.0.zip](#)

**反馈建议**: 欢迎在本帖留言或提交 Issue
