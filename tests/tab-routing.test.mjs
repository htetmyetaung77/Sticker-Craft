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
test('webhook setup uses guarded APP_URL, never raw env (menu setup cannot be skipped)', () => {
  assert.match(bot, /const appUrl = APP_URL;/);
  assert.doesNotMatch(bot, /APP_URL not set; webhook not registered/);
});
test('menu button is set and read back for health evidence', () => {
  assert.match(bot, /setChatMenuButton/);
  assert.match(bot, /getChatMenuButton/);
  assert.match(bot, /menuButtonUrl/);
});
test('second bot menu button only via its own env token, no webhook hijack', () => {
  assert.match(bot, /GIF_FACTORY_BOT_TOKEN/);
  assert.match(bot, /setupGifFactoryMenuButton/);
  const fn = bot.slice(bot.indexOf('async function setupGifFactoryMenuButton'));
  assert.doesNotMatch(fn.slice(0, fn.indexOf('\n}\n')), /setWebhook|setMyDescription|setMyCommands/);
});
