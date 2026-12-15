@echo off
setlocal
set "ROOT=%~dp0"
set "BAT=%ROOT%tools\Convert-Pdf.bat"
set "BASE=HKCU\Software\Classes\SystemFileAssociations\.pdf\shell\PageMakerByAK"

echo Installing PageMaker by AK right-click menu for .pdf files...

reg add "%BASE%" /v "MUIVerb" /t REG_SZ /d "PageMaker by AK" /f >nul
reg add "%BASE%" /v "SubCommands" /t REG_SZ /d "" /f >nul

reg add "%BASE%\shell\01_tiff" /v "MUIVerb" /t REG_SZ /d "Convert to TIFF (300 DPI CMYK)" /f >nul
reg add "%BASE%\shell\01_tiff\command" /ve /t REG_SZ /d "\"%BAT%\" \"%%1\" tiff-multi" /f >nul

reg add "%BASE%\shell\02_jpeg" /v "MUIVerb" /t REG_SZ /d "Convert to JPEG (300 DPI)" /f >nul
reg add "%BASE%\shell\02_jpeg\command" /ve /t REG_SZ /d "\"%BAT%\" \"%%1\" jpeg" /f >nul

reg add "%BASE%\shell\03_png" /v "MUIVerb" /t REG_SZ /d "Convert to PNG (300 DPI)" /f >nul
reg add "%BASE%\shell\03_png\command" /ve /t REG_SZ /d "\"%BAT%\" \"%%1\" png" /f >nul

echo.
echo Done! Right-click any .pdf file -> PageMaker by AK -> Convert to TIFF / JPEG / PNG.
pause
