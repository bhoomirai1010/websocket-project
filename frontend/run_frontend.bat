@echo off
echo Starting Real-time Chat Frontend...
echo.

REM Check if node_modules exists
if not exist "node_modules\" (
    echo Installing dependencies...
    npm install
)

REM Start development server
echo.
echo Starting Vite development server...
echo Frontend will be available at http://localhost:5174
echo.
npm run dev