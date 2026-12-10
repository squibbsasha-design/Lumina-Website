@echo off
setlocal
title Lumina startup
cd /d "%~dp0"
node scripts\start-lumina.mjs
if errorlevel 1 (
  echo.
  echo Lumina could not start. Read the error above and logs in the logs folder.
  pause
)
