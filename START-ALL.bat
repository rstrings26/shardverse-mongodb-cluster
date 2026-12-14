@echo off
rem Double-click this file to start the database cluster AND the app.
cd /d "%~dp0"
echo Starting MongoDB cluster (5 mongod + mongos)...
powershell -NoProfile -ExecutionPolicy Bypass -File ".\cluster\start-cluster.ps1" -WithMongos
echo Waiting for the database to be ready (up to 60 seconds)...
powershell -NoProfile -Command "foreach($i in 1..60){ $c=New-Object Net.Sockets.TcpClient; try{ $c.Connect('127.0.0.1',27017); $c.Close(); break }catch{ Start-Sleep 1 } }; Start-Sleep 5"
echo Starting API and website...
powershell -NoProfile -ExecutionPolicy Bypass -File ".\start-app.ps1"
echo.
echo Done. The app is at http://localhost:5500
echo Leave the minimized MongoDB windows open. Close this window any time.
pause
