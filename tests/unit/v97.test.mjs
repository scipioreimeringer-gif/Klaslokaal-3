// v97: new favicon URLs (browsers cache favicons per URL), sidebar state without flicker, sign-in screen after the owner's design.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('icons use new Lingavio file names everywhere (no cached TeachyRooms icon URLs)', () => {
  const layout = read('app/layout.tsx'), manifest = read('app/manifest.ts'), legacy = read('public/legacy/index.html');
  for (const src of [layout, manifest, legacy]) assert.doesNotMatch(src, /icons\/icon-|apple-touch-icon\.png|href="\/favicon\.ico"/);
  assert.match(layout, /lingavio-favicon\.ico/); assert.match(layout, /lingavio-logo\.svg/); assert.match(layout, /lingavio-apple-180\.png/);
  assert.match(manifest, /lingavio-192\.png/); assert.match(manifest, /lingavio-maskable-512\.png/);
  assert.match(legacy, /lingavio-favicon\.ico/);
  for (const f of ['lingavio-192.png', 'lingavio-512.png', 'lingavio-maskable-512.png', 'lingavio-apple-180.png', 'lingavio-favicon.ico']) assert.ok(existsSync(path.join(root, 'public/icons', f)), f);
  assert.ok(!existsSync(path.join(root, 'app/icon.svg')), 'no competing file-based icon');
});

test('collapsed sidebar is restored before first paint and shared across page mounts', () => {
  const layout = read('app/layout.tsx'), nav = read('components/Nav.tsx'), css = read('app/style.css');
  assert.match(layout, /teachy-side.*side-min/);
  assert.match(nav, /useSyncExternalStore\(subscribeSide,readSide,\(\)=>false\)/);
  assert.doesNotMatch(nav, /useState\(false\);\s*useEffect\(\(\)=>\{try\{setCollapsed/);
  assert.match(css, /:is\(\.side-collapsed,\.side-min \.shell\) \.side\{display:flex;width:64px/);
  assert.match(css, /\.side-anim \.side\{transition:width/); // only a deliberate toggle animates
  assert.match(nav, /groupCache/);
});

test('sign-in screen: illustration, Google mark, mail field with label, notes with icons', () => {
  const auth = read('components/Auth.tsx');
  assert.match(auth, /auth-card auth-login/); assert.match(auth, /<LoginArt\/>/); assert.match(auth, /<GoogleG\/>/);
  assert.match(auth, /aria-label=\{tt\("E-mailadres"\)\}/); assert.match(auth, /auth-note/);
  assert.match(read('components/LoginArt.tsx'), /aria-hidden="true"/);
});
