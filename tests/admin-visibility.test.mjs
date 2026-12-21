import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const bot = fs.readFileSync(new URL('../telegramBotService.ts', import.meta.url), 'utf8');
const server = fs.readFileSync(new URL('../server.ts', import.meta.url), 'utf8');

test('public footer has no Admin Panel link', () => {
  assert.doesNotMatch(app, /🛠️ Admin Panel/);
  assert.doesNotMatch(app, /href="\/admin"/);
});

test('bot /admin is owner-only, non-owners get no reveal', () => {
  assert.match(bot, /text === '\/admin' && ADMIN_TELEGRAM_IDS\.has\(String\(update\.message\.from\?\.id\)\)/);
  assert.match(bot, /Owner-only command: non-owners get the normal welcome, no reveal/);
  assert.doesNotMatch(bot, /command: 'admin'/);
});

test('admin APIs stay behind requireAdmin', () => {
  for (const route of ['/api/admin/me', '/api/admin/stats', '/api/admin/requests', '/api/admin/vip-users']) {
    assert.match(server, new RegExp(route.replaceAll('/', '\\/') + "', requireAdmin"));
  }
});
