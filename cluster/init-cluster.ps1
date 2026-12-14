# ONE-TIME initialisation of the replica sets, mongos and sharding.
# Run AFTER start-cluster.ps1 (the 5 mongod windows must be up).
# Usage:  powershell -ExecutionPolicy Bypass -File .\cluster\init-cluster.ps1
# Take your screenshots from the output of each step (rs.status(), sh.status()).

$ErrorActionPreference = 'Stop'
$js = Join-Path $PSScriptRoot 'js'

function Find-MongoBin {
    if (Get-Command mongod -ErrorAction SilentlyContinue) { return Split-Path (Get-Command mongod).Source }
    $f = Get-ChildItem "C:\Program Files\MongoDB\Server\*\bin\mongod.exe" -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending | Select-Object -First 1
    if ($f) { return $f.DirectoryName }
    throw "mongod not found"
}
$bin = Find-MongoBin
if (-not (Get-Command mongosh -ErrorAction SilentlyContinue)) { throw "mongosh not found on PATH" }

Write-Host "`n=== 1/5 Config server replica set (cfgRS) ===" -ForegroundColor Cyan
mongosh --host localhost --port 27019 --quiet --file "$js\init-cfg.js"

Write-Host "`n=== 2/5 Shard 1 replica set (shard1RS) ===" -ForegroundColor Cyan
mongosh --host localhost --port 27018 --quiet --file "$js\init-shard1.js"

Write-Host "`n=== 3/5 Shard 2 replica set (shard2RS) ===" -ForegroundColor Cyan
mongosh --host localhost --port 27022 --quiet --file "$js\init-shard2.js"

Write-Host "`n=== 4/5 Starting mongos on 27017 ===" -ForegroundColor Cyan
$listening = Test-NetConnection localhost -Port 27017 -WarningAction SilentlyContinue
if ($listening.TcpTestSucceeded) {
    Write-Host "mongos already running on 27017, skipping."
} else {
    Start-Process -FilePath "$bin\mongos.exe" -WindowStyle Minimized -ArgumentList "--configdb cfgRS/localhost:27019,localhost:27020,localhost:27021 --port 27017 --bind_ip localhost"
    Start-Sleep -Seconds 10
}

Write-Host "`n=== 5/5 Add shards, enable sharding, seed data ===" -ForegroundColor Cyan
mongosh --host localhost --port 27017 --quiet --file "$js\setup-sharding.js"
mongosh --host localhost --port 27017 --quiet --file "$js\seed.js"
Write-Host "`nCluster ready. Start the backend next (see backend/README.md)." -ForegroundColor Green
