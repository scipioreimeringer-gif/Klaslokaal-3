// v100: learning lines A1–C2 for six languages — idempotent, existing NT2/Portuguese rows + ids + progress untouched,
// older en/es/fr/de progress carried over, a teacher's own topic is never overwritten, topic_explanations RLS.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION);
for (const f of MIGRATIONS) await pg.exec(sql(f));
for (const f of ['v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v64.sql', 'v68.sql']) await pg.exec(sql(f));
const T = '00000000-0000-0000-0000-0000000001a1', T2 = '00000000-0000-0000-0000-0000000001a2', U = '00000000-0000-0000-0000-0000000001a3';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.nl',now()),('${T2}','t2@x.nl',now()),('${U}','u@x.nl',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.nl','teacher'),('${T2}','t2@x.nl','teacher'),('${U}','u@x.nl','student') on conflict (id) do update set role=excluded.role;`);
const sid = (await pg.query(`insert into public.students(teacher_id,user_id,email,name,curriculum_subject) values ($1,$2,'u@x.nl','S','nl') returning id`, [T, U])).rows[0].id;
const id = async code => (await pg.query(`select id from public.curriculum_goals where code=$1`, [code])).rows[0]?.id;
const hash = async like => (await pg.query(`select md5(string_agg(id::text||code||title||description||level||sort, ',' order by code)) h from public.curriculum_goals where code like $1`, [like])).rows[0].h;
const nlBefore = await hash('nt2-%'), ptBefore = await hash('ptbr-%');
const g = await id('nt2-a2-01');
await pg.query(`insert into public.student_goal_progress(student_id,goal_id,status,note) values ($1,$2,'mastered','vast')`, [sid, g]);
// a teacher's own topic whose code would collide must never be overwritten
const s2 = (await pg.query(`insert into public.students(teacher_id,email,name,curriculum_subject) values ($1,'d@x.nl','D','de') returning id`, [T])).rows[0].id;
await pg.query(`insert into public.student_goal_progress(student_id,goal_id,status) values ($1,$2,'mastered')`, [s2, await id('de-A2-gr-2')]);
const oldHash = async () => (await pg.query(`select md5(string_agg(id::text||code||title, ',' order by code)) h from public.curriculum_goals where code ~ '^(en|es|fr|de)-[ABC][0-2]-'`)).rows[0].h;
const oldBefore = await oldHash();
await pg.query(`insert into public.curriculum_goals(code,subject,level,skill,title,owner_teacher) values ('en-a1-01','en','A1','grammatica','Mijn eigen',$1)`, [T2]);

await pg.exec(sql('v100.sql'));
await pg.query(`update public.student_goal_progress set status='in_progress' where student_id=$1 and goal_id=$2`, [s2, await id('de-a2-04')]);
await pg.exec(sql('v100.sql'));
ok(true, 'v100 runs twice (idempotent)');
const n = async (subject, re) => (await pg.query(`select count(*)::int n from public.curriculum_goals where subject=$1 and code ~ $2 and owner_teacher is null`, [subject, re])).rows[0].n;
ok(await n('en', '^en-[abc][12]-') === 88 && await n('es', '^es-[abc][12]-') === 86 && await n('fr', '^fr-[abc][12]-') === 85 && await n('de', '^de-[abc][12]-') === 85, 'English 89 (one code taken by an own topic), Spanish 86, French 85, German 85 topics');
ok(await n('nl', '^nt2-') === 87 && await n('pt', '^ptbr-') === 90, 'Dutch 68 + 19 new, Portuguese 77 + 13 new');
ok(await n('nl', '^nt2-c2-') === 7 && await n('en', '^en-c2-') === 12, 'C2 exists');
ok(oldBefore === await oldHash(), 'older v34 goals of en/es/fr/de unchanged');
const p2 = async code => (await pg.query(`select status from public.student_goal_progress where student_id=$1 and goal_id=$2`, [s2, await id(code)])).rows[0]?.status;
ok(await p2('de-a1-13') === 'mastered' && await p2('de-a2-04') === 'in_progress', 'older German progress carried over to the new topics; an existing assessment is not overwritten');
ok(await p2('de-A2-gr-2') === 'mastered', 'progress on the older goal itself stays');
ok((await pg.query(`select title, owner_teacher from public.curriculum_goals where code='en-a1-01'`)).rows[0].title === 'Mijn eigen', "a teacher's own row is not overwritten");
ok((await pg.query(`select md5(string_agg(id::text||code||title||description||level||sort, ',' order by code)) h from public.curriculum_goals where code like 'nt2-%' and sort < 1500`)).rows[0].h === nlBefore, 'existing Dutch rows (ids, titles, descriptions) unchanged');
ok((await pg.query(`select md5(string_agg(id::text||code||title||description||level||sort, ',' order by code)) h from public.curriculum_goals where code like 'ptbr-%' and sort < 2500`)).rows[0].h === ptBefore, 'existing Portuguese rows unchanged');
ok((await pg.query(`select status, note from public.student_goal_progress where student_id=$1 and goal_id=$2`, [sid, g])).rows[0]?.status === 'mastered', 'student progress kept');

const q = (uid, text, params = []) => as(pg, uid, () => pg.query(text, params));
const ins = async (uid, lang = 'en') => { try { await q(uid, `insert into public.topic_explanations(student_id,code,lang,body) values ($1,'nt2-a1-18',$2,'{"x":1}') on conflict (student_id,code,lang) do update set body=excluded.body`, [sid, lang]); return true; } catch { return false; } };
ok(await ins(T), 'the teacher caches an explanation for the student');
ok(await ins(U, 'pt'), 'the linked student caches an explanation');
ok(!(await ins(T2, 'de')), 'another teacher cannot write');
ok((await q(T2, `select count(*)::int n from public.topic_explanations`)).rows[0].n === 0, 'another teacher cannot read');
ok((await q(U, `select count(*)::int n from public.topic_explanations`)).rows[0].n === 2, 'the student reads both');
let bad = false; try { await q(T, `insert into public.topic_explanations(student_id,code,lang,body) values ($1,'x-a1-01','xx','{}')`, [sid]); } catch { bad = true; }
ok(bad, 'unknown explanation language rejected');

console.log(`\n${passes} passed, ${failures} failed`);
if (failures) process.exit(1);
