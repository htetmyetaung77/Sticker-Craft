import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const miniads = readFileSync(new URL('../src/ads/miniads.ts', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const mainTsx = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
const server = readFileSync(new URL('../server.ts', import.meta.url), 'utf8');
const maker = readFileSync(new URL('../src/components/StickerMaker.tsx', import.meta.url), 'utf8');
const vercel = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8');

test('MiniAds SDK loads after telegram-web-app.js, not bundled', () => {
  const tg = indexHtml.indexOf('telegram-web-app.js');
  const sdk = indexHtml.indexOf('https://app.miniempire.app/mads/sdk.js');
  assert.ok(tg >= 0 && sdk > tg);
});

test('MiniAds controller uses Sticker block/bot and only inside Telegram', () => {
  assert.match(miniads, /mb-7734b6161f/);
  assert.match(miniads, /9189981809/);
  assert.match(miniads, /window\.MiniAds\.init/);
  assert.match(miniads, /telegramInitData\(\)/);
  assert.match(mainTsx, /initMiniAds\(\)/);
  assert.match(miniads, /type: 'interstitial'/);
});

test('Rewarded button gives reward only on done, friendly states', () => {
  assert.match(maker, /ကြော်ငြာကြည့်ပြီး အပို Generation ယူပါ/);
  assert.match(maker, /if \(!r\.done\)/);
  assert.match(maker, /no_fill/);
  assert.match(maker, /\/api\/ad-reward/);
  assert.match(maker, /miniAdsAfterGeneration\(\)/);
});

test('Server reward: +2 per ad, cap 10/day, 60s cooldown, auth required', () => {
  assert.match(server, /AD_BONUS_CAP = 10/);
  assert.match(server, /AD_REWARD_GENERATIONS = 2/);
  assert.match(server, /rewardGenerations: 2, dailyCap: 10/);
  assert.match(server, /Math\.min\(AD_BONUS_CAP, e\.bonus \+ AD_REWARD_GENERATIONS\)/);
  assert.match(maker, /Watch ad for \+2 extra generations/);
  assert.match(maker, /အပို Generation ယူပါ \(\+2\)/);
  assert.match(server, /60_000/);
  assert.match(server, /app\.post\('\/api\/ad-reward'/);
  assert.match(server, /status\(401\)/);
  assert.match(server, /dailyLimit = 10 \+/);
});

test('Signed callback fails closed and verifies HMAC', () => {
  assert.match(server, /app\.get\('\/mads-reward'/);
  assert.match(server, /MADS_SECRET/);
  assert.match(server, /status\(503\)/);
  assert.match(server, /timingSafeEqual/);
  assert.match(server, /block !== MINIADS_BLOCK_ID/);
  assert.match(vercel, /"\/mads-reward"/);
});
