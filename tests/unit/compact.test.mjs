// v38 phase 4: compact lesson analysis (max 3 points, ❌/✅ + tip) and "Voor jou klaar" on the student dashboard.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compactAnalysis, firstSentence} from '../../lib/analysis/compact.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const ex = (o, c, certainty = 'certain') => ({utterance_id: 'u', original: o, corrected: c, start: null, certainty});
const cat = (key, p) => ({key, label: key, topic_ids: [], count: 1, count_reliable: true, examples: [], self_corrections: 0, slips: 0, relevance: 'relevant', recurring: false, trend: null, explanation: '', ...p});
const V2 = {
  version: 2,
  report: {summary: 'Je hebt over je weekend verteld. Je sprak al vlot. Dit derde zinnetje valt weg.', covered: [], went_well: ['Goede uitspraak van de g.', 'Veel nieuwe woorden gebruikt.', 'Derde'], focus: [], next_lesson: 'alleen voor docent'},
  categories: [
    cat('woordvolgorde', {count: 2, relevance: 'known', examples: [ex('Gisteren ik ben gegaan', 'Gisteren ben ik gegaan')], explanation: 'Na een tijdsbepaling komt eerst het werkwoord. Daarna het onderwerp.'}),
    cat('perfectum', {count: 5, relevance: 'current', recurring: true, examples: [ex('ik heb gegaan', 'ik ben gegaan', 'uncertain'), ex('ik heb gekomen', 'ik ben gekomen')], explanation: 'Werkwoorden van beweging naar een plek krijgen "zijn".'}),
    cat('lidwoorden', {count: 3, relevance: 'new_today', examples: [ex('het tafel', 'de tafel')], explanation: 'Tafel is een de-woord.'}),
    cat('meervoud', {count: 4, relevance: 'relevant', examples: [ex('twee boek', 'twee boeken')], explanation: 'Na een getal: meervoud.'}),
    cat('conjunctief', {count: 9, relevance: 'later', examples: [ex('x', 'y')], explanation: 'nog niet behandeld'}),
    cat('zonder voorbeeld', {count: 7, relevance: 'current', examples: [], explanation: 'geen letterlijke zin'}),
  ],
};

test('at most 3 points, most relevant first (lesson goal, explained today, already covered)', () => {
  const c = compactAnalysis(V2);
  assert.equal(c.points.length, 3);
  assert.deepEqual(c.points.map(p => p.label), ['perfectum', 'lidwoorden', 'woordvolgorde']);
  assert.equal(c.morePoints, 1, 'the 4th point is behind "Meer details"');
});
test('each point: ❌ what the student said, ✅ the correction, one short tip', () => {
  const p = compactAnalysis(V2).points[0];
  assert.equal(p.wrong, 'ik heb gekomen', 'a certain example is preferred over an uncertain one');
  assert.equal(p.right, 'ik ben gekomen');
  assert.equal(p.tip, 'Werkwoorden van beweging naar een plek krijgen "zijn".');
  assert.equal(compactAnalysis(V2).points[2].tip, 'Na een tijdsbepaling komt eerst het werkwoord.', 'only the first sentence');
  assert.ok(p.recurring);
});
test('never shown: "later" material, categories without a verbatim example, the teacher-only next-lesson note', () => {
  const c = compactAnalysis(V2, {max: 10});
  assert.ok(!c.points.some(p => p.label === 'conjunctief' || p.label === 'zonder voorbeeld'));
  assert.ok(!JSON.stringify(c).includes('alleen voor docent'));
});
test('short summary (max. 2 sentences) and at most 2 things that went well', () => {
  const c = compactAnalysis(V2);
  assert.equal(c.summary, 'Je hebt over je weekend verteld. Je sprak al vlot.');
  assert.deepEqual(c.wentWell, ['Goede uitspraak van de g.', 'Veel nieuwe woorden gebruikt.']);
});
test('older analyses (v1) work too: grouped per category, no invented "went well"', () => {
  const v1 = {summary: 'Les over eten.', practiced: ['bestellen'], corrections: [
    {original: 'ik wil een koffie', corrected: 'ik wil graag een koffie', explanation: 'Beleefder met graag. Extra.', category: 'word_choice'},
    {original: 'hij drinkt de thee', corrected: 'hij drinkt thee', explanation: 'Geen lidwoord.', category: 'grammar', certainty: 'uncertain'},
    {original: 'zij eet de brood', corrected: 'zij eet het brood', explanation: 'Brood is een het-woord.', category: 'grammar'},
  ]};
  const c = compactAnalysis(v1, {label: k => ({grammar: 'Grammatica', word_choice: 'Woordkeuze'})[k]});
  assert.deepEqual(c.points.map(p => p.label), ['Grammatica', 'Woordkeuze']);
  assert.equal(c.points[0].wrong, 'zij eet de brood', 'certain example first');
  assert.equal(c.points[1].tip, 'Beleefder met graag.');
  assert.deepEqual(c.wentWell, []);
});
test('nothing relevant → no points (the view then says so), long tips are cut at a word', () => {
  assert.equal(compactAnalysis({...V2, categories: []}).points.length, 0);
  const long = firstSentence('Dit is een hele lange uitleg zonder punt ' + 'woord '.repeat(60), 60);
  assert.ok(long.length <= 61 && long.endsWith('…'));
});


test('wiring: dashboard section, student data via RLS only, compact report everywhere the student reads it', () => {
  const home = read('app/home-client.tsx');
  // v73: "Voor jou" moved from the dashboard to Oefenen (same data, only the active relation)
  const oef = read('app/oefenen/page.tsx');
  // v76: "Voor jou klaar" = compact rows from real data (learning line, last report, words due) + mixed practice
  assert.match(oef, /<ForYouCard key=\{'fy'\+rel\.id\} studentId=\{rel\.id\}/);
  assert.ok(!/askFast|authedPost|\/api\/ai/.test(read('components/ForYou.tsx')), 'no AI call for recommendations');
  assert.ok(!home.includes('<ReadyForYou'), 'no longer on the dashboard');
  // phase 5: no extra queries — the dashboard's own (RLS-limited) data is reused
  const dd = read('components/DashData.tsx'); // v73: the shared loader
  assert.match(dd, /select\('id,student_id,title,published_at'\)/);
  assert.match(dd, /select\('student_id,status,due_at,translation,term,pos,lang,source'\)/, 'v43: + term for the real word count');
  assert.match(dd, /rpc\('student_lesson_summaries',\{sid:id\}\)\.then/, 'reports via the existing approved-only function, tagged per relation');
  assert.match(read('components/Learning.tsx'), /if\(start&&\(GAME_KINDS as string\[\]\)\.includes\(start\)&&sets&&sets\.words\.cards\.length>=2&&!autoStarted\.current\)/ /* v76: any game */);
  assert.match(read('components/Analysis.tsx'), /<CompactAnalysis doc=\{shownDoc/, 'Mijn lessen → lesverslagen: compact, full version behind "Meer details"');
  assert.match(read('components/CompactAnalysis.tsx'), /<details className="compact-more"><summary>\{detailsLabel\|\|tt\("Meer details"\)\}/);
  assert.match(read('components/AnalysisV2.tsx'), /Zo ziet de leerling het/, 'teacher can preview the short version');
});
