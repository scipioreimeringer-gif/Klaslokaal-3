import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {forget, keep, keptOf} from '../../lib/keep.ts';
const url = f => new URL('../../' + f, import.meta.url), read = f => readFileSync(url(f), 'utf8');
const css = read('app/style.css'), nav = read('components/Nav.tsx');

test('v237: what was kept is forgotten per kind and when somebody else signs in', () => {
  keep('day:a:nl', 1); keep('day:b:nl', 2); keep('fin:x', 3); forget('day:a');
  assert.equal(keptOf('day:a:nl'), undefined); assert.equal(keptOf('day:b:nl'), 2); forget(); assert.equal(keptOf('fin:x'), undefined);
  assert.match(read('components/Auth.tsx'), /last\.current!==\(u\?\.id\|\|''\)\)\{last\.current=u\?\.id\|\|'';forget\(\)\}setUser\(u\)/, 'before the new account is shown');
  assert.match(read('components/DailyRoute.tsx'), /forget\('day:'\+studentId\)/, 'a finished round is not shown as still to do');
});
test('v237: the iPhone draws the logo where the page draws it, and the picture never stays', () => {
  const story = read('mobile/ios/App/App/Base.lproj/LaunchScreen.storyboard'), plugin = JSON.parse(read('mobile/capacitor.config.json')).plugins.SplashScreen;
  assert.match(story, /image="LaunchLogo"/); assert.match(story, /firstAttribute="width" constant="112"/); assert.match(read('components/Splash.tsx'), /width="112" height="112"/);
  assert.match(css, /\.splash-logo\{height:112px;margin-top:-56px\}/);
  const c = [...story.matchAll(/(?:red|green|blue)="([\d.]+)"/g)].map(m => Math.round(m[1] * 255).toString(16)).join(''); assert.equal(c, 'ddf4ef'); assert.match(css, /z-index:1000;background:#ddf4ef/);
  for (const n of [1, 2, 3]) assert.ok(existsSync(url(`mobile/ios/App/App/Assets.xcassets/LaunchLogo.imageset/logo-${n}x.png`)));
  assert.match(read('mobile/src/app.ts'), /SplashScreen\.hide\(\)/); assert.ok(plugin.launchShowDuration <= 5000); assert.notEqual(plugin.launchAutoHide, false, 'leaves by itself when the page does not take over');
});
test('v237: the menu stays while the page changes; the classroom and the public pages keep out of it', () => {
  assert.match(read('app/layout.tsx'), /<AuthGate><NavHost>\{children\}<\/NavHost><\/AuthGate>/);
  const hosted = new RegExp(/HOSTED=\/(.+)\/;/.exec(nav)[1]);
  for (const p of ['/', '/agenda', '/oefenen/dagelijks', '/leerlingen', '/account']) assert.ok(hosted.test(p), p);
  for (const p of ['/klaslokaal/live', '/uitnodiging', '/login', '/privacy', '/koppelen', '/agendas']) assert.ok(!hosted.test(p), p);
});
test('v237: nothing moves for who asked the phone for less motion', () => {
  const part = css.slice(css.indexOf('/* v237: the opening')); let depth = 0, still = '';
  for (const bit of part.split(/(@media\(prefers-reduced-motion:no-preference\)\{|\{|\})/)) { if (bit.startsWith('@media(prefers')) { depth = 1; continue; } if (depth) { if (bit.endsWith('{')) depth++; else if (bit === '}') depth--; continue; } still += bit; }
  assert.doesNotMatch(still, /animation/);
});
