import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Minimal .env loader (no dependencies). Real environment variables always win.
function loadDotEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!(m[1] in process.env)) process.env[m[1]] = v;
  }
}
loadDotEnv(path.join(ROOT, '.env'));

const int = (k, d) => {
  const v = parseInt(process.env[k], 10);
  return Number.isFinite(v) && v >= 0 ? v : d;
};
const bool = (k) => ['1', 'true', 'yes', 'on'].includes(String(process.env[k] || '').toLowerCase());

export const config = {
  port: int('PORT', 3000),
  host: process.env.HOST || '0.0.0.0',

  openaiKey: (process.env.OPENAI_API_KEY || '').trim(),
  openaiModel: (process.env.OPENAI_MODEL || 'gpt-5.4-mini').trim(),
  openaiBase: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, ''),
  openaiTimeoutMs: int('OPENAI_TIMEOUT_MS', 30000),
  maxOutputTokens: int('OPENAI_MAX_OUTPUT_TOKENS', 900),
  forceDemo: bool('FORCE_DEMO'),

  accessCode: (process.env.ACCESS_CODE || '').trim(),

  // Abuse protection
  ratePerMinute: int('RATE_LIMIT_PER_MINUTE', 8),
  ratePerHour: int('RATE_LIMIT_PER_HOUR', 60),
  aiDailyCapPerIp: int('AI_DAILY_CAP_PER_IP', 40),
  aiDailyCapTotal: int('AI_DAILY_CAP_TOTAL', 400),
  trustedProxyHops: int('TRUSTED_PROXY_HOPS', 0),

  // Input limits
  maxMessageChars: 500,
  maxHistoryMessages: 10,
  maxToolRounds: 4,

  dbPath: process.env.DB_PATH || path.join(ROOT, 'data', 'shop.db'),
};

export function aiEnabled() {
  return Boolean(config.openaiKey) && !config.forceDemo;
}
