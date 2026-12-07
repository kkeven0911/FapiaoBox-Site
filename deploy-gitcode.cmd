@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  echo 当前目录还不是 git 仓库。
  echo 请先按 README 的「首次部署」初始化仓库并添加 origin。
  pause
  exit /b 1
)

echo [1/2] 构建站点...
call npm run build
if errorlevel 1 exit /b 1

echo [2/2] 推送到 GitCode...
git add -A
git commit -m "deploy: update site" >nul 2>nul
git remote get-url gitcode >nul 2>nul
if errorlevel 1 (
  set REMOTE=origin
) else (
  set REMOTE=gitcode
)
git push %REMOTE% main
if errorlevel 1 (
  echo.
  echo 推送失败。检查 remote 是否是 GitCode 的 FapiaoBox-Site 仓库。
  pause
  exit /b 1
)

echo.
echo 已推送。GitCode Pages 若已配置为 npm run build / dist，会自动构建。
echo 访问：https://gitcode.host/ssssss33/FapiaoBox-Site
endlocal
