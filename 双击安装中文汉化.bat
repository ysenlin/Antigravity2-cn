@echo off
chcp 65001 >nul
:: ========================================================
:: Antigravity 2.13.0 (2.x) Chinese Localization Tool
:: ========================================================
title Antigravity HanHua Tool

echo.
echo [1/3] Detecting and closing Antigravity process...
taskkill /f /im Antigravity.exe /t >nul 2>nul
timeout /t 2 /nobreak >nul

echo.
echo [2/3] Injecting Localization Core...
cd /d "%~dp0"
node localization_engine.js %*
if %errorlevel% neq 0 (
    echo ERROR: node.js failed. Make sure Node.js is installed and rerun this script as administrator.
    pause
    exit /b 1
)

echo.
echo [3/3] Injection Complete!
echo.
echo [Note] Please manually restart Antigravity.
echo.
pause
