@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

call deploy-cloudflare.cmd
if errorlevel 1 exit /b 1

echo.
echo GitCode 镜像暂缓（新仓库被平台判定 404）。恢复后取消下面一行注释：
REM call deploy-gitcode.cmd

echo.
echo Cloudflare 已处理。
endlocal
