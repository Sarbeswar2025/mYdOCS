# MyDocs Server Startup Script
Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "           MyDocs - File Manager           " -ForegroundColor Yellow
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "🚀 Starting MyDocs server..." -ForegroundColor Green
Write-Host ""
Write-Host "📍 Server will be available at: http://localhost:3000" -ForegroundColor Yellow
Write-Host ""
Write-Host "💡 Press Ctrl+C to stop the server" -ForegroundColor Gray
Write-Host ""

# Change to the script directory
Set-Location -Path $PSScriptRoot

# Start the server
npm start