// v164: the steps of a word (meaning, first letter, only the sentence), the word shown by Hulp, and when a word is mastered.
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
const last = (await pg.exec(sql('v164.sql'))).at(-1); ok(last.rows[0].klaar === true, 'twice = safe, ends with klaar = true');
const [T, T2, U, U2, A] = ['a1', 'a2', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000164' + x);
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
await pg.query(`insert into public.word_practice(student_id,enabled) values ($1,true) on conflict (student_id) do update set enabled=true`, [s]);
const word = async () => (await one(`select status from public.vocab_items where id=$1`, [w])).status, go = async (good, topic = null) => { await answer(U, await make(topic), good); return state(topic || ''); };
let x = await go(true); ok(x.step === 1 && x.days === 3, 'new word right → first letter, after 3 days');
x = await go(true); ok(x.step === 2 && x.days === 7, 'twice → 7 days'); x = await go(true); ok(x.step === 3 && x.days === 16 && !x.done && await word() !== 'mastered', 'three times → only the sentence, after 16 days');
x = await go(false); ok(x.step === 1 && x.days === 1, 'wrong → tomorrow, one step back: the first letter'); x = await go(false); ok(x.step === 0 && x.days === 1, 'wrong again → the meaning');
await go(true); await go(true); x = await go(null); ok(x.step === 2 && x.days === 1, 'the word was shown → same step, tomorrow'); ok((await one(`select ok from public.word_answers where student_id=$1 order by created_at desc, ok limit 1`, [s])).ok === false, 'and not counted as right');
await go(true); x = await go(null); ok(x.step === 3 && x.days === 1 && !x.done, 'also at the last step'); x = await go(true); ok(x.step === 4 && x.done && await word() === 'mastered', 'right without help → finished and mastered');
x = await go(false, 'nl-past'); ok(x.step === 0 && x.days === 1 && await word() === 'practicing', 'a mistake with grammar → practising again'); await go(true, 'nl-past'); ok(await word() === 'mastered', 'repaired → mastered');
await go(true, 'nl-past'); x = await go(true, 'nl-past'); ok(x.step === 3 && x.done, 'grammar is finished after three');
const e = await make(null); await q(T, `update public.word_exercises set extra='{"meaning":"to call"}' where id=$1`, [e]); ok((await q(U, `select extra from public.word_exercises where id=$1`, [e]))[0].extra.meaning === 'to call', 'teacher stores, learner reads');
ok(await fails(() => q(T, `update public.word_exercises set extra='[]' where id=$1`, [e]), /extra_check/) && await fails(() => q(U, `update public.word_schedule set missed=false`), /permission denied/), 'wrong data and other writers refused');
await q(T, `update public.vocab_items set translation='to phone' where id=$1`, [w]); ok((await one(`select status from public.word_exercises where id=$1`, [e])).status === 'removed', 'other meaning → made again');
console.log(`v164: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
