@echo off
title Liga Thru Ages - build the Windows exe
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js is not installed. Get the LTS version from https://nodejs.org/ , install it, then run this file again.
  start https://nodejs.org/
  pause & exit /b 1
)
echo Installing what the app needs (first time takes a few minutes)...
call npm install || (echo npm install failed. & pause & exit /b 1)
echo Building the installer and the portable exe...
call npm run dist || (echo The build failed. & pause & exit /b 1)
echo.
echo Done. In the dist folder:
echo   LigaThruAges-Setup-*.exe     installs the game with a desktop and Start menu shortcut
echo   LigaThruAges-Portable-*.exe  runs without installing (keep it anywhere)
start "" "%~dp0dist"
pause
