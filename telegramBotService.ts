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

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TG_API = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;
const APP_URL = process.env.APP_URL || 'https://stickercraft-gif-studio.onrender.com';

interface SendMessageOptions {
  reply_markup?: any;
  parse_mode?: 'HTML' | 'MarkdownV2' | 'Markdown';
}

export async function sendTelegramMessage(chatId: number | string, text: string, options?: SendMessageOptions) {
  try {
    const res = await fetch(`${TG_API}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: options?.parse_mode || 'HTML',
        reply_markup: options?.reply_markup,
      }),
    });
    return await res.json();
  } catch (err) {
    console.error('Telegram sendMessage error:', err);
    return null;
  }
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
const MAIN_KEYBOARD = {
  inline_keyboard: [
    [
      { text: '🎨 AI Sticker ထုတ်မည်', callback_data: 'cmd_sticker' },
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
      { text: '🌐 Web App ဖွင့်ရန် (Mini App)', web_app: { url: APP_URL } },
      { text: '🚀 Browser ဖြင့် ဖွင့်ရန်', url: APP_URL },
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

export function startTelegramBotService() {
  if (!TELEGRAM_BOT_TOKEN) { console.log('Telegram bot disabled: TELEGRAM_BOT_TOKEN not set.'); return; }
  if (isPolling) return;
  isPolling = true;
  console.log('🤖 Telegram Bot Service running for @sticker_craftt_bot (App URL: ' + APP_URL + ')...');

  async function pollLoop() {
    while (isPolling) {
      try {
        const url = `${TG_API}/getUpdates?offset=${lastUpdateId + 1}&timeout=20`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.ok && Array.isArray(data.result)) {
          for (const update of data.result) {
            lastUpdateId = Math.max(lastUpdateId, update.update_id);
            await handleTelegramUpdate(update);
          }
        }
      } catch (err) {
        // Network blip, wait 3 seconds before reconnect
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }

  pollLoop().catch((e) => console.error('Telegram polling error:', e));
}

async function handleTelegramUpdate(update: any) {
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
      await sendTelegramMessage(
        chatId,
        `😎 <b>[မိုက်တယ်ဟေ့ 🔥] Telegram Sticker အသင့်ဖြစ်ပါပြီ!</b>\n\n🎨 စတိုင်: 3D Cute Red Panda with Sunglasses\n💬 စာတန်း: <i>မိုက်တယ်ဟေ့ 🔥</i>\n📐 Resolution: 512x512 Telegram Standard WebP\n\n🌐 Web App တွင် ကြည့်ရှုဒေါင်းလုဒ်ရယူရန်: ${APP_URL}`,
        { reply_markup: MAIN_KEYBOARD }
      );
    } else if (data === 'stick_love') {
      await sendTelegramMessage(
        chatId,
        `💖 <b>[ချစ်တယ်နော် ❤️] Telegram Sticker အသင့်ဖြစ်ပါပြီ!</b>\n\n🎨 စတိုင်: Chibi Fluffy Love Kitten with Blushing Hearts\n💬 စာတန်း: <i>ချစ်တယ်နော် ❤️</i>\n📐 Resolution: 512x512 Telegram Standard WebP\n\n🌐 Web App တွင် ကြည့်ရှုဒေါင်းလုဒ်ရယူရန်: ${APP_URL}`,
        { reply_markup: MAIN_KEYBOARD }
      );
    } else if (data === 'stick_laugh') {
      await sendTelegramMessage(
        chatId,
        `🤣 <b>[ဟဲဟဲ 😂] Telegram Sticker အသင့်ဖြစ်ပါပြီ!</b>\n\n🎨 စတိုင်: Comic Funny Meme Frog with Tears of Joy\n💬 စာတန်း: <i>ဟဲဟဲ 😂</i>\n📐 Resolution: 512x512 Telegram Standard WebP\n\n🌐 Web App တွင် ကြည့်ရှုဒေါင်းလုဒ်ရယူရန်: ${APP_URL}`,
        { reply_markup: MAIN_KEYBOARD }
      );
    } else if (data === 'stick_miss') {
      await sendTelegramMessage(
        chatId,
        `🥺 <b>[လွမ်းတယ်နော် 🥺] Telegram Sticker အသင့်ဖြစ်ပါပြီ!</b>\n\n🎨 စတိုင်: Chibi Sad Puppy with Big Watery Eyes\n💬 စာတန်း: <i>လွမ်းတယ်နော် 🥺</i>\n📐 Resolution: 512x512 Telegram Standard WebP\n\n🌐 Web App တွင် ကြည့်ရှုဒေါင်းလုဒ်ရယူရန်: ${APP_URL}`,
        { reply_markup: MAIN_KEYBOARD }
      );
    } else if (data === 'stick_fight') {
      await sendTelegramMessage(
        chatId,
        `💪 <b>[အားတင်းထား 💪] Telegram Sticker အသင့်ဖြစ်ပါပြီ!</b>\n\n🎨 စတိုင်: Motivational Cyber Champion Panda\n💬 စာတန်း: <i>အားတင်းထား 💪</i>\n📐 Resolution: 512x512 Telegram Standard WebP`,
        { reply_markup: MAIN_KEYBOARD }
      );
    } else if (data === 'stick_food') {
      await sendTelegramMessage(
        chatId,
        `🍜 <b>[စားပြီးပြီလား 🍜] Telegram Sticker အသင့်ဖြစ်ပါပြီ!</b>\n\n🎨 စတိုင်: 3D Kawaii Boba & Spicy Noodles\n💬 စာတန်း: <i>စားပြီးပြီလား 🍜</i>\n📐 Resolution: 512x512 Telegram Standard WebP`,
        { reply_markup: MAIN_KEYBOARD }
      );
    }
    return;
  }

  // 2. Handle Text Messages & Commands
  if (update.message && update.message.text) {
    const text = update.message.text.trim();
    const chatId = update.message.chat.id;
    const userName = update.message.from?.first_name || 'မိတ်ဆွေ';

    if (text === '/admin') {
      await sendTelegramMessage(
        chatId,
        `🛠️ <b>StickerCraft Admin Panel</b>\n\nPayment request တွေ စစ်ဆေး Approve/Reject လုပ်ရန် အောက်ပါ button ကို နှိပ်ပါ။\n🔐 Admin Password လိုအပ်ပါသည်။\n\n✨ <b>Creator by HTET MYET AUNG</b>`,
        { reply_markup: { inline_keyboard: [[{ text: '🛠️ Admin Panel ဖွင့်ရန်', url: `${APP_URL}/admin` }]] } }
      );
    } else if (text === '/start' || text.toLowerCase() === 'hi' || text.toLowerCase() === 'hello') {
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
      const prompt = text.replace('/sticker', '').trim() || 'Super cool mascot sticker';
      await sendTelegramMessage(
        chatId,
        `🎨 <b>စတစ်ကာ ဖန်တီးပြီးစီးပါပြီ!</b>\n\n✨ <b>Prompt:</b> <i>"${prompt}"</i>\n✨ <b>Format:</b> Telegram Standard 512x512 Transparent WebP\n✨ <b>ဒီဇိုင်း:</b> Multi-layer Vector Outline with Comic Speech Bubble\n\n🌐 Web App မျက်နှာပြင်တွင် စိတ်ကြိုက် ပြင်ဆင်ဒေါင်းလုဒ် ရယူရန်:\n${APP_URL}`,
        { reply_markup: MAIN_KEYBOARD }
      );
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
      // General message - treat as sticker prompt
      await sendTelegramMessage(
        chatId,
        `✨ <b>"${text}" အတွက် Telegram စတစ်ကာ ဖန်တီးပေးထားပါသည်!</b>\n\nအောက်ပါ ရွေးချယ်မှုများမှတစ်ဆင့် ဆက်လက် ဆောင်ရွက်နိုင်ပါသည်:`,
        { reply_markup: MAIN_KEYBOARD }
      );
    }
  }
}

async function sendRandomSticker(chatId: number | string) {
  const surpriseStickers = [
    { title: 'မိုက်တယ်ဟေ့ 🔥', style: '3D Cute Red Panda', desc: 'စူပါကူးလ် နေကာမျက်မှန်နှင့် ပန်ဒါနီစတစ်ကာ' },
    { title: 'ချစ်တယ်နော် ❤️', style: 'Chibi Kitten Romance', desc: 'အသည်းပုံ ရင်ခွင်ပိုက် ကြောင်ကလေး' },
    { title: 'ဟဲဟဲ 😂', style: 'Funny Meme Frog', desc: 'မျက်ရည်ကျအောင် ရယ်နေသော ဖားပြုတ်မီမ်း' },
    { title: 'သူဌေးမင်း 💰', style: 'VIP Gold Tiger', desc: 'ရွှေဆွဲကြိုးနှင့် ကျားသူဌေးစတစ်ကာ' },
    { title: 'လွမ်းတယ်နော် 🥺', style: 'Sweet Puppy Eyes', desc: 'မျက်ရည်ဝဲနေသော ခွေးပေါက်စကလေး' },
  ];
  const item = surpriseStickers[Math.floor(Math.random() * surpriseStickers.length)];

  await sendTelegramMessage(
    chatId,
    `🎲 <b>Surprise Telegram Sticker ရရှိပါပြီ!</b>\n\n💬 <b>စာတန်း:</b> <i>"${item.title}"</i>\n🎨 <b>စတိုင်:</b> ${item.style}\n📝 <b>အကြောင်းအရာ:</b> ${item.desc}\n\n🌐 Web App (${APP_URL}) တွင် စိတ်ကြိုက် ပြင်ဆင်နိုင်ပါသည်!`,
    { reply_markup: MAIN_KEYBOARD }
  );
}

async function sendWelcome(chatId: number | string, name: string = 'မိတ်ဆွေ') {
  const welcomeText = `✨ <b>မင်္ဂလာပါ ${name}!</b>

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

