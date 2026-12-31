@echo off
rem TFT Coach Overlay launcher (UTF-8, no pip install needed)
chcp 65001 >nul
cd /d "%~dp0"

where pythonw >nul 2>nul
if not errorlevel 1 goto use_pythonw

where pyw >nul 2>nul
if not errorlevel 1 goto use_pyw

where python >nul 2>nul
if not errorlevel 1 goto use_python

where py >nul 2>nul
if not errorlevel 1 goto use_py

echo Python 3 was not found.
echo Install Python 3 from https://www.python.org/downloads/ and tick "Add python.exe to PATH", then run this file again.
pause
exit /b 1

:use_pythonw
start "" pythonw "%~dp0overlay.py"
exit /b 0

:use_pyw
start "" pyw -3 "%~dp0overlay.py"
exit /b 0

:use_python
start "" python "%~dp0overlay.py"
exit /b 0

:use_py
start "" py -3 "%~dp0overlay.py"
exit /b 0
