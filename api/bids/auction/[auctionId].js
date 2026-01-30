const { getDatabase } = require('../db.js');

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

    const { auctionId } = req.query;

    if (!auctionId) {
        return res.status(400).json({ error: 'Missing auction ID' });
    }

    const db = getDatabase();

    try {
        if (req.method === 'GET') {
            // Get bids for specific auction
            const bids = await db.getBidsByAuction(parseInt(auctionId));
            return res.status(200).json({ success: true, bids });
        } else {
            res.setHeader('Allow', ['GET', 'OPTIONS']);
            return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
        }
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};