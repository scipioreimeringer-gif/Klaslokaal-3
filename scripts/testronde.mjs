// A test round of the word exercises (OEFENREGELS.md, section 7): 50 exercises exactly as a learner gets them, picked at
// random, over A1/A2/B1 and every grammar topic, with other words than in earlier rounds. TEST project only.
// Usage, in the folder with .env.test.local:  node <path>/scripts/testronde.mjs [--proef]     (--proef: one small group, nothing is saved)
// It makes three fictional learners, uses the same API as the teacher's button, and removes exactly those three again.
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createClient} from '@supabase/supabase-js';
import {loadBank, termKey} from '../lib/wordbank/index.ts';
import {viewOf} from '../lib/wordex/steps.ts';
import {topicTitle} from '../lib/wordex/topics.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, 'testrondes'), trial = process.argv.includes('--proef');
const env = Object.fromEntries(readFileSync('.env.test.local', 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const base = String(process.env.TEST_BASE_URL || env.TEST_PREVIEW_URL || '').replace(/\/$/, '');
if (!env.TEST_SUPABASE_URL?.includes('svexuonumxwejyduuodb')) throw new Error('Refusing: not the test project.');
if (!base || /teachyrooms4u\.vercel\.app|lingavio\.com/.test(base)) throw new Error('Refusing: this is not the Preview.');
const db = createClient(env.TEST_SUPABASE_URL, env.TEST_SUPABASE_PUBLISHABLE_KEY, {auth: {persistSession: false}});
const login = await db.auth.signInWithPassword({email: 'docent@teachyrooms.test', password: env.TEST_TEACHER_PASSWORD}); if (login.error) throw login.error;
const headers = {Authorization: 'Bearer ' + login.data.session.access_token, 'Content-Type': 'application/json', 'x-vercel-protection-bypass': env.VERCEL_AUTOMATION_BYPASS_SECRET};
async function post(url, body) {
  for (let t = 0; ; t++) {
    try { const r = await fetch(base + url, {method: 'POST', headers, body: JSON.stringify(body)}), j = JSON.parse(await r.text()); if (r.ok) return j; if (r.status === 429 || t) throw new Error(`${url} ${r.status}: ${j.error}`, {cause: 'api'}); }
    catch (e) { if (e.cause === 'api' || t) throw e; }
  }
}
const shuffle = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

/* the words: at random from the built-in list of the level, never one of an earlier round */
const file = path.join(dir, 'woorden.json'), history = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, used = new Set(Object.values(history).flat().map(termKey)), bank = await loadBank('nl');
const SEPARABLE = /^(op|af|uit|aan|mee|schoon|terug|toe|weg|na)[a-z]{4,}n$/;
function pick(level) {
  const free = shuffle(bank.filter(w => w.level === level && !used.has(termKey(w.term)))), one = w => !/\s/.test(w.term), verbs = free.filter(w => w.cat === 'verb' && one(w)), sep = verbs.filter(w => SEPARABLE.test(w.term)).slice(0, 2);
  return [...sep, ...verbs.filter(w => !sep.includes(w)).slice(0, 7 - sep.length), ...free.filter(w => /^(de|het) \S+$/i.test(w.term)).slice(0, 6), ...free.filter(w => w.cat === 'adjective' && one(w)).slice(0, 4), ...free.filter(w => w.cat === 'expression' && w.term.split(' ').length > 2 && /en$/.test(w.term)).slice(0, 2)].map(w => w.term);
}
const PLAN = trial ? [['A2', [['nl-past', 'nl-inversion', 'nl-separable']], [10]]] : [
  ['A1', [['nl-present', 'nl-article', 'nl-negation'], ['nl-modal', 'nl-adjective', 'nl-inversion']], [9, 8]],
  ['A2', [['nl-past', 'nl-participle', 'nl-aux'], ['nl-separable', 'nl-inversion', 'nl-adjective']], [9, 8]],
  ['B1', [['nl-subclause', 'nl-past', 'nl-separable'], ['nl-participle', 'nl-modal', 'nl-negation']], [8, 8]]];
const made = [], refused = [], words = [], ids = [], short = [];
async function level([name, groups, sizes]) {
  const s = await db.from('students').insert({teacher_id: login.data.user.id, name: 'Zzproef', email: `testronde-${name.toLowerCase()}@teachyrooms.test`, curriculum_subject: 'nl', lesson_language: 'nl', level: name}).select('id').single(); if (s.error) throw s.error; const id = s.data.id; ids.push(id);
  const terms = pick(name); await Promise.all([terms.slice(0, 10), terms.slice(10)].filter(l => l.length).map(l => post('/api/vocab/level', {studentId: id, terms: l})));
  const have = ((await db.from('vocab_items').select('term').eq('student_id', id)).data || []).map(x => x.term); words.push(...have);
  for (const [i, topics] of groups.entries()) {
    const t = await db.rpc('set_practice_topics', {p_student: id, p_topics: topics}); if (t.error) throw t.error;
    let got = []; for (let n = 0; n < 2 && got.length < sizes[i]; n++) { const r = await post('/api/word-exercises', {studentId: id, count: 10}); got.push(...r.exercises); refused.push(...r.dropped); if (!r.saved) short.push('niet opgeslagen: v165.sql ontbreekt'); if (trial || r.few && !r.made) break; }
    if (got.length < sizes[i]) short.push(`${name}, ${topics.map(topicTitle).join(', ')}: ${got.length} van ${sizes[i]}`);
    made.push(...shuffle(got).slice(0, sizes[i]).map(e => ({...e, level: name})));
  }
}
try { const r = await Promise.allSettled(PLAN.map(level)); for (const x of r) if (x.status === 'rejected') { console.log('FOUT', x.reason.message); short.push(x.reason.message); } }
finally { for (const id of ids) { const r = await db.from('students').delete().eq('id', id).eq('name', 'Zzproef'); if (r.error) console.log('opruimen mislukt', r.error.message); } }

/* the table: what the learner sees */
const cell = s => String(s).replace(/\|/g, '/').replace(/_/g, '\\_'), gap = '____', RIGHT = [0, 1, 3];
const rows = made.map((e, i) => {
  const stepped = !e.topic || e.form === 'conjugate' && e.extra?.known, v = viewOf(e, stepped ? RIGHT[i % 3] : 0), hint = [v.cue, ...v.hints].filter(Boolean).join(', '), parts = e.sentence.split('___');
  const text = e.form === 'order' ? `${parts[0]}${gap}. (${hint})` : parts.map((p, n) => p + (n < parts.length - 1 ? (n === 0 ? v.letter : '') + gap + (n === 0 && hint ? ` (${hint})` : '') + (n === 0 && e.options.length ? ` [${e.options.join(' / ')}]` : '') : '')).join('');
  return {n: i + 1, e, line: `| ${i + 1} | ${e.level} | ${topicTitle(e.topic)}${e.form === 'expression' ? ' (uitdrukking)' : ''} | ${stepped ? v.step : '–'} | ${cell(text)} | ${v.answers.map(a => cell(a.filter(Boolean).join(' … '))).join('<br>')} |`};
});
const WHY = [[/first letter/, 'een ander woord met dezelfde eerste letter past ook'], [/does not lead/, 'de zin leidt niet naar het woord (te veel andere woorden passen)'], [/not logical/, 'oorzaak en gevolg kloppen niet'], [/say it differently/, 'een Nederlander zou het anders zeggen'], [/not natural/, 'niet natuurlijk of niet goed'], [/above the level/, 'te moeilijk voor het niveau'], [/both words fit/, 'beide keuzes passen'],
  [/more answers|too many/, 'meer goede antwoorden, niet zeker welke'], [/another answer/, 'de controle vond het bedoelde antwoord niet passen'], [/elsewhere/, 'het woord staat al in de zin'], [/meaning not clear/, 'niet duidelijk welke betekenis bedoeld is'], [/second grammar/, 'tweede grammaticaonderwerp in de zin'], [/same person/, 'zelfde persoon, tijdwoord of opbouw te vaak in de set'], [/not checked|not written/, 'geen antwoord van de AI'], [/./, 'vorm of bouw van de zin klopt niet (code)']];
const real = refused.filter(d => d.why !== 'not needed'), count = new Map(); for (const d of real) { const k = WHY.find(([r]) => r.test(d.why))[1]; count.set(k, (count.get(k) || 0) + 1); }
const doubt = rows.filter(r => r.e.extra?.doubt?.length), nr = trial ? 'proef' : String(Math.max(0, ...(existsSync(dir) ? readdirSync(dir) : []).map(f => Number(/^ronde-(\d+)\.md$/.exec(f)?.[1]) || 0)) + 1).padStart(2, '0');
const md = `# Testronde ${nr}

${new Date().toLocaleDateString('nl-NL', {day: 'numeric', month: 'long', year: 'numeric'})}, testomgeving, willekeurig gekozen. Stap: a = met betekenis, b = alleen de eerste letter, c = alleen de zin (bij werkwoorden: betekenis in plaats van infinitief). – = geen stappen.

| Nr | Niveau | Onderwerp | Stap | Oefening | Goedgekeurde antwoorden |
|---|---|---|---|---|---|
${rows.map(r => r.line).join('\n')}

**Weggegooid door de controle: ${real.length}** (${rows.length} oefeningen in de tabel)

${[...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => `- ${n} × ${k}`).join('\n')}

**Twijfel:** ${doubt.length ? doubt.map(r => `nr ${r.n} (${r.e.extra.doubt.join(', ')})`).join('; ') : 'geen'}
${short.length ? `\n**Niet gelukt:** ${[...new Set(short)].join('; ')}\n` : ''}`;
console.log(md); if (trial) console.log(real.map(d => `${d.why} | ${d.term} ${d.variant} | ${d.sentence || ''}`).join('\n'));
if (!trial && rows.length) { mkdirSync(dir, {recursive: true}); writeFileSync(path.join(dir, `ronde-${nr}.md`), md); history[nr] = words; writeFileSync(file, JSON.stringify(history, null, 1) + '\n'); }
