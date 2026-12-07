@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo [1/3] 检查依赖...
if not exist node_modules (
  call npm install
  if errorlevel 1 exit /b 1
)

echo [2/3] 构建站点...
call npm run build
if errorlevel 1 exit /b 1

echo [3/3] 部署到 Cloudflare Pages...
npx wrangler pages project create fapiaobox --production-branch main >nul 2>nul
npx wrangler pages deploy dist --project-name fapiaobox --branch main --commit-dirty=true
if errorlevel 1 (
  echo.
  echo 部署失败。第一次请先运行 login-cloudflare.cmd 完成浏览器授权。
  exit /b 1
)

echo.
echo 部署完成。打开 https://fapiaobox.download 检查。
endlocal
