@echo off
echo.
echo  ==========================================
echo    MARJIN - Iniciando Backend
echo  ==========================================
echo.

cd /d "%~dp0backend"

echo  Verificando dependencias...
if not exist "node_modules" (
  echo  Instalando dependencias (solo la primera vez)...
  npm install
)

echo  Iniciando servidor en http://localhost:3001
echo  Presiona Ctrl+C para detener el servidor.
echo.

node server.js
