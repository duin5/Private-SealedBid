module.exports = function handler(req, res) {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method === 'GET') {
        // Return a mock block height for Aleo testnet
        // In a real implementation, this would fetch from Aleo network
        const mockBlockHeight = Math.floor(Date.now() / 30000) + 99000; // Increments every 30 seconds
        
        return res.status(200).json({ 
            success: true,
            height: mockBlockHeight,
            source: 'mock',
            note: 'Using mock block height for demo - connect to Aleo network for live data',
            network: 'testnetbeta',
            timestamp: new Date().toISOString()
        });
    }

    res.setHeader('Allow', ['GET', 'OPTIONS']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
};