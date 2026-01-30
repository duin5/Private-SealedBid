# Sealed-Bid Auction Platform - Leo Program

This directory contains the Aleo Leo smart contract for privacy-preserving sealed-bid auctions.

## Features

- **Private Bids**: Bid amounts stay encrypted until reveal phase
- **Time-Locked Reveals**: Bids can only be revealed after auction end block
- **On-Chain State**: Auction status tracked publicly, bid amounts private
- **Fair Winner Selection**: Cryptographic comparison of revealed bids

## Program Structure

- `src/main.leo` - Main auction smart contract
- `program.json` - Package manifest
- `.env` - Network configuration

## Local Testing

```bash
# Build the program
leo build

# Create an auction (100 blocks duration)
leo run create_auction 12345u64 100u32

# Place a bid (amount: 1000)
leo run place_bid 1u64 1000u64

# Reveal bid (after end block)
leo run reveal_bid <bid_record>

# Compare bids to find winner
leo run finalize_auction <bid1> <bid2>
```

## Key Transitions

- `create_auction` - Start a new auction
- `place_bid` - Submit encrypted bid
- `reveal_bid` - Decrypt bid after auction ends
- `finalize_auction` - Compare bids and determine winner
- `close_auction` - Finalize with single bid

## Privacy Guarantees

✅ Bid amounts invisible during bidding phase  
✅ No transaction logs leak values  
✅ Time-locked reveals prevent manipulation  
✅ Only auctioneer can finalize
