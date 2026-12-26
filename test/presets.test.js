import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRADIENT_PRESETS } from '../public/js/constants.js';
import { presetPatch } from '../public/js/model.js';

const unraid = GRADIENT_PRESETS.find(p => p.name === 'Unraid');
const indigo = GRADIENT_PRESETS.find(p => p.name === 'Indigo');

test('Unraid is a classic preset with its own background and cards', () => {
  assert.equal(unraid.group, undefined);
  assert.deepEqual(presetPatch(unraid, '', GRADIENT_PRESETS), {
    gradient: { from: '#e22828', mid: '#f15a2c', to: '#ff8c2f' }, bgColor: '#1c1b1b', cardBg: '#262626',
  });
});
test('leaving Unraid restores default cards but keeps a hand-picked colour', () => {
  assert.equal(presetPatch(indigo, unraid.card, GRADIENT_PRESETS).cardBg, '');
  assert.equal('cardBg' in presetPatch(indigo, '#123456', GRADIENT_PRESETS), false);
  assert.equal('bgColor' in presetPatch(indigo, '', GRADIENT_PRESETS), false);
});
