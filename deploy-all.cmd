@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

call deploy-cloudflare.cmd
if errorlevel 1 exit /b 1

echo.
call deploy-gitcode.cmd
if errorlevel 1 exit /b 1

echo.
echo 两个目标都已处理。
endlocal
