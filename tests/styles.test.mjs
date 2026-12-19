import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const presets = readFileSync(new URL('../src/utils/stickerPresets.ts', import.meta.url), 'utf8');
const hints = readFileSync(new URL('../stickerImage.ts', import.meta.url), 'utf8');
const trans = readFileSync(new URL('../src/utils/translations.ts', import.meta.url), 'utf8');
const listBlock = presets.slice(presets.indexOf('STYLES_LIST'), presets.indexOf('EMOTIONS_LIST'));
const ids = [...listBlock.matchAll(/\{ id: '([a-z0-9-]+)', icon:/g)].map(m => m[1]);
test('at least 24 styles, meme-reaction first/default', () => {
  assert.ok(ids.length >= 24, ids.length);
  assert.equal(ids[0], 'meme-reaction');
});
test('every style has a real prompt hint and both names', () => {
  for (const id of ids) {
    assert.ok(hints.includes(`'${id}':`), `hint missing ${id}`);
    assert.ok(trans.split(`'${id}':`).length >= 3, `name missing ${id}`);
  }
  assert.ok(!hints.includes("|| 'cute sticker illustration'"), 'cute fallback must be gone');
});
test('no childish sample prompts', () => {
  for (const bad of ['baby dinosaur', 'sleepy', 'kawaii', 'boba']) {
    const samples = presets.slice(presets.indexOf('SAMPLE_PROMPTS'), presets.indexOf('];', presets.indexOf('SAMPLE_PROMPTS')));
    assert.ok(!samples.toLowerCase().includes(bad), bad);
  }
});
