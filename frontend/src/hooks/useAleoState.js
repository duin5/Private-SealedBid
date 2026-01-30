import { useState, useEffect } from 'react';

/**
 * Custom hook to fetch on-chain auction state from Aleo blockchain
 * @param {string} programId - The deployed Aleo program ID
 * @param {boolean} enabled - Whether to fetch data
 */
export function useAleoAuctions(programId, enabled = true) {
    const [auctions, setAuctions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!enabled || !programId) return;

        const fetchAuctions = async () => {
            setLoading(true);
            setError(null);

            try {
                // Query Aleo explorer API for on-chain mappings
                const response = await fetch(
                    `https://api.explorer.provable.com/v1/testnet/program/${programId}/mapping/auction_status`
                );

                if (!response.ok) {
                    throw new Error('Failed to fetch auction data');
                }

                const data = await response.json();

                // Parse on-chain auction data
                const parsedAuctions = parseAuctionMappings(data);
                setAuctions(parsedAuctions);
            } catch (err) {
                console.error('Error fetching auctions:', err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchAuctions();

        // Poll for updates every 30 seconds
        const interval = setInterval(fetchAuctions, 30000);

        return () => clearInterval(interval);
    }, [programId, enabled]);

    return { auctions, loading, error };
}

/**
 * Parse auction mapping data from Aleo blockchain
 */
function parseAuctionMappings(mappingData) {
    if (!mappingData || !Array.isArray(mappingData)) {
        return [];
    }

    return mappingData
        .filter(item => item.value !== undefined)
        .map(item => ({
            id: parseInt(item.key),
            status: parseInt(item.value),
            // Note: Additional data would come from separate mappings
            // or off-chain storage (IPFS, database)
        }));
}

/**
 * Hook to get current Aleo block height
 */
export function useAleoBlockHeight() {
    const [blockHeight, setBlockHeight] = useState(0);

    useEffect(() => {
        const fetchBlockHeight = async () => {
            try {
                const response = await fetch(
                    'https://api.explorer.provable.com/v1/testnet/latest/height'
                );
                const data = await response.json();
                setBlockHeight(data);
            } catch (err) {
                console.error('Error fetching block height:', err);
            }
        };

        fetchBlockHeight();
        const interval = setInterval(fetchBlockHeight, 10000); // Every 10s

        return () => clearInterval(interval);
    }, []);

    return blockHeight;
}

export default useAleoAuctions;
