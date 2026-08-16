#!/bin/bash
set -e

# Load environment variables
source .env

NETWORK="testnet"
RPC_URL="https://soroban-testnet.stellar.org:443"
NETWORK_PASSPHRASE="Test SDF Network ; September 2015"

echo "Building contract..."
cargo build --target wasm32-unknown-unknown --release

echo "Optimizing contract..."
soroban contract optimize --wasm target/wasm32-unknown-unknown/release/rental_factory.wasm

echo "Deploying contract..."
# Deploying using stellar CLI (or soroban cli)
CONTRACT_ID=$(stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/rental_factory.optimized.wasm \
  --source admin \
  --network $NETWORK)

echo "Contract deployed with ID: $CONTRACT_ID"

echo "Initializing contract with admin: $ADMIN_ADDRESS..."
stellar contract invoke \
  --id $CONTRACT_ID \
  --source admin \
  --network $NETWORK \
  -- \
  initialize \
  --admin $ADMIN_ADDRESS

echo "Writing to frontend and backend env files..."
echo "NEXT_PUBLIC_RENTAL_CONTRACT_ID=$CONTRACT_ID" > ../frontend/.env.local
echo "RENTAL_CONTRACT_ID=$CONTRACT_ID" > ../backend/.env

echo "Deployment complete."
