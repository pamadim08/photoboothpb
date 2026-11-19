@echo off
REM Double-click to open betbooth at http://localhost:8080
cd /d "%~dp0"
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8080"
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 8080
) else (
  npx --yes serve -l 8080 .
)
