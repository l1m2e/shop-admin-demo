# Stops the demo servers started by start-demo.ps1 (the processes listening on 3100 and 5173).
foreach ($port in 3100, 5173) {
  $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($conn) {
    Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
    Write-Output "stopped port $port (pid $($conn.OwningProcess))"
  } else {
    Write-Output "nothing listening on $port"
  }
}
