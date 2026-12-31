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
test('v242: Dashboard is the first button and has one name', () => {
  for (const x of ['work', 'studentNav']) assert.match(nav, new RegExp(`const ${x}=\\[\\{href:'/',icon:LayoutDashboard,label:tt\\('Dashboard'\\)\\}`));
});
test('v242: AI stays in the bar of the teacher and opens for the student whose page it is', () => {
  assert.match(nav.slice(nav.indexOf('className="bottomnav"')), /mode==='teacher'&&<button type="button" onClick=\{openAi\}/);
  assert.match(read('components/Assistant.tsx'), /first=\{new URLSearchParams\(window\.location\.search\)\.get\('student'\)\}/);
  assert.match(read('app/leerlingen/page.tsx'), /new Event\('teachy-assistant'\)/);
});
test('v242: no white strip behind the clock in the app, and text there is blurred', () => {
  assert.match(css, /\.in-app \.topbar\{background:none/);
  const strip = /\.in-app \.shell:not\(\.is-focus\)>\.main:before\{([^}]*)\}/.exec(css)[1];
  assert.match(strip, /-webkit-backdrop-filter:blur/); assert.ok(!strip.includes('#fbfdfc'));
});
