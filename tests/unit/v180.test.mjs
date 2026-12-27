// v180: every practice and progress screen exists once; old links still lead somewhere.
import test from 'node:test'; import assert from 'node:assert/strict'; import {existsSync, readFileSync} from 'node:fs';
import config from '../../next.config.mjs';
const url = f => new URL('../../' + f, import.meta.url), read = f => readFileSync(url(f), 'utf8');
test('old links to the removed tabs and page are sent on', async () => {
  const r = await config.redirects(), to = tab => r.find(x => x.source === '/mijn-profiel' && x.has[0].value === tab)?.destination;
  assert.equal(to('voortgang'), '/voortgang'); assert.equal(to('oefenen'), '/oefenen'); assert.equal(to('doelen'), '/voortgang?tab=leerlijn'); assert.ok(r.every(x => !x.permanent));
  assert.equal(r.find(x => x.source === '/tools').destination, '/leerlijnen'); assert.ok(!existsSync(url('app/tools/page.tsx'))); assert.doesNotMatch(read('components/Nav.tsx'), /\/tools/);
});
test('two teachers for one language: the learner chooses, on the language page, Oefenen and Voortgang', () => {
  for (const p of ['oefenen', 'voortgang']) assert.match(read(`app/${p}/page.tsx`), new RegExp(`<TeacherTabs card=\\{card\\} current=\\{rel\\}[^>]*id=>router\\.push\\('/${p}\\?student='`));
  assert.match(read('app/voortgang/page.tsx'), /pickRelation\(card,wanted\)/); assert.match(read('components/Languages.tsx'), /<TeacherTabs card=\{card\} current=\{current\}/);
});
test('"Meer" is reachable on every screen width and is not cut off', () => {
  const css = read('app/style.css'); assert.match(css, /\.compact-ws \.tabs\.tabs44 \.tabs-more\{display:inline-flex\}/); assert.match(css, /@media\(min-width:641px\)\{\.compact-ws \.tabs\.tabs44\{overflow:visible/);
});
