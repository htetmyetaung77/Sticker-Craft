import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const server = readFileSync(new URL('../server.ts', import.meta.url), 'utf8');
const store = readFileSync(new URL('../adminStore.ts', import.meta.url), 'utf8');
const miniads = readFileSync(new URL('../src/ads/miniads.ts', import.meta.url), 'utf8');

test('QA-35a: webhook secret timing-safe + loud warning while env missing', () => {
  assert.match(server, /TELEGRAM_WEBHOOK_SECRET not set/);
  assert.match(server, /x-telegram-bot-api-secret-token/);
  assert.match(server, /crypto\.timingSafeEqual\(a, b\)/);
});

test('QA-35b: ad-reward trusts only HMAC-verified initData with expiry', () => {
  assert.match(server, /verifiedUserIdFromInitData\(req\.body\?\.initData\)/);
  assert.match(server, /createHmac\('sha256', 'WebAppData'\)/);
  assert.match(server, /nowSec - authDate > 24 \* 60 \* 60/);
  assert.match(server, /timingSafeEqual\(given, calc\)/);
  // No unverified user-id extraction remains.
  assert.doesNotMatch(server, /(?<!verified)userIdFromInitData/);
  // MiniAds identity preserved.
  assert.match(miniads, /mb-7734b6161f/);
  assert.match(miniads, /8926027360/);
  assert.match(server, /AD_BONUS_CAP = 10/);
  assert.match(server, /AD_REWARD_GENERATIONS = 2/);
});

test('QA-35b: mads-reward stays fail-closed on bad signature', () => {
  assert.match(server, /app\.get\('\/mads-reward'/);
  assert.match(server, /if \(!secret\) return res\.status\(503\)/);
  assert.match(server, /Invalid reward signature/);
  assert.match(server, /res\.status\(403\)/);
});

test('QA-35c: gif-sequence rate limited, body limits sane, 413 JSON', () => {
  assert.match(server, /GIF_DAILY_LIMIT = 20/);
  assert.match(server, /gifRateLimit/);
  assert.match(server, /Daily GIF limit reached/);
  assert.doesNotMatch(server, /limit: '25mb'/);
  assert.match(server, /express\.json\(\{ limit: '64kb' \}\)/);
  assert.match(server, /express\.json\(\{ limit: '8mb' \}\)/);
  assert.match(server, /entity\.too\.large/);
  assert.match(server, /res\.status\(413\)/);
});

test('QA-35d: session secret env preferred, loud warning while missing', () => {
  assert.match(server, /SESSION_SECRET not set/);
  assert.match(server, /const sessionSecret = process\.env\.SESSION_SECRET/);
});

test('QA-35e: health minimal, no config booleans', () => {
  assert.match(server, /db: \{ connected: dbConnected, degraded: !dbConnected \}/);
  assert.match(server, /status: dbConnected \? 'ok' : 'degraded'/);
  assert.doesNotMatch(server, /hasApiKey:/);
  assert.doesNotMatch(server, /hasBotToken:/);
  assert.doesNotMatch(server, /adminConfigured:/);
});

test('QA-35f: DB in-memory fallback is loud, never silent', () => {
  assert.match(store, /DEGRADED: DATABASE_URL not set/);
  assert.match(store, /DEGRADED: Admin store Postgres init failed/);
  assert.match(store, /DEGRADED: VIP request stored in IN-MEMORY fallback/);
});

test('QA-35: VIP stays manual-verify 10,000 MMK, never auto-unlock', () => {
  assert.match(server, /amount: 10000/);
  assert.match(server, /pending_verification/);
  assert.match(server, /\/api\/purchase-vip/);
  assert.match(server, /res\.status\(410\)/);
});
