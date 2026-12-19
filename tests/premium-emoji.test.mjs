import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const bot = readFileSync(new URL('../telegramBotService.ts', import.meta.url), 'utf8');

test('main and sticker keyboards carry premium emoji icons, actions unchanged', () => {
  const icons = [...bot.matchAll(/icon_custom_emoji_id: '(\d+)'/g)].map((m) => m[1]);
  assert.ok(icons.length >= 18, `expected >=18 icons, got ${icons.length}`);
  for (const cb of ['cmd_sticker', 'cmd_random', 'cmd_ref', 'cmd_vip', 'cmd_mm_stickers',
    'stick_cool', 'stick_love', 'stick_laugh', 'stick_miss', 'stick_fight', 'stick_food', 'cmd_start']) {
    assert.match(bot, new RegExp(`callback_data: '${cb}'`));
  }
  assert.match(bot, /web_app: \{ url: APP_URL \}/);
  assert.match(bot, /https:\/\/t\.me\/MMChannelHubBot/);
  assert.match(bot, /https:\/\/t\.me\/h_premiumstorebot/);
});

test('welcome uses tg-emoji under HTML parse mode; VIP stays manual-verify', () => {
  assert.match(bot, /<tg-emoji emoji-id="5346144452748553633">/);
  assert.match(bot, /parse_mode: options\?\.parse_mode \|\| 'HTML'/);
  assert.match(bot, /Admin စစ်ပြီးမှ VIP ပွင့်ပါမည်/);
});
