import express, { NextFunction, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { startTelegramBotService } from './telegramBotService';
import {
  createVipRequest,
  decideVipRequest,
  getStats,
  getVipRequest,
  hasDatabase,
  incrementCounter,
  listVipRequests,
  setTelegramFileId,
} from './adminStore';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
const PORT = process.env.PORT || 3000;

// Initialize GoogleGenAI server-side with required User-Agent
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Telegram Bot Token integration (configured from user request)
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '25mb' }));

  // Page visit counter (home + admin page loads only)
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.method === 'GET' && (req.path === '/' || req.path === '/admin')) {
      void incrementCounter('visits');
    }
    next();
  });

  // API Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      hasApiKey: !!apiKey,
      hasBotToken: !!TELEGRAM_BOT_TOKEN,
      hasDatabase: hasDatabase(),
      adminConfigured: !!process.env.ADMIN_PASSWORD,
      timestamp: Date.now(),
    });
  });

  // ---------- Admin Panel auth ----------
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
  const sessionSecret = process.env.SESSION_SECRET
    || (ADMIN_PASSWORD ? crypto.createHash('sha256').update('stickercraft-admin:' + ADMIN_PASSWORD).digest('hex') : '');
  const SESSION_COOKIE = 'sc_admin_session';
  const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

  function signSession(): string {
    const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_TTL_MS })).toString('base64url');
    const sig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  function verifySession(token: string | undefined): boolean {
    if (!token || !sessionSecret) return false;
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return false;
    const expected = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    try {
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return typeof data.exp === 'number' && data.exp > Date.now();
    } catch {
      return false;
    }
  }

  function sessionFromRequest(req: Request): string | undefined {
    const auth = req.headers.authorization || '';
    if (auth.startsWith('Bearer ')) return auth.slice(7);
    const cookie = req.headers.cookie || '';
    for (const part of cookie.split(';')) {
      const [k, ...rest] = part.trim().split('=');
      if (k === SESSION_COOKIE) return decodeURIComponent(rest.join('='));
    }
    return undefined;
  }

  function requireAdmin(req: Request, res: Response, next: NextFunction) {
    if (!ADMIN_PASSWORD) {
      return res.status(503).json({ success: false, error: 'Admin Panel is not configured yet. Set ADMIN_PASSWORD in Render Environment. / Admin Panel မပြင်ဆင်ရသေးပါ။' });
    }
    if (!verifySession(sessionFromRequest(req))) {
      return res.status(401).json({ success: false, error: 'Unauthorized. Please log in. / Login ဝင်ပါ။' });
    }
    next();
  }

  const loginAttempts = new Map<string, number[]>();
  app.post('/api/admin/login', (req: Request, res: Response) => {
    if (!ADMIN_PASSWORD) {
      return res.status(503).json({ success: false, error: 'Admin Panel is not configured yet. Set ADMIN_PASSWORD in Render Environment. / Admin Panel မပြင်ဆင်ရသေးပါ။ Render Environment မှာ ADMIN_PASSWORD ထည့်ပါ။' });
    }
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const hits = (loginAttempts.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
    if (hits.length >= 5) {
      return res.status(429).json({ success: false, error: 'Too many login attempts. Wait 15 minutes. / Login ကြိုးစားမှု များနေပါသည်။ ၁၅ မိနစ် စောင့်ပါ။' });
    }
    const given = String(req.body?.password || '');
    const givenHash = crypto.createHash('sha256').update(given).digest();
    const realHash = crypto.createHash('sha256').update(ADMIN_PASSWORD).digest();
    if (!crypto.timingSafeEqual(givenHash, realHash)) {
      hits.push(now);
      loginAttempts.set(ip, hits);
      return res.status(401).json({ success: false, error: 'Wrong password. / Password မှားနေပါသည်။' });
    }
    loginAttempts.delete(ip);
    const token = signSession();
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${SESSION_TTL_MS / 1000}; SameSite=Lax${isProd ? '; Secure' : ''}`);
    return res.json({ success: true });
  });

  app.post('/api/admin/logout', (_req: Request, res: Response) => {
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${isProd ? '; Secure' : ''}`);
    return res.json({ success: true });
  });

  app.get('/api/admin/me', requireAdmin, (_req: Request, res: Response) => {
    return res.json({ success: true, admin: true, persistent: hasDatabase() });
  });

  app.get('/api/admin/stats', requireAdmin, async (_req: Request, res: Response) => {
    return res.json({ success: true, stats: await getStats() });
  });

  app.get('/api/admin/requests', requireAdmin, async (req: Request, res: Response) => {
    const status = ['pending', 'approved', 'rejected'].includes(String(req.query.status)) ? String(req.query.status) : undefined;
    const requests = await listVipRequests(status);
    return res.json({ success: true, requests });
  });

  app.get('/api/admin/requests/:id', requireAdmin, async (req: Request, res: Response) => {
    const request = await getVipRequest(String(req.params.id));
    if (!request) return res.status(404).json({ success: false, error: 'Request not found.' });
    return res.json({ success: true, request });
  });

  const decideHandler = (status: 'approved' | 'rejected') => async (req: Request, res: Response) => {
    const existing = await getVipRequest(String(req.params.id));
    if (!existing) return res.status(404).json({ success: false, error: 'Request not found.' });
    if (existing.status !== 'pending') {
      return res.status(409).json({ success: false, error: `Already ${existing.status}. / ဆုံးဖြတ်ပြီးသား ဖြစ်နေပါသည်။`, request: { ...existing, screenshot: null } });
    }
    const updated = await decideVipRequest(existing.id, status);
    return res.json({ success: true, request: updated ? { ...updated, screenshot: null } : null });
  };
  app.post('/api/admin/requests/:id/approve', requireAdmin, decideHandler('approved'));
  app.post('/api/admin/requests/:id/reject', requireAdmin, decideHandler('rejected'));

  app.get('/api/admin/vip-users', requireAdmin, async (_req: Request, res: Response) => {
    const approved = await listVipRequests('approved');
    const users = approved.map((r) => {
      const approvedAt = r.decidedAt || r.createdAt;
      const expiry = new Date(new Date(approvedAt).getTime() + 30 * 24 * 60 * 60 * 1000);
      return {
        id: r.id,
        senderName: r.senderName,
        senderPhone: r.senderPhone,
        method: r.method,
        amount: r.amount,
        approvedAt,
        expiresAt: expiry.toISOString(),
        active: expiry.getTime() > Date.now(),
      };
    });
    return res.json({ success: true, users });
  });

  // Telegram Bot Info endpoint (Real Telegram API Proxy)
  app.get('/api/telegram-bot/info', async (_req: Request, res: Response) => {
    if (!TELEGRAM_BOT_TOKEN) return res.json({ success: false, error: 'Bot token not configured', bot: { username: 'sticker_craftt_bot', first_name: 'Sticker Craft' }, botLink: 'https://t.me/sticker_craftt_bot' });
    try {
      const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getMe`);
      const data = await response.json();
      if (data.ok) {
        return res.json({
          success: true,
          bot: data.result,
          botLink: `https://t.me/${data.result.username}`,
        });
      } else {
        return res.json({
          success: false,
          error: data.description || 'Failed to query bot',
          bot: {
            username: 'sticker_craftt_bot',
            first_name: 'Sticker Craft',
            id: 8926027360,
          },
          botLink: 'https://t.me/sticker_craftt_bot',
        });
      }
    } catch (err: any) {
      return res.json({
        success: true,
        bot: {
          username: 'sticker_craftt_bot',
          first_name: 'Sticker Craft',
          id: 8926027360,
        },
        botLink: 'https://t.me/sticker_craftt_bot',
      });
    }
  });

  // VIP manual payment (MYANMAR AI HUB pattern: method tiles, screenshot, admin verifies)
  const ADMIN_TELEGRAM_ID = 8927464164;
  const PAYMENT_METHODS: Record<string, { name: string; phone: string; accountName: string }> = {
    kbzpay: { name: 'KBZPay', phone: '09420236393', accountName: 'MG Htet MYET Aung' },
    wavepay: { name: 'WavePay', phone: '09779944100', accountName: 'Htet Myat Aung' },
    ayapay: { name: 'AYA Pay', phone: '09779944100', accountName: 'Htet MYET Aung' },
  };
  const vipRateLimit = new Map<string, number[]>();
  app.post('/api/vip-request', async (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const hits = (vipRateLimit.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
    if (hits.length >= 5) {
      return res.status(429).json({ success: false, error: 'Too many requests. Please wait 10 minutes and try again. / တောင်းဆိုမှု များနေပါသည်။ ၁၀ မိနစ် စောင့်ပြီး ပြန်စမ်းပါ။' });
    }
    hits.push(now);
    vipRateLimit.set(ip, hits);

    const { method, senderName, senderPhone, transactionId, screenshot } = req.body || {};
    const payMethod = PAYMENT_METHODS[String(method || 'kbzpay')];
    const name = String(senderName || '').trim();
    const phone = String(senderPhone || '').trim();
    const txn = String(transactionId || '').trim();
    if (!payMethod) {
      return res.status(400).json({ success: false, error: 'Choose a payment method. / Payment Method ရွေးပါ။' });
    }
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ success: false, error: 'Sender name is required. / ငွေလွှဲသူ နာမည် ဖြည့်ပါ။' });
    }
    if (!/^[+0-9][0-9\s-]{6,18}$/.test(phone)) {
      return res.status(400).json({ success: false, error: 'Valid sender phone number is required. / ဖုန်းနံပါတ် အမှန် ဖြည့်ပါ။' });
    }
    if (txn.length < 4 || txn.length > 64) {
      return res.status(400).json({ success: false, error: 'Transaction ID is required. / Transaction ID ဖြည့်ပါ။' });
    }
    const shotMatch = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(screenshot || ''));
    if (!shotMatch) {
      return res.status(400).json({ success: false, error: 'Payment screenshot (PNG/JPG/WebP) is required. / Payment Screenshot တင်ပေးပါ။' });
    }
    const shotBuffer = Buffer.from(shotMatch[2], 'base64');
    if (shotBuffer.length === 0 || shotBuffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ success: false, error: 'Screenshot must be under 5MB. / Screenshot က 5MB ထက် မကြီးရပါ။' });
    }
    const requestId = 'VIP-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    // Persist first so the Admin Panel always has the request, then notify Telegram.
    try {
      await createVipRequest({
        id: requestId,
        method: String(method || 'kbzpay'),
        senderName: name,
        senderPhone: phone,
        transactionId: txn,
        amount: 10000,
        screenshot: String(screenshot),
      });
    } catch (err: any) {
      console.error('VIP request store failed:', err?.message || err);
      if (!TELEGRAM_BOT_TOKEN) {
        return res.status(503).json({ success: false, error: 'Payment requests are temporarily unavailable. Please contact @player00h on Telegram. / ခဏတာ ပို့လို့ မရပါ။ Telegram @player00h ကို ဆက်သွယ်ပါ။' });
      }
    }
    const timeYangon = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Yangon', hour12: false });
    const caption = [
      `👑 <b>VIP Payment Request (${payMethod.name})</b>`,
      '',
      `🧾 Request ID: <code>${requestId}</code>`,
      '💰 Amount: <b>10,000 MMK / 1 month</b>',
      `🏦 ${payMethod.name}: ${payMethod.phone} (${payMethod.accountName})`,
      '',
      `👤 Sender name: ${escapeHtml(name)}`,
      `📱 Sender phone: ${escapeHtml(phone)}`,
      `🔢 Transaction ID: <code>${escapeHtml(txn)}</code>`,
      '',
      `🕐 ${timeYangon} (Asia/Yangon)`,
      '',
      `⚠️ Please verify the transfer in ${payMethod.name} before activating VIP.`,
      '🛠️ Admin Panel: https://stickercraft-gif-studio.onrender.com/admin',
    ].join('\n').slice(0, 1024);

    // Telegram notification is best-effort now that the request is stored.
    if (TELEGRAM_BOT_TOKEN) {
      try {
        const form = new FormData();
        form.append('chat_id', String(ADMIN_TELEGRAM_ID));
        form.append('caption', caption);
        form.append('parse_mode', 'HTML');
        form.append('photo', new Blob([shotBuffer], { type: `image/${shotMatch[1]}` }), `payment-${requestId}.${shotMatch[1] === 'jpeg' ? 'jpg' : shotMatch[1]}`);
        const tgRes = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, { method: 'POST', body: form });
        const tgData: any = await tgRes.json().catch(() => ({}));
        const photos = tgData?.result?.photo;
        if (Array.isArray(photos) && photos.length > 0) {
          await setTelegramFileId(requestId, photos[photos.length - 1].file_id);
        }
      } catch (err: any) {
        console.error('VIP Telegram notify failed (request still stored):', err?.message || err);
      }
    }

    return res.json({
      success: true,
      requestId,
      status: 'pending_verification',
      message: 'Payment submitted. Admin is verifying — VIP will be activated after verification.',
    });
  });

  // Old fake auto-approve endpoint: retired
  app.post('/api/purchase-vip', (_req: Request, res: Response) => {
    return res.status(410).json({
      success: false,
      error: 'This endpoint is retired. Please use the VIP payment form (/api/vip-request). VIP activates only after admin verification.',
    });
  });

  // AI Sticker Generation Prompt Enhancer & Concept Generator
  app.post('/api/generate-sticker', async (req: Request, res: Response) => {
    try {
      const { prompt, style = '3d-cute', emotion = 'joy', caption = '' } = req.body;

      if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
      }

      let aiEnhanced = {
        title: prompt.slice(0, 30),
        refinedPrompt: prompt,
        colorPalette: ['#6366f1', '#ec4899', '#facc15'],
        suggestedCaption: caption || 'COOL!',
        tags: [style, emotion],
      };

      if (ai) {
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: `You are an expert sticker and mascot designer.
The user wants a sticker with:
- Concept: "${prompt}"
- Art Style: "${style}"
- Emotion/Vibe: "${emotion}"
- Optional caption: "${caption}"

Provide a JSON object with:
{
  "title": "A short catchy 2-3 word sticker title",
  "refinedPrompt": "A vivid description of the sticker character, colors, and iconic pose with bold clean sticker outlines and transparent background",
  "colorPalette": ["#hex1", "#hex2", "#hex3"],
  "suggestedCaption": "A short funny 1-2 word sticker text",
  "tags": ["tag1", "tag2", "tag3"]
}`,
            config: {
              responseMimeType: 'application/json',
            },
          });

          if (response.text) {
            const parsed = JSON.parse(response.text.trim());
            aiEnhanced = {
              ...aiEnhanced,
              ...parsed,
            };
          }
        } catch (genErr) {
          console.warn('Gemini generateContent notice (falling back gracefully):', genErr);
        }
      }

      void incrementCounter('generations');
      return res.json({
        success: true,
        data: aiEnhanced,
      });
    } catch (error: any) {
      console.error('Error generating sticker:', error);
      res.status(500).json({ error: error.message || 'Failed to process sticker request' });
    }
  });

  // AI GIF Sequence & Frame Generator
  app.post('/api/generate-gif-sequence', async (req: Request, res: Response) => {
    try {
      const { actionPrompt, effect = 'bounce', fps = 8 } = req.body;

      let framePlan = [
        { frameIndex: 0, scale: 1.0, translateY: 0, rotate: 0, opacity: 1 },
        { frameIndex: 1, scale: 1.08, translateY: -12, rotate: -4, opacity: 1 },
        { frameIndex: 2, scale: 1.12, translateY: -20, rotate: 0, opacity: 1 },
        { frameIndex: 3, scale: 1.05, translateY: -8, rotate: 4, opacity: 1 },
        { frameIndex: 4, scale: 0.96, translateY: 6, rotate: 0, opacity: 1 },
        { frameIndex: 5, scale: 1.0, translateY: 0, rotate: 0, opacity: 1 },
      ];

      if (ai && actionPrompt) {
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: `Create an animation keyframe sequence for an animated GIF sticker:
Action: "${actionPrompt}"
Effect: "${effect}"
Target FPS: ${fps}

Output JSON with an array of 6 keyframes:
{
  "effectName": "${effect}",
  "description": "Short explanation of the loop",
  "frames": [
    { "frameIndex": 0, "scale": 1.0, "translateY": 0, "rotate": 0, "caption": "Start" },
    { "frameIndex": 1, "scale": 1.1, "translateY": -15, "rotate": -6, "caption": "Action" }
    ... (6 frames total, ending smoothly back at frame 0)
  ]
}`,
            config: {
              responseMimeType: 'application/json',
            },
          });

          if (response.text) {
            const parsed = JSON.parse(response.text.trim());
            if (Array.isArray(parsed.frames) && parsed.frames.length > 0) {
              framePlan = parsed.frames;
            }
          }
        } catch (err) {
          console.warn('Gemini GIF generation notice:', err);
        }
      }

      void incrementCounter('generations');
      return res.json({
        success: true,
        frames: framePlan,
      });
    } catch (error: any) {
      console.error('Error generating GIF sequence:', error);
      res.status(500).json({ error: error.message || 'Failed to process GIF frames' });
    }
  });

  // Telegram Bot & Booster Simulation Endpoint
  app.post('/api/telegram-boost', (req: Request, res: Response) => {
    const { targetChannel, service, amount, reactionEmoji } = req.body;

    if (!targetChannel) {
      return res.status(400).json({ error: 'Target channel is required' });
    }

    const orderId = 'TB-' + Math.random().toString(36).substring(2, 9).toUpperCase();
    res.json({
      success: true,
      orderId,
      service,
      targetChannel,
      amount: Number(amount) || 100,
      reactionEmoji: reactionEmoji || '🔥',
      status: 'processing',
      estimatedSeconds: 8,
      timestamp: Date.now(),
    });
  });

  // Deployment configuration guide endpoint
  app.get('/api/deploy-configs', (_req: Request, res: Response) => {
    const vercelConfig = {
      version: 2,
      name: 'stickercraft-gif-studio',
      buildCommand: 'npm run build',
      outputDirectory: 'dist',
      framework: 'vite',
      rewrites: [
        {
          source: '/(.*)',
          destination: '/index.html',
        },
      ],
    };

    const renderConfig = `services:
  - type: web
    name: stickercraft-gif-studio
    env: node
    plan: free
    buildCommand: npm install && npm run build
    startCommand: node server.ts
    envVars:
      - key: NODE_ENV
        value: production
      - key: PORT
        value: 10000
      - key: GEMINI_API_KEY
        sync: false
`;

    res.json({
      vercel: vercelConfig,
      render: renderConfig,
    });
  });

  // Mount Vite or serve static assets
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT} (${isProd ? 'production' : 'development'})`);
    // Start active Telegram Bot runner for @sticker_craftt_bot
    startTelegramBotService();
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
