@echo off
title Taller Pablito el Mecanico - Local Server
cd /d "%~dp0"

echo ==================================================
echo   Starting Taller Pablito el Mecanico Web App...
echo ==================================================
echo.

if not exist ".env" (
  if exist ".env.example" (
    echo Creating .env from .env.example...
    copy ".env.example" ".env" >nul
  )
)

if not exist "node_modules" (
  echo Installing dependencies (first run)...
  call npm.cmd install
)

if not exist "prisma\dev.db" (
  echo Initializing local SQLite database and seeding demo data...
  call npx.cmd prisma db push
  call npm.cmd run db:seed
)

echo Opening http://localhost:3000 in your browser...
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:3000"

call npm.cmd run dev
pause
