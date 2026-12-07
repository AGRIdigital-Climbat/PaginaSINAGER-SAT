@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"
title SINAGER-SAT - Desarrollo
echo ========================================
echo   SINAGER-SAT - Servidor de Desarrollo
echo ========================================
echo.

rem Uso:
rem   iniciar.bat            -> expone en localhost y en la red (todas las IPs)
rem   iniciar.bat 192.168.X.X -> ademas fija esa IP compartida como host

set "HOST=%~1"
if "%HOST%"=="" set "HOST=0.0.0.0"

echo [Local]   http://localhost:5173
echo [Local]   http://127.0.0.1:5173
echo.
echo [Red]     IP(s) de esta PC para abrir desde otra computadora:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
  for /f "tokens=*" %%b in ("%%a") do echo           http://%%b:5173
)
echo.
if /i not "%HOST%"=="0.0.0.0" (
  echo [Compartida] Host indicado: http://%HOST%:5173
  echo.
)
echo Nota: la otra computadora debe estar en la misma red.
echo       Si no carga, permite el puerto 5173 en el Firewall de Windows.
echo ----------------------------------------
echo.

call npm run dev -- --host %HOST%
pause
