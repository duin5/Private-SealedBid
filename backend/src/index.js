import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import auctionRoutes from './routes/auctions.js';
import bidRoutes from './routes/bids.js';
import './database/db.js'; // Initialize database

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware - allow all origins for Replit environment
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/auctions', auctionRoutes);
app.use('/api/bids', bidRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Sealed Auction API is running' });
});

// Track last known block height for consistent simulation
let lastKnownBlockHeight = null;
let lastKnownBlockTime = null;

// Proxy for Aleo block height to avoid CORS issues
app.get('/api/block-height', async (req, res) => {
    const endpoints = [
        'https://api.explorer.provable.com/v1/testnet/latest/height',
        'https://api.explorer.aleo.org/v1/testnet3/latest/height',
        'https://vm.aleo.org/api/testnet3/latest/height',
    ];

    for (const endpoint of endpoints) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            
            const response = await fetch(endpoint, { signal: controller.signal });
            clearTimeout(timeoutId);
            
            if (response.ok) {
                const data = await response.json();
                const height = typeof data === 'number' ? data : data.height;
                if (height && height > 0) {
                    // Store this as our reference point
                    lastKnownBlockHeight = height;
                    lastKnownBlockTime = Date.now();
                    return res.json({ success: true, height, source: 'live' });
                }
            }
        } catch (err) {
            continue;
        }
    }

    // Fallback: If we have a previous known height, extrapolate from it
    // Aleo produces ~1 block every 15 seconds
    if (lastKnownBlockHeight && lastKnownBlockTime) {
        const secondsElapsed = Math.floor((Date.now() - lastKnownBlockTime) / 1000);
        const blocksElapsed = Math.floor(secondsElapsed / 15);
        const estimatedHeight = lastKnownBlockHeight + blocksElapsed;
        return res.json({ 
            success: true, 
            height: estimatedHeight, 
            source: 'extrapolated',
            note: 'Based on last known block height'
        });
    }

    // Last resort: Return a reasonable testnet block height
    // Aleo testnet is around 3+ million blocks as of 2025
    const fallbackHeight = 3500000;
    return res.json({ 
        success: true, 
        height: fallbackHeight, 
        source: 'fallback',
        note: 'API unavailable - using estimated testnet height'
    });
});

// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Sealed Auction API running on port ${PORT}`);
});
