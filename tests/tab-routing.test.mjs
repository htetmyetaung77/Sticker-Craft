import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const bot = fs.readFileSync(new URL('../telegramBotService.ts', import.meta.url), 'utf8');
test('frontend honors ?tab= on load', () => {
  assert.match(app, /URLSearchParams\(window\.location\.search\)/);
  assert.match(app, /'gif', 'video'/);
  assert.match(app, /return 'stickers'/);
});
test('bot buttons deep-link correct tabs, no render URL', () => {
  assert.match(bot, /tabUrl\('sticker'\)/);
  assert.match(bot, /tabUrl\('gif'\)/);
  assert.match(bot, /onrender\.com/); // guard present
  assert.doesNotMatch(bot, /https:\/\/[a-z0-9-]+\.onrender\.com/);
});
