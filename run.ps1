# =========================================================================
# NalarHukum — Launch Script (FastAPI Backend + Frontend Web)
# =========================================================================

$ErrorActionPreference = "Stop"

Write-Host "=================================================" -ForegroundColor Cyan
Write-Host "   NalarHukum — NLP Inference & Web Dashboard    " -ForegroundColor Cyan
Write-Host "=================================================" -ForegroundColor Cyan

$serverDir = Join-Path $PSScriptRoot "server"
$frontendDir = if (Test-Path (Join-Path $PSScriptRoot "Website")) { Join-Path $PSScriptRoot "Website" } else { Join-Path $PSScriptRoot "Tugas Pak adri" }
$venvPython = Join-Path $serverDir ".venv\Scripts\python.exe"

if (-not (Test-Path $venvPython)) {
    Write-Host "[!] Virtual environment tidak ditemukan di $venvPython" -ForegroundColor Red
    Write-Host "    Silakan buat venv terlebih dahulu dengan python -m venv server/.venv" -ForegroundColor Yellow
    exit 1
}

Write-Host "[1/2] Menyalakan Backend FastAPI di http://127.0.0.1:8000..." -ForegroundColor Green
$backendProc = Start-Process -FilePath $venvPython -ArgumentList "-m uvicorn main:app --host 127.0.0.1 --port 8000" -WorkingDirectory $serverDir -PassThru

Start-Sleep -Seconds 3

Write-Host "[2/2] Menyalakan Frontend Web di http://127.0.0.1:5173..." -ForegroundColor Green
$frontendProc = Start-Process -FilePath $venvPython -ArgumentList "-m http.server 5173" -WorkingDirectory $frontendDir -PassThru

Write-Host ""
Write-Host "Aplikasi siap digunakan!" -ForegroundColor Cyan
Write-Host "  * Frontend Web : http://127.0.0.1:5173/login.html" -ForegroundColor White
Write-Host "  * Backend API  : http://127.0.0.1:8000" -ForegroundColor White
Write-Host "  * Swagger Docs : http://127.0.0.1:8000/docs" -ForegroundColor White
Write-Host ""
Write-Host "Tekan sembarang tombol untuk menghentikan server..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

Write-Host "Menghentikan layanan..." -ForegroundColor DarkGray
if ($backendProc -and -not $backendProc.HasExited) { Stop-Process -Id $backendProc.Id -Force }
if ($frontendProc -and -not $frontendProc.HasExited) { Stop-Process -Id $frontendProc.Id -Force }
Write-Host "Layanan dihentikan." -ForegroundColor Green
