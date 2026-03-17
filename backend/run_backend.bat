@echo off
echo Starting Real-time Chat Backend...
echo.

REM Use system Python (C:\Python311) which has all packages installed
set PYTHON=C:\Python311\python.exe

REM Check Python exists
if not exist "%PYTHON%" (
    echo ERROR: Python not found at %PYTHON%
    echo Please install Python 3.11 to C:\Python311
    pause
    exit /b 1
)

REM Install/upgrade dependencies using system Python
echo Installing dependencies...
"%PYTHON%" -m pip install -r requirements.txt --quiet

REM Start the server
echo.
echo Starting FastAPI server on http://localhost:8000
echo API docs will be available at http://localhost:8000/docs
echo.
"%PYTHON%" -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000