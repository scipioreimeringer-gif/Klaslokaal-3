// v95: vocab_set_gloss — only the teacher or the linked student of that learner sets word meanings; only gloss changes.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {sql, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';

let passes = 0, failures = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓ ' + m); } else { failures++; console.log('  ✗ ' + m); } };
const pg = new PGlite({extensions: {pgcrypto}, parsers: {1082: v => v, 1184: v => v, 1114: v => v}});
await pg.exec(SUPABASE_EMULATION);
for (const f of MIGRATIONS) await pg.exec(sql(f));
for (const f of ['v26.sql', 'v27.sql', 'v28.sql', 'v29.sql', 'v30.sql', 'v31.sql', 'v32.sql', 'v33.sql', 'v34.sql', 'v35.sql']) await pg.exec(sql(f));
await pg.exec(sql('v95.sql')); await pg.exec(sql('v95.sql'));
ok(true, 'v95 runs twice (idempotent)');
const T = '00000000-0000-0000-0000-0000000000f1', S = '00000000-0000-0000-0000-0000000000f2', X = '00000000-0000-0000-0000-0000000000f3';
await pg.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${T}','t@x.nl',now()),('${S}','s@x.nl',now()),('${X}','x@x.nl',now());
  insert into public.profiles(id,email,role) values ('${T}','t@x.nl','teacher'),('${S}','s@x.nl','student'),('${X}','x@x.nl','teacher') on conflict (id) do update set role=excluded.role;`);
const sid = (await pg.query(`insert into public.students(teacher_id,email,name,curriculum_subject,level,user_id) values ($1,'s@x.nl','S','pt','A1',$2) returning id`, [T, S])).rows[0].id;
const vid = (await pg.query(`insert into public.vocab_items(student_id,term,translation,source) values ($1,'pular','saltar','teacher') returning id`, [sid])).rows[0].id;
const q = (uid, text, params = []) => as(pg, uid, () => pg.query(text, params));
const set = async (uid, items) => { try { return (await q(uid, `select public.vocab_set_gloss($1,$2::jsonb) n`, [sid, JSON.stringify(items)])).rows[0].n; } catch { return -1; } };
const gloss = async () => (await pg.query(`select gloss, translation from public.vocab_items where id=$1`, [vid])).rows[0];

ok(await set(S, [{id: vid, lang: 'nl', tr: 'springen', def: 'dar um salto'}]) === 1, 'the linked student sets the meaning of an own (teacher-added) word');
let g = await gloss();
ok(g.gloss.tr_nl === 'springen' && g.gloss.def === 'dar um salto', 'translation and meaning stored per language');
ok(g.translation === 'saltar', 'the original translation field is untouched');
ok(await set(T, [{id: vid, lang: 'pt', tr: 'pular'}]) === 1 && (await gloss()).gloss.tr_nl === 'springen', 'the teacher adds another language; earlier values stay');
ok(await set(X, [{id: vid, lang: 'nl', tr: 'hacked'}]) === -1, 'another teacher has no access');
ok(await set(S, [{id: vid, lang: 'nederlands', tr: 'x'}, {id: 'nope', def: 'x'}]) === 0, 'invalid language codes and ids are ignored');
ok((await gloss()).gloss.tr_nl === 'springen', 'nothing changed by invalid input');

console.log(`\n${passes} passed, ${failures} failed`);
if (failures) process.exit(1);
