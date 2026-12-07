@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

node scripts/upload-r2.mjs
if errorlevel 1 (
  echo.
  echo 上传失败。检查 r2-credentials.json 和 desk/release 下的安装包。
  pause
  exit /b 1
)

echo.
echo 官网直链已更新。
pause
