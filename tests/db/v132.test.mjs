// v132: two separated Google accounts. The REAL routes, server code and SQL against a fake Google with two accounts that
// enforces each account's own permissions. Nothing leaves this process. Everything written to the Preply account is kept
// in `toA` and checked: start, end, "Busy" and nothing else.
import {registerHooks} from 'node:module';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

const stub = s => ({url: 'data:text/javascript,' + encodeURIComponent(s), shortCircuit: true});
registerHooks({resolve(s, c, next) {
  if (s === '@supabase/supabase-js') return stub('export const createClient=()=>globalThis.__service;');
  if (s === 'server-only') return stub('');
  if (s === 'next/server') return stub('export const after=f=>{globalThis.__after.push(f)};');
  if (/(^|\/)(server\/)?ai$/.test(s) && s.startsWith('.')) return stub(`export class HttpError extends Error{constructor(s,m){super(m);this.status=s}}
export const authUser=async()=>globalThis.__auth(); export const jsonError=e=>Response.json({error:e.message},{status:e.status||500});`);
  if (s.startsWith('.') && !/node_modules/.test(c.parentURL || '') && !/\.(ts|mjs|js|json)$/.test(s)) return next(s + '.ts', c);
  return next(s, c);
}});
Object.assign(process.env, {SUPABASE_SECRET_KEY: 'test', NEXT_PUBLIC_SUPABASE_URL: 'http://db.test', GOOGLE_CLIENT_ID: 'test', GOOGLE_CLIENT_SECRET: 'test', GCAL_TOKEN_KEY: 'test-key', GCAL_WEBHOOK_URL: 'https://localhost/api/calendar/webhook', CRON_SECRET: 'cron'});
globalThis.__after = [];
const flush = async () => { while (globalThis.__after.length) await globalThis.__after.shift()(); };
let passes = 0, failures = 0;
const ok = (c, m, x) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m, x === undefined ? '' : JSON.stringify(x)); } };

const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => new Date(v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')).toISOString(), 1114: v => v}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
for (const f of [...MIGRATIONS, 'v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v47.sql', 'v48.sql',
  'v52.sql', 'v56.sql', 'v57.sql', 'v58.sql', 'v59.sql', 'v60.sql', 'v61.sql', 'v119.sql', 'v120.sql', 'v124.sql', 'v126.sql', 'v130.sql', 'v131.sql', 'v132.sql', 'v132.sql']) await pg.exec(sql(f));
await pg.exec('grant usage on schema public to service_role');
const T = '00000000-0000-0000-0000-000000131a01', L = '00000000-0000-0000-0000-000000131a02', T2 = '00000000-0000-0000-0000-000000131a03';
for (const [id, mail, role] of [[T, 'docent@x.test', 'teacher'], [L, 'leerling@x.test', 'student'], [T2, 'ander@x.test', 'teacher']])
  await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${id}','${mail}',now()); insert into public.profiles(id,email,role,full_name) values ('${id}','${mail}','${role}','Persoon ${role}') on conflict (id) do update set role=excluded.role;`);
const SID = (await pg.query(`insert into public.students(teacher_id,user_id,email,name,curriculum_subject,level) values ($1,$2,'leerling@x.test','Geheime Leerling','nl','A2') returning id`, [T, L])).rows[0].id;

// Supabase clients on PGlite: a logged-in person, and the server with the secret key
let turn = Promise.resolve();
const queue = f => { const r = turn.then(f); turn = r.catch(() => {}); return r; };
const wrap = async f => { try { return {data: await f(), error: null}; } catch (e) { return {data: null, error: {message: e.message}}; } };
const val = x => x !== null && typeof x === 'object' ? JSON.stringify(x) : x;
const callSql = (n, p) => { const k = Object.keys(p); return [`select to_jsonb(public.${n}(${k.map((x, i) => `${x} => $${i + 1}`).join(',')})) r`, k.map(x => val(p[x]))]; };
const q = (t, p = [], who = T) => queue(() => as(pg, who, () => pg.query(t, p)));
const client = who => ({
  rpc: (n, p = {}) => wrap(async () => { const [t, v] = callSql(n, p); return (await q(t, v, who)).rows[0].r; }),
  from: table => {
    const w = []; let del = false, a = 0, b = 499; const c = {};
    const run = () => wrap(async () => { const cond = w.map(([k], i) => `${k}=$${i + 1}`).join(' and ') || 'true', v = w.map(x => x[1]);
      return (await q(del ? `delete from public.${table} where ${cond} returning *` : `select * from public.${table} where ${cond} order by id offset ${a} limit ${b - a + 1}`, v, who)).rows; });
    return Object.assign(c, {select: () => c, order: () => c, limit: () => c, eq: (k, v) => { w.push([k, v]); return c; }, delete: () => { del = true; return c; }, range: (x, y) => { a = x; b = y; return c; }, then: (f, g) => run().then(f, g)});
  }});
globalThis.__service = {rpc: (n, p = {}) => queue(async () => { await pg.exec('begin'); try { await pg.exec('set local role service_role'); const [t, v] = callSql(n, p); const r = (await pg.query(t, v)).rows[0].r; await pg.exec('commit'); return {data: r, error: null}; }
  catch (e) { await pg.exec('rollback'); return {data: null, error: {message: e.message}}; } })};
let me = T;
globalThis.__auth = async () => ({db: client(me), user: {id: me}});

// fake Google: two accounts, each with its own calendars and exactly the permissions that were granted
const C = 'https://www.googleapis.com/auth/calendar.';
const mk = (summary, o = {}) => ({summary, ev: new Map(), accessRole: 'owner', ...o});
const G = {
  A: {mail: 'preply@g.test', cals: {'preply@g.test': mk('Ik', {primary: true}), sched: mk('Preply Schedule'), oud: mk('Busy')}, down: false, revoked: false, n: 0},
  B: {mail: 'zaak@g.test', cals: {'zaak@g.test': mk('Zaak', {primary: true}), lessen: mk('Lessen')}, down: false, revoked: false, n: 0}};
let grant = {}; const toA = [], bad = [], asked = [];
const J = (x, s = 200) => s === 204 ? new Response(null, {status: 204}) : Response.json(x, {status: s});
const live = c => [...c.ev.values()].filter(e => e.status !== 'cancelled');
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url)), m = init.method || 'GET';
  if (u.hostname === 'oauth2.googleapis.com') {
    if (u.pathname === '/revoke') { G[u.searchParams.get('token').slice(2, 3)].revokedCalls = 1; return J({}); }
    const f = new URLSearchParams(String(init.body)), who = f.get('code') || f.get('refresh_token').slice(2, 3);
    if (f.get('code')) { grant[who] = (grant[who] || 0) + 1; G[who].scopes ||= {}; G[who].scopes[grant[who]] = globalThis.__scopes; return J({access_token: `t-${who}-${grant[who]}`, refresh_token: `r-${who}-${grant[who]}`, scope: globalThis.__scopes}); }
    if (G[who].revoked) return J({error: 'invalid_grant'}, 400);
    return J({access_token: 't-' + f.get('refresh_token').slice(2)});
  }
  const [, who, nr] = String(init.headers.Authorization).replace('Bearer ', '').split('-'), X = G[who], has = s => X.scopes[nr].split(' ').includes(C + s);
  const p = u.pathname.replace('/calendar/v3', '').split('/').map(decodeURIComponent), body = init.body ? JSON.parse(init.body) : null;
  asked.push({who, m, path: p.join('/'), fields: u.searchParams.get('fields') || ''});
  if (X.down) return J({error: {message: 'x', errors: [{reason: 'backend'}]}}, 503);
  const no = () => { bad.push([who, m, p.join('/')]); return J({error: {message: 'insufficient scopes'}}, 403); };
  if (p[1] === 'channels') return J(null, 204);
  if (p[1] === 'users') return !has('calendarlist.readonly') ? no() : p[4] === 'primary' ? J({id: X.mail}) : J({items: Object.entries(X.cals).map(([id, c]) => ({id, summary: c.summary, primary: c.primary, accessRole: c.accessRole, timeZone: 'America/Sao_Paulo'}))});
  if (p[1] === 'freeBusy') { if (!has('freebusy')) return no(); const a = Date.parse(body.timeMin), b = Date.parse(body.timeMax);
    return J({calendars: Object.fromEntries(body.items.map(({id}) => [id, X.cals[id] ? {busy: live(X.cals[id]).filter(e => e.transparency !== 'transparent' && Date.parse(e.end.dateTime) > a && Date.parse(e.start.dateTime) < b).map(e => ({start: e.start.dateTime, end: e.end.dateTime}))} : {errors: [{reason: 'notFound'}]}]))}); }
  if (p[1] === 'calendars' && p.length === 2) { if (!has('app.created')) return no(); const id = 'own' + (++X.n); X.cals[id] = mk(body.summary, {app: true}); if (who === 'A') toA.push({calendar: body}); return J({id}); }
  const cal = X.cals[p[2]], may = w => has('events') || (has('app.created') && cal?.app) || (!w && has('events.readonly'));
  if (cal && !may(m !== 'GET')) return no();
  if (!cal) return J({error: {message: 'nf'}}, 404);
  if (p.length === 3) { if (m !== 'DELETE' || !cal.app) return no(); delete X.cals[p[2]]; return J(null, 204); }
  if (p[4] === 'watch') return J({resourceId: 'r', expiration: String(Date.now() + 7 * 86400e3)});
  if (who === 'A' && body) toA.push(body);
  if (!p[4] && m === 'GET') { const mark = u.searchParams.get('privateExtendedProperty'), from = Date.parse(u.searchParams.get('timeMin') || '2000-01-01');
    return J({timeZone: 'America/Sao_Paulo', nextSyncToken: 's', items: live(cal).filter(e => (!mark || e.extendedProperties?.private?.[mark.split('=')[0]] === mark.split('=')[1]) && !(Date.parse(e.end.dateTime || e.end.date) <= from))}); }
  if (!p[4]) { if (cal.ev.has(body.id)) return J({error: {message: 'dup'}}, 409); cal.ev.set(body.id, body); return J({...body, updated: new Date().toISOString()}); }
  const e = cal.ev.get(p[4]);
  if (!e) return J({error: {message: 'nf'}}, 404);
  if (m === 'DELETE') { if (e.status === 'cancelled') return J({error: {message: 'gone'}}, 410); cal.ev.set(p[4], {...e, status: 'cancelled'}); return J(null, 204); }
  if (m !== 'GET') cal.ev.set(p[4], {id: p[4], ...(m === 'PATCH' ? e : {}), ...body});
  return J({...cal.ev.get(p[4]), updated: new Date().toISOString()});
};

const main = await import('../../app/api/calendar/[action]/route.ts'), prep = await import('../../app/api/calendar/preply/[action]/route.ts'), pub = await import('../../app/api/booking/[slug]/route.ts'),
  cron = await import('../../app/api/cron/booking/route.ts'), srv = await import('../../lib/server/gcal.ts'), shield = await import('../../lib/server/shield.ts');
const run = (r, base) => async (action, body) => { const x = await r[body === undefined ? 'GET' : 'POST'](new Request('https://lingavio.test' + base + action, body === undefined ? {} : {method: 'POST', body: JSON.stringify(body)}), {params: Promise.resolve({action})}); return {s: x.status, ...(await x.json())}; };
const M = run(main, '/api/calendar/'), P = run(prep, '/api/calendar/preply/');
const connect = async (kind, who, names) => {
  const r = kind ? await P('connect', {names: !!names}) : await M('connect', {}), u = new URL(r.url);
  globalThis.__scopes = u.searchParams.get('scope');
  return {url: u, ...(await M('callback', {code: who, state: u.searchParams.get('state')}))};
};
const own = () => Object.values(G.A.cals).find(c => c.app), blocks = () => own() ? live(own()) : [];
const at = (d, h, mi = 0) => { const x = new Date(Date.now() + d * 86400e3); x.setUTCHours(h, mi, 0, 0); return x.toISOString(); };
const plus = (iso, min) => new Date(Date.parse(iso) + min * 60e3).toISOString();
const same = (a, b) => Date.parse(a) === Date.parse(b);
const lesson = async (start, min = 50) => (await q(`insert into public.lessons(student_id,teacher_id,starts_at,ends_at,timezone,language) values ($1,$2,$3,$4,'Europe/Amsterdam','nl') returning id`, [SID, T, start, plus(start, min)])).rows[0].id;
const times = async kind => (await pg.query(`select title,starts_at,ends_at from public.personal_events where owner_id=$1 and kind=$2 order by starts_at`, [T, kind])).rows;
const onlyBusy = () => { const x = toA.find(b => !clean(b)); if (x) console.log('    not clean:', JSON.stringify(x)); return !x; };
const clean = b => (b => b.calendar ? Object.keys(b.calendar).sort().join() === 'summary,timeZone' && b.calendar.summary === 'Busy' : Object.keys(b).filter(k => k !== 'id').sort().join() === 'end,start,status,summary,transparency' && b.summary === 'Busy' && Object.keys(b.start).join() === 'dateTime' && Object.keys(b.end).join() === 'dateTime');
// the ids are random hex (checked below) and are left out here: "a2" in an id is not the level A2
const leaks = () => { const m = JSON.stringify(toA.map(({id, ...b}) => b)).match(/.{0,40}(geheim|leerling|x\.test|docent|persoon|lingavio\.test|klaslokaal|Nederlands|Europe|A2|EUR|1000).{0,40}/i); if (m) console.log('    found:', m[0]); return !!m || toA.some(b => b.id && !/^[0-9a-f]{32}$/.test(b.id)); };

console.log('business account first');
let r = await connect('', 'B'); ok(r.s === 200, 'account B connects as before', r);
await M('calendar', {id: 'lessen', name: 'Lessen'});
G.B.cals['zaak@g.test'].ev.set('tandarts', {id: 'tandarts', status: 'confirmed', summary: 'Geheim: tandarts', start: {dateTime: at(5, 14)}, end: {dateTime: at(5, 15)}});
G.B.cals['zaak@g.test'].ev.set('vrij', {id: 'vrij', status: 'confirmed', transparency: 'transparent', summary: 'Verjaardag', start: {dateTime: at(5, 16)}, end: {dateTime: at(5, 17)}});
G.B.cals['zaak@g.test'].ev.set('vakantie', {id: 'vakantie', status: 'confirmed', summary: 'Geheim: strand', start: {date: at(9, 0).slice(0, 10)}, end: {date: at(11, 0).slice(0, 10)}});
const l1 = await lesson(at(3, 13));
r = await M('types', {teaching: true, learning: false, personal: false, busy: false, block: true});
ok(r.s === 200 && live(G.B.cals.lessen).some(e => /Geheime Leerling/.test(e.summary)), 'the full lesson goes to account B', r);
let t = await times('busy');
ok(t.length === 3 && same(t[0].starts_at, at(5, 14)) && t.every(x => x.title === 'Bezet'), 'other busy appointments in B block lesson time, without their title; "free" ones do not', t);
ok(t[1] && Date.parse(t[2].ends_at) - Date.parse(t[1].starts_at) === 48 * 3600e3 && new Date(t[1].starts_at).getUTCHours() === 3, 'an all-day appointment counts as the whole days in the calendar\'s own time zone', t);
ok(asked.filter(x => x.who === 'B' && x.path.endsWith('/zaak@g.test/events')).every(x => !/summary|description|location/.test(x.fields)), 'the title is not even asked for');
ok(await lesson(at(5, 14, 30)).then(() => false, e => /DOUBLE_BOOKING_PERSONAL/.test(e.message)), 'Lingavio refuses a lesson at such a time');
r = await M('busy-from', {ids: ['zaak@g.test'], titles: true}); t = await times('busy');
ok(r.s === 200 && t.length === 3 && t[0].title === 'Geheim: tandarts' && t[1].title === 'Geheim: strand' && (await M('status')).busy.calendars[0].titles === true, 'v137: after the explicit choice the owner sees the titles', t);
ok(asked.filter(x => x.who === 'B' && x.path.endsWith('/zaak@g.test/events')).every(x => !/description|location|displayName|email/.test(x.fields)), 'v137: only the title is asked for, never a description, place or guest');
await M('busy-from', {ids: ['zaak@g.test', 'lessen']}); ok((await M('status')).busy.calendars.every(c => c.titles) && (await times('busy'))[0].title === 'Geheim: tandarts', 'v137: another calendar added: the choice stays');
await pg.exec(`insert into public.personal_events(owner_id,kind,external_id,title,starts_at,ends_at,timezone,blocks_lessons) values ('${T}','busy','g:oud:0','Geheim: vorige week',now()-interval '7 days',now()-interval '7 days'+interval '1 hour','UTC',true)`);
await M('busy-from', {ids: ['zaak@g.test'], titles: false}); t = await times('busy');
ok(t.length === 3 && t.every(x => x.title === 'Bezet'), 'v137: switched off: every stored title is gone, past ones too; the times still block', t);

console.log('the Preply account');
ok((await P('status')).connected === false && (await P('sync', {})).s === 200, 'not connected: nothing happens');
r = await connect('preply', 'B'); ok(r.s === 409 || r.moved, 'the same account for both is never accepted as two connections', r);
// (that choice moved the business connection out: exactly what the screen asks to confirm) → start again properly
if (r.moved) { ok(!live(G.B.cals.lessen).length && !(await M('status')).connected, 'same account chosen: the old connection and its events with names are gone first'); await P('disconnect', {}); }
for (const c of Object.keys(G.B.cals)) if (G.B.cals[c].app) delete G.B.cals[c];
await connect('', 'B'); await M('calendar', {id: 'lessen', name: 'Lessen'}); await M('types', {teaching: true, learning: false, personal: false, busy: false, block: true});
await M('busy-from', {ids: ['zaak@g.test'], titles: true}); ok((await times('busy'))[0].title === 'Geheim: tandarts', 'v137: from here on with titles: all leak checks below must still hold');
ok((await pg.query('select status from public.lessons where id=$1', [l1])).rows[0].status === 'scheduled' && live(G.B.cals.lessen).length === 1, 'the lesson itself survived; back in B after reconnecting');

G.A.cals.sched.ev.set('p1', {id: 'p1', status: 'confirmed', summary: 'Geheime Preply-naam - Preply lesson', start: {dateTime: at(4, 18)}, end: {dateTime: at(4, 18, 50)}});
G.A.cals.sched.ev.set('p2', {id: 'p2', status: 'confirmed', summary: 'Nog een naam', start: {dateTime: at(4, 18, 50)}, end: {dateTime: at(4, 19, 40)}});
r = await connect('preply', 'A');
ok(r.s === 200 && !r.moved, 'account A connects next to B', r);
ok(r.url.searchParams.get('scope') === ['calendarlist.readonly', 'freebusy', 'app.created'].map(s => C + s).join(' '), 'Google is asked for three small permissions only: no event can be read');
ok((await P('status')).calendars.map(c => c.id).sort().join() === 'preply@g.test,sched', 'a left-over calendar "Busy" is not read as Preply lessons: no loop');
ok((await P('sync', {})).s === 200 && !bad.length, 'the sync works with exactly these permissions', bad);
t = await times('preply'); ok(t.length === 2 && t.every(x => x.title === 'Preply') && same(t[0].starts_at, at(4, 18)), 'Preply lessons block the time in Lingavio, without a name', t);
ok(blocks().length === 4 && blocks().some(e => same(e.start.dateTime, at(3, 13)) && same(e.end.dateTime, at(3, 13, 50))) && blocks().some(e => same(e.start.dateTime, at(5, 14))), 'lesson and other B appointments stand in A as blocks', blocks());
ok(!blocks().some(e => same(e.start.dateTime, at(4, 18))), 'Preply lessons are not sent back: no loop');
ok(onlyBusy() && !leaks() && toA.length > 4, 'everything sent to A is: "Busy", start, end, busy. No name, link, marker or time zone', toA.find(b => b.summary && b.summary !== 'Busy'));
ok(blocks().every(e => /^[0-9a-f]{32}$/.test(e.id) && !e.id.includes(l1.replace(/-/g, '').slice(0, 10))), 'the event id is random');
const n = toA.length; await P('sync', {}); await P('sync', {}); ok(toA.length === n && (await times('preply')).length === 2, 'syncing again writes nothing: no duplicates');
ok(!asked.some(x => x.who === 'A' && x.path.includes('/sched/')), 'the calendar with Preply lessons itself was never opened');
r = await connect('', 'A'); ok(r.s === 409 && /Preply-account/.test(r.error), 'account A can never become the business account (names would go there)', r);
ok(await q(`select public.gcal_connect('PREPLY@g.test','v1:x')`).then(() => false, e => /SAME_ACCOUNT/.test(e.message)), 'the database refuses it too');
ok((await M('import', {id: 'zaak@g.test'})).s === 400, 'Preply times come from one place only');

console.log('moved, cancelled, repaired');
await q(`update public.lessons set starts_at=$2, ends_at=$3 where id=$1`, [l1, at(3, 15), at(3, 15, 50)]); await P('sync', {});
ok(blocks().length === 4 && blocks().some(e => same(e.start.dateTime, at(3, 15))) && !blocks().some(e => same(e.start.dateTime, at(3, 13))), 'moved → the block moves');
const b1 = blocks().find(e => same(e.start.dateTime, at(3, 15))); own().ev.set(b1.id, {...b1, status: 'cancelled'}); own().ev.set('vreemd', {id: 'vreemd', status: 'confirmed', summary: 'x', start: {dateTime: at(6, 9)}, end: {dateTime: at(6, 10)}});
await P('sync', {}); ok(blocks().some(e => e.id === b1.id) && !blocks().some(e => e.id === 'vreemd') && (await pg.query('select status from public.lessons where id=$1', [l1])).rows[0].status === 'scheduled', 'a block deleted in Google comes back; the lesson is never touched');
await q(`update public.lessons set status='cancelled' where id=$1`, [l1]); await P('sync', {}); ok(blocks().length === 3, 'cancelled → the block is gone');
G.A.cals.sched.ev.delete('p2'); await P('sync', {}); ok((await times('preply')).length === 1, 'a cancelled Preply lesson frees the time');
G.B.cals['zaak@g.test'].ev.delete('vakantie'); await pg.exec(`update public.calendar_connections set busy_at=now()-interval '1 hour'`); await P('sync', {});
ok((await times('busy')).length === 1 && blocks().length === 1, 'an appointment removed in B frees the time in Lingavio and in A');
const oldCal = Object.keys(G.A.cals).find(k => G.A.cals[k].app); delete G.A.cals[oldCal]; await P('sync', {}); ok(blocks().length === 1, 'own calendar deleted in Google → made again, with its blocks');

console.log('a student books while the teacher is offline; the website');
await q(`insert into public.lessons(student_id,teacher_id,starts_at,ends_at,timezone,language) values ($1,$2,$3,$4,'Europe/Amsterdam','nl')`, [SID, T, at(7, 12), at(7, 12, 50)]);
me = L; r = await M('notify', {}); me = T; await flush();
ok(r.s === 200 && Object.keys(r).join() === 's,ok' && blocks().some(e => same(e.start.dateTime, at(7, 12))) && live(G.B.cals.lessen).some(e => same(e.start.dateTime, at(7, 12))), 'booked in Lingavio → block in A and the lesson in B, the student learns nothing about it');
const week = [1, 2, 3, 4, 5, 6, 7].map(d => ({d, s: '08:00', e: '20:00'}));
await q('select public.booking_admin_save($1)', [JSON.stringify({slug: 'proef', enabled: true, require_calendar: true, timezone: 'America/Sao_Paulo', minutes: 25, buffer_minutes: 5, step_minutes: 30, min_notice_hours: 12, max_days: 30, pay_hours: 24, pay_before_hours: 3, change_hours: 24, price_cents: 1000, currency: 'EUR', payment_info: 'TESTREKENING', notify_email: '', week, exceptions: []})]);
const ctx = {params: Promise.resolve({slug: 'proef'})}, U = 'https://lingavio.test/api/booking/proef';
const get = async () => (await pub.GET(new Request(U, {headers: {'x-real-ip': '1'}}), ctx)).json(), post = async b => { const x = await pub.POST(new Request(U, {method: 'POST', headers: {'x-real-ip': '2'}, body: JSON.stringify(b)}), ctx); return {s: x.status, ...(await x.json())}; };
r = await get();
ok(!r.unavailable && r.slots.length > 100 && ![at(4, 18), at(5, 14), at(7, 12)].some(x => r.slots.some(s => same(s, x))), 'the website offers no time of Preply, of B\'s own appointments or of a lesson');
const [s1, s2] = [r.slots[60], r.slots[64]], person = (nm, start) => ({action: 'book', token: nm.padEnd(43, 'x'), start, first_name: nm, last_name: 'Geheim', email: nm + '@x.test', level: 'A2', goal: 'Werk', timezone: 'Europe/Amsterdam', language: 'en'});
G.A.cals.sched.ev.set('p3', {id: 'p3', status: 'confirmed', summary: 'Laat', start: {dateTime: s1}, end: {dateTime: plus(s1, 50)}});
ok((await post(person('laat', s1))).code === 'TAKEN', 'a Preply lesson booked seconds ago wins: read live before booking');
G.B.cals['zaak@g.test'].ev.set('nu', {id: 'nu', status: 'confirmed', summary: 'Nu', start: {dateTime: s2}, end: {dateTime: plus(s2, 30)}});
ok((await post(person('nu', s2))).code === 'TAKEN', 'so does an appointment put in B seconds ago'); G.B.cals['zaak@g.test'].ev.delete('nu');
r = await post(person('ana', s2)); await flush();
ok(r.status === 'pending' && blocks().some(e => same(e.start.dateTime, s2)) && live(G.B.cals.lessen).some(e => /ana Geheim/.test(e.summary)), 'reserved on the website: anonymous block in A, full appointment in B', r);
await post({action: 'cancel', token: 'ana'.padEnd(43, 'x')}); await flush(); ok(!blocks().some(e => same(e.start.dateTime, s2)), 'cancelled on the website → free again on Preply');
ok(onlyBusy() && !leaks(), 'after all of this still nothing but "Busy" and times went to A');
const stale = () => pg.exec(`update public.calendar_shield set read_at=now()-interval '1 hour'; update public.calendar_connections set busy_at=now()-interval '1 hour'`);
for (const [x, m] of [['A', 'Preply account'], ['B', 'business account']]) { G[x].down = true; await stale(); r = await get(); ok(r.unavailable && !r.slots.length && (await post(person('weg', s2))).code === 'UNAVAILABLE', m + ' unreachable → no times, nothing assumed free'); G[x].down = false; await stale(); ok(!(await get()).unavailable, 'recovers by itself'); }
ok((await times('busy')).length === 1 && (await times('preply')).length === 2, 'known busy times were kept meanwhile');
await stale(); await (await cron.GET(new Request('http://x/', {headers: {authorization: 'Bearer cron'}}))).json(); ok(Date.now() - Date.parse((await P('status')).read_at) < 60e3, 'the daily run catches up both accounts');

console.log('the business calendar becomes visible in the Preply account');
G.A.cals.lessen = mk('Lessen', {accessRole: 'reader', ev: G.B.cals.lessen.ev});
const l2 = await lesson(at(8, 12)); r = await M('sync', {});
ok(r.s === 409 && /Stop/.test(r.error) && !live(G.B.cals.lessen).some(e => same(e.start.dateTime, at(8, 12))), 'Lingavio stops writing names there and says why', r);
ok((await P('sync', {})).s === 200 && (await P('status')).leak && blocks().some(e => same(e.start.dateTime, at(8, 12))), 'the anonymous blocks go on');
delete G.A.cals.lessen; r = await M('sync', {}); ok(r.s === 200 && live(G.B.cals.lessen).some(e => same(e.start.dateTime, at(8, 12))) && !(await P('status')).leak, 'sharing removed → everything goes on by itself', r);
G.A.cals.gedeeld = mk('Gedeeld'); G.B.cals.gedeeld = mk('Gedeeld', {accessRole: 'writer'}); ok((await M('calendar', {id: 'gedeeld', name: 'x'})).s === 409, 'a calendar that A can see cannot be chosen for lessons'); delete G.A.cals.gedeeld; delete G.B.cals.gedeeld;

console.log('choices, rights, disconnect');
r = await P('calendars'); ok(r.calendars.map(c => c.id).sort().join() === 'oud,preply@g.test,sched', 'choice of own calendars, without Lingavio\'s own', r);
ok((await P('read', {ids: []})).s === 400 && (await P('read', {ids: ['lessen']})).s === 400, 'reading nothing, or a foreign calendar, is refused');
ok(!/refresh|enc|own\d/i.test(JSON.stringify(await P('status'))), 'the browser never sees a token or internal id');
me = T2; ok((await P('status')).connected === false && (await P('sync', {})).s === 200, 'another teacher sees and changes nothing'); me = L; ok((await P('status')).s === 403, 'a student has no access'); me = T;
for (const tb of ['calendar_shield', 'calendar_shield_blocks']) ok(await q(`select * from public.${tb}`).then(() => false, () => true), tb + ' cannot be read from the browser');
ok((await q(`select public.shield_read_apply('[{"id":"z","title":"Stiekem een naam","start":"${at(20, 10)}","end":"${at(20, 11)}"}]'::jsonb, '${at(20, 0)}', '${at(21, 0)}')`), (await times('preply')).every(x => x.title === 'Preply')), 'without the choice for names the database itself drops a title');
r = await connect('preply', 'A', true); await P('sync', {}); t = await times('preply');
ok(r.s === 200 && t.some(x => /Geheime Preply-naam/.test(x.title)), 'only after ticking it yourself are Preply titles read, for your own earnings', t);
ok(onlyBusy() && !leaks() && !/Preply-naam/.test(JSON.stringify([...G.B.cals.lessen.ev.values()])), 'and even then they go to neither account');
G.A.revoked = true; await stale(); ok((await get()).unavailable && (await P('status')).status === 'revoked', 'access withdrawn at Google → no times on the website, and you see it'); G.A.revoked = false;
await connect('preply', 'A'); await P('sync', {}); ok((await P('status')).status === 'ok', 'connected again → works again');
r = await M('disconnect', {}); ok((await times('busy')).length === 0 && (await times('preply')).length > 0, 'disconnecting B leaves the Preply times in place'); await M('status'); ok((await times('preply')).length > 0, 'also after opening the agenda');
r = await P('disconnect', {}); ok(r.ok && !r.incomplete && !own() && (await P('status')).connected === false && !(await times('preply')).some(x => Date.parse(x.ends_at) > Date.now()), 'disconnecting A removes all blocks, the calendar and the copies', r);
ok((await pg.query(`select count(*)::int n from public.lessons where status<>'cancelled'`)).rows[0].n === 2 && l2, 'no lesson was ever lost');
ok(srv.GCAL_SCOPES.length === 2 && shield.SHIELD_SCOPES.length === 3, 'permissions per account are separate lists');
console.log(`\nv132: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
