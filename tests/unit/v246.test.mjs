import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src = readFileSync(new URL('../../components/Splash.tsx', import.meta.url), 'utf8');

test('v246: the opening screen has no minimum time and hardly waits for the figures', () => {
  assert.doesNotMatch(src, /APP_MIN|SEEN|nativeApp/);
  const [, patience, fade] = /PATIENCE=(\d+),FADE=(\d+);/.exec(src);
  assert.ok(+patience <= 300); assert.ok(+fade <= 200);
});
