@echo off
echo =====================================================================
echo  LIVESTREAM BROWSER - REAL-TIME DATA MONITORING & TRANSFER PLATFORM
echo =====================================================================
echo.
echo Starting Application B: Backend Server (Port 5000)...
start "LiveStream Backend" cmd /k "cd backend && npm start"

timeout /t 3 /nobreak >nul

echo Starting Application C: React + Vite Dashboard (Port 5173)...
start "LiveStream Dashboard" cmd /k "cd dashboard && npm run dev"

timeout /t 2 /nobreak >nul

echo Starting Application D: XY CRICKET Website (Port 5174)...
start "XY CRICKET" cmd /k "cd xy-cricket && npm run dev"

timeout /t 3 /nobreak >nul

echo Starting Application A: LiveStream Desktop Browser...
start "LiveStream Browser" cmd /k "cd desktop-browser && npm start"

echo.
echo All services launched in separate windows!
echo - CREX Live Score:      https://crex.com/cricket-live-score
echo - Backend API:          http://localhost:5000/api/health
echo - React Dashboard:      http://localhost:5173
echo - XY CRICKET Website:   http://localhost:5174
echo.
pause
