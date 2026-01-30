import { useState, useEffect } from 'react';
import { useWallet } from '@demox-labs/aleo-wallet-adapter-react';
import { bidAPI } from '../services/bidAPI';
import { auctionAPI } from '../services/auctionAPI';
import '../profile-styles.css';

function Profile({ onBack }) {
    const { publicKey } = useWallet();
    const [bids, setBids] = useState([]);
    const [createdAuctions, setCreatedAuctions] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('bids'); // 'bids' or 'auctions'

    useEffect(() => {
        if (publicKey) {
            loadUserData();
        }
    }, [publicKey]);

    const loadUserData = async () => {
        try {
            setLoading(true);

            // Fetch user bids
            console.log('🔍 Fetching user bids for:', publicKey);
            const bidsData = await bidAPI.getUserBids(publicKey);
            console.log('📦 User bids response:', bidsData);
            if (bidsData.success) {
                setBids(bidsData.bids || []);
                console.log('✅ Loaded', bidsData.bids?.length || 0, 'user bids');
            } else {
                console.warn('⚠️ No bids found for user');
                setBids([]);
            }

            // Fetch user stats
            const statsData = await bidAPI.getUserStats(publicKey);
            console.log('📊 User stats response:', statsData);
            if (statsData.success) {
                setStats(statsData.stats);
            }

            // Fetch all auctions and filter by creator
            const auctionsData = await auctionAPI.getAllAuctions();
            console.log('🏛️ Auctions response:', auctionsData);
            if (auctionsData.auctions) {
                const userAuctions = auctionsData.auctions.filter(
                    a => a.creator_address === publicKey
                );
                setCreatedAuctions(userAuctions);
                console.log('✅ Found', userAuctions.length, 'user auctions');
            }

            setLoading(false);
        } catch (error) {
            console.error('Error loading user data:', error);
            setLoading(false);
        }
    };

    if (!publicKey) {
        return (
            <div className="container">
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <h2>🔒 Wallet Not Connected</h2>
                    <p>Please connect your Leo Wallet to view your profile.</p>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="container">
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <p>Loading profile...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            {/* Back Button */}
            <button onClick={onBack} className="btn btn-secondary" style={{ marginBottom: '1.5rem' }}>
                ← Back to Auctions
            </button>

            {/* Profile Header */}
            <div className="card" style={{ marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>My Profile</h1>
                <div style={{ marginTop: '1rem' }}>
                    <p style={{
                        fontSize: '0.9rem',
                        color: 'var(--color-text-secondary)',
                        marginBottom: '0.5rem',
                        fontWeight: '500'
                    }}>
                        Wallet Address
                    </p>
                    <code style={{
                        background: 'var(--color-bg-dark)',
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        display: 'block',
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                        border: '1px solid var(--color-border)'
                    }}>
                        {publicKey}
                    </code>
                </div>
            </div>

            {/* Statistics - Horizontal Layout */}
            {
                stats && (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        gap: '1rem',
                        marginBottom: '2rem'
                    }}>
                        <div className="card" style={{
                            textAlign: 'center',
                            padding: '1.5rem',
                            border: '1px solid var(--color-border)'
                        }}>
                            <div style={{
                                fontSize: '2.5rem',
                                fontWeight: 'bold',
                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                marginBottom: '0.5rem'
                            }}>
                                {stats.totalBids}
                            </div>
                            <div style={{
                                fontSize: '0.875rem',
                                color: 'var(--color-text-secondary)',
                                fontWeight: '500'
                            }}>
                                Total Bids
                            </div>
                        </div>

                        <div className="card" style={{
                            textAlign: 'center',
                            padding: '1.5rem',
                            border: '1px solid var(--color-border)'
                        }}>
                            <div style={{
                                fontSize: '2.5rem',
                                fontWeight: 'bold',
                                background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                marginBottom: '0.5rem'
                            }}>
                                {stats.activeBids}
                            </div>
                            <div style={{
                                fontSize: '0.875rem',
                                color: 'var(--color-text-secondary)',
                                fontWeight: '500'
                            }}>
                                Active Bids
                            </div>
                        </div>

                        <div className="card" style={{
                            textAlign: 'center',
                            padding: '1.5rem',
                            border: '1px solid var(--color-border)'
                        }}>
                            <div style={{
                                fontSize: '2.5rem',
                                fontWeight: 'bold',
                                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                marginBottom: '0.5rem'
                            }}>
                                {stats.revealedBids}
                            </div>
                            <div style={{
                                fontSize: '0.875rem',
                                color: 'var(--color-text-secondary)',
                                fontWeight: '500'
                            }}>
                                Revealed Bids
                            </div>
                        </div>

                        <div className="card" style={{
                            textAlign: 'center',
                            padding: '1.5rem',
                            border: '1px solid var(--color-border)'
                        }}>
                            <div style={{
                                fontSize: '2.5rem',
                                fontWeight: 'bold',
                                background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                marginBottom: '0.5rem'
                            }}>
                                {stats.createdAuctions}
                            </div>
                            <div style={{
                                fontSize: '0.875rem',
                                color: 'var(--color-text-secondary)',
                                fontWeight: '500'
                            }}>
                                Auctions Created
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <button
                    onClick={() => setActiveTab('bids')}
                    className={`tab-button ${activeTab === 'bids' ? 'active' : ''}`}
                >
                    My Bids ({bids.length})
                </button>
                <button
                    onClick={() => setActiveTab('auctions')}
                    className={`tab-button ${activeTab === 'auctions' ? 'active' : ''}`}
                >
                    My Auctions ({createdAuctions.length})
                </button>
            </div>

            {/* Bid History Table */}
            {
                activeTab === 'bids' && (
                    <div className="card">
                        <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Bid History</h2>
                        {bids.length === 0 ? (
                            <div style={{
                                textAlign: 'center',
                                padding: '3rem',
                                color: 'var(--color-text-secondary)',
                                background: 'var(--color-bg-dark)',
                                borderRadius: '8px',
                                border: '1px dashed var(--color-border)'
                            }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem', opacity: 0.3 }}>⏳</div>
                                <h4 style={{ color: 'var(--color-primary)', marginBottom: '0.5rem' }}>Bid History</h4>
                                <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: '500' }}>Coming Soon</p>
                                <p style={{ fontSize: '0.9rem', opacity: 0.7, margin: 0 }}>Track your auction participation and bid performance</p>
                            </div>
                        ) : (
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', marginTop: '1rem' }}>
                                    <thead>
                                        <tr>
                                            <th style={{ textAlign: 'left', padding: '0.75rem' }}>Auction</th>
                                            <th style={{ textAlign: 'left', padding: '0.75rem' }}>Category</th>
                                            <th style={{ textAlign: 'center', padding: '0.75rem' }}>Amount</th>
                                            <th style={{ textAlign: 'center', padding: '0.75rem' }}>Status</th>
                                            <th style={{ textAlign: 'right', padding: '0.75rem' }}>Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {bids.map((bid) => (
                                            <tr key={bid.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                                                <td style={{ padding: '0.75rem' }}>
                                                    {bid.item_name || `Auction #${bid.auction_id}`}
                                                </td>
                                                <td style={{ padding: '0.75rem' }}>
                                                    <span className="badge">{bid.category || 'NFT'}</span>
                                                </td>
                                                <td style={{ textAlign: 'center', padding: '0.75rem', color: 'var(--color-text-muted)' }}>
                                                    🔒 On-chain
                                                </td>
                                                <td style={{ textAlign: 'center', padding: '0.75rem' }}>
                                                    <span className={`badge ${
                                                        bid.status === 'confirmed' ? 'badge-success' :
                                                        bid.status === 'revealed' ? 'badge-warning' :
                                                        bid.status === 'pending' ? 'badge-info' :
                                                        'badge-info'
                                                    }`}>
                                                        {bid.status || 'pending'}
                                                    </span>
                                                </td>
                                                <td style={{ textAlign: 'right', padding: '0.75rem', fontSize: '0.9rem' }}>
                                                    {new Date(bid.created_at).toLocaleDateString()}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )
            }

            {/* Created Auctions Grid */}
            {
                activeTab === 'auctions' && (
                    <div>
                        {createdAuctions.length === 0 ? (
                            <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                                <p style={{ color: 'var(--color-text-secondary)' }}>
                                    No auctions created yet
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-3">
                                {createdAuctions.map((auction) => (
                                    <div key={auction.item_id} className="card auction-card">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                                            <h3 style={{ margin: 0, fontSize: '1.1rem', flex: 1 }}>
                                                {auction.item_name || `Item #${auction.item_id}`}
                                            </h3>
                                            <span className="badge" style={{ marginLeft: '0.5rem', flexShrink: 0 }}>{auction.category}</span>
                                        </div>
                                        <p style={{ 
                                            color: 'var(--color-text-secondary)', 
                                            margin: '0.5rem 0 1rem', 
                                            fontSize: '0.9rem',
                                            display: '-webkit-box',
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: 'vertical',
                                            overflow: 'hidden'
                                        }}>
                                            {auction.description || 'No description'}
                                        </p>
                                        <div style={{ 
                                            padding: '0.5rem 0.75rem', 
                                            background: 'var(--color-surface)', 
                                            borderRadius: '6px',
                                            border: '1px solid var(--color-border)',
                                            fontSize: '0.8rem',
                                            color: 'var(--color-text-muted)'
                                        }}>
                                            Created: {new Date(auction.created_at).toLocaleDateString()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )
            }
        </div >
    );
}

export default Profile;
