import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('v225: only the iPhone app gets the short first screen; the website keeps its card', () => {
  const a = read('components/Auth.tsx');
  assert.ok(a.indexOf('if(!user&&nativeApp())return <AppStart') < a.indexOf('if(!user)return <div className="auth-wrap">'));
  assert.ok(a.indexOf('if(loading)return') < a.indexOf('if(!user&&nativeApp())'), 'after loading, so server and browser agree');
});
test('v225: the first screen does not scroll, creating an account comes first, and the terms are on the step where you agree', () => {
  const s = read('components/AppStart.tsx'), css = read('app/style.css');
  assert.match(css, /\.start\{position:fixed;inset:0/); assert.match(s, /useStill\('teal'\)/);
  assert.ok(s.indexOf("go('new')") < s.indexOf("go('login')")); assert.match(s, /href="\/terms"/); assert.match(s, /href="\/privacy"/);
  assert.match(s, /signInWith\(/); assert.doesNotMatch(s, /signInWithOAuth/);
});
test('v225: in the app the pages run on behind the clock, and the website does not', () => {
  assert.equal(JSON.parse(read('mobile/capacitor.config.json')).ios.contentInset, 'never');
  assert.ok(read('app/layout.tsx').includes("width:'device-width',initialScale:1,"), 'the line that mobile/build-web.mjs changes'); assert.doesNotMatch(read('app/layout.tsx'), /viewportFit/);
  assert.match(read('mobile/src/app.ts'), /classList\.add\('in-app'\)/); assert.match(read('app/style.css'), /\.in-app \.topbar\{height:calc\(56px \+ var\(--sat\)\)/);
  assert.match(read('mobile/ios/App/App/Info.plist'), /<key>UIUserInterfaceStyle<\/key>\s*<string>Light/);
});
