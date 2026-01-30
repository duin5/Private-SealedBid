import { WalletMultiButton } from '@demox-labs/aleo-wallet-adapter-reactui';
import { useWallet } from '@demox-labs/aleo-wallet-adapter-react';
import { useState, useEffect } from 'react';

function Header({ onNavigate, currentView }) {
    const { connected } = useWallet();
    const [theme, setTheme] = useState('dark');

    useEffect(() => {
        // Check for saved theme preference or default to dark
        const savedTheme = localStorage.getItem('theme') || 'dark';
        setTheme(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
    };

    return (
        <header className="header">
            <div className="header-container">
                {/* Logo Section */}
                <div className="header-logo" onClick={() => onNavigate('landing')} style={{ cursor: 'pointer' }}>
                    <svg
                        width="36"
                        height="36"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="logo-icon"
                    >
                        <path
                            d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M9 12L11 14L15 10"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                    <div className="logo-text">
                        <span className="logo-name">Sealed Auction</span>
                        <span className="logo-badge">Live on Testnet</span>
                    </div>
                </div>

                {/* Navigation Links */}
                <nav className="header-nav">
                    <button
                        className={`nav-link ${currentView === 'list' ? 'active' : ''}`}
                        onClick={() => onNavigate('list')}
                    >
                        Auctions
                    </button>
                    <button
                        className={`nav-link ${currentView === 'create' ? 'active' : ''}`}
                        onClick={() => onNavigate('create')}
                    >
                        Create
                    </button>
                    {connected && (
                        <button
                            className={`nav-link ${currentView === 'profile' ? 'active' : ''}`}
                            onClick={() => onNavigate('profile')}
                        >
                            Profile
                        </button>
                    )}
                </nav>

                {/* Actions Section */}
                <div className="header-actions">
                    <button
                        className="theme-toggle"
                        onClick={toggleTheme}
                        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                        aria-label="Toggle theme"
                    >
                        {theme === 'dark' ? (
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <circle cx="12" cy="12" r="5" strokeWidth="2" />
                                <line x1="12" y1="1" x2="12" y2="3" strokeWidth="2" />
                                <line x1="12" y1="21" x2="12" y2="23" strokeWidth="2" />
                                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" strokeWidth="2" />
                                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" strokeWidth="2" />
                                <line x1="1" y1="12" x2="3" y2="12" strokeWidth="2" />
                                <line x1="21" y1="12" x2="23" y2="12" strokeWidth="2" />
                                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" strokeWidth="2" />
                                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" strokeWidth="2" />
                            </svg>
                        ) : (
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" strokeWidth="2" />
                            </svg>
                        )}
                    </button>
                    <WalletMultiButton />
                </div>
            </div>
        </header>
    );
}

export default Header;
