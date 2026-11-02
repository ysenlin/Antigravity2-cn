@echo off
chcp 65001 >nul
:: ========================================================
:: Antigravity 2.14.0 (2.x) Chinese Localization Tool
:: ========================================================
title Antigravity HanHua Tool

echo.
echo [1/2] Injecting Localization Core...
cd /d "%~dp0"
node localization_engine.js %*
if %errorlevel% neq 0 (
    echo ERROR: node.js failed. Make sure Node.js is installed and rerun this script as administrator.
    pause
    exit /b 1
)

echo.
echo [2/2] Injection Complete!
echo.
echo [Note] Please manually restart Antigravity.
echo.
pause
