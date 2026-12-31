// v257: the daily exercises have one waiting screen that goes on from step to step
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {waitPct} from '../../lib/waitbar.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('one screen around the whole page; the steps show nothing themselves', () => {
  const page = read('app/oefenen/dagelijks/page.tsx'), one = read('components/OneWait.tsx');
  assert.match(page, /<OneWait><Suspense fallback=\{null\}><Page\/><\/Suspense><\/OneWait>/);
  assert.match(read('components/PracticeMode.tsx'), /if \(useOneWait\(failed\)\) return null;/);
  assert.match(read('components/PrepLoader.tsx'), /if\(held\)return null;/);
  assert.equal((one.match(/<Screen /g) || []).length, 1); assert.match(one, /useLayoutEffect\(\(\) => \{ set\?\.\(id/, 'no empty picture between two steps');
});
test('the card on Oefenen has no waiting bar of its own', () => {
  const r = read('components/DailyRoute.tsx'); assert.doesNotMatch(r, /<WaitBar/); assert.match(r, /sd-daily sd-wait" aria-busy/);
});
test('the bar is fast at first, slow at the end and never goes back or gets full by itself', () => {
  const at = s => waitPct(s, 1.6); assert.ok(at(0.8) >= 55); assert.ok(at(1.6) >= 79); assert.ok(at(5) - at(4) < 5); assert.ok(at(60) <= 99);
  for (let s = 0; s < 20; s += 0.1) assert.ok(at(s + 0.1) >= at(s));
});
test('no movement for who does not want it', () => {
  const css = read('app/style.css').split('=== v257')[1]; assert.match(css, /@media\(prefers-reduced-motion:no-preference\)\{\s+\.is-focus/);
  assert.doesNotMatch(css.split('@media')[0], /animation:ow/);
});
