// v207: words and sentences come by themselves; the learner only through practice_words and practice_stock, and only when switched on.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readdirSync} from 'node:fs';
import {sql, root, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
import {pickFixed} from '../../lib/wordex/bank.ts';
import {wordExercise} from '../../lib/wordex/session.ts';
import {NL_WORDS} from '../../lib/wordex/bankNlWords.ts';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const fails = async (f, re) => { try { await f(); return false; } catch (e) { if (!re.test(e.message)) console.log('    ' + e.message); return re.test(e.message); } };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
for (const f of [...MIGRATIONS, ...readdirSync(root + '/supabase').filter(f => /^v\d+\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)))]) await pg.exec(sql(f));
ok((await pg.exec(sql('v207.sql'))).at(-1).rows[0].klaar === true, 'twice = safe, ends with klaar = true');
const [T, T2, U, U2, A] = ['a1', 'a2', 'b1', 'b2', 'c1'].map(x => '00000000-0000-0000-0000-0000000206' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student'], [U2, 's2', 'student'], [A, 'adm', 'admin']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows), one = async (t, p) => (await pg.query(t, p)).rows[0];
const s = (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject,level) values ($1,'S','s@x.test',$2,'nl','A1') returning id`, [T, U])).id;
await pg.query(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S2','s2@x.test',$2,'nl')`, [T2, U2]);
const words = (u, w = []) => q(u, `select public.practice_words($1,'nl',$2) n`, [s, JSON.stringify(w)]).then(r => r[0].n), stock = (u, i, back = []) => q(u, `select public.practice_stock($1,'nl','A1',$2,$3) n`, [s, JSON.stringify(i), back]).then(r => r[0].n);
const list = () => pg.query(`select id,term,translation,source,status,approved_at from public.vocab_items where student_id=$1 order by created_at,term`, [s]).then(r => r.rows);
const merge = (u, items, src) => q(u, `select public.vocab_merge($1,$2,$3,current_date) r`, [s, JSON.stringify(items), src]).then(r => r[0].r);
// the canvas
ok((await merge(T, [{term: 'de stoeprand', translation: 'the kerb'}], 'canvas')).added === 1 && (await list())[0].approved_at, 'a word of the canvas goes straight into the list');
await q(T, `insert into public.vocab_prefs(teacher_id,auto_add) values ($1,false)`, [T]); ok((await merge(T, [{term: 'de tuinslang', translation: 'the hose'}, {term: 'het blauwe water', translation: 'the blue water', parts: [{term: 'blauw', translation: 'blue'}, {term: 'het water', translation: 'the water'}]}, {term: 'de spijker', translation: 'the nail'}], 'canvas')).suggested === 3, 'a teacher who chose to approve first still does');
ok(await words(T) === 0, 'and then nothing is accepted automatically'); await q(T, `update public.vocab_prefs set auto_add=true where teacher_id=$1`, [T]); await q(T, `update public.vocab_suggestions set status='rejected' where term='de spijker'`);
// who may
ok(await fails(() => words(U), /Not authorized/) && await fails(() => stock(U, []), /Not authorized/), 'the learner can do nothing while the exercises are off');
for (const [u, n] of [[T2, 'another teacher'], [U2, 'another learner'], [A, 'an admin']]) ok(await fails(() => words(u), /Not authorized/) && await fails(() => stock(u, []), /Not authorized/), `not for ${n}`);
await q(T, `select public.set_word_practice_enabled($1,true)`, [s]);
ok(await words(U) === 3, 'switched on: the waiting canvas words come in, a loose group as separate words'); let l = await list(); ok(['blauw', 'de tuinslang', 'het water'].every(t => l.some(w => w.term === t && w.source === 'canvas' && w.approved_at)) && !l.some(w => /spijker|blauwe/.test(w.term)), 'approved, and what the teacher refused stays away');
ok(await words(U, [{term: 'de kaas', translation: 'cheese', pos: 'noun'}, {term: 'de spijker', translation: 'the nail'}, {term: 'het water', translation: 'x'}]) === 1 && (await list()).find(w => w.term === 'de kaas').source === 'level', 'words of the level: only new ones, never a refused one');
await q(U, `insert into public.vocab_items(student_id,term,translation,source) values ($1,'zelf','x','student')`, [s]); ok((await list()).find(w => w.term === 'zelf').approved_at === null, 'an own word of the learner still waits for the teacher');
await q(U, `update public.vocab_items set approved_at=now() where term='zelf'`).catch(() => 0); ok((await list()).find(w => w.term === 'zelf').approved_at === null, 'and the learner cannot approve it');
for (let n = 0; n < 4; n++) await words(U, Array.from({length: 12}, (_, i) => ({term: `w${n}-${i}`, translation: 'x'}))); ok((await list()).filter(w => w.source === 'level').length === 20, 'at most twenty a day');
// the exercises
l = await list(); const kaas = l.find(w => w.term === 'de kaas'), rand = l.find(w => w.term === 'de stoeprand'), ex = [wordExercise('nl', kaas), wordExercise('nl', rand), ...pickFixed(['nl-plural'], 'A1', 4, [])];
ok(await stock(U, ex) === ex.length, 'words and sentences are stored'); ok(await stock(U, ex) === 0, 'twice = nothing double'); ok(await stock(T, []) === 0, 'the teacher may too');
ok(await fails(() => stock(U, [{...ex[0], variant: 'past-sg'}]), /Invalid exercise/) && await fails(() => stock(U, Array(61).fill(ex[0])), /Too many/), 'only fixed sentences, and not too many'); ok(await stock(U, [{...ex[0], vocab_id: l.find(w => w.term === 'zelf').id}]) === 0, 'not for a word that is not approved');
ok(await fails(() => q(U, `insert into public.word_exercises(student_id,vocab_id,lang,term,form,variant,sentence,instruction,answers) values ($1,$2,'nl','x','word','vast-1','Dit is ___.','x','[["x"]]')`, [s, kaas.id]), /row-level security/), 'the learner cannot write in the table itself');
const e = (await q(U, `select id from public.word_exercises where topic='nl-plural' limit 1`))[0].id; await q(U, `select public.answer_word_exercise($1,true,'x',current_date)`, [e]); await stock(U, [], [e]); ok((await one(`select used_on from public.word_exercises where id=$1`, [e])).used_on !== null, 'a sentence of today does not come back today');
await pg.query(`update public.word_exercises set used_on=current_date-3 where id=$1`, [e]); await stock(U, [], [e]); ok((await one(`select used_on from public.word_exercises where id=$1`, [e])).used_on === null, 'three days later it does');
const k = (await q(U, `select id from public.word_exercises where vocab_id=$1`, [kaas.id]))[0].id; await q(U, `select public.answer_word_exercise($1,true,'x',current_date)`, [k]); ok((await one(`select step from public.word_schedule where vocab_id=$1`, [kaas.id])).step === 1 && await stock(U, [ex[0]]) === 1, 'a word goes one step further and gets its sentence again');
{ let bad = 0; for (let i = 0; i < NL_WORDS.length; i += 3) { const b = NL_WORDS[i]; const r = {...wordExercise('nl', {id: rand.id, term: b.word, translation: 'meaning'})}; await pg.query(`update public.word_exercises set status='removed' where vocab_id=$1`, [rand.id]); try { if (await stock(T, [r]) !== 1) bad++; } catch (x) { bad++; console.log('    ' + b.nr + ' ' + x.message); } } ok(!bad, 'the sentences of the word list fit in the table'); }
console.log(`v207: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
