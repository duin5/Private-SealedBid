// The 'sealed_auction' program - Privacy-Preserving Sealed-Bid Auctions on Aleo
// Leo 3.4.0 Compatible Version (Simplified - No Payments)

program sealed_auction.aleo {
    
    // =====================================
    // RECORDS - Private Data Structures
    // =====================================
    
    // Auction record - represents an active auction
    record AuctionToken {
        owner: address,           // Auction creator/auctioneer
        item_id: u64,            // Unique identifier for the item being auctioned
        auction_id: u64,         // Unique auction identifier
        end_block: u32,          // Block height when auction ends
        is_finalized: bool,      // Whether winner has been determined
    }
    
    // Sealed bid - encrypted bid that keeps amount private
    record SealedBid {
        owner: address,          // Bidder's address
        auction_id: u64,         // Which auction this bid is for
        amount: u64,             // Bid amount (PRIVATE until reveal)
        is_revealed: bool,       // Whether this bid has been revealed
        bidder: address,         // Original bidder (for verification)
    }
    
    // Proof receipt of bid placement
    record Receipt {
        owner: address,          // Bidder
        auction_id: u64,         // Auction ID
        bid_timestamp: u32,      // Block height when bid was placed
    }
    
    
    // =====================================
    // MAPPINGS - On-chain Public State
    // =====================================
    
    // Track auction status: 0=active, 1=ended, 2=finalized
    mapping auction_status: u64 => u8;
    
    // Store auction end blocks for validation
    mapping auction_end_blocks: u64 => u32;
    
    // Count total auctions created
    mapping auction_counter: u8 => u64;
    
    // Track auction creators
    mapping auction_creators: u64 => address;
    
    
    // =====================================
    // CONSTRUCTOR - Required for Consensus V9+
    // =====================================
    
    @noupgrade
    async constructor() {
        // Leo compiler automatically generates initialization logic
    }
    
    
    // =====================================
    // TRANSITIONS - Public Functions
    // =====================================
    
    /**
     * Create a new sealed-bid auction
     */
    async transition create_auction(
        public item_id: u64,
        public duration_blocks: u32,
        public start_block: u32
    ) -> (AuctionToken, Future) {
        // Calculate auction ID and end block in finalize where block.height is available
        let auction_token: AuctionToken = AuctionToken {
            owner: self.signer,
            item_id: item_id,
            auction_id: item_id, // Will be updated with proper ID
            end_block: start_block + duration_blocks,
            is_finalized: false,
        };
        
        return (auction_token, finalize_create_auction(item_id, start_block + duration_blocks, self.signer));
    }
    
    async function finalize_create_auction(item_id: u64, end_block: u32, creator: address) {
        // Set auction as active (status = 0)
        Mapping::set(auction_status, item_id, 0u8);
        
        // Store end block
        Mapping::set(auction_end_blocks, item_id, end_block);
        
        // Store creator
        Mapping::set(auction_creators, item_id, creator);
        
        // Increment auction counter
        let current_count: u64 = Mapping::get_or_use(auction_counter, 0u8, 0u64);
        Mapping::set(auction_counter, 0u8, current_count + 1u64);
    }
    
    
    /**
     * Place a sealed bid - amount stays PRIVATE
     */
    async transition place_bid(
        public auction_id: u64,
        private amount: u64,
        public current_block: u32
    ) -> (SealedBid, Receipt, Future) {
        // Create encrypted bid record
        let new_bid: SealedBid = SealedBid {
            owner: self.signer,
            auction_id: auction_id,
            amount: amount,           // This stays PRIVATE!
            is_revealed: false,
            bidder: self.signer,
        };
        
        // Create receipt for bidder to track their bid
        let receipt: Receipt = Receipt {
            owner: self.signer,
            auction_id: auction_id,
            bid_timestamp: current_block,
        };
        
        return (new_bid, receipt, finalize_place_bid(auction_id, current_block));
    }
    
    async function finalize_place_bid(auction_id: u64, current_block: u32) {
        // Verify auction exists and is active
        let status: u8 = Mapping::get(auction_status, auction_id);
        assert_eq(status, 0u8); // Must be active
        
        // Verify auction hasn't ended yet
        let end_block: u32 = Mapping::get(auction_end_blocks, auction_id);
        assert(current_block < end_block);
    }
    
    
    /**
     * Reveal a bid after auction ends - TIME-LOCKED
     */
    async transition reveal_bid(
        bid: SealedBid,
        public current_block: u32
    ) -> (SealedBid, Future) {
        // Create revealed bid (amount becomes visible)
        let revealed_bid: SealedBid = SealedBid {
            owner: bid.owner,
            auction_id: bid.auction_id,
            amount: bid.amount,
            is_revealed: true,
            bidder: bid.bidder,
        };
        
        return (revealed_bid, finalize_reveal_bid(bid.auction_id, current_block));
    }
    
    async function finalize_reveal_bid(auction_id: u64, current_block: u32) {
        // TIME-LOCK: Can only reveal after auction ends
        let end_block: u32 = Mapping::get(auction_end_blocks, auction_id);
        assert(current_block >= end_block);
        
        // Update auction status to ended (1) if still active
        let status: u8 = Mapping::get(auction_status, auction_id);
        if (status == 0u8) {
            Mapping::set(auction_status, auction_id, 1u8);
        }
    }
    
    
    /**
     * Finalize auction and determine winner
     */
    async transition finalize_auction(
        winning_bid: SealedBid
    ) -> (SealedBid, Future) {
        // Verify bid is revealed
        assert_eq(winning_bid.is_revealed, true);
        
        return (winning_bid, finalize_finalize_auction(winning_bid.auction_id));
    }
    
    async function finalize_finalize_auction(auction_id: u64) {
        // Mark auction as finalized (status = 2)
        Mapping::set(auction_status, auction_id, 2u8);
    }
    
    
    /**
     * Close an auction without bids or with single bid
     */
    async transition close_auction(
        auction: AuctionToken,
        bid: SealedBid
    ) -> (SealedBid, Future) {
        // Verify auction belongs to caller (only creator can close)
        assert_eq(auction.owner, self.signer);
        
        // Verify bid is for this auction
        assert_eq(bid.auction_id, auction.auction_id);
        
        // Verify bid is revealed
        assert_eq(bid.is_revealed, true);
        
        return (bid, finalize_close_auction(auction.auction_id, auction.owner));
    }
    
    async function finalize_close_auction(auction_id: u64, creator: address) {
        // Verify caller is the creator
        let stored_creator: address = Mapping::get(auction_creators, auction_id);
        assert_eq(stored_creator, creator);
        
        // Mark as finalized
        Mapping::set(auction_status, auction_id, 2u8);
    }
}
