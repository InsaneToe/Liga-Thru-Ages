@echo off
setlocal
title Liga Thru Ages - build the Windows exe
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto nonode

echo Installing what the app needs. The first time takes a few minutes...
call npm install
if errorlevel 1 goto failinstall

set CSC_IDENTITY_AUTO_DISCOVERY=false
if exist dist rmdir /s /q dist
echo.
echo Building the installer and the portable exe...
call npx electron-builder --win nsis portable > build-log.txt 2>&1
if not errorlevel 1 goto done

findstr /c:"symbolic link" /c:"required privilege" build-log.txt >nul
if errorlevel 1 goto failbuild
echo.
echo Windows would not let the build tool unpack its icon helper (it needs Developer Mode or admin rights).
echo Building again without it: the exe works the same, it just shows the standard Electron icon in Explorer.
call npx electron-builder --win nsis portable -c.win.signAndEditExecutable=false > build-log.txt 2>&1
if errorlevel 1 goto failbuild

:done
echo.
echo Done. In the dist folder:
echo   LigaThruAges-Setup-*.exe     installs the game with a desktop and Start menu shortcut
echo   LigaThruAges-Portable-*.exe  runs without installing, keep it anywhere
start "" "%~dp0dist"
pause
exit /b 0

:nonode
echo Node.js is not installed. Get the LTS version from https://nodejs.org/ then run this file again.
start https://nodejs.org/
pause
exit /b 1

:failinstall
echo.
echo npm install failed. Scroll up for the error.
pause
exit /b 1

:failbuild
echo.
echo The build failed. The last lines of the log:
echo ----------------------------------------------------------------
powershell -NoProfile -Command "Get-Content -Tail 25 'build-log.txt'"
echo ----------------------------------------------------------------
echo The full log is in build-log.txt in this folder. Send it to Claude.
pause
exit /b 1
