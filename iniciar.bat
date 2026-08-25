@echo off
title SINAGER-SAT - Desarrollo
echo ========================================
echo   SINAGER-SAT - Iniciando servidor...
echo ========================================
echo.
cd /d "%~dp0"
call npm run dev
pause
