// Rebuilds the SQLite database from data/*.js. (The server also does this on every start.)
import { openDb } from '../src/db.js';
import { config } from '../src/config.js';
const db = openDb();
const n = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
const s = db.prepare('SELECT COUNT(*) AS n FROM stores').get().n;
console.log(`Seeded ${n} products from ${s} stores into ${config.dbPath}`);
