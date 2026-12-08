// v110: model comparison for the daily-challenge generator on a FIXED fictional test set (six languages, A1–B2).
// Default = dry run: prints the test set and the estimated cost, makes NO paid call.
// Paid run (only with the owner's approval):  OPENAI_API_KEY=… node scripts/eval-exercises.mjs --run --models gpt-5.4-mini,gpt-5.4 [--judge gpt-5.4]
// Per model: share of questions that pass the deterministic gate (lib/dailyAi invalidReason), share the judge model
// accepts (same review as production), latency, tokens and cost (lib/server/openai pricePerMTok / OPENAI_PRICES).
// Output: a table on stdout + JSON in the scratch file given with --out (never committed). Production is not touched.
import {chatJson, pricePerMTok} from '../lib/server/openai.ts';
import {GenSchema, ReviewSchema, genSystem, invalidReason, reviewSystem, applyReview} from '../lib/dailyAi.ts';
import {writeFileSync} from 'node:fs';

const NAME = {nl: 'Dutch', en: 'English', pt: 'Brazilian Portuguese', es: 'Spanish', fr: 'French', de: 'German'};
// fictional learners: target language, level, explanation language, topics (T) and one own mistake (E)
const SET = [
  {lang: 'pt', level: 'A1', ex: 'nl', T: ['Presente: verbos regulares'], E: [['Concordância verbal', 'Nós faz o jantar.', 'Nós fazemos o jantar.']]},
  {lang: 'pt', level: 'A2', ex: 'en', T: ['Pretérito perfeito'], E: [['Preposições', 'Eu vou em casa.', 'Eu vou para casa.']]},
  {lang: 'pt', level: 'B1', ex: 'nl', T: ['Pretérito imperfeito vs perfeito'], E: [['Subjuntivo', 'Espero que você vem.', 'Espero que você venha.']]},
  {lang: 'nl', level: 'A1', ex: 'en', T: ['Tegenwoordige tijd'], E: [['Werkwoordsvervoeging', 'Hij werken in Utrecht.', 'Hij werkt in Utrecht.']]},
  {lang: 'nl', level: 'A2', ex: 'pt', T: ['Inversie'], E: [['Woordvolgorde', 'Morgen ik ga naar de markt.', 'Morgen ga ik naar de markt.']]},
  {lang: 'nl', level: 'B1', ex: 'en', T: ['Bijzinnen met omdat'], E: [['Hulpwerkwoord perfectum', 'Ik heb naar huis gegaan.', 'Ik ben naar huis gegaan.']]},
  {lang: 'en', level: 'A2', ex: 'nl', T: ['Past simple'], E: [['Third person -s', 'She go to work by bus.', 'She goes to work by bus.']]},
  {lang: 'en', level: 'B1', ex: 'pt', T: ['Present perfect vs past simple'], E: [['Prepositions', 'I am waiting since two hours.', 'I have been waiting for two hours.']]},
  {lang: 'es', level: 'A1', ex: 'nl', T: ['Ser y estar'], E: [['Concordancia', 'Ellos trabaja en un banco.', 'Ellos trabajan en un banco.']]},
  {lang: 'es', level: 'A2', ex: 'en', T: ['Pretérito indefinido'], E: [['Por y para', 'Estudio por aprender.', 'Estudio para aprender.']]},
  {lang: 'fr', level: 'A2', ex: 'nl', T: ['Passé composé avec être'], E: [['Auxiliaire', "J'ai allé au marché.", 'Je suis allé au marché.']]},
  {lang: 'fr', level: 'B1', ex: 'en', T: ['Imparfait et passé composé'], E: [['Accord du participe', 'Elle est parti hier.', 'Elle est partie hier.']]},
  {lang: 'de', level: 'A2', ex: 'nl', T: ['Perfekt mit haben und sein'], E: [['Hilfsverb', 'Ich habe nach Hause gegangen.', 'Ich bin nach Hause gegangen.']]},
  {lang: 'de', level: 'B1', ex: 'en', T: ['Nebensätze mit weil'], E: [['Verbstellung', 'Ich bleibe zu Hause, weil ich bin krank.', 'Ich bleibe zu Hause, weil ich krank bin.']]},
];
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const run = process.argv.includes('--run'), models = String(arg('--models', process.env.OPENAI_MODEL || 'gpt-5.4-mini')).split(','), judge = arg('--judge', process.env.OPENAI_MODEL_STRONG || models[0]);

const input = c => ({level: c.level, T: c.T.map((t, i) => ({id: 'T' + (i + 1), level: c.level, topic: t, from_lesson: true, focus: []})),
  E: c.E.map(([rule, said, corr], i) => ({id: 'E' + (i + 1), rule, student_said: said, correct: corr, why: ''})), R: [], recent: []});
const sys = c => genSystem({target: NAME[c.lang], level: c.level, guide: '', words: [], ex: NAME[c.ex], tl: NAME[c.ex]});

if (!run) {
  const chars = SET.reduce((s, c) => s + sys(c).length + JSON.stringify(input(c)).length, 0);
  const inTok = Math.round(chars / 3.6), outTok = SET.length * 2600; // ~6 questions per case
  console.log(`Dry run: ${SET.length} fictional cases (${[...new Set(SET.map(c => c.lang))].join(', ')}; ${[...new Set(SET.map(c => c.level))].join(', ')}).`);
  for (const m of models) { const [pi, po] = pricePerMTok(m); console.log(`${m}: ≈ ${inTok} input + ${outTok} output tokens (+ judge) ≈ $${((inTok * pi + outTok * po) / 1e6).toFixed(3)} per model (price table: ${pi}/${po} per M)`); }
  console.log('Nothing was sent. Add --run (needs OPENAI_API_KEY and the owner\'s approval) to compare models.');
  process.exit(0);
}
if (!process.env.OPENAI_API_KEY) { console.error('OPENAI_API_KEY missing'); process.exit(1); }
const out = [];
for (const model of models) {
  let total = 0, gate = 0, judged = 0, ms = 0, tin = 0, tout = 0, fails = 0; const reasons = {}, samples = [];
  for (const c of SET) {
    const t0 = Date.now();
    try {
      const r = await chatJson({schema: GenSchema, name: 'GenSchema', system: sys(c), user: JSON.stringify(input(c)), model, maxTokens: 8000, effort: 'low'});
      ms += Date.now() - t0; tin += r.inputTokens; tout += r.outputTokens;
      const own = c.E.flatMap(e => [e[1], e[2]]);
      const valid = r.data.questions.filter(q => { const why = invalidReason(q, {forbidden: own, lang: c.lang}); if (why) reasons[why] = (reasons[why] || 0) + 1; return !why; });
      total += r.data.questions.length; gate += valid.length;
      if (valid.length) {
        const rv = await chatJson({schema: ReviewSchema, name: 'ReviewSchema', system: reviewSystem(NAME[c.lang], c.level), model: judge, maxTokens: 1500 + valid.length * 170, effort: 'medium',
          user: JSON.stringify(valid.map((q, i) => ({index: i, topic: q.target, kind: q.kind, instruction: q.instruction, prompt: q.prompt, cue: q.cue, options: q.options, answer: q.answer, accept: q.accept, other_correct: q.other_correct, explanation: q.explanation})))});
        const res = applyReview(valid, rv.data.items); judged += res.keep.length;
        for (const d of res.dropped.slice(0, 2)) samples.push({lang: c.lang, level: c.level, prompt: d.q.prompt, answer: d.q.answer, reason: d.reason});
      }
    } catch (e) { fails++; ms += Date.now() - t0; samples.push({lang: c.lang, error: String(e?.message || e).slice(0, 120)}); }
  }
  const [pi, po] = pricePerMTok(model);
  out.push({model, cases: SET.length, failures: fails, questions: total, gate_pass: total ? +(gate / total).toFixed(3) : 0, judge_pass: total ? +(judged / total).toFixed(3) : 0,
    avg_seconds: +(ms / SET.length / 1000).toFixed(1), input_tokens: tin, output_tokens: tout, usd: +((tin * pi + tout * po) / 1e6).toFixed(4), gate_reasons: reasons, rejected_samples: samples});
  const cost = pi || po ? '$' + ((tin * pi + tout * po) / 1e6).toFixed(4) : `price unknown (${tin} in / ${tout} out tokens; set OPENAI_PRICES)`;
  console.log(`${model}: ${gate}/${total} pass the gate, ${judged}/${total} accepted by ${judge}; ${(ms / SET.length / 1000).toFixed(1)} s per case; ${cost}; ${fails} failed calls`);
}
const file = arg('--out', ''); if (file) writeFileSync(file, JSON.stringify(out, null, 2));
