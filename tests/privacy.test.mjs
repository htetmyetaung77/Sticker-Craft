import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const privacy = readFileSync(
  new URL('../src/components/PrivacyPolicy.tsx', import.meta.url),
  'utf8',
);
const adexium = readFileSync(new URL('../src/ads/adexium.ts', import.meta.url), 'utf8');

test('privacy page is routed at /privacy and linked from the main footer', () => {
  assert.match(app, /window\.location\.pathname === '\/privacy'/);
  assert.match(app, /<PrivacyPolicy \/>/);
  assert.match(app, /href="\/privacy"[\s\S]*?Privacy Policy/);
});

test('privacy page discloses Adexium ads in English and Myanmar', () => {
  assert.match(privacy, /Third-party advertising \(Adexium\)/);
  assert.match(privacy, /Telegram user ID, IP address, and device\/platform data/);
  assert.match(privacy, /တတိယအဖွဲ့အစည်း ကြော်ငြာများ \(Adexium\)/);
  assert.match(privacy, /Telegram user ID၊\s+IP address/);
});

test('privacy page covers providers, VIP payments, contact and creator credit', () => {
  assert.match(privacy, /Google Gemini/);
  assert.match(privacy, /Pollinations/);
  assert.match(privacy, /Neon Postgres/);
  assert.match(privacy, /manual admin verification/);
  assert.match(privacy, /@sticker_craftt_bot/);
  assert.match(privacy, /@player00h/);
  assert.match(privacy, /Creator by HTET MYET AUNG/);
  // Payment account numbers must never be listed in the policy.
  assert.doesNotMatch(privacy, /\b09\d{8,9}\b/);
});

test('ads never initialise on the privacy page', () => {
  assert.match(adexium, /pathname === '\/privacy'/);
});
