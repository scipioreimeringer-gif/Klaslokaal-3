// Checks which Supabase project the protected develop Preview is built with (must be the TEST project).
// Reads TEST_PREVIEW_URL and VERCEL_AUTOMATION_BYPASS_SECRET from .env.test.local; never prints the secret.
// Usage: node scripts/check-preview-db.mjs
import {readFileSync} from 'node:fs';
const env = Object.fromEntries(readFileSync('.env.test.local', 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const TEST_REF = 'svexuonumxwejyduuodb', base = (env.TEST_PREVIEW_URL || '').replace(/\/$/, '');
if (!env.VERCEL_AUTOMATION_BYPASS_SECRET) throw new Error('Fill in VERCEL_AUTOMATION_BYPASS_SECRET in .env.test.local first.');
const headers = {'x-vercel-protection-bypass': env.VERCEL_AUTOMATION_BYPASS_SECRET};
const html = await (await fetch(base + '/', {headers})).text();
if (/<title>Login – Vercel/.test(html)) throw new Error('Still the Vercel login page: the bypass secret is not accepted.');
const chunks = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/[^"' ]+\.js/g)].map(m => m[0]))];
const refs = new Set();
for (const c of chunks) { const js = await (await fetch(base + c, {headers})).text(); for (const m of js.matchAll(/https:\/\/([a-z0-9]{20})\.supabase\.co/g)) refs.add(m[1]); }
if (!refs.size) { console.log(`Checked ${chunks.length} files: no Supabase address found (inconclusive).`); process.exit(2); }
for (const r of refs) console.log(r === TEST_REF ? `OK  Preview uses the TEST project (${r}).` : `!!  Preview uses ANOTHER project (${r.slice(0, 6)}…): rescope the Vercel variables.`);
process.exit([...refs].every(r => r === TEST_REF) ? 0 : 1);
