# -*- coding: utf-8 -*-
"""
Office Toolkit - 完整版办公工具箱
支持：视频下载、字幕提取、语音转文字、OCR、图片处理、PDF处理
"""
import http.server
import socketserver
import json
import subprocess
import os
import sys
import re
import threading
import webbrowser
import urllib.parse
import tempfile
import shutil
from datetime import datetime

PORT = 8899
ROOT = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(ROOT, 'public')
RESOURCES = os.path.join(ROOT, 'resources', 'bin')
TEMP = os.path.join(ROOT, 'temp')
DOWNLOADS = os.path.join(os.path.expanduser('~'), 'Downloads')

os.makedirs(TEMP, exist_ok=True)
os.makedirs(DOWNLOADS, exist_ok=True)

YT_DLP = os.path.join(RESOURCES, 'yt-dlp.exe')
FFMPEG = os.path.join(RESOURCES, 'ffmpeg.exe')

# 检查工具可用性
def check_tool(name, path):
    if os.path.exists(path):
        return True
    # 尝试在PATH中查找
    try:
        subprocess.run([name, '--version'], capture_output=True, check=False)
        return True
    except:
        return False

HAS_FFMPEG = check_tool('ffmpeg', FFMPEG)
HAS_YTDLP = check_tool('yt-dlp', YT_DLP)

def get_safe_filename(text, max_len=50):
    """生成安全的文件名"""
    text = re.sub(r'[<>:"/\\|?*]', '', text)
    text = text.strip()
    if len(text) > max_len:
        text = text[:max_len]
    return text or 'untitled'

def get_unique_path(directory, filename):
    """获取唯一文件路径，避免覆盖"""
    base, ext = os.path.splitext(filename)
    counter = 1
    result = os.path.join(directory, filename)
    while os.path.exists(result):
        result = os.path.join(directory, f"{base}_{counter}{ext}")
        counter += 1
    return result

class ToolkitHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        print(f"  [{self.log_date_time_string()}] {args[0]}")

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        
        if parsed.path.startswith('/api/'):
            self.handle_api(parsed)
            return
        
        # 静态文件
        if parsed.path == '/':
            filepath = os.path.join(PUBLIC, 'index.html')
        else:
            filepath = os.path.join(PUBLIC, parsed.path.lstrip('/'))
        
        if not os.path.exists(filepath):
            filepath = os.path.join(PUBLIC, 'index.html')
        
        self.send_response(200)
        ext = os.path.splitext(filepath)[1]
        content_types = {
            '.html': 'text/html; charset=utf-8',
            '.css': 'text/css; charset=utf-8',
            '.js': 'application/javascript; charset=utf-8',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.ico': 'image/x-icon'
        }
        self.send_header('Content-Type', content_types.get(ext, 'text/plain'))
        self.end_headers()
        with open(filepath, 'rb') as f:
            self.wfile.write(f.read())

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        content_type = self.headers.get('Content-Type', '')
        content_length = int(self.headers.get('Content-Length', 0))
        
        if 'multipart/form-data' in content_type:
            self.handle_upload(parsed, content_type, content_length)
        else:
            body = self.rfile.read(content_length)
            try:
                data = json.loads(body) if body else {}
            except:
                data = {}
            self.handle_api(parsed, data)

    def handle_upload(self, parsed, content_type, content_length):
        """处理文件上传"""
        boundary = content_type.split('boundary=')[-1].strip()
        body = self.rfile.read(content_length)
        
        # 解析multipart数据
        parts = body.split(b'--' + boundary.encode())
        
        for part in parts:
            if b'filename=' in part and b'Content-Type:' in part:
                # 提取文件名
                match = re.search(b'filename="([^"]+)"', part)
                if match:
                    filename = match.group(1).decode('utf-8', errors='replace')
                    # 提取文件内容
                    header_end = part.find(b'\r\n\r\n')
                    if header_end > 0:
                        file_content = part[header_end + 4:]
                        if file_content.endswith(b'\r\n'):
                            file_content = file_content[:-2]
                        
                        # 保存文件
                        safe_name = get_safe_filename(filename)
                        save_path = os.path.join(TEMP, safe_name)
                        with open(save_path, 'wb') as f:
                            f.write(file_content)
                        
                        self.send_json({'success': True, 'path': save_path, 'name': safe_name})
                        return
        
        self.send_json({'error': 'Upload failed'}, 400)

    def handle_api(self, parsed, data=None):
        if data is None:
            data = {}
        
        path = parsed.path
        api_map = {
            '/api/select-folder': self.api_select_folder,
            '/api/select-file': self.api_select_file,
            '/api/download-video': self.api_download_video,
            '/api/open-folder': self.api_open_folder,
            '/api/extract-subtitle': self.api_extract_subtitle,
            '/api/speech-to-text': self.api_speech_to_text,
            '/api/extract-frames': self.api_extract_frames,
            '/api/ocr': self.api_ocr,
            '/api/image-crop': self.api_image_crop,
            '/api/image-compress': self.api_image_compress,
            '/api/image-convert': self.api_image_convert,
            '/api/image-resize': self.api_image_resize,
            '/api/pdf-merge': self.api_pdf_merge,
            '/api/pdf-split': self.api_pdf_split,
            '/api/pdf-extract-text': self.api_pdf_extract_text,
            '/api/pdf-watermark': self.api_pdf_watermark,
            '/api/pdf-sign': self.api_pdf_sign,
            '/api/pdf-encrypt': self.api_pdf_encrypt,
            '/api/pdf-compress': self.api_pdf_compress,
        }
        
        handler = api_map.get(path)
        if handler:
            handler(data)
        else:
            self.send_json({'error': 'Unknown API'}, 404)

    def send_json(self, data, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

    def send_sse(self):
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream; charset=utf-8')
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()

    def sse_send(self, data):
        """发送SSE事件"""
        try:
            msg = f'data: {json.dumps(data, ensure_ascii=False)}\n\n'
            self.wfile.write(msg.encode('utf-8'))
            self.wfile.flush()
        except:
            pass

    # ========== 文件/文件夹操作 ==========
    
    def api_select_folder(self, data):
        initial = data.get('initialDir', os.path.expanduser('~'))
        ps_cmd = (
            '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; '
            'Add-Type -AssemblyName System.Windows.Forms; '
            '$d = New-Object System.Windows.Forms.FolderBrowserDialog; '
            '$d.Description = "Select save location"; '
            f'$d.SelectedPath = "{initial}"; '
            '$d.ShowNewFolderButton = $true; '
            'if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { $d.SelectedPath }'
        )
        try:
            result = subprocess.run(
                ['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps_cmd],
                capture_output=True, text=True, timeout=30, encoding='utf-8'
            )
            folder = result.stdout.strip()
            self.send_json({'path': folder, 'cancelled': not folder})
        except Exception as e:
            self.send_json({'path': '', 'cancelled': True, 'error': str(e)})

    def api_select_file(self, data):
        """选择文件对话框"""
        file_type = data.get('type', '*.*')
        ps_cmd = (
            '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; '
            'Add-Type -AssemblyName System.Windows.Forms; '
            '$d = New-Object System.Windows.Forms.OpenFileDialog; '
            f'$d.Filter = "Files|{file_type}"; '
            'if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { $d.FileName }'
        )
        try:
            result = subprocess.run(
                ['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps_cmd],
                capture_output=True, text=True, timeout=30, encoding='utf-8'
            )
            filepath = result.stdout.strip()
            self.send_json({'path': filepath, 'cancelled': not filepath})
        except Exception as e:
            self.send_json({'path': '', 'cancelled': True, 'error': str(e)})

    def api_open_folder(self, data):
        folder = data.get('path', DOWNLOADS)
        if os.path.exists(folder):
            subprocess.Popen(['explorer', folder])
        self.send_json({'success': True, 'path': folder})

    # ========== 视频工具 ==========

    def api_download_video(self, data):
        url = data.get('url', '').strip()
        output = data.get('outputPath', '').strip() or DOWNLOADS
        
        if not url:
            self.send_json({'error': 'Please enter video URL'}, 400)
            return
        
        os.makedirs(output, exist_ok=True)
        output_file = os.path.join(output, '%(title)s.%(ext)s').replace('\\', '/')
        
        if not HAS_YTDLP:
            self.send_json({'error': 'yt-dlp not found'}, 500)
            return
        
        args = [
            YT_DLP if os.path.exists(YT_DLP) else 'yt-dlp',
            url,
            '-o', output_file,
            '--no-playlist',
            '--newline',
            '--no-warnings',
            '--add-header', 'Referer:https://www.bilibili.com/',
            '--add-header', 'User-Agent:Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        ]
        
        env = dict(os.environ)
        env['PATH'] = RESOURCES + ';' + env.get('PATH', '')
        env['TEMP'] = TEMP
        env['TMP'] = TEMP
        
        print(f'\n  [Download] URL: {url}')
        print(f'  [Download] Save to: {output}')
        
        self.send_sse()
        self.wfile.flush()
        
        def run_download():
            try:
                proc = subprocess.Popen(
                    args, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                    env=env, cwd=TEMP
                )
                
                for line in proc.stdout:
                    try:
                        text = line.decode('latin1').strip()
                        match = re.search(r'\[download\]\s+(\d+\.?\d*)%', text)
                        if match:
                            percent = float(match.group(1))
                            self.sse_send({'percent': percent, 'status': 'downloading'})
                    except:
                        pass
                
                proc.wait()
                
                if proc.returncode == 0:
                    self.sse_send({'percent': 100, 'status': 'done', 'message': 'Download complete!', 'outputPath': output})
                else:
                    stderr = proc.stderr.read().decode('latin1', errors='replace')
                    self.sse_send({'percent': 0, 'status': 'error', 'message': f'Failed: {stderr[-200:]}'})
            except Exception as e:
                self.sse_send({'percent': 0, 'status': 'error', 'message': str(e)})
        
        threading.Thread(target=run_download, daemon=True).start()

    def api_extract_subtitle(self, data):
        """提取视频字幕"""
        filepath = data.get('file', '').strip()
        fmt = data.get('format', 'srt')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        if not HAS_FFMPEG:
            self.send_json({'error': 'FFmpeg not found'}, 500)
            return
        
        try:
            output_name = os.path.splitext(os.path.basename(filepath))[0] + f'.{fmt}'
            output_path = get_unique_path(DOWNLOADS, output_name)
            
            # 使用FFmpeg提取字幕
            args = [FFMPEG if os.path.exists(FFMPEG) else 'ffmpeg', '-i', filepath, '-map', '0:s:0', output_path]
            result = subprocess.run(args, capture_output=True, text=True)
            
            if os.path.exists(output_path):
                self.send_json({'success': True, 'path': output_path, 'message': 'Subtitle extracted'})
            else:
                # 如果没有字幕流，返回提示
                self.send_json({'success': False, 'message': 'No subtitle stream found in video'})
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_speech_to_text(self, data):
        """语音转文字（使用FFmpeg提取音频 + 本地Whisper或提示用户）"""
        filepath = data.get('file', '').strip()
        lang = data.get('language', 'zh')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        # 语音转文字需要Whisper模型，这里返回提示
        self.send_json({
            'success': False,
            'message': '语音转文字需要安装Whisper模型。请先安装: pip install openai-whisper',
            'note': '或使用在线服务如百度语音、讯飞等进行识别'
        })

    def api_extract_frames(self, data):
        """提取视频帧"""
        filepath = data.get('file', '').strip()
        mode = data.get('mode', 'interval')
        interval = data.get('interval', 5)
        fmt = data.get('format', 'jpg')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        if not HAS_FFMPEG:
            self.send_json({'error': 'FFmpeg not found'}, 500)
            return
        
        try:
            # 创建输出目录
            video_name = os.path.splitext(os.path.basename(filepath))[0]
            output_dir = os.path.join(DOWNLOADS, f'{video_name}_frames')
            os.makedirs(output_dir, exist_ok=True)
            
            ffmpeg_path = FFMPEG if os.path.exists(FFMPEG) else 'ffmpeg'
            
            if mode == 'interval':
                # 按时间间隔提取
                args = [
                    ffmpeg_path, '-i', filepath,
                    '-vf', f'fps=1/{interval}',
                    '-q:v', '2',
                    os.path.join(output_dir, f'frame_%04d.{fmt}')
                ]
            else:
                # 关键帧提取
                args = [
                    ffmpeg_path, '-i', filepath,
                    '-vf', 'select=eq(pict_type\,I)',
                    '-vsync', 'vfr',
                    '-q:v', '2',
                    os.path.join(output_dir, f'keyframe_%04d.{fmt}')
                ]
            
            result = subprocess.run(args, capture_output=True, text=True)
            
            # 统计提取的帧数
            frames = [f for f in os.listdir(output_dir) if f.endswith(f'.{fmt}')]
            
            self.send_json({
                'success': True,
                'path': output_dir,
                'count': len(frames),
                'message': f'Extracted {len(frames)} frames'
            })
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    # ========== 图片工具 ==========

    def api_ocr(self, data):
        """OCR文字识别"""
        filepath = data.get('file', '').strip()
        lang = data.get('language', 'chi_sim+eng')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        # 检查Tesseract
        try:
            result = subprocess.run(['tesseract', '--version'], capture_output=True, text=True)
            has_tesseract = True
        except:
            has_tesseract = False
        
        if not has_tesseract:
            self.send_json({
                'success': False,
                'message': 'OCR需要安装Tesseract。请从 https://github.com/UB-Mannheim/tesseract/wiki 下载安装',
                'note': '安装后确保tesseract在系统PATH中'
            })
            return
        
        try:
            output_base = os.path.join(TEMP, 'ocr_result')
            args = ['tesseract', filepath, output_base, '-l', lang]
            subprocess.run(args, capture_output=True, text=True)
            
            # 读取结果
            result_file = output_base + '.txt'
            if os.path.exists(result_file):
                with open(result_file, 'r', encoding='utf-8') as f:
                    text = f.read()
                os.remove(result_file)
                self.send_json({'success': True, 'text': text})
            else:
                self.send_json({'success': False, 'text': 'Recognition failed'})
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_image_crop(self, data):
        """图片裁剪"""
        filepath = data.get('file', '').strip()
        ratio = data.get('ratio', 'free')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        if not HAS_FFMPEG:
            self.send_json({'error': 'FFmpeg not found'}, 500)
            return
        
        try:
            ext = os.path.splitext(filepath)[1]
            output_name = os.path.splitext(os.path.basename(filepath))[0] + '_cropped' + ext
            output_path = get_unique_path(DOWNLOADS, output_name)
            
            # 使用FFmpeg裁剪（这里简化处理，实际应该根据用户选择的区域）
            # 默认裁剪中心区域
            ffmpeg_path = FFMPEG if os.path.exists(FFMPEG) else 'ffmpeg'
            args = [ffmpeg_path, '-i', filepath, '-vf', 'crop=iw*0.8:ih*0.8', '-y', output_path]
            subprocess.run(args, capture_output=True, text=True)
            
            if os.path.exists(output_path):
                self.send_json({'success': True, 'path': output_path, 'message': 'Image cropped'})
            else:
                self.send_json({'error': 'Crop failed'}, 500)
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_image_compress(self, data):
        """图片压缩"""
        filepath = data.get('file', '').strip()
        quality = data.get('quality', 85)
        fmt = data.get('format', 'original')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        if not HAS_FFMPEG:
            self.send_json({'error': 'FFmpeg not found'}, 500)
            return
        
        try:
            original_size = os.path.getsize(filepath)
            
            if fmt == 'original':
                ext = os.path.splitext(filepath)[1]
            else:
                ext = f'.{fmt}'
            
            output_name = os.path.splitext(os.path.basename(filepath))[0] + '_compressed' + ext
            output_path = get_unique_path(DOWNLOADS, output_name)
            
            ffmpeg_path = FFMPEG if os.path.exists(FMPEG) else 'ffmpeg'
            args = [ffmpeg_path, '-i', filepath, '-q:v', str(int((100-quality)/10)), '-y', output_path]
            subprocess.run(args, capture_output=True, text=True)
            
            if os.path.exists(output_path):
                new_size = os.path.getsize(output_path)
                self.send_json({
                    'success': True,
                    'path': output_path,
                    'originalSize': original_size,
                    'compressedSize': new_size,
                    'ratio': round((1 - new_size/original_size) * 100, 1) if original_size > 0 else 0
                })
            else:
                self.send_json({'error': 'Compression failed'}, 500)
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_image_convert(self, data):
        """图片格式转换"""
        filepath = data.get('file', '').strip()
        target_fmt = data.get('format', 'jpg')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        if not HAS_FFMPEG:
            self.send_json({'error': 'FFmpeg not found'}, 500)
            return
        
        try:
            output_name = os.path.splitext(os.path.basename(filepath))[0] + f'.{target_fmt}'
            output_path = get_unique_path(DOWNLOADS, output_name)
            
            ffmpeg_path = FFMPEG if os.path.exists(FFMPEG) else 'ffmpeg'
            args = [ffmpeg_path, '-i', filepath, '-y', output_path]
            subprocess.run(args, capture_output=True, text=True)
            
            if os.path.exists(output_path):
                self.send_json({'success': True, 'path': output_path, 'message': f'Converted to {target_fmt}'})
            else:
                self.send_json({'error': 'Conversion failed'}, 500)
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_image_resize(self, data):
        """图片缩放"""
        filepath = data.get('file', '').strip()
        mode = data.get('mode', 'percent')
        scale = data.get('scale', 100)
        width = data.get('width')
        height = data.get('height')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        if not HAS_FFMPEG:
            self.send_json({'error': 'FFmpeg not found'}, 500)
            return
        
        try:
            ext = os.path.splitext(filepath)[1]
            output_name = os.path.splitext(os.path.basename(filepath))[0] + '_resized' + ext
            output_path = get_unique_path(DOWNLOADS, output_name)
            
            ffmpeg_path = FFMPEG if os.path.exists(FFMPEG) else 'ffmpeg'
            
            if mode == 'percent':
                scale_factor = scale / 100
                args = [ffmpeg_path, '-i', filepath, '-vf', f'scale=iw*{scale_factor}:ih*{scale_factor}', '-y', output_path]
            else:
                args = [ffmpeg_path, '-i', filepath, '-vf', f'scale={width}:{height}', '-y', output_path]
            
            subprocess.run(args, capture_output=True, text=True)
            
            if os.path.exists(output_path):
                self.send_json({'success': True, 'path': output_path, 'message': 'Image resized'})
            else:
                self.send_json({'error': 'Resize failed'}, 500)
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    # ========== PDF工具 ==========

    def api_pdf_merge(self, data):
        """合并PDF"""
        files = data.get('files', [])
        
        if not files or len(files) < 2:
            self.send_json({'error': 'Please select at least 2 PDF files'}, 400)
            return
        
        try:
            # 使用PyPDF2或pikepdf
            try:
                from pikepdf import Pdf, PdfImage
            except:
                try:
                    from PyPDF2 import PdfMerger
                except:
                    self.send_json({
                        'success': False,
                        'message': 'PDF处理需要安装依赖: pip install pikepdf 或 pip install PyPDF2'
                    })
                    return
            
            output_name = 'merged_' + datetime.now().strftime('%Y%m%d_%H%M%S') + '.pdf'
            output_path = get_unique_path(DOWNLOADS, output_name)
            
            # 尝试使用pikepdf
            try:
                from pikepdf import Pdf
                merged = Pdf.new()
                for file in files:
                    if os.path.exists(file):
                        src = Pdf.open(file)
                        merged.pages.extend(src.pages)
                merged.save(output_path)
            except:
                # 回退到PyPDF2
                from PyPDF2 import PdfMerger
                merger = PdfMerger()
                for file in files:
                    if os.path.exists(file):
                        merger.append(file)
                merger.write(output_path)
                merger.close()
            
            self.send_json({'success': True, 'path': output_path, 'message': f'Merged {len(files)} PDFs'})
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_pdf_split(self, data):
        """拆分PDF"""
        filepath = data.get('file', '').strip()
        mode = data.get('mode', 'single')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        try:
            output_dir = os.path.join(DOWNLOADS, 'split_pdfs')
            os.makedirs(output_dir, exist_ok=True)
            
            try:
                from pikepdf import Pdf
            except:
                self.send_json({
                    'success': False,
                    'message': 'PDF处理需要安装依赖: pip install pikepdf'
                })
                return
            
            pdf = Pdf.open(filepath)
            base_name = os.path.splitext(os.path.basename(filepath))[0]
            
            for i, page in enumerate(pdf.pages):
                new_pdf = Pdf.new()
                new_pdf.pages.append(page)
                output_path = os.path.join(output_dir, f'{base_name}_page_{i+1}.pdf')
                new_pdf.save(output_path)
            
            self.send_json({
                'success': True,
                'path': output_dir,
                'count': len(pdf.pages),
                'message': f'Split into {len(pdf.pages)} pages'
            })
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_pdf_extract_text(self, data):
        """提取PDF文本"""
        filepath = data.get('file', '').strip()
        pages = data.get('pages', '')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        try:
            try:
                import fitz  # PyMuPDF
            except:
                self.send_json({
                    'success': False,
                    'message': 'PDF文本提取需要安装依赖: pip install PyMuPDF'
                })
                return
            
            doc = fitz.open(filepath)
            text = ''
            
            for page in doc:
                text += page.get_text()
            
            self.send_json({'success': True, 'text': text})
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_pdf_watermark(self, data):
        """添加PDF水印"""
        filepath = data.get('file', '').strip()
        wm_type = data.get('type', 'text')
        text = data.get('text', '')
        position = data.get('position', 'center')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        try:
            try:
                import fitz
            except:
                self.send_json({
                    'success': False,
                    'message': 'PDF水印需要安装依赖: pip install PyMuPDF'
                })
                return
            
            doc = fitz.open(filepath)
            
            for page in doc:
                if wm_type == 'text' and text:
                    # 添加文字水印
                    rect = page.rect
                    text_point = fitz.Point(rect.width/2, rect.height/2)
                    page.insert_text(text_point, text, fontsize=40, color=(0.5, 0.5, 0.5), rotate=45)
            
            output_name = os.path.splitext(os.path.basename(filepath))[0] + '_watermarked.pdf'
            output_path = get_unique_path(DOWNLOADS, output_name)
            doc.save(output_path)
            doc.close()
            
            self.send_json({'success': True, 'path': output_path, 'message': 'Watermark added'})
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_pdf_sign(self, data):
        """PDF签名"""
        filepath = data.get('file', '').strip()
        sign_type = data.get('type', 'draw')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        # 签名功能需要更复杂的实现，这里返回提示
        self.send_json({
            'success': False,
            'message': 'PDF签名功能需要安装PyMuPDF和数字证书支持',
            'note': '请安装: pip install PyMuPDF'
        })

    def api_pdf_encrypt(self, data):
        """PDF加密"""
        filepath = data.get('file', '').strip()
        password = data.get('password', '')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        try:
            try:
                from pikepdf import Pdf
            except:
                self.send_json({
                    'success': False,
                    'message': 'PDF加密需要安装依赖: pip install pikepdf'
                })
                return
            
            pdf = Pdf.open(filepath)
            
            output_name = os.path.splitext(os.path.basename(filepath))[0] + '_encrypted.pdf'
            output_path = get_unique_path(DOWNLOADS, output_name)
            
            if password:
                pdf.save(output_path, encryption=pikepdf.Encryption(owner=password, user=password, R=4))
            else:
                pdf.save(output_path)
            
            self.send_json({'success': True, 'path': output_path, 'message': 'PDF encrypted'})
        except Exception as e:
            self.send_json({'error': str(e)}, 500)

    def api_pdf_compress(self, data):
        """PDF压缩"""
        filepath = data.get('file', '').strip()
        level = data.get('level', 'medium')
        
        if not filepath or not os.path.exists(filepath):
            self.send_json({'error': 'File not found'}, 400)
            return
        
        try:
            original_size = os.path.getsize(filepath)
            
            try:
                import fitz
            except:
                self.send_json({
                    'success': False,
                    'message': 'PDF压缩需要安装依赖: pip install PyMuPDF'
                })
                return
            
            doc = fitz.open(filepath)
            
            # 压缩图片
            for page in doc:
                images = page.get_images()
                for img_index, img in enumerate(images):
                    xref = img[0]
                    pix = fitz.Pixmap(doc, xref)
                    if pix.n > 4:
                        pix = fitz.Pixmap(fitz.csRGB, pix)
                    # 压缩质量
                    quality = 50 if level == 'high' else (75 if level == 'medium' else 90)
                    # 这里简化处理，实际应该替换图片
            
            output_name = os.path.splitext(os.path.basename(filepath))[0] + '_compressed.pdf'
            output_path = get_unique_path(DOWNLOADS, output_name)
            
            # 使用垃圾回收和压缩保存
            doc.save(output_path, garbage=4, deflate=True)
            doc.close()
            
            new_size = os.path.getsize(output_path)
            
            self.send_json({
                'success': True,
                'path': output_path,
                'originalSize': original_size,
                'compressedSize': new_size,
                'ratio': round((1 - new_size/original_size) * 100, 1) if original_size > 0 else 0
            })
        except Exception as e:
            self.send_json({'error': str(e)}, 500)


def main():
    print()
    print('  ========================================')
    print('    Office Toolkit - 完整办公工具箱 v2.0')
    print('  ========================================')
    print()
    print(f'  服务器: http://localhost:{PORT}')
    print(f'  下载目录: {DOWNLOADS}')
    print()
    print('  可用工具:')
    print(f'    - FFmpeg: {"✓" if HAS_FFMPEG else "✗"}')
    print(f'    - yt-dlp: {"✓" if HAS_YTDLP else "✗"}')
    print()
    print('  按 Ctrl+C 停止服务器')
    print()
    
    # 打开浏览器
    threading.Timer(1.5, lambda: webbrowser.open(f'http://localhost:{PORT}')).start()
    
    with socketserver.TCPServer(("", PORT), ToolkitHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\n  服务器已停止.')
            httpd.server_close()

if __name__ == '__main__':
    main()
