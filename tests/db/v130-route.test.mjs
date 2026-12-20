// v130: the REAL public booking route and server code on the real SQL, against a fake Google Calendar and a fake mail
// service. Nothing leaves this process: every fetch is answered here.
import {registerHooks} from 'node:module';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

const stub = s => ({url: 'data:text/javascript,' + encodeURIComponent(s), shortCircuit: true});
registerHooks({resolve(s, c, next) {
  if (s === '@supabase/supabase-js') return stub('export const createClient=()=>globalThis.__db;');
  if (s === 'server-only') return stub('');
  if (s === 'next/server') return stub('export const after=f=>{globalThis.__after.push(f)};');
  if (/(^|\/)(server\/)?ai$/.test(s) && s.startsWith('.')) return stub('export class HttpError extends Error{constructor(s,m){super(m);this.status=s}}');
  if (s.startsWith('.') && !/node_modules/.test(c.parentURL || '') && !/\.(ts|mjs|js|json)$/.test(s)) return next(s + '.ts', c);
  return next(s, c);
}});
Object.assign(process.env, {SUPABASE_SECRET_KEY: 'test', NEXT_PUBLIC_SUPABASE_URL: 'http://db.test', GOOGLE_CLIENT_ID: 'test', GOOGLE_CLIENT_SECRET: 'test', GCAL_TOKEN_KEY: 'test-key', GCAL_WEBHOOK_URL: 'https://localhost/api/calendar/webhook', CRON_SECRET: 'cron'});
globalThis.__after = [];
const flush = async () => { while (globalThis.__after.length) await globalThis.__after.shift()(); };

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => new Date(v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')).toISOString(), 1114: v => v}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
for (const f of [...MIGRATIONS, 'v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql',
  'v52.sql', 'v56.sql', 'v57.sql', 'v58.sql', 'v59.sql', 'v60.sql', 'v61.sql', 'v119.sql', 'v120.sql', 'v124.sql', 'v126.sql', 'v130.sql']) await pg.exec(sql(f));
const T = '00000000-0000-0000-0000-0000000131a1';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','docent@x.test',now()); insert into public.profiles(id,email,role,full_name) values ('${T}','docent@x.test','teacher','Docent Test') on conflict (id) do update set role=excluded.role, full_name=excluded.full_name;`);
const q = (t, p = []) => as(pg, T, () => pg.query(t, p));

// as Supabase with the secret key: role service_role, no user
let turn = Promise.resolve();
const rpc = (n, p = {}) => { const run = async () => { const k = Object.keys(p); await pg.exec('begin'); try { await pg.exec('set local role service_role');
    const r = (await pg.query(`select to_jsonb(public.${n}(${k.map((x, i) => `${x} => $${i + 1}`).join(',')})) r`, k.map(x => p[x] !== null && typeof p[x] === 'object' ? JSON.stringify(p[x]) : p[x]))).rows[0].r; await pg.exec('commit'); return {data: r, error: null}; }
  catch (e) { await pg.exec('rollback'); return {data: null, error: {message: e.message}}; } }; const r = turn.then(run); turn = r.catch(() => {}); return r; };
await pg.exec('grant usage on schema public to service_role');
globalThis.__db = {rpc};

// fake Google (two calendars of one account) and fake mail service
const G = {preply: [], busy: new Map(), down: false, reads: 0}, mails = [];
const J = (x, s = 200) => s === 204 ? new Response(null, {status: 204}) : Response.json(x, {status: s});
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url)), m = init.method || 'GET', p = u.pathname.replace('/calendar/v3', '').split('/').map(decodeURIComponent);
  if (u.hostname === 'api.resend.com') { if (globalThis.mailDown) return J({}, 500); mails.push(JSON.parse(init.body)); return J({id: 'm'}); }
  if (G.down) return J({error: {message: 'Backend Error'}}, 500);
  if (u.hostname === 'oauth2.googleapis.com') return J({access_token: 'a'});
  if (p[1] === 'channels') return J(null, 204);
  if (p[4] === 'watch') return J({resourceId: 'r', expiration: String(Date.now() + 7 * 86400e3)});
  if (p[2] === 'preply@g') { if (m !== 'GET') throw new Error('never write to the Preply calendar'); G.reads++; return J({items: G.preply}); }
  if (!p[4] && m === 'GET') return J({items: [], nextSyncToken: 's'});
  if (!p[4]) { const e = JSON.parse(init.body); G.busy.set(e.id, e); return J({...e, updated: new Date().toISOString()}); }
  if (!G.busy.has(p[4])) return J({error: {message: 'nf'}}, 404);
  if (m === 'DELETE') { G.busy.delete(p[4]); return J(null, 204); }
  if (m !== 'GET') G.busy.set(p[4], {id: p[4], ...JSON.parse(init.body)});
  return J({...G.busy.get(p[4]), updated: new Date().toISOString()});
};
const route = await import('../../app/api/booking/[slug]/route.ts'), cron = await import('../../app/api/cron/booking/route.ts'), {encrypt} = await import('../../lib/server/gcal.ts');
const ctx = {params: Promise.resolve({slug: 'proef'})}, U = 'https://lingavio.test/api/booking/proef';
const get = async () => { const r = await route.GET(new Request(U, {headers: {'x-real-ip': '1.1.1.1'}}), ctx); return {s: r.status, cors: r.headers.get('access-control-allow-origin'), ...(await r.json())}; };
const post = async (b, ip = '2.2.2.2') => { const r = await route.POST(new Request(U, {method: 'POST', headers: {'x-real-ip': ip}, body: typeof b === 'string' ? b : JSON.stringify(b)}), ctx); return {s: r.status, ...(await r.json())}; };
const tok = n => n.padEnd(43, 'x');
const person = (n, start, o = {}) => ({action: 'book', token: tok(n), start, first_name: n, last_name: 'Test', email: n + '@x.test', level: 'A2', goal: 'Werk', timezone: 'Europe/Amsterdam', language: 'en', ...o});
const same = (a, b) => Date.parse(a) === Date.parse(b);

ok((await get()).s === 404, 'unknown address → 404');
const week = [1, 2, 3, 4, 5, 6, 7].map(d => ({d, s: '08:00', e: '20:00'}));
const save = o => q('select public.booking_admin_save($1)', [JSON.stringify({slug: 'proef', enabled: true, require_calendar: true, timezone: 'America/Sao_Paulo', minutes: 25, buffer_minutes: 5, step_minutes: 30, min_notice_hours: 12, max_days: 30, pay_hours: 24, pay_before_hours: 3, change_hours: 24, price_cents: 1000, currency: 'EUR', payment_info: 'Betaal op TESTREKENING', notify_email: '', week, exceptions: [], ...o})]);
await save({});
let r = await get();
ok(r.s === 200 && r.unavailable && !r.slots.length && r.cors === '*', 'no Preply calendar linked → no times are offered (not "free")');
await q('select public.gcal_connect($1,$2)', ['a@g', encrypt('refresh')]);
await q(`select public.gcal_choose_calendar('busy@g','Lingavio Busy')`); await q('select public.gcal_set_busy_only(true)'); await q('select public.gcal_set_types(true,false,false)');
await q(`select public.gcal_set_import('preply@g','Preply Schedule')`);
r = await get();
ok(!r.unavailable && r.slots.length > 200 && r.price_cents === 1000 && r.minutes === 25 && !JSON.stringify(r).includes('TESTREKENING'), 'calendar read → price, duration and times');
const [a, b, c] = [r.slots[40], r.slots[42], r.slots[44]];
G.preply.push({id: 'p1', status: 'confirmed', summary: 'Geheime Naam - Preply lesson', start: {dateTime: a}, end: {dateTime: new Date(Date.parse(a) + 50 * 60e3).toISOString()}});
r = await post(person('laat', a));
ok(r.s === 409 && r.code === 'TAKEN', 'a Preply lesson booked seconds ago blocks the time: read live right before booking');
ok(!JSON.stringify(await get()).includes('Geheime') && !(await get()).slots.some(x => same(x, a)), 'the visitor sees only that the time is gone, never why');

r = await post(person('ana', b)); await flush();
ok(r.s === 200 && r.status === 'pending' && r.payment_info.includes('TESTREKENING'), 'booked: waiting for payment, instructions shown');
const ev = [...G.busy.values()];
ok(ev.length === 1 && same(ev[0].start.dateTime, b), 'the time is blocked in Google right away, without the teacher being online');
// random ids are left out (only when they look like one): "a2" in an id is not the level A2
ok(!/ana|x\.test|lingavio\.test|EUR|1000|A2|Werk/i.test(JSON.stringify(ev[0]).replace(/"bron":"lingavio"/, '').replace(/"(id|booking_id)":"[0-9a-v-]{20,64}"/g, '')) && !ev[0].description && !(ev[0].attendees || []).length, 'the block has no name, address, price, goal or link');
ok(mails.length === 0, 'no mail service set up → nothing sent, booking still works');
Object.assign(process.env, {MAIL_API_KEY: 'k', MAIL_FROM: 'Test <a@b.test>'});
ok((await cron.GET(new Request('http://x/', {headers: {authorization: 'Bearer fout'}}))).status === 401, 'cron needs its secret');
const tick = async () => (await cron.GET(new Request('http://x/', {headers: {authorization: 'Bearer cron'}}))).json();
{ // v134: Resend's shared test address reaches only the teacher → nothing to students, and that is no error
  const from = process.env.MAIL_FROM; process.env.MAIL_FROM = 'Lingavio <onboarding@resend.dev>'; r = await tick();
  ok(r.sent === 1 && r.failed === 0 && mails.length === 1 && mails[0].to[0] === 'docent@x.test' && /Nieuwe proefles.*\(A2\)/.test(mails[0].subject) && /Niveau: A2/.test(mails[0].text), 'shared test address → only the teacher gets the notice, with the level');
  process.env.MAIL_FROM = from; mails.length = 0; await pg.exec("update public.booking_messages set sent_at=null, attempts=0, taken_at=null"); }
globalThis.mailDown = true; r = await tick(); ok(r.failed === 2, 'mail service down → kept for later'); globalThis.mailDown = false;
await pg.exec(`update public.booking_messages set taken_at=now()-interval '1 hour'`); r = await tick();
ok(r.sent === 2 && mails.some(m => m.to[0] === 'ana@x.test' && m.text.includes('TESTREKENING') && m.text.includes('#b=' + tok('ana'))) && mails.some(m => m.to[0] === 'docent@x.test'), 'sent later: student gets payment details and the personal link, teacher gets a notice');
ok((await tick()).sent === 0, 'never twice');
ok((await post({action: 'paid', token: tok('ana')})).status === 'reported', 'visitor reports the payment'); await flush();
const id = (await pg.query('select id from public.website_bookings')).rows[0].id; await q('select public.booking_admin_decide($1,$2)', [id, 'paid']); await tick();
ok(mails.filter(m => m.to[0] === 'ana@x.test').length === 2 && /confirmed/.test(mails.at(-1).subject), 'after "Betaald" one confirmation');
r = await post({action: 'join', token: tok('ana')}); ok(/^https:\/\/lingavio\.test\/uitnodiging\?token=[0-9a-f]{64}$/.test(r.url), 'the lesson link opens Lingavio');
r = await post({action: 'move', token: tok('ana'), start: c}); await flush();
ok(r.status === 'confirmed' && G.busy.size === 1 && same([...G.busy.values()][0].start.dateTime, c), 'moved → the block moves, no second one');
await post({action: 'cancel', token: tok('ana')}); await flush(); ok(G.busy.size === 0, 'cancelled → the block is gone');

const [x, y] = await Promise.all([post(person('een', b), '3.3.3.3'), post(person('twee', b), '4.4.4.4')]);
ok([x.s, y.s].sort().join() === '200,409', 'two people at the same moment: one gets it, one is told it is taken'); await flush();
ok((await post(person('bot', c, {website: 'http://spam'}))).s === 400 && (await post('{')).s === 400 && (await post(person('x', c, {email: 'nee'}))).s === 400 && (await post({action: 'view', token: 'kort'})).s === 400, 'bots and invalid input are refused');
ok((await post({action: 'view', token: tok('onbekend')})).s === 404, 'a guessed link shows nothing');
let last; for (let i = 0; i < 11; i++) last = await post(person('spam' + i, b), '9.9.9.9'); ok(last.s === 429, 'too many attempts from one visitor are stopped');
G.down = true; await pg.exec(`update public.calendar_connections set import_at=now()-interval '10 minutes'`);
r = await get(); ok(r.unavailable && !r.slots.length, 'Google unreachable → no times shown, nothing assumed free');
ok((await post(person('gd', c), '5.5.5.5')).code === 'UNAVAILABLE', 'and nothing can be booked'); G.down = false;
r = await get(); ok(!r.unavailable && r.slots.length > 200, 'recovers by itself');
await save({enabled: false}); ok((await get()).code === 'OFF' && (await post({action: 'view', token: tok('een')})).s === 200 | (await post({action: 'view', token: tok('twee')})).s === 200, 'switched off: page closed, existing bookings can still be viewed');
console.log(`\nv130 route: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
