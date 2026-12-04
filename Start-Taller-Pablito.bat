@echo off
chcp 65001 >nul
title Taller Pablito el Mecanico - Local Server
cd /d "%~dp0"
echo ==================================================
echo   Starting Taller Pablito el Mecanico Web App...
echo ==================================================
echo.
if not exist ".env" if exist ".env.example" copy ".env.example" ".env" >nul
if not exist "node_modules" call npm.cmd install
if not exist "prisma\dev.db" (
  call npx.cmd prisma db push
  call npm.cmd run db:seed
)
echo Opening http://localhost:3000 in 4 seconds...
start "" cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:3000"
call npm.cmd run dev
echo.
echo Server stopped. Press any key to close...
pause >nul
