// v195: a fixed sentence of a grammar topic belongs to no word.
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
const last = (await pg.exec(sql('v195.sql'))).at(-1); ok(last.rows[0].klaar === true, 'twice = safe, ends with klaar = true');
const next = (await pg.exec(sql('v196.sql'))).at(-1); ok(next.rows[0].klaar === true, 'v196 twice = safe, all topics are there');
const pt = (await pg.exec(sql('v197.sql'))).at(-1); ok(pt.rows[0].klaar === true, 'v197 twice = safe, the Portuguese topics are there');
await pg.exec(sql('v206.sql')); const pt2 = (await pg.exec(sql('v206.sql'))).at(-1); ok(pt2.rows[0].klaar === true, 'v206 twice = safe, Portuguese up to C1 is there');
await pg.exec(sql('v199.sql')); const en = (await pg.exec(sql('v199.sql'))).at(-1); ok(en.rows[0].klaar === true, 'v199 twice = safe, the English topics are there');
await pg.exec(sql('v217.sql')); const fr = (await pg.exec(sql('v217.sql'))).at(-1); ok(fr.rows[0].klaar === true, 'v217 twice = safe, the French topics are there');
const [T, T2, U, U2, A] = ['a1', 'a2', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000192' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [A, 'adm', 'admin']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows), one = async (t, p) => (await pg.query(t, p)).rows[0];
const s = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S','s@x.test',$2,'nl') returning id`, [T, U])).id;
await pg.query(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S2','s2@x.test',$2,'nl')`, [T2, U2]);
const w = (await q(T, `insert into public.vocab_items(student_id,term,translation,source,grammar) values ($1,'opbellen','x','teacher','{"pos":"verb"}') returning id`, [s]))[0].id;
const fixed = (u, student, variant, topic = 'nl-inversion') => q(u, `insert into public.word_exercises(student_id,vocab_id,lang,term,topic,form,variant,sentence,instruction,answers) values ($1,null,'nl','kopen',$2,'order',$3,'Morgen ___.','Maak af','[["koop ik een jas"]]') returning id`, [student, topic, variant]).then(r => r[0].id);
const answer = (u, id, good) => q(u, `select public.answer_word_exercise($1,$2,'x',current_date)::text d`, [id, good]).then(r => r[0].d);
await pg.query(`insert into public.word_practice(student_id,enabled) values ($1,true) on conflict (student_id) do update set enabled=true`, [s]);
const e = await fixed(T, s, 'vast-1'); ok(!!e, 'teacher stores a fixed sentence');
ok(await fails(() => fixed(T, s, 'vast-1'), /fixed_idx/), 'the same sentence once per student'); ok(await fails(() => fixed(T, s, 'inv-0'), /fixed_check/) && await fails(() => fixed(T, s, 'vast-2', null), /fixed_check/), 'without a word only as a fixed sentence of a topic');
ok(await fails(() => fixed(T2, s, 'vast-3'), /row-level security/) && await fails(() => fixed(U, s, 'vast-3'), /row-level security/), 'not for another teacher or a learner');
ok((await q(U, `select id from public.word_exercises where id=$1`, [e])).length === 1 && !(await q(U2, `select id from public.word_exercises where id=$1`, [e])).length, 'only the own learner reads it'); ok(await fails(() => answer(U2, e, true), /Not found/), 'nor answers it');
ok(await answer(U, e, false) !== null && (await one(`select used_on from public.word_exercises where id=$1`, [e])).used_on === null, 'wrong → stays in stock'); ok(await answer(U, e, null) !== null, 'shown → too');
ok(await answer(U, e, true) === null && (await one(`select used_on from public.word_exercises where id=$1`, [e])).used_on !== null, 'right → done'); const a = await one(`select count(*)::int n, bool_and(ok) ok from public.word_answers where exercise_id=$1`, [e]); ok(a.n === 1 && a.ok, 'the last answer is kept');
ok((await one(`select count(*)::int n from public.word_schedule where student_id=$1`, [s])).n === 0, 'no repetition of a word');
const v = (await q(T, `insert into public.word_exercises(student_id,vocab_id,lang,term,topic,form,variant,sentence,instruction,answers) values ($1,$2,'nl','opbellen','nl-past','conjugate','past-sg','Gisteren ___ ik zus ___.','Vul in','[["belde","op"]]') returning id`, [s, w]))[0].id;
ok(await answer(U, v, true) !== null && (await one(`select step from public.word_schedule where student_id=$1 and vocab_id=$2`, [s, w])).step === 1, 'an exercise with a word works as before');
const set = (u, on) => q(u, `select public.set_word_practice_enabled($1,$2)`, [s, on]), state = async () => (await one(`select enabled from public.word_practice where student_id=$1`, [s])).enabled;
for (const [lang, file, name] of [['en', 'bankEn', 'EN'], ['es', 'bankEs', 'ES']]) { const EN = (await import(`../../lib/wordex/${file}.ts`))[name], {toExercise} = await import('../../lib/wordex/bank.ts'), cols = ['term', 'topic', 'form', 'variant', 'sentence', 'instruction', 'cue', 'hints', 'options', 'answers', 'forms', 'extra', 'notes']; let bad = '';   // v203: every English sentence can be stored
  for (const b of EN.rows) { const e = toExercise(b); try { await q(T, `insert into public.word_exercises(student_id,vocab_id,lang,level,${cols.join(',')}) select $1,null,'${lang}','A1',${cols.map(c => 'r.' + c).join(',')} from jsonb_populate_record(null::public.word_exercises, $2::jsonb) r`, [s, JSON.stringify(e)]); } catch (x) { bad ||= b.nr + ' ' + x.message; } }
  ok(!bad, `v203: all ${EN.rows.length} sentences of ${lang} are accepted by the database ` + bad); }
{ const {FR} = await import('../../lib/wordex/bankFr.ts'), {fixedExercise, fixedWord} = await import('../../lib/wordex/fixed.ts'), cols = ['term', 'topic', 'form', 'variant', 'sentence', 'instruction', 'cue', 'hints', 'options', 'answers', 'forms', 'extra', 'notes']; let bad = '';
  for (const b of FR.rows) { const e = fixedExercise(b, FR); try { await q(T, `insert into public.word_exercises(student_id,vocab_id,lang,level,${cols.join(',')}) select $1,null,'fr','A1',${cols.map(c => 'r.' + c).join(',')} from jsonb_populate_record(null::public.word_exercises, $2::jsonb) r`, [s, JSON.stringify(e)]); } catch (x) { bad ||= b.nr + ' ' + x.message; } }
  for (const b of FR.words) { const e = fixedWord(b, {id: w, term: b.term || b.word, translation: b.mean}, FR); try { await q(T, `insert into public.word_exercises(student_id,vocab_id,lang,level,${cols.join(',')}) select $1,$3,'fr','A1',${cols.map(c => 'r.' + c).join(',')} from jsonb_populate_record(null::public.word_exercises, $2::jsonb) r`, [s, JSON.stringify(e), w]); } catch (x) { bad ||= b.nr + ' ' + x.message; } }
  ok(!bad, 'v217: all 918 French sentences are accepted by the database ' + bad); }
await set(T, false); ok(await state() === false && !(await q(U, `select id from public.word_exercises where student_id=$1`, [s])).length, 'v196: switched off → the learner sees nothing');
await set(T, true); ok(await state() === true && (await q(U, `select id from public.word_exercises where student_id=$1`, [s])).length > 0, 'v196: switched on by the own teacher → the learner sees them');
ok(await fails(() => set(T2, false), /Not authorized/) && await fails(() => set(U, false), /Not authorized/) && await fails(() => set(A, false), /Not authorized/) && await state() === true, 'v196: not by another teacher, the learner or an admin');
ok((await one(`select count(*)::int n from public.word_practice where enabled and student_id<>$1`, [s])).n === 0, 'v196: only that one learner');
console.log(`v195: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
