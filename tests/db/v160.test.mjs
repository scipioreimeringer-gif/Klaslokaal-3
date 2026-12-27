// v160: repetition after 1, 3 and 7 days, three times right = mastered, a sentence only once, and who may answer, see and choose what.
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
const last = (await pg.exec(sql('v160.sql'))).at(-1); ok(last.rows[0].klaar === true, 'twice = safe, ends with klaar = true'); await pg.exec(sql('v165.sql'));   // the newest rules again
const [T, T2, U, U2, A] = ['a1', 'a2', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000160' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [A, 'adm', 'admin']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows), one = async (t, p) => (await pg.query(t, p)).rows[0];
const s = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S','s@x.test',$2,'nl') returning id`, [T, U])).id;
await pg.query(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S2','s2@x.test',$2,'nl')`, [T2, U2]);
const w = (await q(T, `insert into public.vocab_items(student_id,term,translation,source,grammar) values ($1,'opbellen','x','teacher','{"pos":"verb"}') returning id`, [s]))[0].id;
let n = 0; const make = async (topic = 'nl-past') => (await q(T, `insert into public.word_exercises(student_id,vocab_id,lang,term,topic,form,variant,sentence,instruction,answers) values ($1,$2,'nl','opbellen',$3,'conjugate','past-sg',$4,'Vul in','[["belde","op"]]') returning id`, [s, w, topic, `Gisteren ___ ik zus ${++n} ___.`]))[0].id;
const answer = (u, id, good, day = null) => q(u, `select public.answer_word_exercise($1,$2,'belde op',coalesce($3::date,current_date))::text d`, [id, good, day]).then(r => r[0].d);
const state = async (topic = 'nl-past') => one(`select step, (due_on - current_date) as days, done_at is not null as done from public.word_schedule where student_id=$1 and topic=$2`, [s, topic]);
// amount per day
const size = (u, x) => q(u, `select public.set_word_practice_size($1,$2)`, [s, x]);
await size(T, 8); ok((await q(U, `select per_day, enabled from public.word_practice`))[0].per_day === 8, 'the teacher chooses the amount; the student may read it');
ok((await one(`select enabled from public.word_practice where student_id=$1`, [s])).enabled === false, 'choosing an amount switches nothing on');
ok(await fails(() => size(T, 4), /Between/) && await fails(() => size(T, 21), /Between/), 'between 5 and 20');
ok(await fails(() => size(T2, 9), /Not authorized/) && await fails(() => size(U, 9), /Not authorized/) && await fails(() => size(A, 9), /Not authorized/), 'not by another teacher, the student or the admin');
ok(await fails(() => q(T, `update public.word_practice set enabled=true where student_id=$1`, [s]), /permission denied/), 'no teacher can switch it on yet');
// answering
const e0 = await make(); ok(await fails(() => answer(U, e0, true), /Not found/), 'switched off → nothing to answer');
await pg.query(`update public.word_practice set enabled=true where student_id=$1`, [s]);
ok(await fails(() => answer(U2, e0, true), /Not found/) && await fails(() => answer(T, e0, true), /Not found/) && await fails(() => answer(A, e0, true), /Not found/), 'only the learner answers');
await answer(U, e0, true); let x = await state(); ok(x.step === 1 && x.days === 3, 'right → after 3 days');
await answer(U, e0, false); x = await state(); ok(x.step === 1 && x.days === 3, 'the same sentence a second time changes nothing');
ok((await one(`select used_on::text d, current_date::text t from public.word_exercises where id=$1`, [e0])).d !== null, 'the sentence is used');
await answer(U, await make(), true); x = await state(); ok(x.step === 2 && x.days === 7, 'right again → after 7 days');
await answer(U, await make(), false); x = await state(); ok(x.step === 0 && x.days === 1, 'grammar wrong → tomorrow, from the beginning');
const word = async () => (await one(`select status from public.vocab_items where id=$1`, [w])).status; const spare = await make('nl-aux');
for (let i = 0; i < 2; i++) await answer(U, await make(), true); ok(!(await state()).done && await word() !== 'mastered', 'twice right: not finished yet');
ok(await answer(U, await make(), true) === null && (await state()).done && await word() !== 'mastered', 'the third time right → this grammar is finished; v165: the word itself not yet');
for (let i = 0; i < 4; i++) await answer(U, await make(null), true); ok(await word() === 'mastered', 'v165: the word itself four times right → mastered');
ok((await one(`select status from public.word_exercises where id=$1`, [spare])).status === 'active', 'mastered does not remove other exercises');
await answer(U, spare, false); ok(await word() === 'practicing', 'a mistake brings the word back'); await answer(U, await make('nl-aux'), true); ok(await word() === 'mastered', 'mistake repaired → mastered again');
x = await state(''); ok(x.step === 4 && x.done && (await state()).done, 'vocabulary is a combination of its own');
await answer(U, await make('nl-modal'), true, '2020-01-01'); x = await state('nl-modal'); ok(x.days === 3, 'a wrong date from the device does not count');
// reading
const count = async (u, t) => (await q(u, `select count(*)::int n from public.${t}`))[0].n;
ok(await count(T, 'word_schedule') === 4 && await count(U, 'word_schedule') === 4 && await count(T, 'word_answers') === n && await count(U, 'word_answers') === n, 'teacher and learner see the repetition and the answers');
for (const [u, who] of [[T2, 'another teacher'], [U2, 'another student'], [A, 'the admin']]) ok(await count(u, 'word_schedule') === 0 && await count(u, 'word_answers') === 0, who + ' sees nothing');
ok(await fails(() => q(U, `update public.word_schedule set step=4`), /permission denied/) && await fails(() => q(U, `delete from public.word_answers`), /permission denied/) && await fails(() => q(T, `insert into public.word_schedule(student_id,vocab_id,due_on) values ($1,$2,current_date)`, [s, w]), /permission denied/), 'nobody writes around the function');
await q(T, `delete from public.vocab_items where id=$1`, [w]); ok(await count(T, 'word_schedule') === 0 && await count(T, 'word_answers') === 0, 'word deleted → its repetition too');
console.log(`v160: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
