import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const server = readFileSync(new URL('../server.ts', import.meta.url), 'utf8');
const adminPanel = readFileSync(new URL('../src/components/AdminPanel.tsx', import.meta.url), 'utf8');
const envExample = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
const translations = readFileSync(new URL('../src/utils/translations.ts', import.meta.url), 'utf8');

test('QA-23: GIF sequence error returns friendly Burmese only, no raw message', () => {
  assert.doesNotMatch(server, /error: error\.message \|\| 'Failed to process GIF frames'/);
  assert.match(server, /GIF ထုတ်လို့ မရသေးပါ။ ခဏစောင့်ပြီး ပြန်စမ်းကြည့်ပါ/);
  // detail stays server-side, redacted + truncated
  assert.match(server, /Error generating GIF sequence:'.*\[redacted\].*slice\(0, 300\)/s);
});

test('QA-25: public deploy-configs endpoint removed', () => {
  assert.doesNotMatch(server, /deploy-configs/);
  assert.doesNotMatch(server, /renderConfig/);
  assert.match(server, /app\.use\('\/api'.*status\(404\)/s);
});

test('QA-25: no stale Render wording in user-facing/admin config text', () => {
  for (const src of [server, adminPanel, envExample, translations]) {
    assert.doesNotMatch(src, /Render Environment/);
    assert.doesNotMatch(src, /Deploy to Render|Render Configuration|render\.yaml/);
  }
  assert.match(server, /Set ADMIN_PASSWORD in Vercel Environment Variables/);
  assert.match(adminPanel, /Vercel Environment Variables/);
});

test('MiniAds block and VIP manual verify unchanged', () => {
  assert.match(server, /mb-7734b6161f/);
  assert.match(server, /rewardGenerations: 2, dailyCap: 10/);
});
