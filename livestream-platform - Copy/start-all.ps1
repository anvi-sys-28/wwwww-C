Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host " LIVESTREAM BROWSER - REAL-TIME DATA MONITORING & TRANSFER PLATFORM" -ForegroundColor Cyan
Write-Host "=====================================================================" -ForegroundColor Cyan

$baseDir = $PSScriptRoot

Write-Host "Starting Application B: Backend Server on port 5000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$baseDir/backend'; npm start"

timeout /t 3 /nobreak >nul

Write-Host "Starting Application C: React + Vite Dashboard on port 5173..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$baseDir/dashboard'; npm run dev"

timeout /t 2 /nobreak >nul

Write-Host "Starting Application D: XY CRICKET Website on port 5174..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$baseDir/xy-cricket'; npm run dev"

timeout /t 3 /nobreak >nul

Write-Host "Starting Application A: Desktop Browser..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$baseDir/desktop-browser'; npm start"

Write-Host "`nAll components launched!" -ForegroundColor Green
Write-Host " - CREX Live Score:       https://crex.com/cricket-live-score"
Write-Host " - Backend API:           http://localhost:5000/api/health"
Write-Host " - React Dashboard:       http://localhost:5173"
Write-Host " - XY CRICKET Website:    http://localhost:5174`n"
