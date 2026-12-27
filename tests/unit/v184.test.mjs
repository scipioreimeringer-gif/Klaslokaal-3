// v184: no red dot on the share button while sharing.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const h = readFileSync('public/legacy/index.html', 'utf8');
test('the share button has no dot; "Stop delen" and the dot for something new stay', () => {
  assert.match(h, /\.dock #v69Share\.live:before\{content:none\}/); assert.match(h, /on \? "Stop delen" : "Scherm delen"/); assert.match(h, /\.dock \.navtab\.new:after/);
});
