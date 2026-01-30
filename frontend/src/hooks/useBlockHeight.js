import { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export function useBlockHeight() {
    const [blockHeight, setBlockHeight] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [source, setSource] = useState(null);

    useEffect(() => {
        const fetchBlockHeight = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/block-height`);
                const data = await response.json();
                
                if (data.success && data.height) {
                    setBlockHeight(data.height);
                    setSource(data.source || 'unknown');
                    setLoading(false);
                    
                    if (data.source !== 'live') {
                        console.info(`Block height: ${data.height} (${data.source}${data.note ? ': ' + data.note : ''})`);
                    }
                    setError(data.source === 'live' ? null : data.note || null);
                    return;
                }

                throw new Error('Invalid response from block height API');
            } catch (err) {
                console.error('Block height fetch failed:', err.message);
                setLoading(false);
                setError(err.message);
            }
        };

        fetchBlockHeight();
        // Poll every 15 seconds (matches Aleo block time)
        const interval = setInterval(fetchBlockHeight, 15000);
        return () => clearInterval(interval);
    }, []);

    return { blockHeight, loading, error, source };
}
