@echo off
title PIXEL TFT - Dau Truong Chan Ly Pixel
cd /d "%~dp0"
set "PORTABLE_NODE=%LOCALAPPDATA%\Programs\nodejs\node-v22.14.0-win-x64"
if exist "%PORTABLE_NODE%\node.exe" (
  set "PATH=%PORTABLE_NODE%;%PATH%"
)
echo Dang khoi dong PIXEL TFT tai http://localhost:5173 ...
start "" "http://localhost:5173"
call npm run dev -- --port 5173
pause
