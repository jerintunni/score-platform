# Deploy to Sepolia Testnet
# Usage: .\scripts\deploy-sepolia.ps1
# Or set environment variables:
#   $env:SEPOLIA_RPC_URL="https://your-rpc-url"
#   $env:MNEMONIC="your mnemonic phrase"
#   .\scripts\deploy-sepolia.ps1

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Deploying to Sepolia Testnet" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# Check if required environment variables are set
if (-not $env:SEPOLIA_RPC_URL) {
    Write-Host "Warning: SEPOLIA_RPC_URL is not set. Using default Infura URL." -ForegroundColor Yellow
    Write-Host "Set it with: `$env:SEPOLIA_RPC_URL='https://your-rpc-url'" -ForegroundColor Yellow
}

if (-not $env:MNEMONIC) {
    Write-Host "Error: MNEMONIC is not set!" -ForegroundColor Red
    Write-Host "Set it with: `$env:MNEMONIC='your mnemonic phrase here'" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "Configuration:" -ForegroundColor Green
Write-Host "  Network: Sepolia" -ForegroundColor White
Write-Host "  Chain ID: 11155111" -ForegroundColor White
if ($env:SEPOLIA_RPC_URL) {
    Write-Host "  RPC URL: $($env:SEPOLIA_RPC_URL)" -ForegroundColor White
} else {
    Write-Host "  RPC URL: (using Infura default)" -ForegroundColor White
}
Write-Host "  MNEMONIC: $($env:MNEMONIC.Substring(0, [Math]::Min(20, $env:MNEMONIC.Length)))..." -ForegroundColor White
Write-Host ""

# Compile contracts first
Write-Host "Compiling contracts..." -ForegroundColor Cyan
npm run compile
if ($LASTEXITCODE -ne 0) {
    Write-Host "Compilation failed!" -ForegroundColor Red
    exit 1
}

# Deploy to Sepolia
Write-Host ""
Write-Host "Deploying to Sepolia..." -ForegroundColor Cyan
npm run deploy:sepolia
if ($LASTEXITCODE -ne 0) {
    Write-Host "Deployment failed!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "=========================================" -ForegroundColor Green
Write-Host "Deployment completed successfully!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Run 'npm run genabi' in the frontend directory to update ABI and addresses" -ForegroundColor White
Write-Host "2. Check the deployment address in backend/deployments/sepolia/" -ForegroundColor White

