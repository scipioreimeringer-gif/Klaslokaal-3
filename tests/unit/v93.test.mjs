// v93: public homepage, privacy policy, terms and contact — readable without an account (Google OAuth branding review).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('AuthGate lets public pages and the landing page through without a session; private pages stay gated', () => {
  const a = read('components/Auth.tsx');
  assert.match(a, /if\(PUBLIC_PATHS\.includes\(path\)\)return <>\{children\}<\/>;/);
  assert.match(a, /if\(path==='\/'&&!user\)return <>\{children\}<\/>;/);
  assert.match(a, /if\(!user\)return <div className="auth-wrap">/, 'every other page still shows the sign-in card');
  assert.match(read('lib/legal/site.ts'), /PUBLIC_PATHS = \['\/privacy', '\/terms', '\/contact'\]/);
  const home = read('app/page.tsx');
  assert.match(home, /if\(user\)return <AppHome\/>;/);
  assert.match(home, /<Landing\/>/);
  assert.match(read('app/home-client.tsx'), /export default function AppHome\(\)/);
  assert.match(read('app/login/page.tsx'), /r\.replace\('\/'\)/);
});

test('legal pages are server components (content in the HTML for crawlers) with metadata', () => {
  for (const p of ['privacy', 'terms', 'contact']) {
    const s = read(`app/${p}/page.tsx`);
    assert.doesNotMatch(s, /use client/, p);
    assert.match(s, /export const metadata/, p);
    assert.match(s, new RegExp(`kind="${p}"`), p);
  }
  assert.ok(existsSync(path.join(root, 'app/robots.ts')) && existsSync(path.join(root, 'app/sitemap.ts')));
  assert.match(read('app/sitemap.ts'), /'\/privacy','\/terms','\/contact'/);
});

test('landing page: login and sign-up buttons, footer with privacy, terms and contact', () => {
  const l = read('components/Landing.tsx'), f = read('components/PublicSite.tsx');
  assert.match(l, /href="\/login\?nieuw=1"/);
  assert.match(l, /href="\/login"/);
  for (const h of ['/privacy', '/terms', '/contact']) assert.match(f, new RegExp(`href="${h}"`));
  for (const k of ['Interactief klaslokaal', 'Persoonlijke oefeningen', 'AI-lesanalyse', 'Voortgang', 'Huiswerk', 'Agenda']) assert.match(l, new RegExp(k));
});

test('privacy policy: Google sign-in and Calendar described separately, exact scopes, Limited Use statement, both languages', async () => {
  const s = read('lib/legal/privacy.ts');
  const gcal = read('lib/server/gcal.ts');
  for (const scope of ['calendar.calendarlist.readonly', 'calendar.events']) { assert.match(gcal, new RegExp(scope.replace('.', '\\.'))); assert.match(s, new RegExp(scope.replace('.', '\\.'))); }
  assert.match(s, /will adhere to the Google API Services User Data Policy \(\$\{POLICY\}\), including the Limited Use requirements/);
  assert.match(s, /api-services-user-data-policy/);
  assert.match(s, /AES-256-GCM/);
  assert.match(gcal, /aes-256-gcm/, 'the policy claim matches the code');
  for (const id of ['google-signin', 'google-calendar', 'limited-use', 'children', 'rights', 'processors', 'transfers']) {
    assert.equal(s.split(`id: '${id}'`).length - 1, 2, `section ${id} exists in English and Dutch`);
  }
  for (const w of ['Supabase', 'Vercel', 'OpenAI', 'Metered', '12 months', '30 days', 'under 16']) assert.match(s, new RegExp(w));
  assert.match(read('supabase/v28.sql'), /interval '12 months'/, '12-month retention claim matches the schema');
});

test('sign-in card links to the terms and privacy policy; returning users get no landing flash', () => {
  const a = read('components/Auth.tsx');
  assert.match(a, /<Link href="\/terms">/);
  assert.match(a, /<Link href="\/privacy">/);
  const lay = read('app/layout.tsx');
  assert.match(lay, /has-session/);
  assert.match(lay, /suppressHydrationWarning/);
  assert.match(read('app/style.css'), /html\.has-session \.lp\{display:none\}/);
});
