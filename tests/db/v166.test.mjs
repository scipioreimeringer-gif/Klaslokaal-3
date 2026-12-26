// v166: deleting an account — who may, what goes, what the other person keeps, and that nothing half-done can remain.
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
await pg.exec(sql('v166.sql')); // twice = safe
const [T, T2, U, U2, A] = ['a1', 'a2', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000166' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [A, 'adm', 'admin']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,full_name,role) values ($1,$2,$3,$4) on conflict (id) do update set role=excluded.role, full_name=excluded.full_name`, [id, n + '@x.test', 'Naam ' + n, role]);
}
const rows = async (t, p = []) => (await pg.query(t, p)).rows, one = async (t, p) => (await rows(t, p))[0], num = async (t, p) => Number((await one(`select count(*) n from ${t}`, p)).n);
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows);
const stu = async (t, u, n) => (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject,notes,canvas_data) values ($1,$2,$3,$4,'nl','geheim','canvas') returning id`, [t, n, n + '@x.test', u])).id;
const s = await stu(T, U, 's'), sT2 = await stu(T2, U, 's'), other = await stu(T, U2, 's2');
const lesson = async (t, st, days, extra = {}) => (await one(`insert into public.lessons(student_id,teacher_id,starts_at,ends_at,created_by,title,status,price_cents,currency,payment_status,payment_confirmed_by)
  values ($1,$2,now()+make_interval(days=>$3),now()+make_interval(days=>$3,mins=>50),$4,'Les met S',$5,2500,'EUR',$6,$7) returning id`, [st, t, days, extra.by || t, extra.status || 'scheduled', extra.pay || 'open', extra.pay === 'paid' ? t : null])).id;
const past = await lesson(T, s, -5, {status: 'completed', pay: 'paid'}), next = await lesson(T, s, 5, {by: U}), keep = await lesson(T, other, 6), t2next = await lesson(T2, sT2, 7);
await pg.query(`insert into public.payment_records(student_id,amount_cents,currency,note,created_by) values ($1,2500,'EUR','van S',$2)`, [s, T]);
await pg.query(`insert into public.lesson_teacher_notes(lesson_id,notes) values ($1,'over S'),($2,'over S2')`, [past, keep]);
const hw = async (st, u, f) => { const a = (await one(`insert into public.assignments(student_id,title,instructions,published_at) values ($1,'H','x',now()) returning id`, [st])).id; await pg.query(`insert into public.homework_submissions(assignment_id,student_user_id,answer,file_path) values ($1,$2,'antwoord',$3)`, [a, u, f]); };
await hw(s, U, U + '/a.pdf'); await hw(other, U2, U2 + '/b.pdf'); await hw(sT2, U, null);
const rec = async (st, by) => pg.query(`insert into public.lesson_recordings(student_id,storage_path,mime_type,size_bytes,duration_seconds,teacher_consent_at,student_consent_at,created_by,lesson_date) values ($1::uuid,$1::text||'/2026-11-22-'||gen_random_uuid()::text||'.webm','audio/webm',1,60,now(),now(),$2,'2026-11-22')`, [st, by]);
await rec(s, T); await rec(other, T);
await pg.query(`insert into public.vocab_items(student_id,term,translation) values ($1,'huis','house'),($2,'boom','tree')`, [s, other]).catch(e => console.log('    vocab: ' + e.message));
const del = (who, target, confirm) => q(who, `select public.delete_account($1,$2) r`, [target, confirm]);

console.log('\n=== who may ===');
for (const [who, target, m] of [[U, U2, 'a learner cannot delete another'], [T, U, 'a teacher cannot delete a student\'s account'], [U, T, 'a learner cannot delete the teacher'], [null, U, 'not signed in']])
  ok(await fails(() => del(who, target, 's@x.test'), /Not authorized|permission denied/), m);
ok(await fails(() => q(T, `select public.account_delete_preview($1)`, [U]), /Not authorized/), 'nor look what is in there');
ok(await fails(() => q(T, `select * from public.admin_accounts('')`), /Not authorized/), 'the list is for the admin only');
ok(await fails(() => q(U, `select * from public.account_files`), /permission denied/), 'the file queue is for the server only');
ok(await fails(() => del(A, A, 'adm@x.test'), /ACCOUNT_IS_ADMIN/), 'the admin account is protected');
ok(await fails(() => del(U, U, 'iemand@x.test'), /ACCOUNT_CONFIRM/) && await fails(() => del(U, U, null), /ACCOUNT_CONFIRM/), 'the right address must be typed');
ok(await num('auth.users') === 5 && await num('public.lessons') === 4 && await num('public.account_files') === 0, 'nothing has changed yet');

console.log('\n=== a learner leaves ===');
const p = (await q(U, `select public.account_delete_preview($1) r`, [U]))[0].r;
ok(p.email === 's@x.test' && p.teachers === 2 && p.planned === 2 && p.students === 0, 'shown first: two teachers, two planned lessons');
// an old overlap in the agenda may not block it
await pg.exec(`alter table public.lessons disable trigger user`); await lesson(T, other, -5, {status: 'completed'}); await pg.exec(`alter table public.lessons enable trigger user`);
const res = (await del(U, U, ' S@X.test '))[0].r;
ok(res.teachers.length === 2 && await num(`auth.users where id='${U}'`) === 0 && await num(`public.profiles where id='${U}'`) === 0, 'the account and the profile are gone');
const st = await one(`select * from public.students where id=$1`, [s]);
ok(st.user_id === null && st.name === 'Verwijderde leerling' && !st.email.includes('x.test') && st.notes === '' && st.canvas_data === null && st.archived_at, 'the teacher keeps an archived row without a name');
const l1 = await one(`select * from public.lessons where id=$1`, [past]), l2 = await one(`select * from public.lessons where id=$1`, [next]);
ok(l1.status === 'completed' && l1.payment_status === 'paid' && l1.price_cents === 2500 && l1.title === null, 'a given lesson and its payment stay, without the title');
ok(l2.status === 'cancelled' && l2.created_by === T && (await one(`select status from public.lessons where id=$1`, [t2next])).status === 'cancelled', 'planned lessons are cancelled, with both teachers');
ok(await num(`public.payment_records where student_id='${s}' and amount_cents=2500 and note is null`) === 1, 'the payment stays, the note goes');
const left = []; for (const r of await rows(`select conrelid::regclass::text t, a.attname c from pg_constraint k join pg_attribute a on a.attrelid=k.conrelid and a.attnum=k.conkey[1] where contype='f' and confrelid='public.students'::regclass`))
  if (!/^(lessons|payment_records|lesson_packages|notifications)$/.test(r.t) && await num(`${r.t} where ${r.c} = any(array['${s}','${sT2}']::uuid[])`)) left.push(r.t);
ok(!left.length, 'nothing personal left in any other table ' + left);
ok(await num(`public.lesson_teacher_notes where lesson_id='${past}'`) === 0, 'notes about the lesson are gone');
ok(await num(`public.account_files where path='${U}/'`) === 2 && await num(`public.account_files where path='${s}/'`) === 3, 'files are queued for the server');
ok(await num(`public.homework_submissions where student_user_id='${U2}'`) === 1 && await num(`public.lesson_recordings where student_id='${other}'`) === 1 && (await one(`select status,title from public.lessons where id=$1`, [keep])).title === 'Les met S' && await num(`public.lesson_teacher_notes where lesson_id='${keep}'`) === 1, 'the other student is untouched');

console.log('\n=== the admin deletes a teacher ===');
await pg.query(`insert into public.calendar_connections(teacher_id,google_email,refresh_token_enc,calendar_id) values ($1,'g@x.test','v1:X','c')`, [T]);
await pg.query(`insert into public.calendar_links(lesson_id,teacher_id,event_id) values ($1,$2,'ev1')`, [keep, T]);
await pg.query(`update public.lessons set payment_confirmed_by=$1 where id=$2`, [T, t2next]);
ok((await q(A, `select * from public.admin_accounts('NAAM T')`)).map(x => x.email).sort().join() === 't2@x.test,t@x.test', 'search by name');
const pt = (await q(A, `select public.account_delete_preview($1) r`, [T]))[0].r; ok(pt.students === 2 && pt.taught >= 2, 'shown first: the students and lessons');
await del(A, T, 't@x.test');
ok(await num(`auth.users where id='${T}'`) === 0 && await num(`public.students where teacher_id='${T}'`) === 0 && await num(`public.lessons where teacher_id='${T}'`) === 0, 'the teacher and the teaching side are gone');
ok(await num(`public.calendar_connections where teacher_id='${T}'`) === 0 && await num(`public.calendar_outbox where teacher_id='${T}'`) === 0, 'and the calendar connection');
ok(await num(`auth.users where id='${U2}'`) === 1 && await num(`public.profiles where id='${U2}'`) === 1, 'the learner keeps the own account');
ok(await num(`public.account_files where bucket='homework' and path='${U2}/b.pdf'`) === 1 && await num(`public.account_files where path='${U2}/'`) === 0, 'only the files handed in with this teacher');
ok(await num(`public.lessons where id='${t2next}' and payment_confirmed_by is null`) === 1, 'another teacher\'s lesson stays');
ok(await fails(() => del(A, T, 't@x.test'), /ACCOUNT_GONE/), 'twice is no problem');

console.log('\n=== all or nothing ===');
await pg.exec(`create table public.zz_block(id int, by_id uuid not null references auth.users(id)); insert into public.zz_block values (1,'${U2}')`);
const files = await num('public.account_files');
ok(await fails(() => del(U2, U2, 's2@x.test'), /violates foreign key/) && await num(`auth.users where id='${U2}'`) === 1 && await num('public.account_files') === files, 'an unknown link stops everything');
console.log(`\n${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
