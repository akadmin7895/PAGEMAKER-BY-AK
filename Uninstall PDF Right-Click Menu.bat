@echo off
setlocal
reg delete "HKCU\Software\Classes\SystemFileAssociations\.pdf\shell\PageMakerByAK" /f >nul 2>&1
echo Removed PageMaker by AK right-click menu for .pdf files.
pause
