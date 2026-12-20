// v124: Preply lessons from a Google calendar into the agenda — the REAL route, webhook, server code and SQL against a
// fake Google Calendar. Nothing leaves this process: every fetch is answered here.
import {registerHooks} from 'node:module';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

const AI = `export class HttpError extends Error{constructor(s,m){super(m);this.status=s}}
export const authUser=async()=>globalThis.__auth();
export const jsonError=e=>Response.json({error:e.message},{status:e.status||500});`;
registerHooks({resolve(s, c, next) {
  if (s === '@supabase/supabase-js') return {url: 'data:text/javascript,' + encodeURIComponent('export const createClient=()=>globalThis.__anonDb;'), shortCircuit: true};
  if (s === 'server-only') return {url: 'data:text/javascript,', shortCircuit: true};
  if (s === 'next/server') return {url: 'data:text/javascript,export const after=()=>{}', shortCircuit: true};
  if (/(^|\/)(server\/)?ai$/.test(s) && s.startsWith('.')) return {url: 'data:text/javascript,' + encodeURIComponent(AI), shortCircuit: true};
  if (s.startsWith('.') && !/node_modules/.test(c.parentURL || '') && !/\.(ts|mjs|js|json)$/.test(s)) return next(s + '.ts', c);
  return next(s, c);
}});
process.env.GCAL_WEBHOOK_URL = 'https://localhost/api/calendar/webhook'; process.env.GOOGLE_CLIENT_ID = 'test'; process.env.GOOGLE_CLIENT_SECRET = 'test'; process.env.GCAL_TOKEN_KEY = 'test-key';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION);
for (const f of MIGRATIONS) await pg.exec(sql(f));
for (const f of ['v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql', 'v52.sql', 'v56.sql', 'v57.sql', 'v59.sql', 'v119.sql', 'v120.sql', 'v124.sql', 'v124.sql']) await pg.exec(sql(f));

const T = '00000000-0000-0000-0000-000000000d11';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.nl',now()); insert into public.profiles(id,email,role) values ('${T}','t@x.nl','teacher') on conflict (id) do update set role=excluded.role;`);
// one connection here, many in Supabase: one request at a time, so parallel calls never mix up the logged-in user
let turn = Promise.resolve();
const q = (text, params = []) => { const r = turn.then(() => as(pg, T, () => pg.query(text, params))); turn = r.catch(() => {}); return r; };
const sid = (await pg.query(`insert into public.students(teacher_id,email,name,curriculum_subject,level) values ($1,'a@x.nl','Ana','pt','A2') returning id`, [T])).rows[0].id;
const day = n => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);
const plan = async d => (await q(`select id from public.schedule_lessons($1,$2::timestamp,'Europe/Amsterdam',60,1)`, [sid, day(d) + ' 10:00'])).rows[0].id;
const cancel = id => q(`update public.lessons set status='cancelled' where id=$1`, [id]);
const scheduled = async () => (await pg.query(`select id from public.lessons where status<>'cancelled'`)).rows.length;

// Supabase client on top of PGlite, as the logged-in teacher
const wrap = async f => { try { return {data: await f(), error: null}; } catch (e) { return {data: null, error: {message: e.message}}; } };
let lessonsFail = false;
const db = {
  rpc: (n, p = {}) => wrap(async () => { const k = Object.keys(p); return (await q(`select public.${n}(${k.map((x, i) => `${x} => $${i + 1}`).join(',')}) r`, k.map(x => p[x] !== null && typeof p[x] === 'object' ? JSON.stringify(p[x]) : p[x]))).rows[0].r; }),
  from: table => { if (table === 'personal_events') { const d = {delete: () => d, eq: () => d, select: () => wrap(async () => (await q("delete from public.personal_events where owner_id=$1 and kind='preply' returning id", [T])).rows)}; return d; } let a, b; const c = {select: () => c, eq: () => c, order: () => c, range: (x, y) => { a = x; b = y; return wrap(async () => { if (lessonsFail) throw new Error('lessons unavailable'); return (await q(`select id,status from public.lessons where teacher_id=$1 order by id offset $2 limit $3`, [T, a, b - a + 1])).rows; }); }}; return c; },
};
// the webhook has no user session: the same database, without auth.uid()
globalThis.__anonDb = {rpc: (n, p) => wrap(async () => { const k = Object.keys(p); return (await pg.query(`select public.${n}(${k.map((x, i) => `${x} => $${i + 1}`).join(',')}) r`, k.map(x => p[x] !== null && typeof p[x] === 'object' ? JSON.stringify(p[x]) : p[x]))).rows[0].r; })};
globalThis.__auth = async () => ({db, user: {id: T}});

// fake Google: calendars with events, sync tokens = a log position; scopes as Google enforces them
const G = {account: 'a@gmail.com', cals: {}, log: [], revoked: 0, clock: Date.now()};
const reset = () => { G.cals = {'main@g': new Map(), 'busy@g': new Map(), 'preply@g': new Map()}; };
reset();
const live = c => [...G.cals[c].values()].filter(e => e.status !== 'cancelled');
const put = (c, e) => { G.clock += 1000; const x = {...e, status: e.status || 'confirmed', updated: new Date(G.clock).toISOString()}; G.cals[c].set(e.id, x); G.log.push([c, e.id]); return x; };
G.writes = [];
const J = (x, s = 200) => s === 204 ? new Response(null, {status: 204}) : Response.json(x, {status: s});
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url)), m = init.method || 'GET', body = init.body && u.hostname === 'www.googleapis.com' ? JSON.parse(init.body) : null;
  if (u.hostname === 'oauth2.googleapis.com') { if (u.pathname === '/revoke') { G.revoked++; return J({}); } return J({access_token: 'a', refresh_token: 'r', scope: 'https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events'}); }
  const p = u.pathname.replace('/calendar/v3', '').split('/').map(decodeURIComponent);
  if (p[1] === 'channels') return J(null, 204);
  if (p[1] === 'calendars' && p.length === 3) return J({error: {message: 'insufficient scopes'}}, 403);
  if (p[1] === 'users') return p[4] === 'primary' ? J({id: G.account}) : J({items: Object.keys(G.cals).map(id => ({id, summary: id, primary: id === 'main@g', accessRole: 'owner'}))});
  const cal = p[2], id = p[4]; if (m !== 'GET' && id !== 'watch') G.writes.push(cal); if (!G.cals[cal]) return J({error: {message: 'no calendar ' + cal}}, 404);
  if (id === 'watch') (G.watches ||= []).push({cal, ...body});
  if (id === 'watch') return J({resourceId: 'res', expiration: String(Date.now() + 7 * 86400e3)});
  if (!id && m === 'GET') {
    const mk = u.searchParams.get('privateExtendedProperty'), tok = u.searchParams.get('syncToken');
    if (mk) { const [k, v] = mk.split('='); return J({items: live(cal).filter(e => e.extendedProperties?.private?.[k] === v)}); }
    if (u.searchParams.get('singleEvents')) return G.down ? J({error: {message: 'Backend Error'}}, 500) : J({items: live(cal)});
    const ids = tok ? new Set(G.log.slice(+tok).filter(x => x[0] === cal).map(x => x[1])) : new Set(G.cals[cal].keys());
    return J({items: [...ids].map(i => G.cals[cal].get(i)), nextSyncToken: String(G.log.length)});
  }
  if (!id) return G.cals[cal].has(body.id) ? J({error: {message: 'duplicate'}}, 409) : J(put(cal, body));
  const e = G.cals[cal].get(id);
  if (!e) return J({error: {message: 'not found'}}, 404);
  if (m === 'DELETE') { if (e.status === 'cancelled') return J({error: {message: 'gone'}}, 410); put(cal, {...e, status: 'cancelled'}); return J(null, 204); }
  if (m === 'GET') return J(e);
  return J(put(cal, m === 'PUT' ? {id, ...body} : {...e, ...body}));
};

const route = await import('../../app/api/calendar/[action]/route.ts'), srv = await import('../../lib/server/gcal.ts'), map = await import('../../lib/gcal/map.ts');
const post = async (action, body = {}) => { const r = await route.POST(new Request('http://localhost/api/calendar/' + action, {method: 'POST', body: JSON.stringify(body)}), {params: Promise.resolve({action})}); const j = await r.json(); if (!r.ok) throw new Error(action + ': ' + j.error); return j; };
const status = async () => (await route.GET(new Request('http://localhost/api/calendar/status'), {params: Promise.resolve({action: 'status'})})).json();
const connect = () => post('callback', {code: 'c', state: srv.signState(T)});
const types = busy => post('types', {teaching: true, learning: false, personal: false, busy});
const at = (d, h) => new Date(Date.parse(day(d) + 'T00:00:00Z') + h * 3600e3).toISOString();
const ev = (id, d, h, summary) => ({id, summary, description: 'geheim', start: {dateTime: at(d, h), timeZone: 'Europe/Amsterdam'}, end: {dateTime: at(d, h + 1)}});
const rows = async () => (await q("select * from public.personal_events where kind='preply' order by starts_at")).rows;
const fails = async (f, re) => { try { await f(); return false; } catch (e) { return re.test(e.message); } };
const planAt = async (d, h) => (await q("select id from public.schedule_lessons($1,$2::timestamp,'UTC',60,1)", [sid, day(d) + ' ' + String(h).padStart(2, '0') + ':00'])).rows[0].id;

put('preply@g', ev('pa', 3, 14, 'Maria')); put('preply@g', ev('pb', 4, 14, 'John'));
const clash = await planAt(4, 14);                                                          // planned before Lingavio knew about John
await connect(); await post('calendar', {id: 'busy@g'}); await types(true);
ok((await status()).import.calendar_id === null && (await rows()).length === 0, 'connected: nothing is read before the owner chooses a calendar');
ok(await fails(() => post('import', {id: 'busy@g'}), /zet Lingavio zelf/), 'the calendar Lingavio writes to is refused');
const r1 = await post('import', {id: 'preply@g'});
let a = await rows();
ok(r1.imported === 2 && a.map(x => x.title).join() === 'Maria,John' && !JSON.stringify(a).includes('geheim'), 'both Preply lessons are in Lingavio, title and time only');
ok(await fails(() => planAt(3, 14), /DOUBLE_BOOKING_PERSONAL/), 'a Preply lesson blocks planning a lesson');
ok((await pg.query('select public.slot_free($1,$1,$2,$3) f', [T, a[0].starts_at, a[0].ends_at])).rows[0].f === false, 'and that time is not offered to learners');
await q("update public.lessons set status='completed' where id=$1", [clash]);
ok((await pg.query('select status from public.lessons where id=$1', [clash])).rows[0].status === 'completed', 'a lesson that already overlaps can still be changed (e.g. completed)');
await q("update public.lessons set status='scheduled' where id=$1", [clash]);
ok(await fails(() => q('update public.lessons set starts_at=$2, ends_at=$3 where id=$1', [clash, a[0].starts_at, a[0].ends_at]), /DOUBLE_BOOKING_PERSONAL/), 'but not be moved onto another Preply lesson');
await cancel(clash);
ok(await fails(() => q("update public.lessons set status='scheduled' where id=$1", [clash]), /DOUBLE_BOOKING_PERSONAL/), 'and not be restored on top of one');

console.log('privacy');
await post('types', {teaching: true, learning: true, personal: true, busy: true});
ok(live('busy@g').length === 0, 'Preply lessons never go to the Lingavio calendar, also with personal appointments on');
await q("insert into public.personal_events(title,starts_at,ends_at) values ('Tandarts',$1,$2)", [at(9, 10), at(9, 11)]); await post('sync');
ok(live('busy@g').length === 1 && live('busy@g')[0].summary === 'Bezet' && !/Tandarts/.test(JSON.stringify(live('busy@g'))), 'an own appointment is only "Bezet" for Preply');
const O = '00000000-0000-0000-0000-000000000d12'; await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${O}','o@x.nl',now())`);
ok((await as(pg, O, () => pg.query('select count(*)::int n from public.personal_events'))).rows[0].n === 0, 'nobody else can see them');

console.log('changes in Preply arrive through the Google notification');
const hook = await import('../../app/api/calendar/webhook/route.ts');
const watched = G.watches?.find(x => x.cal === 'preply@g');
const push = token => hook.POST(new Request('http://localhost/api/calendar/webhook', {method: 'POST', headers: {'x-goog-channel-id': watched.id, 'x-goog-channel-token': token, 'x-goog-resource-state': 'exists'}}));
ok(watched?.cal === 'preply@g', 'Google is asked to report changes in the Preply calendar');
put('preply@g', ev('pa', 3, 16, 'Maria')); put('preply@g', {...ev('pb', 4, 14), status: 'cancelled'}); put('preply@g', ev('pc', 5, 9, 'Li'));
await push('wrong');
ok((await rows()).map(x => x.title).join() === 'Maria,John', 'a message with a wrong secret is ignored');
await push(watched.token); a = await rows();
ok(a.map(x => x.title).join() === 'Maria,Li' && new Date(a[0].starts_at).toISOString() === at(3, 16), 'moved, cancelled and new lessons arrive by themselves');
G.down = true; const bad = await post('sync'); const badStatus = await status(); G.down = false;
ok(/Backend/.test(bad.importError) && (await rows()).length === 2 && /Backend/.test(badStatus.import.error), 'Google unreachable: the lessons stay and the error is shown');
await post('sync'); ok(!(await status()).import.error, 'and it recovers by itself');

console.log('stopping');
put('preply@g', ev('old', -5, 9, 'Vroeger')); await post('sync'); ok((await rows()).length === 3, 'a past lesson is shown too');
await post('import', {id: ''}); ok((await rows()).length === 0, 'switched off: all copies are gone, past ones too');
await post('import', {id: 'preply@g'}); ok((await rows()).length === 3, 'on again');
await post('disconnect', {remove: true});
ok((await rows()).length === 0 && live('preply@g').length === 3 && (await q("select count(*)::int n from public.personal_events where title='Tandarts'")).rows[0].n === 1, 'disconnected: copies gone, Preply calendar and own appointment untouched');
await pg.exec(`insert into public.personal_events(owner_id,kind,external_id,title,starts_at,ends_at) values ('${T}','preply','left','Rest','${at(-9, 9)}','${at(-9, 10)}')`);
ok((await status()).cleared === 1 && (await rows()).length === 0 && (await status()).cleared === 0, 'what an earlier disconnect left behind is cleared on opening the agenda');
ok(!G.writes.includes('preply@g'), 'nothing was ever written to the Preply calendar');

console.log(`\n${passes} passed, ${failures} failed`);
if (failures) process.exit(1);
