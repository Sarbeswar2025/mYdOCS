@echo off
echo.
echo ============================================
echo           MyDocs - File Manager
echo ============================================
echo.
echo Starting MyDocs server...
echo.
echo Server will be available at: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

cd /d "%~dp0"
npm start

pause