@echo off
chcp 936 >nul
title Office Toolkit
color 0A

echo.
echo  ========================================
echo     Office Toolkit - Video Downloader
echo  ========================================
echo.

cd /d "%~dp0"

echo [OK] Starting server...
echo.

start http://localhost:8899

python app.py

pause
