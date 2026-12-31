// v249: learners book within the lessons they paid for; without credit they send a proposal that the teacher answers.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readdirSync} from 'node:fs';
import {sql, root, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ` — got ${JSON.stringify(a)}`));
const fails = async (f, re) => { try { await f(); return false; } catch (e) { if (!re.test(e.message)) console.log('   other error:', e.message); return re.test(e.message); } };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
const versions = readdirSync(root + '/supabase').filter(f => /^v\d+\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
for (const f of [...MIGRATIONS, ...versions]) await pg.exec(sql(f));
ok((await pg.exec(sql('v249.sql'))).at(-1).rows[0].klaar === true, 'twice = safe, ends with klaar = true');
const [T, T2, U, V] = ['a1', 'a2', 'b1', 'b2'].map(x => '00000000-0000-0000-0000-0000000249' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 'u', 'student'], [V, 'v', 'student']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
await pg.query(`update public.profiles set billing_enabled=true where id=$1`, [T]);
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows), one = async (t, p) => (await pg.query(t, p)).rows[0];
const add = async (u, mail) => (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S',$2,$3,'nl') returning id`, [T, mail, u])).id;
const s = await add(U, 'u@x.test'), v = await add(V, 'v@x.test');
await pg.query(`insert into public.student_billing(student_id,price_cents,mode) values ($1,4500,'lesson'),($2,4500,'lesson')`, [s, v]);
await q(T, `select public.save_availability('Europe/Amsterdam',$1)`, [JSON.stringify([1, 2, 3, 4, 5, 6, 7].map(weekday => ({weekday, start: '08:00', end: '20:00'})))]);
const at = (d, h) => new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + d, h)).toISOString();
const credit = async (sid = s, min = 50, u = U) => (await q(u, 'select public.booking_credit($1,$2) n', [sid, min]))[0].n;
const book = (d, h, {sid = s, u = U, min = 50, weeks = 1} = {}) => q(u, 'select id, payment_status p from public.book_lesson($1,$2,$3,$4)', [sid, at(d, h), min, weeks]);
const ask = async (d, h, {sid = s, u = U, min = 50, weeks = 1} = {}) => (await q(u, 'select public.request_lesson($1,$2,$3,$4) id', [sid, at(d, h), min, weeks]))[0].id;
const answer = (id, yes, u = T) => q(u, 'select public.decide_lesson_request($1,$2) n', [id, yes]);
const planned = async sid => (await one(`select count(*)::int n from public.lessons where student_id=$1 and status='scheduled'`, [sid])).n;
const notes = async (u, kind) => (await one(`select count(*)::int n, count(*) filter (where read_at is null)::int fresh from public.notifications where user_id=$1 and kind=$2`, [u, kind]));

eq(await credit(), 0, 'nothing paid: no lessons left');
ok(await fails(() => book(2, 9), /NO_CREDIT/) && await planned(s) === 0, 'without credit nothing is booked');
await q(T, `select public.buy_package($1,4,50,16000,'EUR',null)`, [s]);
eq([await credit(), await credit(s, 25), await credit(s, 60)], [4, 8, 3], 'a package of 4 × 50 min: 4 lessons, 8 short ones or 3 of an hour');
eq((await book(2, 9))[0].p, 'paid', 'with credit the lesson is planned and paid at once');
ok(await fails(() => book(3, 9, {weeks: 4}), /NO_CREDIT/) && await planned(s) === 1 && await credit() === 3, 'four weeks with three lessons left: nothing at all is booked');
eq((await book(3, 9, {weeks: 3})).map(x => x.p), ['paid', 'paid', 'paid'], 'three weeks fit');
eq(await credit(), 0, 'the credit is used up'); ok(await fails(() => book(4, 9), /NO_CREDIT/), 'and then it is a proposal');
await q(T, `update public.lessons set status='cancelled' where id=(select id from public.lessons where student_id=$1 order by starts_at limit 1)`, [s]);
eq(await credit(), 1, 'a cancelled lesson can be booked again');

// credit counted in lessons (Betalingen)
await q(T, `select public.record_payment($1,'{}',9000,'EUR',current_date,'',2)`, [v]);
eq(await credit(v, 50, V), 2, 'prepaid credit counts too'); await book(2, 12, {sid: v, u: V}); eq(await credit(v, 50, V), 1, 'a planned lesson takes its place in the credit');
await book(3, 12, {sid: v, u: V}); ok(await fails(() => book(4, 12, {sid: v, u: V}), /NO_CREDIT/) && await credit(v, 50, V) === 0, 'not more than was paid for');
await pg.query(`update public.lessons set status='completed', payment_status='open', starts_at=now()-interval '2 hours', ends_at=now()-interval '1 hour' where id=(select id from public.lessons where student_id=$1 order by starts_at limit 1)`, [v]);
await q(T, `select public.use_credit((select id from public.lessons where student_id=$1 and status='completed'))`, [v]); eq(await credit(v, 50, V), 0, 'given and paid with credit: still counted once');
ok(await fails(() => credit(s, 50, V), /Not authorized/) && await fails(() => q(U, 'select public.lesson_credit_free($1)', [s]), /permission denied/), 'somebody else cannot see it');

// proposals
const before = await planned(v), r = await ask(5, 12, {sid: v, u: V});
eq([await planned(v), await notes(T, 'lesson_request')], [before, {n: 1, fresh: 1}], 'a proposal plans nothing; the teacher gets a notification');
ok(await fails(() => ask(5, 12, {sid: v, u: V}), /REQUEST_TWICE/) && await fails(() => ask(5, 12, {sid: v}), /Not authorized/) && await fails(() => ask(5, 3, {sid: v, u: V}), /NOT_AVAILABLE/), 'not twice, not for somebody else, not outside the availability');
ok(await fails(() => ask(3, 12, {sid: v, u: V}), /NOT_AVAILABLE/), 'not on a moment that is taken');
ok(await fails(() => answer(r, true, V), /Not authorized/) && await fails(() => answer(r, true, T2), /Not authorized/), 'only the own teacher answers');
eq([(await q(V, 'select id from public.lesson_requests')).length, (await q(T, 'select id from public.lesson_requests')).length, (await q(U, 'select id from public.lesson_requests')).length, (await q(T2, 'select id from public.lesson_requests')).length], [1, 1, 0, 0], 'only the learner and the teacher see it');
ok(await fails(() => q(V, `update public.lesson_requests set status='accepted'`), /permission denied/), 'and nobody changes it directly');
eq((await answer(r, true))[0].n, 1, 'yes');
eq([await planned(v), (await one(`select payment_status p from public.lessons where student_id=$1 order by starts_at desc limit 1`, [v])).p, (await notes(T, 'lesson_request')).fresh, (await notes(V, 'lesson_planned')).fresh], [before + 1, 'open', 0, 1], 'the lesson is planned, still to be paid; the learner hears it');
ok(await fails(() => answer(r, false), /REQUEST_GONE/), 'answered once');
const w = await ask(6, 12, {sid: v, u: V, weeks: 3}); eq((await one(`select data->>'count' c from public.notifications where ref_id=$1`, [w])).c, '3', 'a weekly proposal');
await answer(w, true); eq(await planned(v), before + 4, 'a weekly proposal plans all weeks');
const no = await ask(7, 12, {sid: v, u: V}); await answer(no, false); eq([await planned(v), (await notes(V, 'lesson_request_declined')).fresh], [before + 4, 1], 'no: nothing is planned, the learner hears it');
const c = await ask(8, 12, {sid: v, u: V}); await q(T, `insert into public.lessons(student_id,teacher_id,starts_at,ends_at,timezone,created_by) values ($1,$2,$3,$4,'Europe/Amsterdam',$2)`, [s, T, at(8, 12), at(8, 13)]);
ok(await fails(() => answer(c, true), /DOUBLE_BOOKING_TEACHER/) && (await one('select status s from public.lesson_requests where id=$1', [c])).s === 'pending', 'taken in the meantime: refused, the proposal stays open');
ok(await fails(() => q(U, 'select public.withdraw_lesson_request($1)', [c]), /Not authorized/), 'somebody else cannot take it back');
await q(V, 'select public.withdraw_lesson_request($1)', [c]); eq([(await one('select status s from public.lesson_requests where id=$1', [c])).s, (await notes(T, 'lesson_request')).fresh], ['withdrawn', 0], 'the learner takes it back; the notification is no longer news');
for (let i = 0; i < 10; i++) await ask(20 + i, 15, {sid: v, u: V}); ok(await fails(() => ask(31, 15, {sid: v, u: V}), /REQUEST_LIMIT/), 'at most ten open proposals');
console.log(`\n${passes} passed, ${failures} failed`); if (failures) process.exit(1);
