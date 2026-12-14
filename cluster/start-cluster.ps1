# Starts all 6 MongoDB processes, each in its own PowerShell window.
# Usage:  powershell -ExecutionPolicy Bypass -File .\cluster\start-cluster.ps1
# Run this every time you want to bring the cluster up (data persists in C:\mongo-cluster).

$ErrorActionPreference = 'Stop'

function Find-MongoBin {
    if (Get-Command mongod -ErrorAction SilentlyContinue) { return Split-Path (Get-Command mongod).Source }
    $found = Get-ChildItem "C:\Program Files\MongoDB\Server\*\bin\mongod.exe" -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending | Select-Object -First 1
    if ($found) { return $found.DirectoryName }
    throw "mongod not found. Install MongoDB Community Server and add its bin folder to PATH."
}

$bin = Find-MongoBin
$root = 'C:\mongo-cluster'
Write-Host "Using MongoDB binaries in $bin"

Stop-Service MongoDB -ErrorAction SilentlyContinue   # default service would clash with lab ports

foreach ($d in 'cfg1','cfg2','cfg3','shard1','shard2') {
    New-Item -ItemType Directory -Force -Path "$root\$d" | Out-Null
}

$procs = @(
    @{ Title='cfg1';   Args="--configsvr --replSet cfgRS --port 27019 --dbpath $root\cfg1 --bind_ip localhost" },
    @{ Title='cfg2';   Args="--configsvr --replSet cfgRS --port 27020 --dbpath $root\cfg2 --bind_ip localhost" },
    @{ Title='cfg3';   Args="--configsvr --replSet cfgRS --port 27021 --dbpath $root\cfg3 --bind_ip localhost" },
    @{ Title='shard1'; Args="--shardsvr --replSet shard1RS --port 27018 --dbpath $root\shard1 --bind_ip localhost" },
    @{ Title='shard2'; Args="--shardsvr --replSet shard2RS --port 27022 --dbpath $root\shard2 --bind_ip localhost" }
)

# Each process runs in its own (minimised) console window; close the window to stop it.
foreach ($p in $procs) {
    Write-Host "Starting $($p.Title)"
    Start-Process -FilePath "$bin\mongod.exe" -ArgumentList $p.Args -WindowStyle Minimized
}

# mongos needs the config replica set to be initiated first (init-cluster.ps1 does that),
# so on the very first run it is started by init-cluster.ps1.
# Pass -WithMongos on later runs to start it together with everything else.
if ($args -contains '-WithMongos') {
    Start-Sleep -Seconds 8
    Start-Process -FilePath "$bin\mongos.exe" -WindowStyle Minimized -ArgumentList "--configdb cfgRS/localhost:27019,localhost:27020,localhost:27021 --port 27017 --bind_ip localhost"
}
Write-Host "Done. Next: first time -> .\cluster\init-cluster.ps1 ; later runs -> re-run this script with -WithMongos"
