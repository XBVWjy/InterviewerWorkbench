@echo off
title ResumeScreener - Dev Mode

echo ================================================
echo   Resume Screener - Development Mode
echo ================================================
echo.

set "ROOT=%~dp0"
set "ROOT=%ROOT:~0,-1%"

echo [Check] Python...
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Install Python 3.10+ first.
    echo         https://www.python.org/downloads/
    pause
    exit /b 1
)
echo         OK

echo [Check] Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Install Node.js 18+ first.
    echo         https://nodejs.org/
    pause
    exit /b 1
)
echo         OK

:: --- Backend Dependencies ---
echo.
echo [1/4] Installing backend dependencies...
cd /d "%ROOT%\backend"
if errorlevel 1 (
    echo [ERROR] Directory not found: %ROOT%\backend
    echo         Make sure you run this script from the project root.
    pause
    exit /b 1
)
python -m pip install -r requirements.txt
if errorlevel 1 (
    echo [ERROR] Backend dependency install failed.
    echo         Try manually: cd backend
    echo         python -m pip install -r requirements.txt
    pause
    exit /b 1
)

python -c "import sqlalchemy, fastapi, uvicorn" >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Backend package verification failed.
    echo         Try: python -m pip install sqlalchemy fastapi uvicorn
    pause
    exit /b 1
)
echo         OK

:: --- Frontend Dependencies ---
echo.
echo [2/4] Installing frontend dependencies...
cd /d "%ROOT%\frontend"
if errorlevel 1 (
    echo [ERROR] Directory not found: %ROOT%\frontend
    pause
    exit /b 1
)
call npm install
if errorlevel 1 (
    echo [ERROR] Frontend dependency install failed.
    echo         Try manually: cd frontend
    echo         npm install
    pause
    exit /b 1
)

if not exist "%ROOT%\frontend\node_modules" (
    echo [ERROR] node_modules not found. Frontend install incomplete.
    pause
    exit /b 1
)
echo         OK

:: --- Start Backend ---
echo.
echo [3/4] Starting backend server on port 8000...
start "Backend" /min /d "%ROOT%\backend" cmd /c "python -m uvicorn main:app --host 0.0.0.0 --port 8000"

:: --- Start Frontend ---
echo [4/4] Starting frontend dev server on port 5173...
start "Frontend" /min /d "%ROOT%\frontend" cmd /c "npm run dev"

:: --- Wait and Open Browser ---
echo.
echo         Waiting for servers to start...
timeout /t 6 /nobreak >nul
start http://localhost:5173

echo.
echo ================================================
echo   Startup Complete!
echo   Frontend : http://localhost:5173
echo   Backend  : http://localhost:8000
echo   API Docs : http://localhost:8000/docs
echo.
echo   Close this window anytime - servers keep running.
echo ================================================
echo.
pause
