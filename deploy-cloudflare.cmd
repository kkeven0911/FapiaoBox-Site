@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

if exist cloudflare.env.cmd call cloudflare.env.cmd

set SKIP_CF=0
if "%CLOUDFLARE_API_TOKEN%"=="" (
  echo 未设置 CLOUDFLARE_API_TOKEN，将使用已登录的 wrangler OAuth 部署。
  set SKIP_CF=1
)

echo [1/3] 检查依赖...
if not exist node_modules (
  call npm install
  if errorlevel 1 exit /b 1
)

echo [2/3] 构建站点...
call npm run build
if errorlevel 1 exit /b 1

echo [3/3] 部署到 Cloudflare Workers...
if "%SKIP_CF%"=="1" (
  node scripts/deploy-worker.mjs
  if errorlevel 1 (
    echo.
    echo 部署失败。检查 wrangler 登录状态和网络。
    exit /b 1
  )
) else (
  call npx cf deploy --prebuilt
  if errorlevel 1 (
    echo.
    echo cf deploy 失败，尝试使用已登录的 wrangler OAuth...
    node scripts/deploy-worker.mjs
    if errorlevel 1 (
      echo.
      echo 部署失败。检查 Cloudflare 登录状态、Token 权限和网络。
      exit /b 1
    )
  )
)

echo.
echo 部署完成。自定义域尚未在 cloudflare.config.ts 中配置时，先访问 workers.dev 地址验证。
endlocal