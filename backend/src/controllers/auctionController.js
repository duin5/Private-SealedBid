import { db, saveDatabase } from '../database/db.js';

export const auctionController = {
    // Create new auction metadata
    createAuction: (req, res) => {
        try {
            const { item_id, item_name, description, image_url, category, creator_address, start_block, end_block } = req.body;

            // Validation
            if (!item_id || !item_name || !creator_address || !start_block || !end_block) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields'
                });
            }

            // Check if auction already exists using prepared statement
            const checkStmt = db.prepare(`SELECT * FROM auctions WHERE item_id = ?`);
            checkStmt.bind([item_id]);
            let exists = false;
            if (checkStmt.step()) {
                exists = true;
            }
            checkStmt.free();

            if (exists) {
                return res.status(409).json({
                    success: false,
                    error: 'Auction with this item_id already exists'
                });
            }

            // Insert into database using prepared statement
            const insertStmt = db.prepare(`
                INSERT INTO auctions (item_id, item_name, description, image_url, category, creator_address, start_block, end_block)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `);
            insertStmt.run([item_id, item_name, description || null, image_url || null, category || null, creator_address, start_block, end_block]);
            insertStmt.free();

            saveDatabase();

            res.json({
                success: true,
                auction: {
                    item_id,
                    item_name,
                    description,
                    image_url,
                    category,
                    creator_address,
                    start_block,
                    end_block
                }
            });
        } catch (error) {
            console.error('Error creating auction:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to create auction'
            });
        }
    },

    // Get all auctions
    getAllAuctions: (req, res) => {
        try {
            const { category, includeClosedAuctions } = req.query;

            // By default, filter out closed auctions
            let query = 'SELECT * FROM auctions WHERE (status IS NULL OR status != \'closed\')';
            let params = [];

            if (category) {
                query += ' AND category = ?';
                params.push(category);
            }

            // Optionally include closed auctions
            if (includeClosedAuctions === 'true') {
                query = 'SELECT * FROM auctions';
                if (category) {
                    query += ' WHERE category = ?';
                }
            }

            query += ' ORDER BY created_at DESC';

            const stmt = db.prepare(query);
            if (params.length > 0) {
                stmt.bind(params);
            }

            const auctions = [];
            while (stmt.step()) {
                auctions.push(stmt.getAsObject());
            }
            stmt.free();

            res.json({
                success: true,
                auctions
            });
        } catch (error) {
            console.error('Error fetching auctions:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch auctions'
            });
        }
    },

    // Get single auction
    getAuction: (req, res) => {
        try {
            const { item_id } = req.params;

            const stmt = db.prepare(`SELECT * FROM auctions WHERE item_id = ?`);
            stmt.bind([parseInt(item_id)]);

            let auction = null;
            if (stmt.step()) {
                auction = stmt.getAsObject();
            }
            stmt.free();

            if (!auction) {
                return res.status(404).json({
                    success: false,
                    error: 'Auction not found'
                });
            }

            res.json({
                success: true,
                auction
            });
        } catch (error) {
            console.error('Error fetching auction:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch auction'
            });
        }
    },

    // Update auction
    updateAuction: (req, res) => {
        try {
            const { item_id } = req.params;
            const { item_name, description, image_url, category } = req.body;

            const updates = [];
            const values = [];

            if (item_name) {
                updates.push('item_name = ?');
                values.push(item_name);
            }
            if (description !== undefined) {
                updates.push('description = ?');
                values.push(description);
            }
            if (image_url !== undefined) {
                updates.push('image_url = ?');
                values.push(image_url);
            }
            if (category !== undefined) {
                updates.push('category = ?');
                values.push(category);
            }

            if (updates.length === 0) {
                return res.status(400).json({
                    success: false,
                    error: 'No fields to update'
                });
            }

            updates.push('updated_at = CURRENT_TIMESTAMP');
            values.push(parseInt(item_id));

            const stmt = db.prepare(`
                UPDATE auctions 
                SET ${updates.join(', ')}
                WHERE item_id = ?
            `);
            stmt.run(values);
            stmt.free();

            saveDatabase();

            res.json({
                success: true,
                message: 'Auction updated successfully'
            });
        } catch (error) {
            console.error('Error updating auction:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to update auction'
            });
        }
    },

    // Delete auction
    deleteAuction: (req, res) => {
        try {
            const { item_id } = req.params;

            // Delete associated bids first
            const deleteBidsStmt = db.prepare(`DELETE FROM bids WHERE auction_id = ?`);
            deleteBidsStmt.run([parseInt(item_id)]);
            deleteBidsStmt.free();

            // Delete the auction
            const deleteAuctionStmt = db.prepare(`DELETE FROM auctions WHERE item_id = ?`);
            deleteAuctionStmt.run([parseInt(item_id)]);
            deleteAuctionStmt.free();

            saveDatabase();

            res.json({
                success: true,
                message: 'Auction deleted successfully'
            });
        } catch (error) {
            console.error('Error deleting auction:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to delete auction'
            });
        }
    },

    // Close auction (marks as closed, no one can access it anymore)
    closeAuction: (req, res) => {
        try {
            const { item_id } = req.params;

            // Check workflow state - must have revealed bids and finalized first
            const checkStmt = db.prepare(`SELECT bids_revealed, auction_finalized FROM auctions WHERE item_id = ?`);
            checkStmt.bind([parseInt(item_id)]);
            if (checkStmt.step()) {
                const auction = checkStmt.getAsObject();
                checkStmt.free();
                
                if (!auction.bids_revealed) {
                    return res.status(400).json({
                        success: false,
                        error: 'Cannot close auction: Bids must be revealed first (Step 1)'
                    });
                }
                
                if (!auction.auction_finalized) {
                    return res.status(400).json({
                        success: false,
                        error: 'Cannot close auction: Auction must be finalized first (Step 2)'
                    });
                }
            } else {
                checkStmt.free();
                return res.status(404).json({
                    success: false,
                    error: 'Auction not found'
                });
            }

            // Update auction status to closed
            const stmt = db.prepare(`UPDATE auctions SET status = 'closed', updated_at = CURRENT_TIMESTAMP WHERE item_id = ?`);
            stmt.run([parseInt(item_id)]);
            stmt.free();

            saveDatabase();

            res.json({
                success: true,
                message: 'Auction closed successfully'
            });
        } catch (error) {
            console.error('Error closing auction:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to close auction'
            });
        }
    },

    // Mark bids as revealed (Step 1)
    markBidsRevealed: (req, res) => {
        try {
            const { item_id } = req.params;

            const stmt = db.prepare(`UPDATE auctions SET bids_revealed = 1, updated_at = CURRENT_TIMESTAMP WHERE item_id = ?`);
            stmt.run([parseInt(item_id)]);
            stmt.free();

            saveDatabase();

            res.json({
                success: true,
                message: 'Bids marked as revealed'
            });
        } catch (error) {
            console.error('Error marking bids revealed:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to mark bids as revealed'
            });
        }
    },

    // Mark auction as finalized (Step 2 - requires Step 1 done)
    markAuctionFinalized: (req, res) => {
        try {
            const { item_id } = req.params;

            // Check that bids have been revealed first
            const checkStmt = db.prepare(`SELECT bids_revealed FROM auctions WHERE item_id = ?`);
            checkStmt.bind([parseInt(item_id)]);
            if (checkStmt.step()) {
                const auction = checkStmt.getAsObject();
                checkStmt.free();
                
                if (!auction.bids_revealed) {
                    return res.status(400).json({
                        success: false,
                        error: 'Cannot finalize: Bids must be revealed first (Step 1)'
                    });
                }
            } else {
                checkStmt.free();
                return res.status(404).json({
                    success: false,
                    error: 'Auction not found'
                });
            }

            const stmt = db.prepare(`UPDATE auctions SET auction_finalized = 1, updated_at = CURRENT_TIMESTAMP WHERE item_id = ?`);
            stmt.run([parseInt(item_id)]);
            stmt.free();

            saveDatabase();

            res.json({
                success: true,
                message: 'Auction marked as finalized'
            });
        } catch (error) {
            console.error('Error marking auction finalized:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to mark auction as finalized'
            });
        }
    }
};
