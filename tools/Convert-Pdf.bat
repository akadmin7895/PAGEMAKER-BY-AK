@echo off
setlocal
set "PDF_FILE=%~1"
set "FORMAT=%~2"
if "%FORMAT%"=="" set "FORMAT=tiff-multi"
node "%~dp0pdf-context-bridge.js" "%PDF_FILE%" "%FORMAT%"
