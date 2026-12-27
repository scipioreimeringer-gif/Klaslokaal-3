// v173: a notification for every new thing, never two for the same thing, read only when its own content was opened,
// and reading never changes the work itself.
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
for (const f of [...MIGRATIONS, ...versions.filter(f => parseInt(f.slice(1)) < 173)]) await pg.exec(sql(f));
const [T, T2, U, U2, A] = ['a1', 'a2', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000173' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [A, 'adm', 'admin']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const rows = async (t, p = []) => (await pg.query(t, p)).rows, one = async (t, p) => (await rows(t, p))[0];
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows);
const student = (t, n, u) => one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,$2,$3,$4,'nl') returning id`, [t, n, n + '@x.test', u]).then(r => r.id);
const s = await student(T, 'S', U), s2 = await student(T, 'S2', U2);
await pg.query(`insert into public.assignments(student_id,title,instructions,published_at) values ($1,'Oud','x',now())`, [s]);
const snap = async () => JSON.stringify([await rows(`select * from public.notifications`), await rows(`select * from public.assignments`), await rows(`select * from public.vocab_items`)]), before = await snap();
for (let i = 0; i < 2; i++) { const r = await pg.exec(sql('v173.sql')); ok(r.at(-1).rows[0].klaar === true, 'migration says klaar' + (i ? ' (twice = safe)' : '')); }
ok(await snap() === before, 'nothing that exists changes; no notifications about the past');

const notes = (u, k, unread = false) => q(u, `select *, created_at::text as at from public.notifications where kind = $1 ${unread ? 'and read_at is null' : ''} order by created_at`, [k]);
const seen = (u, st, kinds, ref = null, until = null, match = null) => q(u, `select * from public.notifications_seen($1,$2,$3,$4,$5)`, [st, kinds, ref, until, match && JSON.stringify(match)]);
const give = async (st, title, pub, ex = {items: []}) => { await q(T, `insert into public.assignments(student_id,title,instructions,published_at,exercises) values ($1,$2,'x',$3,$4)`, [st, title, pub ? new Date().toISOString() : null, JSON.stringify(ex)]); return (await one(`select id from public.assignments where student_id=$1 and title=$2`, [st, title])).id; };

// new homework
const hw = await give(s, 'Huiswerk op maat', true, {items: [], sections: [{topic: 'Inversie'}]}), hwB = await give(s, 'Werkwoorden', true), concept = await give(s, 'Concept', false);
let n = await notes(U, 'homework_new');
ok(n.length === 2 && n.some(x => x.ref_id === hw && x.data.topics[0] === 'Inversie') && n.every(x => x.student_id === s), 'homework sent: a notification that points at that homework; a concept: none');
ok(!(await notes(T, 'homework_new')).length && !(await notes(U2, 'homework_new')).length, 'not for the teacher who sent it, not for another student');
await q(T, `update public.assignments set published_at=now() where id=$1`, [concept]); await q(T, `update public.assignments set due_at=now()+interval '3 days', title='Vraagzinnen' where id=$1`, [concept]); await q(T, `update public.assignments set published_at=now() where id=$1`, [concept]);
ok((await notes(U, 'homework_new')).filter(x => x.ref_id === concept).length === 1, 'concept sent later: one; changing or sending again: no second one');
// seeing
ok(!(await seen(U2, s, ['homework_new'], hw)).length && !(await seen(T, s, ['homework_new'], hw)).length && (await notes(U, 'homework_new', true)).length === 3, 'nobody marks a notification of somebody else');
const work = async () => JSON.stringify([await rows(`select id,published_at,due_at from public.assignments order by id`), await rows(`select * from public.homework_submissions order by id`), await rows(`select * from public.homework_progress`), await rows(`select id,read_at from public.chat_messages order by id`)]), w0 = await work();
ok((await seen(U, s, ['homework_new', 'homework_feedback'], hw)).length === 1 && (await notes(U, 'homework_new', true)).map(x => x.ref_id).sort().join() === [hwB, concept].sort().join(), 'homework opened: only the notification of that homework is read');
ok(await work() === w0, '… the homework is not made, started or marked by that');
ok(!(await seen(U, s, ['homework_new'])).length, 'without saying which content nothing is marked');
ok(await fails(() => q(U, `update public.notifications set read_at=null`), /denied/) && await fails(() => q(U, `delete from public.notifications`), /denied/), 'a read notification cannot be made unread or be removed');

// handing in, two students at the same time
const hw2 = await give(s2, 'Werkwoorden', true), hand = (u, a) => q(u, `insert into public.homework_submissions(assignment_id,student_user_id,answer) values ($1,$2,'a') returning id, submitted_at::text as at`, [a, u]).then(r => r[0]);
await hand(U, hw); const h2 = await hand(U2, hw2), h1 = await hand(U, hw);
n = await notes(T, 'homework_done', true); ok(n.length === 2 && new Set(n.map(x => x.student_id)).size === 2, 'two students hand in: one each; handing in twice: still one');
ok(!(await seen(T, s, ['homework_done'], hw, '2020-01-01')).length, 'what was handed in after the page was loaded stays unread');
await seen(T, s, ['homework_done'], hw, h1.at); n = await notes(T, 'homework_done', true); ok(n.length === 1 && n[0].student_id === s2, 'the teacher looks at one student: the other one stays unread');
ok((await one(`select feedback_published_at x from public.homework_submissions where id=$1`, [h1.id])).x === null, '… and looking is not marking');
await hand(U, hw); ok((await notes(T, 'homework_done', true)).some(x => x.student_id === s), 'handed in again after it was seen: news again');

// feedback
const review = (id, text, pub = true) => q(T, `select public.save_homework_review($1,'d',$2,$3)`, [id, text, pub]), version = id => one(`select feedback_published_at::text x from public.homework_submissions where id=$1`, [id]).then(r => r.x);
await review(h1.id, 'Goed'); ok((await notes(U, 'homework_feedback', true)).length === 1, 'feedback: a notification');
const v1 = await version(h1.id); await review(h1.id, 'Goed gedaan'); ok((await notes(U, 'homework_feedback')).length === 1, 'changed before it was read: still one');
ok(!(await seen(U, s, ['homework_feedback'], hw, v1)).length, 'the old version on the screen does not hide the new feedback');
ok((await seen(U, s, ['homework_feedback'], hw, await version(h1.id))).length === 1, 'the feedback on the screen: read');
await review(h1.id, 'Goed gedaan'); ok(!(await notes(U, 'homework_feedback', true)).length, 'the same text again: no news');
await review(h1.id, 'Let op inversie'); ok((await notes(U, 'homework_feedback', true)).length === 1 && (await notes(U, 'homework_feedback')).length === 2, 'new feedback on homework that was seen: a new notification');
await review(h1.id, 'Concept', false); ok(!(await notes(U, 'homework_feedback', true)).length, 'feedback taken back: no longer news');
ok(!(await notes(U2, 'homework_feedback')).length, 'not for another student');

// messages
const send = (u, st, body) => q(u, `insert into public.chat_messages(student_id,body) values ($1,$2) returning id, created_at::text as at`, [st, body]).then(r => r[0]);
const m1 = await send(T, s, 'geheim 1'), m2 = await send(T, s, 'geheim 2'); n = await notes(U, 'message_new', true);
ok(n.length === 1 && n[0].data.count === 2 && n[0].ref_id === s && !JSON.stringify(n).includes('geheim') && !(await notes(T, 'message_new')).length, 'messages: one per conversation with a number, without the text, not for the sender');
ok(!(await seen(U, s, ['message_new'], s, m1.at)).length && (await seen(U, s, ['message_new'], s, m2.at)).length === 1, 'conversation opened: read up to the last message on the screen');
await send(U, s, 'x'); ok((await notes(T, 'message_new', true)).length === 1 && !(await notes(T2, 'message_new')).length, 'the student writes: only the own teacher');
const m3 = await send(T, s2, 'y'); await q(T, `delete from public.chat_messages where id=$1`, [m3.id]); ok(!(await notes(U2, 'message_new', true)).length, 'message deleted before it was read: no notification about nothing');

// words
const word = (u, st, list, src = 'teacher') => q(u, `insert into public.vocab_items(student_id,term,translation,source) select $1, x, 'y', $3 from unnest($2::text[]) x on conflict do nothing returning created_at::text as at`, [st, list, src]);
await word(T, s, ['de fiets', 'het huis']); const last = (await word(T, s, ['de fiets', 'lopen']))[0].at; n = await notes(U, 'words_added', true);
ok(n.length === 1 && n[0].data.count === 3 && n[0].ref_id === s, 'words added: one line with the number of really new words');
await word(T, s, ['de fiets']); ok((await notes(U, 'words_added'))[0].data.count === 3, 'nothing new: no news');
await word(U, s, ['eigen woord'], 'student'); ok((await notes(U, 'words_added'))[0].data.count === 3 && !(await notes(T, 'words_added')).length, 'own words: none');
ok((await seen(U, s, ['words_added'], s, last)).length === 1, 'word list opened: read');
await q(T, `select public.vocab_merge($1,'[{"term":"zwemmen","translation":"swim"},{"term":"rennen","translation":"run"}]','lesson',current_date)`, [s]); n = await notes(U, 'words_added', true); ok(n.length === 1 && n[0].data.count === 2, 'words of a lesson: one new line');

// lessons
const les = (await q(T, `insert into public.lessons(student_id,teacher_id,starts_at,ends_at) values ($1,$2,now()+interval '3 days',now()+interval '3 days 1 hour') returning id, to_json(starts_at)#>>'{}' as old`, [s, T]))[0];
await q(T, `update public.lessons set starts_at=starts_at+interval '1 hour', ends_at=ends_at+interval '1 hour' where id=$1`, [les.id]); const at = (await one(`select to_json(starts_at)#>>'{}' x from public.lessons where id=$1`, [les.id])).x;
ok((await seen(U, s, ['lesson_planned'], les.id)).length === 1 && !(await seen(U, s, ['lesson_moved'], les.id, null, {starts_at: les.old})).length, 'an old time on the screen does not hide that the lesson moved');
ok((await seen(U, s, ['lesson_moved'], les.id, null, {starts_at: at})).length === 1, '… the new time does');
await pg.query(`update public.lessons set status='cancelled' where id=$1`, [les.id]); await q(T, `delete from public.lessons where id=$1`, [les.id]); ok((await notes(U, 'lesson_cancelled', true)).length === 1, 'a cancelled lesson stays news, also when it is deleted');
// daily exercises: only the day that was opened
for (const day of ['2026-12-23', '2026-12-24']) await q(U, `insert into public.practice_sessions(student_id,user_id,kind,score,total,details) values ($1,$2,'daily',8,10,$3)`, [s, U, JSON.stringify({day})]);
await seen(T, s, ['daily_done'], null, null, {day: '2026-12-23'}); n = await notes(T, 'daily_done', true); ok(n.length === 1 && n[0].data.day === '2026-12-24', 'daily exercises: only the day that was opened');

// deleted homework
await q(T, `delete from public.assignments where id=$1`, [hwB]); n = (await notes(U, 'homework_new')).filter(x => x.ref_id === hwB);
ok(n.length === 1 && n[0].read_at && n[0].data.gone === true, 'homework deleted: read, and marked as no longer available');
ok((await notes(U, 'homework_new')).filter(x => x.ref_id !== hwB).every(x => !x.data.gone), '… the other homework untouched');

// one, and all
const un = u => q(u, `select id, created_at::text as at from public.notifications where read_at is null order by created_at desc`);
let l = await un(T); await q(U, `select public.notification_read($1)`, [l[0].id]); ok((await un(T)).length === l.length, 'a click only marks my own'); await q(T, `select public.notification_read($1)`, [l[0].id]); ok((await un(T)).length === l.length - 1, 'one clicked: one read');
const s3 = await student(T2, 'Docent als leerling', T); await q(T2, `insert into public.assignments(student_id,title,instructions,published_at) values ($1,'Voor T','x',now())`, [s3]);
await q(T, `select public.notifications_read_all(false, now())`); l = await un(T); ok(l.length === 1, 'all read in the teacher profile: what belongs to the learner profile of the same account stays');
await q(T, `select public.notifications_read_all(true, $1::timestamptz - interval '1 second')`, [l[0].at]); ok((await un(T)).length === 1, 'what arrived after the list was shown stays unread');
await q(T, `select public.notifications_read_all(true, $1)`, [l[0].at]); ok(!(await un(T)).length && (await un(U)).length > 0, 'all read: only mine');
for (const f of [`public.notify_person($1,$1,'homework_new',null,'{}')`, `public.homework_note_data(null)`]) ok(await fails(() => q(U, `select ${f}`, f.includes('$1') ? [U2] : []), /denied/), 'not callable by a user: ' + f.slice(7, 26));
console.log(`v173: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
