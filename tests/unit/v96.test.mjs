// v96: the Lingavio logo everywhere the brand appears (sidebar, sign-in, public pages, classroom) + app icons/favicon.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('logo component replaces the graduation-cap brand mark', () => {
  assert.match(read('public/brand/lingavio-logo.svg'), /<svg[\s\S]*speech bubble/);
  assert.match(read('components/Logo.tsx'), /src="\/brand\/lingavio-logo\.svg" alt=""/);
  for (const f of ['components/Nav.tsx', 'components/Auth.tsx', 'components/PublicSite.tsx']) {
    assert.match(read(f), /<Logo size=\{\d+\}\/>/, f);
    assert.doesNotMatch(read(f), /className="brandmark"/, f);
  }
});

test('classroom shows the logo next to "Klas" (new block, old markup untouched)', () => {
  const h = read('public/legacy/index.html');
  assert.match(h, /v96: the Lingavio logo/);
  assert.match(h, /url\(\/brand\/lingavio-logo\.svg\)/);
  assert.match(h, /<div class="brand"><span class="dot"><\/span>Klas/);
});

test('app icons and favicon exist', () => {
  for (const f of ['public/favicon.ico', 'public/icons/lingavio-192.png', 'public/icons/lingavio-512.png', 'public/icons/lingavio-maskable-512.png', 'public/icons/lingavio-apple-180.png', 'public/icons/lingavio-favicon.ico']) assert.ok(existsSync(path.join(root, f)), f);
});

test('classroom: logo before the title, and the whole classroom script still parses', () => {
  const h = read('public/legacy/index.html');
  assert.match(h, /\.tb-left \.tb-title::before\{content:'';/);
  for (const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new Function(m[1]), 'classroom script has a syntax error');
});
