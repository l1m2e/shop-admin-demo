# Starts the shop-admin demo backend (3100) and frontend (5173) in detached windows.
# They keep running independently of your terminal; close the windows or run stop-demo.ps1 to stop them.
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Start-Process -WindowStyle Minimized -FilePath pwsh -ArgumentList @(
  '-NoExit', '-Command',
  "Set-Location '$root\backend'; pnpm start"
)

Start-Process -WindowStyle Minimized -FilePath pwsh -ArgumentList @(
  '-NoExit', '-Command',
  "Set-Location '$root\frontend'; pnpm dev --host 127.0.0.1 --port 5173"
)

Write-Output 'starting: backend http://localhost:3100, frontend http://127.0.0.1:5173'
