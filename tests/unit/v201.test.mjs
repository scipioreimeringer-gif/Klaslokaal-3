// v201: the iPhone app (mobile/) uses the same pages; on the website nothing changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('the app build still finds every line it changes in its copy of the site', () => {
  const build = read('mobile/build-web.mjs');
  const has = (f, x) => { assert.ok(read(f).includes(x), f + ': ' + x); };
  has('components/Auth.tsx', " if(path==='/'&&!user)return <>{children}</>;\n");
  has('components/Auth.tsx', '  <Link className="auth-home" href="/">{tt("← Naar de homepage")}</Link>\n');
  for (const k of ['contact', 'privacy', 'terms']) for (const x of ['{searchParams}:{searchParams:Promise<{lang?:string}>}', 'const {lang}=await searchParams;', "lang==='nl'||lang==='en'?lang:null"]) has('app/' + k + '/page.tsx', x);
  for (const l of ['nl', 'en']) has('components/LegalPage.tsx', "href={'/'+kind+'?lang=" + l + "'}");
  for (const f of build.match(/'app\/[^']+'/g).map(x => x.slice(1, -1)).filter(x => !x.endsWith('/'))) assert.ok(existsSync(new URL('../../' + f, import.meta.url)), f);
});
test('the server routes accept only the app as another origin', () => {
  const c = read('next.config.mjs');
  assert.match(c, /Access-Control-Allow-Origin', value: 'capacitor:\/\/localhost'/);
  assert.doesNotMatch(c, /Allow-Credentials|value: '\*'/);
});
test('every way of signing in through another company goes through the helper that opens the system browser', () => {
  for (const f of ['components/Auth.tsx', 'components/OtherLogins.tsx', 'components/LinkAccount.tsx']) { assert.match(read(f), /signInWith\(/); assert.doesNotMatch(read(f), /signInWithOAuth/); }
  assert.match(read('lib/supabase.ts'), /nativeApp\(\)\?\{flowType:'pkce'/);
});
test('the app says why it asks for camera, microphone and speech', () => {
  const p = read('mobile/ios/App/App/Info.plist');
  for (const k of ['NSCameraUsageDescription', 'NSMicrophoneUsageDescription', 'NSSpeechRecognitionUsageDescription']) assert.match(p, new RegExp('<key>' + k + '</key>\\s*<string>[^<]{30,}'));
});
test('sending to TestFlight happens only by hand and from main, and the key is never in the code', () => {
  const w = read('.github/workflows/testflight.yml');
  assert.match(w, /^on: workflow_dispatch$/m);
  assert.match(w, /if: github\.ref == 'refs\/heads\/main'/);
  for (const k of ['APPLE_TEAM_ID', 'ASC_ISSUER_ID', 'ASC_KEY_ID', 'ASC_KEY_P8']) assert.ok(w.includes('${{ secrets.' + k + ' }}'), k);
  assert.doesNotMatch(w + read('mobile/ios/ExportOptions.plist'), /BEGIN PRIVATE KEY/);
});
