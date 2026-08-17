# Rent Ledger 🏠🔗

Rent Ledger is a decentralized rental agreement and property management system built on the Stellar network using Soroban Smart Contracts. It bridges traditional property management with blockchain-backed security, immutability, and transparency.

## 🌐 Live Demo

You can view the live deployed application here: **[Rent Ledger Live](https://rent-ledger-gilt.vercel.app/)**

## 🌟 Key Features

- **Decentralized Agreements**: Create immutable rental agreements recorded on the Stellar blockchain.
- **Crypto Payments**: Tenants can securely pay rent and deposits using XLM via the Freighter wallet.
- **State Machine Enforcement**: Enforces logical agreement states (Pending, Active, Completed, Terminated) so funds can only be released or paid when appropriate.
- **Real-Time Tracking**: Dynamic dashboard that auto-updates when transactions are confirmed on-chain.
- **Property Management**: Backend API using FastAPI and Prisma to link off-chain property details with on-chain rental contracts.

---

## 📸 Previews

Here's a look at the application in action:

<div style="display: flex; flex-wrap: wrap; gap: 10px;">
  <img src="./assets/preview_1.png" alt="Preview 1" width="45%" />
  <img src="./assets/preview_2.png" alt="Preview 2" width="45%" />
  <img src="./assets/preview_3.png" alt="Preview 3" width="45%" />
  <img src="./assets/preview_4.png" alt="Preview 4" width="45%" />
  <img src="./assets/preview_5.png" alt="Preview 5" width="45%" />
</div>

---

## 🛠️ Tech Stack

- **Smart Contracts**: Rust, Soroban SDK
- **Frontend**: Next.js, React, Tailwind CSS, `@stellar/stellar-sdk`, Freighter API (Deployed on Vercel)
- **Backend**: Python, FastAPI, Prisma ORM, PostgreSQL via NeonDB (Deployed on Render)

---

## 📂 Project Structure

```text
rent_ledger/
├── contracts/          # Rust Soroban Smart Contracts (Rental Factory)
├── frontend/           # Next.js Web UI & Stellar Wallet Integration
├── backend/            # FastAPI & Prisma server for property metadata
├── scripts/            # Deployment and setup scripts
└── assets/             # Project screenshots and assets
```

---

## 🚀 Getting Started

### 1. Prerequisites

Make sure you have the following installed:
- [Rust](https://rustup.rs/) (with `wasm32-unknown-unknown` target)
- [Node.js](https://nodejs.org/) (v18+)
- [Python](https://www.python.org/) (3.9+)
- [Stellar CLI](https://soroban.stellar.org/docs/getting-started/setup)
- Freighter Wallet Extension
- A PostgreSQL Database (e.g., NeonDB)

### 2. Smart Contract Setup

Navigate to the root directory and run the deployment script to build and deploy the contract to the Stellar Testnet:

```bash
cd scripts
./deploy.sh
```
*Note: Ensure you have your `ADMIN_ADDRESS` configured in `contracts/rental_factory/.env` before deploying.*

The script will automatically write the deployed Contract ID to your frontend and backend `.env` files.

### 3. Backend Setup

Initialize the Python backend and connect to PostgreSQL:

1. Create a `backend/.env` file and add your NeonDB `DATABASE_URL` and `RENTAL_CAZWNWGEGEKFH5XNJB53ALSDEGER4DPYHVBFSFVNRXQXEBHNP7GOZNFD`.

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
prisma py fetch
prisma generate
prisma db push
uvicorn main:app --reload
```

### 4. Frontend Setup

Start the Next.js frontend:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Ensure your Freighter wallet is set to the **Testnet** network.

---

## ☁️ Deployment

### Render (Backend)
When deploying the FastAPI backend to Render, the build cache where Prisma stores its engine binary is cleared before the app runs. To fix this, you **must** add the following Environment Variable in your Render dashboard:

- **Key**: `PRISMA_BINARY_CACHE_DIR`
- **Value**: `/opt/render/project/src/backend/.prisma-binaries`

Then, set your Build Command to correctly fetch the Prisma engine binaries:
```bash
pip install -r requirements.txt && prisma py fetch && prisma generate
```

Finally, set your Start Command to:
```bash
python main.py
```

### Vercel (Frontend)
When deploying the frontend to Vercel, ensure you add the necessary environment variables (`NEXT_PUBLIC_RENTAL_CAZWNWGEGEKFH5XNJB53ALSDEGER4DPYHVBFSFVNRXQXEBHNP7GOZNFD`, `NEXT_PUBLIC_BACKEND_URL`, etc.) in the Vercel dashboard.

---

## 🛡️ Security & Best Practices

- All smart contract configurations and environment variables are strictly managed using `.env` files.
- The repository is configured with robust `.gitignore` rules to prevent the accidental commit of private keys, environment variables, or heavy build artifacts (`target/`, `.next/`, `node_modules/`, etc.).

## 🤝 Contributing
Contributions, issues, and feature requests are welcome! Feel free to check the issues page.
