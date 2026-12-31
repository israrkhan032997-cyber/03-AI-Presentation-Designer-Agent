@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 22.12+ or 24 LTS from https://nodejs.org/ then reopen this file.
 pause
 exit /b 1
)
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)"
if errorlevel 1 (
 echo Please install Node.js 24 LTS.
 pause
 exit /b 1
)
if not exist .env copy .env.example .env >nul
if not exist dist\index.html goto setup
if not exist runtime\api.mjs goto setup
goto run
:setup
echo Preparing SlideForge for first launch...
call npm ci --ignore-scripts --no-audit --no-fund
if errorlevel 1 goto fail
call npm run release
if errorlevel 1 goto fail
:run
node server.mjs --open
goto end
:fail
echo Setup failed. Check Node.js and your internet connection.
:end
pause
