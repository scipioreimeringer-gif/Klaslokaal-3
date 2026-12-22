// v135: the REAL invitation code (lib/invite.ts) on the real SQL. Only Supabase Auth itself (making the account and the
// sign-in token) is played here.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {createHash, randomUUID} from 'node:crypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
import {DAY, enterByInvitation, lookAtInvitation, trialMail} from '../../lib/invite.ts';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION);
await pg.exec('create role service_role bypassrls; alter default privileges in schema public grant all on tables to service_role; grant usage on schema public to service_role;');
for (const f of [...MIGRATIONS, 'v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v131.sql']) await pg.exec(sql(f));

// Supabase Auth
const accounts = new Map();
const signup = async (email, app_metadata = {}) => {
  const id = randomUUID();
  accounts.set(id, {id, email, app_metadata, identities: [{provider: 'email'}]});
  await pg.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [id, email]);
  return id;
};
const byMail = email => [...accounts.values()].find(u => u.email === email);

// the few supabase-js table calls the code uses, as real SQL with the server's role
let last = Promise.resolve();
const queue = f => { const r = last.then(f); last = r.catch(() => {}); return r; };
async function runSql(text, vals) {
  await pg.exec('begin');
  try {
    await pg.exec('set local role service_role');
    const rows = JSON.parse(JSON.stringify((await pg.query(text, vals)).rows));   // times as ISO text with milliseconds, like the real API
    await pg.exec('commit');
    return {data: rows, error: null};
  } catch (e) { await pg.exec('rollback'); return {data: null, error: {message: e.message}}; }
}
function from(table) {
  const where = [], vals = []; let cols = '*', set = null, lim = '', turn = null;
  const run = () => {
    const v = [...vals], cond = where.join(' and ');
    if (!set) return runSql(`select ${cols} from public.${table} where ${cond}${lim}`, v);
    const parts = Object.keys(set).map(k => `${k}=$${v.push(set[k])}`);
    return runSql(`update public.${table} set ${parts.join(',')} where ${cond} returning ${cols}`, v);
  };
  const q = {
    select: c => { cols = c; return q; }, update: s => { set = s; return q; }, limit: n => { lim = ' limit ' + n; return q; },
    eq: (k, x) => { where.push(`${k}=$${vals.push(x)}`); return q; }, is: k => { where.push(k + ' is null'); return q; },
    maybeSingle: async () => { const r = await queue(run); return r.error ? r : {data: r.data[0] || null, error: null}; },
    then: (a, b) => { turn = turn || queue(run); return turn.then(a, b); },
  };
  return q;
}
const admin = {
  createUser: async a => byMail(a.email) ? {data: {user: null}, error: {message: 'email_exists'}} : {data: {user: accounts.get(await signup(a.email, a.app_metadata))}, error: null},
  getUserById: async id => ({data: {user: accounts.get(id) || null}, error: null}),
  generateLink: async ({email}) => ({data: {user: byMail(email), properties: {hashed_token: 'token'}}, error: null}),
};
const db = {from, auth: {admin}};

const T = await signup('docent@x.nl'), T2 = await signup('ander@x.nl');
await pg.query(`update public.profiles set role='teacher', full_name='Docent Test' where id = any($1)`, [[T, T2]]);
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p));
const student = async (name, email, t = T) => (await pg.query(`insert into public.students(teacher_id,email,name,curriculum_subject) values ($1,$2,$3,'nl') returning id`, [t, email, name])).rows[0].id;
const link = async (s, t = T) => createHash('sha256').update((await q(t, 'select public.create_student_invitation($1) x', [s])).rows[0].x).digest('hex');
const linkedTo = async s => (await pg.query('select user_id from public.students where id=$1', [s])).rows[0].user_id;
const state = async h => (await enterByInvitation(db, h)).state;

const lars = await student('Lars', 'gezin@x.nl'), h = await link(lars), seen = await lookAtInvitation(db, h);
ok(seen.state === 'ask' && seen.student === lars && seen.name === 'Lars' && seen.teacher === 'Docent Test' && seen.mail === 'g…@x.nl', 'looking shows who it is');
ok(await linkedTo(lars) === null && accounts.size === 2, 'looking changes nothing');
const e = await enterByInvitation(db, h), uid = await linkedTo(lars);
ok(e.state === 'in' && e.student === lars && accounts.get(uid)?.email === 'gezin@x.nl', 'yes: account made and connected to the student');
ok((await q(uid, 'select id from public.students')).rows.length === 1, 'the student sees exactly the own profile');
ok(await state(h) === 'in' && await state(await link(lars)) === 'in' && accounts.size === 3, 'the same link and a new one keep working; no second account');
const val = (await q(T, `select public.teacher_add_sibling($1,'Valerie') x`, [lars])).rows[0].x;
ok((await enterByInvitation(db, await link(val))).student === val && await linkedTo(val) === uid, 'a sister on the same address: same account, own profile');
await q(T, 'select public.teacher_unlink_student($1)', [lars]);
ok(await state(h) === 'gone' && await linkedTo(lars) === null, 'disconnected by the teacher: the old link is dead');
ok(await state(await link(lars)) === 'in' && await linkedTo(lars) === uid, 'a new link connects again');
accounts.get(uid).identities.push({provider: 'google'});
ok(await state(h) === 'login', 'connected with Google: from now on log in');

await signup('eigen@x.nl');
const piet = await student('Piet', 'eigen@x.nl');
ok(await state(await link(piet)) === 'login' && await linkedTo(piet) === null, 'an own account is never opened');
const trap = await student('Val', 'docent@x.nl', T2);
ok(await state(await link(trap, T2)) === 'login' && await linkedTo(trap) === null, 'a teacher cannot enter another teacher\'s account through a made-up student');
await student('Mia', 'mia@x.nl');
const mia2 = await student('Mia', 'mia@x.nl', T2), n = accounts.size;
ok(await state(await link(mia2, T2)) === 'login' && accounts.size === n, 'an address of another teacher\'s student: log in, no account made');

// v136: trial lesson link
const day = Date.now() + DAY + 60e3, ends = async x => Math.round((await pg.query('select extract(epoch from expires_at-created_at)::float s from public.student_invitations where token_hash=$1', [x])).rows[0].s);
const anna = await student('Anna', trialMail()), a1 = await link(anna), late = await link(anna), look = await lookAtInvitation(db, a1);
ok(look.state === 'ask' && look.name === 'Anna' && look.mail === '' && await ends(a1) === 86400, 'trial: shows only the name; the link gets an end date one day after it was made');
ok((await lookAtInvitation(db, late, day)).state === 'gone' && (await enterByInvitation(db, a1, day)).state === 'gone' && await linkedTo(anna) === null, 'trial: after a day the link is dead');
ok(await state(a1) === 'in' && await state(a1) === 'in' && (await q(await linkedTo(anna), 'select name from public.students')).rows.map(r => r.name).join() === 'Anna', 'trial: works all day, and only for the own profile');
const trialAccount = await linkedTo(anna);
await pg.query(`insert into public.vocab_items(student_id,term) values ($1,'fiets')`, [anna]);
await q(T, 'select public.teacher_unlink_student($1)', [anna]); await q(T, `update public.students set email='anna@x.nl' where id=$1`, [anna]);
const real = await link(anna); ok(await state(a1) === 'gone' && await state(real) === 'in' && await linkedTo(anna) !== trialAccount, 'becomes a student: the trial link is over, the normal link makes an account with the real address');
ok(await state(a1) === 'gone' && (await enterByInvitation(db, real, day)).state === 'in', 'the trial link stays dead, the normal link keeps working');
ok((await q(trialAccount, 'select id from public.students')).rows.length === 0 && (await q(await linkedTo(anna), 'select term from public.vocab_items')).rows.length === 1, 'the trial login sees nothing any more; the words of the lesson are kept');
console.log(`v135/v136: ${passes} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);
