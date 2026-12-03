import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
import { stores } from '../data/stores.js';
import { products } from '../data/products.js';

const SCHEMA = `
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS stores;
CREATE TABLE stores (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL, name_en TEXT NOT NULL,
  tagline_ar TEXT, tagline_en TEXT
);
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id),
  category TEXT NOT NULL,
  icon TEXT NOT NULL,
  title_ar TEXT NOT NULL, title_en TEXT NOT NULL,
  desc_ar TEXT, desc_en TEXT,
  price REAL NOT NULL, old_price REAL,
  rating REAL NOT NULL, reviews INTEGER NOT NULL,
  colors TEXT NOT NULL DEFAULT '[]',     -- JSON array of canonical English color keys
  sizes TEXT NOT NULL DEFAULT '[]',      -- JSON array
  audience TEXT NOT NULL DEFAULT 'unisex',
  gift_ok INTEGER NOT NULL DEFAULT 0,
  occasions TEXT NOT NULL DEFAULT '[]',  -- JSON array
  styles TEXT NOT NULL DEFAULT '[]',     -- JSON array
  keywords TEXT NOT NULL DEFAULT '',
  in_stock INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX idx_products_store ON products(store_id);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_price ON products(price);
`;

export function openDb(file = config.dbPath) {
  let db;
  try {
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
    db = new DatabaseSync(file);
    db.exec(SCHEMA);
  } catch (err) {
    // Read-only filesystems (some hosts): fall back to an in-memory database.
    console.warn(`[db] cannot use ${file} (${err.message}); using in-memory database`);
    db = new DatabaseSync(':memory:');
    db.exec(SCHEMA);
  }
  seed(db);
  return db;
}

function seed(db) {
  const insStore = db.prepare(
    'INSERT INTO stores (id,name_ar,name_en,tagline_ar,tagline_en) VALUES (?,?,?,?,?)'
  );
  const insProd = db.prepare(`INSERT INTO products
    (id,store_id,category,icon,title_ar,title_en,desc_ar,desc_en,price,old_price,rating,reviews,
     colors,sizes,audience,gift_ok,occasions,styles,keywords,in_stock)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`);
  db.exec('BEGIN');
  try {
    for (const s of stores) insStore.run(s.id, s.name_ar, s.name_en, s.tagline_ar, s.tagline_en);
    products.forEach((p, idx) => {
      insProd.run(
        idx + 1, p.s, p.c, p.i, p.ar, p.en, p.da ?? '', p.de ?? '',
        p.p, p.o ?? null, p.r, p.n,
        JSON.stringify(p.col ?? []), JSON.stringify(p.sz ?? []),
        p.a ?? 'unisex', p.g ? 1 : 0,
        JSON.stringify(p.oc ?? []), JSON.stringify(p.st ?? []), p.kw ?? ''
      );
    });
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
