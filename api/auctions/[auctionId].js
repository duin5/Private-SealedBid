const { getDatabase } = require('../db.js');

module.exports = async function handler(req, res) {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    const { auctionId } = req.query;
    const db = getDatabase();

    try {
        if (req.method === 'GET') {
            // Get auction details with bids
            if (!auctionId) {
                return res.status(400).json({ error: 'Auction ID required' });
            }

            const auction = await db.getAuctionById(auctionId);
            if (!auction) {
                return res.status(404).json({ error: 'Auction not found' });
            }

            const bids = await db.getBidsByAuction(auctionId);
            return res.status(200).json({ auction, bids });
        } 
        
        else if (req.method === 'POST') {
            // Place a bid
            const { bidder_address, amount, transaction_id } = req.body;
            
            if (!auctionId || !bidder_address || !amount) {
                return res.status(400).json({ error: 'Missing required fields' });
            }

            const bid = await db.createBid({
                auction_id: parseInt(auctionId),
                bidder_address,
                amount: parseFloat(amount),
                transaction_id
            });

            return res.status(201).json({ bid });
        }
        
        else if (req.method === 'PUT') {
            // Mark bids as revealed
            if (!auctionId) {
                return res.status(400).json({ error: 'Auction ID required' });
            }

            const auction = await db.markBidsRevealed(auctionId);
            return res.status(200).json({ message: 'Bids marked as revealed', auction });
        }
        
        else {
            res.setHeader('Allow', ['GET', 'POST', 'PUT', 'OPTIONS']);
            return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
        }
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};