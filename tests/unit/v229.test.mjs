import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('v229: messages fill the whole phone, stay clear of the clock and make room for the keyboard', () => {
  const css = read('app/style.css').split('/* v229')[1], c = read('components/Chat.tsx');
  assert.match(css, /@media\(max-width:900px\)\{\.chat\{width:100%/); assert.match(css, /html\.oef-keys \.chat-scrim\{top:var\(--oef-t,0\)/);
  assert.match(read('app/style.css'), /\.in-app \.chat\{padding-top:var\(--sat\)\}/); assert.match(c, /useKeys\(\)/);
});
test('v229: blocking and reporting a message stay within reach (App Store rule)', () => {
  const c = read('components/Chat.tsx');
  assert.match(c, /aria-label=\{t\('Blokkeren'\)\}/); assert.match(c, /Blokkering opheffen/); assert.match(c, /aria-label=\{t\('Bericht melden'\)\}/);
});
