// v174: lesson library — who sees, adds, shares and opens a lesson.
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
await pg.exec(sql('v174.sql')); // twice = safe
const [A, T, T2, U, U2, P] = ['a1', 'a2', 'a3', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000174' + x);
for (const [id, n, role] of [[A, 'adm', 'admin'], [T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [P, 'p', 'pending_teacher']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows);
const rel = async (t, u, n) => (await pg.query(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,$2,$3,$4,'nl') returning id`, [t, n, n + '@x.test', u])).rows[0].id;
const s = await rel(T, U, 's'), s2 = await rel(T2, U2, 's2');
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const add = async (u, no, shared, own = u) => (await q(u, `insert into public.library_items(subject,level,lesson_no,title,pdf_path,pptx_path,shared) values ('nl','A1',$1,' Les ',$2,$3,$4) returning *`, [no, `${own}/${id(no)}.pdf`, `${own}/${id(no)}.pptx`, shared]))[0];
const a = await add(A, 1, true), b = await add(T, 2, false);
const sees = async u => (await q(u, `select lesson_no from public.library_items order by 1`)).map(x => x.lesson_no).join();
const file = async (u, p) => (await q(u, `select public.library_file($1) as y`, [p]))[0].y;
ok(a.title === 'Les' && a.owner_teacher === A, 'title trimmed, owner from the session');
ok(await sees(T) === '1,2' && await sees(T2) === '1' && await sees(A) === '1', 'every teacher sees the shared lessons and the own ones, not those of a colleague (also not the admin)');
ok(await sees(U) === '' && await sees(P) === '' && !await file(U, a.pdf_path) && !await file(P, a.pdf_path), 'a student and a teacher who is not approved yet see nothing');
ok(await fails(() => add(T, 3, true), /security/), 'only the admin shares with every teacher');
ok(await fails(() => q(T, `update public.library_items set shared=true where id=$1`, [b.id]), /security/), '… also not afterwards');
ok(await fails(() => add(U, 4, false), /security/) && await fails(() => add(P, 4, false), /security/), 'only teachers add lessons');
ok(await fails(() => add(T, 5, false, A), /Invalid file/), 'no row for a file of somebody else');
ok(!(await q(T, `update public.library_items set title='x' where id=$1 returning id`, [a.id])).length && !(await q(T, `delete from public.library_items where id=$1 returning id`, [a.id])).length, 'a shared lesson can only be changed by its owner');
const give = (u, st, it) => q(u, `insert into public.library_access(student_id,item_id) values ($1,$2)`, [st, it]);
await give(T, s, a.id); await give(T, s, b.id);
ok(await sees(U) === '1,2' && await sees(U2) === '', 'put ready: only that student sees it');
ok(await file(U, a.pdf_path) && !await file(U, a.pptx_path) && await file(T, a.pptx_path), 'the student opens the PDF, never the PowerPoint with notes');
ok(await fails(() => give(T, s2, a.id), /security/) && await fails(() => give(T2, s2, b.id), /security/) && await fails(() => give(U, s, a.id), /security/), 'only the own student, only lessons you may use, never by the student');
ok((await q(U2, `select * from public.library_access`)).length === 0, 'nobody sees what is ready for somebody else');
await q(A, `update public.library_items set shared=false where id=$1`, [a.id]);
ok(await sees(U) === '2' && !await file(U, a.pdf_path), 'no longer shared: also gone for students of other teachers');
await q(T, `update public.library_items set pdf_path=$2, owner_teacher=$3 where id=$1`, [b.id, `${T}/${id(9)}.pdf`, T2]);
ok((await pg.query(`select owner_teacher from public.library_items where id=$1`, [b.id])).rows[0].owner_teacher === T, 'the owner never changes');
await q(T, `delete from public.library_items where id=$1`, [b.id]);
ok((await pg.query(`select path from public.account_files where bucket='library' order by id`)).rows.map(x => x.path.split('/')[1]).join() === [id(2) + '.pdf', id(9) + '.pdf', id(2) + '.pptx'].join(), 'replaced and deleted files go to the clean-up list');
ok((await pg.query(`select count(*)::int n from public.library_access where item_id=$1`, [b.id])).rows[0].n === 0, 'deleted lesson: also no longer ready for students');
console.log(`v174: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
