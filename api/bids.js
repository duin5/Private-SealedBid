const { getDatabase } = require('./db.js');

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

    const db = getDatabase();

    try {
        if (req.method === 'GET') {
            // Get all bids (for admin/debugging)
            const bids = await db.getAllBids();
            return res.status(200).json({ success: true, bids });
        } 
        
        else if (req.method === 'POST') {
            // Create new bid
            const { auction_id, bidder_address, amount, transaction_id } = req.body;
            
            if (!auction_id || !bidder_address) {
                return res.status(400).json({ error: 'Missing required fields: auction_id, bidder_address' });
            }

            const bid = await db.createBid({
                auction_id: parseInt(auction_id), 
                bidder_address, 
                amount: amount ? parseFloat(amount) : null, 
                transaction_id,
                status: 'placed'
            });

            return res.status(201).json({ success: true, bid });
        }
        
        else {
            res.setHeader('Allow', ['GET', 'POST', 'OPTIONS']);
            return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
        }
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};