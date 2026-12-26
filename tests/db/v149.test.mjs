// v149: notifications and chat — who gets a message, who can read what, and what nobody can forge.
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
await pg.exec(sql('v149.sql')); // twice = safe
const [T, T2, U, U2, A] = ['a1', 'a2', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000149' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [A, 'adm', 'admin']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const rows = async (t, p = []) => (await pg.query(t, p)).rows, one = async (t, p) => (await rows(t, p))[0];
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows);
const s = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S','s@x.test',$2,'nl') returning id`, [T, U])).id;
const s2 = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S2','s2@x.test',$2,'nl') returning id`, [T2, U2])).id;

// notifications
const notes = u => q(u, `select kind, data, read_at from public.notifications order by created_at, kind`);
const plan = (n, series = null) => q(T, `insert into public.lessons(student_id,teacher_id,starts_at,ends_at,series_id) select $1,$2,now()+make_interval(days=>g),now()+make_interval(days=>g,mins=>50),$4 from generate_series(1,$3) g returning id`, [s, T, n, series]);
const ser = '00000000-0000-4000-8000-000000000149';
await plan(3, ser);
let n = await notes(U);
ok(n.length === 1 && n[0].kind === 'lesson_planned' && n[0].data.count === 3 && !(await notes(T)).length, 'a series = one notification for the student, none for the teacher who planned it');
const id = (await one(`select id from public.lessons order by starts_at limit 1`)).id;
await q(T, `update public.lessons set starts_at=starts_at+interval '2 hours', ends_at=ends_at+interval '2 hours' where id=$1`, [id]);
ok((await notes(U)).some(x => x.kind === 'lesson_moved' && x.data.from && x.data.from !== x.data.starts_at), 'moved: old and new time');
await q(T, `update public.lessons set title='x' where id=$1`, [id]); ok((await notes(U)).length === 2, 'another change is no news');
await q(T, `update public.lessons set status='cancelled' where series_id=$1`, [ser]);
ok((await notes(U)).filter(x => x.kind === 'lesson_cancelled').map(x => x.data.count).join() === '3', 'cancelled series = one notification');
await pg.query(`insert into public.lessons(student_id,teacher_id,starts_at,ends_at,created_by) values ($1,$2,now()+interval '9 days',now()+interval '9 days 1 hour',$2)`, [s, T]);
await pg.query(`update public.lessons set status='cancelled' where starts_at>now()+interval '8 days'`);
ok((await notes(T)).map(x => x.kind).join() === 'lesson_planned,lesson_cancelled', 'cancelled from outside (website, Google): the teacher hears it too');
await pg.query(`insert into public.lessons(student_id,teacher_id,starts_at,ends_at,created_by) values ($1,$2,now()-interval '9 days',now()-interval '9 days'+interval '1 hour',$2)`, [s, T]);
ok((await notes(T)).length === 2, 'nothing about lessons in the past');
const hw = (await rows(`insert into public.assignments(student_id,title,instructions,published_at) values ($1,'Werkwoorden','x',now()) returning id`, [s]))[0].id;
const draft = (await rows(`insert into public.assignments(student_id,title,instructions) values ($1,'Concept','x') returning id`, [s]))[0].id;
await q(U, `insert into public.homework_submissions(assignment_id,student_user_id,answer) values ($1,$2,'a')`, [hw, U]);
const sub = (await one(`select id from public.homework_submissions`)).id;
await q(T, `select public.save_homework_review($1,'d','Goed',true)`, [sub]);
ok((await notes(U)).some(x => x.kind === 'homework_feedback' && x.data.title === 'Werkwoorden'), 'homework feedback: the student hears it');
ok(!(await notes(U2)).length && !(await notes(T2)).length && !(await notes(A)).length, 'nobody else sees notifications');
ok(await fails(() => q(U2, `insert into public.notifications(user_id,kind) values ($1,'lesson_cancelled')`, [U]), /denied|security/), 'nobody can forge a notification');
ok(await fails(() => q(U2, `select public.notify_person($1,$2,'lesson_cancelled',null,'{}')`, [U, s]), /denied/), '… also not through the function');
await q(U, `select public.notifications_read()`);
ok((await notes(U)).every(x => x.read_at) && (await notes(T)).every(x => !x.read_at), 'read: only my own');

// chat
const send = (u, sid, o) => q(u, `insert into public.chat_messages(student_id,body,file_path,file_name,assignment_id,sender_id,from_teacher,created_at,read_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
  [sid, o.body || '', o.file || null, o.file ? 'a.pdf' : null, o.hw || null, o.sender || u, o.ft ?? false, o.at || new Date().toISOString(), o.read || null]);
const over = async (u, sid = s) => (await q(u, `select * from public.chat_overview()`)).find(x => x.student_id === sid);
await send(T, s, {body: ' Hoi! '}); await send(U, s, {body: 'Hallo', ft: true, sender: T, at: '2000-01-01', read: '2000-01-01'});
let m = await rows(`select * from public.chat_messages order by from_teacher desc`);
ok(m[0].body === 'Hoi!' && m[0].from_teacher && !m[1].from_teacher && m[1].sender_id === U && !m[1].read_at && m[1].created_at.getFullYear() > 2000, 'sender, side and time come from the server');
ok((await over(T)).unread === 1 && (await over(U)).unread === 1 && (await over(T)).last_body === 'Hallo' && !(await over(T)).last_mine, 'overview: last message and unread');
await q(T, `select public.chat_read($1)`, [s]); ok((await over(T)).unread === 0 && (await over(U)).unread === 1, 'reading counts for the reader only');
for (const [u, w] of [[T2, 'another teacher'], [U2, 'another student'], [A, 'an admin']]) {
  ok(!(await q(u, `select 1 from public.chat_messages where student_id=$1`, [s])).length && !(await over(u)), w + ' reads nothing');
  ok(await fails(() => send(u, s, {body: 'x'}), /security/) && await fails(() => q(u, `select public.chat_read($1)`, [s]), /Not authorized/), w + ' cannot send or mark as read');
}
ok(await fails(() => send(T, s, {body: '  '}), /Empty/), 'no empty message');
await send(T, s, {hw}); ok((await over(U)).last_homework, 'the teacher shares homework');
ok(await fails(() => send(T, s, {hw: draft}), /Invalid homework/) && await fails(() => send(T2, s2, {hw}), /Invalid homework/) && await fails(() => send(U, s, {hw}), /Invalid homework/), 'no drafts, not of another student, not by the student');
const f = '11111111-1111-4111-8111-111111111111', path = (sid, u) => `${sid}/${u}/${f}.pdf`;
const up = (u, p) => q(u, `insert into storage.objects(bucket_id,name) values ('chat-files',$1)`, [p]);
await up(U, path(s, U)); await send(U, s, {file: path(s, U)});
const files = u => q(u, `select 1 from storage.objects where bucket_id='chat-files'`).then(r => r.length);
ok(await files(T) === 1 && await files(U) === 1 && !await files(T2) && !await files(U2) && !await files(A), 'a file: only teacher and student');
ok(await fails(() => up(U2, path(s, U2)), /security/) && await fails(() => up(U, path(s, T)), /security/) && await fails(() => up(U, `${s}/${U}/x.html/../${f}.pdf`), /security/), 'no files in another conversation, name or odd path');
ok(await fails(() => send(U, s, {file: path(s2, U2)}), /Invalid file/), 'a message cannot point at a file of another conversation');
await q(T, `delete from storage.objects where bucket_id='chat-files'`); await q(T, `delete from public.chat_messages where student_id=$1 and not from_teacher`, [s]);
ok(await files(T) === 1 && (await rows(`select 1 from public.chat_messages where not from_teacher`)).length === 2, 'only my own messages and files can be deleted');
await q(U, `delete from public.chat_messages where file_path is not null`); ok((await rows(`select 1 from public.chat_messages where file_path is not null`)).length === 0, 'my own message: yes');
ok(await fails(() => q(U, `update public.chat_messages set body='anders'`), /denied/), 'messages are never changed');
await q(T, `delete from public.assignments where id=$1`, [hw]); ok((await rows(`select 1 from public.chat_messages`)).length === 3, 'shared homework can still be deleted');
await pg.query(`delete from public.students where id=$1`, [s]); ok(!(await rows(`select 1 from public.chat_messages`)).length, 'student deleted → conversation gone');
console.log(`v149: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
