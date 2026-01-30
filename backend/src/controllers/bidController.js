import { db, saveDatabase } from '../database/db.js';

// Create a new bid record (without storing bid amount - amounts are private on-chain)
export const createBid = (req, res) => {
    try {
        const { auction_id, bidder_address, transaction_id, block_height } = req.body;

        if (!auction_id || !bidder_address) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: auction_id, bidder_address'
            });
        }

        // Insert bid into database - NO bid_amount stored for privacy
        const stmt = db.prepare(
            `INSERT INTO bids (auction_id, bidder_address, bid_amount, transaction_id, block_height, status) 
             VALUES (?, ?, ?, ?, ?, ?)`
        );
        // bid_amount is set to 0 - actual amount is encrypted on-chain
        stmt.run([auction_id, bidder_address, 0, transaction_id || null, block_height || null, 'pending']);
        stmt.free();

        saveDatabase();

        res.json({
            success: true,
            message: 'Bid recorded successfully (amount encrypted on-chain)'
        });
    } catch (error) {
        console.error('Error creating bid:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get all bids for a specific user (no amounts returned)
export const getUserBids = (req, res) => {
    try {
        const { address } = req.params;

        const stmt = db.prepare(`
            SELECT 
                b.id,
                b.auction_id,
                b.bidder_address,
                b.transaction_id,
                b.block_height,
                b.status,
                b.created_at,
                a.item_name,
                a.category,
                a.end_block
            FROM bids b
            LEFT JOIN auctions a ON b.auction_id = a.item_id
            WHERE b.bidder_address = ?
            ORDER BY b.created_at DESC
        `);
        stmt.bind([address]);
        
        const bids = [];
        while (stmt.step()) {
            const row = stmt.getAsObject();
            bids.push(row);
        }
        stmt.free();

        res.json({ success: true, bids });
    } catch (error) {
        console.error('Error fetching user bids:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get all bids for a specific auction (no amounts returned - privacy preserved)
export const getAuctionBids = (req, res) => {
    try {
        const { auctionId } = req.params;

        const stmt = db.prepare(`
            SELECT 
                id,
                auction_id,
                bidder_address,
                transaction_id,
                block_height,
                status,
                created_at
            FROM bids
            WHERE auction_id = ?
            ORDER BY created_at DESC
        `);
        stmt.bind([parseInt(auctionId)]);
        
        const bids = [];
        while (stmt.step()) {
            const row = stmt.getAsObject();
            bids.push(row);
        }
        stmt.free();

        res.json({ success: true, bids });
    } catch (error) {
        console.error('Error fetching auction bids:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};


// Get user statistics
export const getUserStats = (req, res) => {
    try {
        const { address } = req.params;

        // Get total bids
        const totalBidsStmt = db.prepare(`SELECT COUNT(*) as count FROM bids WHERE bidder_address = ?`);
        totalBidsStmt.bind([address]);
        let totalBids = 0;
        if (totalBidsStmt.step()) {
            totalBids = totalBidsStmt.getAsObject().count || 0;
        }
        totalBidsStmt.free();

        // Get active bids (pending status)
        const activeBidsStmt = db.prepare(`SELECT COUNT(*) as count FROM bids WHERE bidder_address = ? AND status = 'pending'`);
        activeBidsStmt.bind([address]);
        let activeBids = 0;
        if (activeBidsStmt.step()) {
            activeBids = activeBidsStmt.getAsObject().count || 0;
        }
        activeBidsStmt.free();

        // Get created auctions
        const createdAuctionsStmt = db.prepare(`SELECT COUNT(*) as count FROM auctions WHERE creator_address = ?`);
        createdAuctionsStmt.bind([address]);
        let createdAuctions = 0;
        if (createdAuctionsStmt.step()) {
            createdAuctions = createdAuctionsStmt.getAsObject().count || 0;
        }
        createdAuctionsStmt.free();

        res.json({
            success: true,
            stats: {
                totalBids,
                activeBids,
                createdAuctions,
                revealedBids: totalBids - activeBids
            }
        });
    } catch (error) {
        console.error('Error fetching user stats:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Update bid status (after reveal or confirmation)
export const updateBidStatus = (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['pending', 'confirmed', 'revealed'].includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid status. Must be: pending, confirmed, or revealed'
            });
        }

        const stmt = db.prepare(`UPDATE bids SET status = ? WHERE id = ?`);
        stmt.run([status, parseInt(id)]);
        stmt.free();
        saveDatabase();

        res.json({ success: true, message: 'Bid status updated' });
    } catch (error) {
        console.error('Error updating bid status:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
