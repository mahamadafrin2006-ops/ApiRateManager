@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

echo Checking for existing Node server on port 3000...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -eq 'node') { Write-Host ('Stopping stale Node server (PID ' + $p.Id + ') on port 3000...'); Stop-Process -Id $p.Id -Force } }"

echo Starting ApiRateManager server from "%~dp0"...
start "ApiRateManager Server" cmd /k "cd /d ""%~dp0"" && node server.js"

echo Waiting for server and food-ordering routes to become ready...
powershell -NoProfile -Command "$ready = $false; for ($i = 0; $i -lt 20; $i++) { try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:3000/api/food/menu' -TimeoutSec 2; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch {}; Start-Sleep -Milliseconds 500 }; if (-not $ready) { exit 1 }"

if errorlevel 1 (
    echo Server did not become ready on http://localhost:3000. Check the "ApiRateManager Server" window for details.
    pause
    exit /b 1
)

echo Opening http://localhost:3000 ...
start "" "http://localhost:3000"
exit /b 0
