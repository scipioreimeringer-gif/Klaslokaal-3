// v155: grammar per student and stored word exercises — who may choose, see, make and report what.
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
await pg.exec(sql('v155.sql')); // twice = safe
const [T, T2, U, U2, A] = ['a1', 'a2', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000155' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [A, 'adm', 'admin']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows), one = async (t, p) => (await pg.query(t, p)).rows[0];
const s = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S','s@x.test',$2,'nl') returning id`, [T, U])).id;
const s2 = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S2','s2@x.test',$2,'nl') returning id`, [T2, U2])).id;

// topics
const set = (u, sid, t) => q(u, `select public.set_practice_topics($1,$2) n`, [sid, t]), topics = async (u, sid) => (await q(u, `select topic from public.student_topics where student_id=$1 order by topic`, [sid])).map(x => x.topic).join();
ok((await q(U, `select count(*)::int n from public.practice_topics where lang='nl'`))[0].n >= 11, 'at least the eleven Dutch topics of v155 (v195 adds more), stored per language');
await set(T, s, ['nl-past', 'nl-article', 'nl-past']); ok(await topics(T, s) === 'nl-article,nl-past', 'teacher chooses; double = once');
await set(T, s, ['nl-past', 'nl-modal', 'nl-aux']); ok(await topics(U, s) === 'nl-aux,nl-modal,nl-past', 'another choice replaces the old one; the student may read it');
ok(await fails(() => set(T, s, ['nl-past', 'nl-modal', 'nl-aux', 'nl-article']), /At most 3/), 'never more than 3');
ok(await fails(() => set(T, s, ['nl-nonsense']), /Unknown topic/), 'unknown topic refused');
ok(await fails(() => set(T2, s, []), /Not authorized/) && await fails(() => set(U, s, []), /Not authorized/) && await fails(() => set(A, s, []), /Not authorized/), 'not by another teacher, the student or the admin');
ok(await topics(T2, s) === '' && await topics(U2, s) === '', 'others do not see the choice');
ok(await fails(() => q(T, `insert into public.student_topics(student_id,topic) values ($1,'nl-present')`, [s]), /permission denied/), 'no way around the function');
await set(T, s, []); ok(await topics(T, s) === '', 'nothing chosen is allowed');

// exercises
const word = async (u, sid, term, source = 'teacher') => (await q(u, `insert into public.vocab_items(student_id,term,translation,source,grammar) values ($1,$2,'x',$3,'{"pos":"verb"}') returning id`, [sid, term, source]))[0].id;
const w = await word(T, s, 'opbellen'), other = await word(T2, s2, 'zwemmen'), mine = await word(U, s, 'fiets', 'student');
const make = (u, sid, v, o = {}) => q(u, `insert into public.word_exercises(student_id,vocab_id,lang,term,topic,form,variant,sentence,instruction,answers) values ($1,$2,'nl','opbellen',$3,$4,'past-sg','Gisteren ___ ik mijn zus ___.','Vul in.',$5) returning id`, [sid, v, o.topic ?? 'nl-past', o.form ?? 'conjugate', JSON.stringify([['belde', 'op']])]).then(r => r[0].id);
const e = await make(T, s, w), e2 = await make(T, s, w, {form: 'word'}); ok(!!e && !!e2, 'the teacher stores exercises');
ok(await fails(() => make(T, s, mine), /row-level security/), 'only with an approved word');
ok(await fails(() => make(T, s, other), /row-level security/), 'only with a word of this student');
ok(await fails(() => make(T2, s, other), /row-level security/) && await fails(() => make(U, s, w), /row-level security/), 'not by another teacher or the student');
const seen = async (u, sid = s) => (await q(u, `select id from public.word_exercises where student_id=$1`, [sid])).length;
ok(await seen(T) === 2 && await seen(T2) === 0 && await seen(A) === 0 && await seen(U2) === 0, 'only the own teacher sees them');
ok(await seen(U) === 0, 'the student sees nothing while the exercises are off');
ok(await fails(() => q(T, `insert into public.word_practice(student_id,enabled) values ($1,true)`, [s]), /permission denied/) && await fails(() => q(U, `insert into public.word_practice(student_id,enabled) values ($1,true)`, [s]), /permission denied/), 'nobody can switch them on in this phase');
const report = (u, id, note = '') => q(u, `select public.report_word_exercise($1,$2)`, [id, note]);
ok(await fails(() => report(U, e), /Not found/), 'a student cannot report what is not visible');
await pg.query(`insert into public.word_practice(student_id,enabled) values ($1,true)`, [s]);
ok(await seen(U) === 2 && await seen(U2) === 0, 'after approval: only the own exercises');
await q(U, `update public.word_exercises set status='removed' where id=$1`, [e]); await q(U, `delete from public.word_exercises where id=$1`, [e]); ok(await seen(T) === 2 && await seen(U) === 2, 'the student cannot change or delete them');
await report(U, e, 'klopt niet'); const r = (await q(T, `select status,reported_by,report_note from public.word_exercises where id=$1`, [e]))[0];
ok(r.status === 'reported' && r.reported_by === 'student' && r.report_note === 'klopt niet' && await seen(U) === 1, 'reported → hidden for the student, visible for the teacher');
ok(await fails(() => report(U2, e2), /Not found/) && await fails(() => report(T2, e2), /Not found/), 'others cannot report');
await q(T, `update public.word_exercises set status='active' where id=$1`, [e]); ok(await seen(U) === 2, 'the teacher puts it back');
// a changed word
await q(T, `update public.vocab_items set example='y' where id=$1`, [w]); await q(T, `update public.vocab_items set grammar='{"pos":"verb","checked":true}' where id=$1`, [w]); ok(await seen(U) === 2, 'another example or only "checked": nothing changes');
await q(T, `update public.vocab_items set translation='to phone' where id=$1`, [w]); ok(await seen(U) === 1, 'another meaning: exercises with that meaning are taken away');
await q(T, `update public.vocab_items set grammar='{"pos":"verb","past_sg":"belde op"}' where id=$1`, [w]); ok(await seen(U) === 0, 'other forms: exercises are taken away');
await q(T, `delete from public.vocab_items where id=$1`, [w]); ok(await seen(T) === 0, 'word deleted → its exercises too');
console.log(`v155: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
