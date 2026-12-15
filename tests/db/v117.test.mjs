// v117: 3-day learning phase for words, level words in the word bank — practice_attempts (log), active/passive spaced repetition, daily_prep lease (PGlite, real RLS).
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION);
for (const f of MIGRATIONS) await pg.exec(sql(f));
for (const f of ['v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql', 'v64.sql', 'v68.sql', 'v75.sql', 'v76.sql']) await pg.exec(sql(f));

const T = '00000000-0000-0000-0000-000000000a61', T2 = '00000000-0000-0000-0000-000000000a62', U = '00000000-0000-0000-0000-000000000a63', U2 = '00000000-0000-0000-0000-000000000a64';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.nl',now()),('${T2}','t2@x.nl',now()),('${U}','u@x.nl',now()),('${U2}','u2@x.nl',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.nl','teacher'),('${T2}','t2@x.nl','teacher'),('${U}','u@x.nl','student'),('${U2}','u2@x.nl','student') on conflict (id) do update set role=excluded.role;`);
const sid = (await pg.query(`insert into public.students(teacher_id,user_id,email,name,curriculum_subject) values ($1,$2,'u@x.nl','S','pt') returning id`, [T, U])).rows[0].id;
const sid2 = (await pg.query(`insert into public.students(teacher_id,user_id,email,name,curriculum_subject) values ($1,$2,'u2@x.nl','S2','nl') returning id`, [T2, U2])).rows[0].id;
const w = (await pg.query(`insert into public.vocab_items(student_id,term,translation) values ($1,'janela','raam') returning id`, [sid])).rows[0].id;
const old = (await pg.query(`insert into public.vocab_items(student_id,term,translation) values ($1,'porta','deur') returning id`, [sid])).rows[0].id;
await pg.exec(sql('v106.sql'));
await pg.query(`update public.vocab_items set srs_passive=3, status='practicing', last_practiced_at=now() - interval '3 days' where id=$1`, [old]);
await pg.exec(sql('v117.sql')); await pg.exec(sql('v117.sql'));
ok(true, 'v117 runs twice (idempotent)');
const row = async id => (await pg.query(`select * from public.vocab_items where id=$1`, [id])).rows[0];
ok((await row(old)).status === 'mastered', 'one-time: a word that passed three review moments counts as known');
ok((await row(w)).status !== 'mastered', 'a new word stays new');
ok((await pg.query(`select count(*)::int n from public.vocab_items`)).rows[0].n === 2, 'no word deleted');
const q = (uid, text, params = []) => as(pg, uid, () => pg.query(text, params));
const tries = async (uid, text, params) => { try { await q(uid, text, params); return true; } catch { return false; } };
const rec = (uid, s, p, srs) => q(uid, `select public.record_practice($1,$2::jsonb,$3) r`, [s, JSON.stringify(p), srs]);
const days = async (id) => (await pg.query(`select round(extract(epoch from (due_passive - now())) / 86400)::int d from public.vocab_items where id=$1`, [id])).rows[0].d;
const answer = async (id, correct) => rec(U, sid, {source: 'daily', vocab_id: id, direction: 'passive', result: correct ? 'correct' : 'wrong'}, correct);
const nextDay = id => pg.query(`update public.vocab_items set reviewed_passive_at = now() - interval '1 day', last_wrong_at = case when last_wrong_at is null then null else now() - interval '2 days' end where id=$1`, [id]);

// learning phase: right → tomorrow, three days in a row; then known and flashed after 14 · 30 · 60 days
await answer(w, true); let r = await row(w);
ok(r.srs_passive === 1 && await days(w) === 1 && r.status === 'practicing', 'day 1 right → back tomorrow');
await answer(w, true); ok((await row(w)).srs_passive === 1, 'a second right answer the same day is not a new day');
await nextDay(w); await answer(w, true); r = await row(w);
ok(r.srs_passive === 2 && await days(w) === 1 && r.status === 'practicing', 'day 2 right → back tomorrow');
await nextDay(w); await answer(w, true); r = await row(w);
ok(r.srs_passive === 3 && await days(w) === 14 && r.status === 'mastered', 'day 3 right → known ("beheerst"), flash after 14 days');
for (const d of [30, 60, 120, 120]) { await nextDay(w); await answer(w, true); ok(await days(w) === d, `flash → next after ${d} days`); }
await nextDay(w); await answer(w, false); r = await row(w);
ok(r.srs_passive === 0 && r.status === 'practicing' && (await pg.query(`select due_passive < now() + interval '1 hour' x from public.vocab_items where id=$1`, [w])).rows[0].x, 'wrong → back soon and the learning phase starts again');

// a level word joins the word bank once (label 'level'); the same term is reused; only the learner/teacher of the relation
const a = (await q(U, `select public.adopt_level_word($1,'a cadeira','the chair') id`, [sid])).rows[0].id;
const b = (await q(U, `select public.adopt_level_word($1,'A  Cadeira','chair') id`, [sid])).rows[0].id;
r = await row(a);
ok(a && a === b && r.source === 'level' && r.status === 'new' && r.translation === 'the chair', 'level word added once with source level');
ok((await q(U, `select public.adopt_level_word($1,'janela','x') id`, [sid])).rows[0].id === w, 'an existing own word is reused, not doubled');
ok(!(await tries(U2, `select public.adopt_level_word($1,'roubar','steal')`, [sid])), 'another learner cannot add words to this learner');
ok(!(await tries(T2, `select public.adopt_level_word($1,'roubar','steal')`, [sid])), 'another teacher cannot either');
ok(await tries(T, `select public.adopt_level_word($1,'a mesa','the table')`, [sid]), 'the own teacher can');
ok(!(await tries(U, `select public.vocab_srs($1,true,'passive')`, [a])), 'vocab_srs stays internal');

console.log(`\n${passes} passed, ${failures} failed`);
if (failures) process.exit(1);
