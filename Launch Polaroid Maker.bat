@echo off
setlocal
cd /d "%~dp0"

set "PORT=8765"
set "URL=http://localhost:%PORT%/index.html?tool=polaroid-maker"

netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 goto :open_browser

where python >nul 2>&1
if %errorlevel%==0 (
  start "PageMaker Server" /min cmd /c "python -m http.server %PORT% --directory "%~dp0""
  timeout /t 1 /nobreak >nul
  goto :open_browser
)

where py >nul 2>&1
if %errorlevel%==0 (
  start "PageMaker Server" /min cmd /c "py -m http.server %PORT% --directory "%~dp0""
  timeout /t 1 /nobreak >nul
  goto :open_browser
)

:: Fallback to opening the local HTML file directly if Python is not installed
start "" "%~dp0polaroid-maker.html"
exit /b 0

:open_browser
start "" "%URL%"
exit /b 0
