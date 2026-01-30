import { useState, useEffect } from 'react';

/**
 * TransactionStatus Component
 * 
 * Displays real-time status of Aleo blockchain transactions
 * Shows pending, confirmed, or failed states with visual feedback
 */
function TransactionStatus({ transactionId, onConfirmed, onFailed }) {
    const [status, setStatus] = useState('pending'); // 'pending' | 'confirmed' | 'failed'
    const [confirmations, setConfirmations] = useState(0);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!transactionId) return;

        let timeoutId;
        let attempts = 0;
        const maxAttempts = 60; // Poll for 5 minutes (every 5 seconds)

        const checkTransactionStatus = async () => {
            try {
                const apiEndpoint = import.meta.env.VITE_API_ENDPOINT || 'https://api.explorer.provable.com/v1';
                const response = await fetch(`${apiEndpoint}/testnet3/transaction/${transactionId}`);

                if (response.ok) {
                    const data = await response.json();

                    if (data.type === 'accepted') {
                        setStatus('confirmed');
                        setConfirmations(data.confirmations || 1);

                        if (onConfirmed) {
                            onConfirmed(data);
                        }
                        return; // Stop polling
                    } else if (data.type === 'rejected') {
                        setStatus('failed');
                        setError(data.error || 'Transaction rejected');

                        if (onFailed) {
                            onFailed(data);
                        }
                        return; // Stop polling
                    }
                }

                // Transaction not found yet or still pending
                attempts++;

                if (attempts >= maxAttempts) {
                    setStatus('failed');
                    setError('Transaction confirmation timeout');

                    if (onFailed) {
                        onFailed({ error: 'Timeout' });
                    }
                    return;
                }

                // Continue polling
                timeoutId = setTimeout(checkTransactionStatus, 5000);

            } catch (err) {
                console.error('Error checking transaction status:', err);
                attempts++;

                if (attempts >= maxAttempts) {
                    setStatus('failed');
                    setError('Failed to verify transaction');

                    if (onFailed) {
                        onFailed({ error: err.message });
                    }
                } else {
                    // Retry on network errors
                    timeoutId = setTimeout(checkTransactionStatus, 5000);
                }
            }
        };

        // Start polling immediately
        checkTransactionStatus();

        // Cleanup on unmount
        return () => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        };
    }, [transactionId, onConfirmed, onFailed]);

    if (!transactionId) return null;

    return (
        <div className={`transaction-status transaction-status-${status}`}>
            <div className="status-header">
                {status === 'pending' && (
                    <>
                        <div className="spinner"></div>
                        <span className="status-text">Confirming transaction...</span>
                    </>
                )}

                {status === 'confirmed' && (
                    <>
                        <div className="icon icon-success">✓</div>
                        <span className="status-text">Transaction confirmed!</span>
                    </>
                )}

                {status === 'failed' && (
                    <>
                        <div className="icon icon-error">✗</div>
                        <span className="status-text">Transaction failed</span>
                    </>
                )}
            </div>

            <div className="status-details">
                <div className="detail-row">
                    <span className="detail-label">Transaction ID:</span>
                    <a
                        href={`https://explorer.aleo.org/transaction/${transactionId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="detail-value transaction-link"
                    >
                        {transactionId.slice(0, 12)}...{transactionId.slice(-8)}
                    </a>
                </div>

                {confirmations > 0 && (
                    <div className="detail-row">
                        <span className="detail-label">Confirmations:</span>
                        <span className="detail-value">{confirmations}</span>
                    </div>
                )}

                {error && (
                    <div className="detail-row error-row">
                        <span className="detail-label">Error:</span>
                        <span className="detail-value">{error}</span>
                    </div>
                )}
            </div>
        </div>
    );
}

export default TransactionStatus;
