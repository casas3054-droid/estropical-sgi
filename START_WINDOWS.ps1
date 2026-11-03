$ErrorActionPreference = "Stop"
Write-Host "=== ESTROPICAL SGI ===" -ForegroundColor Cyan
if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
  Write-Host "Se creó .env desde .env.example. Revise DB_PASSWORD antes de continuar." -ForegroundColor Yellow
  notepad .env
  Read-Host "Presione ENTER cuando haya guardado .env"
}
Write-Host "Instalando dependencias..." -ForegroundColor Cyan
npm install
Write-Host "Inicializando tablas y datos demo..." -ForegroundColor Cyan
npm run db:init
Write-Host "Iniciando aplicación..." -ForegroundColor Green
npm start
