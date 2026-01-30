import { useState, useEffect } from 'react';
import { useWallet } from '@demox-labs/aleo-wallet-adapter-react';
import { Transaction, WalletAdapterNetwork } from '@demox-labs/aleo-wallet-adapter-base';
import { useBlockHeight } from '../hooks/useBlockHeight';
import TransactionStatus from './TransactionStatus';
import { bidAPI } from '../services/bidAPI';
import { auctionAPI } from '../services/auctionAPI';

function AuctionDetail({ auction, onPlaceBid, onBack }) {
    const { publicKey, requestTransaction, requestRecords } = useWallet();
    const { blockHeight } = useBlockHeight();
    const currentBlock = blockHeight || 99950;

    const [bidAmount, setBidAmount] = useState('');
    const [isPlacingBid, setIsPlacingBid] = useState(false);
    const [isRevealing, setIsRevealing] = useState(false);
    const [isFinalizing, setIsFinalizing] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const [isSettling, setIsSettling] = useState(false);
    const [isRefunding, setIsRefunding] = useState(false);
    const [isLoadingRecords, setIsLoadingRecords] = useState(false);
    const [userRecords, setUserRecords] = useState({ sealedBids: [], auctionTokens: [] });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [currentTransactionId, setCurrentTransactionId] = useState(null);
    const [bidHistory, setBidHistory] = useState([]);
    
    // Workflow tracking state - must complete steps in order
    const [bidsRevealed, setBidsRevealed] = useState(auction.bids_revealed || false);
    const [auctionFinalized, setAuctionFinalized] = useState(auction.auction_finalized || false);

    // Handle both time-based and block-based auctions
    const getAuctionStatus = () => {
        if (auction.endTime) {
            // Time-based auction from database
            const endTime = new Date(auction.endTime);
            return Date.now() >= endTime.getTime() ? 'ended' : 'active';
        } else if (auction.endBlock) {
            // Block-based auction
            const blocksRemaining = Math.max(0, auction.endBlock - currentBlock);
            return blocksRemaining <= 0 ? 'ended' : 'active';
        }
        return 'active';
    };

    const getTimeRemaining = () => {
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

    const auctionStatus = getAuctionStatus();
    const timeRemaining = getTimeRemaining();
    const isActive = auctionStatus === 'active';
    const canReveal = !isActive;
    
    // Check if current user is the auction creator
    const isAuctionCreator = publicKey && auction.creator && 
                           (publicKey.toLowerCase() === auction.creator.toLowerCase() ||
                            publicKey.toLowerCase() === auction.creatorAddress?.toLowerCase());

    // Fetch bid history for this auction on component mount
    useEffect(() => {
        const fetchBidHistory = async () => {
            try {
                console.log('🔍 Fetching bid history for auction:', auction.id);
                
                // Add debugging for API URL
                const apiUrl = `/api/bids/auction/${auction.id}`;
                console.log('🌐 API URL:', apiUrl);
                
                const result = await bidAPI.getAuctionBids(auction.id);
                console.log('📦 Bid history API response:', result);

                if (result && result.success && result.bids) {
                    setBidHistory(result.bids);
                    console.log('✅ Loaded', result.bids.length, 'bids from database');
                } else {
                    console.log('⚠️ No bids found or API error:', result);
                    setBidHistory([]);
                }
            } catch (err) {
                console.error('❌ Failed to fetch bid history:', err);
                console.error('Error details:', err.message);
                setBidHistory([]);
            }
        };

        fetchBidHistory();
    }, [auction.id]);

    // Helper function to parse Aleo record strings into usable data
    const parseAleoRecord = (recordStr) => {
        try {
            // Leo Wallet can return records as objects with nested 'data' field
            if (typeof recordStr === 'object') {
                // Check for nested data structure (common in Leo Wallet)
                const data = recordStr.data || recordStr;
                console.log('📋 Parsing object record:', data);
                
                // Extract fields, handling both direct and nested structures
                const parsed = {};
                for (const [key, value] of Object.entries(data)) {
                    if (key.startsWith('_')) continue; // Skip internal fields like _version
                    
                    if (typeof value === 'string') {
                        // Leo Wallet format: "123u64.private" or "true.private" or "aleo1xxx.private"
                        // Strip .private/.public visibility suffix first
                        let cleanValue = value.replace(/\.(private|public)$/, '');
                        
                        // Parse typed values (remove u64, u32, etc. suffixes)
                        if (cleanValue.match(/^\d+u(64|32|128|8)$/)) {
                            parsed[key] = parseInt(cleanValue.replace(/u\d+$/, ''));
                        } else if (cleanValue === 'true') {
                            parsed[key] = true;
                        } else if (cleanValue === 'false') {
                            parsed[key] = false;
                        } else {
                            parsed[key] = cleanValue;
                        }
                    } else {
                        parsed[key] = value;
                    }
                }
                return { parsed, raw: recordStr };
            }
            
            // Try JSON parse first (some wallets return JSON)
            try {
                const jsonData = JSON.parse(recordStr);
                // Recursively parse the JSON object
                return parseAleoRecord(jsonData);
            } catch {
                // Not JSON, try to parse Aleo record format
            }
            
            // Parse Aleo record format: "{ owner: aleo1..., auction_id: 123u64, ... }"
            const parsed = {};
            const cleanStr = recordStr.replace(/record\s*\{/, '{').trim();
            
            // Extract key-value pairs using improved regex that handles Aleo addresses
            const pairRegex = /(\w+):\s*([^,}]+)/g;
            let match;
            while ((match = pairRegex.exec(cleanStr)) !== null) {
                let key = match[1].trim();
                let value = match[2].trim();
                
                // Remove quotes if present
                value = value.replace(/^["']|["']$/g, '');
                
                // Parse typed values (remove u64, u32, bool suffixes and visibility modifiers)
                if (value.includes('.private') || value.includes('.public')) {
                    // Handle Leo visibility modifiers: "aleo1xxx.private", "123u64.private", etc.
                    const cleanValue = value.replace(/\.(private|public)$/, '');
                    
                    if (cleanValue.match(/^\d+u(64|32|128|8)$/)) {
                        value = parseInt(cleanValue.replace(/u\d+$/, ''));
                    } else if (cleanValue === 'true') {
                        value = true;
                    } else if (cleanValue === 'false') {
                        value = false;
                    } else {
                        value = cleanValue; // Keep as string (e.g., Aleo addresses)
                    }
                } else if (value.match(/^\d+u(64|32|128|8)$/)) {
                    value = parseInt(value.replace(/u\d+$/, ''));
                } else if (value === 'true') {
                    value = true;
                } else if (value === 'false') {
                    value = false;
                }
                
                parsed[key] = value;
            }
            
            console.log('📋 Parsed string record:', parsed);
            return { parsed, raw: recordStr };
        } catch (err) {
            console.log('Failed to parse record:', recordStr, err);
            return null;
        }
    };

    // Function to load user's records from the wallet for this program
    const loadUserRecords = async () => {
        if (!publicKey || !requestRecords) {
            setError('Please connect your wallet first');
            return null;
        }

        setIsLoadingRecords(true);
        try {
            const programId = import.meta.env.VITE_ALEO_PROGRAM_ID || 'sealed_auction.aleo';
            console.log('🔍 Requesting records from wallet for program:', programId);
            
            // Add timeout to prevent hanging
            const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Wallet record fetch timeout')), 30000)
            );
            
            const records = await Promise.race([
                requestRecords(programId),
                timeoutPromise
            ]);
            
            console.log('📦 Raw records from wallet:', records);

            // Parse and categorize records
            const sealedBids = [];
            const auctionTokens = [];

            if (records && Array.isArray(records)) {
                console.log(`🔎 Processing ${records.length} records, looking for auction ID: ${auction.id}`);
                
                for (const record of records) {
                    const parsedResult = parseAleoRecord(record);
                    if (!parsedResult) continue;
                    
                    const { parsed, raw } = parsedResult;
                    
                    // Log all records to help debug
                    console.log('📝 Record fields:', Object.keys(parsed), 'Values:', parsed);
                    
                    // Check for SealedBid (has is_revealed field)
                    if (parsed.is_revealed !== undefined) {
                        const auctionId = parsed.auction_id;
                        console.log(`  SealedBid found - auction_id: ${auctionId}, looking for: ${auction.id}, match: ${parseInt(auctionId) === auction.id}`);
                        if (auctionId !== undefined && parseInt(auctionId) === auction.id) {
                            sealedBids.push({
                                raw: raw,
                                parsed: parsed,
                                isRevealed: parsed.is_revealed === true
                            });
                            console.log('✅ Found SealedBid for this auction:', {
                                amount: parsed.amount,
                                isRevealed: parsed.is_revealed,
                                owner: parsed.owner
                            });
                        }
                    }
                    // Check for AuctionToken (has is_finalized field)
                    else if (parsed.is_finalized !== undefined) {
                        const auctionId = parsed.auction_id || parsed.item_id;
                        console.log(`  AuctionToken found - auction_id/item_id: ${auctionId}, looking for: ${auction.id}, match: ${parseInt(auctionId) === auction.id}`);
                        if (auctionId !== undefined && parseInt(auctionId) === auction.id) {
                            auctionTokens.push({
                                raw: raw,
                                parsed: parsed
                            });
                            console.log('✅ Found AuctionToken for this auction:', parsed);
                        }
                    }
                }
            }

            setUserRecords({ sealedBids, auctionTokens });
            setIsLoadingRecords(false);
            
            // Provide helpful feedback about record status
            if (sealedBids.length === 0) {
                console.log('ℹ️ No SealedBid records found for this auction');
            } else {
                const revealed = sealedBids.filter(b => b.isRevealed).length;
                const unrevealed = sealedBids.filter(b => !b.isRevealed).length;
                console.log(`📊 Found ${sealedBids.length} SealedBids for this auction: ${revealed} revealed, ${unrevealed} unrevealed`);
            }
            
            return { sealedBids, auctionTokens };
        } catch (err) {
            console.error('❌ Failed to load records from wallet:', err);
            
            const errorMessage = err.message || String(err);
            if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
                setError('Wallet record fetch timed out. Your wallet may be syncing - please wait a moment and try refreshing.');
            } else if (errorMessage.includes('permission') || errorMessage.includes('denied')) {
                setError('Permission denied to access wallet records. Please ensure you have granted record access permissions in your wallet.');
            } else if (errorMessage.includes('network') || errorMessage.includes('connection')) {
                setError('Network error while fetching records. Please check your connection and try again.');
            } else {
                setError('Failed to load records from wallet. Please ensure your wallet is connected and synced, then try refreshing.');
            }
            setIsLoadingRecords(false);
            return null;
        }
    };

    const handlePlaceBid = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!publicKey) {
            setError('Please connect your wallet first');
            return;
        }

        if (!bidAmount || parseFloat(bidAmount) <= 0) {
            setError('Please enter a valid bid amount');
            return;
        }

        // Check if user has sufficient funds for transaction fee (2 ALEO)
        const requiredFee = 2; // 2 ALEO for transaction fee
        console.log(`💰 Checking wallet balance for ${requiredFee} ALEO transaction fee...`);

        setIsPlacingBid(true);

        try {
            const programId = import.meta.env.VITE_ALEO_PROGRAM_ID || 'sealed_auction.aleo';

            console.log('📍 Placing bid on Aleo blockchain...');
            console.log('Auction ID:', auction.id, 'Amount:', bidAmount);
            console.log('Transaction fee required:', requiredFee, 'ALEO');

            // Create transaction with public fee (same as CreateAuction)
            const aleoTransaction = Transaction.createTransaction(
                publicKey,
                'testnetbeta',
                programId,
                'place_bid',
                [`${auction.id}u64`, `${bidAmount}u64`, `${currentBlock}u32`], // Added current block
                2000000, // 2 ALEO fee
                false // public fee
            );

            const transactionId = await requestTransaction(aleoTransaction);

            console.log('✅ Bid placed - Transaction ID:', transactionId);

            // Save bid metadata to database (NO amount - amount is private on-chain only)
            try {
                console.log('💾 Saving bid metadata to database (amount encrypted on-chain)...', {
                    auction_id: auction.id,
                    bidder_address: publicKey,
                    transaction_id: transactionId,
                    block_height: currentBlock
                });

                const { bidAPI } = await import('../services/bidAPI');
                const result = await bidAPI.createBid({
                    auction_id: auction.id,
                    bidder_address: publicKey,
                    // NO bid_amount sent - privacy preserved, amount only exists on-chain
                    transaction_id: transactionId,
                    block_height: currentBlock
                });

                console.log('✅ Bid saved to database successfully:', result);

                // Refresh bid history after saving
                console.log('🔄 Refreshing bid history...');
                const bidsResult = await bidAPI.getAuctionBids(auction.id);
                console.log('📦 Bids refresh result:', bidsResult);
                
                if (bidsResult.success) {
                    setBidHistory(bidsResult.bids || []);
                    console.log('✅ Bid history refreshed:', bidsResult.bids?.length || 0, 'bids');
                } else {
                    console.warn('⚠️ Failed to refresh bid history:', bidsResult);
                }
            } catch (dbError) {
                console.error('❌ Failed to save bid to database:', dbError);
                console.error('Error details:', dbError.message, dbError.stack);
                // Don't fail the transaction if database save fails
            }

            const bidData = {
                bidder: publicKey,
                auctionId: auction.id,
                timestamp: Date.now(),
                isRevealed: false,
                transactionId: transactionId
            };

            onPlaceBid(auction.id, bidData);
            setSuccess('Bid placed successfully! Your bid is encrypted and hidden.');
            setBidAmount('');
            setIsPlacingBid(false);

        } catch (err) {
            console.error('❌ Bid placement failed:', err);
            
            // Enhanced error handling for different error types
            const errorMessage = err.message || String(err);
            
            if (errorMessage.includes('insufficient') || 
                errorMessage.includes('balance') || 
                errorMessage.includes('funds') ||
                errorMessage.includes('not enough')) {
                setError(`Insufficient funds: You need at least 2 ALEO credits to pay the transaction fee. Please add more ALEO to your wallet or get testnet credits from the Aleo faucet.`);
            } else if (errorMessage.includes('network') || 
                      errorMessage.includes('testnetbeta') ||
                      errorMessage.includes('wrong network')) {
                setError('Network error: Please make sure you are connected to Aleo Testnet Beta in your wallet settings.');
            } else if (errorMessage.includes('rejected') || 
                      errorMessage.includes('cancelled') ||
                      errorMessage.includes('denied')) {
                setError('Transaction cancelled: You rejected the transaction in your wallet.');
            } else if (errorMessage.includes('timeout') || 
                      errorMessage.includes('timed out')) {
                setError('Transaction timeout: The transaction took too long. Please try again.');
            } else if (errorMessage.includes('record') || 
                      errorMessage.includes('invalid')) {
                setError('Invalid transaction: Please check your inputs and try again.');
            } else {
                setError(`Transaction failed: ${errorMessage}. Please ensure you have sufficient ALEO credits (min 2 ALEO for gas fee) and are connected to Aleo Testnet Beta.`);
            }
            setIsPlacingBid(false);
        }
    };

    const handleReveal = async () => {
        setIsRevealing(true);
        setError('');
        setSuccess('');

        try {
            const programId = import.meta.env.VITE_ALEO_PROGRAM_ID || 'sealed_auction.aleo';
            
            console.log('🔓 Revealing bids on Aleo blockchain...');
            console.log('Auction ID:', auction.id);

            // Force refresh records from wallet to get latest state
            console.log('🔄 Refreshing wallet records...');
            const records = await loadUserRecords();
            
            if (!records || records.sealedBids.length === 0) {
                setError('No SealedBid records found for this auction. Please ensure you have placed a bid and your wallet has synced.');
                setIsRevealing(false);
                return;
            }

            console.log(`📊 Found ${records.sealedBids.length} SealedBid records for this auction`);

            // Find an unrevealed bid (is_revealed: false)
            const unrevealedBid = records.sealedBids.find(b => !b.isRevealed);
            if (!unrevealedBid) {
                console.log('⚠️ No unrevealed bids found. All bids may already be revealed.');
                
                // Check if we have any bids at all for this auction
                if (records.sealedBids.length > 0) {
                    setSuccess('All your bids for this auction have already been revealed. You can proceed to Step 2: Finalize Auction.');
                    // Mark as revealed since we found revealed bids
                    try {
                        await auctionAPI.markBidsRevealed(auction.id);
                        setBidsRevealed(true);
                        console.log('✅ Workflow Step 1 complete: Bids already revealed');
                    } catch (apiErr) {
                        console.error('Warning: Failed to update workflow state:', apiErr);
                    }
                } else {
                    setError('No bids found for this auction. Please place a bid first.');
                }
                setIsRevealing(false);
                return;
            }
            
            console.log('📝 Using SealedBid record:', {
                auctionId: unrevealedBid.parsed.auction_id,
                amount: unrevealedBid.parsed.amount,
                isRevealed: unrevealedBid.parsed.is_revealed,
                owner: unrevealedBid.parsed.owner,
                walletAddress: publicKey
            });

            // Verify this is actually our record (case-insensitive comparison)
            const recordOwner = unrevealedBid.parsed.owner;
            const walletAddress = publicKey;
            
            console.log('🔍 Ownership check:', {
                recordOwner,
                walletAddress,
                match: recordOwner?.toLowerCase() === walletAddress?.toLowerCase()
            });
            
            if (!recordOwner || !walletAddress) {
                setError('Unable to verify record ownership. Please ensure your wallet is properly connected and try refreshing.');
                setIsRevealing(false);
                return;
            }
            
            // Use case-insensitive comparison for Aleo addresses
            if (recordOwner.toLowerCase() !== walletAddress.toLowerCase()) {
                console.warn('Record ownership mismatch:', { recordOwner, walletAddress });
                setError(`Record ownership verification failed. This bid record appears to belong to ${recordOwner.slice(0, 20)}... but your wallet is ${walletAddress.slice(0, 20)}... Please ensure you're using the correct wallet that placed this bid.`);
                setIsRevealing(false);
                return;
            }

            console.log('✅ Record ownership verified - proceeding with reveal');

            // Create transaction with the raw SealedBid record as input
            const aleoTransaction = Transaction.createTransaction(
                publicKey,
                'testnetbeta',
                programId,
                'reveal_bid',
                [unrevealedBid.raw, `${currentBlock}u32`],
                2000000, // 2 ALEO fee
                false // public fee
            );

            console.log('📤 Submitting reveal transaction to Aleo network...');
            const transactionId = await requestTransaction(aleoTransaction);

            console.log('✅ Bid revealed - Transaction ID:', transactionId);
            setSuccess(`Bid revealed successfully! Transaction: ${transactionId.slice(0, 16)}... Your bid amount is now visible. You can now proceed to Step 2: Finalize Auction.`);
            setCurrentTransactionId(transactionId);
            
            // Mark bids as revealed in database (Step 1 complete)
            try {
                await auctionAPI.markBidsRevealed(auction.id);
                setBidsRevealed(true);
                console.log('✅ Workflow Step 1 complete: Bids marked as revealed');
            } catch (apiErr) {
                console.error('Warning: Failed to update workflow state:', apiErr);
            }
            
            // Update local bid status to show as revealed
            setBidHistory(prev => prev.map(bid => 
                bid.bidder_address === publicKey 
                    ? { ...bid, status: 'revealed', transaction_id: transactionId }
                    : bid
            ));
            
            // Remove the revealed record from our local state
            setUserRecords(prev => ({
                ...prev,
                sealedBids: prev.sealedBids.map(b => 
                    b.raw === unrevealedBid.raw 
                        ? { ...b, isRevealed: true } 
                        : b
                )
            }));
            
            setIsRevealing(false);
        } catch (err) {
            console.error('❌ Bid reveal failed:', err);
            
            // Enhanced error handling for different error types
            const errorMessage = err.message || String(err);
            
            if (errorMessage.includes('Unspent record not found') || 
                errorMessage.includes('record not found') ||
                errorMessage.includes('INVALID_PARAMS')) {
                
                console.log('🔍 Record not found - checking if bids were already revealed...');
                
                // Try to reload records and check if any are revealed
                try {
                    const freshRecords = await loadUserRecords();
                    if (freshRecords && freshRecords.sealedBids.length > 0) {
                        const revealedBids = freshRecords.sealedBids.filter(b => b.isRevealed);
                        if (revealedBids.length > 0) {
                            setSuccess('Your bid has already been revealed successfully! You can proceed to Step 2: Finalize Auction.');
                            await auctionAPI.markBidsRevealed(auction.id);
                            setBidsRevealed(true);
                            setIsRevealing(false);
                            return;
                        }
                    }
                } catch (refreshErr) {
                    console.error('Failed to refresh records:', refreshErr);
                }
                
                setError('This bid record cannot be found or has already been spent. This usually happens when: 1) The bid was already revealed, 2) Your wallet needs to sync, or 3) The record was spent in another transaction. Try refreshing your wallet or checking if the bid was already revealed.');
            } else if (errorMessage.includes('insufficient balance') || errorMessage.includes('balance')) {
                setError('Insufficient balance to pay transaction fee. Please ensure you have at least 2 ALEO credits for the transaction fee.');
            } else if (errorMessage.includes('network') || errorMessage.includes('connection')) {
                setError('Network error. Please check your internet connection and try again.');
            } else {
                setError(`Transaction failed: ${errorMessage}. Please try again or check if your bid was already revealed.`);
            }
            setIsRevealing(false);
        }
    };

    const handleFinalize = async () => {
        setIsFinalizing(true);
        setError('');
        setSuccess('');

        try {
            const programId = import.meta.env.VITE_ALEO_PROGRAM_ID || 'sealed_auction.aleo';
            
            console.log('🏆 Finalizing auction on Aleo blockchain...');
            console.log('Auction ID:', auction.id);

            // Load user's records from wallet
            const records = await loadUserRecords();
            
            if (!records || records.sealedBids.length === 0) {
                setError('No SealedBid records found. Bids must be revealed before finalization.');
                setIsFinalizing(false);
                return;
            }

            // Find a revealed bid (required for finalization)
            const revealedBid = records.sealedBids.find(b => b.isRevealed);
            if (!revealedBid) {
                const unrevealedCount = records.sealedBids.filter(b => !b.isRevealed).length;
                if (unrevealedCount > 0) {
                    setError(`Found ${unrevealedCount} unrevealed bid(s) in wallet. The reveal transaction may still be pending on the blockchain. Please wait a few minutes and click "Refresh" to check for revealed records.`);
                } else {
                    setError('No SealedBid records found in wallet. The reveal transaction may still be pending. Please wait a few minutes and click "Refresh" above.');
                }
                setIsFinalizing(false);
                return;
            }
            
            console.log('📝 Using revealed SealedBid record:', revealedBid.parsed);

            // Create transaction with the raw revealed SealedBid record
            const aleoTransaction = Transaction.createTransaction(
                publicKey,
                'testnetbeta',
                programId,
                'finalize_auction',
                [revealedBid.raw],
                2000000,
                false
            );

            const transactionId = await requestTransaction(aleoTransaction);

            console.log('✅ Auction finalized - Transaction ID:', transactionId);
            setSuccess('Auction finalized! Winner has been determined. You can now proceed to Step 3: Close Auction.');
            setCurrentTransactionId(transactionId);
            
            // Mark auction as finalized in database (Step 2 complete)
            try {
                await auctionAPI.markAuctionFinalized(auction.id);
                setAuctionFinalized(true);
                console.log('✅ Workflow Step 2 complete: Auction marked as finalized');
            } catch (apiErr) {
                console.error('Warning: Failed to update workflow state:', apiErr);
            }
            
            setIsFinalizing(false);
        } catch (err) {
            console.error('❌ Auction finalization failed:', err);
            setError(err.message || 'Failed to finalize auction');
            setIsFinalizing(false);
        }
    };

    const handleClose = async () => {
        setIsClosing(true);
        setError('');
        setSuccess('');

        try {
            console.log('🔒 Closing auction...');
            console.log('Auction ID:', auction.id);

            // Close auction in database (marks as closed so it won't appear in listings)
            await auctionAPI.closeAuction(auction.id);

            console.log('✅ Auction closed successfully');
            setSuccess('Auction closed successfully! This auction is now hidden from listings.');
            setIsClosing(false);
            
            // Navigate back to auctions list after a short delay
            setTimeout(() => {
                onBack();
            }, 2000);
        } catch (err) {
            console.error('❌ Auction closure failed:', err);
            setError(err.message || 'Failed to close auction');
            setIsClosing(false);
        }
    };

    const handleSettle = async () => {
        setIsSettling(true);
        setError('');
        setSuccess('');

        try {
            const programId = import.meta.env.VITE_ALEO_PROGRAM_ID || 'sealed_auction.aleo';

            console.log('Settling auction on Aleo blockchain...');
            console.log('Auction ID:', auction.id);

            // Create transaction using the Transaction helper
            const aleoTransaction = Transaction.createTransaction(
                publicKey,
                'testnetbeta',
                programId,
                'settle_auction',
                [`${auction.id}u64`],
                2000000,
                false
            );

            const transactionId = await requestTransaction(aleoTransaction);

            console.log('✅ Auction settled - Transaction ID:', transactionId);
            setSuccess('Payment transferred to auction creator!');
            setCurrentTransactionId(transactionId);
            setIsSettling(false);
        } catch (err) {
            console.error('❌ Auction settlement failed:', err);
            setError(err.message || 'Failed to settle auction');
            setIsSettling(false);
        }
    };

    const handleRefund = async () => {
        setIsRefunding(true);
        setError('');
        setSuccess('');

        try {
            const programId = import.meta.env.VITE_ALEO_PROGRAM_ID || 'sealed_auction.aleo';

            console.log('Requesting refund on Aleo blockchain...');
            console.log('Auction ID:', auction.id);
            console.log('Bidder:', publicKey);

            // Create transaction using the Transaction helper
            const aleoTransaction = Transaction.createTransaction(
                publicKey,
                'testnetbeta',
                programId,
                'refund_bid',
                [`${auction.id}u64`],
                2000000,
                false
            );

            const transactionId = await requestTransaction(aleoTransaction);

            console.log('✅ Refund processed - Transaction ID:', transactionId);
            setSuccess('Refund successful! Credits returned to your wallet.');
            setCurrentTransactionId(transactionId);
            setIsRefunding(false);
        } catch (err) {
            console.error('❌ Refund failed:', err);
            setError(err.message || 'Failed to process refund');
            setIsRefunding(false);
        }
    };

    return (
        <div className="fade-in">
            <button className="btn btn-secondary mb-4" onClick={onBack}>
                ← Back to Auctions
            </button>

            <div className="grid grid-2">
                {/* Left column - Auction Info */}
                <div>
                    <div className="card">
                        {/* Item Header with Image */}
                        <div>
                            {auction.imageUrl && (
                                <img
                                    src={auction.imageUrl}
                                    alt={auction.itemName || `Item #${auction.itemId}`}
                                    style={{
                                        width: '100%',
                                        height: '300px',
                                        objectFit: 'cover',
                                        borderRadius: '8px',
                                        marginBottom: '1.5rem',
                                        border: '1px solid var(--color-border)'
                                    }}
                                    onError={(e) => { e.target.style.display = 'none'; }}
                                />
                            )}

                            <div className="card-header">
                                <div className="flex-between">
                                    <div>
                                        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>
                                            {auction.itemName || `Item #${auction.itemId}`}
                                        </h2>
                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                            <span className="badge" style={{
                                                background: 'rgba(127, 255, 0, 0.2)',
                                                color: 'var(--color-primary)',
                                                padding: '0.25rem 0.75rem',
                                                borderRadius: '6px',
                                                fontSize: '0.85rem'
                                            }}>
                                                {auction.category || 'NFT'}
                                            </span>
                                            <span className={`badge ${isActive ? 'badge-success' : 'badge-warning'}`}>
                                                {isActive ? 'Bidding Active' : 'Bidding Closed'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Description */}
                            {auction.description && (
                                <div style={{
                                    marginTop: '1rem',
                                    padding: '1rem',
                                    background: 'var(--color-bg-dark)',
                                    borderRadius: '8px'
                                }}>
                                    <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--color-text-secondary)' }}>
                                        Description
                                    </h4>
                                    <p style={{ color: 'var(--color-text)', lineHeight: '1.6', marginBottom: 0 }}>
                                        {auction.description}
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="card-body">
                            {isActive ? (
                                <div className="countdown">
                                    <div className="countdown-item">
                                        <div className="countdown-value" style={{ color: 'var(--color-primary)' }}>
                                            {timeRemaining}
                                        </div>
                                        <div className="countdown-label">Time Remaining</div>
                                    </div>
                                    <div className="countdown-item">
                                        <div className="countdown-value">{currentBlock}</div>
                                        <div className="countdown-label">Current Block</div>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '2rem' }}>
                                    <div className="badge badge-warning" style={{ fontSize: '1rem' }}>
                                        Bidding Closed
                                    </div>
                                    <p style={{ marginTop: '1rem', color: 'var(--color-text-secondary)' }}>
                                        This auction has ended. Waiting for bid reveals.
                                    </p>
                                </div>
                            )}

                            <div className="mt-4" style={{
                                padding: '1rem',
                                background: 'var(--color-bg-card)',
                                borderRadius: '0.5rem'
                            }}>
                                <div className="flex-between mb-2">
                                    <span style={{ color: 'var(--color-text-muted)' }}>Auction ID:</span>
                                    <span className="mono">{auction.id}</span>
                                </div>
                                <div className="flex-between mb-2">
                                    <span style={{ color: 'var(--color-text-muted)' }}>Creator:</span>
                                    <span className="mono" style={{ fontSize: '0.75rem' }}>
                                        {auction.creator.slice(0, 12)}...
                                    </span>
                                </div>
                                <div className="flex-between">
                                    <span style={{ color: 'var(--color-text-muted)' }}>Total Bids:</span>
                                    <span className="badge badge-primary">{bidHistory.length}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bid Reveal Section - Available to ALL users who have bids */}
                    {!isActive && (
                        <div className="card mt-3">
                            <div className="card-header">
                                <h3>Bid Reveal</h3>
                            </div>
                            <div className="card-body">
                                <p>After auction ends, bidders must reveal their own bids to make them visible for finalization.</p>

                                {error && (
                                    <>
                                        <div className="badge badge-error mb-2" style={{ display: 'block', padding: '0.75rem' }}>
                                            {error}
                                        </div>
                                        
                                        {(error.includes('Unspent record not found') || 
                                          error.includes('record not found') || 
                                          error.includes('INVALID_PARAMS')) && (
                                            <details style={{
                                                marginBottom: '1rem',
                                                padding: '0.75rem',
                                                background: 'rgba(255, 193, 7, 0.1)',
                                                border: '1px solid rgba(255, 193, 7, 0.3)',
                                                borderRadius: '0.5rem',
                                                fontSize: '0.85rem'
                                            }}>
                                                <summary style={{ cursor: 'pointer', fontWeight: 'bold', color: 'var(--color-warning)' }}>
                                                    🔧 Troubleshooting Help
                                                </summary>
                                                <div style={{ marginTop: '0.5rem', color: 'var(--color-text-secondary)' }}>
                                                    <p><strong>This error usually happens when:</strong></p>
                                                    <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.5rem' }}>
                                                        <li>Your bid was already revealed in a previous transaction</li>
                                                        <li>Your wallet hasn't synced the latest records yet</li>
                                                        <li>The record was spent in another transaction</li>
                                                    </ul>
                                                    <p><strong>Try these solutions:</strong></p>
                                                    <ol style={{ paddingLeft: '1.5rem', marginBottom: '0.5rem' }}>
                                                        <li>Click "↻ Refresh" to reload your wallet records</li>
                                                        <li>Wait 30-60 seconds for wallet sync, then refresh</li>
                                                        <li>Check if your bid is already revealed (green text below)</li>
                                                    </ol>
                                                </div>
                                            </details>
                                        )}
                                    </>
                                )}

                                {success && (
                                    <div className="badge badge-success mb-2" style={{ display: 'block', padding: '0.75rem' }}>
                                        {success}
                                    </div>
                                )}

                                {/* Your Wallet Records - Available to ALL bidders */}
                                <div style={{
                                    padding: '0.75rem',
                                    background: 'var(--color-surface)',
                                    borderRadius: '8px',
                                    marginBottom: '1rem',
                                    border: '1px solid var(--color-border)',
                                    fontSize: '0.85rem'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                        <strong>Your Wallet Records for this Auction:</strong>
                                        <button 
                                            className="btn btn-secondary" 
                                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                            onClick={() => { setIsLoadingRecords(true); loadUserRecords(); }}
                                            disabled={isLoadingRecords}
                                        >
                                            {isLoadingRecords ? '...' : '↻ Refresh'}
                                        </button>
                                    </div>
                                    {isLoadingRecords ? (
                                        <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>Loading...</p>
                                    ) : (
                                        <div style={{ color: 'var(--color-text-secondary)' }}>
                                            <div>Your SealedBids: {userRecords?.sealedBids?.length || 0} 
                                                {userRecords?.sealedBids?.some(b => b.isRevealed) && 
                                                    <span style={{ color: '#03DAC6', marginLeft: '0.5rem' }}>
                                                        ({userRecords.sealedBids.filter(b => b.isRevealed).length} revealed)
                                                    </span>
                                                }
                                                {userRecords?.sealedBids?.length === 0 && 
                                                    <span style={{ color: 'var(--color-warning)', marginLeft: '0.5rem' }}>
                                                        (No bids found - did you place any bids?)
                                                    </span>
                                                }
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Reveal Your Bids Button - Available to ALL bidders */}
                                <button
                                    className="btn btn-warning mt-2"
                                    style={{ width: '100%', opacity: userRecords?.sealedBids?.length === 0 ? 0.5 : 1 }}
                                    onClick={handleReveal}
                                    disabled={isRevealing || userRecords?.sealedBids?.length === 0}
                                    title={userRecords?.sealedBids?.length === 0 ? 'No bids found in your wallet for this auction' : ''}
                                >
                                    {isRevealing ? 'Revealing Your Bids...' : 'Reveal Your Bids'}
                                </button>

                                <div style={{
                                    padding: '0.75rem',
                                    background: 'rgba(66, 153, 225, 0.1)',
                                    border: '1px solid rgba(66, 153, 225, 0.3)',
                                    borderRadius: '8px',
                                    marginTop: '1rem',
                                    fontSize: '0.85rem'
                                }}>
                                    <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--color-info)' }}>
                                        ℹ️ How Bid Reveal Works:
                                    </div>
                                    <div style={{ color: 'var(--color-text-secondary)', lineHeight: '1.4' }}>
                                        • <strong>Privacy First:</strong> Each bidder reveals their own bids<br/>
                                        • <strong>You Control:</strong> Only you can reveal your sealed bids<br/>
                                        • <strong>After Reveal:</strong> Auction creator can see amounts and finalize<br/>
                                        • <strong>Winner Selection:</strong> Highest revealed bid wins
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Auction Management Section - ONLY for auction creators */}
                    {!isActive && isAuctionCreator && (
                        <div className={`card mt-3 ${isAuctionCreator ? 'glow' : ''}`} style={{
                            position: 'relative',
                            filter: !isAuctionCreator ? 'blur(2px)' : 'none',
                            pointerEvents: !isAuctionCreator ? 'none' : 'auto',
                            opacity: !isAuctionCreator ? 0.6 : 1
                        }}>
                            {!isAuctionCreator && (
                                <div style={{
                                    position: 'absolute',
                                    top: '50%',
                                    left: '50%',
                                    transform: 'translate(-50%, -50%)',
                                    zIndex: 10,
                                    background: 'rgba(0, 0, 0, 0.9)',
                                    color: 'var(--color-warning)',
                                    padding: '1rem',
                                    borderRadius: '8px',
                                    textAlign: 'center',
                                    border: '1px solid var(--color-warning)',
                                    maxWidth: '280px'
                                }}>
                                    <div style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>🔒</div>
                                    <div style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>Access Restricted</div>
                                    <div style={{ fontSize: '0.85rem' }}>Only the auction creator can manage this auction</div>
                                </div>
                            )}
                            <div className="card-header">
                                <h3>Auction Management</h3>
                            </div>
                            <div className="card-body">
                                <p>The auction has ended. Manage the auction lifecycle below.</p>

                                {error && (
                                    <>
                                        <div className="badge badge-error mb-2" style={{ display: 'block', padding: '0.75rem' }}>
                                            {error}
                                        </div>
                                        
                                        {(error.includes('Unspent record not found') || 
                                          error.includes('record not found') || 
                                          error.includes('INVALID_PARAMS')) && (
                                            <details style={{
                                                marginBottom: '1rem',
                                                padding: '0.75rem',
                                                background: 'rgba(255, 193, 7, 0.1)',
                                                border: '1px solid rgba(255, 193, 7, 0.3)',
                                                borderRadius: '0.5rem',
                                                fontSize: '0.85rem'
                                            }}>
                                                <summary style={{ cursor: 'pointer', fontWeight: 'bold', color: 'var(--color-warning)' }}>
                                                    🔧 Troubleshooting Help
                                                </summary>
                                                <div style={{ marginTop: '0.5rem', color: 'var(--color-text-secondary)' }}>
                                                    <p><strong>This error usually happens when:</strong></p>
                                                    <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.5rem' }}>
                                                        <li>Your bid was already revealed in a previous transaction</li>
                                                        <li>Your wallet hasn't synced the latest records yet</li>
                                                        <li>The record was spent in another transaction</li>
                                                    </ul>
                                                    <p><strong>Try these solutions:</strong></p>
                                                    <ol style={{ paddingLeft: '1.5rem', marginBottom: '0.5rem' }}>
                                                        <li>Click "↻ Refresh" to reload your wallet records</li>
                                                        <li>Wait 30-60 seconds for wallet sync, then refresh</li>
                                                        <li>Check if your bid is already revealed (green text in Wallet Records)</li>
                                                        <li>If revealed, skip to Step 2: Finalize Auction</li>
                                                    </ol>
                                                </div>
                                            </details>
                                        )}
                                    </>
                                )}

                                {success && (
                                    <div className="badge badge-success mb-2" style={{ display: 'block', padding: '0.75rem' }}>
                                        {success}
                                    </div>
                                )}

                                {/* Show creator info */}
                                <div style={{
                                    padding: '0.75rem',
                                    background: 'var(--color-surface)',
                                    borderRadius: '8px',
                                    marginBottom: '1rem',
                                    border: '1px solid var(--color-border)',
                                    fontSize: '0.85rem'
                                }}>
                                    <div style={{ marginBottom: '0.5rem' }}>
                                        <strong>Auction Creator:</strong> 
                                        <div style={{ 
                                            fontFamily: 'monospace', 
                                            fontSize: '0.75rem', 
                                            color: 'var(--color-text-secondary)',
                                            wordBreak: 'break-all',
                                            marginTop: '0.25rem'
                                        }}>
                                            {auction.creator || auction.creatorAddress}
                                        </div>
                                    </div>
                                    <div style={{ 
                                        color: isAuctionCreator ? 'var(--color-success)' : 'var(--color-warning)',
                                        fontSize: '0.8rem',
                                        fontWeight: 'bold'
                                    }}>
                                        {isAuctionCreator ? '✓ You are the creator' : '⚠️ You are not the creator'}
                                    </div>
                                </div>

                                {/* Workflow explanation for auction creator */}
                                {isAuctionCreator && (
                                    <div style={{
                                        padding: '0.75rem',
                                        background: 'rgba(66, 153, 225, 0.1)',
                                        border: '1px solid rgba(66, 153, 225, 0.3)',
                                        borderRadius: '8px',
                                        marginBottom: '1rem',
                                        fontSize: '0.85rem'
                                    }}>
                                        <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--color-info)' }}>
                                            ℹ️ Creator Instructions:
                                        </div>
                                        <div style={{ color: 'var(--color-text-secondary)', lineHeight: '1.4' }}>
                                            <strong>Step 1:</strong> Wait for bidders to reveal their own bids. You cannot reveal other people's bids.<br/>
                                            <strong>Step 2:</strong> Once bids are revealed, you can finalize the auction to determine the winner.<br/>
                                            <strong>Step 3:</strong> Close the auction to complete the process.
                                        </div>
                                    </div>
                                )}

                                {/* Show bid status for creators */}
                                <div style={{
                                    padding: '0.75rem',
                                    background: 'var(--color-surface)',
                                    borderRadius: '8px',
                                    marginBottom: '1rem',
                                    border: '1px solid var(--color-border)',
                                    fontSize: '0.85rem'
                                }}>
                                    <div style={{ marginBottom: '0.5rem' }}>
                                        <strong>Auction Status:</strong>
                                    </div>
                                    <div style={{ color: 'var(--color-text-secondary)' }}>
                                        <div>Total Bids: {bidHistory.length}</div>
                                        <div>Revealed Bids: {bidHistory.filter(b => b.status === 'revealed').length}</div>
                                        <div>Pending Reveals: {bidHistory.filter(b => b.status === 'pending').length}</div>
                                    </div>
                                </div>

                                {/* Different workflows for creators vs bidders */}
                                {/* Creator Workflow */}
                                <div style={{
                                    padding: '0.75rem',
                                    background: 'rgba(255, 193, 7, 0.1)',
                                    border: '1px solid rgba(255, 193, 7, 0.3)',
                                    borderRadius: '8px',
                                    marginBottom: '1rem',
                                    fontSize: '0.85rem',
                                    textAlign: 'center'
                                }}>
                                    <div style={{ fontWeight: 'bold', color: 'var(--color-warning)', marginBottom: '0.5rem' }}>
                                        ⏳ Waiting for Bidders to Reveal
                                    </div>
                                    <div style={{ color: 'var(--color-text-secondary)' }}>
                                        Bidders must reveal their own bids using the "Bid Reveal" section above. 
                                        You can finalize once bids are revealed.
                                    </div>
                                </div>

                                <button
                                    className="btn btn-primary mt-2"
                                    style={{ 
                                        width: '100%', 
                                        opacity: (bidHistory.filter(b => b.status === 'revealed').length === 0 || auctionFinalized) ? 0.5 : 1 
                                    }}
                                    onClick={handleFinalize}
                                    disabled={isFinalizing || bidHistory.filter(b => b.status === 'revealed').length === 0 || auctionFinalized}
                                    title={bidHistory.filter(b => b.status === 'revealed').length === 0 ? 'Wait for bidders to reveal their bids first' : ''}
                                >
                                    {auctionFinalized ? '✓ Auction Finalized' : (isFinalizing ? 'Finalizing...' : 'Finalize Auction')}
                                </button>

                                <button
                                    className="btn btn-secondary mt-2"
                                    style={{ width: '100%', opacity: !auctionFinalized ? 0.5 : 1 }}
                                    onClick={handleClose}
                                    disabled={isClosing || !auctionFinalized}
                                    title={!auctionFinalized ? 'Complete finalization first' : ''}
                                >
                                    {isClosing ? 'Closing...' : 'Close Auction'}
                                </button>

                                <div className="mt-3" style={{
                                    padding: '0.75rem',
                                    background: 'var(--glass-bg)',
                                    borderRadius: '0.5rem',
                                    fontSize: '0.85rem',
                                    color: 'var(--color-text-muted)'
                                }}>
                                    <strong>Workflow Progress:</strong>
                                    <ol style={{ margin: '0.5rem 0 0 1rem', padding: 0 }}>
                                        <li style={{ color: bidsRevealed ? '#03DAC6' : 'inherit' }}>
                                            {bidsRevealed ? '✓' : '○'} Reveal all bids to make them visible
                                        </li>
                                        <li style={{ color: auctionFinalized ? '#03DAC6' : 'inherit' }}>
                                            {auctionFinalized ? '✓' : '○'} Finalize to determine the winner
                                        </li>
                                        <li>○ Close to settle and end auction</li>
                                    </ol>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right column - Bid Form */}
                <div>
                    {isActive ? (
                        <div className="card">
                            <div className="card-header">
                                <h3>Place Your Bid</h3>
                                <p>Your bid will be encrypted and hidden from everyone</p>
                            </div>

                            <div className="privacy-notice">
                                <svg className="privacy-icon" width="20" height="20" viewBox="0 0 24 24" fill="none">
                                    <rect x="5" y="11" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
                                    <path d="M7 11V7C7 4.79086 8.79086 3 11 3H13C15.2091 3 17 4.79086 17 7V11" stroke="currentColor" strokeWidth="2" />
                                </svg>
                                <div className="privacy-text">
                                    <strong>Privacy Protected:</strong> Your bid amount is encrypted using zero-knowledge proofs.
                                    Nobody can see your bid until the reveal phase.
                                </div>
                            </div>

                            <form onSubmit={handlePlaceBid}>
                                <div className="form-group">
                                    <label className="form-label">Bid Amount (ALEO)</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        placeholder="Enter your bid amount"
                                        value={bidAmount}
                                        onChange={(e) => setBidAmount(e.target.value)}
                                        disabled={isPlacingBid}
                                        min="1"
                                        step="1"
                                    />
                                    <div className="form-hint">
                                        Minimum bid: 1 ALEO
                                    </div>
                                </div>

                                {/* Gas Fee Notice */}
                                <div style={{
                                    padding: '0.75rem',
                                    background: 'rgba(255, 193, 7, 0.1)',
                                    border: '1px solid rgba(255, 193, 7, 0.3)',
                                    borderRadius: '8px',
                                    marginBottom: '1rem',
                                    fontSize: '0.85rem'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92z" stroke="#FFC107" strokeWidth="1.5"/>
                                            <path d="M10 7v3m0 3h.01" stroke="#FFC107" strokeWidth="1.5" strokeLinecap="round"/>
                                        </svg>
                                        <strong style={{ color: 'var(--color-warning)' }}>Transaction Fee Required</strong>
                                    </div>
                                    <div style={{ color: 'var(--color-text-secondary)', lineHeight: '1.4' }}>
                                        You need <strong>2 ALEO credits</strong> for the transaction fee, plus your bid amount.
                                        <br/>
                                        • Ensure you're on <strong>Aleo Testnet Beta</strong> network
                                        <br/>
                                        • Get testnet credits from the <a href="https://faucet.aleo.org" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>Aleo Faucet</a>
                                    </div>
                                </div>

                                {error && (
                                    <>
                                        <div className="badge badge-error mb-2" style={{ display: 'block', padding: '0.75rem' }}>
                                            {error}
                                        </div>
                                        
                                        {(error.includes('Insufficient funds') || 
                                          error.includes('insufficient') || 
                                          error.includes('balance')) && (
                                            <details style={{
                                                marginBottom: '1rem',
                                                padding: '0.75rem',
                                                background: 'rgba(220, 53, 69, 0.1)',
                                                border: '1px solid rgba(220, 53, 69, 0.3)',
                                                borderRadius: '0.5rem',
                                                fontSize: '0.85rem'
                                            }}>
                                                <summary style={{ cursor: 'pointer', fontWeight: 'bold', color: 'var(--color-error)' }}>
                                                    💰 How to Get ALEO Credits
                                                </summary>
                                                <div style={{ marginTop: '0.5rem', color: 'var(--color-text-secondary)' }}>
                                                    <p><strong>To fix insufficient funds:</strong></p>
                                                    <ol style={{ paddingLeft: '1.5rem', marginBottom: '0.5rem' }}>
                                                        <li>Visit the <a href="https://faucet.aleo.org" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>Aleo Faucet</a></li>
                                                        <li>Enter your wallet address</li>
                                                        <li>Request testnet ALEO credits (free)</li>
                                                        <li>Wait for the transaction to complete</li>
                                                        <li>Refresh your wallet and try again</li>
                                                    </ol>
                                                    <p><strong>Required:</strong> 2+ ALEO for gas + your bid amount</p>
                                                </div>
                                            </details>
                                        )}

                                        {(error.includes('Network error') || 
                                          error.includes('testnetbeta') || 
                                          error.includes('wrong network')) && (
                                            <details style={{
                                                marginBottom: '1rem',
                                                padding: '0.75rem',
                                                background: 'rgba(255, 193, 7, 0.1)',
                                                border: '1px solid rgba(255, 193, 7, 0.3)',
                                                borderRadius: '0.5rem',
                                                fontSize: '0.85rem'
                                            }}>
                                                <summary style={{ cursor: 'pointer', fontWeight: 'bold', color: 'var(--color-warning)' }}>
                                                    🌐 Network Configuration Help
                                                </summary>
                                                <div style={{ marginTop: '0.5rem', color: 'var(--color-text-secondary)' }}>
                                                    <p><strong>To switch to Aleo Testnet Beta:</strong></p>
                                                    <ol style={{ paddingLeft: '1.5rem', marginBottom: '0.5rem' }}>
                                                        <li>Open your Leo wallet</li>
                                                        <li>Go to Settings or Network Settings</li>
                                                        <li>Select "Testnet Beta" or "testnetbeta"</li>
                                                        <li>Save the settings</li>
                                                        <li>Refresh this page and try again</li>
                                                    </ol>
                                                </div>
                                            </details>
                                        )}

                                        {(error.includes('Unspent record not found') || 
                                          error.includes('record not found') || 
                                          error.includes('INVALID_PARAMS')) && (
                                            <details style={{
                                                marginBottom: '1rem',
                                                padding: '0.75rem',
                                                background: 'rgba(255, 193, 7, 0.1)',
                                                border: '1px solid rgba(255, 193, 7, 0.3)',
                                                borderRadius: '0.5rem',
                                                fontSize: '0.85rem'
                                            }}>
                                                <summary style={{ cursor: 'pointer', fontWeight: 'bold', color: 'var(--color-warning)' }}>
                                                    🔧 Troubleshooting Help
                                                </summary>
                                                <div style={{ marginTop: '0.5rem', color: 'var(--color-text-secondary)' }}>
                                                    <p><strong>This error usually happens when:</strong></p>
                                                    <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.5rem' }}>
                                                        <li>Your bid was already revealed in a previous transaction</li>
                                                        <li>Your wallet hasn't synced the latest records yet</li>
                                                        <li>The record was spent in another transaction</li>
                                                    </ul>
                                                    <p><strong>Try these solutions:</strong></p>
                                                    <ol style={{ paddingLeft: '1.5rem', marginBottom: '0.5rem' }}>
                                                        <li>Click "↻ Refresh" to reload your wallet records</li>
                                                        <li>Wait 30-60 seconds for wallet sync, then refresh</li>
                                                        <li>Check if your bid is already revealed (green text in Wallet Records)</li>
                                                        <li>If revealed, skip to Step 2: Finalize Auction</li>
                                                    </ol>
                                                </div>
                                            </details>
                                        )}
                                    </>
                                )}

                                {success && (
                                    <div className="badge badge-success mb-2" style={{ display: 'block', padding: '0.75rem' }}>
                                        {success}
                                    </div>
                                )}

                                {currentTransactionId && (
                                    <TransactionStatus
                                        transactionId={currentTransactionId}
                                        onConfirmed={(data) => {
                                            console.log('Transaction confirmed:', data);
                                        }}
                                        onFailed={(data) => {
                                            console.log('Transaction failed:', data);
                                        }}
                                    />
                                )}

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    style={{ width: '100%' }}
                                    disabled={isPlacingBid || !publicKey}
                                >
                                    {isPlacingBid ? (
                                        <>
                                            <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                                            Placing Bid...
                                        </>
                                    ) : (
                                        'Place Encrypted Bid'
                                    )}
                                </button>
                            </form>

                            {!publicKey && (
                                <div className="mt-3 text-center">
                                    <p style={{ color: 'var(--color-warning)' }}>
                                        Please connect your wallet to place a bid
                                    </p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="card">
                            <div className="card-header">
                                <h3>Bidding Closed</h3>
                            </div>
                            <div className="card-body text-center" style={{ padding: '3rem 1rem' }}>
                                <p>This auction has ended. Waiting for bid reveals.</p>
                            </div>
                        </div>
                    )}

                    {/* Bid History */}
                    <div className="card mt-3">
                        <div className="card-header">
                            <h3>Bid Activity</h3>
                        </div>
                        <div className="card-body">
                            {bidHistory && bidHistory.length > 0 ? (
                                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                    {bidHistory.map((bid) => (
                                        <div
                                            key={bid.id}
                                            style={{
                                                padding: '0.75rem',
                                                background: 'var(--color-bg-dark)',
                                                borderRadius: '0.5rem',
                                                marginBottom: '0.5rem',
                                                border: '1px solid var(--color-border)'
                                            }}
                                        >
                                            <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                                                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                                                    {bid.bidder_address?.slice(0, 12)}...{bid.bidder_address?.slice(-6)}
                                                </span>
                                                <span className={`badge ${bid.status === 'revealed' ? 'badge-success' : 'badge-primary'}`}>
                                                    {bid.status === 'pending' ? 'Encrypted' : bid.status.charAt(0).toUpperCase() + bid.status.slice(1)}
                                                </span>
                                            </div>
                                            <div className="flex-between">
                                                <span style={{ fontSize: '0.85rem' }}>Amount:</span>
                                                <span style={{ fontWeight: 'bold', color: 'var(--color-text-muted)' }}>
                                                    🔒 Hidden until reveal
                                                </span>
                                            </div>
                                            {bid.transaction_id && (
                                                <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                                                    TX: {bid.transaction_id.slice(0, 10)}...
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center" style={{ padding: '3rem 2rem', color: 'var(--color-text-secondary)' }}>
                                    <div style={{ fontSize: '3rem', marginBottom: '1rem', opacity: 0.3 }}>🚧</div>
                                    <h4 style={{ color: 'var(--color-primary)', marginBottom: '0.5rem' }}>Bid Activity</h4>
                                    <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: '500' }}>Coming Soon</p>
                                    <p style={{ fontSize: '0.9rem', opacity: 0.7 }}>Real-time bid tracking and activity feed</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AuctionDetail;
