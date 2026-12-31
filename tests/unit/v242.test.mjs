import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const nav = read('components/Nav.tsx'), css = read('app/style.css');
const third = name => [...new RegExp(`const ${name}=\\[(.*)\\];`).exec(nav)[1].matchAll(/href:'([^']+)'/g)][2][1];

test('v242: Agenda is the third button for the teacher and in the learning environment', () => {
  assert.equal(third('work'), '/agenda'); assert.equal(third('studentNav'), '/agenda');
  assert.equal(/const BAR=\[(.*)\]/.exec(nav)[1].split(',')[2], "'/agenda'");
});
test('v242: the teacher has the classroom in the bar, AI is under Meer', () => {
  assert.match(nav, /\[\.\.\.work\.slice\(0,3\),\{href:roomHref,icon:Video,label:tt\('Klaslokaal'\)\}\]/);
  assert.ok(!nav.slice(nav.indexOf('className="bottomnav"')).includes('openAi'), 'no AI button in the bar');
  assert.match(nav, /\{user&&<button type="button" className="side-ai"/);
});
test('v242: no white strip behind the clock in the app, and text there is blurred', () => {
  assert.match(css, /\.in-app \.topbar\{background:none/);
  const strip = /\.in-app \.shell:not\(\.is-focus\)>\.main:before\{([^}]*)\}/.exec(css)[1];
  assert.match(strip, /-webkit-backdrop-filter:blur/); assert.ok(!strip.includes('#fbfdfc'));
});
