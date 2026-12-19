/**
 * Adexium Publisher SDK integration (Telegram Mini App only).
 *
 * Gentle settings by design: push-like format (not full-screen),
 * first ad after 30s, at least 180s between ads. `debug` is omitted so it
 * stays off in production.
 *
 * Ads are only initialised inside a real Telegram Mini App session
 * (non-empty `window.Telegram.WebApp.initData`) and never on admin or
 * privacy routes, so plain web visitors, the Admin Panel, and the privacy
 * page never load the ad SDK.
 */

export const ADEXIUM_WID = '09735c1a-7372-403e-bfec-aa64ad6de6be';
export const ADEXIUM_SCRIPT_URL =
  'https://cdn.tgads.space/assets/js/adexium-widget.min.js';

export const ADEXIUM_CONFIG = {
  wid: ADEXIUM_WID,
  adFormat: 'push-like',
  firstAdImpressionIntervalInSeconds: 30,
  adImpressionIntervalInSeconds: 180,
} as const;

interface TelegramWebAppLike {
  initData?: string;
}

interface AdexiumWidgetLike {
  autoMode: () => void;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebAppLike };
    AdexiumWidget?: new (config: typeof ADEXIUM_CONFIG) => AdexiumWidgetLike;
  }
}

let initialised = false;

/** True only for a real Telegram Mini App session outside admin/privacy routes. */
export function shouldInitialiseAdexium(
  pathname: string,
  initData: string | undefined,
): boolean {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return false;
  if (pathname === '/privacy' || pathname.startsWith('/privacy/')) return false;
  return typeof initData === 'string' && initData.length > 0;
}

export function initAdexiumAds(): void {
  if (initialised || typeof window === 'undefined') return;

  const initData = window.Telegram?.WebApp?.initData;
  if (!shouldInitialiseAdexium(window.location.pathname, initData)) return;

  initialised = true;

  const start = () => {
    try {
      if (typeof window.AdexiumWidget !== 'function') return;
      const widget = new window.AdexiumWidget({ ...ADEXIUM_CONFIG });
      widget.autoMode();
    } catch (error) {
      console.warn('Adexium ads failed to initialise', error);
    }
  };

  if (typeof window.AdexiumWidget === 'function') {
    start();
    return;
  }

  const script = document.createElement('script');
  script.src = ADEXIUM_SCRIPT_URL;
  script.async = true;
  script.onload = start;
  script.onerror = () => console.warn('Adexium SDK failed to load');
  document.head.appendChild(script);
}
