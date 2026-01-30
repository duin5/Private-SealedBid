const { Pool } = require('pg');

// Create PostgreSQL connection pool
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Initialize database tables
async function initializeTables() {
    const client = await pool.connect();
    try {
        // Create auctions table
        await client.query(`
            CREATE TABLE IF NOT EXISTS auctions (
                id SERIAL PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT,
                creator_address TEXT NOT NULL,
                minimum_bid DECIMAL(10,2) NOT NULL,
                end_time TIMESTAMP NOT NULL,
                status TEXT DEFAULT 'active',
                bids_revealed BOOLEAN DEFAULT false,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create bids table  
        await client.query(`
            CREATE TABLE IF NOT EXISTS bids (
                id SERIAL PRIMARY KEY,
                auction_id INTEGER NOT NULL,
                bidder_address TEXT NOT NULL,
                amount DECIMAL(10,2),
                transaction_id TEXT,
                block_height INTEGER,
                status TEXT DEFAULT 'placed',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (auction_id) REFERENCES auctions (id)
            )
        `);

        console.log('Database tables initialized');
    } catch (error) {
        console.error('Error initializing tables:', error);
    } finally {
        client.release();
    }
}

// Initialize tables on first import
initializeTables();

function getDatabase() {
    return {
        async getAllAuctions() {
            const client = await pool.connect();
            try {
                const result = await client.query('SELECT * FROM auctions ORDER BY created_at DESC');
                return result.rows;
            } finally {
                client.release();
            }
        },
        
        async getAllBids() {
            const client = await pool.connect();
            try {
                const result = await client.query('SELECT * FROM bids ORDER BY created_at DESC');
                return result.rows;
            } finally {
                client.release();
            }
        },
        
        async createAuction(auctionData) {
            const client = await pool.connect();
            try {
                const result = await client.query(
                    `INSERT INTO auctions (title, description, creator_address, minimum_bid, end_time) 
                     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
                    [auctionData.title, auctionData.description, auctionData.creator_address, 
                     auctionData.minimum_bid, auctionData.end_time]
                );
                return result.rows[0];
            } finally {
                client.release();
            }
        },
        
        async getAuctionById(id) {
            const client = await pool.connect();
            try {
                const result = await client.query('SELECT * FROM auctions WHERE id = $1', [id]);
                return result.rows[0];
            } finally {
                client.release();
            }
        },
        
        async getBidsByAuction(auctionId) {
            const client = await pool.connect();
            try {
                const result = await client.query(
                    'SELECT * FROM bids WHERE auction_id = $1 ORDER BY created_at DESC', 
                    [auctionId]
                );
                return result.rows;
            } finally {
                client.release();
            }
        },
        
        async getBidsByUser(bidderAddress) {
            const client = await pool.connect();
            try {
                const result = await client.query(
                    `SELECT b.*, a.title as auction_title, a.end_time as auction_end_time 
                     FROM bids b 
                     JOIN auctions a ON b.auction_id = a.id 
                     WHERE b.bidder_address = $1 
                     ORDER BY b.created_at DESC`, 
                    [bidderAddress]
                );
                return result.rows;
            } finally {
                client.release();
            }
        },
        
        async getAuctionsByCreator(creatorAddress) {
            const client = await pool.connect();
            try {
                const result = await client.query(
                    'SELECT * FROM auctions WHERE creator_address = $1 ORDER BY created_at DESC', 
                    [creatorAddress]
                );
                return result.rows;
            } finally {
                client.release();
            }
        },
        
        async createBid(bidData) {
            const client = await pool.connect();
            try {
                const result = await client.query(
                    `INSERT INTO bids (auction_id, bidder_address, amount, transaction_id, block_height, status) 
                     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
                    [
                        bidData.auction_id, 
                        bidData.bidder_address, 
                        bidData.amount || null, 
                        bidData.transaction_id, 
                        bidData.block_height || null,
                        bidData.status || 'placed'
                    ]
                );
                return result.rows[0];
            } finally {
                client.release();
            }
        },
        
        async markBidsRevealed(auctionId) {
            const client = await pool.connect();
            try {
                const result = await client.query(
                    'UPDATE auctions SET bids_revealed = true WHERE id = $1 RETURNING *',
                    [auctionId]
                );
                return result.rows[0];
            } finally {
                client.release();
            }
        }
    };
}

module.exports = { getDatabase };