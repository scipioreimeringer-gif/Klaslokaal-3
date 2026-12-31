// v247: trial lessons follow the weekly availability — same times, same time zone, free days and existing lessons still go first.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
for (const f of [...MIGRATIONS, 'v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql',
  'v52.sql', 'v56.sql', 'v57.sql', 'v58.sql', 'v59.sql', 'v60.sql', 'v61.sql', 'v119.sql', 'v120.sql', 'v124.sql', 'v126.sql', 'v130.sql', 'v140.sql']) await pg.exec(sql(f));

const T = '00000000-0000-0000-0000-0000000247a1', T2 = '00000000-0000-0000-0000-0000000247a2', TZ = 'America/Sao_Paulo';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.test',now()),('${T2}','t2@x.test',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.test','teacher'),('${T2}','t2@x.test','teacher') on conflict (id) do update set role=excluded.role;`);
const q = (uid, t, p = []) => as(pg, uid, () => pg.query(t, p));
const one = async (t, p = []) => (await pg.query(t, p)).rows[0];
const week = (s, e) => [1, 2, 3, 4, 5, 6, 7].map(d => ({weekday: d, start: s, end: e}));
const avail = (blocks, tz = TZ, uid = T) => q(uid, 'select public.save_availability($1,$2)', [tz, JSON.stringify(blocks)]);
const save = (o = {}) => q(T, 'select public.booking_admin_save($1)', [JSON.stringify({slug: 'les', enabled: true, require_calendar: false, timezone: TZ, minutes: 25, buffer_minutes: 30, step_minutes: 30, min_notice_hours: 12, max_days: 30,
  pay_hours: 24, pay_before_hours: 3, change_hours: 24, price_cents: 1000, currency: 'EUR', payment_info: 'x', notify_email: '', week: [1, 2, 3, 4, 5, 6, 7].map(d => ({d, s: '19:30', e: '20:30'})), exceptions: [], ...o})]);
const slots = async () => (await one(`select to_jsonb(public.booking_pub_slots('les')) s`)).s.map(v => new Date(v).toISOString());
const dayOf = async n => (await one(`select ((now() at time zone '${TZ}')::date + $1::int)::text d`, [n])).d;
const at = (d, h) => new Date(d + 'T' + h + ':00-03:00').toISOString();
const [d3, d4] = [await dayOf(3), await dayOf(4)];
const on = async d => (await slots()).filter(x => x >= at(d, '00:00') && x < at(d, '23:59')).map(x => new Date(x).toLocaleTimeString('nl-NL', {timeZone: TZ, hour: '2-digit', minute: '2-digit'}));

await avail(week('09:00', '12:00')); await save();
ok((await on(d3)).join() === '19:30,20:00', 'before v247: the separate trial times');
await pg.exec(sql('v247.sql')); const r = await pg.exec(sql('v247.sql'));
ok(r.at(-1).rows[0].klaar === true, 'v247 runs twice and says klaar = true');
ok((await on(d3)).join() === '09:00,09:30,10:00,10:30,11:00,11:30', 'after v247: exactly the availability, the old trial times are not used');
await avail([...week('10:00', '11:00'), ...week('14:00', '15:00')]);
ok((await on(d3)).join() === '10:00,10:30,14:00,14:30', 'a new availability counts at once, also with two blocks');
await save({exceptions: [{from: d4, to: d4, blocks: []}]});
ok(!(await on(d4)).length && (await on(d3)).length === 4, 'a free day stays free');
await pg.query(`insert into public.personal_events(owner_id,kind,external_id,title,starts_at,ends_at) values ($1,'preply','p1','x',$2,$3)`, [T, at(d3, '10:00'), at(d3, '10:50')]);
ok((await on(d3)).join() === '14:00,14:30', 'a Preply lesson still takes its time and the break off');
await avail(week('09:00', '10:00'), TZ, T2);
ok((await on(d3)).join() === '14:00,14:30', 'the availability of another teacher changes nothing');
await avail(week('14:00', '15:00'), 'Europe/Amsterdam'); await save({timezone: TZ});
const zone = async () => (await one(`select timezone z from public.booking_settings where teacher_id='${T}'`)).z;
ok(await zone() === 'Europe/Amsterdam', 'the time zone follows the availability, also when the trial settings are saved with another one');
ok((await slots()).every(x => /^14:[03]0$/.test(new Date(x).toLocaleTimeString('nl-NL', {timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit'}))), 'so 14:00 means 14:00 there');
await avail([]); ok(!(await slots()).length, 'no availability = no trial lessons');
ok((await one(`select jsonb_array_length(week) n from public.booking_settings where teacher_id='${T}'`)).n === 7, 'the old times are still stored');
console.log(`\nv247: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
