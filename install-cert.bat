@echo off
setlocal
title Install Lumina HTTPS certificate
rem Run this ONCE as Administrator to trust Lumina's local HTTPS certificate.
net session >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Please run this as Administrator (right-click - Run as administrator).
    pause
    exit /b 1
)
cd /d "%~dp0"
if not exist "certs\localhost.pem" node scripts\gen-cert.mjs
certutil -addstore -f "Root" "certs\localhost.pem"
echo.
echo Done. Fully close your browser, then run start.bat.
pause
