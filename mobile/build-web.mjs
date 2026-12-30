// Builds the pages of the website into mobile/www, so that the app has them itself (Apple refuses an app that only shows a website).
// Works on a copy; the website's own files are not changed. Needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
import {cpSync, existsSync, globSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), copy = path.join(here, '.web'), out = path.join(here, 'www');
for (const k of ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY']) if (!process.env[k]) { console.error(k + ' ontbreekt'); process.exit(1); }
rmSync(copy, {recursive: true, force: true}); mkdirSync(copy);
for (const f of ['app', 'components', 'lib', 'public', 'types', 'package.json', 'tsconfig.json', 'next-env.d.ts']) if (existsSync(path.join(root, f))) cpSync(path.join(root, f), path.join(copy, f), {recursive: true});
// what runs on the server or is only for search engines and administration stays on the website
for (const f of ['app/api', 'app/beheer', 'app/robots.ts', 'app/sitemap.ts', 'app/manifest.ts']) rmSync(path.join(copy, f), {recursive: true, force: true});
symlinkSync(path.join(root, 'node_modules'), path.join(copy, 'node_modules'), 'junction');
const edit = (f, from, to) => { const p = path.join(copy, f), s = readFileSync(p, 'utf8'); if (!s.includes(from)) throw new Error(f + ': "' + from + '" niet gevonden'); writeFileSync(p, s.replace(from, to)); };
// no visitors' page about Lingavio in the app: signed out, it starts with signing in
edit('components/Auth.tsx', " if(path==='/'&&!user)return <>{children}</>;\n", '');
edit('components/Auth.tsx', '  <Link className="auth-home" href="/">{tt("← Naar de homepage")}</Link>\n', '');
// v225: the pages fill the whole screen, also behind the clock and the home bar (style.css: .in-app)
edit('app/layout.tsx', "width:'device-width',initialScale:1,", "width:'device-width',initialScale:1,viewportFit:'cover',");
// these three read ?lang= on the server; in the app they follow the chosen language
for (const k of ['contact', 'privacy', 'terms']) {
  edit('app/' + k + '/page.tsx', '{searchParams}:{searchParams:Promise<{lang?:string}>}', '');
  edit('app/' + k + '/page.tsx', 'const {lang}=await searchParams;', '');
  edit('app/' + k + '/page.tsx', "lang==='nl'||lang==='en'?lang:null", 'null');
}
edit('components/LegalPage.tsx', "href={'/'+kind+'?lang=nl'}", "href={'https://www.lingavio.com/'+kind+'?lang=nl'}");
edit('components/LegalPage.tsx', "href={'/'+kind+'?lang=en'}", "href={'https://www.lingavio.com/'+kind+'?lang=en'}");
writeFileSync(path.join(copy, 'next.config.mjs'), `export default {output: 'export', outputFileTracingRoot: import.meta.dirname, images: {unoptimized: true}, eslint: {ignoreDuringBuilds: true}, env: {NEXT_PUBLIC_BUILD_SHA: ${JSON.stringify((process.env.GITHUB_SHA || 'app').slice(0, 7))}, NEXT_PUBLIC_BUILD_REF: 'app', NEXT_PUBLIC_BUILD_ENV: 'production'}};\n`);
await build({entryPoints: [path.join(here, 'src/app.ts')], bundle: true, minify: true, format: 'iife', target: 'safari16', outfile: path.join(copy, 'public/native-app.js')});
// Google Fonts now and then answers in a form that next/font cannot read; asking again helps
for (let n = 1; ; n++) {
  try { execFileSync(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'build'], {cwd: copy, stdio: 'inherit', env: {...process.env, NEXT_TELEMETRY_DISABLED: '1'}}); break; }
  catch (e) { if (n === 3) throw e; console.warn('Bouwen mislukt, poging ' + (n + 1)); }
}
// before every other script: the pages look for window.LingavioApp when they start
for (const f of globSync('**/*.html', {cwd: path.join(copy, 'out')}).filter(x => !x.startsWith('legacy'))) edit('out/' + f, '<head>', '<head><script src="/native-app.js"></script>');
rmSync(out, {recursive: true, force: true}); cpSync(path.join(copy, 'out'), out, {recursive: true}); rmSync(copy, {recursive: true, force: true});
console.log('Klaar: mobile/www');
