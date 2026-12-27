// v170: three kinds of work. Students see only their own; concepts stay hidden; one notification a day; only the own
// teacher changes a result and the score follows; nothing that exists is changed by the migration.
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
for (const f of [...MIGRATIONS, ...versions.filter(f => parseInt(f.slice(1)) < 170)]) await pg.exec(sql(f));
const [T, T2, U, U2] = ['a1', 'a2', 'b1', 'b2'].map(x => '00000000-0000-0000-0000-0000000170' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const rows = async (t, p = []) => (await pg.query(t, p)).rows, one = async (t, p) => (await rows(t, p))[0];
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows);
const student = (t, n, u) => one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,$2,$3,$4,'nl') returning id`, [t, n, n + '@x.test', u]).then(r => r.id);
const s = await student(T, 'S', U), s2 = await student(T, 'S2', U2);

// what existed before stays exactly the same
const old = (await one(`insert into public.assignments(student_id,title,instructions,published_at) values ($1,'Huiswerk op maat','x',now()) returning id`, [s])).id;
await pg.query(`insert into public.practice_sessions(student_id,user_id,kind,score,total,details) values ($1,$2,'quiz',5,8,'{"lang":"nl"}')`, [s, U]);
const snap = async () => JSON.stringify([await rows(`select id,title,instructions,published_at,created_at from public.assignments`), await rows(`select * from public.practice_sessions`), await rows(`select count(*) from public.notifications`)]);
const before = await snap();
for (let i = 0; i < 2; i++) { const r = await pg.exec(sql('v170.sql')); ok(r.at(-1).rows[0].klaar === true, 'migration says klaar' + (i ? ' (twice = safe)' : '')); }
ok(await snap() === before && (await one(`select created_by from public.assignments`)).created_by === null, 'existing homework and exercises untouched; the unknown starter stays empty');

// homework: who started it, concept hidden, in progress
const give = async (st, title, pub) => { await q(T, `insert into public.assignments(student_id,title,instructions,published_at,exercises) values ($1,$2,'x',$3,'{"items":[]}')`, [st, title, pub ? new Date().toISOString() : null]); return one(`select id,created_by from public.assignments where title=$1`, [title]); };
const hw = await give(s, 'Vraagzinnen', true), concept = await give(s, 'Concept', false), hw2 = await give(s2, 'Ander', true);
ok(hw.created_by === T, 'new homework stores who gave it');
ok((await q(U, `select id from public.assignments`)).map(x => x.id).sort().join() === [old, hw.id].sort().join(), 'the student sees sent homework of their own, not a concept, not that of another student');
ok((await q(U2, `select id from public.assignments`)).map(x => x.id).join() === hw2.id, 'the other student sees only their own');
const save = (u, a, v, who = u) => q(u, `insert into public.homework_progress(assignment_id,student_user_id,answers) values ($1,$2,$3) on conflict (assignment_id) do update set answers=excluded.answers, updated_at=now()`, [a, who, JSON.stringify(v)]);
await save(U, hw.id, ['a']); await save(U, hw.id, ['a', 'b']);
const seen = u => q(u, `select answers from public.homework_progress`);
ok((await seen(U))[0].answers.length === 2 && (await seen(T)).length === 1 && !(await seen(U2)).length && !(await seen(T2)).length, 'unfinished answers: the student and the own teacher only');
ok(await fails(() => save(U2, hw.id, ['x']), /security/) && await fails(() => save(U, concept.id, ['x']), /security/) && await fails(() => save(T, hw.id, ['x']), /security/) && await fails(() => save(U2, hw2.id, ['x'], U), /security/), 'nobody writes answers for somebody else or in a concept');
await q(U2, `update public.homework_progress set answers='[]'`); ok((await seen(U))[0].answers.length === 2, '… also not by updating');

// notifications
const notes = (u, k) => q(u, `select * from public.notifications where kind = $1 order by created_at`, [k]);
const ses = async (u, st, kind, score, total, details, a = null) => (await q(u, `insert into public.practice_sessions(student_id,user_id,kind,score,total,details,assignment_id) values ($1,$2,$3,$4,$5,$6,$7) returning id`, [st, u, kind, score, total, JSON.stringify(details), a]))[0].id;
const day = '2026-12-23', d1 = await ses(U, s, 'daily', 8, 10, {day}); await ses(U, s, 'daily', 3, 10, {day});
let n = await notes(T, 'daily_done');
ok(n.length === 1 && n[0].data.score === 8 && n[0].data.total === 10 && n[0].data.day === day && n[0].student_id === s, 'daily set: at most one notification per student per day');
await ses(U, s, 'daily', 9, 10, {day: '2026-12-24'}); await ses(U2, s2, 'daily', 7, 10, {day}); ok((await notes(T, 'daily_done')).length === 3, '… another day or another student does count');
const items = [{given: 'a', answer: 'a', result: 'correct'}, {given: 'uiteten', answer: 'uit eten', result: 'wrong'}, {given: 'x', answer: 'y'}, {given: 'open', answer: ''}];
const h1 = await ses(U, s, 'homework', 1, 3, {items}, hw.id); ok(!(await notes(T, 'practice_done')).length, 'homework is not own practice');
await q(U, `insert into public.homework_submissions(assignment_id,student_user_id,answer) values ($1,$2,'a')`, [hw.id, U]);
n = await notes(T, 'homework_done'); ok(n.length === 1 && n[0].data.title === 'Vraagzinnen' && n[0].data.topics === null && n[0].data.score === 1 && n[0].data.total === 3 && n[0].ref_id === hw.id, 'homework done: title and score');
await ses(U, s, 'exercise', 6, 8, {title: 'De en het', items: [{given: 'de', answer: 'het', result: 'wrong'}]});
await ses(U, s, 'match', 6, 6, {by: 'daily', day}); await ses(U, s, 'match', 6, 6, {});
n = await notes(T, 'practice_done'); ok(n.length === 1 && n[0].data.title === 'De en het', 'own exercise: a notification; a game of the daily route or without a known starter: none');
await ses(U, s, 'match', 4, 6, {by: 'student', day}); await ses(U, s, 'match', 5, 6, {by: 'student', day});
n = (await notes(T, 'practice_done')).filter(x => x.data.game); ok(n.length === 1 && n[0].data.score === 9 && n[0].data.total === 12 && n[0].data.rounds === 2, 'rounds of one game on one day are one notification');
ok(!(await rows(`select 1 from public.notifications where user_id in ($1,$2,$3) and kind in ('daily_done','homework_done','practice_done')`, [T2, U, U2])).length, 'only the own teacher is told');

// switched off per kind
const pref = (u, who, v) => q(u, `insert into public.notification_prefs(user_id,daily,homework,practice) values ($1,$2,$3,$4) on conflict (user_id) do update set daily=excluded.daily, homework=excluded.homework, practice=excluded.practice`, [who, ...v]);
ok(await fails(() => pref(T2, T, [false, false, false]), /security/) && !(await q(T2, `select 1 from public.notification_prefs`)).length, 'nobody changes the choices of somebody else');
await pref(T, T, [false, true, true]); await ses(U, s, 'daily', 9, 10, {day: '2026-12-25'}); ok((await notes(T, 'daily_done')).length === 3, 'daily switched off: none');
await pref(T, T, [true, false, false]); await q(U2, `insert into public.homework_submissions(assignment_id,student_user_id,answer) values ($1,$2,'a')`, [hw2.id, U2]); await ses(U, s, 'exercise', 1, 2, {title: 'X'});
ok((await notes(T, 'homework_done')).length === 1 && (await notes(T, 'practice_done')).length === 2, 'homework and own practice switched off: none, the work itself is saved');

// the teacher changes a result
const mark = (u, id, i, r, shown = null) => q(u, `select public.set_answer_result($1,$2,$3,$4) as r`, [id, i, r, shown]).then(x => x[0].r);
let r = await mark(T, h1, 1, 'near'); ok(r.score === 2 && r.total === 3, 'wrong → almost right: one more right');
r = await mark(T, h1, 1, 'correct'); ok(r.score === 2, 'almost right → right: the score stays');
r = await mark(T, h1, 1, 'wrong'); ok(r.score === 1, '… and back');
r = await mark(T, h1, 2, 'correct', 'wrong'); ok(r.score === 2 && r.total === 3, 'older answer without a stored result: the shown one counts');
r = await mark(T, h1, 3, 'correct'); ok(r.score === 3 && r.total === 4, 'an answer that was never judged now counts');
const it = (await one(`select details->'items'->1 as x from public.practice_sessions where id=$1`, [h1])).x; ok(it.auto === 'wrong' && it.given === 'uiteten' && it.answer === 'uit eten', 'the answer and the first result stay stored');
ok((await notes(T, 'homework_done'))[0].data.score === 3, 'the notification shows the new score');
ok(await fails(() => mark(U, h1, 1, 'correct'), /Not authorized/) && await fails(() => mark(T2, h1, 1, 'correct'), /Not authorized/) && await fails(() => mark(T, h1, 99, 'correct'), /Not found/) && await fails(() => mark(T, h1, 1, 'super'), /Invalid/), 'not the student, not another teacher, no strange values');
const att = async (res, src = 'daily') => (await one(`insert into public.practice_attempts(student_id,user_id,day,source,item_kind,qtype,prompt,answer,correct,result) values ($1,$2,$3,$4,'grammar','fill','p','a','b',$5) returning id`, [s, U, day, src, res])).id;
const a1 = await att('wrong'), chg = (u, id, x) => q(u, `select public.set_attempt_result($1,$2) as r`, [id, x]).then(z => z[0].r);
r = await chg(T, a1, 'correct'); ok(r.score === 9 && (await one(`select score from public.practice_sessions where id=$1`, [d1])).score === 9 && (await one(`select auto_result from public.practice_attempts where id=$1`, [a1])).auto_result === 'wrong', 'daily answer changed: the score of that day follows');
ok((await notes(T, 'daily_done')).find(x => x.data.session === d1).data.score === 9, '… also in the notification');
ok(await chg(T, await att('wrong', 'quiz'), 'correct') === null, 'an answer outside the daily set changes no daily score');
ok(await fails(() => chg(U, a1, 'wrong'), /Not authorized/) && await fails(() => chg(T2, a1, 'wrong'), /Not authorized/), 'only the own teacher');
await q(U, `select public.record_practice($1,$2,null)`, [s, JSON.stringify({source: 'daily', result: 'near', day, item_kind: 'grammar', qtype: 'fill', prompt: 'p', answer: 'a'})]).then(() => ok(true, 'almost right can be stored'), e => ok(false, 'almost right can be stored: ' + e.message));
ok(!(await q(U2, `select 1 from public.practice_sessions where student_id=$1 union all select 1 from public.practice_attempts where student_id=$1 union all select 1 from public.homework_submissions where student_user_id=$2`, [s, U])).length, 'another student sees no exercise, answer or homework of this student');
console.log(`v170: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
