import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readFileSync} from 'node:fs';
import {SUPABASE_EMULATION} from '../tests/db/emulation.mjs';
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION);
await pg.exec(readFileSync('supabase/test-project/schema-all.sql', 'utf8'));
const seed = readFileSync('supabase/test-project/seed-test-accounts.sql', 'utf8');
let guard = false; try { await pg.exec(seed); } catch (e) { guard = /Create the three test users first/.test(e.message); }
console.log('guard without users:', guard);
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values (gen_random_uuid(),'docent@teachyrooms.test',now()),(gen_random_uuid(),'leerling.nl@teachyrooms.test',now()),(gen_random_uuid(),'leerling.pt@teachyrooms.test',now())`);
const r = await pg.exec(seed); await pg.exec(seed);
console.log(JSON.stringify(r[r.length - 1].rows));
const c = await pg.query(`select (select count(*)::int from public.vocab_items) v, (select count(*)::int from public.student_goal_progress) g, (select count(*)::int from public.students) s`);
console.log('after two runs:', JSON.stringify(c.rows[0]));
