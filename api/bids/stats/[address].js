const { getDatabase } = require('../../db.js');

module.exports = async function handler(req, res) {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    const { address } = req.query;

    if (!address) {
        return res.status(400).json({ error: 'Missing user address' });
    }

    const db = getDatabase();

    try {
        if (req.method === 'GET') {
            // Get user statistics
            const bids = await db.getBidsByUser(address);
            const auctions = await db.getAuctionsByCreator(address);
            
            const stats = {
                totalBids: bids.length,
                totalAuctions: auctions.length,
                activeBids: bids.filter(bid => bid.status === 'placed').length,
                revealedBids: bids.filter(bid => bid.status === 'revealed').length
            };
            
            return res.status(200).json({ success: true, stats });
        } else {
            res.setHeader('Allow', ['GET', 'OPTIONS']);
            return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
        }
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};