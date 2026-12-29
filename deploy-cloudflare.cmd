@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

if exist cloudflare.env.cmd call cloudflare.env.cmd

if "%CLOUDFLARE_API_TOKEN%"=="" (
  echo 未设置 CLOUDFLARE_API_TOKEN。复制 cloudflare.env.example.cmd 为 cloudflare.env.cmd 并填入 Token 和 Account ID。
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

echo [3/3] 部署到 Cloudflare Workers...
call npx cf deploy --prebuilt
if errorlevel 1 (
  echo.
  echo 部署失败。检查 Token 权限（Workers 与 D1）、Account ID 和网络。
  exit /b 1
)

echo.
echo 部署完成。自定义域尚未在 cloudflare.config.ts 中配置时，先访问 workers.dev 地址验证。
endlocal