@echo off
setlocal
cd /d "%~dp0"
set "EVERDWELL_NODE=node"
where node >nul 2>nul
if errorlevel 1 set "EVERDWELL_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
echo Admin: http://127.0.0.1:4194/admin/?demo=1#surveys
echo Website: http://127.0.0.1:4194/
echo Keep this window open while previewing.
"%EVERDWELL_NODE%" scripts\build.mjs || exit /b 1
"%EVERDWELL_NODE%" work\survey-preview.mjs
if errorlevel 1 pause
