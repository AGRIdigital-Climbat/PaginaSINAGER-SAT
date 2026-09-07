@echo off
title SINAGER-SAT - Estacion de Firma (Jacobitus)
echo ========================================
echo   SINAGER-SAT - Estacion de Firma
echo   Firma digital con Jacobitus Escritorio
echo ========================================
echo.
if not exist "dist\index.html" (
    echo No se encontro el build en dist\. Ejecutando npm run build...
    call npm run build
    if errorlevel 1 (
        echo.
        echo ERROR: el build fallo. Revise la consola.
        pause
        exit /b 1
    )
)
node server.js
pause