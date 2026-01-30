@echo off
REM Sealed Auction - Deployment Script for Aleo Testnet (Windows)

echo ==========================================
echo   Sealed Auction - Aleo Deployment
echo ==========================================
echo.

REM Check if Leo is installed
leo --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Leo CLI not found!
    echo Install from: https://docs.leo-lang.org/getting_started/installation
    exit /b 1
)

echo Leo CLI found!
echo.

REM Navigate to leo-program directory
cd /d "%~dp0"

REM Check if .env exists
if not exist ".env" (
    echo ERROR: .env file not found!
    echo Create .env with your PRIVATE_KEY
    exit /b 1
)

echo Building Leo program...
leo build

if %errorlevel% neq 0 (
    echo ERROR: Build failed!
    exit /b 1
)

echo Build successful!
echo.

echo Deploying to Aleo testnet...
echo This may take 1-2 minutes...
echo.

leo deploy --network testnet

if %errorlevel% equ 0 (
    echo.
    echo ==========================================
    echo   DEPLOYMENT SUCCESSFUL!
    echo ==========================================
    echo.
    echo Next steps:
    echo 1. Note your program ID (e.g., sealed_auction_abc123.aleo^)
    echo 2. Update frontend/.env.local with VITE_ALEO_PROGRAM_ID
    echo 3. Run: cd ..\frontend ^&^& npm run dev
    echo.
) else (
    echo.
    echo ERROR: Deployment failed!
    echo Common issues:
    echo   - Insufficient testnet credits (get from faucet.aleo.org^)
    echo   - Network issues
    echo   - Invalid private key
    exit /b 1
)
