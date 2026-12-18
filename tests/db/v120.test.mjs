// v120: "alleen als Bezet" is one way — a block changed or deleted in Google never changes the lesson; it is written back.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION);
for (const f of MIGRATIONS) await pg.exec(sql(f));
for (const f of ['v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql', 'v52.sql', 'v56.sql', 'v57.sql', 'v119.sql']) await pg.exec(sql(f));

const T = '00000000-0000-0000-0000-000000000c11', U = '00000000-0000-0000-0000-000000000c12', X = '00000000-0000-0000-0000-000000000c13', V = '00000000-0000-0000-0000-000000000c14';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.nl',now()),('${U}','u@x.nl',now()),('${X}','x@x.nl',now()),('${V}','v@x.nl',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.nl','teacher'),('${U}','u@x.nl','student'),('${X}','x@x.nl','teacher'),('${V}','v@x.nl','student') on conflict (id) do update set role=excluded.role;`);
const q = (uid, text, params = []) => as(pg, uid, () => pg.query(text, params));
const mk = async (teacher, user, email) => (await pg.query(`insert into public.students(teacher_id,email,name,curriculum_subject,level,user_id) values ($1,$2,'Ana','pt','A2',$3) returning id`, [teacher, email, user])).rows[0].id;
const sT = await mk(T, U, 'u@x.nl'), sX = await mk(X, V, 'v@x.nl');
const day = n => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);
const plan = async (uid, sid, d) => (await q(uid, `select id from public.schedule_lessons($1,$2::timestamp,'Europe/Amsterdam',60,1)`, [sid, d + ' 10:00'])).rows[0].id;
const setup = async (uid, busy) => { await q(uid, `select public.gcal_connect($1,'v1:x')`, [uid + '@gmail.com']); await q(uid, `select public.gcal_set_busy_only($1)`, [busy]); await q(uid, `select public.gcal_choose_calendar('cal','Cal')`); await q(uid, `select public.gcal_set_types(true,false,false)`); };
await setup(T, true); await setup(X, false);
const lT = await plan(T, sT, day(3)), lX = await plan(X, sX, day(3)), lOld = await plan(T, sT, day(4));
const link = (t, l, ev) => pg.exec(`delete from public.calendar_outbox; insert into public.calendar_links(lesson_id,teacher_id,event_id,google_updated) values ('${l}','${t}','${ev}', now() - interval '1 hour') on conflict (lesson_id) do update set event_id=excluded.event_id, google_updated=excluded.google_updated;`);
await link(T, lT, 'lvaaa'); await link(T, lOld, 'tr' + lOld.replace(/-/g, '')); await link(X, lX, 'tr' + lX.replace(/-/g, ''));
await pg.exec(`delete from public.calendar_outbox`);

await pg.exec(sql('v120.sql'));
const queued = (await pg.query(`select lesson_id from public.calendar_outbox`)).rows.map(r => r.lesson_id);
ok(queued.length === 1 && queued[0] === lOld, 'running v120 queues only Bezet blocks with an old (lesson-based) id, once');
await pg.exec(sql('v120.sql')); ok(true, 'v120 runs twice (idempotent)');
await pg.exec(`delete from public.calendar_outbox`);
const les = async id => (await pg.query(`select status, starts_at from public.lessons where id=$1`, [id])).rows[0];
const now = new Date().toISOString();

// someone deletes the Bezet block in Google (e.g. another app with access to the calendar)
let r = (await q(T, `select public.gcal_apply($1::jsonb, null) r`, [JSON.stringify([{id: 'lvaaa', status: 'cancelled', updated: now}])])).rows[0].r;
ok((await les(lT)).status === 'scheduled', 'a deleted Bezet block does NOT cancel the lesson');
ok((await pg.query(`select count(*)::int n from public.calendar_outbox where lesson_id=$1 and op='upsert'`, [lT])).rows[0].n === 1, 'the block is queued to be written back');
ok(/Bezet-blok/.test((await pg.query(`select last_error from public.calendar_connections where teacher_id=$1`, [T])).rows[0].last_error || ''), 'the teacher gets a clear warning');
// someone moves it
await pg.exec(`delete from public.calendar_outbox`);
const before = (await les(lT)).starts_at;
await q(T, `select public.gcal_apply($1::jsonb, null)`, [JSON.stringify([{id: 'lvaaa', status: 'confirmed', updated: new Date(Date.now() + 1000).toISOString(), start: '2026-12-31T08:00:00Z', end: '2026-12-31T09:00:00Z', summary: 'Iets anders'}])]);
const after = await pg.query(`select starts_at, title from public.lessons where id=$1`, [lT]);
ok(after.rows[0].starts_at === before && after.rows[0].title === null, 'a moved or renamed block does NOT move or rename the lesson');
// a lesson cancelled IN Lingavio: its block disappearing is expected — no warning, nothing queued
await pg.exec(`update public.calendar_connections set last_error=null where teacher_id='${T}'; delete from public.calendar_outbox;`);
await q(T, `update public.lessons set status='cancelled' where id=$1`, [lT]); await pg.exec(`delete from public.calendar_outbox`);
await q(T, `select public.gcal_apply($1::jsonb, null)`, [JSON.stringify([{id: 'lvaaa', status: 'cancelled', updated: new Date(Date.now() + 5000).toISOString()}])]);
ok((await pg.query(`select count(*)::int n from public.calendar_outbox`)).rows[0].n === 0 && !(await pg.query(`select last_error from public.calendar_connections where teacher_id='${T}'`)).rows[0].last_error, 'cancelling in Lingavio gives no false warning');
// deleted block of a personal appointment → written back at the next sync
await pg.exec(`insert into public.calendar_extra_links(user_id,kind,item_id,event_id,fingerprint) values ('${T}','personal',gen_random_uuid(),'lvppp','f1')`);
await q(T, `select public.gcal_apply($1::jsonb, null)`, [JSON.stringify([{id: 'lvppp', status: 'cancelled', updated: now}])]);
ok((await pg.query(`select fingerprint from public.calendar_extra_links where event_id='lvppp'`)).rows[0].fingerprint === null, 'a deleted block of a personal appointment is rewritten at the next sync');
// without Bezet mode: unchanged two-way behaviour
await q(X, `select public.gcal_apply($1::jsonb, null)`, [JSON.stringify([{id: 'tr' + lX.replace(/-/g, ''), status: 'cancelled', updated: now}])]);
ok((await les(lX)).status === 'cancelled', 'without "alleen als Bezet" the old two-way behaviour stays (cancel in Google = cancel)');
ok(await q(U, `select count(*)::int n from public.calendar_links`).then(r => r.rows[0].n === 0, () => true), 'a learner never sees calendar links (no access at all)');

console.log(`\n${passes} passed, ${failures} failed`);
if (failures) process.exit(1);
