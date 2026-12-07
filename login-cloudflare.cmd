@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo 正在打开 Cloudflare 浏览器授权...
npx wrangler login
if errorlevel 1 exit /b 1

echo.
npx wrangler whoami
echo.
echo 授权完成后，双击 deploy-cloudflare.cmd 部署。
pause
