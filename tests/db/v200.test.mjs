// v200: choice about AI, consent of a parent, reporting and blocking in the chat.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readdirSync} from 'node:fs';
import {sql, root, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const fails = async (f, re) => { try { await f(); return false; } catch (e) { if (!re.test(e.message)) console.log('    ' + e.message); return re.test(e.message); } };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
const versions = readdirSync(root + '/supabase').filter(f => /^v\d+\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
for (const f of [...MIGRATIONS, ...versions]) await pg.exec(sql(f));
ok((await pg.exec(sql('v200.sql'))).at(-1).rows[0].klaar === true, 'twice = safe, ends with klaar = true');
const [T, T2, U, U2, A] = ['a1', 'a2', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000200' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [A, 'adm', 'admin']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows), one = async (t, p) => (await pg.query(t, p)).rows[0];
const s = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S','s@x.test',$2,'nl') returning id`, [T, U])).id;
const save = (u, ...p) => q(u, `select public.save_account_choices($1,$2,$3,$4)`, p), blocked = async (u, st) => (await q(u, `select public.ai_blocked($1) b`, [st]))[0].b;
// AI
ok(await blocked(U, s) && await blocked(U, null), 'a learner without a choice: no AI'); ok(!await blocked(T, s) && !await blocked(T, null), 'the teacher works on while the learner has not chosen');
await save(U, false, true, null, false); ok(!await blocked(U, s) && !await blocked(U, null) && !await blocked(T, s), 'yes → AI for both');
await save(U, false, false, null, false); ok(await blocked(U, s) && await blocked(T, s) && !await blocked(T, null), 'no → not for the learner, nor by the teacher for this learner');
ok(await blocked(U2, s), 'another learner is not helped by somebody else’s relation');
// parent
ok(await fails(() => save(U, true, true, null, false), /PARENT_NEEDED/) && await fails(() => save(U, true, true, 'Ouder', false), /PARENT_NEEDED/) && await fails(() => save(U, true, true, ' ', true), /PARENT_NEEDED/), 'under 16 only with name and consent of a parent');
ok(await fails(() => save(U, null, true, null, false), /CHOICE_MISSING/), 'no default');
await save(U, true, true, ' Ouder Een ', true); const c = (await q(U, `select * from public.account_choices`))[0]; ok(c.under16 && c.parent_name === 'Ouder Een' && !!c.parent_ok_at && c.ai, 'the consent is kept with name and time');
ok(!(await q(T, `select * from public.account_choices`)).length && !(await q(U2, `select * from public.account_choices`)).length && !(await q(A, `select * from public.account_choices`)).length, 'only the own account reads it');
ok(await fails(() => q(U, `update public.account_choices set ai=true`), /permission denied/), 'never written directly');
// chat
const send = (u, b) => q(u, `insert into public.chat_messages(student_id,body) values ($1,$2) returning id`, [s, b]).then(r => r[0].id);
const m = await send(T, 'vervelend'), own = await send(U, 'hoi'), report = (u, id) => q(u, `select public.report_chat_message($1)`, [id]);
ok(await fails(() => report(U, own), /Not authorized/) && await fails(() => report(U2, m), /Not authorized/), 'not the own message, not by an outsider');
await report(U, m); await report(U, m); const rep = await q(A, `select * from public.admin_chat_reports()`);
ok(rep.length === 1 && rep[0].body === 'vervelend' && rep[0].sender_email === 't@x.test' && rep[0].reporter_email === 's@x.test', 'the administrator sees the reported message, once');
ok(await fails(() => q(T, `select * from public.admin_chat_reports()`), /Not authorized/) && await fails(() => q(T, `select * from public.chat_reports`), /permission denied/), 'nobody else sees reports');
await q(T, `delete from public.chat_messages where id=$1`, [m]); ok((await q(A, `select * from public.admin_chat_reports()`))[0].body === 'vervelend', 'also after the message is deleted');
await q(A, `select public.handle_chat_report($1)`, [rep[0].id]); ok(!!(await q(A, `select * from public.admin_chat_reports()`))[0].handled_at, 'handled'); ok(await fails(() => q(U, `select public.handle_chat_report($1)`, [rep[0].id]), /Not authorized/), 'only by the administrator');
const block = (u, on) => q(u, `select public.set_chat_block($1,$2)`, [s, on]);
ok(await fails(() => block(U2, true), /Not authorized/) && await fails(() => block(T2, true), /Not authorized/), 'an outsider cannot block');
await block(U, true); await block(U, true); ok(await fails(() => send(T, 'x'), /CHAT_BLOCKED/) && await fails(() => send(U, 'x'), /CHAT_BLOCKED/), 'blocked → nobody sends');
await block(T, false); ok(await fails(() => send(T, 'x'), /CHAT_BLOCKED/), 'the other cannot undo it'); await block(U, false); ok(!!await send(T, 'x'), 'undone by who blocked');
// deleting the account takes everything along
await q(U, `select public.delete_account($1,'s@x.test')`, [U]);
ok((await one(`select (select count(*) from public.account_choices)::int + (select count(*) from public.chat_reports)::int n`)).n === 0, 'deleting the account removes the choices and reports');
console.log(`v200: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
