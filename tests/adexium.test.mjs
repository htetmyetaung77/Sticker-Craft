import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../src/ads/adexium.ts', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const mainTsx = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');

test('Adexium uses the Sticker Craft placement with gentle push-like settings', () => {
  assert.match(source, /09735c1a-7372-403e-bfec-aa64ad6de6be/);
  assert.match(source, /adFormat:\s*'push-like'/);
  assert.match(source, /firstAdImpressionIntervalInSeconds:\s*30/);
  assert.match(source, /adImpressionIntervalInSeconds:\s*180/);
  assert.match(source, /https:\/\/cdn\.tgads\.space\/assets\/js\/adexium-widget\.min\.js/);
  assert.doesNotMatch(source, /debug:\s*true/);
  assert.doesNotMatch(source, /interstitial/);
});

test('Adexium only initialises in Telegram and never on admin routes', () => {
  assert.match(source, /window\.Telegram\?\.WebApp\?\.initData/);
  assert.match(source, /pathname === '\/admin'/);
  assert.match(indexHtml, /https:\/\/telegram\.org\/js\/telegram-web-app\.js\?56/);
  assert.match(mainTsx, /initAdexiumAds\(\)/);
});
