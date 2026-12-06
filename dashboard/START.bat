@echo off
REM One-click startup for the AI-OS unified server & dashboard environment

echo ======================================
echo     AI-OS PRODUCTION BOOT SEQUENCE
echo ======================================

start "AI-OS Server" cmd /k "npm run dev"
start "" "http://localhost:3000"
echo Launched AI-OS Unified Runtime and Dashboard on http://localhost:3000.
exit /b 0
