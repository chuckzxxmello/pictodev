@echo off
setlocal
pushd "%~dp0" || exit /b 1
where node.exe >nul 2>&1
if not errorlevel 1 goto ready
where winget.exe >nul 2>&1
if errorlevel 1 (
  echo Install Microsoft App Installer or Node.js 24 and rerun setup.bat.
  goto failed
)
winget install --source winget --exact --id OpenJS.NodeJS.24
if errorlevel 1 goto failed
set "PATH=%ProgramFiles%\nodejs;%PATH%"
:ready
node "%~dp0setup.cjs" %*
if errorlevel 1 goto failed
popd
if "%~1"=="" pause
exit /b 0
:failed
echo Setup stopped. Check the error above and rerun when ready.
popd
if "%~1"=="" pause
exit /b 1
