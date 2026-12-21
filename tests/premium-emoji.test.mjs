import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const bot = readFileSync(new URL('../telegramBotService.ts', import.meta.url), 'utf8');

test('keyboards use plain unicode emoji text, no premium icons, actions unchanged', () => {
  assert.doesNotMatch(bot, /icon_custom_emoji_id/);
  assert.doesNotMatch(bot, /<tg-emoji/);
  for (const label of [
    '🎨 AI Sticker ထုတ်မည်', '🎲 Surprise Sticker', '👥 သူငယ်ချင်းကို မျှဝေမည်',
    '👑 VIP ဝယ်ယူရန်', '🎨 မြန်မာစတစ်ကာ', '👑 VIP ဝယ်ယူရန် (Wave/AYA)',
    '✨ မြန်မာစကားပြော စတစ်ကာ', '🌐 Web App ဖွင့်ရန် (Mini App)',
    '🚀 Browser ဖြင့် ဖွင့်ရန်', '📡 MM Channel Hub', '🤖 MYANMAR AI HUB',
    '🛍️ H-Premium Store', '🔥 မိုက်တယ်ဟေ့', '❤️ ချစ်တယ်နော်',
    '😂 ဟဲဟဲ ဟာသ', '🥺 လွမ်းတယ်နော်', '💪 အားတင်းထား',
    '🍜 စားပြီးပြီလား', '🔙 ပင်မ မီနူးသို့', '🛠️ Admin Panel ဖွင့်ရန်',
  ]) {
    assert.ok(bot.includes(`text: '${label}'`), `missing button: ${label}`);
  }
  // Colored button style is kept.
  assert.match(bot, /callback_data: 'cmd_sticker', style: 'primary'/);
  for (const cb of ['cmd_sticker', 'cmd_random', 'cmd_ref', 'cmd_vip', 'cmd_mm_stickers',
    'stick_cool', 'stick_love', 'stick_laugh', 'stick_miss', 'stick_fight', 'stick_food', 'cmd_start']) {
    assert.match(bot, new RegExp(`callback_data: '${cb}'`));
  }
    assert.match(bot, /web_app: \{ url: tabUrl\('sticker'\) \}/);
  assert.match(bot, /https:\/\/t\.me\/MMChannelHubBot/);
  assert.match(bot, /https:\/\/t\.me\/h_premiumstorebot/);
});

test('welcome uses plain emoji under HTML parse mode; VIP stays manual-verify', () => {
  assert.match(bot, /`✨ <b>မင်္ဂလာပါ \$\{safeName\}!<\/b>/);
  assert.match(bot, /parse_mode: options\?\.parse_mode \|\| 'HTML'/);
  assert.match(bot, /Admin စစ်ပြီးမှ VIP ပွင့်ပါမည်/);
});
