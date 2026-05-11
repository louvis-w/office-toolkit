# Office Toolkit - 本地办公工具箱

一款基于 Python + Web 前端构建的本地办公工具集合，覆盖视频、图片和 PDF 常见处理场景。

## 功能概览

### 视频工具
| 功能 | 描述 | 状态 |
|------|------|------|
| 视频下载 | 支持 B站、抖音等平台视频下载 | ✅ 可用 |
| 字幕提取 | 从视频中提取字幕文件 | ✅ 可用 |
| 语音转文字 | 将视频/音频语音转为文字 | ⚠️ 需安装 Whisper |
| 帧提取 | 按间隔或关键帧提取图片 | ✅ 可用 |

### 图片工具
| 功能 | 描述 | 状态 |
|------|------|------|
| OCR 识别 | 识别图片中的文字 | ⚠️ 需安装 Tesseract |
| 图片裁剪 | 自由裁剪或按比例裁剪 | ✅ 可用 |
| 图片压缩 | 智能压缩，保持质量 | ✅ 可用 |
| 格式转换 | 支持 JPG/PNG/WebP/BMP/GIF 互转 | ✅ 可用 |
| 图片缩放 | 按比例或指定尺寸缩放 | ✅ 可用 |

### PDF 工具
| 功能 | 描述 | 状态 |
|------|------|------|
| 合并/拆分 | 合并多个 PDF 或按页拆分 | ✅ 可用 |
| 提取文本 | 从 PDF 中提取文字内容 | ✅ 可用 |
| 添加水印 | 文字或图片水印 | ✅ 可用 |
| 添加签名 | 手绘/图片/文字签名 | ⚠️ 需 PyMuPDF |
| PDF 加密 | 密码保护，限制权限 | ✅ 可用 |
| PDF 压缩 | 减小文件体积 | ✅ 可用 |

## 系统要求

- Windows 10/11
- Python 3.8+
- 可选 Python 包：`pikepdf`、`PyMuPDF`、`openai-whisper`（用于高级功能）
- 外部工具：`ffmpeg`、`yt-dlp`（建议放到 `resources/bin/`）

## 快速开始

### 从源码运行（推荐）

```bash
# 克隆项目
git clone https://github.com/louvis-w/office-toolkit.git
cd office-toolkit

# 安装可选依赖（用于高级功能）
pip install pikepdf PyMuPDF

# 启动
python app.py
```

### Windows 直接启动

1. 双击 `start.bat`
2. 浏览器访问 `http://localhost:8899`

## 可选依赖安装

部分高级功能需要额外安装依赖：

```bash
# PDF 处理
pip install pikepdf PyMuPDF

# OCR 文字识别
# 1. 下载安装 Tesseract: https://github.com/UB-Mannheim/tesseract/wiki
# 2. 添加到系统 PATH

# 语音转文字
pip install openai-whisper
```

## 项目结构

```
office-toolkit/
├── app.py                    # Python 后端服务器（主入口）
├── public/                   # 前端页面资源
├── src/                      # TS/React 原型代码（后续可扩展）
├── resources/
│   └── bin/                  # 本地工具目录（ffmpeg/yt-dlp）
├── start.bat                 # Windows 启动脚本
├── requirements.txt          # Python 可选依赖
├── package.json              # Node 侧元数据
├── .gitignore
└── README.md
```

## GitHub 仓库说明

- 仓库遵循标准结构：`README`、`LICENSE`、`.gitignore`、源码目录分离。
- 出于 GitHub 单文件 100MB 限制，`ffmpeg` 的大型二进制不随源码上传。
- 请将本地工具放入 `resources/bin/`：
  - `ffmpeg.exe`
  - `ffplay.exe`
  - `ffprobe.exe`
  - `yt-dlp.exe`

## 技术栈

- **后端**: Python 3 + http.server
- **前端**: 原生 HTML5 + CSS3 + JavaScript
- **视频处理**: yt-dlp + FFmpeg
- **PDF 处理**: pikepdf / PyMuPDF
- **OCR**: Tesseract OCR

## 界面预览

![界面预览](preview.png)

## 开发计划

- [x] 视频下载功能
- [x] 图片基础处理
- [x] PDF 基础操作
- [ ] 批量处理功能
- [ ] 更多视频平台支持
- [ ] 云端同步选项

## 许可证

MIT License

## 致谢

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) - 视频下载
- [FFmpeg](https://ffmpeg.org/) - 音视频处理
- [pikepdf](https://github.com/pikepdf/pikepdf) - PDF 处理
