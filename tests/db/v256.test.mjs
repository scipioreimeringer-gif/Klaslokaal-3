// v256: choosing which notifications you get, and the push message to the iPhone (the call to the website is emulated).
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readdirSync} from 'node:fs';
import {sql, root, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
import {NOTE_GROUP} from '../../lib/notifications.ts';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ` — got ${JSON.stringify(a)}`));
const fails = async f => { try { await f(); return false; } catch { return true; } };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
const versions = readdirSync(root + '/supabase').filter(f => /^v\d+\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
for (const f of [...MIGRATIONS, ...versions]) await pg.exec(sql(f));
ok((await pg.exec(sql('v256.sql'))).at(-1).rows[0].klaar === true, 'twice = safe, ends with klaar = true');
const [T, U, V] = ['a1', 'b1', 'b2'].map(x => '00000000-0000-0000-0000-0000000256' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [U, 'u', 'student'], [V, 'v', 'student']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows), rows = async (t, p = []) => (await pg.query(t, p)).rows;
const s = (await rows(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S','u@x.test',$2,'nl') returning id`, [T, U]))[0].id;
for (const [k, g] of Object.entries(NOTE_GROUP)) eq((await rows('select public.note_group($1) g', [k]))[0].g, g, k + ': the same switch in the database and in the app');
const chat = (u, teacher) => q(u, `insert into public.chat_messages(student_id,sender_id,from_teacher,body) values ($1,$2,$3,'hoi')`, [s, u, teacher]);
const kinds = async u => (await rows('select kind from public.notifications where user_id=$1 order by created_at', [u])).map(r => r.kind);
const choose = (u, off) => q(u, `insert into public.notification_prefs(user_id,off) values ($1,$2) on conflict (user_id) do update set off = excluded.off`, [u, off]);

// without pg_net (as in this first part) everything keeps working
await chat(U, false); eq(await kinds(T), ['message_new'], 'no choice made = everything on');
await pg.query('update public.notifications set read_at = now()');
await choose(T, ['messages']); await chat(U, false); eq(await kinds(T), ['message_new'], 'messages off: no notification');
await chat(T, true); eq(await kinds(U), ['message_new'], 'and the other side still gets theirs');
const lesson = d => q(T, `insert into public.lessons(student_id,teacher_id,starts_at,ends_at,timezone) values ($1,$2,now()+$3::interval,now()+$3::interval+interval '50 min','UTC') returning id`, [s, T, d]);
await choose(U, ['lessons']); await lesson('3 days'); eq(await kinds(U), ['message_new'], 'lessons off: a new lesson gives no notification');
await choose(U, []); await lesson('4 days'); eq(await kinds(U), ['message_new', 'lesson_planned'], 'on again');
await q(V, `update public.notification_prefs set off='{lessons}' where user_id=$1`, [U]); ok((await rows('select off from public.notification_prefs where user_id=$1', [U]))[0].off.length === 0, 'nobody changes the choice of somebody else');

// the phones
const A = 'a'.repeat(64), B = 'b'.repeat(64);
await q(U, 'select public.push_register($1,$2)', [A.toUpperCase(), 'pt']); await q(U, 'select public.push_register($1,$2)', [B, 'xx']);
eq(await rows('select token, lang from public.push_devices order by token'), [{token: A, lang: 'pt'}, {token: B, lang: 'nl'}], 'two phones, a strange language becomes Dutch');
ok(await fails(() => q(U, 'select public.push_register($1,$2)', ['x', 'nl'])) && await fails(() => q('', 'select public.push_register($1,$2)', [A, 'nl'])), 'no strange token, not signed out');
ok(await fails(() => q(U, 'select * from public.push_devices')) && await fails(() => q(U, 'select public.push_claim($1)', [s])), 'the app cannot read phones or claim messages');
await q(V, 'select public.push_register($1,$2)', [B, 'nl']); eq((await rows('select user_id u from public.push_devices where token=$1', [B]))[0].u, V, 'another account signs in on a phone: it moves');
for (let i = 0; i < 12; i++) await q(V, 'select public.push_register($1,$2)', [String(i).padStart(64, 'c0'), 'nl']);
eq((await rows('select count(*)::int n from public.push_devices where user_id=$1', [V]))[0].n, 10, 'ten phones at most');

// the call to the website
await pg.exec(`create schema net; create table net.calls(id serial, body jsonb); create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.calls(body) values (body) returning id::bigint $$;`);
const calls = async () => (await rows('select body from net.calls order by id')).map(r => r.body);
await chat(U, false); await q(T, `insert into public.notification_prefs(user_id,off) values ($1,'{}') on conflict (user_id) do update set off='{}'`, [T]); await chat(U, false);
eq((await calls()).length, 0, 'a teacher without the app: the website is not called');
await pg.query('update public.notifications set read_at = now()');
await chat(T, true); const [c] = await calls(), id = (await rows(`select id from public.notifications where user_id=$1 and kind='message_new' and read_at is null`, [U]))[0].id;
eq(c, {id}, 'the call holds the id and nothing else');
const claim = async i => (await rows('select public.push_claim($1) x', [i]))[0].x;
const got = await claim(id); eq([got.note.kind, got.learner, got.devices], ['message_new', true, [{lang: 'pt', token: A}]], 'claimed: kind, side and phones');
eq([await claim(id), await claim('00000000-0000-0000-0000-000000000000')], [null, null], 'only once, and an unknown id gives nothing');
await chat(T, true); eq((await calls()).length, 2, 'a second message while the first is unread: again a push'); ok(await claim(id), 'which can be claimed');
await pg.exec(`insert into public.lessons(student_id,teacher_id,starts_at,ends_at,timezone,created_by) select '${s}','${T}',now()+(i||' days')::interval,now()+(i||' days')::interval+interval '50 min','UTC','${T}' from generate_series(10,14) i`);
eq((await calls()).length, 3, 'five lessons at once: one push');
const last = (await calls()).at(-1).id; eq((await claim(last)).note.data.count, 5, 'which says five');
await pg.query('update public.notifications set read_at = now()'); eq((await calls()).length, 3, 'reading sends nothing');
await as(pg, '', async () => { await pg.exec('set local role anon'); await pg.query('select public.push_forget($1)', [A]); });
eq((await rows('select 1 from public.push_devices where token=$1', [A])).length, 0, 'signed out: this phone is forgotten');
await pg.query('delete from auth.users where id=$1', [V]); eq((await rows('select 1 from public.push_devices')).length, 0, 'account deleted: phones gone');
console.log(`v256: ${passes} passed, ${failures} failed`); if (failures) process.exit(1);
