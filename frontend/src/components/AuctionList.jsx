import { useState, useEffect } from 'react';
import { useBlockHeight } from '../hooks/useBlockHeight';
import { auctionAPI } from '../services/auctionAPI';

function AuctionList({ auctions, onSelectAuction, onNavigateCreate }) {
    const { blockHeight, loading: blockLoading } = useBlockHeight();
    const [filter, setFilter] = useState('all'); // 'all' | 'active' | 'ended'

    // Use real block height if available, fallback to mock for demo
    const currentBlock = blockHeight || 99950;

    const getAuctionStatus = (auction) => {
        if (auction.endTime) {
            // Time-based auction from database
            const endTime = new Date(auction.endTime);
            return Date.now() >= endTime.getTime() ? 'ended' : 'active';
        } else if (auction.endBlock) {
            // Block-based auction
            return currentBlock >= auction.endBlock ? 'ended' : 'active';
        }
        return 'active';
    };

    const getTimeRemaining = (auction) => {
        if (auction.endTime) {
            const endTime = new Date(auction.endTime);
            const remaining = endTime.getTime() - Date.now();
            if (remaining <= 0) return 'Auction ended';
            
            const hours = Math.floor(remaining / (1000 * 60 * 60));
            const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
            return hours > 0 ? `${hours}h ${minutes}m remaining` : `${minutes}m remaining`;
        } else if (auction.endBlock) {
            const blocksRemaining = Math.max(0, auction.endBlock - currentBlock);
            return blocksRemaining > 0 ? `${blocksRemaining} blocks remaining` : 'Auction ended';
        }
        return 'Unknown';
    };

    const filteredAuctions = auctions.filter(auction => {
        if (filter === 'all') return true;
        return getAuctionStatus(auction) === filter;
    });

    return (
        <div className="fade-in">
            <div className="flex-between mb-4">
                <div>
                    <h1>Privacy-First <span style={{ color: 'var(--color-primary)' }}>Auctions</span></h1>
                    <p>Current Block Height: <span className="mono badge badge-primary">{currentBlock}</span></p>
                </div>
                <button className="btn btn-primary" onClick={onNavigateCreate}>
                    Create New Auction
                </button>
            </div>

            {/* Filter buttons */}
            <div className="flex gap-2 mb-4">
                <button
                    className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setFilter('all')}
                >
                    All ({auctions.length})
                </button>
                <button
                    className={`btn ${filter === 'active' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setFilter('active')}
                >
                    Active ({auctions.filter(a => getAuctionStatus(a) === 'active').length})
                </button>
                <button
                    className={`btn ${filter === 'ended' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setFilter('ended')}
                >
                    Ended ({auctions.filter(a => getAuctionStatus(a) === 'ended').length})
                </button>
            </div>

            {filteredAuctions.length === 0 ? (
                <div className="card text-center" style={{ padding: '4rem 2rem' }}>
                    <h3>No auctions found</h3>
                    <p>Be the first to create a privacy-preserving auction!</p>
                    <button className="btn btn-primary mt-3" onClick={onNavigateCreate}>
                        Create First Auction
                    </button>
                </div>
            ) : (
                <div className="grid grid-4">
                    {filteredAuctions.map(auction => {
                        const status = getAuctionStatus(auction);
                        const timeRemaining = getTimeRemaining(auction);

                        return (
                            <div
                                key={auction.id}
                                className="card auction-card"
                                onClick={() => onSelectAuction(auction)}
                                style={{
                                    cursor: 'pointer',
                                    padding: '1.5rem',
                                    position: 'relative',
                                    display: 'grid',
                                    gridTemplateRows: '80px 32px 110px 60px auto',
                                    gap: '0.75rem'
                                }}
                            >
                                {/* Status Badge - Absolute Position */}
                                <span
                                    className={`badge ${status === 'active' ? 'badge-success' : 'badge-warning'}`}
                                    style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', zIndex: 10 }}
                                >
                                    {status === 'active' ? 'Active' : 'Ended'}
                                </span>

                                {/* Row 1: Title - EXACTLY 80px */}
                                <div style={{ overflow: 'hidden' }}>
                                    <h3 style={{
                                        fontSize: '1.25rem',
                                        lineHeight: '1.4',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        margin: 0,
                                        paddingRight: '90px'
                                    }}>
                                        {auction.itemName || `Item #${auction.itemId}`}
                                    </h3>
                                </div>

                                {/* Row 2: Category Badge - EXACTLY 32px */}
                                <div style={{ overflow: 'hidden' }}>
                                    {auction.category ? (
                                        <span className="badge badge-primary" style={{ fontSize: '0.75rem' }}>
                                            {auction.category}
                                        </span>
                                    ) : (
                                        <div style={{ height: '32px' }} />
                                    )}
                                </div>

                                {/* Row 3: Countdown/Status - EXACTLY 110px */}
                                <div style={{ overflow: 'hidden' }}>
                                    {status === 'active' ? (
                                        <div style={{ textAlign: 'center', paddingTop: '1rem' }}>
                                            <div style={{ fontSize: '1rem', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
                                                {timeRemaining}
                                            </div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                                                Until reveal phase
                                            </div>
                                        </div>
                                    ) : (
                                        <div style={{ textAlign: 'center', paddingTop: '2rem' }}>
                                            <div className="badge badge-warning">Ready for reveal</div>
                                        </div>
                                    )}
                                </div>

                                {/* Row 5: Info - EXACTLY 60px */}
                                <div style={{ fontSize: '0.875rem', overflow: 'hidden' }}>
                                    <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                                        <span style={{ color: 'var(--color-text-secondary)' }}>Encrypted Bids:</span>
                                        <span className="badge badge-primary">{auction.bids?.length || 0}</span>
                                    </div>
                                    <div className="flex-between">
                                        <span style={{ color: 'var(--color-text-secondary)' }}>Min Bid:</span>
                                        <span className="mono">{auction.minimumBid || 'N/A'} AC</span>
                                    </div>
                                </div>

                                {/* Row 6: Button - Auto (fills remaining space) */}
                                <div>
                                    <button className="btn btn-primary" style={{ width: '100%' }}>
                                        {status === 'active' ? 'Place Bid' : 'Reveal Bids'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default AuctionList;
