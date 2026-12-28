// v200: the learner's choice about AI is asked before every AI call; report and block; sign-in for the App Store.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync, readdirSync} from 'node:fs'; import path from 'node:path';
const read = f => readFileSync(f, 'utf8'), walk = d => readdirSync(d, {withFileTypes: true}).flatMap(x => x.isDirectory() ? walk(path.join(d, x.name)) : [path.join(d, x.name)]);
test('every route that limits AI also names the learner, except translating a loose word', () => {
  const calls = walk('app/api').filter(f => f.endsWith('route.ts')).flatMap(f => [...read(f).matchAll(/enforceLimit\(([^)]*)\)/g)].map(m => [f.split(path.sep).join('/'), m[1]]));
  assert.ok(calls.length > 14);
  assert.deepEqual(calls.filter(([, a]) => !/student\.id|student_id/.test(a)).map(c => c[0]).sort(), ['app/api/ai/analyze/route.ts', 'app/api/ai/translate/route.ts']);
});
test('the choice comes before the limit; a recording has its own consent; an unknown error means no AI', () => {
  const ai = read('lib/server/ai.ts'), f = ai.slice(ai.indexOf('export async function enforceLimit'));
  assert.ok(f.indexOf('aiBlocked(') < f.indexOf('usageToday(')); assert.match(f, /kind !== 'analysis'/); assert.match(ai, /PGRST202/);
});
test('stored word meanings stay visible without AI', () => assert.match(read('app/api/vocab/gloss/route.ts'), /!todo\.length \|\| await aiBlocked/));
test('nothing is chosen in advance and a lesson never waits', () => {
  assert.match(read('components/PrivacyChoices.tsx'), /start\?start\.ai:null/); assert.match(read('components/Auth.tsx'), /mode==='student'&&!path\.startsWith\('\/klaslokaal'\)\)return <ChoicesGate/);
});
test('Apple only when it is set up; the password form only on request and without sign-up', () => {
  const o = read('components/OtherLogins.tsx'); assert.match(o, /NEXT_PUBLIC_APPLE_LOGIN==='1'&&/); assert.match(o, /has\('wachtwoord'\)/); assert.doesNotMatch(o, /signUp/);
});
