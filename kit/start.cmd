@echo off
rem Which Door: double-click to start the game on this laptop and on the home Wi-Fi.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install it from nodejs.org, or open index.html directly ^(the phone link will not be available^).
  pause
  exit /b 1
)
start "" http://localhost:8000/
node server.mjs 8000
pause
