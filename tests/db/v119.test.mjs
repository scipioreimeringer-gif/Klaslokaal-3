// v119: Google Calendar "alleen als Bezet" — setting per own connection, rewrites already-sent lessons, never another's.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION);
for (const f of MIGRATIONS) await pg.exec(sql(f));
for (const f of ['v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql', 'v52.sql', 'v56.sql', 'v57.sql']) await pg.exec(sql(f));

const T = '00000000-0000-0000-0000-000000000b11', U = '00000000-0000-0000-0000-000000000b12', X = '00000000-0000-0000-0000-000000000b13';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.nl',now()),('${U}','u@x.nl',now()),('${X}','x@x.nl',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.nl','teacher'),('${U}','u@x.nl','student'),('${X}','x@x.nl','teacher') on conflict (id) do update set role=excluded.role;`);
const q = (uid, text, params = []) => as(pg, uid, () => pg.query(text, params));
const fails = async (fn) => { try { await fn(); return false; } catch { return true; } };
const sid = (await pg.query(`insert into public.students(teacher_id,email,name,curriculum_subject,level,user_id) values ($1,'u@x.nl','Ana','pt','A2',$2) returning id`, [T, U])).rows[0].id;
const day = new Date(Date.now() + 3 * 86400e3).toISOString().slice(0, 10);
const les = (await q(T, `select id from public.schedule_lessons($1,$2::timestamp,'Europe/Amsterdam',60,1)`, [sid, day + ' 10:00'])).rows[0].id;

// an existing connection from before v119 (another teacher) keeps working unchanged
await q(X, `select public.gcal_connect('x@gmail.com','v1:X')`);
await pg.exec(sql('v119.sql')); await pg.exec(sql('v119.sql'));
ok(true, 'v119 runs twice (idempotent)');
ok((await q(X, `select public.gcal_status() s`)).rows[0].s.busy_only === false, 'existing connections keep their names (default off)');

await q(T, `select public.gcal_connect('scipey.test@gmail.com','v1:T')`);
await q(T, `select public.gcal_set_busy_only(true)`);
await q(T, `select public.gcal_choose_calendar('busy-cal','Lingavio Busy')`);
await q(T, `select public.gcal_set_types(true,false,false)`);
let c = (await q(T, `select public.gcal_context() c`)).rows[0].c;
ok(c.busy_only === true && c.calendar_id === 'busy-cal', 'the choice is stored and the server sync sees it');
ok((await q(T, `select public.gcal_status() s`)).rows[0].s.busy_only === true, 'the agenda shows it');
// lesson sent to Google earlier (with a name): link exists, queue empty
await pg.exec(`delete from public.calendar_outbox where teacher_id='${T}'; insert into public.calendar_links(lesson_id,teacher_id,event_id) values ('${les}','${T}','tr${les.replace(/-/g, '')}') on conflict do nothing;`);
await q(T, `select public.gcal_set_busy_only(false)`);
await q(T, `select public.gcal_set_busy_only(true)`);
const ob = (await pg.query(`select lesson_id, op from public.calendar_outbox where teacher_id='${T}'`)).rows;
ok(ob.length === 1 && ob[0].lesson_id === les && ob[0].op === 'upsert', 'switching rewrites the lessons already in Google (once, no duplicates)');
const n0 = ob.length; await q(T, `select public.gcal_set_busy_only(true)`);
ok((await pg.query(`select count(*)::int n from public.calendar_outbox where teacher_id='${T}'`)).rows[0].n === n0, 'the same choice again queues nothing extra');
ok((await q(X, `select public.gcal_status() s`)).rows[0].s.busy_only === false, 'another teacher is never changed');
ok(await fails(() => q(U, `select public.gcal_set_busy_only(true)`)), 'a learner without a connection cannot use it');
ok(await fails(() => as(pg, null, () => pg.query(`select public.gcal_set_busy_only(true)`))) , 'not callable without login');
ok((await q(T, `select count(*)::int n from public.lessons`)).rows[0].n === 1, 'no lesson changed or removed');

console.log(`\n${passes} passed, ${failures} failed`);
if (failures) process.exit(1);
