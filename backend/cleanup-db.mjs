// Clean up database - keep only auction 454545435
import Database from 'better-sqlite3';

const db = new Database('./database.sqlite');

console.log('🗑️  Cleaning up test data...');

// Delete all auctions except 454545435
const result = db.prepare('DELETE FROM auctions WHERE id != ?').run(454545435);

console.log(`✅ Deleted ${result.changes} test auctions`);

// Show remaining auctions
const remaining = db.prepare('SELECT * FROM auctions').all();
console.log('\n📊 Remaining auctions:');
console.table(remaining);

db.close();
console.log('\n✨ Database cleanup complete!');
