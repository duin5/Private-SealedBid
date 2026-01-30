#!/bin/bash

# Sealed Auction - Deployment Script for Aleo Testnet

set -e

echo "=========================================="
echo "  Sealed Auction - Aleo Deployment"
echo "=========================================="
echo ""

# Check if Leo is installed
if ! command -v leo &> /dev/null; then
    echo "❌ Leo CLI not found!"
    echo "Install with: bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/ProvableHQ/leo/testnet/install.sh)\""
    exit 1
fi

echo "✅ Leo version: $(leo --version)"
echo ""

# Navigate to leo-program directory
cd "$(dirname "$0")"

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "❌ .env file not found!"
    echo "Create .env with your PRIVATE_KEY"
    exit 1
fi

# Load environment variables
source .env

if [ -z "$PRIVATE_KEY" ]; then
    echo "❌ PRIVATE_KEY not set in .env"
    exit 1
fi

echo "📝 Building Leo program..."
leo build

if [ $? -ne 0 ]; then
    echo "❌ Build failed!"
    exit 1
fi

echo "✅ Build successful!"
echo ""

echo "🚀 Deploying to Aleo testnet..."
echo "   This may take 1-2 minutes..."
echo ""

# Deploy to testnet
leo deploy --network testnet

if [ $? -eq 0 ]; then
    echo ""
    echo "=========================================="
    echo "✅ DEPLOYMENT SUCCESSFUL!"
    echo "=========================================="
    echo ""
    echo "Next steps:"
    echo "1. Note your program ID (e.g., sealed_auction_abc123.aleo)"
    echo "2. Update frontend/.env.local with VITE_ALEO_PROGRAM_ID"
    echo "3. Run: cd ../frontend && npm run dev"
    echo ""
else
    echo ""
    echo "❌ Deployment failed!"
    echo "Common issues:"
    echo "  - Insufficient testnet credits (get from faucet.aleo.org)"
    echo "  - Network issues"
    echo "  - Invalid private key"
    exit 1
fi
