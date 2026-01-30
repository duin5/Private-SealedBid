import { useState, useEffect } from 'react';
import { useWallet } from '@demox-labs/aleo-wallet-adapter-react';
import { Transaction, WalletAdapterNetwork } from '@demox-labs/aleo-wallet-adapter-base';
import { auctionAPI } from '../services/auctionAPI';
import { useBlockHeight } from '../hooks/useBlockHeight';

function CreateAuction({ onAuctionCreated, onCancel }) {
    const { publicKey, requestTransaction, connected } = useWallet();
    const { blockHeight, loading: blockLoading, source } = useBlockHeight();
    const [itemName, setItemName] = useState('');
    const [description, setDescription] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [minBid, setMinBid] = useState('');
    const [category, setCategory] = useState('NFT');
    const [durationHours, setDurationHours] = useState('1');
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState('');
    const [validationErrors, setValidationErrors] = useState({});

    // Convert hours to blocks - Aleo Testnet Beta block times
    // Aleo testnet produces blocks every ~15 seconds on average (confirmed from network behavior)
    const SECONDS_PER_BLOCK = 15;
    const BLOCKS_PER_HOUR = Math.floor(3600 / SECONDS_PER_BLOCK); // 3600 seconds / 15 = 240 blocks/hour
    
    const getDurationBlocks = (hours) => {
        return Math.floor(parseFloat(hours) * BLOCKS_PER_HOUR);
    };

    const getBlocksDisplay = (hours) => {
        const blocks = getDurationBlocks(hours);
        const minutes = Math.round((blocks * SECONDS_PER_BLOCK) / 60);
        if (minutes < 60) {
            return `${blocks} blocks (~${minutes} minutes)`;
        } else {
            const hrs = (minutes / 60).toFixed(1);
            return `${blocks} blocks (~${hrs} hours)`;
        }
    };

    // Form validation
    const validateForm = () => {
        const errors = {};
        
        // Item Name validation (required, max 255 chars)
        if (!itemName.trim()) {
            errors.itemName = 'Item name is required';
        } else if (itemName.length > 255) {
            errors.itemName = 'Item name must be 255 characters or less';
        }
        
        // Minimum bid validation (required, positive decimal)
        if (!minBid.trim()) {
            errors.minBid = 'Minimum bid is required';
        } else {
            const bidValue = parseFloat(minBid);
            if (isNaN(bidValue)) {
                errors.minBid = 'Minimum bid must be a valid number';
            } else if (bidValue <= 0) {
                errors.minBid = 'Minimum bid must be greater than 0';
            } else if (bidValue > 999999999.99) {
                errors.minBid = 'Minimum bid too large (max: 999,999,999.99)';
            }
        }
        
        // Duration validation
        const duration = parseFloat(durationHours);
        if (isNaN(duration) || duration <= 0) {
            errors.duration = 'Duration must be a positive number';
        } else if (duration > 168) { // Max 1 week
            errors.duration = 'Duration cannot exceed 168 hours (1 week)';
        }
        
        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setValidationErrors({});

        if (!publicKey) {
            setError('Please connect your wallet first');
            return;
        }

        if (!connected) {
            setError('Wallet not connected. Please connect Leo Wallet.');
            return;
        }

        // Validate form
        if (!validateForm()) {
            setError('Please fix the validation errors above');
            return;
        }

        const durationBlocks = getDurationBlocks(durationHours);

        // Check that we have a valid block height
        if (!blockHeight || blockHeight < 1000000) {
            setError('Unable to get current block height. Please wait and try again.');
            return;
        }

        setIsCreating(true);

        try {
            const programId = import.meta.env.VITE_ALEO_PROGRAM_ID || 'sealed_auction.aleo';
            const currentBlock = blockHeight;
            const endTimestamp = new Date(Date.now() + (parseFloat(durationHours) * 60 * 60 * 1000));
            
            console.log(`📊 Creating auction ending at: ${endTimestamp}`);

            // Step 1: Save metadata to database FIRST
            console.log('💾 Saving auction metadata to database...');
            const dbResult = await auctionAPI.createAuction({
                title: itemName,
                description: description || null,
                creator_address: publicKey,
                minimum_bid: parseFloat(minBid),
                end_time: endTimestamp.toISOString()
            });
            console.log('✅ Metadata saved:', dbResult);

            // Generate auction ID from database
            const auctionId = dbResult.auction.id;
            
            // Step 2: Create blockchain auction
            console.log('⛓️ Creating auction on Aleo blockchain...');
            console.log('Program ID:', programId);
            console.log('Inputs:', [`${auctionId}u64`, `${durationBlocks}u32`, `${currentBlock}u32`]);

            // Create transaction object with network parameter
            console.log('Wallet status:', { connected, publicKey });

            const inputs = [`${auctionId}u64`, `${durationBlocks}u32`, `${currentBlock}u32`];
            const fee = 2000000; // 2 ALEO

            console.log('Creating transaction with:', {
                address: publicKey,
                network: 'testnetbeta',
                programId,
                functionName: 'create_auction',
                inputs,
                fee
            });

            // Use Transaction.createTransaction with PUBLIC fee
            const aleoTransaction = Transaction.createTransaction(
                publicKey,
                'testnetbeta',
                programId,
                'create_auction',
                inputs,
                fee,
                false // feePrivate = false (use public fee instead)
            );

            console.log('Transaction object created:', aleoTransaction);

            const transactionId = await requestTransaction(aleoTransaction);

            console.log('✅ Blockchain transaction submitted:', transactionId);

            const newAuction = {
                id: auctionId,
                title: itemName,
                creator_address: publicKey,
                minimum_bid: parseFloat(minBid),
                end_time: endTimestamp.toISOString(),
                status: 'active',
                bids: [],
                transactionId: transactionId,
                createdAt: new Date().toISOString()
            };

            onAuctionCreated(newAuction);
            setIsCreating(false);

        } catch (err) {
            console.error('❌ Auction creation failed:', err);
            setError(err.message || 'Failed to create auction on blockchain');
            setIsCreating(false);
        }
    };

    return (
        <div className="fade-in">
            <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
                <div className="card-header">
                    <h2>Create Sealed-Bid Auction</h2>
                    <p>Start a privacy-preserving auction where bids remain encrypted</p>
                </div>

                <div className="privacy-notice">
                    <svg className="privacy-icon" width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <rect x="5" y="11" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
                        <path d="M7 11V7C7 4.79086 8.79086 3 11 3H13C15.2091 3 17 4.79086 17 7V11" stroke="currentColor" strokeWidth="2" />
                    </svg>
                    <div className="privacy-text">
                        <strong>Privacy Guaranteed:</strong> All bid amounts will be encrypted until the reveal phase.
                        Bidders cannot see each other's bids, preventing front-running.
                    </div>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Item Name *</label>
                        <input
                            type="text"
                            className={`form-input ${validationErrors.itemName ? 'error' : ''}`}
                            placeholder="e.g., Rare Galaxy NFT #777"
                            value={itemName}
                            onChange={(e) => setItemName(e.target.value)}
                            disabled={isCreating}
                            maxLength={255}
                        />
                        {validationErrors.itemName && (
                            <div className="form-error">{validationErrors.itemName}</div>
                        )}
                        <div className="form-hint">
                            Give your auction item a descriptive name
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Minimum Bid (ALEO Credits) *</label>
                        <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            max="999999999.99"
                            className={`form-input ${validationErrors.minBid ? 'error' : ''}`}
                            placeholder="e.g., 100.00"
                            value={minBid}
                            onChange={(e) => setMinBid(e.target.value)}
                            disabled={isCreating}
                        />
                        {validationErrors.minBid && (
                            <div className="form-error">{validationErrors.minBid}</div>
                        )}
                        <div className="form-hint">
                            Minimum amount required to place a bid
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Description (Optional)</label>
                        <textarea
                            className="form-input"
                            placeholder="Describe your item..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            disabled={isCreating}
                            rows={3}
                            maxLength={1000}
                        />
                        <div className="form-hint">
                            Provide additional details about the item
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Image URL (Optional)</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="https://example.com/image.png (optional)"
                            value={imageUrl}
                            onChange={(e) => setImageUrl(e.target.value)}
                            disabled={isCreating}
                        />
                        <div className="form-hint">
                            Link to an image of your item
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Category</label>
                        <select
                            className="form-input"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            disabled={isCreating}
                        >
                            <option value="NFT">NFT</option>
                            <option value="Art">Art</option>
                            <option value="Collectibles">Collectibles</option>
                            <option value="Digital Asset">Digital Asset</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Auction Duration</label>
                        <select
                            className="form-input"
                            value={durationHours}
                            onChange={(e) => setDurationHours(e.target.value)}
                            disabled={isCreating}
                        >
                            <option value="0.25">15 minutes</option>
                            <option value="0.5">30 minutes</option>
                            <option value="1">1 hour</option>
                            <option value="2">2 hours</option>
                            <option value="6">6 hours</option>
                            <option value="12">12 hours</option>
                            <option value="24">1 day</option>
                            <option value="72">3 days</option>
                            <option value="168">1 week</option>
                        </select>
                        <div className="form-hint">
                            {durationHours && getBlocksDisplay(durationHours)}
                        </div>
                    </div>

                    {/* Block Height Info */}
                    <div style={{ 
                        padding: '0.75rem', 
                        background: 'var(--color-surface)', 
                        borderRadius: '8px',
                        border: '1px solid var(--color-border)',
                        marginBottom: '1rem',
                        fontSize: '0.9rem'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span style={{ color: 'var(--color-text-secondary)' }}>Current Block:</span>
                            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-secondary)' }}>
                                {blockLoading ? 'Loading...' : blockHeight?.toLocaleString() || 'N/A'}
                            </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--color-text-secondary)' }}>End Block:</span>
                            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-primary)' }}>
                                {blockLoading ? 'Loading...' : blockHeight ? (blockHeight + getDurationBlocks(durationHours)).toLocaleString() : 'N/A'}
                            </span>
                        </div>
                    </div>

                    {error && (
                        <div className="badge badge-error mb-2" style={{ display: 'block', padding: '0.75rem' }}>
                            {error}
                        </div>
                    )}

                    <div className="card-footer">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onCancel}
                            disabled={isCreating}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={isCreating || !publicKey || blockLoading || !blockHeight}
                        >
                            {isCreating ? (
                                <>
                                    <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                                    Creating...
                                </>
                            ) : blockLoading ? (
                                'Loading block height...'
                            ) : (
                                'Create Auction'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default CreateAuction;
