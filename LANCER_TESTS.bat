@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\test-local.ps1"
if errorlevel 1 (
  echo.
  echo Le lancement a rencontre une erreur. Lis le message ci-dessus.
)
endlocal
