// v106: adaptive learning — practice_attempts (log), active/passive spaced repetition, daily_prep lease (PGlite, real RLS).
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
// an existing word with a streak of 3 (practised before v106) and a fresh one
const old = (await pg.query(`insert into public.vocab_items(student_id,term,translation,streak,status,last_practiced_at,due_at) values ($1,'aguentar','verdragen, volhouden',3,'practicing',now() - interval '2 days',now() + interval '3 days') returning id`, [sid])).rows[0].id;
const w = (await pg.query(`insert into public.vocab_items(student_id,term,translation) values ($1,'não aguentar mais','het niet meer trekken') returning id`, [sid])).rows[0].id;

await pg.exec(sql('v106.sql')); await pg.exec(sql('v106.sql'));
ok(true, 'v106 runs twice (idempotent)');
const row = async id => (await pg.query(`select * from public.vocab_items where id=$1`, [id])).rows[0];
ok((await row(old)).srs_passive === 3 && (await row(old)).due_passive !== null, 'an existing streak is carried over once as the passive step');
ok((await row(w)).srs_passive === 0 && (await row(w)).due_passive === null, 'a never practised word stays new');
ok((await pg.query(`select count(*)::int n from public.vocab_items`)).rows[0].n === 2, 'no word deleted');

const q = (uid, text, params = []) => as(pg, uid, () => pg.query(text, params));
const tries = async (uid, text, params) => { try { await q(uid, text, params); return true; } catch { return false; } };
const rec = (uid, s, p, srs) => q(uid, `select public.record_practice($1,$2::jsonb,$3) r`, [s, JSON.stringify(p), srs]);
const days = async (id, col) => (await pg.query(`select round(extract(epoch from (${col} - now())) / 86400)::int d from public.vocab_items where id=$1`, [id])).rows[0].d;

// "Ken ik" on a new word: 1 day, passive only; active stays new
await rec(U, sid, {source: 'flashcards', vocab_id: w, direction: 'passive', result: 'self_known', prompt: 'não aguentar mais', correct: 'het niet meer trekken'}, true);
let r = await row(w);
ok(r.srs_passive === 1 && await days(w, 'due_passive') === 1 && r.srs_active === 0 && r.due_active === null, 'Ken ik → passive step 1 (1 day), active untouched');
// a second "Ken ik" on the same day does not promote (no grinding / unlimited progress)
await rec(U, sid, {source: 'quiz', vocab_id: w, direction: 'passive', result: 'correct'}, true);
ok((await row(w)).srs_passive === 1, 'a second correct answer within 20 hours does not promote again');
// simulate the next days: 1 → 3 → 7 → 14 → 30
for (const [want, d] of [[2, 3], [3, 7], [4, 14], [5, 30]]) {
  await pg.query(`update public.vocab_items set reviewed_passive_at = now() - interval '2 days' where id=$1`, [w]);
  await rec(U, sid, {source: 'flashcards', vocab_id: w, direction: 'passive', result: 'self_known'}, true);
  r = await row(w); ok(r.srs_passive === want && await days(w, 'due_passive') === d, `step ${want} → ${d} days`);
}
ok(r.status === 'mastered', 'passive step 5 (30 days) = mastered');
// "Nog oefenen": back in ~10 minutes, step shrinks by two once per session, status practising, history kept
await rec(U, sid, {source: 'flashcards', vocab_id: w, direction: 'passive', result: 'self_again'}, false);
r = await row(w);
ok(r.srs_passive === 3 && r.status === 'practicing' && r.lapses === 1 && Date.parse(r.due_passive) - Date.now() < 15 * 60e3, 'Nog oefenen → step −2, due in ~10 min, lapse counted');
await rec(U, sid, {source: 'flashcards', vocab_id: w, direction: 'passive', result: 'self_again'}, false);
ok((await row(w)).srs_passive === 3 && (await row(w)).lapses === 1, 'a second miss in the same session does not shrink again');
await rec(U, sid, {source: 'flashcards', vocab_id: w, direction: 'passive', result: 'self_known'}, true);
ok((await row(w)).srs_passive === 1 && await days(w, 'due_passive') === 1, 'known again right after a miss → relearn: 1 day');
// active direction is separate
await rec(U, sid, {source: 'typing', vocab_id: w, direction: 'active', result: 'correct'}, true);
r = await row(w); ok(r.srs_active === 1 && r.srs_passive === 1, 'active (meaning → word) has its own step');
// logging without SRS
const before = (await row(w)).correct_count;
await rec(U, sid, {source: 'daily', item_kind: 'grammar', ref: 'gr:tp:ptbr-a2-01', topic: 'Pretérito perfeito', result: 'second', answer: 'fui', answer2: 'foi', correct: 'foi', accepted: ['foi'], hint: 'h', qtype: 'fill'}, null);
ok((await row(w)).correct_count === before, 'p_srs null logs without changing repetition');
await rec(U, sid, {source: 'daily', item_kind: 'grammar', ref: 'gr:tp:ptbr-a2-01', topic: 'Pretérito perfeito', result: 'wrong'}, false);
ok((await pg.query(`select wrong_count from public.practice_items where student_id=$1 and item_key='gr:tp:ptbr-a2-01'`, [sid])).rows[0]?.wrong_count === 1, 'a grammar answer updates practice_items');
// the old RPC uses the same rhythm
await pg.query(`update public.vocab_items set reviewed_passive_at = now() - interval '2 days', last_wrong_at = null where id=$1`, [old]);
await q(U, `select public.record_vocab_practice($1, true)`, [old]);
ok((await row(old)).srs_passive === 4 && await days(old, 'due_passive') === 14, 'record_vocab_practice now follows 1-3-7-14-30');

// rights
ok(!(await tries(T, `select public.record_practice($1,'{"source":"quiz","result":"correct"}'::jsonb,null)`, [sid])), 'the teacher cannot write practice of the student');
ok(!(await tries(U2, `select public.record_practice($1,'{"source":"quiz","result":"correct"}'::jsonb,null)`, [sid])), 'another student cannot write');
ok(!(await tries(U, `insert into public.practice_attempts(student_id,user_id,day,source,item_kind,result) values ($1,$2,current_date,'quiz','word','correct')`, [sid, U])), 'no direct insert (only through record_practice)');
ok(!(await tries(U, `select public.record_practice($1,'{"source":"cheat","result":"correct"}'::jsonb,null)`, [sid])), 'unknown source rejected');
const n = async (uid, s) => (await q(uid, `select count(*)::int n from public.practice_attempts where student_id=$1`, [s])).rows[0].n;
const all = await n(U, sid);
ok(all >= 10, 'the student reads own attempts');
ok(await n(T, sid) === all, 'the own teacher reads all attempts');
ok(await n(T2, sid) === 0 && await n(U2, sid) === 0, 'another teacher and another student see nothing');
ok(!(await tries(U, `update public.practice_attempts set result='correct'`, [])) || (await q(U, `select count(*)::int n from public.practice_attempts where result='correct'`)).rows[0].n < all, 'attempts cannot be rewritten');
// a word of another relation cannot be practised through this relation
const foreign = (await pg.query(`insert into public.vocab_items(student_id,term,translation) values ($1,'fiets','bike') returning id`, [sid2])).rows[0].id;
await rec(U, sid, {source: 'flashcards', vocab_id: foreign, result: 'self_known'}, true);
ok((await row(foreign)).srs_passive === 0, "a word of another relation is never changed");

// daily_prep lease: one generation per relation and day
const claim = (uid, s, d = 'current_date') => q(uid, `select public.claim_daily_prep($1, ${d}, 'nl') c`, [s]).then(x => x.rows[0].c);
ok(await claim(U, sid) === 'claimed', 'first tab claims the preparation');
ok(await claim(U, sid) === 'running', 'a second tab/device waits (no duplicate generation)');
ok(await claim(T, sid) === 'running', 'the teacher too');
ok(!(await tries(U2, `select public.claim_daily_prep($1, current_date, 'nl')`, [sid])), 'another student cannot claim');
ok(!(await tries(U, `select public.claim_daily_prep($1, current_date + 5, 'nl')`, [sid])), 'only today (± 1 day)');
await q(U, `select public.finish_daily_prep($1, current_date, false, '[{"id":"x"}]'::jsonb, 0, 'timeout')`, [sid]);
ok((await q(U, `select status, questions from public.daily_prep where student_id=$1`, [sid])).rows[0].status === 'failed', 'a failed generation is stored with its fallback questions');
ok(await claim(U, sid) === 'failed', 'no immediate retry');
await pg.query(`update public.daily_prep set updated_at = now() - interval '5 minutes' where student_id=$1`, [sid]);
ok(await claim(U, sid) === 'claimed', 'recovery: one retry after 2 minutes');
await q(U, `select public.finish_daily_prep($1, current_date, true, '[{"id":"y"}]'::jsonb, 3, null)`, [sid]);
ok(await claim(U, sid) === 'ready', 'ready is reused (no new generation)');
ok(!(await tries(U, `update public.daily_prep set status='running'`, [])) || (await pg.query(`select status from public.daily_prep where student_id=$1`, [sid])).rows[0].status === 'ready', 'no direct writes');
ok((await q(T2, `select count(*)::int n from public.daily_prep`)).rows[0].n === 0, 'another teacher cannot read the preparation');
// a started day is never prepared again
await q(U2, `insert into public.daily_runs(student_id, day, questions) values ($1, current_date, '[]'::jsonb)`, [sid2]);
ok(await claim(U2, sid2) === 'started', 'a challenge that already started is kept (no preparation)');
// expired lease (crashed tab) can be taken over
ok(await claim(U, sid, 'current_date - 1') === 'claimed', 'yesterday (time zone) can be claimed');
await pg.query(`update public.daily_prep set lease_until = now() - interval '1 minute' where student_id=$1 and day = current_date - 1`, [sid]);
ok(await claim(U, sid, 'current_date - 1') === 'claimed', 'an expired lease is taken over');

console.log(`\n${passes} passed, ${failures} failed`);
if (failures) process.exit(1);
