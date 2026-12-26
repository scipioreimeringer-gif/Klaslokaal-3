// v148: the word list with approval — who approves, what waits, what never comes back, and separation between people.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const fails = async (f, re) => { try { await f(); return false; } catch (e) { if (!re.test(e.message)) console.log('    ' + e.message); return re.test(e.message); } };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
for (const f of [...MIGRATIONS, 'v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql', 'v38.sql', 'v40.sql', 'v43.sql', 'v44.sql', 'v45.sql', 'v46.sql', 'v47.sql', 'v48.sql',
  'v62.sql', 'v75.sql', 'v76.sql', 'v95.sql', 'v106.sql', 'v117.sql']) await pg.exec(sql(f));
const [T, T2, U, U2] = ['a1', 'a2', 'b1', 'b2'].map(x => '00000000-0000-0000-0000-0000000148' + x);
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.test',now()),('${T2}','t2@x.test',now()),('${U}','s@x.test',now()),('${U2}','s2@x.test',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.test','teacher'),('${T2}','t2@x.test','teacher'),('${U}','s@x.test','student'),('${U2}','s2@x.test','student') on conflict (id) do update set role=excluded.role;`);
const rows = async (t, p = []) => (await pg.query(t, p)).rows, one = async (t, p) => (await rows(t, p))[0];
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows);
const s = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S','s@x.test',$2,'nl') returning id`, [T, U])).id;
const s2 = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S2','s2@x.test',$2,'nl') returning id`, [T2, U2])).id;
// words from before the update
await pg.query(`insert into public.vocab_items(student_id,term,source) values ($1,'de fiets','ai'),($1,'mooi','student'),($1,'de trein','level')`, [s]);
await pg.exec(sql('v148.sql'));
const word = t => one(`select * from public.vocab_items where student_id=$1 and lower(term)=lower($2)`, [s, t]);
const sug = t => one(`select * from public.vocab_suggestions where student_id=$1 and lower(term)=lower($2)`, [s, t]);
ok((await word('de fiets')).approved_at && !(await word('mooi')).approved_at && !(await word('de trein')).approved_at, 'existing words count as approved, own and level words do not');
await pg.exec(sql('v148.sql')); ok(!(await word('mooi')).approved_at, 'running it again approves nothing');

const merge = (items, src = 'canvas', u = T, sid = s) => q(u, `select public.vocab_merge($1,$2,$3,current_date) r`, [sid, JSON.stringify(items), src]).then(r => r[0].r);
const g = {pos: 'noun', article: 'het', plural: 'waters'};
let r = await merge([{term: 'blauw', translation: 'blue', seen: ['het blauwe water']}, {term: 'het water', translation: 'water', grammar: g, seen: ['het blauwe water']}]);
ok(r.added === 0 && r.suggested === 2 && !(await word('het water')) && (await sug('het water')).grammar.article === 'het', 'words found by AI wait for the teacher');
r = await merge([{term: 'Het water', seen: ['water']}]); ok(r.suggested === 0 && (await sug('het water')).seen.length === 2, 'found again → no duplicate');
const items = (term, x = {}) => JSON.stringify([{term, translation: 'x', ...x}]);
const decide = (u, id, yes, i = '[]') => q(u, `select public.vocab_decide($1,$2,$3) n`, [id, yes, i]).then(x => x[0].n);
const idOf = async t => (await sug(t)).id;
for (const [u, w] of [[U, 'the student'], [T2, 'another teacher']]) ok(await fails(async () => decide(u, await idOf('het water'), true, items('het water')), /Not authorized/), w + ' cannot decide');
ok(await decide(T, await idOf('het water'), true, items('het water', {grammar: g})) === 1 && (await word('het water')).approved_at && (await word('het water')).grammar.plural === 'waters', 'approved → in the list, with its forms');
ok(await decide(T, await idOf('het water'), true, items('iets anders')) === 0 && !(await word('iets anders')), 'a decision counts once');
await decide(T, await idOf('blauw'), false);
r = await merge([{term: 'Blauw'}]); ok(r.suggested === 0 && (await sug('blauw')).status === 'rejected' && !(await word('blauw')), 'rejected → never proposed again');
await merge([{term: 'de knoop doorhakken', parts: [{term: 'de knoop'}, {term: 'doorhakken'}]}]);
ok((await sug('de knoop doorhakken')).parts.length === 2 && await decide(T, await idOf('de knoop doorhakken'), true, JSON.stringify([{term: 'de knoop'}, {term: 'doorhakken'}])) === 2, 'whole expression or separate words: the teacher chooses');

await q(T, `delete from public.vocab_items where student_id=$1 and term='de knoop'`, [s]);
await merge([{term: 'de knoop'}]); await q(T, `insert into public.lesson_entries(student_id,lesson_date,words) values ($1,current_date,'[{"nl":"de knoop","uit":"knot"},{"nl":"de tafel","uit":"table"}]')`, [s]);
ok(!(await word('de knoop')) && (await word('de tafel')).approved_at, 'a deleted word does not come back by itself; words the teacher typed in the lesson are approved');
await q(T, `insert into public.vocab_items(student_id,term,source) values ($1,'de knoop','teacher')`, [s]); ok((await word('de knoop')).approved_at && (await sug('de knoop')).status === 'accepted', 'the teacher can always add it by hand');

await q(T, `insert into public.vocab_prefs(teacher_id,auto_add) values ($1,true)`, [T]);
r = await merge([{term: 'zwemmen'}, {term: 'blauw'}, {term: 'de kat uit de boom kijken', parts: [{term: 'de kat'}]}]);
ok(r.added === 1 && r.suggested === 1 && (await word('zwemmen')).approved_at && !(await word('blauw')), 'add directly: new words go in; rejected words stay out; a doubtful combination still waits');
ok((await merge([{term: 'opbellen'}], 'ai', T2, s2)).suggested === 1, 'the setting counts for that teacher only');

await q(U, `insert into public.vocab_items(student_id,term,source,approved_at) values ($1,'gezellig','student',now())`, [s]);
await q(U, `update public.vocab_items set approved_at=now() where student_id=$1 and term='gezellig'`, [s]);
ok(!(await word('gezellig')).approved_at, 'the student cannot approve an own word');
await q(T, `update public.vocab_items set approved_at=now() where student_id=$1 and term='gezellig'`, [s]);
ok((await word('gezellig')).approved_at, 'the teacher can');
await q(U, `update public.vocab_items set term='iets heel anders' where student_id=$1 and term='gezellig'`, [s]);
ok(!(await word('iets heel anders')).approved_at, 'changed by the student → approval again');

await q(T, `insert into public.vocab_sources(student_id,from_canvas) values ($1,false)`, [s]);
ok((await q(T, `select * from public.vocab_sources`)).length === 1 && !(await q(T2, `select * from public.vocab_sources`)).length && !(await q(U, `select * from public.vocab_sources`)).length, 'sources: own teacher only');
ok(await fails(() => q(T2, `insert into public.vocab_sources(student_id) values ($1)`, [s]), /row-level security/) && await fails(() => q(T2, `insert into public.vocab_prefs(teacher_id,auto_add) values ($1,true)`, [T]), /row-level security|duplicate/), 'nobody changes the settings of another teacher');
ok(!(await q(U, `select * from public.vocab_suggestions`)).length && !(await q(T2, `select * from public.vocab_items where student_id=$1`, [s])).length && !(await q(U2, `select * from public.vocab_items where student_id=$1`, [s])).length, 'other teachers and students see no words; a student sees no suggestions');
ok(await fails(() => merge([{term: 'x'}], 'canvas', U), /Not authorized/) && await fails(() => merge([{term: 'x'}], 'canvas', T2), /Not authorized/), 'only the own teacher adds words');
await pg.query(`delete from public.students where id=$1`, [s2]); ok(!(await one(`select 1 from public.vocab_suggestions where student_id=$1`, [s2])), 'removing a student still works');
console.log(`\nv148: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
