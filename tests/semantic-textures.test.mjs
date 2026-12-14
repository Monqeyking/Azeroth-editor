import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTextureName } from '../src/lib/characterTextures/TextureNameParser.js';

test('recognizes a face component and preserves variation order', () => {
  const part = parseTextureName('Character/NightElf/Female/Face_Upper_03_12.blp');
  assert.equal(part.race, 'night-elf');
  assert.equal(part.gender, 'female');
  assert.equal(part.component, 'face-upper');
  assert.deepEqual(part.variationNumbers, [3, 12]);
});

test('distinguishes extra textures from base skin', () => {
  assert.equal(parseTextureName('Skin_01.blp').textureType, 'skin-atlas');
  assert.equal(parseTextureName('Skin_Extra_01.blp').textureType, 'skin-extra');
});

test('does not classify unrelated files as character textures', () => {
  const part = parseTextureName('World/Stone.blp');
  assert.equal(part.isCharacterPath, false);
  assert.equal(part.textureType, 'unknown');
});
