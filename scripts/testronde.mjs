// A test round of the word exercises (OEFENREGELS.md, section 7): 50 exercises exactly as a learner gets them, picked at
// random, over A1/A2/B1 and every grammar topic, at least 40% vocabulary, a verb at most twice, with other words than in the round before. TEST project only.
// Usage, in the folder with .env.test.local:  node <path>/scripts/testronde.mjs [--proef]     (--proef, --proef=nl-aux or --proef=A1:nl-present,nl-inversion+B1:nl-subclause: one small group per level, nothing is saved)
// It makes three fictional learners, uses the same API as the teacher's button, and removes exactly those three again.
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createClient} from '@supabase/supabase-js';
import {loadBank, termKey} from '../lib/wordbank/index.ts';
import {posOf} from '../lib/vocab/forms.ts';
import {expressionGap} from '../lib/wordex/plan.ts';
import {viewOf} from '../lib/wordex/steps.ts';
import {answerClass} from '../lib/wordex/variety.ts';
import {topicTitle} from '../lib/wordex/topics.ts';
import {choose, KINDS, shuffle, SIZE} from './testronde-kies.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, 'testrondes'), only = process.argv.find(x => x.startsWith('--proef='))?.slice(8), trial = !!only || process.argv.includes('--proef');
const env = Object.fromEntries(readFileSync('.env.test.local', 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const base = String(process.env.TEST_BASE_URL || env.TEST_PREVIEW_URL || '').replace(/\/$/, '');
if (!env.TEST_SUPABASE_URL?.includes('svexuonumxwejyduuodb')) throw new Error('Refusing: not the test project.');
if (!base || /teachyrooms4u\.vercel\.app|lingavio\.com/.test(base)) throw new Error('Refusing: this is not the Preview.');
const db = createClient(env.TEST_SUPABASE_URL, env.TEST_SUPABASE_PUBLISHABLE_KEY, {auth: {persistSession: false}});
const login = await db.auth.signInWithPassword({email: 'docent@teachyrooms.test', password: env.TEST_TEACHER_PASSWORD}); if (login.error) throw login.error;
const headers = {Authorization: 'Bearer ' + login.data.session.access_token, 'Content-Type': 'application/json', 'x-vercel-protection-bypass': env.VERCEL_AUTOMATION_BYPASS_SECRET};
async function post(url, body) {
  for (let t = 0; ; t++) {
    try { const r = await fetch(base + url, {method: 'POST', headers, body: JSON.stringify(url === '/api/word-exercises' ? {...body, stream: true} : body)}), j = JSON.parse(await r.text()), status = j.status || r.status; if (r.ok && !j.error) return j; if (status === 429 || t) throw new Error(`${url} ${status}: ${j.error}`, {cause: 'api'}); }
    catch (e) { if (e.cause === 'api' || t) throw e; }
  }
}
/* enough AI calls left? A round takes about 140 to 250 (v192: with the second check); half a round is of no use (round 1 stopped at 26) */
const PLAN = trial ? (only || 'A2:nl-past,nl-aux,nl-separable').split('+').map(x => x.includes(':') ? x.split(':') : ['A2', x]).map(([l, t]) => [l, [t.split(',')]]) : [
  ['A1', [[], ['nl-present', 'nl-article', 'nl-negation'], ['nl-modal', 'nl-adjective', 'nl-inversion']]],
  ['A2', [[], ['nl-participle', 'nl-aux', 'nl-adjective'], ['nl-past', 'nl-separable', 'nl-inversion']]],
  ['B1', [[], ['nl-subclause', 'nl-inversion', 'nl-negation'], ['nl-past', 'nl-separable', 'nl-modal']]]];
const TRIES = trial ? 1 : 3, NEED = trial ? 16 * PLAN.length : 140, PER_CALL = 15, MOST = 180 /* a round never costs more than about $5, also when the daily limit has more room */, made = [], refused = [], words = [], ids = [], short = [], all = [], tried = {}; let budget = 0;
const kids = {};   // v192: one learner per level: a second one with the same address is refused, so round 2 had no A1
async function student(name) {
  if (kids[name]) return kids[name];
  const s = await db.from('students').insert({teacher_id: login.data.user.id, name: 'Zzproef', email: `testronde-${name.toLowerCase()}@teachyrooms.test`, curriculum_subject: 'nl', lesson_language: 'nl', level: name}).select('id').single(); if (s.error) throw s.error; ids.push(s.data.id); return kids[name] = s.data.id;
}
const cleanUp = async () => { for (const id of ids) { const r = await db.from('students').delete().eq('id', id).eq('name', 'Zzproef'); if (r.error) console.log('opruimen mislukt', r.error.message); } };

/* the words: at random from the built-in list of the level. Words of the round before never; of older rounds only when there is nothing else */
const file = path.join(dir, 'woorden.json'), history = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, rounds = Object.keys(history).sort(), last = new Set((history[rounds.at(-1)] || []).map(termKey)), used = new Set(Object.values(history).flat().map(termKey)), bank = await loadBank('nl');
const SEPARABLE = /^(op|af|uit|aan|mee|schoon|terug|toe|weg|na)[a-z]{4,}n$/;
function pick(level) {
  const all = shuffle(bank.filter(w => w.level === level && !last.has(termKey(w.term)))), free = [...all.filter(w => !used.has(termKey(w.term))), ...all.filter(w => used.has(termKey(w.term)))];
  const one = w => !/\s/.test(w.term), verbs = free.filter(w => w.cat === 'verb' && one(w)), sep = verbs.filter(w => SEPARABLE.test(w.term)).slice(0, 2);
  // hebben or zijn (A2) needs nouns somebody goes to: at least four about travel, family or free time; the rest is any noun
  const things = free.filter(w => /^(de|het) \S+$/i.test(w.term)), away = level === 'A2' ? things.filter(w => ['travel', 'family', 'hobby'].includes(w.cat)).slice(0, 4) : [], nouns = [...away, ...things.filter(w => !away.includes(w))].slice(0, 10);
  return [...sep, ...verbs.filter(w => !sep.includes(w)).slice(0, 9 - sep.length), ...nouns, ...free.filter(w => w.cat === 'adjective' && one(w)).slice(0, 6), ...free.filter(w => w.cat === 'expression' && !/\?/.test(w.term) && expressionGap(w.term)).slice(0, 5)].map(w => w.term);
}
async function level([name, groups]) {
  const id = await student(name), terms = pick(name); for (let i = 0; i < terms.length; i += 20) await Promise.all([terms.slice(i, i + 10), terms.slice(i + 10, i + 20)].filter(l => l.length).map(l => post('/api/vocab/level', {studentId: id, terms: l})));
  const have = (await db.from('vocab_items').select('id,term,pos,grammar').eq('student_id', id)).data || [], kind = new Map(have.map(x => [x.id, posOf(x.grammar, x.pos) || ''])); words.push(...have.map(x => x.term));
  // v192: every group gets its first try before a group gets a second one, so that vocabulary cannot use up all the calls
  const state = groups.map(topics => ({topics, got: [], stop: false})); all.push({name, id, kind, state});
}
async function tryGroup({name, id, kind}, g) {
  const {topics, got} = g; {
    const t = await db.rpc('set_practice_topics', {p_student: id, p_topics: topics}); if (t.error) throw t.error;
    const enough = () => topics.length ? topics.every(c => got.filter(e => e.topic === c).length >= 2) && (!topics.includes('nl-aux') || got.some(e => answerClass(e) === 'zijn')) : got.length >= 10 && ['noun', 'verb', 'adjective'].every(k => got.some(e => e.kind === k)) && got.some(e => e.form === 'expression');
    if (!enough() && budget >= PER_CALL) {
      budget -= PER_CALL;
      const r = await post('/api/word-exercises', {studentId: id, count: 10}); got.push(...r.exercises.map(e => ({...e, level: name, kind: e.form === 'expression' ? 'expression' : kind.get(e.vocab_id)}))); refused.push(...r.dropped); for (const [k, v] of Object.entries(r.tried || {})) tried[k] = (tried[k] || 0) + v;
      if (!r.saved) short.push('niet opgeslagen: v165.sql ontbreekt'); if (r.few && !r.made) g.stop = true;
    }
  }
}
try {
  const probe = await student('A1'), left = await post('/api/word-exercises', {studentId: probe, check: true}); console.log(`AI-aanroepen: ${left.used} van ${left.limit} gebruikt in 24 uur`);
  if (left.used !== null && left.limit - left.used < NEED) { console.log(`GESTOPT: een ronde kost tot ${NEED} aanroepen. Er is niets gemaakt.`); await cleanUp(); process.exit(2); }
  budget = Math.min(MOST, left.used === null ? MOST : left.limit - left.used);
  const failed = r => { for (const x of r) if (x.status === 'rejected') { console.log('FOUT', x.reason.message); short.push(x.reason.message); } };
  failed(await Promise.allSettled(PLAN.map(level)));
  // one group per learner at a time (the topics are stored with the learner), the levels side by side; grammar first
  for (let n = 0; n < TRIES; n++) failed(await Promise.allSettled(all.map(async s => { for (const g of [...s.state].reverse()) if (!g.stop) await tryGroup(s, g).catch(e => { g.stop = true; throw e; }); })));
  made.push(...all.flatMap(s => s.state.flatMap(g => g.got)));
} finally { await cleanUp(); }
const list = trial ? made : choose(made), SUM = Object.values(SIZE).reduce((a, b) => a + b, 0); if (!trial && list.length < SUM) short.push(`${list.length} van ${SUM} oefeningen`);

/* the table: what the learner sees */
const cell = s => String(s).replace(/\|/g, '/').replace(/_/g, '\\_'), gap = '____', RIGHT = [0, 1, 3];
const shown = v => v.answers.filter(a => !v.letter || a[0].toLowerCase().startsWith(v.letter.toLowerCase()));   // v192: only what is right with the letter on the screen
const stepped = e => !e.topic || e.form === 'conjugate' && e.extra?.known, right = new Map(); let turn = 0;
for (const k of ['', ...KINDS]) for (const e of list) if (stepped(e) && (e.topic ? '' : e.kind) === k) right.set(e, RIGHT[turn++ % 3]);   // the steps in turn, per kind of word
const rows = list.map((e, i) => {
  const v = viewOf(e, right.get(e) || 0), hint = [v.cue, ...v.hints].filter(Boolean).join(', '), parts = e.sentence.split('___');
  const text = e.form === 'order' ? `${parts[0]}${gap}. (${hint})` : parts.map((p, n) => p + (n < parts.length - 1 ? (n === 0 ? v.letter : '') + gap + (n === 0 && hint ? ` (${hint})` : '') + (n === 0 && e.options.length ? ` [${e.options.join(' / ')}]` : '') : '')).join('');
  return {n: i + 1, e, line: `| ${i + 1} | ${e.level} | ${topicTitle(e.topic)}${e.form === 'expression' ? ' (uitdrukking)' : ''} | ${stepped(e) ? v.step : '–'} | ${cell(text)} | ${shown(v).map(a => cell(a.filter(Boolean).join(' … '))).join('<br>')} |`};
});
const WHY = [[/first letter/, 'een ander woord met dezelfde eerste letter past ook'], [/does not lead/, 'de zin leidt niet naar het woord (te veel andere woorden passen)'], [/second reader/, 'de tweede lezer zou dit niet zo zeggen'], [/not logical/, 'oorzaak en gevolg kloppen niet'], [/say it differently/, 'een Nederlander zou het anders zeggen'], [/not natural/, 'niet natuurlijk of niet goed'], [/above the level/, 'te moeilijk voor het niveau'], [/both words fit/, 'beide keuzes passen'],
  [/role/, 'niet en geen passen allebei bij een beroep of rol'], [/needs an object|needs its preposition/, 'het werkwoord mist een object of vast voorzetsel'], [/not used like this/, 'zo gebruik je dit werkwoord niet'], [/time does not fit|in the past: afgelopen/, 'de tijd past niet bij de handeling'], [/too little context/, 'te weinig context'],
  [/more answers|too many/, 'meer goede antwoorden, niet zeker welke'], [/another answer/, 'de controle vond het bedoelde antwoord niet passen'], [/elsewhere/, 'het woord staat al in de zin'], [/meaning not clear/, 'niet duidelijk welke betekenis bedoeld is'], [/second grammar/, 'tweede grammaticaonderwerp in de zin'], [/same person/, 'zelfde persoon, tijdwoord, opbouw of antwoord te vaak in de set'], [/not checked|not written/, 'geen (tijdig) antwoord van de AI'], [/./, 'vorm of bouw van de zin klopt niet (code)']];
const why = d => WHY.find(([r]) => r.test(d.why))[1], real = refused.filter(d => d.why !== 'not needed'), label = (topic, form) => topicTitle(topic) + (form === 'expression' ? ' (uitdrukking)' : ''), tally = l => [...l.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
const per = tally(Object.keys(tried).map(k => { const [t, f] = k.split('|'); return label(t, f); })).map(([name]) => {
  const is = x => label(x.topic, x.form) === name, all = Object.entries(tried).filter(([k]) => label(...k.split('|')) === name).reduce((a, [, v]) => a + v, 0), bad = real.filter(is), shown = list.filter(is).length;
  return `| ${name} | ${all} | ${bad.length} | ${all - bad.length} | ${shown} | ${tally(bad.map(why)).map(([w, n]) => `${n} × ${w}`).join('; ')} |`; });
const total = Object.values(tried).reduce((a, b) => a + b, 0), count = tally(real.map(why));
const doubt = rows.filter(r => r.e.extra?.doubt?.length), nr = trial ? 'proef' : String(Math.max(0, ...rounds.map(Number), ...(existsSync(dir) ? readdirSync(dir) : []).map(f => Number(/^ronde-(\d+)\.md$/.exec(f)?.[1]) || 0)) + 1).padStart(2, '0');
const md = `# Testronde ${nr}

${new Date().toLocaleDateString('nl-NL', {day: 'numeric', month: 'long', year: 'numeric'})}, testomgeving, willekeurig gekozen. Stap: a = nieuw, met betekenis en eerste letter; b = alleen de eerste letter, of alleen de betekenis als er meer woorden met die letter passen; c = zo min mogelijk hulp (bij werkwoorden: betekenis in plaats van infinitief). – = geen stappen.

| Nr | Niveau | Onderwerp | Stap | Oefening | Goedgekeurde antwoorden |
|---|---|---|---|---|---|
${rows.map(r => r.line).join('\n')}

**Gemaakt: ${total}, weggegooid: ${real.length}, goedgekeurd: ${total - real.length}, in de tabel: ${rows.length}** (willekeurig gekozen uit de goedgekeurde)

${count.map(([k, n]) => `- ${n} × ${k}`).join('\n')}

| Oefenvorm | Gemaakt | Weggegooid | Goedgekeurd | In de tabel | Waarom weggegooid |
|---|---|---|---|---|---|
${per.join('\n')}

**Twijfel:** ${doubt.length ? doubt.map(r => `nr ${r.n} (${r.e.extra.doubt.join(', ')})`).join('; ') : 'geen'}
${short.length ? `\n**Niet gelukt:** ${[...new Set(short)].join('; ')}\n` : ''}`;
console.log(md); if (trial || process.argv.includes('--details')) console.log(real.map(d => `${d.why} | ${d.term} ${d.variant} | ${d.full || d.sentence || ''}${d.better && d.better !== d.full ? ` | beter: ${d.better}` : ''}`).join('\n'));
if (!trial && rows.length) { mkdirSync(dir, {recursive: true}); writeFileSync(path.join(dir, `ronde-${nr}.md`), md); history[nr] = words; writeFileSync(file, JSON.stringify(history, null, 1) + '\n'); }
if (!trial && short.length) process.exitCode = 1;   // v192: an incomplete round is not a success
