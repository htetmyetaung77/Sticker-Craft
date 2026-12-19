import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
const bot = readFileSync(new URL('../telegramBotService.ts', import.meta.url), 'utf8');
test('honest bot description, no fake stats', () => {
  assert.ok(bot.includes('setMyDescription'));
  assert.ok(bot.includes('setMyShortDescription'));
  for (const bad of ['2,450,000', '380K', '4.9/5', 'Monthly Active', '+250 Views', "Myanmar's #1"]) {
    assert.ok(!bot.includes(bad), bad);
  }
});
test('polling clears stale webhook and logs errors', () => {
  assert.ok(bot.includes('deleteWebhook'));
  assert.ok(bot.includes('lastPollError'));
  assert.ok(bot.includes("text.startsWith('/start')"));
});
test('fake booster component removed', () => {
  assert.ok(!existsSync(new URL('../src/components/TelegramBooster.tsx', import.meta.url)));
});
