function LandingPage({ onGetStarted }) {
    return (
        <div className="landing-page">
            {/* Hero Section */}
            <section className="hero-section">
                <div className="hero-content">
                    <div className="hero-badge">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M9 12L11 14L15 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>Powered by Aleo Blockchain</span>
                    </div>

                    <h1 className="hero-title">
                        Privacy-Preserving<br />
                        Sealed-Bid Auctions
                    </h1>

                    <p className="hero-subtitle">
                        The first decentralized auction platform where bid amounts remain completely encrypted
                        until the reveal phase. Built with zero-knowledge cryptography on Aleo.
                    </p>

                    <div className="hero-actions">
                        <button className="btn btn-primary btn-large" onClick={onGetStarted}>
                            Explore Auctions
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M7.5 15L12.5 10L7.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                        <button className="btn btn-secondary btn-large" onClick={() => window.open('https://docs.leo-lang.org', '_blank')}>
                            Read Documentation
                        </button>
                    </div>
                </div>

                <div className="hero-visual">
                    <div className="floating-card">
                        <div className="card-header-small">
                            <div className="status-dot active"></div>
                            <span>Live Auction</span>
                        </div>
                        <div className="encrypted-badge">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <rect x="3" y="7" width="10" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
                                <path d="M5 7V5C5 3.34315 6.34315 2 8 2C9.65685 2 11 3.34315 11 5V7" stroke="currentColor" strokeWidth="1.5" />
                            </svg>
                            <span>Encrypted Bids</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section className="features-section">
                <div className="section-header">
                    <h2>Why Sealed-Bid Auctions Matter</h2>
                    <p>Traditional blockchain auctions expose every bid publicly, enabling manipulation and front-running</p>
                </div>

                <div className="features-grid">
                    <div className="feature-card">
                        <div className="feature-icon">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                                <path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z" stroke="currentColor" strokeWidth="2" />
                            </svg>
                        </div>
                        <h3>Absolute Privacy</h3>
                        <p>Bid amounts encrypted using zero-knowledge proofs. No one can see your bid until the reveal phase.</p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                                <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
                                <path d="M7 11V7C7 4.79086 8.79086 3 11 3H13C15.2091 3 17 4.79086 17 7V11" stroke="currentColor" strokeWidth="2" />
                            </svg>
                        </div>
                        <h3>Time-Locked Reveals</h3>
                        <p>Smart contract enforces reveal timing using block heights. Prevents premature disclosure.</p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                                <path d="M22 12H18L15 21L9 3L6 12H2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                        <h3>MEV Protection</h3>
                        <p>Encrypted orderbook eliminates front-running and sandwich attacks common in public auctions.</p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                                <path d="M9 11L12 14L22 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M21 12V19C21 20.1046 20.1046 21 19 21H5C3.89543 21 3 20.1046 3 19V5C3 3.89543 3.89543 3 5 3H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                        </div>
                        <h3>Cryptographic Verification</h3>
                        <p>Winner determined by verifiable computation. Fair and tamper-proof auction results.</p>
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="how-it-works">
                <div className="section-header">
                    <h2>How It Works</h2>
                    <p>Three simple phases for privacy-preserving auctions</p>
                </div>

                <div className="timeline">
                    <div className="timeline-item">
                        <div className="timeline-number">1</div>
                        <div className="timeline-content">
                            <h3>Bidding Phase</h3>
                            <p>Participants submit encrypted bids. All amounts remain hidden on-chain using Aleo's private state.</p>
                            <div className="timeline-tech">Block-based duration • Zero-knowledge proofs</div>
                        </div>
                    </div>

                    <div className="timeline-item">
                        <div className="timeline-number">2</div>
                        <div className="timeline-content">
                            <h3>Reveal Phase</h3>
                            <p>After auction end block, bids are decrypted. Time-lock prevents early reveals and manipulation.</p>
                            <div className="timeline-tech">Smart contract enforced • Transparent results</div>
                        </div>
                    </div>

                    <div className="timeline-item">
                        <div className="timeline-number">3</div>
                        <div className="timeline-content">
                            <h3>Winner Selection</h3>
                            <p>Auctioneer compares revealed bids. Highest bid wins through cryptographic verification.</p>
                            <div className="timeline-tech">Verifiable computation • Fair outcomes</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="cta-section">
                <div className="cta-content">
                    <h2>Ready to Experience True Privacy?</h2>
                    <p>Connect your Aleo wallet and participate in the first truly private auctions</p>
                    <button className="btn btn-primary btn-large" onClick={onGetStarted}>
                        Get Started
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                            <path d="M7.5 15L12.5 10L7.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                </div>
            </section>
        </div>
    );
}

export default LandingPage;
