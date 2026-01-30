# Sealed-Bid Auction Platform on Aleo

A privacy-preserving auction platform built on the Aleo blockchain that enables sealed-bid auctions using zero-knowledge cryptography with **complete payment integration**. This platform ensures bid confidentiality until the reveal phase, includes automatic escrow/refund functionality, and prevents front-running for fair price discovery.

## 🆕 Recent Updates

- ✅ **Full Payment Integration**: Real credit escrow, winner payment settlement, automatic refunds
- ✅ **Production Deployment**: Vercel frontend + Render backend deployment ready
- ✅ **Enhanced API**: Complete auction/bid management with PostgreSQL support
- ✅ **Auto-Launch Scripts**: Windows batch files for easy platform startup
- ✅ **Comprehensive Documentation**: Step-by-step deployment and payment guides

---

## Table of Contents

- [Recent Updates](#-recent-updates)
- [Overview](#overview)
- [System Architecture](#system-architecture)
- [Payment System](#payment-system)
- [Use Cases](#use-cases)
- [Technology Stack](#technology-stack)
- [Quick Start](#quick-start)
- [Installation](#installation)
- [Deployment](#deployment)
- [Usage](#usage)
- [Smart Contract](#smart-contract)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [Documentation](#documentation)
- [License](#license)

---

## Overview

### What is This Platform?

The Sealed-Bid Auction Platform is a decentralized application (dApp) that implements cryptographically-secure sealed-bid auctions on the Aleo blockchain. Unlike traditional online auctions where bids are publicly visible, this platform uses zero-knowledge proofs to keep bid amounts encrypted until the auction concludes.

### Purpose and Use Cases

**Primary Purpose:**
Enable fair, transparent, and privacy-preserving auctions for digital and physical assets without revealing bid amounts during the active bidding period.

**Key Benefits:**
- **Privacy:** Bid amounts remain encrypted using zero-knowledge proofs
- **Payment Integration:** Real credit escrow, automatic settlement & refunds
- **Fair Competition:** Prevents bid sniping and front-running
- **Production Ready:** Deployed on Vercel (frontend) + Render (backend)
- **Transparency:** All auction state is verifiable on-chain
- **Trustless:** No central authority required
- **Decentralized:** Runs entirely on blockchain infrastructure

### Target Applications

1. **NFT Auctions:** Sell rare digital collectibles and artwork
2. **Digital Asset Sales:** Domains, in-game items, virtual real estate
3. **Collectibles:** Trading cards, memorabilia, limited editions
4. **Art Sales:** Digital and physical artwork authentication
5. **Real Estate:** Property bidding with confidential offers

---

## Payment System

### 💰 Complete End-to-End Payment Integration

The platform now includes **real payment functionality** with automatic escrow and settlement:

```mermaid
flowchart LR
    A[Bidder] -->|place_bid + Credits| B[Escrow]
    B --> C[Auction Ends]
    C --> D[Reveal Phase]
    D --> E[Winner Selected]
    E -->|settle_auction| F[Creator Paid]
    E -->|refund_bid| G[Losers Refunded]
    
    style F fill:#48BB78
    style G fill:#4299E1
```

#### Payment Flow Features

1. **Bid Escrow**: Credits locked in smart contract when placing bids
2. **Winner Settlement**: Automatic payment to auction creator
3. **Loser Refunds**: Automatic refund to unsuccessful bidders
4. **Privacy Preserved**: Bid amounts remain encrypted until reveal
5. **Atomic Transactions**: All payments handled on-chain

#### Security Guarantees

- ✅ **No Double Spending**: Credits locked in program escrow
- ✅ **Guaranteed Payouts**: Smart contract enforced settlements  
- ✅ **Automatic Refunds**: Losing bidders always get money back
- ✅ **Privacy Protected**: Bid amounts encrypted until reveal
- ✅ **Time-Locked Reveals**: Cannot reveal bids early

---

## System Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        UI[React Frontend<br/>Vercel]
        Wallet[Leo Wallet]
    end
    
    subgraph "API Layer"
        API[Express REST API<br/>Render]
        DB[(PostgreSQL<br/>Production)]
        DBDEV[(SQLite<br/>Development)]
    end
    
    subgraph "Blockchain Layer"
        Contract[sealed_auction.aleo<br/>with Payments]
        Aleo[Aleo Blockchain]
    end
    
    UI --> Wallet
    UI --> API
    API --> DB
    API --> DBDEV
    Wallet --> Contract
    Contract --> Aleo
    
    style UI fill:#4299e1
    style API fill:#48bb78
    style Contract fill:#ed8936
    style DB fill:#9f7aea
    style DBDEV fill:#9f7aea
    style Aleo fill:#f56565
```

### Component Architecture

```mermaid
graph LR
    subgraph "Frontend (Vercel)"
        A[User Interface]
        B[Wallet Adapter]
        C[API Client]
        D[State Management]
    end
    
    subgraph "Backend (Render)"
        E[Express Server]
        F[Controllers]
        G[Database Layer]
        H[PostgreSQL/SQLite]
    end
    
    subgraph "Blockchain"
        I[Leo Smart Contract<br/>with Payments]
        J[Aleo Network]
    end
    
    A --> B
    A --> C
    C --> E
    E --> F
    F --> G
    G --> H
    B --> I
    I --> J
    
    style A fill:#bee3f8
    style E fill:#c6f6d5
    style I fill:#fed7d7
```

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Database
    participant Wallet
    participant Blockchain
    
    User->>Frontend: Create Auction
    Frontend->>Backend: POST /api/auctions (metadata)
    Backend->>Database: Store auction details
    Database-->>Backend: Confirmation
    Backend-->>Frontend: Auction metadata saved
    
    Frontend->>Wallet: Request create_auction transaction
    Wallet->>Blockchain: Submit transaction
    Blockchain-->>Wallet: Transaction ID
    Wallet-->>Frontend: Auction created on-chain
    
    User->>Frontend: Place Bid
    Frontend->>Wallet: Request place_bid + amount
    Wallet->>Blockchain: Submit bid + ESCROW CREDITS
    Blockchain-->>Wallet: Bid placed, credits locked
    Wallet-->>Frontend: Bid confirmed with escrow
    
    Note over Blockchain: Auction ends (block height reached)
    
    User->>Frontend: Reveal Bid
    Frontend->>Wallet: Request reveal_bid
    Wallet->>Blockchain: Reveal encrypted bid
    Blockchain-->>Wallet: Bid amount revealed
    
    User->>Frontend: Settle Auction
    Frontend->>Wallet: Request settle_auction
    Wallet->>Blockchain: Pay winner, refund losers
    Blockchain-->>Wallet: Payments completed
    
    Frontend->>User: Auction completed with payments
```

---

## Use Cases

### Use Case 1: NFT Sealed-Bid Auction

**Actors:** Seller (Artist), Multiple Bidders

**Scenario:**
1. Artist creates auction for rare NFT with 24-hour duration
2. Database stores NFT metadata (name, description, image URL)
3. Smart contract records auction start/end blocks on Aleo blockchain
4. Three collectors place encrypted bids without seeing each other's amounts
5. Auction ends after 24 hours (8,640 blocks)
6. Bidders reveal their encrypted bids
7. Smart contract determines highest bidder
8. NFT transfers to winner

**Privacy Benefit:** Bidders cannot strategically adjust bids based on competitors' amounts.

### Use Case 2: Real Estate Property Bidding

**Actors:** Property Owner, Real Estate Agents, Buyers

**Scenario:**
1. Property owner lists property with 7-day auction duration
2. Platform stores property details, photos, virtual tour links
3. Multiple buyers submit confidential offers
4. Offers remain encrypted during entire auction period
5. After deadline, all bids are revealed simultaneously
6. Highest bidder wins property at their bid price
7. Transaction recorded immutably on blockchain

**Privacy Benefit:** Prevents buyers from gaming the system or pressuring sellers.

### Use Case 3: Collectible Trading Card Auction

**Actors:** Card Owner, Collectors

**Scenario:**
1. Owner lists graded vintage trading card (PSA 10 Charizard)
2. Metadata includes card details, grading certificate, high-res images
3. Auction runs for 6 hours
4. Five collectors submit sealed bids
5. No collector knows others' maximum willingness to pay
6. Fair price discovery occurs at reveal phase
7. Winner determined by smart contract logic

**Privacy Benefit:** True market value discovered without bid manipulation.

---

## Functional Requirements

### Core Requirements

#### FR-1: Auction Creation
- **Description:** Users shall be able to create sealed-bid auctions
- **Inputs:** Item ID, name, description, image URL, category, duration
- **Outputs:** Auction stored in database, transaction submitted to blockchain
- **Validation:** All required fields present, valid duration range

#### FR-2: Metadata Management
- **Description:** System shall store auction metadata in SQL database
- **Data Fields:** Item name, description, image URL, category, creator address
- **Storage:** Persistent SQLite database with auto-save functionality
- **Retrieval:** RESTful API endpoints for CRUD operations

#### FR-3: Encrypted Bid Placement
- **Description:** Bidders shall submit encrypted bids during auction period
- **Encryption:** Zero-knowledge proof using Aleo's privacy features
- **Validation:** Auction must be active, current block < end block
- **Output:** Encrypted bid record on blockchain

#### FR-4: Time-Locked Bid Reveal
- **Description:** Bids can only be revealed after auction ends
- **Time Lock:** Enforced at smart contract level using block height
- **Validation:** Current block >= end block
- **Output:** Decrypted bid amount visible on-chain

#### FR-5: Auction Finalization
- **Description:** System determines winner after reveal phase
- **Logic:** Highest revealed bid wins
- **State Update:** Auction status changes to 'finalized'
- **Verification:** All participants can verify winner on blockchain

### Non-Functional Requirements

#### NFR-1: Performance
- Frontend response time: < 200ms for UI interactions
- API response time: < 500ms for database queries
- Blockchain transaction confirmation: 1-3 blocks (~10-30 seconds)

#### NFR-2: Security
- Zero-knowledge bid encryption using Aleo cryptography
- SQL injection prevention via parameterized queries
- CORS protection on API endpoints
- Wallet signature verification for transactions

#### NFR-3: Scalability
- Support for unlimited concurrent auctions
- Database schema optimized for read-heavy workloads
- Frontend optimized for 4-column responsive grid

#### NFR-4: Usability
- Intuitive duration selector (hours/minutes, not blocks)
- Real-time block height display
- Transaction status tracking with visual feedback
- Mobile-responsive design

---

## Technology Stack

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 18.x | UI framework |
| **Vite** | 5.x | Build tool and dev server |
| **@demox-labs/aleo-wallet-adapter-react** | Latest | Wallet integration |
| **@demox-labs/aleo-wallet-adapter-leo** | Latest | Leo Wallet support |

**Frontend Architecture:**
- Component-based architecture
- Custom hooks for blockchain interaction
- RESTful API client for backend communication
- Responsive CSS with theme support (light/dark)

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| **Node.js** | 18.x+ | Runtime environment |
| **Express** | 4.x | Web framework |
| **PostgreSQL** | 15.x | Production database (Render) |
| **sql.js** | 1.10.x | Development database (SQLite) |
| **cors** | 2.8.x | Cross-origin resource sharing |
| **dotenv** | 16.x | Environment configuration |

**Backend Features:**
- RESTful API with full CRUD operations
- Database abstraction layer (PostgreSQL/SQLite)
- CORS-enabled for cross-origin requests
- Environment-based configuration
- Production deployment on Render
- Auto-scaling and health monitoring

### Blockchain

| Technology | Version | Purpose |
|------------|---------|---------|
| **Aleo** | Testnet3 | Layer-1 blockchain |
| **Leo** | 1.9.0+ | Smart contract language |
| **sealed_auction.aleo** | 2.0 | Enhanced auction contract with payments |
| **credits.aleo** | System | Native token for payments |

**Smart Contract Features:**
- Zero-knowledge bid encryption
- **Real credit escrow and settlement**
- **Automatic refund system**
- Time-locked reveals using block height
- On-chain auction state management
- Cryptographic proof verification
- **Payment atomicity guarantees**

### Database

| Component | Technology | Details |
|-----------|------------|---------|
| **Production** | PostgreSQL 15+ | Render cloud database |
| **Development** | SQLite | Local file-based database |
| **Implementation** | sql.js + pg | Universal database adapter |
| **Storage** | Cloud + Local | Production cloud, dev local |

**Enhanced Database Schema:**
```sql
-- Main auctions table
auctions (
    item_id INTEGER PRIMARY KEY,
    item_name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    category TEXT,
    creator_address TEXT NOT NULL,
    start_block INTEGER NOT NULL,
    end_block INTEGER NOT NULL,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

-- New bids tracking table
bids (
    id SERIAL PRIMARY KEY,
    auction_id INTEGER REFERENCES auctions(item_id),
    bidder_address TEXT NOT NULL,
    amount BIGINT NOT NULL,
    transaction_id TEXT,
    status TEXT DEFAULT 'placed',
    created_at TIMESTAMP
);

-- New auction statistics
auction_stats (
    auction_id INTEGER PRIMARY KEY,
    total_bids INTEGER DEFAULT 0,
    highest_bid BIGINT DEFAULT 0,
    winner_address TEXT,
    settled BOOLEAN DEFAULT FALSE
);
```

### Development Tools

| Tool | Purpose | Notes |
|------|---------|--------|
| **Git** | Version control | Required for cloning |
| **npm** | Package management | Node.js package manager |
| **Vite** | Frontend build tool | Fast development server |
| **Render** | Backend hosting | Production deployment |
| **Vercel** | Frontend hosting | Production deployment |
| **Leo CLI** | Smart contract deployment | Aleo blockchain interaction |

---

## Quick Start

### 🚀 Option 1: Auto-Launch (Windows)

Double-click the provided launcher script:

```
START_PLATFORM.bat
```

This automatically:
- Installs all dependencies
- Starts backend server (port 3001)
- Starts frontend development server (port 5174)
- Opens platform in your browser

### 🌐 Option 2: Production Deployment

**Frontend (Vercel):**
- Connects to: https://your-auction-frontend.vercel.app

**Backend (Render):**  
- API Base URL: https://your-auction-api.onrender.com

### 🔧 Option 3: Manual Development Setup

Continue to [Installation](#installation) section below.

---

## Installation

### Prerequisites

- Node.js 18.x or higher
- npm 9.x or higher
- Leo Wallet browser extension
- Git

### Clone Repository

```bash
git clone https://github.com/yourusername/sealed-bid-auction.git
cd sealed-bid-auction
```

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Backend runs on: `http://localhost:3001`

### Frontend Setup

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Frontend runs on: `http://localhost:5174`

### Environment Configuration

**Backend (.env):**
```env
PORT=3001
DATABASE_PATH=./database.sqlite
NODE_ENV=development
CORS_ORIGIN=http://localhost:5174
```

**Frontend (.env.local):**
```env
VITE_ALEO_PROGRAM_ID=sealed_auction.aleo
VITE_ALEO_NETWORK=testnet3
VITE_API_URL=http://localhost:3001/api
VITE_ALEO_EXPLORER_URL=https://explorer.aleo.org
```

---

## Usage

### Creating an Auction

1. Navigate to `http://localhost:5174`
2. Connect Leo Wallet
3. Click "Create Auction"
4. Fill in auction details:
   - Item ID (unique number)
   - Item Name (descriptive title)
   - Description (optional details)
   - Image URL (optional)
   - Category (NFT, Art, Collectibles, etc.)
   - Duration (15 minutes to 1 week)
5. Submit transaction
6. Confirm in wallet

### Placing a Bid

1. Browse active auctions
2. Select auction to view details
3. Enter bid amount (in ALEO)
4. Submit encrypted bid transaction
5. Confirm in wallet
6. Bid encrypted on blockchain

### Revealing Bids

1. Wait for auction to end
2. Click "Reveal Bids"
3. Submit reveal transaction
4. Bid amount becomes visible

### Finalizing Auction

1. After all bids revealed
2. Click "Finalize Auction"
3. Smart contract determines winner
4. Winner recorded on-chain

---

## Smart Contract

### Deployed Contract

**Program ID:** `sealed_auction.aleo`  
**Network:** Aleo Testnet3  
**Transaction:** `at1kgz3qy7hn6ajav6redml5lnmuj7fheg7tmyqkmtx5kfa49eckg9sghfaef`

### Contract Functions

#### create_auction

```leo
async transition create_auction(
    public item_id: u64,
    public duration_blocks: u32,
    public start_block: u32
) -> (AuctionToken, Future)
```

**Purpose:** Create new sealed-bid auction  
**Inputs:** Item ID, duration in blocks, starting block  
**Output:** Auction token record, finalize future  

#### place_bid

```leo
async transition place_bid(
    public auction_id: u64,
    private amount: u64,
    public current_block: u32
) -> (SealedBid, Receipt, Future)
```

**Purpose:** Place encrypted bid  
**Inputs:** Auction ID, bid amount (private), current block  
**Output:** Encrypted bid record, receipt, finalize future  

#### reveal_bid

```leo
async transition reveal_bid(
    bid: SealedBid,
    public current_block: u32
) -> (SealedBid, Future)
```

**Purpose:** Reveal encrypted bid after auction ends  
**Inputs:** Sealed bid record, current block  
**Output:** Revealed bid record, finalize future  

#### finalize_auction

```leo
async transition finalize_auction(
    winning_bid: SealedBid
) -> (SealedBid, Future)
```

**Purpose:** Determine auction winner  
**Inputs:** Winning bid record  
**Output:** Winning bid, finalize future  

### On-Chain State

**Mappings:**
- `auction_status: u64 => u8` - Auction status tracking
- `auction_end_blocks: u64 => u32` - End block heights
- `auction_creators: u64 => address` - Auction creators
- `auction_counter: u8 => u64` - Total auction count

---

## API Documentation

### Base URL

```
http://localhost:3001/api
```

### Endpoints

#### POST /auctions

Create auction metadata

**Request:**
```json
{
  "item_id": 12345,
  "item_name": "Rare Galaxy NFT #777",
  "description": "Limited edition artwork",
  "image_url": "https://example.com/image.png",
  "category": "NFT",
  "creator_address": "aleo1...",
  "start_block": 99900,
  "end_block": 100260
}
```

**Response:**
```json
{
  "success": true,
  "auction": { ... }
}
```

#### GET /auctions

Retrieve all auctions

**Query Parameters:**
- `category` (optional): Filter by category

**Response:**
```json
{
  "success": true,
  "auctions": [...]
}
```

#### GET /auctions/:item_id

Get single auction

**Response:**
```json
{
  "success": true,
  "auction": { ... }
}
```

#### PUT /auctions/:item_id

Update auction metadata

**Request:**
```json
{
  "item_name": "Updated Name",
  "description": "Updated description"
}
```

---

## Project Structure

```
sealed-bid-auction/
├── frontend/                 # React application
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── hooks/           # Custom hooks
│   │   ├── services/        # API clients
│   │   └── index.css        # Styles
│   └── package.json
│
├── backend/                  # Express API
│   ├── src/
│   │   ├── controllers/     # Request handlers
│   │   ├── routes/          # API routes
│   │   ├── database/        # Database connection
│   │   └── index.js         # Server entry
│   └── package.json
│
└── leo-program/              # Smart contract
    ├── src/
    │   └── main.leo         # Contract source
    ├── program.json         # Contract metadata
    └── build/               # Compiled output
```

---

## Contributing

Contributions are welcome. Please follow these guidelines:

1. Fork the repository
2. Create feature branch (`git checkout -b feature/YourFeature`)
3. Commit changes (`git commit -m 'Add YourFeature'`)
4. Push to branch (`git push origin feature/YourFeature`)
5. Open Pull Request

---

## License

MIT License

---

## Contact

For questions or support, please open an issue on GitHub.

---

## Acknowledgments

Built with:
- Aleo blockchain platform
- Leo programming language
- React and Express frameworks
