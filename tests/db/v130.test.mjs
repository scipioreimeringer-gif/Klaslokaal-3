// v130: trial lessons from the website — free times, reservation, manual payment, lapse, double bookings, privacy.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {createHash} from 'node:crypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const fails = async (f, re) => { try { await f(); return false; } catch (e) { if (!re.test(e.message)) console.log('    got: ' + e.message); return re.test(e.message); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
for (const f of [...MIGRATIONS, 'v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql',
  'v52.sql', 'v56.sql', 'v57.sql', 'v58.sql', 'v59.sql', 'v60.sql', 'v61.sql', 'v119.sql', 'v120.sql', 'v124.sql', 'v126.sql', 'v130.sql', 'v130.sql']) await pg.exec(sql(f));
ok(true, 'v130 runs (twice → idempotent)');

const T = '00000000-0000-0000-0000-0000000130a1', T2 = '00000000-0000-0000-0000-0000000130a2', S = '00000000-0000-0000-0000-0000000130a3';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.test',now()),('${T2}','t2@x.test',now()),('${S}','s@x.test',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.test','teacher'),('${T2}','t2@x.test','teacher'),('${S}','s@x.test','student') on conflict (id) do update set role=excluded.role;`);
const q = (uid, t, p = []) => as(pg, uid, () => pg.query(t, p));
const one = async (t, p = []) => (await pg.query(t, p)).rows[0];
const TZ = 'America/Sao_Paulo';
const dayOf = async n => (await one(`select ((now() at time zone '${TZ}')::date + $1::int)::text d`, [n])).d;
const all = (s, e) => [1, 2, 3, 4, 5, 6, 7].map(d => ({d, s, e}));
const save = (o = {}, uid = T) => q(uid, 'select public.booking_admin_save($1)', [JSON.stringify({slug: 'les', enabled: true, require_calendar: false, timezone: TZ, minutes: 25, buffer_minutes: 5, step_minutes: 30,
  min_notice_hours: 12, max_days: 30, pay_hours: 24, pay_before_hours: 3, change_hours: 24, price_cents: 1000, currency: 'EUR', payment_info: 'IBAN test', notify_email: '',
  week: [...all('08:30', '09:30'), ...all('10:00', '11:30')], exceptions: [], ...o})]);
const iso = v => new Date(v).toISOString();
const H = s => createHash('sha256').update(s).digest('hex');
const slots = async (except = null) => (await one(`select to_jsonb(public.booking_pub_slots('les',$1)) s`, [except && H(except)])).s.map(iso);
const at = (d, h) => iso(d + 'T' + h + ':00-03:00');
const book = async (tok, start, o = {}) => (await one(`select public.booking_pub_book('les',$1,null,$2,$3,'Test',$4,'A2','Werk','Europe/Amsterdam','en') r`, [H(tok), start, o.first || 'Ana', o.email || tok + '@x.test'])).r;
const manage = async (tok, a, start = null) => (await one(`select public.booking_pub_manage('les',$1,$2,$3) r`, [H(tok), a, start])).r;
const decide = async (tok, a, uid = T) => { const {id} = await row(tok); return q(uid, 'select public.booking_admin_decide($1,$2)', [id, a]); };
const list = async uid => (await q(uid, 'select public.booking_admin_list() r')).rows[0].r;
const row = tok => one(`select b.*, l.status as lesson_status, l.payment_status, l.created_via, s.archived_at from public.website_bookings b join public.lessons l on l.id=b.lesson_id join public.students s on s.id=b.student_id where token_hash=$1`, [H(tok)]);
const kinds = async tok => (await pg.query(`select kind from public.booking_messages m join public.website_bookings b on b.id=m.booking_id where token_hash=$1 order by m.id`, [H(tok)])).rows.map(r => r.kind).join();

console.log('\n=== settings and free times ===');
ok(await fails(() => save({}, S), /Not authorized/), 'only a teacher can save settings');
ok(await fails(() => save({payment_info: ''}), /PAYMENT_INFO/), 'cannot go live without payment instructions');
ok(await fails(() => save({week: [{d: 1, s: '10:00', e: '09:00'}]}), /INVALID/), 'an end before the start is refused');
const [d3, d4, d5, d6] = [await dayOf(3), await dayOf(4), await dayOf(5), await dayOf(6)];
await save({exceptions: [{from: d4, to: d4, blocks: []}, {from: d5, to: d5, blocks: [{s: '14:00', e: '15:00'}]}]});
let s = await slots();
ok(s.filter(x => x.startsWith(d3)).join() === ['08:30', '09:00', '10:00', '10:30', '11:00'].map(h => at(d3, h)).join(), '08:30–09:30 and 10:00–11:30 give 5 starts, the buffer fits inside the block');
ok(!s.some(x => x.startsWith(d4)), 'a closed day has no times');
ok(s.filter(x => x.startsWith(d5)).join() === [at(d5, '14:00'), at(d5, '14:30')].join(), 'a different day replaces the normal week');
ok(s.length > 50 && s.every(x => Date.parse(x) >= Date.now() + 12 * 3600e3 - 60e3 && Date.parse(x) <= Date.now() + 30 * 86400e3), '12 hours notice, at most 30 days ahead');
await save({timezone: 'Europe/Amsterdam', max_days: 120});
const local = (await slots()).map(x => new Date(x).toLocaleTimeString('nl-NL', {timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit'}));
ok(new Set(local).size === 5 && local.includes('08:30'), 'summer time: the local clock times stay the same all the way');
await save({exceptions: [{from: d4, to: d4, blocks: []}]});

console.log('\n=== booking and payment ===');
const b = await book('ana', at(d3, '08:30'));
ok(b.status === 'pending' && b.payment_info === 'IBAN test' && iso(b.starts_at) === at(d3, '08:30'), 'a booking starts as "waiting for payment" with instructions');
let r = await row('ana');
ok(r.created_via === 'website' && r.payment_status === 'open' && r.lesson_status === 'scheduled' && r.price_cents === 1000, 'it is a normal lesson in the agenda, payment open');
ok(Math.abs(Date.parse(r.payment_due) - Date.now() - 24 * 3600e3) < 60e3, '24 hours to pay');
s = await slots();
ok(!s.includes(at(d3, '08:30')) && s.includes(at(d3, '09:00')), 'the time is gone, the next one stays');
ok((await book('ana', at(d3, '08:30'))).repeated && (await one('select count(*)::int n from public.lessons')).n === 1, 'clicking twice = one booking');
ok(await fails(() => book('bob', at(d3, '08:30')), /TAKEN/), 'someone else cannot take the same time');
ok(await fails(() => book('ana2', at(d3, '10:00'), {email: 'ANA@x.test'}), /LIMIT/), 'one open trial lesson per e-mail address');
ok(await fails(() => book('bob', at(d3, '09:30')), /TAKEN/) && await fails(() => book('bob', at(d3, '08:45')), /TAKEN/) && await fails(() => book('bob', at(d4, '08:30')), /TAKEN/), 'times outside the rules are refused by the server');
ok(await fails(() => book('bob', at(d3, '09:00'), {email: 'geen-mail'}), /INVALID/), 'input is validated');
ok((await one('select count(*)::int n from public.students')).n === 1, 'refused bookings leave no student behind');
await decide('ana', 'paid');
r = await row('ana');
ok(r.status === 'confirmed' && r.payment_status === 'paid' && (await kinds('ana')) === 'request,owner_new,confirmed', 'one click "Betaald" makes it final and queues one confirmation');
await q(T, `select public.set_payment($1,'paid')`, [r.lesson_id]);
ok((await kinds('ana')) === 'request,owner_new,confirmed', 'clicking again sends nothing twice');

console.log('\n=== not paid ===');
await book('bob', at(d3, '09:00'));
await pg.query(`update public.website_bookings set payment_due=now()-interval '1 minute' where token_hash=$1`, [H('bob')]);
ok((await slots()).includes(at(d3, '09:00')), 'not paid in time → the time is free again');
r = await row('bob');
ok(r.status === 'expired' && r.lesson_status === 'cancelled' && r.archived_at && (await kinds('bob')).endsWith('expired'), 'reservation lapsed, lesson cancelled, unused student archived');
ok(await fails(() => manage('bob', 'paid'), /GONE/), 'a lapsed reservation cannot be paid any more');
await book('bob2', at(d3, '09:00'), {email: 'bob@x.test'});
ok((await one(`select count(*)::int n from public.students where email='bob@x.test'`)).n === 1 && !(await row('bob2')).archived_at, 'booking again reuses the same student');
ok((await manage('bob2', 'paid')).status === 'reported', '"Ik heb betaald" is only a report');
await pg.query(`update public.website_bookings set payment_due=now()-interval '1 hour' where token_hash=$1`, [H('bob2')]); await slots();
ok((await row('bob2')).status === 'reported' && (await kinds('bob2')).includes('owner_reported'), 'reported as paid → never lapses by itself, the teacher is told');
await decide('bob2', 'decline');
ok((await row('bob2')).status === 'declined' && (await slots()).includes(at(d3, '09:00')), 'declined → free again');

console.log('\n=== other lessons, Preply, agenda ===');
await pg.query(`insert into public.personal_events(owner_id,kind,external_id,title,starts_at,ends_at) values ($1,'preply','p1','Geheim',$2,$3)`, [T, at(d3, '10:00'), at(d3, '10:50')]);
s = await slots();
ok(!s.includes(at(d3, '10:00')) && !s.includes(at(d3, '10:30')) && s.includes(at(d3, '11:00')), 'a Preply lesson of 50 minutes blocks both starts');
ok(await fails(() => book('eva', at(d3, '10:30')), /TAKEN/), 'and the server refuses it too');
await pg.query(`delete from public.personal_events where external_id='p1'`);
ok((await slots()).includes(at(d3, '10:00')), 'Preply lesson cancelled → free again');
const sid = (await one(`select id from public.students where email='ana@x.test'`)).id;
await q(T, `select public.schedule_lessons($1,$2::timestamp,'${TZ}',60,1)`, [sid, d6 + ' 10:00']);
s = await slots();
ok(!s.includes(at(d6, '10:00')) && !s.includes(at(d6, '10:30')) && s.includes(at(d6, '11:00')), 'a lesson planned in Lingavio blocks the website');
await book('eva', at(d6, '08:30'));
ok(await fails(() => q(T, `select public.schedule_lessons($1,$2::timestamp,'${TZ}',60,1)`, [sid, d6 + ' 08:30']), /DOUBLE_BOOKING/), 'and a website reservation blocks planning in Lingavio');
await q(T, `update public.lessons set status='cancelled' where id=$1`, [(await row('eva')).lesson_id]);
ok((await row('eva')).status === 'cancelled' && (await slots()).includes(at(d6, '08:30')), 'cancelled in the agenda → the booking follows');

console.log('\n=== the visitor moves and cancels ===');
ok((await slots('ana')).includes(at(d3, '08:30')), 'when moving, the own time counts as free');
const m = await manage('ana', 'move', at(d6, '09:00'));
ok(iso(m.starts_at) === at(d6, '09:00') && m.status === 'confirmed' && (await slots()).includes(at(d3, '08:30')), 'moved: still paid, the old time is free');
ok(await fails(() => manage('ana', 'move', at(d6, '10:00')), /TAKEN/), 'not onto another lesson');
const j = await manage('ana', 'join');
ok(/^[0-9a-f]{64}$/.test(j.invitation), 'a paid trial student gets a link to their own Lingavio account');
ok(await fails(() => q(S, 'select public.claim_student_invitation($1)', [j.invitation]), /email address/), 'only usable with the booked e-mail address');
await manage('ana', 'cancel');
ok((await row('ana')).status === 'cancelled' && (await kinds('ana')).includes('owner_cancelled') && (await slots()).includes(at(d6, '09:00')), 'cancelled: time free, teacher told');
ok(await fails(() => manage('ana', 'join'), /GONE/) && await fails(() => manage('niet', 'view'), /NOT_FOUND/), 'no access after cancelling or with a wrong link');
await save({min_notice_hours: 0, week: all('00:00', '23:30')});
await book('tom', (await slots())[0]); await decide('tom', 'paid');
ok(await fails(() => manage('tom', 'cancel'), /TOO_LATE/), 'within 24 hours a paid lesson cannot be cancelled online');
const known = (await one(`insert into public.students(teacher_id,email,name,curriculum_subject) values ($1,'oud@x.test','Oude Leerling','nl') returning id`, [T])).id;
await book('oud', (await slots()).at(-1)); await decide('oud', 'paid');
ok((await row('oud')).student_id === known && (await manage('oud', 'join')).invitation === null, 'an existing student is recognised, and their record is never handed to whoever typed the address');
await pg.query(`update public.students set archived_at=now() where id=$1`, [known]); await manage('oud', 'cancel'); await book('oud2', (await slots()).at(-1), {email: 'oud@x.test'}); await decide('oud2', 'paid');
ok((await manage('oud2', 'join')).invitation === null, 'also not for a former (archived) student');

console.log('\n=== access ===');
for (const [n, t] of [['slots', `select public.booking_pub_slots('les')`], ['manage', `select public.booking_pub_manage('les','x','view')`], ['calendar', `select public.booking_srv_gcal('${T}','gcal_context','{}')`],
  ['messages', 'select public.booking_srv_messages()'], ['bookings', 'select * from public.website_bookings'], ['release', `select public.booking_release('${T}','expired')`]])
  ok(await fails(() => q(S, t), /permission denied/) && await fails(() => q(T, t), /permission denied/), 'no signed-in user can call or read directly: ' + n);
ok((await list(T2)).length === 0 && await fails(() => decide('tom', 'paid', T2), /Not authorized/), 'another teacher sees and changes nothing');
ok(await fails(() => save({}, T2), /unique|duplicate/), 'the public address belongs to one teacher');
ok((await list(T)).length >= 6, 'the teacher sees all bookings');
ok(await fails(() => one(`select public.booking_srv_gcal('${T}','delete_account','{}')`), /Not allowed/) && (await one(`select public.booking_srv_gcal('${T}','gcal_context','{}') r`)).r === null, 'calendar sync for the server: only the listed functions');
const ids = []; for (let i = 0; i < 4; i++) ids.push(...(await one('select public.booking_srv_messages() r')).r.map(x => x.id));
ok(ids.length > 10 && new Set(ids).size === ids.length, 'every message is handed out once');
const lim = async () => (await one(`select public.booking_pub_limit('x',2) a`)).a;
ok(await lim() && await lim() && !(await lim()), 'rate limit');
await save({enabled: false}); ok(await fails(() => slots(), /NOT_FOUND/), 'switched off = nothing public');
console.log(`\nv130: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
