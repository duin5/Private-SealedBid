import express from 'express';
import { createBid, getUserBids, getAuctionBids, getUserStats, updateBidStatus } from '../controllers/bidController.js';

const router = express.Router();

// Create a new bid
router.post('/', createBid);

// Get all bids for a user
router.get('/user/:address', getUserBids);

// Get all bids for a specific auction
router.get('/auction/:auctionId', getAuctionBids);

// Get user statistics
router.get('/stats/:address', getUserStats);

// Update bid status
router.patch('/:id/status', updateBidStatus);

export default router;
