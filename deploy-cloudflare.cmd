@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

if exist cloudflare.env.cmd call cloudflare.env.cmd

if "%CLOUDFLARE_API_TOKEN%"=="" (
  echo 未设置 CLOUDFLARE_API_TOKEN。
  echo.
  echo 二选一：
  echo   1. 复制 cloudflare.env.example.cmd 为 cloudflare.env.cmd，填入 API Token 和 Account ID；
  echo   2. 在 Cloudflare 控制台用 Git 集成部署（Workers ^& Pages -^> Create -^> Pages）。
  echo.
  echo API Token 权限：Account - Cloudflare Pages: Edit；Zone - Zone: Read。
  exit /b 1
)

echo [1/3] 检查依赖...
if not exist node_modules (
  call npm install
  if errorlevel 1 exit /b 1
)

echo [2/3] 构建站点...
call npm run build
if errorlevel 1 exit /b 1

echo [3/3] 部署到 Cloudflare Pages...
node node_modules/wrangler/bin/wrangler.js pages project create fapiaobox --production-branch main >nul 2>nul
node node_modules/wrangler/bin/wrangler.js pages deploy dist --project-name fapiaobox --branch main --commit-dirty=true
if errorlevel 1 (
  echo.
  echo 部署失败。检查 Token 权限、Account ID 和网络。
  exit /b 1
)

echo.
echo 部署完成。打开 https://fapiaoxiazi.com 检查。
endlocal
