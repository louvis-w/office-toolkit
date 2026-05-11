// Office Toolkit - 视频下载工具服务器
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec, spawn } = require('child_process');

const PORT = 8899;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

// ===== 服务器 =====
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  
  if (url.pathname.startsWith('/api/')) {
    return handleApi(req, res, url);
  }
  
  // 静态文件
  let filePath = path.join(ROOT, 'public', url.pathname === '/' ? 'index.html' : url.pathname);
  if (!fs.existsSync(filePath)) filePath = path.join(ROOT, 'public', 'index.html');
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
  fs.createReadStream(filePath).pipe(res);
});

// ===== API 处理 =====
async function handleApi(req, res, url) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  const body = await readBody(req);
  let data = {};
  try { data = JSON.parse(body || '{}'); } catch (e) {}
  
  try {
    switch (url.pathname) {
      case '/api/select-folder':
        return handleSelectFolder(res, data);
      case '/api/download-video':
        return await handleDownloadVideo(res, data);
      case '/api/open-folder':
        return handleOpenFolder(res, data);
      default:
        return json(res, { error: '未知接口' }, 404);
    }
  } catch (e) {
    console.error('[错误]', e);
    if (!res.headersSent) {
      return json(res, { error: e.message }, 500);
    }
  }
}

// ===== 工具函数 =====
function readBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => resolve(body));
  });
}

function json(res, data, status = 200) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.writeHead(status);
  res.end(JSON.stringify(data));
}

// ===== 文件夹选择 =====
function handleSelectFolder(res, data) {
  const initialDir = data.initialDir || path.join(os.homedir(), 'Desktop');
  const ps = `
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    Add-Type -AssemblyName System.Windows.Forms
    $d = New-Object System.Windows.Forms.FolderBrowserDialog
    $d.Description = '选择保存位置'
    $d.SelectedPath = '${initialDir.replace(/'/g, "''")}'
    $d.ShowNewFolderButton = $true
    if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { $d.SelectedPath }
  `.replace(/\n/g, '; ');
  
  exec(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${ps}"`, { encoding: 'utf8' }, (err, stdout) => {
    if (err) {
      return json(res, { path: '', cancelled: true });
    }
    const p = stdout.trim().replace(/\r?\n/g, '');
    json(res, { path: p || '', cancelled: !p });
  });
}

// ===== 打开文件夹 =====
function handleOpenFolder(res, data) {
  const folderPath = data.path || path.join(os.homedir(), 'Downloads');
  exec(`explorer "${folderPath}"`, (err) => {
    json(res, { success: !err, path: folderPath });
  });
}

// ===== 视频下载 =====
async function handleDownloadVideo(res, data) {
  const { url, outputPath } = data;
  
  if (!url) {
    return json(res, { error: '请输入视频链接' }, 400);
  }
  
  let output = outputPath ? outputPath.trim() : '';
  if (!output) {
    output = path.join(os.homedir(), 'Downloads');
  }
  
  // 确保目录存在
  if (!fs.existsSync(output)) {
    try {
      fs.mkdirSync(output, { recursive: true });
    } catch (e) {
      return json(res, { error: '无法创建目录: ' + e.message }, 500);
    }
  }
  
  const outputFile = path.join(output, '%(title)s.%(ext)s').replace(/\\/g, '/');
  const ytDlp = path.join(ROOT, 'resources', 'bin', 'yt-dlp.exe');
  const tempDir = path.join(ROOT, 'temp');
  const ffmpegDir = path.join(ROOT, 'resources', 'bin');
  
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }
  
  const args = [
    url,
    '-o', outputFile,
    '--no-playlist',
    '--newline',
    '--no-warnings',
    '--add-header', 'Referer:https://www.bilibili.com/',
    '--add-header', 'User-Agent:Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  ];
  
  console.log('[下载] URL:', url);
  console.log('[下载] 保存到:', output);
  
  // 设置 SSE 响应头
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });
  
  const proc = spawn(ytDlp, args, {
    cwd: tempDir,
    env: { ...process.env, PATH: ffmpegDir + ';' + process.env.PATH, TEMP: tempDir, TMP: tempDir }
  });
  
  proc.stdout.on('data', (chunk) => {
    const text = chunk.toString('latin1');
    const match = text.match(/\[download\]\s+(\d+\.?\d*)%/);
    if (match) {
      res.write(`data: ${JSON.stringify({ percent: parseFloat(match[1]), status: 'downloading' })}\n\n`);
    }
  });
  
  proc.stderr.on('data', (chunk) => {
    console.error('[yt-dlp]', chunk.toString('latin1').trim());
  });
  
  proc.on('error', (err) => {
    console.error('[错误]', err);
    res.write(`data: ${JSON.stringify({ percent: 0, status: 'error', message: err.message })}\n\n`);
    res.end();
  });
  
  proc.on('close', (code) => {
    if (code === 0) {
      // 查找下载的文件
      const files = fs.readdirSync(output).filter(f => f.endsWith('.mp4') || f.endsWith('.mkv') || f.endsWith('.webm'));
      const latestFile = files.length > 0 ? path.join(output, files[files.length - 1]) : output;
      
      res.write(`data: ${JSON.stringify({ 
        percent: 100, 
        status: 'done', 
        message: '下载完成！',
        filePath: latestFile
      })}\n\n`);
    } else {
      res.write(`data: ${JSON.stringify({ 
        percent: 0, 
        status: 'error', 
        message: '下载失败，退出码: ' + code 
      })}\n\n`);
    }
    res.end();
  });
}

// ===== 启动服务器 =====
server.listen(PORT, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════════════════╗');
  console.log('  ║           Office Toolkit - 视频下载工具                  ║');
  console.log('  ╠══════════════════════════════════════════════════════════╣');
  console.log('  ║                                                          ║');
  console.log('  ║   服务器已启动！                                         ║');
  console.log('  ║                                                          ║');
  console.log('  ║   打开浏览器访问: http://localhost:' + PORT + '              ║');
  console.log('  ║                                                          ║');
  console.log('  ║   按 Ctrl+C 停止服务器                                   ║');
  console.log('  ╚══════════════════════════════════════════════════════════╝');
  console.log('');
  
  // 自动打开浏览器
  const { exec: execOpen } = require('child_process');
  execOpen(`start http://localhost:${PORT}`);
});
