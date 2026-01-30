const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const bidAPI = {
    // Create a new bid record
    createBid: async (bidData) => {
        const response = await fetch(`${API_BASE_URL}/bids`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bidData)
        });
        return response.json();
    },

    // Get all bids for a specific user
    getUserBids: async (address) => {
        const response = await fetch(`${API_BASE_URL}/bids/user/${address}`);
        return response.json();
    },

    // Get all bids for a specific auction
    getAuctionBids: async (auctionId) => {
        const response = await fetch(`${API_BASE_URL}/bids/auction/${auctionId}`);
        return response.json();
    },

    // Get user statistics
    getUserStats: async (address) => {
        const response = await fetch(`${API_BASE_URL}/bids/stats/${address}`);
        return response.json();
    },

    // Update bid status
    updateBidStatus: async (bidId, status) => {
        const response = await fetch(`${API_BASE_URL}/bids/${bidId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        return response.json();
    }
};
