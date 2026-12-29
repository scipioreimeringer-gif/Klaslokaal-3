import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {settles,EDGE} from '../../lib/sideSwipe.ts';

test('v224: the menu opens after a third of its width or a flick, and closes the same way back', () => {
  assert.equal(settles(false, 100, 216, 600), true); assert.equal(settles(false, 40, 216, 600), false);
  assert.equal(settles(false, 40, 216, 120), true); assert.equal(settles(false, 12, 216, 60), false);
  assert.equal(settles(true, -100, 216, 600), false); assert.equal(settles(true, -20, 216, 600), true);
  assert.equal(settles(true, -40, 216, 120), false); assert.ok(EDGE < 60);
});
test('v224: fields on a phone have letters of at least 16px (iOS zooms in otherwise)', () => {
  const css = readFileSync(new URL('../../app/style.css', import.meta.url), 'utf8');
  assert.match(css, /textarea,select\)\{font-size:max\(16px,1em\)!important\}/);
});
