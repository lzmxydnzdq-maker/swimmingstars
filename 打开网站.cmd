@echo off
cd /d "%~dp0"
if not exist "node_modules\.bin\vite.cmd" (
  echo 缺少项目依赖，请先在当前目录运行 pnpm install
  pause
  exit /b 1
)
start "" "http://127.0.0.1:5173/"
call "node_modules\.bin\vite.cmd" --host 127.0.0.1 --port 5173
