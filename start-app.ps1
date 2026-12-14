# Starts the backend API (port 3000) and the frontend static server (port 5500),
# then opens the app in your default browser.
# Usage:  powershell -ExecutionPolicy Bypass -File .\start-app.ps1
# Stop:   powershell -ExecutionPolicy Bypass -File .\stop-app.ps1
# The MongoDB cluster must already be running (cluster\start-cluster.ps1 -WithMongos).

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$pidFile = Join-Path $root '.app-pids'

function Test-Port($port) {
    $c = New-Object System.Net.Sockets.TcpClient
    try { $c.ConnectAsync('127.0.0.1', $port).Wait(500) -and $c.Connected } catch { $false } finally { $c.Close() }
}

if ((Test-Port 3000) -or (Test-Port 5500)) {
    throw "Port 3000 or 5500 is already in use. Run stop-app.ps1 first (or close whatever uses them)."
}
if (-not (Test-Path "$root\backend\node_modules")) {
    Write-Host "Installing backend dependencies..."
    Push-Location "$root\backend"; npm install; Pop-Location
}
if (-not (Test-Path "$root\backend\.env")) { Copy-Item "$root\backend\.env.example" "$root\backend\.env" }
if (-not (Test-Port 27017)) {
    Write-Warning "mongos is not listening on 27017. The app will start but show 'MongoDB unreachable' until the cluster is up."
}

$api = Start-Process node -ArgumentList 'src/server.js' -WorkingDirectory "$root\backend" -WindowStyle Minimized -PassThru
$web = Start-Process python -ArgumentList '-m','http.server','5500' -WorkingDirectory "$root\frontend" -WindowStyle Minimized -PassThru
"$($api.Id)`n$($web.Id)" | Set-Content $pidFile

Start-Sleep -Seconds 3
if (-not (Test-Port 3000)) { Write-Warning "API did not start on port 3000. Run 'npm start' in backend\ to see the error." }
if (-not (Test-Port 5500)) { Write-Warning "Frontend server did not start on port 5500." }

Write-Host "API:      http://localhost:3000/api/health  (pid $($api.Id))"
Write-Host "Frontend: http://localhost:5500             (pid $($web.Id))"
Start-Process 'http://localhost:5500'
