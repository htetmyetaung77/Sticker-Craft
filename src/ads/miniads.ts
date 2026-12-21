/**
 * Mini Empire MiniAds integration (Telegram Mini App only).
 * Block mb-7734b6161f opens from @sticker_gif_factory_bot (botId 9189981809).
 * SDK script is loaded in index.html after telegram-web-app.js; never bundle it.
 * init() also starts panel-configured AUTO ADS — no timers here.
 */
export const MINIADS_BLOCK_ID = 'mb-7734b6161f';
export const MINIADS_BOT_ID = '9189981809';

interface MiniAdsController {
  show: (opts?: { type?: string }) => Promise<{ done?: boolean; state?: string; test?: boolean }>;
}

declare global {
  interface Window {
    MiniAds?: { init: (cfg: { blockId: string; botId: string }) => MiniAdsController };
    Telegram?: { WebApp?: { initData?: string } };
  }
}

let controller: MiniAdsController | null = null;
let generationCount = 0;

export function telegramInitData(): string {
  return window.Telegram?.WebApp?.initData || '';
}

export function initMiniAds(): MiniAdsController | null {
  if (controller) return controller;
  if (typeof window === 'undefined') return null;
  if (window.location.pathname === '/admin' || window.location.pathname === '/privacy') return null;
  if (!telegramInitData()) return null;
  if (typeof window.MiniAds?.init !== 'function') return null;
  try {
    controller = window.MiniAds.init({ blockId: MINIADS_BLOCK_ID, botId: MINIADS_BOT_ID });
  } catch (error) {
    console.warn('MiniAds failed to initialise', error);
    controller = null;
  }
  return controller;
}

export async function showRewardedAd(): Promise<{ done?: boolean; state?: string }> {
  const ad = initMiniAds();
  if (!ad) throw { state: 'error', description: 'open inside Telegram' };
  return ad.show();
}

/** Interstitial at a natural break: after every 3rd successful generation. */
export function miniAdsAfterGeneration(): void {
  generationCount += 1;
  if (generationCount % 3 !== 0) return;
  const ad = initMiniAds();
  if (!ad) return;
  ad.show({ type: 'interstitial' }).catch(() => {});
}
