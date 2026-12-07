@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

node scripts/configure-cloudflare.mjs
if errorlevel 1 (
  echo.
  echo 配置失败。检查 cloudflare.env.cmd 里的 Token / Account ID，以及 Token 权限。
  pause
  exit /b 1
)

echo.
echo 配置完成。打开 https://fapiaobox.download 检查。
pause
