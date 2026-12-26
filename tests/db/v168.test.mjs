// v168: the day a payment was made, a paid package with its date, and refunds.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ` — got ${JSON.stringify(a)}`));
const fails = async (f, re) => { try { await f(); return false; } catch (e) { return re.test(e.message); } };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
for (const f of [...MIGRATIONS, 'v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql',
  'v52.sql', 'v56.sql', 'v57.sql', 'v58.sql', 'v59.sql', 'v60.sql', 'v61.sql', 'v63.sql', 'v119.sql', 'v120.sql', 'v124.sql', 'v126.sql', 'v130.sql', 'v140.sql', 'v144.sql']) await pg.exec(sql(f));
const T = '00000000-0000-0000-0000-0000000168a1', T2 = '00000000-0000-0000-0000-0000000168a2', U = '00000000-0000-0000-0000-0000000168b1';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.test',now()),('${T2}','t2@x.test',now()),('${U}','s@x.test',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.test','teacher'),('${T2}','t2@x.test','teacher'),('${U}','s@x.test','student') on conflict (id) do update set role=excluded.role;
  update public.profiles set billing_enabled=true where id='${T}';`);
const one = async (t, p = []) => (await pg.query(t, p)).rows[0], q = (uid, t, p = []) => as(pg, uid, () => pg.query(t, p)).then(r => r.rows);
const s = (await one(`insert into public.students(teacher_id,name,email,user_id) values ($1,'Test','s@x.test',$2) returning id`, [T, U])).id;
let h = 24; const lesson = async () => { h += 2; const st = new Date(Date.now() + h * 3600e3); return (await one(`insert into public.lessons(student_id,teacher_id,starts_at,ends_at,timezone,created_by,created_via,payment_status,price_cents,currency) values ($1,$2,$3,$4,'UTC',$2,'teacher','open',4500,'EUR') returning id`, [s, T, st, new Date(+st + 50 * 60e3)])).id; };
const day = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
const a = await lesson(); await q(T, `select public.set_payment($1,'paid')`, [a]);
const before = JSON.stringify(await one('select * from public.lessons where id=$1', [a]));
await pg.exec(sql('v168.sql')); await pg.exec(sql('v168.sql')); ok(true, 'v168 runs (twice → idempotent)');
eq(JSON.stringify(await one('select * from public.lessons where id=$1', [a])), before, 'an existing payment is untouched');

const paidOn = async id => (await one(`select to_char(payment_confirmed_at at time zone 'UTC','YYYY-MM-DD') d from public.lessons where id=$1`, [id])).d;
await q(T, 'select public.set_lesson_paid_on($1,$2)', [a, day(40)]); eq(await paidOn(a), day(40), 'a single lesson: the day it was paid');
const b = await lesson(); ok(await fails(() => q(T, 'select public.set_lesson_paid_on($1,$2)', [b, day(1)]), /Not paid/), 'an unpaid lesson has no such day');
ok(await fails(() => q(T, 'select public.set_lesson_paid_on($1,$2)', [a, day(-10)]), /Invalid date/), 'not in the future');
for (const [who, u] of [['another teacher', T2], ['the student', U]]) ok(await fails(() => q(u, 'select public.set_lesson_paid_on($1,$2)', [a, day(1)]), /Not authorized/), who + ' cannot change it');

const n = (await q(T, 'select public.buy_package_on($1,10,50,50000,$2,null,$3) n', [s, 'EUR', day(16)]))[0].n; eq(n, 1, 'package bought: the open lesson is paid from it');
const r = await one(`select id, to_char(paid_on,'YYYY-MM-DD') d, amount_cents from public.payment_records`); eq([r.d, r.amount_cents], [day(16), 50000], 'with the day it was paid');
const pack = async () => (await one(`select to_char(paid_at at time zone 'UTC','YYYY-MM-DD') d from public.lesson_packages`)).d; eq([await pack(), await paidOn(b)], [day(16), day(16)], 'the package and its lesson too');
await q(T, 'select public.set_lesson_paid_on($1,$2)', [b, day(20)]); eq([await pack(), await paidOn(b)], [day(20), day(20)], 'changed on the lesson: the whole registration moves');
ok(await fails(() => q(T2, 'select public.buy_package_on($1,2,50,1000,$2,null,$3)', [s, 'EUR', day(1)]), /./), 'another teacher cannot sell a package');
ok(await fails(() => q(T2, 'select public.set_paid_on($1,$2)', [r.id, day(1)]), /Not authorized/), 'or move a payment');

const back = (cents, u = T, of = r.id, cur = 'EUR', d = day(2)) => q(u, 'select public.record_refund($1,$2,$3,$4,$5,$6) id', [s, cents, cur, d, 'terug', of]);
for (const [who, u] of [['another teacher', T2], ['the student', U]]) ok(await fails(() => back(100, u), /Not authorized/), who + ' cannot record a refund');
await back(20000); ok(await fails(() => back(30001), /Refund too high/), 'never more than was paid'); ok(await fails(() => back(100, T, r.id, 'USD'), /Refund too high/), 'in the same currency'); ok(await fails(() => back(0), /Invalid amount/), 'not zero');
eq((await q(U, 'select amount_cents a from public.my_payment_history($1)', [s])).map(x => x.a), [-20000, 50000], 'the student sees the refund as minus');
eq((await q(T2, 'select * from public.payment_records')).length, 0, 'another teacher sees nothing');
await q(T, 'select public.void_payment($1)', [r.id]); eq((await one('select count(*)::int n from public.payment_records where voided_at is null')).n, 0, 'correcting the payment corrects its refund'); eq((await one('select count(*)::int n from public.payment_records')).n, 2, 'both stay in the history');
eq((await one('select payment_status p from public.lessons where id=$1', [b])).p, 'open', 'and the lesson is open again');
ok(await fails(() => as(pg, null, () => pg.query('select public.record_refund($1,1,$2,$3,null,null)', [s, 'EUR', day(1)])), /./), 'not without signing in');
console.log(`\n${passes} passed, ${failures} failed`); if (failures) process.exit(1);
