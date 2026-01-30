import express from 'express';
import { auctionController } from '../controllers/auctionController.js';

const router = express.Router();

// Create auction metadata
router.post('/', auctionController.createAuction);

// Get all auctions
router.get('/', auctionController.getAllAuctions);

// Get single auction
router.get('/:item_id', auctionController.getAuction);

// Update auction
router.put('/:item_id', auctionController.updateAuction);

// Delete auction
router.delete('/:item_id', auctionController.deleteAuction);

// Close auction (marks as closed)
router.post('/:item_id/close', auctionController.closeAuction);

// Workflow tracking - Mark bids as revealed (Step 1)
router.post('/:item_id/reveal', auctionController.markBidsRevealed);

// Workflow tracking - Mark auction as finalized (Step 2)
router.post('/:item_id/finalize', auctionController.markAuctionFinalized);

export default router;
