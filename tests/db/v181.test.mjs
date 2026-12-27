// v181: a notification for the learner when feedback about a lesson is shared: one per lesson, only real news, never the text.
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
for (const f of [...MIGRATIONS, ...versions.filter(f => parseInt(f.slice(1)) < 181)]) await pg.exec(sql(f));
const [A, T, T2, U, U2, P] = ['a1', 'a2', 'a3', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000181' + x);
for (const [id, n, role] of [[A, 'adm', 'admin'], [T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [P, 'p', 'pending_teacher']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows);
const rel = async (t, u, n) => (await pg.query(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,$2,$3,$4,'nl') returning id`, [t, n, n + '@x.test', u])).rows[0].id;
const s = await rel(T, U, 's'), s2 = await rel(T2, U2, 's2');
const day = 'day-' + s + '-2026-12-20', put = (u, st, k, f, p = '') => q(u, `insert into public.lesson_shares(student_id,lesson_key,feedback,pronunciation) values ($1,$2,$3,$4)
  on conflict (student_id,lesson_key) do update set feedback=excluded.feedback, pronunciation=excluded.pronunciation`, [st, k, f, p]);
const notes = (u, unread = false) => q(u, `select * from public.notifications where kind='feedback_lesson' ${unread ? 'and read_at is null' : ''} order by created_at`);
const version = async k => (await pg.query(`select updated_at::text as v from public.lesson_shares where lesson_key=$1`, [k])).rows[0].v;
const seen = (u, k, until) => q(u, `select * from public.notifications_seen($1,array['feedback_lesson'],null,$2,$3)`, [s, until, JSON.stringify({key: k})]);
await put(T, s, day, 'Oud');
for (let i = 0; i < 2; i++) { const r = await pg.exec(sql('v181.sql')); ok(r.at(-1).rows[0].klaar === true, 'migration says klaar' + (i ? ' (twice = safe)' : '')); }
ok(!(await notes(U)).length, 'no notification about feedback from before');
await put(T, s, day, 'Oud'); ok(!(await notes(U)).length, 'the same text again: no news');
await put(T, s, day, 'Geheim-A'); let n = await notes(U);
ok(n.length === 1 && n[0].data.key === day && n[0].data.day === '2026-12-20', 'new feedback: one notification with the lesson and its day');
ok(!JSON.stringify(n).includes('Geheim'), 'the text itself is not in the notification');
ok(!(await notes(U2)).length && !(await notes(T)).length && !(await notes(T2)).length, 'only for this learner');
const v1 = await version(day); await put(T, s, day, 'Geheim-B', 'De g');
ok((await notes(U)).length === 1, 'changed before it was read: still one');
ok(!(await seen(U, day, v1)).length, 'the old version on the screen does not hide the new feedback');
ok(!(await seen(U2, day, await version(day))).length, 'another learner cannot mark it');
const ses = (await pg.query(`insert into public.lesson_sessions(student_id,teacher_id,lesson_date,session_key) values ($1,$2,'2026-12-21','sessie-0181') returning id`, [s, T])).rows[0].id;
await put(T, s, ses, '', 'De ui'); n = await notes(U, true);
ok(n.length === 2 && n.some(x => x.data.key === ses && x.data.day === '2026-12-21'), 'another lesson, only pronunciation: its own notification with the day of the lesson');
ok((await seen(U, day, await version(day))).length === 1 && (await notes(U, true)).map(x => x.data.key).join() === ses, 'lesson opened: only its own notification is read');
await put(T, s, day, 'Geheim-B', 'De g'); ok((await notes(U, true)).length === 1, 'saved again after reading: no news');
await put(T, s, day, 'Geheim-B', ''); ok((await notes(U, true)).length === 1, 'only removing a part: no news');
await put(T, s, day, 'Geheim-C'); ok((await notes(U, true)).length === 2 && (await notes(U)).length === 3, 'really new after reading: a new notification');
await put(T, s, day, '', ''); ok((await notes(U, true)).map(x => x.data.key).join() === ses, 'taken back: no longer news');
await q(T, `update public.lesson_shares set updated_at='2020-01-01' where lesson_key=$1`, [ses]); ok(!(await version(ses)).startsWith('2020'), 'the time comes from the server');
await pg.query(`update public.students set user_id=null where id=$1`, [s2]); await put(T2, s2, 'day-' + s2 + '-2026-12-20', 'x');
ok((await pg.query(`select 1 from public.notifications where student_id=$1 and kind='feedback_lesson'`, [s2])).rows.length === 0, 'learner without an account: saved, no notification');
for (const f of ['v149.sql', 'v170.sql', 'v175.sql']) { let good = true; try { await pg.exec(sql(f)); } catch (e) { good = false; console.log('    ' + e.message); await pg.exec('rollback'); } ok(good, f + ' run again afterwards: no error'); }
await put(T, s, day, 'Geheim-D'); ok((await notes(U, true)).some(x => x.data.key === day), 'and lesson notifications still arrive');
console.log(`v181: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
