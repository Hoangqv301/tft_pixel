@echo off
title Build PIXEL TFT dist
cd /d "%~dp0"
set "PORTABLE_NODE=%LOCALAPPDATA%\Programs\nodejs\node-v22.14.0-win-x64"
if exist "%PORTABLE_NODE%\node.exe" (
  set "PATH=%PORTABLE_NODE%;%PATH%"
)
echo Dang build thu muc dist/ ...
call npm run build
echo XONG! Keo thu muc dist\ len https://app.netlify.com/drop de chia se cho ban be!
pause
