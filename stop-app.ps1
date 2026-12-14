# Stops only the API and frontend server that start-app.ps1 launched (by recorded process id).
# Does not touch the MongoDB cluster.
$pidFile = Join-Path $PSScriptRoot '.app-pids'
if (-not (Test-Path $pidFile)) { Write-Host "Nothing to stop (no .app-pids file)."; return }
foreach ($id in Get-Content $pidFile) {
    $p = Get-Process -Id ([int]$id) -ErrorAction SilentlyContinue
    if ($p -and $p.ProcessName -in 'node','python') { Stop-Process -Id $p.Id -Force; Write-Host "Stopped $($p.ProcessName) (pid $id)" }
}
Remove-Item $pidFile -Force
