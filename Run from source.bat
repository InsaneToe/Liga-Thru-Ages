@echo off
title Liga Thru Ages
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js LTS from https://nodejs.org/ first. & start https://nodejs.org/ & pause & exit /b 1)
if not exist node_modules\electron call npm install
call npm start
