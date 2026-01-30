import initSqlJs from 'sql.js';
import fs from 'fs';

const DB_PATH = './database.sqlite';

async function deleteAuction() {
    try {
        const SQL = await initSqlJs();
        const buffer = fs.readFileSync(DB_PATH);
        const db = new SQL.Database(buffer);

        // Delete the auction with item_name 'rfgdfgg'
        console.log('🗑️  Deleting auction "rfgdfgg"...');

        const deleteStmt = db.prepare("DELETE FROM auctions WHERE item_name = ?");
        deleteStmt.run(['rfgdfgg']);
        deleteStmt.free();

        // Show remaining auctions
        const stmt = db.prepare("SELECT rowid, item_id, item_name, category, end_block FROM auctions");
        console.log('\n✅ Remaining auctions:');

        while (stmt.step()) {
            const row = stmt.getAsObject();
            console.log(`  • Row: ${row.rowid}, Item ID: ${row.item_id}, Name: ${row.item_name}, Category: ${row.category}`);
        }
        stmt.free();

        // Save changes
        const data = db.export();
        fs.writeFileSync(DB_PATH, data);
        db.close();

        console.log('\n✅ Database updated successfully!');
    } catch (error) {
        console.error('❌ Error:', error);
    }
}

deleteAuction();
