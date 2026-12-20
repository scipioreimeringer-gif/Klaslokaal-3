// v123: connect, clean up, cancel and disconnect — the REAL route and server code against a fake Google Calendar and the
// real SQL (PGlite). Nothing leaves this process: every fetch is answered here.
import {registerHooks} from 'node:module';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

const AI = `export class HttpError extends Error{constructor(s,m){super(m);this.status=s}}
export const authUser=async()=>globalThis.__auth();
export const jsonError=e=>Response.json({error:e.message},{status:e.status||500});`;
registerHooks({resolve(s, c, next) {
  if (s === 'server-only') return {url: 'data:text/javascript,', shortCircuit: true};
  if (s === 'next/server') return {url: 'data:text/javascript,export const after=()=>{}', shortCircuit: true};
  if (/(^|\/)(server\/)?ai$/.test(s) && s.startsWith('.')) return {url: 'data:text/javascript,' + encodeURIComponent(AI), shortCircuit: true};
  if (s.startsWith('.') && !/node_modules/.test(c.parentURL || '') && !/\.(ts|mjs|js|json)$/.test(s)) return next(s + '.ts', c);
  return next(s, c);
}});
process.env.GOOGLE_CLIENT_ID = 'test'; process.env.GOOGLE_CLIENT_SECRET = 'test'; process.env.GCAL_TOKEN_KEY = 'test-key';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION);
for (const f of MIGRATIONS) await pg.exec(sql(f));
for (const f of ['v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql', 'v52.sql', 'v56.sql', 'v57.sql', 'v119.sql', 'v120.sql']) await pg.exec(sql(f));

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
globalThis.__auth = async () => ({db, user: {id: T}});

// fake Google: calendars with events, sync tokens = a log position; scopes as Google enforces them
const G = {account: 'a@gmail.com', cals: {}, log: [], revoked: 0, clock: Date.now()};
const reset = () => { G.cals = {'main@g': new Map(), 'busy@g': new Map()}; };
reset();
const live = c => [...G.cals[c].values()].filter(e => e.status !== 'cancelled');
const put = (c, e) => { G.clock += 1000; const x = {...e, status: e.status || 'confirmed', updated: new Date(G.clock).toISOString()}; G.cals[c].set(e.id, x); G.log.push([c, e.id]); return x; };
const J = (x, s = 200) => s === 204 ? new Response(null, {status: 204}) : Response.json(x, {status: s});
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url)), m = init.method || 'GET', body = init.body && u.hostname === 'www.googleapis.com' ? JSON.parse(init.body) : null;
  if (u.hostname === 'oauth2.googleapis.com') { if (u.pathname === '/revoke') { G.revoked++; return J({}); } return J({access_token: 'a', refresh_token: 'r', scope: 'https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events'}); }
  const p = u.pathname.replace('/calendar/v3', '').split('/').map(decodeURIComponent);
  if (p[1] === 'channels') return J(null, 204);
  if (p[1] === 'calendars' && p.length === 3) return J({error: {message: 'insufficient scopes'}}, 403);
  if (p[1] === 'users') return p[4] === 'primary' ? J({id: G.account}) : J({items: Object.keys(G.cals).map(id => ({id, summary: id, primary: id === 'main@g', accessRole: 'owner'}))});
  const cal = p[2], id = p[4]; if (!G.cals[cal]) return J({error: {message: 'no calendar ' + cal}}, 404);
  if (id === 'watch') return J({resourceId: 'res', expiration: String(Date.now() + 7 * 86400e3)});
  if (!id && m === 'GET') {
    const mk = u.searchParams.get('privateExtendedProperty'), tok = u.searchParams.get('syncToken');
    if (mk) { const [k, v] = mk.split('='); return J({items: live(cal).filter(e => e.extendedProperties?.private?.[k] === v)}); }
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
const preply = {id: 'preply1', summary: 'Preply lesson', end: {dateTime: new Date(Date.now() + 86400e3).toISOString()}};

console.log('the situation of the owner: names in Google, disconnected, lesson cancelled, connected again');
const l1 = await plan(3), l2 = await plan(4);
await connect();
ok((await status()).email === 'a@gmail.com', 'the Google account is known after connecting (was always empty)');
await post('calendar', {id: 'main@g'}); await types(false); put('main@g', preply);
ok(live('main@g').length === 3 && live('main@g').some(e => /Ana/.test(e.summary)), 'two lessons with names + one Preply lesson in Google');
await connect(); const again = await status();
ok(again.calendar_id === 'main@g' && again.confirmed, 'connecting the same account again keeps the calendar and the choice');
await post('disconnect', {remove: false});
ok(!(await status()).connected && live('main@g').length === 3, 'disconnect without removing: not connected, events stay');
await cancel(l1);
await connect(); await post('calendar', {id: 'main@g'}); await types(true);
ok(live('main@g').length === 2 && live('main@g').some(e => e.id === 'preply1'), 'connected again: the cancelled lesson and the events with names are gone, Preply stays');
ok(live('main@g').every(e => !/Ana/.test(JSON.stringify(e))) && live('main@g').some(e => e.id === srv.busyId(l2) && e.summary === 'Bezet'), 'only "Bezet" for the remaining lesson');
ok(await scheduled() === 1, 'the other lesson in Lingavio is untouched');

console.log('cancel while connected');
const l3 = await plan(5); await post('sync'); ok(live('main@g').length === 3, 'a new lesson appears');
await cancel(l3); await post('sync'); ok(live('main@g').length === 2, 'a cancelled lesson disappears from Google');

console.log('another calendar, clean-up button');
await post('calendar', {id: 'busy@g'});
ok(live('main@g').length === 1 && live('busy@g').length === 1, 'choosing another calendar moves the events (nothing left behind)');
put('main@g', {id: 'old1', summary: 'Les · Ana', end: preply.end, extendedProperties: {private: {teachy: '1'}}}); put('busy@g', {id: 'old2', summary: 'Les · Ana', end: preply.end, extendedProperties: {private: {teachy: '1'}}});
const c = await post('cleanup');
ok(c.removed === 2 && c.failed === 0 && c.left === 0 && live('main@g').length === 1 && live('busy@g').length === 1, 'clean-up: orphans go from the other AND the chosen calendar; the current block and Preply stay');
ok(!(await status()).last_error && await scheduled() === 1, 'no false warning, no lesson changed');

console.log('two-way mode (with names)');
await types(false);
ok(live('busy@g').length === 1 && live('busy@g')[0].id === map.eventIdFor(l2), 'the block became one normal event, no duplicate');
await post('cleanup'); await post('sync');
ok(live('busy@g').length === 1 && await scheduled() === 1, 'clean-up keeps the event and never cancels a lesson');
lessonsFail = true; let err = ''; try { await post('cleanup'); } catch (e) { err = e.message; } lessonsFail = false;
ok(/lessons unavailable/.test(err) && live('busy@g').length === 1, 'lesson list not readable: nothing is removed');

console.log('disconnect and remove');
const d = await post('disconnect', {remove: true});
ok(d.ok && d.removed === 1 && !d.incomplete && live('busy@g').length === 0 && live('main@g').length === 1, 'all Lingavio events leave Google, Preply stays');
ok(!(await status()).connected && G.revoked >= 2 && await scheduled() === 1, 'not connected, access withdrawn, the lesson still exists');

console.log(`\n${passes} passed, ${failures} failed`);
if (failures) process.exit(1);
