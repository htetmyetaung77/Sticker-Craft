/**
 * Telegram Bot Real-time Service for @sticker_craftt_bot
 * Token: provided via TELEGRAM_BOT_TOKEN environment variable only.
 *
 * Implements:
 * - /start: Interactive main menu with inline buttons
 * - /sticker <prompt>: Instant Telegram sticker generator
 * - /random: Surprise trending Telegram sticker generator
 * - /daily: Surprise sticker
 * - /vip & /pay: Wave Pay & AYA Pay (09779944100) payment details
 * - Transaction verification and credit unlocks
 * - WebApp link configured to https://stickercraft.com
 */

import { generateStickerImage } from './stickerImage';

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TG_API = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;
const RAW_APP_URL = (process.env.APP_URL || '').replace(/\/$/, '');
// Render was suspended/migrated 2026-12-20: never let a stale APP_URL env
// send bot buttons back to the old Render app.
const APP_URL = RAW_APP_URL && !RAW_APP_URL.includes('onrender.com')
  ? RAW_APP_URL
  : 'https://sticker-craft-amber.vercel.app';
export const tabUrl = (tab: string) => `${APP_URL}/?tab=${tab}`;

// Second bot @sticker_gif_factory_bot (MiniAds block mb-7734b6161f): its
// chat menu button still opens the old Render app. A menu button can only
// be set with that bot's own token (BotFather or Bot API), so this is
// opt-in via env: when GIF_FACTORY_BOT_TOKEN (or TELEGRAM_BOT_TOKEN_2) is
// set, startup points its menu button at the Vercel app. Menu button only
// — never its webhook/description/commands, which belong to that bot.
const GIF_FACTORY_BOT_TOKEN =
  process.env.GIF_FACTORY_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN_2 || '';

// Whole-app maintenance override (e.g. host migration): forced ON only by
// MAINTENANCE_MODE=on/true/1/yes. Unset/off = normal behavior. Admins
// (ADMIN_TELEGRAM_IDS / ADMIN_TELEGRAM_ID env, default owner id already
// used for VIP notifications) bypass so the owner can test.
export const MAINTENANCE_MODE = ['on', 'true', '1', 'yes'].includes(
  String(process.env.MAINTENANCE_MODE || '').trim().toLowerCase());
export const MAINTENANCE_MESSAGE = '🛠 Sticker Craft ကို ပြင်ဆင်နေပါသည် (Maintenance)။ ခဏစောင့်ပြီး ပြန်လာခဲ့ပါ။ ငွေဖြတ်ခြင်း မရှိပါ။ (Sticker Craft is under maintenance. Please come back shortly. Nothing was charged.)';
const ADMIN_TELEGRAM_IDS = new Set(
  (process.env.ADMIN_TELEGRAM_IDS || process.env.ADMIN_TELEGRAM_ID || '8927464164')
    .split(',').map((s) => s.trim()).filter(Boolean));
export const isMaintenanceAdmin = (id: unknown) => ADMIN_TELEGRAM_IDS.has(String(id));

interface SendMessageOptions {
  reply_markup?: any;
  parse_mode?: 'HTML' | 'MarkdownV2' | 'Markdown';
}

export const BOT_DESCRIPTION =
  '🎨 Sticker Craft — AI sticker & GIF studio. 29 styles: Meme, Anime, Gaming, Retro & more. မြန်မာ caption နဲ့ sticker ဖန်တီးနိုင်ပါတယ်။ Creator by HTET MYET AUNG.';
export const BOT_SHORT_DESCRIPTION =
  '🎨 AI sticker & GIF studio — 29 styles, မြန်မာ caption နဲ့ ဖန်တီးနိုင်ပါတယ်။';

async function tgCall(method: string, body: any, retries = 3): Promise<any> {
  let lastErr: any = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${TG_API}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      });
      const data: any = await res.json().catch(() => ({}));
      if (data.ok) return data;
      lastErr = new Error(`${method} failed: ${data.error_code || res.status} ${data.description || ''}`.trim());
      console.error('Telegram API error:', lastErr.message);
      // 4xx (except 429) will not succeed on retry
      if (data.error_code && data.error_code !== 429 && data.error_code < 500) return data;
    } catch (err: any) {
      lastErr = err;
      console.error(`Telegram ${method} network error (attempt ${attempt}/${retries}):`, String(err?.message || err).slice(0, 200));
    }
    if (attempt < retries) await new Promise((r) => setTimeout(r, attempt * 1500));
  }
  return { ok: false, description: String(lastErr?.message || lastErr || 'unknown') };
}

export async function sendTelegramMessage(chatId: number | string, text: string, options?: SendMessageOptions) {
  return tgCall('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: options?.parse_mode || 'HTML',
    reply_markup: options?.reply_markup,
  });
}

export async function editTelegramMessage(chatId: number | string, messageId: number, text: string, options?: SendMessageOptions) {
  try {
    const res = await fetch(`${TG_API}/editMessageText`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        text,
        parse_mode: options?.parse_mode || 'HTML',
        reply_markup: options?.reply_markup,
      }),
    });
    return await res.json();
  } catch (err) {
    console.error('Telegram editMessageText error:', err);
    return null;
  }
}

export async function answerCallbackQuery(callbackQueryId: string, text?: string) {
  try {
    await fetch(`${TG_API}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        text: text || 'OK',
      }),
    });
  } catch (err) {
    console.error('Telegram answerCallbackQuery error:', err);
  }
}

// Telegram Menu Keyboards
// Plain unicode emoji prefixes on button text (premium custom-emoji icons
// do not render for this bot, so do not use them).
const MAIN_KEYBOARD = {
  inline_keyboard: [
    [
      { text: '🎨 AI Sticker ထုတ်မည်', callback_data: 'cmd_sticker', style: 'primary' },
      { text: '🎲 Surprise Sticker', callback_data: 'cmd_random' },
    ],
    [
      { text: '👥 သူငယ်ချင်းကို မျှဝေမည်', callback_data: 'cmd_ref' },
      { text: '👑 VIP ဝယ်ယူရန်', callback_data: 'cmd_vip' },
    ],
    [
      { text: '🎲 Surprise Sticker', callback_data: 'cmd_random' },
      { text: '🎨 မြန်မာစတစ်ကာ', callback_data: 'cmd_mm_stickers' },
    ],
    [
      { text: '👑 VIP ဝယ်ယူရန် (Wave/AYA)', callback_data: 'cmd_vip' },
      { text: '✨ မြန်မာစကားပြော စတစ်ကာ', callback_data: 'cmd_mm_stickers' },
    ],
    [
      { text: '🎨 Sticker ဖန်တီးရန်', web_app: { url: tabUrl('sticker') } },
      { text: '🎞️ GIF ဖန်တီးရန်', web_app: { url: tabUrl('gif') } },
    ],
    [
      { text: '🌐 Web App ဖွင့်ရန် (Mini App)', web_app: { url: tabUrl('sticker') } },
      { text: '🚀 Browser ဖြင့် ဖွင့်ရန်', url: tabUrl('sticker') },
    ],
    [
      { text: '📡 MM Channel Hub', url: 'https://t.me/MMChannelHubBot' },
      { text: '🤖 MYANMAR AI HUB', url: 'https://t.me/myanmar_ai_hub_bot' },
    ],
    [
      { text: '🛍️ H-Premium Store', url: 'https://t.me/h_premiumstorebot' },
    ],
  ],
};

const STICKER_KEYBOARD = {
  inline_keyboard: [
    [
      { text: '🔥 မိုက်တယ်ဟေ့', callback_data: 'stick_cool' },
      { text: '❤️ ချစ်တယ်နော်', callback_data: 'stick_love' },
    ],
    [
      { text: '😂 ဟဲဟဲ ဟာသ', callback_data: 'stick_laugh' },
      { text: '🥺 လွမ်းတယ်နော်', callback_data: 'stick_miss' },
    ],
    [
      { text: '💪 အားတင်းထား', callback_data: 'stick_fight' },
      { text: '🍜 စားပြီးပြီလား', callback_data: 'stick_food' },
    ],
    [
      { text: '🔙 ပင်မ မီနူးသို့', callback_data: 'cmd_start' },
    ],
  ],
};

let isPolling = false;
let lastUpdateId = 0;

export const botStatus: any = { polling: false, mode: 'polling', webhook: null, setup: null, lastPollError: null, lastUpdateAt: null };

async function setupBotProfile(clearWebhook = true) {
  // Polling and webhook are mutually exclusive: a stale webhook makes
  // getUpdates fail with 409 and /start gets no reply. Clear it first
  // (polling mode only; webhook mode registers its own webhook instead).
  const wh = clearWebhook ? await tgCall('deleteWebhook', { drop_pending_updates: false }) : { ok: true };
  const desc = await tgCall('setMyDescription', { description: BOT_DESCRIPTION });
  const short = await tgCall('setMyShortDescription', { short_description: BOT_SHORT_DESCRIPTION });
  const cmds = await tgCall('setMyCommands', {
    commands: [
      { command: 'start', description: 'စတင်ရန် / Open menu' },
      { command: 'sticker', description: 'AI sticker ထုတ်ရန်' },
      { command: 'random', description: 'Surprise sticker' },
      { command: 'vip', description: 'VIP ဝယ်ယူရန်' },
    ],
  });
  const menu = await tgCall('setChatMenuButton', {
    menu_button: { type: 'web_app', text: 'Sticker Craft', web_app: { url: tabUrl('sticker') } },
  });
  // Read the menu button back so /api/health proves where it points.
  const menuNow = await tgCall('getChatMenuButton', {});
  botStatus.setup = {
    deleteWebhook: !!wh?.ok,
    description: !!desc?.ok,
    shortDescription: !!short?.ok,
    commands: !!cmds?.ok,
    menuButton: !!menu?.ok,
    menuButtonUrl: menuNow?.result?.web_app?.url || null,
  };
  console.log('Telegram bot setup:', JSON.stringify(botStatus.setup));
  await setupGifFactoryMenuButton().catch((e) =>
    console.error('Gif factory menu setup error:', String(e?.message || e).slice(0, 200)));
}

// Point @sticker_gif_factory_bot's menu button at the Vercel app when its
// token is available via env. Without the token this is a no-op and the
// button can only be changed in BotFather by the bot owner.
async function setupGifFactoryMenuButton() {
  if (!GIF_FACTORY_BOT_TOKEN) {
    botStatus.secondBotMenu = { configured: false, reason: 'GIF_FACTORY_BOT_TOKEN not set' };
    return;
  }
  const api = `https://api.telegram.org/bot${GIF_FACTORY_BOT_TOKEN}`;
  const call = async (method: string, body: any) => {
    const res = await fetch(`${api}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    return res.json().catch(() => ({}));
  };
  const me: any = await call('getMe', {});
  const set: any = await call('setChatMenuButton', {
    menu_button: { type: 'web_app', text: 'Sticker Craft', web_app: { url: tabUrl('sticker') } },
  });
  const now: any = await call('getChatMenuButton', {});
  botStatus.secondBotMenu = {
    configured: true,
    username: me?.result?.username || null,
    menuButton: !!set?.ok,
    menuButtonUrl: now?.result?.web_app?.url || null,
    error: set?.ok ? null : (set?.description || 'setChatMenuButton failed'),
  };
  console.log('Second bot menu setup:', JSON.stringify(botStatus.secondBotMenu));
}


let webhookSetupStarted = false;
// Serverless (Vercel) mode: Telegram pushes updates to
// POST /api/telegram/webhook instead of long polling. Registering the
// webhook is idempotent, so firing it once per cold start is safe.
export function setupTelegramWebhook() {
  botStatus.mode = 'webhook';
  botStatus.polling = false;
  if (!TELEGRAM_BOT_TOKEN) { console.log('Telegram bot disabled: TELEGRAM_BOT_TOKEN not set.'); return; }
  if (webhookSetupStarted) return;
  webhookSetupStarted = true;
  // Use the guarded APP_URL, never raw env: a missing/stale (Render)
  // APP_URL previously skipped webhook registration AND bot profile/menu
  // setup entirely, leaving the menu button on the old app.
  const appUrl = APP_URL;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET || '';
  void (async () => {
    const res = await tgCall('setWebhook', {
      url: `${appUrl}/api/telegram/webhook`,
      ...(secret ? { secret_token: secret } : {}),
      drop_pending_updates: false,
    });
    botStatus.webhook = { registered: !!res?.ok, url: `${appUrl}/api/telegram/webhook`, error: res?.ok ? null : (res?.description || 'setWebhook failed') };
    console.log('Telegram webhook setup:', JSON.stringify(botStatus.webhook));
    await setupBotProfile(false).catch((e) => console.error('Bot setup error:', String(e?.message || e).slice(0, 200)));
  })().catch((e) => console.error('Telegram webhook setup error:', String(e?.message || e).slice(0, 200)));
}

export function startTelegramBotService() {
  if (!TELEGRAM_BOT_TOKEN) { console.log('Telegram bot disabled: TELEGRAM_BOT_TOKEN not set.'); return; }
  if (isPolling) return;
  isPolling = true;
  botStatus.polling = true;
  console.log('🤖 Telegram Bot Service running for @sticker_craftt_bot (App URL: ' + APP_URL + ')...');

  async function pollLoop() {
    await setupBotProfile().catch((e) => console.error('Bot setup error:', String(e?.message || e).slice(0, 200)));
    while (isPolling) {
      try {
        const url = `${TG_API}/getUpdates?offset=${lastUpdateId + 1}&timeout=20`;
        const res = await fetch(url, { signal: AbortSignal.timeout(35000) });
        const data: any = await res.json().catch(() => ({}));

        if (data.ok && Array.isArray(data.result)) {
          botStatus.lastPollError = null;
          for (const update of data.result) {
            lastUpdateId = Math.max(lastUpdateId, update.update_id);
            botStatus.lastUpdateAt = Date.now();
            try {
              await handleTelegramUpdate(update);
            } catch (err: any) {
              console.error('handleTelegramUpdate error:', String(err?.message || err).slice(0, 300));
              const chatId = update.message?.chat?.id || update.callback_query?.message?.chat?.id;
              const txt = String(update.message?.text || '');
              if (chatId && txt.startsWith('/start')) {
                const fallback = MAINTENANCE_MODE && !isMaintenanceAdmin(update.message?.from?.id)
                  ? MAINTENANCE_MESSAGE
                  : '✨ <b>Sticker Craft</b> မှ ကြိုဆိုပါသည်။ AI sticker ထုတ်ရန် prompt ရိုက်ပို့ပါ။';
                await sendTelegramMessage(chatId, fallback, { reply_markup: MAIN_KEYBOARD }).catch(() => {});
              }
            }
          }
        } else {
          const msg = `getUpdates failed: ${data.error_code || res.status} ${data.description || ''}`.trim();
          botStatus.lastPollError = msg;
          console.error('Telegram polling error:', msg);
          // 409 = another poller/webhook conflict; back off longer
          await new Promise((r) => setTimeout(r, data.error_code === 409 ? 10000 : 3000));
        }
      } catch (err: any) {
        botStatus.lastPollError = String(err?.message || err).slice(0, 200);
        console.error('Telegram polling network error:', botStatus.lastPollError);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }

  pollLoop().catch((e) => console.error('Telegram polling error:', e));
}


const botGenLimit = new Map<string, { day: string; count: number }>();
async function sendGeneratedSticker(chatId: number | string, prompt: string, caption = '') {
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Yangon' });
  const key = String(chatId);
  const entry = botGenLimit.get(key);
  const used = entry && entry.day === day ? entry.count : 0;
  if (used >= 10) {
    await sendTelegramMessage(chatId, '⚠️ ဒီနေ့အတွက် အခမဲ့ AI sticker ၁၀ ခု ပြည့်သွားပါပြီ။ မနက်ဖြန် ပြန်စမ်းပါ။', { reply_markup: MAIN_KEYBOARD });
    return;
  }
  await sendTelegramMessage(chatId, '🎨 AI sticker ထုတ်နေပါသည်… ခဏစောင့်ပါ။');
  try {
    const img = await generateStickerImage({ prompt, caption, style: 'meme-reaction' });
    botGenLimit.set(key, { day, count: used + 1 });
    const ext = img.mimeType.includes('webp') ? 'webp' : img.mimeType.includes('jpeg') ? 'jpg' : 'png';
    // Try real Telegram sticker first, fall back to photo
    const form = new FormData();
    form.append('chat_id', String(chatId));
    form.append('sticker', new Blob([new Uint8Array(img.buffer)], { type: img.mimeType }), `sticker.${ext}`);
    const res = await fetch(`${TG_API}/sendSticker`, { method: 'POST', body: form });
    const data: any = await res.json().catch(() => ({}));
    if (!data.ok) {
      const form2 = new FormData();
      form2.append('chat_id', String(chatId));
      form2.append('caption', `🎨 ${prompt.slice(0, 200)}`);
      form2.append('photo', new Blob([new Uint8Array(img.buffer)], { type: img.mimeType }), `sticker.${ext}`);
      await fetch(`${TG_API}/sendPhoto`, { method: 'POST', body: form2 });
    }
    await sendTelegramMessage(chatId, `✅ ပြီးပါပြီ! ဒီနေ့ ကျန် ${10 - (used + 1)} ခု။ နောက်တစ်ခု လိုချင်ရင် prompt ရိုက်ပို့ပါ။`, { reply_markup: MAIN_KEYBOARD });
  } catch (err: any) {
    console.warn('Bot sticker generation failed:', String(err?.message || err).slice(0, 300));
    await sendTelegramMessage(chatId, '❌ AI ပုံ ထုတ်လို့ မရသေးပါ။ ခဏစောင့်ပြီး ပြန်စမ်းကြည့်ပါ 🙏', { reply_markup: MAIN_KEYBOARD });
  }
}

export async function handleTelegramUpdate(update: any) {
  botStatus.lastUpdateAt = Date.now();
  // Maintenance: non-admins get the maintenance reply instead of any
  // generation/menu/payment flow. Admin sender proceeds normally.
  if (MAINTENANCE_MODE) {
    const senderId = update.callback_query?.from?.id ?? update.message?.from?.id;
    const chatId = update.callback_query?.message?.chat?.id ?? update.message?.chat?.id;
    if (chatId && !isMaintenanceAdmin(senderId)) {
      if (update.callback_query) await answerCallbackQuery(update.callback_query.id).catch(() => {});
      await sendTelegramMessage(chatId, MAINTENANCE_MESSAGE);
      return;
    }
  }
  // 1. Handle Inline Button Clicks (Callback Queries)
  if (update.callback_query) {
    const cb = update.callback_query;
    const chatId = cb.message?.chat?.id;
    const data = cb.data;

    await answerCallbackQuery(cb.id);

    if (!chatId) return;

    if (data === 'cmd_start') {
      await sendWelcome(chatId);
    } else if (data === 'cmd_sticker') {
      await sendTelegramMessage(
        chatId,
        `🎨 <b>AI Telegram Sticker ဖန်တီးရန် စနစ်</b>\n\nအောက်ပါ လူကြိုက်များ စတစ်ကာများကို ရွေးချယ်ပါ သို့မဟုတ် သင်လိုချင်သော စာတန်းကို တိုက်ရိုက် ရိုက်ပို့ပေးပါ:\n\n<i>နမူနာ- /sticker cute cat with sunglasses</i>`,
        { reply_markup: STICKER_KEYBOARD }
      );
    } else if (data === 'cmd_boost') {
      await sendTelegramMessage(chatId, 'ℹ️ Channel Booster feature ကို ဖယ်ရှားလိုက်ပါပြီ။ AI Sticker နဲ့ GIF ပဲ ထုတ်နိုင်ပါသည်။', { reply_markup: MAIN_KEYBOARD });
    } else if (data === 'cmd_ref') {
      await sendReferralInfo(chatId);
    } else if (data === 'cmd_reviews') {
      await sendReviewsInfo(chatId);
    } else if (data === 'cmd_random') {
      await sendRandomSticker(chatId);
    } else if (data === 'cmd_daily') {
      await sendRandomSticker(chatId);
    } else if (data === 'cmd_vip') {
      await sendVipPaymentInfo(chatId);
    } else if (data === 'cmd_mm_stickers') {
      await sendTelegramMessage(
        chatId,
        `🇲🇲 <b>မြန်မာစကားပြော လူကြိုက်များ စတစ်ကာများ</b>\n\nထုတ်ယူလိုသော စာတန်းကို ရွေးချယ်ပါ:`,
        { reply_markup: STICKER_KEYBOARD }
      );
    } else if (data === 'stick_cool') {
      await sendGeneratedSticker(chatId, 'grumpy cat in black hoodie and sunglasses, cool side-eye pose', 'မိုက်တယ်ဟေ့ 🔥');
    } else if (data === 'stick_love') {
      await sendGeneratedSticker(chatId, 'romantic couple silhouette with glowing red heart, warm aesthetic', 'ချစ်တယ်နော် ❤️');
    } else if (data === 'stick_laugh') {
      await sendGeneratedSticker(chatId, 'funny meme frog laughing with tears of joy', 'ဟဲဟဲ 😂');
    } else if (data === 'stick_miss') {
      await sendGeneratedSticker(chatId, 'sad dog in hoodie looking out rainy window, moody meme', 'လွမ်းတယ်နော် 🥺');
    } else if (data === 'stick_fight') {
      await sendGeneratedSticker(chatId, 'motivational panda champion flexing muscles', 'အားတင်းထား 💪');
    } else if (data === 'stick_food') {
      await sendGeneratedSticker(chatId, 'funny guy sweating eating extra spicy noodles, meme reaction', 'စားပြီးပြီလား 🍜');
    }
    return;
  }

  // 2. Handle Text Messages & Commands
  if (update.message && update.message.text) {
    const text = update.message.text.trim();
    const chatId = update.message.chat.id;
    const userName = update.message.from?.first_name || 'မိတ်ဆွေ';

    if (text === '/admin' && ADMIN_TELEGRAM_IDS.has(String(update.message.from?.id))) {
      await sendTelegramMessage(
        chatId,
        `🛠️ <b>StickerCraft Admin Panel</b>\n\nPayment request တွေ စစ်ဆေး Approve/Reject လုပ်ရန် အောက်ပါ button ကို နှိပ်ပါ။\n🔐 Admin Password လိုအပ်ပါသည်။\n\n✨ <b>Creator by HTET MYET AUNG</b>`,
        { reply_markup: { inline_keyboard: [[{ text: '🛠️ Admin Panel ဖွင့်ရန်', url: `${APP_URL}/admin` }]] } }
      );
    } else if (text === '/admin') {
      // Owner-only command: non-owners get the normal welcome, no reveal.
      await sendWelcome(chatId, userName);
    } else if (text.startsWith('/start') || text.toLowerCase() === 'hi' || text.toLowerCase() === 'hello') {
      await sendWelcome(chatId, userName);
    } else if (text === '/ref' || text === '/referral' || text.includes('referral') || text.includes('ဖိတ်')) {
      await sendReferralInfo(chatId);
    } else if (text === '/reviews' || text === '/review' || text.includes('review') || text.includes('သုံးသပ်ချက်')) {
      await sendReviewsInfo(chatId);
    } else if (text === '/daily') {
      await sendRandomSticker(chatId);
    } else if (text === '/random') {
      await sendRandomSticker(chatId);
    } else if (text.startsWith('/sticker')) {
      const prompt = text.replace('/sticker', '').trim() || 'super cool mascot';
      await sendGeneratedSticker(chatId, prompt);
    } else if (text.startsWith('/boost')) {
      await sendTelegramMessage(chatId, 'ℹ️ Channel Booster feature ကို ဖယ်ရှားလိုက်ပါပြီ။ AI Sticker နဲ့ GIF ပဲ ထုတ်နိုင်ပါသည်။', { reply_markup: MAIN_KEYBOARD });
    } else if (text === '/vip' || text === '/pay' || text.includes('ဝယ်') || text.includes('payment')) {
      await sendVipPaymentInfo(chatId);
    } else if (text.length >= 6 && (/\d{6,}/.test(text) || text.includes('09') || text.toLowerCase().includes('kpay') || text.toLowerCase().includes('wave'))) {
      // User sent transaction ID or phone number
      await sendTelegramMessage(
        chatId,
        `✅ <b>Transaction ID လက်ခံရရှိပါသည်!</b>

Transaction ID: <code>${text}</code>

⏳ Admin စစ်ဆေးပြီးမှ VIP ပွင့်ပါမည်။ Web App ထဲက VIP form မှာ screenshot လည်း တင်ပေးပါ။

🌐 Web App: ${APP_URL}`,
        { reply_markup: MAIN_KEYBOARD }
      );
    } else {
      await sendGeneratedSticker(chatId, text);
    }
  }
}

async function sendRandomSticker(chatId: number | string) {
  const ideas = [
    { prompt: 'grumpy cat in black hoodie and sunglasses, cool side-eye pose', caption: 'မိုက်တယ်ဟေ့ 🔥' },
    { prompt: 'romantic couple with glowing red heart, warm aesthetic', caption: 'ချစ်တယ်နော် ❤️' },
    { prompt: 'funny meme frog laughing with tears of joy', caption: 'ဟဲဟဲ 😂' },
    { prompt: 'golden tiger wearing a gold chain, rich boss', caption: 'သူဌေးမင်း 💰' },
    { prompt: 'sad dog in hoodie looking out rainy window, moody meme', caption: 'လွမ်းတယ်နော် 🥺' },
  ];
  const item = ideas[Math.floor(Math.random() * ideas.length)];
  await sendGeneratedSticker(chatId, item.prompt, item.caption);
}

async function sendWelcome(chatId: number | string, name: string = 'မိတ်ဆွေ') {
  const safeName = name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const welcomeText = `✨ <b>မင်္ဂလာပါ ${safeName}!</b>

<b>StickerCraft Bot (@sticker_craftt_bot)</b> မှ နွေးထွေးစွာ ကြိုဆိုပါသည်။

📌 <b>အဓိက လုပ်ဆောင်ချက်များ:</b>
• 🎨 <b>AI Telegram Sticker</b>: မြန်မာစာတန်းနှင့် စတစ်ကာများ ထုတ်လုပ်ခြင်း
• 🎞️ <b>Animated GIF</b>: GIF စတစ်ကာများ ဖန်တီးခြင်း
• 🎲 <b>Surprise Sticker</b>: ကျပန်း စတစ်ကာများ ရယူခြင်း
• 👑 <b>VIP Premium</b>: ၁ လ 10,000 MMK

အောက်ပါ ခလုတ်များမှတစ်ဆင့် စတင် အသုံးပြုနိုင်ပါသည်:

✨ <b>Creator by HTET MYET AUNG</b>`;
  await sendTelegramMessage(chatId, welcomeText, { reply_markup: MAIN_KEYBOARD });
}

async function sendVipPaymentInfo(chatId: number | string) {
  const vipText = `👑 <b>VIP Premium</b>

💰 <b>၁ လ = 10,000 MMK</b>

💳 KBZPay / WavePay / AYA Pay ဖြင့် ဝယ်ယူနိုင်ပါသည်။ Web App ထဲက VIP payment form မှာ ငွေလွှဲ screenshot တင်ပါ — Admin စစ်ပြီးမှ VIP ပွင့်ပါမည်။

🌐 ${APP_URL}`;
  await sendTelegramMessage(chatId, vipText, { reply_markup: MAIN_KEYBOARD });
}

async function sendReferralInfo(chatId: number | string) {
  const refLink = `${APP_URL}?ref=USER_${chatId}`;
  const refText = `🎁 <b>သူငယ်ချင်းတွေကို မျှဝေပါ</b>

StickerCraft link:
<code>${APP_URL}</code>
Bot: https://t.me/sticker_craftt_bot

AI Sticker နဲ့ GIF တွေ အတူတူ ထုတ်ကြရအောင်!`;
  await sendTelegramMessage(chatId, refText, { reply_markup: MAIN_KEYBOARD });
}

async function sendReviewsInfo(chatId: number | string) {
  const reviewText = `⭐ <b>StickerCraft</b>

AI Sticker နဲ့ GIF တွေ ထုတ်ပြီး Telegram မှာ သုံးနိုင်ပါသည်။

🌐 Web App: ${APP_URL}`;
  await sendTelegramMessage(chatId, reviewText, { reply_markup: MAIN_KEYBOARD });
}

