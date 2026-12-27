@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
echo Install Node.js 22 or later, then reopen this launcher.
pause
exit /b 1
)
set "HOST=127.0.0.1"
choice /m "Allow other devices on a trusted private network to join"
if errorlevel 2 goto local
set "HOST=0.0.0.0"
:local
node server.mjs
pause
