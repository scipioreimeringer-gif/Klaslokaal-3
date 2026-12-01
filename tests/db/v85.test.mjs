// v85: client_errors — users only add own reports; only an admin reads/deletes; old reports are trimmed.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION);
for (const f of MIGRATIONS) await pg.exec(sql(f));
await pg.exec(sql('v85.sql')); await pg.exec(sql('v85.sql'));
ok(true, 'v85 runs twice (idempotent)');
const A = '00000000-0000-0000-0000-0000000000e1', T = '00000000-0000-0000-0000-0000000000e2', U = '00000000-0000-0000-0000-0000000000e3';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${A}','a@x.nl',now()),('${T}','t@x.nl',now()),('${U}','u@x.nl',now());
  insert into public.profiles(id,email,role) values ('${A}','a@x.nl','admin'),('${T}','t@x.nl','teacher'),('${U}','u@x.nl','student') on conflict (id) do update set role=excluded.role;`);
const q = (uid, text, params = []) => as(pg, uid, () => pg.query(text, params));
const tries = async (uid, text, params) => { try { const r = await q(uid, text, params); return r.affectedRows ?? r.rows.length ?? 1; } catch { return -1; } };

ok(await tries(U, `insert into public.client_errors(message,path,source) values ('TypeError: x is undefined','/oefenen','app')`) === 1, 'a student adds an own report');
ok(await tries(T, `insert into public.client_errors(message,source) values ('peer error','classroom')`) === 1, 'a teacher too (classroom)');
ok(await tries(T, `insert into public.client_errors(user_id,message) values ($1,'forged')`, [U]) === -1, 'nobody can add a report in someone else\'s name');
ok(await tries(U, `insert into public.client_errors(message,source) values ('x','other')`) === -1, 'source is checked');
ok(await tries(U, `insert into public.client_errors(message) values ($1)`, ['x'.repeat(501)]) === -1, 'message length is limited');
ok((await q(U, `select * from public.client_errors`)).rows.length === 0, 'a student cannot read reports (not even own)');
ok((await q(T, `select * from public.client_errors`)).rows.length === 0, 'a teacher cannot read reports');
ok((await q(A, `select * from public.client_errors`)).rows.length === 2, 'the admin reads all reports');
ok(await tries(T, `delete from public.client_errors`) === 0, 'a teacher cannot delete');
await pg.exec(`update public.client_errors set created_at = now() - interval '40 days' where source='classroom'`);
await q(U, `insert into public.client_errors(message) values ('new one')`);
ok((await q(A, `select * from public.client_errors where source='classroom'`)).rows.length === 0, 'reports older than 30 days are trimmed on insert');
ok(await tries(A, `delete from public.client_errors`) === 2, 'the admin can clear the list');

console.log(`\n${passes} passed, ${failures} failed`);
if (failures) process.exit(1);
