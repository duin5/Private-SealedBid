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
            // Get all auctions
            const auctions = await db.getAllAuctions();
            return res.status(200).json({ auctions });
        } 
        
        else if (req.method === 'POST') {
            // Create new auction
            const { title, description, creator_address, minimum_bid, end_time } = req.body;
            
            if (!title || !creator_address || !minimum_bid || !end_time) {
                return res.status(400).json({ error: 'Missing required fields' });
            }

            const auction = await db.createAuction({
                title, 
                description, 
                creator_address, 
                minimum_bid: parseFloat(minimum_bid), 
                end_time
            });

            return res.status(201).json({ auction });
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