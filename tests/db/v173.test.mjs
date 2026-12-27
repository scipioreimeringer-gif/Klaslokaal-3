// v173: notes for the teacher only. Existing text moves without loss, students and other teachers read nothing, older app versions stay safe.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readdirSync} from 'node:fs';
import {sql, root, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
const versions = readdirSync(root + '/supabase').filter(f => /^v\d+\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
for (const f of [...MIGRATIONS, ...versions.filter(f => parseInt(f.slice(1)) < 173)]) await pg.exec(sql(f));
const [T, T2, U] = ['a1', 'a2', 'b1'].map(x => '00000000-0000-0000-0000-0000000173' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const one = async (t, p) => (await pg.query(t, p)).rows[0];
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows);
const denied = async f => { try { await f(); return false; } catch (e) { return /security|permission/.test(e.message); } };
const s = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject,notes,history) values ($1,'S','s@x.test',$2,'nl','zichtbaar','oude tekst') returning id`, [T, U])).id;
const [g1, g2] = (await pg.query(`select id from public.curriculum_goals where subject='nl' order by code limit 2`)).rows.map(r => r.id);
await pg.query(`insert into public.teacher_private_notes(student_id,notes) values ($1,'privé')`, [s]);
const lg = (await one(`insert into public.lesson_goals(student_id,custom_title,lesson_date,note) values ($1,'Onderwerp','2026-12-01','observatie') returning id`, [s])).id;
await pg.query(`insert into public.student_goal_progress(student_id,goal_id,status,note) values ($1,$2,'review','vindt dit lastig')`, [s, g1]);
ok((await q(U, `select note from public.lesson_goals`))[0].note === 'observatie', 'before: the student could read the note (the leak)');

for (let i = 0; i < 2; i++) { const r = await pg.exec(sql('v173.sql')); ok(r.at(-1).rows[0].klaar === true, 'migration says klaar' + (i ? ' (twice = safe)' : '')); }
const teacher = async () => ({l: (await q(T, `select note from public.lesson_goal_notes where lesson_goal_id=$1`, [lg]))[0]?.note, p: (await q(T, `select note from public.goal_progress_notes where goal_id=$1`, [g1]))[0]?.note,
  h: (await q(T, `select notes,history from public.teacher_private_notes`))[0]});
const t = await teacher(); ok(t.l === 'observatie' && t.p === 'vindt dit lastig' && t.h.history === 'oude tekst' && t.h.notes === 'privé', 'the own teacher still has every text; the private note is untouched');
const all = async u => JSON.stringify([await q(u, `select * from public.lesson_goals`), await q(u, `select * from public.student_goal_progress`), await q(u, `select * from public.students`),
  await q(u, `select * from public.lesson_goal_notes`), await q(u, `select * from public.goal_progress_notes`), await q(u, `select * from public.teacher_private_notes`)]);
const mine = await all(U); ok(!/observatie|lastig|oude tekst|privé/.test(mine) && /zichtbaar/.test(mine) && /Onderwerp/.test(mine) && /review/.test(mine), 'the student reads no teacher note, but still topics, status and the shared note');
ok(!/observatie|lastig|oude tekst|zichtbaar/.test(await all(T2)), 'another teacher reads nothing');
for (const u of [U, T2]) ok(await denied(() => q(u, `insert into public.lesson_goal_notes(lesson_goal_id,student_id,note) values ($1,$2,'x') on conflict (lesson_goal_id) do update set note='x'`, [lg, s])) && await denied(() => q(u, `insert into public.goal_progress_notes(student_id,goal_id,note) values ($1,$2,'x')`, [s, g2])), 'nobody else writes a note');
await q(U, `update public.lesson_goal_notes set note='x'`); await q(U, `delete from public.goal_progress_notes`); ok((await teacher()).l === 'observatie' && (await teacher()).p, '… nor changes or removes one');

// an older version of the app still writes the old columns
await q(T, `update public.lesson_goals set note='nieuw' where id=$1`, [lg]); await q(T, `update public.students set history='meer' where id=$1`, [s]);
const up = (g, st, note) => q(T, `insert into public.student_goal_progress(student_id,goal_id,status,note) values ($1,$2,$3,$4) on conflict (student_id,goal_id) do update set status=excluded.status, note=excluded.note`, [s, g, st, note]);
await up(g1, 'mastered', 'gaat goed'); await up(g2, 'in_progress', 'let op');
let n = await teacher(); ok(n.l === 'nieuw' && n.p === 'gaat goed' && n.h.history === 'meer' && n.h.notes === 'privé', 'text written to an old column is moved at once');
ok(!/nieuw|gaat goed|meer|let op/.test(await all(U)), '… and never visible for the student');
await q(T, `update public.lesson_goals set outcome='covered' where id=$1`, [lg]); await up(g1, 'review', '');
n = await teacher(); ok(n.l === 'nieuw' && n.p === 'gaat goed', 'another change of the row keeps the note');
await q(T, `update public.lesson_goal_notes set note='' where lesson_goal_id=$1`, [lg]); ok((await teacher()).l === '', 'the teacher can clear a note');
await q(T, `delete from public.lesson_goals where id=$1`, [lg]); ok((await one(`select count(*)::int c from public.lesson_goal_notes`)).c === 0, 'removing the topic removes its note');
console.log(`\nv173: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
