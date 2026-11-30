// Creates a one-time login link for a FICTIONAL test account on the TEST project (accounts cannot receive e-mail).
// Usage: node scripts/test-login-link.mjs docent|nl|pt [preview|local]
// Reads .env.test.local; refuses anything that is not the test project. The link is printed only on this computer.
import {readFileSync} from 'node:fs';
import {createClient} from '@supabase/supabase-js';
const env = Object.fromEntries(readFileSync('.env.test.local', 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const TEST_REF = 'svexuonumxwejyduuodb';
if (!env.TEST_SUPABASE_URL?.includes(TEST_REF)) throw new Error('Refusing: TEST_SUPABASE_URL is not the test project.');
if (!env.TEST_SUPABASE_SECRET_KEY) throw new Error('Fill in TEST_SUPABASE_SECRET_KEY in .env.test.local first.');
const who = {docent: 'docent@teachyrooms.test', nl: 'leerling.nl@teachyrooms.test', pt: 'leerling.pt@teachyrooms.test'}[process.argv[2] || 'docent'];
if (!who) throw new Error('Use: docent | nl | pt');
const target = process.argv[3] === 'local' ? 'http://localhost:3123' : env.TEST_PREVIEW_URL;
const db = createClient(env.TEST_SUPABASE_URL, env.TEST_SUPABASE_SECRET_KEY, {auth: {persistSession: false}});
const {data, error} = await db.auth.admin.generateLink({type: 'magiclink', email: who, options: {redirectTo: target + '/'}});
if (error) throw error;
console.log(`Login link for ${who} (valid once, short time):\n${data.properties.action_link}`);
