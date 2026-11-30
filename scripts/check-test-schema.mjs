import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readFileSync} from 'node:fs';
import {SUPABASE_EMULATION} from '../tests/db/emulation.mjs';
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION);
await pg.exec(readFileSync('supabase/test-project/schema-all.sql', 'utf8'));
const t = await pg.query("select count(*)::int n from information_schema.tables where table_schema='public'");
const g = await pg.query("select subject, count(*)::int n from public.curriculum_goals group by subject order by 1");
console.log('public tables:', t.rows[0].n, '| curriculum:', JSON.stringify(g.rows));
let blocked = false; try { await pg.exec(readFileSync('supabase/test-project/schema-all.sql', 'utf8')); } catch (e) { blocked = /Not an empty database/.test(e.message); }
console.log('second run blocked by guard:', blocked);
