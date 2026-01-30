import initSqlJs from 'sql.js';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '../../database.sqlite');

let db = null;

async function initDatabase() {
    const SQL = await initSqlJs();

    // Load existing database or create new one
    if (existsSync(dbPath)) {
        const buffer = readFileSync(dbPath);
        db = new SQL.Database(buffer);
        console.log('✅ Existing database loaded');
    } else {
        db = new SQL.Database();
        console.log('✅ New database created');
    }

    // Create auctions table
    db.run(`
    CREATE TABLE IF NOT EXISTS auctions (
      item_id INTEGER PRIMARY KEY,
      item_name TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      category TEXT,
      creator_address TEXT NOT NULL,
      start_block INTEGER NOT NULL,
      end_block INTEGER NOT NULL,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
    // Add status column if it doesn't exist (for existing databases)
    try {
        db.run(`ALTER TABLE auctions ADD COLUMN status TEXT DEFAULT 'active'`);
        console.log('Added status column to auctions table');
    } catch (e) {
        // Column already exists, ignore
    }
    
    // Add workflow tracking columns for sequential enforcement
    try {
        db.run(`ALTER TABLE auctions ADD COLUMN bids_revealed INTEGER DEFAULT 0`);
        console.log('Added bids_revealed column');
    } catch (e) {
        // Column already exists
    }
    
    try {
        db.run(`ALTER TABLE auctions ADD COLUMN auction_finalized INTEGER DEFAULT 0`);
        console.log('Added auction_finalized column');
    } catch (e) {
        // Column already exists
    }

    // Create bids table for tracking user bid history
    db.run(`
    CREATE TABLE IF NOT EXISTS bids (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      auction_id INTEGER NOT NULL,
      bidder_address TEXT NOT NULL,
      bid_amount INTEGER NOT NULL,
      transaction_id TEXT,
      block_height INTEGER,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (auction_id) REFERENCES auctions(item_id)
    )
  `);

    // Save database to file
    saveDatabase();

    return db;
}

function saveDatabase() {
    if (db) {
        const data = db.export();
        const buffer = Buffer.from(data);
        writeFileSync(dbPath, buffer);
    }
}

// Initialize database
await initDatabase();

// Auto-save every 5 seconds
setInterval(saveDatabase, 5000);

export { db, saveDatabase };
