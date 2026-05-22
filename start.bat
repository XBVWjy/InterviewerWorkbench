@echo off
title ResumeScreener - Production Mode

echo ================================================
echo   Resume Screener - Production Mode
echo ================================================
echo.

set "ROOT=%~dp0"
set "ROOT=%ROOT:~0,-1%"

:: --- Build Frontend ---
echo [1/3] Building frontend...
cd /d "%ROOT%\frontend"
if errorlevel 1 (
    echo [ERROR] Directory not found: %ROOT%\frontend
    pause
    exit /b 1
)
call npm install
if errorlevel 1 (
    echo [ERROR] Frontend dependency install failed.
    pause
    exit /b 1
)
call npm run build
if errorlevel 1 (
    echo [ERROR] Frontend build failed.
    pause
    exit /b 1
)
if not exist "%ROOT%\frontend\dist" (
    echo [ERROR] Build output dist/ not found.
    pause
    exit /b 1
)
echo         OK

:: --- Backend Dependencies ---
echo [2/3] Installing backend dependencies...
cd /d "%ROOT%\backend"
if errorlevel 1 (
    echo [ERROR] Directory not found: %ROOT%\backend
    pause
    exit /b 1
)
python -m pip install -r requirements.txt
if errorlevel 1 (
    echo [ERROR] Backend dependency install failed.
    pause
    exit /b 1
)

python -c "import sqlalchemy, fastapi, uvicorn" >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Backend package verification failed.
    pause
    exit /b 1
)
echo         OK

:: --- Start Server ---
echo [3/3] Starting server...
echo.
echo         Opening browser...
start http://localhost:8000

echo ================================================
echo   Server running at http://localhost:8000
echo   API Docs at      http://localhost:8000/docs
echo   Press Ctrl+C to stop
echo ================================================
echo.

cd /d "%ROOT%\backend"
python -m uvicorn main:app --host 0.0.0.0 --port 8000

pause
