@echo off
chcp 65001 >nul
:: ========================================================
:: Antigravity 2.14.0 (2.x) Chinese Localization Restore Tool
:: ========================================================
title Antigravity Restore Tool

echo.
echo [1/3] Detecting and closing Antigravity process...
taskkill /f /im Antigravity.exe /t >nul 2>nul
timeout /t 2 /nobreak >nul

echo.
echo [2/3] Restoring Official Files...
cd /d "%~dp0"
node localization_engine.js --huifu %*
if %errorlevel% neq 0 (
    echo ERROR: node.js failed. Make sure Node.js is installed and rerun this script as administrator.
    pause
    exit /b 1
)

echo.
echo [3/3] Restoration Complete!
echo.
echo [Note] Antigravity has been restored to its original state.
echo.
pause
