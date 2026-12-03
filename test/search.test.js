import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createCatalog } from '../src/search.js';
import { demoReply } from '../src/demo.js';

const catalog = createCatalog(openDb(':memory:'));

test('hard filters: price, color, size', () => {
  const r = catalog.search({ query: 'تيشيرت رسمي', color: 'blue', size: 'M', min_price: 60, max_price: 80 });
  assert.ok(r.items.length >= 2);
  for (const p of r.items) { assert.ok(p.price >= 60 && p.price <= 80); assert.ok(p.sizes.includes('M')); }
});
test('rating filter', () => {
  const r = catalog.search({ query: 'سماعة', max_price: 300, min_rating: 4.5 });
  assert.ok(r.items.length && r.items.every((p) => p.rating >= 4.5 && p.price <= 300));
});
test('never invents products: unknown item returns nothing', () => {
  assert.equal(catalog.search({ query: 'سيارة' }).items.length, 0);
});
test('demo keeps previous criteria across turns', () => {
  let state = null;
  let r = demoReply({ message: 'سماعة بسعر اقل من 300 ريال وتقييمها فوق 4.5', state, lang: 'ar', catalog });
  state = r.state;
  r = demoReply({ message: 'من متجر نبراس', state, lang: 'ar', catalog });
  assert.equal(r.state.filters.max_price, 300);
  assert.equal(r.state.filters.min_rating, 4.5);
  assert.equal(r.state.filters.store, 'nibras');
});
