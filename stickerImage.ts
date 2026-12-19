import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } }) : null;

export interface StickerImageResult { buffer: Buffer; mimeType: string; model: string; }

export class StickerGenError extends Error {
  status: number;
  constructor(message: string, status = 502) { super(message); this.status = status; }
}

const STYLE_HINTS: Record<string, string> = {
  '3d-cute': 'adorable 3D vinyl toy / Pixar-style render, glossy, chubby proportions',
  anime: 'vibrant anime chibi illustration, cel shading',
  cyberpunk: 'cyberpunk neon illustration, glowing accents',
  watercolor: 'soft watercolor illustration',
  pixel: 'retro pixel art',
  comic: 'bold comic book illustration',
  minimal: 'flat minimal vector illustration',
};

export async function generateStickerImage(opts: {
  prompt: string; style?: string; emotion?: string; caption?: string;
}): Promise<StickerImageResult> {
  if (!ai) throw new StickerGenError('AI image generation is not configured (GEMINI_API_KEY missing). / AI ပုံထုတ်စနစ် မပြင်ဆင်ရသေးပါ။', 503);
  const prompt = String(opts.prompt || '').trim().slice(0, 500);
  if (!prompt) throw new StickerGenError('Prompt is required. / Prompt ဖြည့်ပါ။', 400);
  const styleHint = STYLE_HINTS[String(opts.style || '')] || 'cute sticker illustration';
  const emotion = String(opts.emotion || '').trim().slice(0, 40);
  const caption = String(opts.caption || '').trim().slice(0, 40);
  const fullPrompt = [
    `Create ONE single Telegram sticker image: ${prompt}.`,
    `Art style: ${styleHint}.`,
    emotion ? `Expression/emotion: ${emotion}.` : '',
    'Single centered character/subject, full body visible, thick bold white die-cut sticker outline around the subject, vibrant colors, clean plain solid white background, no scene, no border frame, no watermark, square composition.',
    caption ? `Include this exact short caption text at the bottom in bold rounded letters: "${caption}"` : 'No text in the image.',
  ].filter(Boolean).join(' ');

  const models = [process.env.GEMINI_IMAGE_MODEL, 'gemini-2.5-flash-image', 'gemini-3-pro-image-preview'].filter(Boolean) as string[];
  let lastError = '';
  for (const model of [...new Set(models)]) {
    try {
      const response: any = await ai.models.generateContent({
        model,
        contents: fullPrompt,
        config: { responseModalities: ['TEXT', 'IMAGE'] } as any,
      });
      const parts = response?.candidates?.[0]?.content?.parts || response?.parts || [];
      for (const part of parts) {
        const inline = part?.inlineData || part?.inline_data;
        if (inline?.data) {
          const buffer = Buffer.from(inline.data, 'base64');
          if (buffer.length > 1000) return { buffer, mimeType: inline.mimeType || inline.mime_type || 'image/png', model };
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
  const friendly = /quota|rate|429|RESOURCE_EXHAUSTED/i.test(lastError)
    ? 'AI quota ပြည့်နေပါသည်။ ခဏစောင့်ပြီး ပြန်စမ်းပါ။ (Gemini image quota exhausted — try again later.)'
    : /api key|permission|403|401/i.test(lastError)
      ? 'AI key/model access ပြဿနာ ရှိနေပါသည်။ Admin ကို အကြောင်းကြားပါ။ (Gemini key or model access problem.)'
      : `AI ပုံ ထုတ်လို့ မရပါ။ ပြန်စမ်းကြည့်ပါ။ (${lastError})`;
  throw new StickerGenError(friendly, 502);
}
