// Clean up database - keep only auction 454545435
import { db, saveDatabase } from './src/database/db.js';

console.log('🗑️  Cleaning up test data...');

// Delete all auctions except 454545435
db.run('DELETE FROM auctions WHERE item_id != ?', [454545435]);

// Save to file
saveDatabase();

// Show remaining auctions
const result = db.exec('SELECT * FROM auctions');

console.log('\n📊 Remaining auctions:');
if (result.length > 0) {
    const columns = result[0].columns;
    const values = result[0].values;

    values.forEach(row => {
        const auction = {};
        columns.forEach((col, i) => auction[col] = row[i]);
        console.log(auction);
    });

    console.log(`\n✅ Kept 1 auction (ID: 454545435)`);
    console.log(`✅ Deleted ${result[0].values.length > 0 ? 'test' : 'all other'} auctions`);
} else {
    console.log('No auctions found');
}

console.log('\n✨ Database cleanup complete!');
