import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRADIENT_PRESETS } from '../public/js/constants.js';
import { presetPatch, normalize } from '../public/js/model.js';

const unraid = GRADIENT_PRESETS.find(p => p.name === 'Unraid');
const indigo = GRADIENT_PRESETS.find(p => p.name === 'Indigo');

test('Unraid is a classic preset with its own background and cards', () => {
  assert.equal(unraid.group, undefined);
  assert.deepEqual(presetPatch(unraid, '', GRADIENT_PRESETS), {
    gradient: { from: '#c02222', mid: '#cd4d25', to: '#d97728' }, bgColor: '#191818', cardBg: '#262626',
  });
});
test('leaving Unraid restores default cards but keeps a hand-picked colour', () => {
  assert.equal(presetPatch(indigo, unraid.card, GRADIENT_PRESETS).cardBg, '');
  assert.equal('cardBg' in presetPatch(indigo, '#123456', GRADIENT_PRESETS), false);
  assert.equal('bgColor' in presetPatch(indigo, '', GRADIENT_PRESETS), false);
});
test('a saved 2.2.0 Unraid banner moves to the darker one', () => {
  const old = { from: '#e22828', mid: '#f15a2c', to: '#ff8c2f' };
  assert.deepEqual(normalize({ gradient: old }).gradient, presetPatch(unraid, '', GRADIENT_PRESETS).gradient);
  const other = { ...old, to: '#000000' };
  assert.deepEqual(normalize({ gradient: other }).gradient, other);
});
test('a saved Unraid background moves to the darker one', () => {
  const darker = presetPatch(unraid, '', GRADIENT_PRESETS);
  assert.equal(normalize({ gradient: darker.gradient, bgColor: '#1c1b1b' }).bgColor, '#191818');
  assert.equal(normalize({ gradient: { from: '#e22828', mid: '#f15a2c', to: '#ff8c2f' }, bgColor: '#1c1b1b' }).bgColor, '#191818');
  assert.equal(normalize({ gradient: darker.gradient, bgColor: '#000000' }).bgColor, '#000000');
  assert.equal(normalize({ bgColor: '#1c1b1b' }).bgColor, '#1c1b1b');
});
