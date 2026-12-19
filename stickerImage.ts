import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } }) : null;

export interface StickerImageResult { buffer: Buffer; mimeType: string; model: string; provider: 'gemini' | 'pollinations'; }

function sniffImageMime(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

// Free no-key fallback: Pollinations Classic API.
// Free tier: one image per IP at a time, at least 45s apart; beyond that it
// returns 402 with Retry-After. Serialize calls and wait+retry once.
let pollinationsQueue: Promise<unknown> = Promise.resolve();
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function pollinationsOnce(fullPrompt: string): Promise<StickerImageResult> {
  const seed = Math.floor(Math.random() * 1_000_000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?width=512&height=512&seed=${seed}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 90_000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'StickerCraft/1.0' } });
    if (res.status === 402 || res.status === 429) {
      const retryAfter = Number(res.headers.get('retry-after')) || 45;
      const err: any = new Error(`Pollinations HTTP ${res.status}`);
      err.retryAfterSec = Math.min(Math.max(retryAfter, 1), 60);
      throw err;
    }
    if (!res.ok) throw new Error(`Pollinations HTTP ${res.status}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    const mimeType = sniffImageMime(buffer);
    if (!mimeType || buffer.length < 1000) throw new Error('Pollinations returned non-image data');
    return { buffer, mimeType, model: 'pollinations-sana', provider: 'pollinations' };
  } finally { clearTimeout(timer); }
}

function generateViaPollinations(fullPrompt: string): Promise<StickerImageResult> {
  const run = async (): Promise<StickerImageResult> => {
    let lastErr: any;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        return await pollinationsOnce(fullPrompt);
      } catch (err: any) {
        lastErr = err;
        const waitSec = err?.retryAfterSec || 10;
        if (attempt < 3) await sleep(waitSec * 1000 + 1000);
      }
    }
    throw lastErr;
  };
  const result = pollinationsQueue.then(run, run);
  pollinationsQueue = result.catch(() => undefined);
  return result;
}

export class StickerGenError extends Error {
  status: number;
  constructor(message: string, status = 502) { super(message); this.status = status; }
}

const STYLE_HINTS: Record<string, string> = {
  'meme-reaction': 'photorealistic meme reaction, exaggerated grumpy or side-eye expression, viral reaction sticker look, not cute, not cartoon',
  'burmese-slang': 'bold reaction character with strong expressive face, big empty space at bottom for caption text overlay, meme poster composition, no text in image',
  'funny-animal': 'photorealistic funny animal wearing human streetwear outfit with human-like annoyed expression, viral meme photo style',
  'emoji-3d': 'glossy 3D emoji face render, big expressive eyes, smooth plastic shading, modern messenger emoji style',
  'photo-realistic': 'ultra photorealistic, sharp detail, natural lighting, real photo cutout sticker',
  'soft-aesthetic': 'soft pastel aesthetic illustration, gentle cute character, dreamy colors (the one cute style)',
  'neon-cyber-anime': 'adult shonen anime, sharp features, neon cyan and magenta rim light, glowing katana, dark background, not chibi',
  'anime': 'modern anime illustration, adult proportions, cel shading, detailed hair and eyes, not chibi',
  'soft-anime-film': 'soft hand-painted anime film look, warm nostalgic colors, painterly background, gentle storytelling mood',
  'manga': 'black and white manga ink illustration, screentone shading, dramatic speed lines',
  'couple-aesthetic': 'romantic couple illustration, real adult proportions, warm aesthetic colors, not chibi',
  'retro-film': '90s retro film photography, warm grain, vintage streetwear, nostalgic flash photo look',
  'dark-aesthetic': 'dark moody black and white aesthetic illustration, sad but cool, crescent moon, high contrast',
  '3d-glossy': 'premium glossy 3D collectible figure render, studio lighting, sleek adult proportions, not a toy, not chubby',
  'pixel': 'detailed retro pixel art, crisp pixels, 16-bit game sprite style',
  'watercolor': 'delicate watercolor painting, soft color bleeds, paper texture',
  'oil-painting': 'classical oil painting, visible brushstrokes, rich dramatic lighting',
  'clay-3d': 'handcrafted clay sculpture 3D render, fingerprint texture, stop-motion look, mature character design',
  'holographic': 'iridescent holographic foil sticker, rainbow chrome reflections, futuristic shine',
  'graffiti': 'bold street graffiti art, spray paint splashes, thick outlines, urban hip-hop energy',
  'vintage-poster': 'vintage retro poster illustration, limited warm palette, aged paper texture, 70s design',
  'minimal-line': 'minimal single-line art, clean black line drawing, lots of white space, elegant',
  'tattoo-blackwork': 'bold blackwork tattoo design, heavy black ink, stipple shading, flash sheet style',
  'flat-cartoon': 'flat vector cartoon, bold shapes, thick outlines, modern animated series style, adult humor vibe',
  'esports-gaming': 'esports gaming character art, headset, glowing purple-blue jacket, confident winner pose, no logos',
  'cyberpunk': 'cyberpunk neon illustration, futuristic city glow, chrome and holograms',
  'cyber-y2k': 'Y2K cyber aesthetic, chrome bubble shapes, iridescent gradients, early-2000s tech vibe',
  'fantasy-dragon': 'epic fantasy art, majestic dragon, detailed scales, dramatic fire light',
  'superhero-comic': 'bold superhero comic book art, halftone dots, dynamic action pose, pop colors',
  // legacy ids from old clients
  '3d-cute': 'premium glossy 3D collectible figure render, sleek proportions',
  chibi: 'soft pastel aesthetic illustration, gentle cute character',
  comic: 'bold superhero comic book art, halftone dots',
  claymation: 'handcrafted clay sculpture 3D render, stop-motion look',
  vintage: 'vintage retro poster illustration, aged paper texture',
  minimal: 'minimal single-line art, clean black line drawing',
};

export async function generateStickerImage(opts: {
  prompt: string; style?: string; emotion?: string; caption?: string;
}): Promise<StickerImageResult> {
  const prompt = String(opts.prompt || '').trim().slice(0, 500);
  if (!prompt) throw new StickerGenError('Prompt is required. / Prompt ဖြည့်ပါ။', 400);
  const styleHint = STYLE_HINTS[String(opts.style || '')] || 'photorealistic meme reaction, expressive face, viral reaction sticker look';
  const emotion = String(opts.emotion || '').trim().slice(0, 40);
  const caption = String(opts.caption || '').trim().slice(0, 40);
  const fullPrompt = [
    `Create ONE single Telegram sticker image: ${prompt}.`,
    `Art style: ${styleHint}.`,
    emotion ? `Expression/emotion: ${emotion}.` : '',
    'Single centered character/subject, full body visible, thick bold white die-cut sticker outline around the subject, vibrant colors, clean plain solid white background, no scene, no border frame, no watermark, square composition.',
    caption && /^[\x00-\x7F]+$/.test(caption) ? `Include this exact short caption text at the bottom in bold rounded letters: "${caption}"` : 'No text in the image (caption is overlaid by the app).',
  ].filter(Boolean).join(' ');

  const models = ai ? [process.env.GEMINI_IMAGE_MODEL, 'gemini-2.5-flash-image', 'gemini-3-pro-image-preview'].filter(Boolean) as string[] : [];
  let lastError = ai ? '' : 'GEMINI_API_KEY missing';
  for (const model of [...new Set(models)]) {
    try {
      const response: any = await ai!.models.generateContent({
        model,
        contents: fullPrompt,
        config: { responseModalities: ['TEXT', 'IMAGE'] } as any,
      });
      const parts = response?.candidates?.[0]?.content?.parts || response?.parts || [];
      for (const part of parts) {
        const inline = part?.inlineData || part?.inline_data;
        if (inline?.data) {
          const buffer = Buffer.from(inline.data, 'base64');
          if (buffer.length > 1000) return { buffer, mimeType: inline.mimeType || inline.mime_type || 'image/png', model, provider: 'gemini' };
        }
      }
      lastError = `Model ${model} returned no image.`;
    } catch (err: any) {
      lastError = String(err?.message || err).slice(0, 300);
      // Quota / permission errors won't be fixed by another model in some cases,
      // but a different model may have separate quota, so try the next one.
      console.warn(`Gemini image model ${model} failed:`, lastError);
    }
  }
  // Gemini failed (quota/model/key) — free fallback so generation still works
  try {
    return await generateViaPollinations(fullPrompt);
  } catch (fbErr: any) {
    console.warn('Pollinations fallback failed:', String(fbErr?.message || fbErr).slice(0, 200));
  }
  console.warn('Sticker generation failed:', lastError);
  throw new StickerGenError('AI ပုံ ထုတ်လို့ မရသေးပါ။ ခဏစောင့်ပြီး ပြန်စမ်းကြည့်ပါ 🙏', 502);
}
