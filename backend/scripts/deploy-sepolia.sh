#!/bin/bash
# Deploy to Sepolia Testnet
# Usage: ./scripts/deploy-sepolia.sh
# Or set environment variables:
#   export SEPOLIA_RPC_URL="https://your-rpc-url"
#   export MNEMONIC="your mnemonic phrase"
#   ./scripts/deploy-sepolia.sh

echo "========================================="
echo "Deploying to Sepolia Testnet"
echo "========================================="

# Check if required environment variables are set
if [ -z "$SEPOLIA_RPC_URL" ]; then
    echo "Warning: SEPOLIA_RPC_URL is not set. Using default Infura URL."
    echo "Set it with: export SEPOLIA_RPC_URL='https://your-rpc-url'"
fi

if [ -z "$MNEMONIC" ]; then
    echo "Error: MNEMONIC is not set!"
    echo "Set it with: export MNEMONIC='your mnemonic phrase here'"
    exit 1
fi

echo ""
echo "Configuration:"
echo "  Network: Sepolia"
echo "  Chain ID: 11155111"
if [ -n "$SEPOLIA_RPC_URL" ]; then
    echo "  RPC URL: $SEPOLIA_RPC_URL"
else
    echo "  RPC URL: (using Infura default)"
fi
echo "  MNEMONIC: ${MNEMONIC:0:20}..."
echo ""

# Compile contracts first
echo "Compiling contracts..."
npm run compile
if [ $? -ne 0 ]; then
    echo "Compilation failed!"
    exit 1
fi

# Deploy to Sepolia
echo ""
echo "Deploying to Sepolia..."
npm run deploy:sepolia
if [ $? -ne 0 ]; then
    echo "Deployment failed!"
    exit 1
fi

echo ""
echo "========================================="
echo "Deployment completed successfully!"
echo "========================================="
echo ""
echo "Next steps:"
echo "1. Run 'npm run genabi' in the frontend directory to update ABI and addresses"
echo "2. Check the deployment address in backend/deployments/sepolia/"

