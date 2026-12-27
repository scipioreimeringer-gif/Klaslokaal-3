// v178: feedback, pronunciation and material per lesson — who reads and writes it.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readdirSync} from 'node:fs';
import {sql, root, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const fails = async (f, re) => { try { await f(); return false; } catch (e) { if (!re.test(e.message)) console.log('    ' + e.message); return re.test(e.message); } };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
const versions = readdirSync(root + '/supabase').filter(f => /^v\d+\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
for (const f of [...MIGRATIONS, ...versions]) await pg.exec(sql(f));
await pg.exec(sql('v178.sql')); // twice = safe
const [A, T, T2, U, U2, P] = ['a1', 'a2', 'a3', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000178' + x);
for (const [id, n, role] of [[A, 'adm', 'admin'], [T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [P, 'p', 'pending_teacher']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows);
const rel = async (t, u, n) => (await pg.query(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,$2,$3,$4,'nl') returning id`, [t, n, n + '@x.test', u])).rows[0].id;
const s = await rel(T, U, 's'), s2 = await rel(T2, U2, 's2');
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const lib = async (u, no) => (await q(u, `insert into public.library_items(subject,level,lesson_no,title,pdf_path) values ('nl','A1',$1,'Les',$2) returning id`, [no, `${u}/${id(no)}.pdf`]))[0].id;
const key = 'day-' + s + '-2026-12-20', share = (u, st, txt, k = key) => q(u, `insert into public.lesson_shares(student_id,lesson_key,feedback) values ($1,$2,$3) on conflict (student_id,lesson_key) do update set feedback=excluded.feedback`, [st, k, txt]);
await share(T, s, 'Goed'); await share(T, s, 'Heel goed');
const read = async u => (await q(u, `select feedback from public.lesson_shares`)).map(x => x.feedback).join();
ok(await read(U) === 'Heel goed' && await read(T) === 'Heel goed', 'the learner and the own teacher read the newest text');
ok(await read(U2) === '' && await read(T2) === '' && await read(A) === '', 'nobody else, also not the admin');
ok(await fails(() => share(U, s, 'x'), /security/) && await fails(() => share(T2, s, 'x'), /security/), 'only the own teacher writes');
ok(!(await q(U, `update public.lesson_shares set feedback='x' returning feedback`)).length && await fails(() => q(T, `delete from public.lesson_shares`), /denied/), 'the learner changes nothing; nobody deletes');
ok(await fails(() => share(T, s, 'x', '<b>'), /check/), 'a strange lesson key is refused');
const mine = await lib(T, 1), other = await lib(T2, 2);
const link = (u, st, it) => q(u, `insert into public.lesson_materials(student_id,lesson_key,item_id) values ($1,$2,$3)`, [st, key, it]), mats = async u => (await q(u, `select 1 from public.lesson_materials m join public.library_items i on i.id=m.item_id`)).length;
ok(await fails(() => link(T, s, mine), /foreign key/), 'material that is not ready for the learner cannot be linked');
await q(T, `insert into public.library_access(student_id,item_id) values ($1,$2)`, [s, mine]); await link(T, s, mine);
ok(await mats(U) === 1 && await mats(U2) === 0 && await mats(T2) === 0, 'only the learner and the own teacher see the material of the lesson');
ok(await fails(() => link(T, s, other), /security/) && await fails(() => link(U, s, mine), /security/), 'not material of a colleague, never by the learner');
ok(!(await q(U, `delete from public.lesson_materials returning item_id`)).length, 'the learner does not remove it');
await q(T, `delete from public.library_access where student_id=$1`, [s]);
ok(await mats(T) === 0, 'no longer ready: also gone from the lesson');
await pg.query(`update public.students set user_id=null where id=$1`, [s]);
ok(await read(U) === '' && await read(T) === 'Heel goed', 'after unlinking the learner no longer reads it, the teacher does');
console.log(`v178: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
