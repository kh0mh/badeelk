import crypto from 'node:crypto';
import { config } from './config.js';

/** Sliding-window limiter, in memory (fine for a single-instance MVP). */
export function createWindowLimiter({ windowMs, max, maxKeys = 20000 }) {
  const hits = new Map();
  return {
    check(key, now = Date.now()) {
      let arr = hits.get(key);
      if (arr) arr = arr.filter((t) => now - t < windowMs);
      else arr = [];
      if (arr.length >= max) {
        hits.set(key, arr);
        return { ok: false, retryAfter: Math.max(1, Math.ceil((arr[0] + windowMs - now) / 1000)) };
      }
      if (!hits.has(key) && hits.size >= maxKeys) hits.delete(hits.keys().next().value);
      arr.push(now);
      hits.set(key, arr);
      return { ok: true, remaining: max - arr.length };
    },
    prune(now = Date.now()) {
      for (const [k, arr] of hits) {
        const f = arr.filter((t) => now - t < windowMs);
        if (f.length) hits.set(k, f);
        else hits.delete(k);
      }
    },
  };
}

/** Counts per key per UTC day (resets automatically at midnight UTC). */
export function createDailyCounter(cap, maxKeys = 20000) {
  let day = new Date().toISOString().slice(0, 10);
  let counts = new Map();
  const roll = () => {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) { day = today; counts = new Map(); }
  };
  return {
    peek(key) { roll(); return (counts.get(key) || 0) < cap; },
    hit(key) {
      roll();
      if (!counts.has(key) && counts.size >= maxKeys) counts.delete(counts.keys().next().value);
      counts.set(key, (counts.get(key) || 0) + 1);
    },
    used(key) { roll(); return counts.get(key) || 0; },
  };
}

export function clientIp(req) {
  const hops = config.trustedProxyHops;
  if (hops > 0) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (xff.length) return xff[Math.max(0, xff.length - hops)];
  }
  return req.socket.remoteAddress || 'unknown';
}

export function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
