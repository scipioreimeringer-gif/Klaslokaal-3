import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const nav = read('components/Nav.tsx'), css = read('app/style.css');

test('v228: a phone has one menu, the bar at the bottom', () => {
  const phone = css.slice(css.indexOf('/* v228'));
  assert.match(phone, /@media\(max-width:900px\)\{\s*\.topbar \.menu-btn,\.navlinks a\.in-bar\{display:none\}/);
  assert.match(nav, /const BAR=\['\/','\/oefenen','\/agenda','\/voortgang'\]/);
  assert.match(nav, /inBar\(href\)\?' in-bar':''/, 'what is in the bar is not repeated under Meer');
  assert.match(read('lib/sideSwipe.ts'), /querySelector\('\.bottomnav'\)/, 'the swipe works without the menu button');
});
test('v228: the top bar scrolls away on a phone, and nothing is readable behind the clock in the app', () => {
  const phone = css.slice(css.indexOf('/* v228'));
  assert.match(phone, /\.topbar\{position:relative\}/);
  assert.match(phone, /\.in-app \.shell:not\(\.is-focus\)>\.main:before\{[^}]*position:fixed[^}]*height:calc\(var\(--sat\)/);
});
test('v228: the bar at the bottom stays put at the end of the page in the app', () => {
  assert.match(css, /\.in-app\{overscroll-behavior:none\}/);
  assert.equal(JSON.parse(read('mobile/capacitor.config.json')).ios.contentInset, 'never', 'an inset gives an empty strip under the bar');
});
