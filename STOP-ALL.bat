@echo off
rem Double-click to stop the app and the database cluster. Data stays saved.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File ".\stop-app.ps1"
powershell -NoProfile -Command "Get-Process mongod,mongos -ErrorAction SilentlyContinue | Stop-Process; Write-Host 'MongoDB stopped.'"
pause
