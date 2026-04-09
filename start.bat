@echo off
title Take 6!
cd /d "%~dp0"

echo Iniciando Take 6!...
echo.

where pnpm >nul 2>&1
if errorlevel 1 (
    echo pnpm nao encontrado. Instalando...
    npm install -g pnpm
)

if not exist "node_modules" (
    echo Instalando dependencias...
    pnpm install
    echo.
)

echo Servidor: http://localhost:3001
echo Cliente:  http://localhost:5173
echo.
echo Pressione Ctrl+C para encerrar.
echo.

pnpm dev
