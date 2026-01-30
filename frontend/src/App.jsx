import { useState, useMemo, useCallback, useEffect } from 'react';
import { WalletProvider } from '@demox-labs/aleo-wallet-adapter-react';
import { WalletModalProvider } from '@demox-labs/aleo-wallet-adapter-reactui';
import { LeoWalletAdapter } from '@demox-labs/aleo-wallet-adapter-leo';
import { DecryptPermission, WalletAdapterNetwork } from '@demox-labs/aleo-wallet-adapter-base';

// Import components
import Header from './components/Header';
import LandingPage from './components/LandingPage';
import CreateAuction from './components/CreateAuction';
import AuctionList from './components/AuctionList';
import AuctionDetail from './components/AuctionDetail';
import Profile from './components/Profile';
import { auctionAPI } from './services/auctionAPI';

// Import wallet adapter styles
import '@demox-labs/aleo-wallet-adapter-reactui/styles.css';

function App() {
    const [currentView, setCurrentView] = useState('landing');
    const [selectedAuction, setSelectedAuction] = useState(null);
    const [auctions, setAuctions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showNetworkNotice, setShowNetworkNotice] = useState(() => {
        // Check if user has previously dismissed the notice
        return localStorage.getItem('aleoNetworkNoticeDismissed') !== 'true';
    });

    // Dismiss network notice
    const dismissNetworkNotice = () => {
        setShowNetworkNotice(false);
        localStorage.setItem('aleoNetworkNoticeDismissed', 'true');
    };

    // Fetch auctions from database on mount
    useEffect(() => {
        async function fetchAuctions() {
            try {
                const response = await auctionAPI.getAllAuctions();
                if (response.auctions) {
                    // Transform database format to app format
                    const formattedAuctions = response.auctions.map(auction => ({
                        id: auction.id,
                        itemId: auction.id,
                        itemName: auction.title,
                        description: auction.description,
                        imageUrl: null, // Not stored in current schema
                        category: 'NFT', // Default category
                        creator: auction.creator_address,
                        endBlock: null, // This will be calculated from end_time
                        startBlock: null, // Not stored in current schema  
                        endTime: auction.end_time,
                        minimumBid: auction.minimum_bid,
                        status: auction.status || 'active',
                        bids: []
                    }));
                    setAuctions(formattedAuctions);
                }
                setLoading(false);
            } catch (error) {
                console.error('Failed to fetch auctions:', error);
                setLoading(false);
            }
        }

        fetchAuctions();
    }, []);

    // Configure wallet adapter
    const wallets = useMemo(
        () => [
            new LeoWalletAdapter({
                appName: 'Sealed Auction',
            }),
        ],
        []
    );

    const handleCreateAuction = useCallback(async (newAuction) => {
        // Refresh auctions from database to get the latest data
        try {
            const response = await auctionAPI.getAllAuctions();
            if (response.auctions) {
                // Transform database format to app format
                const formattedAuctions = response.auctions.map(auction => ({
                    id: auction.id,
                    itemId: auction.id,
                    itemName: auction.title,
                    description: auction.description,
                    imageUrl: null,
                    category: 'NFT',
                    creator: auction.creator_address,
                    endBlock: null,
                    startBlock: null,
                    endTime: auction.end_time,
                    minimumBid: auction.minimum_bid,
                    status: auction.status || 'active',
                    bids: []
                }));
                setAuctions(formattedAuctions);
            }
        } catch (error) {
            console.error('Failed to refresh auctions:', error);
        }
        setCurrentView('list');
    }, []);

    const handleSelectAuction = useCallback((auction) => {
        setSelectedAuction(auction);
        setCurrentView('detail');
    }, []);

    const handlePlaceBid = useCallback((auctionId, bidData) => {
        setAuctions(prev => prev.map(auction => {
            if (auction.id === auctionId) {
                return {
                    ...auction,
                    bids: [...auction.bids, bidData]
                };
            }
            return auction;
        }));
    }, []);

    return (
        <WalletProvider
            wallets={wallets}
            decryptPermission={DecryptPermission.UponRequest}
            autoConnect
        >
            <WalletModalProvider>
                <div className="app">
                    {/* Dismissible Network Notice */}
                    {showNetworkNotice && (
                        <div style={{
                            position: 'fixed',
                            bottom: '20px',
                            right: '20px',
                            maxWidth: '400px',
                            background: 'rgba(30, 30, 30, 0.95)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(102, 126, 234, 0.3)',
                            borderRadius: '12px',
                            padding: '1rem',
                            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
                            zIndex: 1000,
                            fontSize: '0.9rem',
                            animation: 'slideInUp 0.3s ease-out'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                                <div style={{ 
                                    backgroundColor: 'rgba(102, 126, 234, 0.2)', 
                                    borderRadius: '6px', 
                                    padding: '6px',
                                    marginTop: '2px'
                                }}>
                                    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92z" stroke="#667eea" strokeWidth="1.5"/>
                                        <path d="M10 7v3m0 3h.01" stroke="#667eea" strokeWidth="1.5" strokeLinecap="round"/>
                                    </svg>
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--color-text)' }}>
                                        Network Required
                                    </div>
                                    <div style={{ color: 'var(--color-text-secondary)', lineHeight: '1.4', marginBottom: '0.75rem' }}>
                                        Please switch to <strong style={{ color: 'var(--color-primary)' }}>Aleo Testnet Beta</strong> in your Leo wallet to use this platform.
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                        <button 
                                            onClick={() => window.open('https://www.leo.app/', '_blank')}
                                            style={{
                                                background: 'var(--color-primary)',
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '6px',
                                                padding: '0.4rem 0.8rem',
                                                fontSize: '0.8rem',
                                                cursor: 'pointer',
                                                fontWeight: '500'
                                            }}
                                        >
                                            Get Leo Wallet
                                        </button>
                                        <button 
                                            onClick={dismissNetworkNotice}
                                            style={{
                                                background: 'transparent',
                                                color: 'var(--color-text-secondary)',
                                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                                borderRadius: '6px',
                                                padding: '0.4rem 0.8rem',
                                                fontSize: '0.8rem',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            Dismiss
                                        </button>
                                    </div>
                                </div>
                                <button 
                                    onClick={dismissNetworkNotice}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        color: 'var(--color-text-secondary)',
                                        cursor: 'pointer',
                                        padding: '4px',
                                        borderRadius: '4px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    }}
                                    title="Close"
                                >
                                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                        <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                                    </svg>
                                </button>
                            </div>
                        </div>
                    )}

                    <Header
                        onNavigate={setCurrentView}
                        currentView={currentView}
                    />

                    <main className="main-content">
                        <div className={currentView === 'landing' ? '' : 'container'}>
                            {currentView === 'landing' && (
                                <LandingPage onGetStarted={() => setCurrentView('list')} />
                            )}

                            {currentView === 'list' && (
                                <AuctionList
                                    auctions={auctions}
                                    onSelectAuction={handleSelectAuction}
                                    onNavigateCreate={() => setCurrentView('create')}
                                />
                            )}

                            {currentView === 'create' && (
                                <CreateAuction
                                    onAuctionCreated={handleCreateAuction}
                                    onCancel={() => setCurrentView('list')}
                                />
                            )}

                            {currentView === 'detail' && selectedAuction && (
                                <AuctionDetail
                                    auction={selectedAuction}
                                    onPlaceBid={handlePlaceBid}
                                    onBack={() => setCurrentView('list')}
                                />
                            )}

                            {currentView === 'profile' && (
                                <Profile onBack={() => setCurrentView('list')} />
                            )}
                        </div>
                    </main>
                </div>
            </WalletModalProvider>
        </WalletProvider>
    );
}

export default App;
