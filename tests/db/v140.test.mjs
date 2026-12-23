// v140: half an hour free before AND after every trial lesson from the website; only the lesson has to fit in a block.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {createHash} from 'node:crypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const fails = async (f, re) => { try { await f(); return false; } catch (e) { return re.test(e.message); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
for (const f of [...MIGRATIONS, 'v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql',
  'v52.sql', 'v56.sql', 'v57.sql', 'v58.sql', 'v59.sql', 'v60.sql', 'v61.sql', 'v119.sql', 'v120.sql', 'v124.sql', 'v126.sql', 'v130.sql']) await pg.exec(sql(f));

const T = '00000000-0000-0000-0000-0000000140a1', T2 = '00000000-0000-0000-0000-0000000140a2', TZ = 'America/Sao_Paulo';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.test',now()),('${T2}','t2@x.test',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.test','teacher'),('${T2}','t2@x.test','teacher') on conflict (id) do update set role=excluded.role;`);
const one = async (t, p = []) => (await pg.query(t, p)).rows[0];
const day = (await one(`select ((now() at time zone '${TZ}')::date + 5)::text d`)).d;
const at = h => new Date(`${day}T${h}:00-03:00`).toISOString();
const H = s => createHash('sha256').update(s).digest('hex');
const save = (o = {}, uid = T) => as(pg, uid, () => pg.query('select public.booking_admin_save($1)', [JSON.stringify({slug: 'les', enabled: true, require_calendar: false, timezone: TZ, minutes: 25, buffer_minutes: 5, step_minutes: 30,
  min_notice_hours: 12, max_days: 30, pay_hours: 24, pay_before_hours: 3, change_hours: 24, price_cents: 1000, currency: 'EUR', payment_info: 'IBAN test', notify_email: '',
  week: [], exceptions: [{from: day, to: day, blocks: [{s: '09:00', e: '10:00'}, {s: '12:00', e: '15:30'}, {s: '17:00', e: '17:30'}]}], ...o})]));
const slots = async (except = null) => (await one(`select to_jsonb(public.booking_pub_slots('les',$1)) s`, [except && H(except)])).s
  .map(x => new Date(Date.parse(x) - 3 * 3600e3).toISOString().slice(11, 16)).join(' ');
const book = (tok, h) => one(`select public.booking_pub_book('les',$1,null,$2,$3,'Test',$4,'A2','','Europe/Amsterdam','en') r`, [H(tok), at(h), tok, tok + '@x.test']);
const manage = (tok, a, h = null) => one(`select public.booking_pub_manage('les',$1,$2,$3) r`, [H(tok), a, h && at(h)]);
const appt = (s, e, blocks = true) => pg.query(`insert into public.personal_events(owner_id,title,starts_at,ends_at,blocks_lessons) values ($1,'Afspraak',$2,$3,$4) returning id`, [T, at(s), at(e), blocks]);

await save(); await save({slug: 'eigen', buffer_minutes: 10}, T2);
await book('oud', '12:00');
await pg.exec(sql('v140.sql')); await pg.exec(sql('v140.sql'));
ok(true, 'v140 runs (twice → idempotent)');
const kept = await one(`select max(buffer_minutes) filter (where slug='les') a, max(buffer_minutes) filter (where slug='eigen') b from public.booking_settings`);
ok(kept.a === 30 && kept.b === 10, 'the old standard of 5 minutes becomes 30, an own choice stays');
ok((await one(`select status from public.website_bookings where token_hash=$1`, [H('oud')])).status === 'pending', 'a booking made earlier is untouched');

ok(await slots() === '09:00 09:30 13:00 13:30 14:00 14:30 15:00 17:00', 'after a trial lesson 12:00–12:25 the next start is 13:00; a block of 30 minutes still has a time');
ok(await fails(() => book('kort', '12:30'), /TAKEN/), 'the server itself refuses a start inside the break');
await manage('oud', 'cancel');
ok((await slots()).includes('12:00 12:30 13:00'), 'after cancelling, the lesson and its break are free again');

await appt('13:00', '13:50');
ok(await slots() === '09:00 09:30 12:00 14:30 15:00 17:00', 'appointment 13:00–13:50: 12:00 fits before it, 12:30 does not, first start after it 14:30');
await appt('10:00', '10:30');
ok(await slots() === '09:00 12:00 14:30 15:00 17:00', 'appointment at 10:00: 09:00–09:25 leaves half an hour, 09:30 does not');
await appt('16:00', '16:30');
ok(await slots() === '09:00 12:00 14:30 15:00 17:00', 'exactly half an hour before and after an appointment is enough');
await appt('16:30', '16:31');
ok(!(await slots()).includes('17:00'), 'one minute less than half an hour is not enough');
await appt('08:00', '09:00', false);
ok((await slots()).startsWith('09:00'), 'an appointment that does not block lessons takes no time');

await book('eva', '12:00');
ok(await slots('eva') === '09:00 12:00 14:30 15:00', 'moving: the own lesson is not in its own way');
ok((await manage('eva', 'move', '14:30')).r.status === 'pending', 'moving to a free time works');
ok(await slots() === '09:00 12:00', 'after 14:30–14:55 there is no room at 15:00');
ok(await fails(() => as(pg, T2, () => pg.query(`select public.booking_pub_slots('les')`)), /permission denied/), 'the public functions stay closed for browsers');

console.log(`\nv140: ${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
