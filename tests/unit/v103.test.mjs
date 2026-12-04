// v103: no page scrolls horizontally. Single-column grids get a shrinkable column, cards may shrink, the student-workspace
// tab bar fits a phone, wide tables scroll in their own box — and the overflow is fixed at the cause, never hidden on the page.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../..');
const css = readFileSync(path.join(root, 'app/style.css'), 'utf8');
const block = css.slice(css.indexOf('/* === v103: no horizontal page overflow'));
const flat = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('v103 block exists', () => assert.ok(block.length > 200 && block.startsWith('/* === v103')));

test('single-column grids (dashboard right column, task list, homework card, level list) cannot outgrow their parent', () => {
  const rule = block.match(/([^{}]+)\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.ok(rule, 'a minmax(0,1fr) rule');
  for (const c of ['.stack-col', '.mini-list', '.compact-home', '.lvl-list', '.hw-card']) assert.ok(rule[1].split(',').map(s => s.trim()).includes(c), c);
});

test('cards and header blocks may shrink; long words wrap', () => {
  assert.match(block, /\.main :is\(\.card,\.panel[^)]*\)\{min-width:0\}/);
  assert.match(block, /\.main\{overflow-wrap:break-word\}/);
});

test('student-workspace tabs shrink on phones and wide tables scroll in their own box', () => {
  assert.match(block, /\.compact-ws \.tabs\.tabs44>button\{flex:1 1 0;min-width:0/);
  assert.match(block, /:is\(table\.vocab,table\.pay-table\)\{display:block;max-width:100%;overflow-x:auto\}/);
  // the teacher's Woorden table (inputs, ~900 px) scrolls in its wrapper at every width
  assert.match(block, /\.main div:has\(> :is\(table\.vocab,table\.pay-table[^)]*\)\)\{max-width:100%;overflow-x:auto\}/);
});

test('the dashboard columns keep their shrinkable tracks', () => {
  assert.match(css, /\.th-grid\{display:grid;grid-template-columns:minmax\(0,1\.45fr\) minmax\(0,1fr\)/);
  assert.match(css, /\.main\{flex:1;min-width:0;/);
});

test('no page-level horizontal overflow is hidden or forced with 100vw', () => {
  const all = flat(css);
  assert.doesNotMatch(all, /(^|[},\s])(html|body|html,\s*body|\.shell|\.main|\.page)\s*\{[^}]*overflow(-x)?\s*:\s*(hidden|clip)/);
  for (const m of all.matchAll(/[;{]\s*(min-)?width\s*:\s*100vw/g)) assert.fail('width:100vw next to the sidebar: ' + m[0]);
});
