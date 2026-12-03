// v98: light navigation, calmer top bar, and one dropdown style: every former native <select> renders the shared Select.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const tsx = d => readdirSync(path.join(root, d)).flatMap(n => { const p = d + '/' + n; return statSync(path.join(root, p)).isDirectory() ? tsx(p) : /\.tsx$/.test(n) ? [p] : []; });

test('no native <select> left in the app: all go through <Sel> → Select', () => {
  for (const f of [...tsx('app'), ...tsx('components')].filter(f => !f.endsWith('Dropdown.tsx'))) assert.doesNotMatch(read(f), /<select[\s>]/, f);
  const d = read('components/Dropdown.tsx');
  assert.match(d, /return <Select<string>/); assert.match(d, /onChange\(\{target:\{value:v\},currentTarget:\{value:v\}\}\)/);
  assert.match(d, /c\.type==='option'/);
});

test('dropdown list is fixed-positioned (never clipped), closes on page scroll, animates unless reduced motion', () => {
  const s = read('components/Select.tsx'), css = read('app/style.css');
  assert.match(s, /style=\{pos\}/); assert.match(s, /addEventListener\('scroll',close,true\)/);
  assert.match(css, /\.trs-list\{position:fixed/); assert.match(css, /@keyframes dd-in/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.langpick-menu,\.trs-list\{animation:none\}/);
});

test('language picker: flags, check mark and keyboard navigation', () => {
  const s = read('components/I18n.tsx');
  for (const k of ["'ArrowDown'", "'ArrowUp'", "'Home'", "'End'", "'Escape'"]) assert.ok(s.includes(k), k);
  assert.match(s, /langpick-check/); assert.match(s, /<Flag code=\{LANG_FLAG\[l\]\}/);
});

test('light sidebar 216px, fold is an icon button in the header, calm top bar', () => {
  const css = read('app/style.css'), nav = read('components/Nav.tsx');
  assert.match(css, /\.side\{width:216px;[^}]*background:var\(--nav-bg\)/);
  assert.match(css, /\.navlinks a\.active\{background:var\(--nav-active-bg\)/);
  assert.match(nav, /<div className="side-head">[^\n]*className="iconbtn side-fold"/);
  assert.doesNotMatch(nav, /tt\('Inklappen'\)/);
  assert.match(css, /\.topbar\{height:56px;background:var\(--top-bg\)/);
});
