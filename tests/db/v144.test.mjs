// v144: lesson packages in minutes (25 and 50 minute lessons), taken from the package by themselves.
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
  'v52.sql', 'v56.sql', 'v57.sql', 'v58.sql', 'v59.sql', 'v60.sql', 'v61.sql', 'v63.sql', 'v119.sql', 'v120.sql', 'v124.sql', 'v126.sql', 'v130.sql', 'v140.sql']) await pg.exec(sql(f));
const T = '00000000-0000-0000-0000-0000000144a1', T2 = '00000000-0000-0000-0000-0000000144a2', U = '00000000-0000-0000-0000-0000000144b1';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.test',now()),('${T2}','t2@x.test',now()),('${U}','s@x.test',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.test','teacher'),('${T2}','t2@x.test','teacher'),('${U}','s@x.test','student') on conflict (id) do update set role=excluded.role;
  update public.profiles set billing_enabled=true where id='${T}';`);
const one = async (t, p = []) => (await pg.query(t, p)).rows[0];
const student = async (mail, uid = null) => (await one(`insert into public.students(teacher_id,name,email,user_id) values ($1,'Test',$2,$3) returning id`, [T, mail, uid])).id;
let hour = 24;   // every lesson its own hour, in the order they are made
const lesson = async (s, min, o = {}) => { hour += 2; const st = new Date(Date.now() + (o.h ?? hour) * 3600e3), row = await one(`insert into public.lessons(student_id,teacher_id,starts_at,ends_at,timezone,created_by,created_via,payment_status,price_cents,currency) values ($1,$2,$3,$4,'Europe/Amsterdam',$2,$5,$6,$7,$8) returning id`,
  [s, T, st, new Date(+st + min * 60e3), o.via || 'teacher', o.pay ?? null, o.price ?? null, o.price == null ? null : 'EUR']); return row.id; };
const L = async id => { const r = await one('select payment_status p, price_cents c, currency k from public.lessons where id=$1', [id]); return [r.p, r.c, r.k]; };
const buy = (s, n, min, cents, uid = T, from = null) => as(pg, uid, () => pg.query('select public.buy_package($1,$2,$3,$4,$5,$6) n', [s, n, min, cents, 'EUR', from])).then(r => r.rows[0].n);
const left = async (s, uid = T) => (await as(pg, uid, () => pg.query('select minutes_left m from public.package_overview($1)', [s]))).rows.map(r => r.m);
const rpc = (q, p) => as(pg, T, () => pg.query(q, p));

const old = await student('old@x.test'); await pg.query(`insert into public.lesson_packages(student_id,lessons_total,price_cents,paid_at) values ($1,4,10000,now())`, [old]); const oldL = await lesson(old, 50, {pay: 'open', price: 4500});
await pg.exec(sql('v144.sql')); await pg.exec(sql('v144.sql')); ok(true, 'v144 runs (twice → idempotent)');
eq(await L(oldL), ['open', 4500, 'EUR'], 'an existing lesson is untouched');
await rpc('select public.use_credit($1)', [oldL]);
eq((await rpc('select used, remaining from public.package_balance($1)', [old])).rows[0], {used: 1, remaining: 3}, 'an older package still counts in lessons');
eq(await L(await lesson(old, 50, {pay: 'open', price: 4500})), ['open', 4500, 'EUR'], 'an older package takes nothing by itself');

const s = await student('s@x.test', U), past = await lesson(s, 50, {h: -48, pay: 'open', price: 4500}), paid = await lesson(s, 50, {pay: 'paid', price: 4500}), a = await lesson(s, 50, {pay: 'open', price: 4500}), b = await lesson(s, 25), site = await lesson(s, 25, {via: 'website', pay: 'open', price: 1000}), rep = await lesson(s, 50, {pay: 'reported', price: 4500});
eq(await buy(s, 4, 50, 16000), 2, 'package of 4 × 50 min for € 160: two unpaid lessons are paid at once');
eq([await L(a), await L(b)], [['paid', 4000, 'EUR'], ['paid', 2000, 'EUR']], '50 minutes = € 40, 25 minutes = € 20');
eq([await L(past), await L(paid), await L(site), await L(rep)], [['open', 4500, 'EUR'], ['paid', 4500, 'EUR'], ['open', 1000, 'EUR'], ['reported', 4500, 'EUR']], 'past, paid, reported and website lessons are untouched');
eq(await left(s), [125], '200 − 75 = 125 minutes left');
const c = await lesson(s, 50), d = await lesson(s, 50), e = await lesson(s, 50, {pay: 'open', price: 4500}), f = await lesson(s, 25);
eq([await L(c), await L(d), await L(e), await L(f), await left(s)], [['paid', 4000, 'EUR'], ['paid', 4000, 'EUR'], ['open', 4500, 'EUR'], ['paid', 2000, 'EUR'], [0]], 'new lessons come off by themselves; one that does not fit stays open; the last 25 minutes fit a short lesson');
eq((await rpc('select used, remaining from public.package_balance($1)', [s])).rows[0], {used: 4, remaining: 0}, 'the balance shows 0 lessons left');
await rpc(`update public.lessons set status='cancelled' where id=$1`, [c]);
eq([await L(e), await left(s)], [['paid', 4000, 'EUR'], [0]], 'cancelled: the minutes go to the next unpaid lesson');
eq((await L(c))[0], 'open', 'the cancelled lesson is no longer paid');
await rpc(`update public.lessons set ends_at = starts_at + interval '25 minutes' where id=$1`, [d]);
eq([await L(d), await left(s)], [['paid', 2000, 'EUR'], [25]], 'made shorter: half the price, 25 minutes back');
await rpc(`update public.lessons set ends_at = starts_at + interval '80 minutes' where id=$1`, [d]);
eq([(await L(d))[0], await left(s)], ['open', [50]], 'made too long for the package: open again');
await rpc(`select public.set_payment($1,'open')`, [a]);
eq([await L(a), await left(s)], [['open', 4500, 'EUR'], [100]], '"Terugdraaien": own price back, minutes back');
ok((await rpc('select public.package_debit($1,true) r', [c])).rows[0].r && (await left(s))[0] === 50 && (await L(c))[0] === 'open', 'a late cancellation can still be charged by hand');
await rpc('select public.use_credit($1)', [a]); eq([await L(a), await left(s)], [['paid', 4000, 'EUR'], [0]], '"Betalen met tegoed" uses the package');
await rpc('delete from public.lessons where id=$1', [a]); eq(await left(s), [50], 'a deleted lesson gives its minutes back');

const rec = (await rpc('select record_id r from public.package_overview($1)', [s])).rows[0].r;
await rpc('select public.void_payment($1)', [rec]);
eq([await left(s), await L(e), (await L(b))[0], await L(paid)], [[], ['open', 4500, 'EUR'], 'open', ['paid', 4500, 'EUR']], 'corrected: the package is gone, own prices are back, a separately paid lesson stays paid');

const m = await student('m@x.test'); await pg.query(`insert into public.student_billing(student_id,price_cents,mode) values ($1,4500,'package')`, [m]); await buy(m, 2, 50, 8000); const m1 = await lesson(m, 50);
eq(await L(m1), ['paid', 4000, 'EUR'], 'a student who pays per package is covered too'); await rpc(`update public.lessons set status='completed' where id=$1`, [m1]); eq(await left(m), [50], 'completing the lesson does not take it off twice');
const w = await student('w@x.test'), w1 = await lesson(w, 50, {h: -400, pay: 'open', price: 1}); eq(await buy(w, 1, 50, 100, T, new Date(Date.now() - 500 * 3600e3)), 1, 'a start date in the past also covers lessons that already took place');
ok(await fails(() => buy(s, 5, 50, 100, T2), /Not authorized/) && await fails(() => buy(s, 5, 50, 100, U), /Not authorized/), 'another teacher and the student cannot register a package');
eq([await left(w, T2), await left(w, U)], [[], []], 'nobody else sees it');
ok(await fails(() => buy(s, 0, 50, 100), /Invalid/) && await fails(() => as(pg, U, () => pg.query('select public.package_cover($1,null,false)', [w1])), /permission denied/), 'nonsense is refused; the inner functions are closed');
console.log(`\n${passes} passed, ${failures} failed`); if (failures) process.exit(1);
