// v240: a word typed in the word list of the Canvas, with the real SQL and access rules: it is stored in the ONE central
// word list, only by the own teacher, and it comes back in the daily exercises and the games of the learner.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readdirSync} from 'node:fs';
import {sql, root, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
import {wordBoard} from '../../lib/classroomWords.ts';
import {practisable} from '../../lib/vocab/unit.ts';
import {buildDaily} from '../../lib/daily.ts';
import {selectWords} from '../../lib/wordSelect.ts';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
const versions = readdirSync(root + '/supabase').filter(f => /^v\d+\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
for (const f of [...MIGRATIONS, ...versions]) await pg.exec(sql(f));
const [T, T2, U] = ['a1', 'a2', 'b1'].map(x => '00000000-0000-0000-0000-0000000240' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [T2, 't2', 'teacher'], [U, 's', 'student']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const s = (await pg.query(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S','s@x.test',$2,'nl') returning id`, [T, U])).rows[0].id;

/** Just enough of the Supabase client for wordBoard, as one signed-in person. */
const client = u => {
  const run = (t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => ({data: r.rows.map(x => JSON.parse(JSON.stringify(x))), error: null}), e => ({data: null, error: {message: e.message}}));
  return {
    rpc: (f, a) => { const k = Object.keys(a); return run(`select public.${f}(${k.map((x, i) => `${x} => $${i + 1}`).join(',')}) as r`, k.map(x => x === 'p_items' ? JSON.stringify(a[x]) : a[x])); },
    from: table => {
      const w = [], p = []; let head = 'select * ', from = `from public.${table}`, tail = '';
      const q = {select: () => q, order: (c, o) => { tail += ` order by ${c} ${o?.ascending === false ? 'desc' : 'asc'}`; return q; }, limit: n => { tail += ` limit ${n}`; return q; },
        eq: (c, v) => { p.push(v); w.push(`${c} = $${p.length}`); return q; }, ilike: (c, v) => { p.push(v); w.push(`${c} ilike $${p.length}`); return q; },
        delete: () => { head = 'delete '; return q; },
        update: o => { head = `update public.${table} set ` + Object.entries(o).map(([k, v]) => { p.push(v); return `${k} = $${p.length}`; }).join(', '); from = ''; return q; },
        then: (a, b) => run(`${head}${from}${w.length ? ' where ' + w.join(' and ') : ''}${tail}`, p).then(a, b)};
      return q;
    }};
};
const day = new Date().toLocaleDateString('en-CA');
const board = u => wordBoard(client(u), {studentId: s, lessonId: null, subject: async () => 'nl', ui: () => 'nl', today: () => day});
const b = board(T);

const a = await b.add('de tuinslang', '', false);
ok(!!a.word?.id && !a.known && a.word.fresh, 'a new word is stored');
await b.save(a.word.id, {tr: 'the garden hose', onlyEmpty: true});
await b.save(a.word.id, {tr: 'something else', onlyEmpty: true});
ok((await b.list()).today[0]?.tr === 'the garden hose', 'the automatic meaning fills an empty one and never replaces one');
ok((await b.add('De tuinslang', '', false)).known && (await b.list()).today.length === 1, 'the same word again: known, not twice');
ok((await b.add('ik ga morgen naar de bakker', '', false)).sentence && (await b.list()).today.length === 1, 'a sentence is not stored');
let refused = false; try { await board(T2).add('de fiets', 'the bike', false); } catch { refused = true; }
ok(refused && !(await board(T2).list()).today.length, 'another teacher can neither add nor see words');

// what the learner gets, read as the learner
const words = practisable((await client(U).from('vocab_items').eq('student_id', s)).data, 'nl');
ok(words.length === 1 && words[0].term === 'de tuinslang', 'the learner may practise it at once');
const set = buildDaily({studentId: s, day, level: 'A1', lang: 'nl', words, mistakes: [], homework: [], state: [], bank: []});
ok(JSON.stringify(set).includes('tuinslang'), 'it is in the daily exercises');
ok(selectWords(words, {n: 5, seed: 1}).list.length === 1, 'and in the choice of words of flashcards and games');

const c = await b.add('de ladder', 'the ladder', false); await b.remove(c.word.id);
ok(!(await b.list()).today.some(x => x.term === 'de ladder'), 'a word of today can be taken away again');
console.log(`\nv240: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
