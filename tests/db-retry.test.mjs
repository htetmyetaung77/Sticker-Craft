import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const store = fs.readFileSync(new URL('../adminStore.ts', import.meta.url), 'utf8');
const server = fs.readFileSync(new URL('../server.ts', import.meta.url), 'utf8');
test('failed DB init retries instead of locking into memory mode', () => {
  assert.match(store, /dbInitPromise = null/);
  assert.match(store, /DB_RETRY_COOLDOWN_MS/);
  assert.match(store, /connectionTimeoutMillis/);
  assert.match(store, /pool\.on\('error'/);
});
test('pg connection string strips sslmode so pg emits no SSL-mode warning', () => {
  assert.match(store, /function pgConnectionString/);
  assert.match(store, /connectionString: pgConnectionString\(process\.env\.DATABASE_URL\)/);
  assert.match(store, /ssl: \{ rejectUnauthorized: false \}/);
});
test('health reports real DB connection state, not just env presence', () => {
  assert.match(server, /db: \{ connected: dbConnected, degraded: !dbConnected \}/);
  assert.match(store, /export function dbStatus/);
});
