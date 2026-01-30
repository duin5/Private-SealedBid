const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const auctionAPI = {
    // Create auction metadata
    async createAuction(auctionData) {
        const response = await fetch(`${API_BASE_URL}/auctions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(auctionData),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to create auction');
        }

        return response.json();
    },

    // Get all auctions
    async getAllAuctions(filters = {}) {
        const params = new URLSearchParams(filters);
        const response = await fetch(`${API_BASE_URL}/auctions?${params}`);

        if (!response.ok) {
            throw new Error('Failed to fetch auctions');
        }

        return response.json();
    },

    // Get single auction
    async getAuction(itemId) {
        const response = await fetch(`${API_BASE_URL}/auctions/${itemId}`);

        if (!response.ok) {
            throw new Error('Auction not found');
        }

        return response.json();
    },

    // Update auction
    async updateAuction(itemId, updates) {
        const response = await fetch(`${API_BASE_URL}/auctions/${itemId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updates),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to update auction');
        }

        return response.json();
    },

    // Close auction (marks as closed, no one can access it anymore)
    async closeAuction(itemId) {
        const response = await fetch(`${API_BASE_URL}/auctions/${itemId}/close`, {
            method: 'POST',
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to close auction');
        }

        return response.json();
    },

    // Mark bids as revealed (Step 1 of workflow)
    async markBidsRevealed(itemId) {
        const response = await fetch(`${API_BASE_URL}/auctions/${itemId}/reveal`, {
            method: 'POST',
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to mark bids as revealed');
        }

        return response.json();
    },

    // Mark auction as finalized (Step 2 of workflow)
    async markAuctionFinalized(itemId) {
        const response = await fetch(`${API_BASE_URL}/auctions/${itemId}/finalize`, {
            method: 'POST',
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to mark auction as finalized');
        }

        return response.json();
    },
};
